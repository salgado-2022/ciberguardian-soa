import Database from 'better-sqlite3';
import { UrlAnalysis } from '@ciberguardian/domain';
import { InMemoryCache } from '@ciberguardian/shared-utils';
import { SqliteUrlAnalysisRepository } from './sqlite-url-analysis-repository';

const CREATE_URL_ANALYSES_TABLE = `
CREATE TABLE IF NOT EXISTS url_analyses (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  url_hash TEXT NOT NULL,
  user_id TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('SEGURO', 'SOSPECHOSO', 'PELIGROSO')),
  positives INTEGER NOT NULL,
  total INTEGER NOT NULL,
  threat_type TEXT NOT NULL,
  explanation TEXT NOT NULL,
  cached INTEGER NOT NULL DEFAULT 0,
  analyzed_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_url_analyses_hash ON url_analyses(url_hash);
CREATE INDEX IF NOT EXISTS idx_url_analyses_user ON url_analyses(user_id, created_at DESC);
`;

const TTL_MS = 86_400_000; // 24h

function makeAnalysis(overrides: Partial<{
  id: string; url: string; urlHash: string; userId: string;
  riskLevel: 'SEGURO' | 'SOSPECHOSO' | 'PELIGROSO';
  positives: number; total: number; threatType: string;
  explanation: string; cached: boolean; analyzedAt: Date;
}> = {}): UrlAnalysis {
  return new UrlAnalysis(
    overrides.id ?? 'a-1',
    overrides.url ?? 'https://example.com',
    overrides.urlHash ?? 'abc123hash',
    overrides.userId ?? 'u-1',
    overrides.riskLevel ?? 'SEGURO',
    overrides.positives ?? 0,
    overrides.total ?? 70,
    overrides.threatType ?? 'clean',
    overrides.explanation ?? 'Este enlace parece seguro.',
    overrides.cached ?? false,
    overrides.analyzedAt ?? new Date('2025-06-01T12:00:00Z'),
  );
}

describe('SqliteUrlAnalysisRepository', () => {
  let db: Database.Database;
  let cache: InMemoryCache<UrlAnalysis>;
  let repo: SqliteUrlAnalysisRepository;

  beforeEach(() => {
    db = new Database(':memory:');
    db.exec(CREATE_URL_ANALYSES_TABLE);
    cache = new InMemoryCache<UrlAnalysis>(TTL_MS);
    repo = new SqliteUrlAnalysisRepository(db, cache, TTL_MS);
  });

  afterEach(() => {
    db.close();
  });

  // ─── save() ───

  it('save() persiste un análisis y lo retorna', async () => {
    const analysis = makeAnalysis();
    const saved = await repo.save(analysis);

    expect(saved.id).toBe('a-1');
    expect(saved.url).toBe('https://example.com');
    expect(saved.riskLevel).toBe('SEGURO');
  });

  it('save() almacena el análisis en caché', async () => {
    const analysis = makeAnalysis();
    await repo.save(analysis);

    expect(cache.has('abc123hash')).toBe(true);
    const cached = cache.get('abc123hash');
    expect(cached!.id).toBe('a-1');
  });

  it('save() actualiza un análisis existente (upsert)', async () => {
    await repo.save(makeAnalysis());
    const updated = makeAnalysis({ riskLevel: 'PELIGROSO', positives: 47 });
    const saved = await repo.save(updated);

    expect(saved.riskLevel).toBe('PELIGROSO');
    expect(saved.positives).toBe(47);
  });

  // ─── findByHash() ───

  it('findByHash() retorna desde caché si existe', async () => {
    const analysis = makeAnalysis();
    cache.set('abc123hash', analysis, TTL_MS);

    const found = await repo.findByHash('abc123hash');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('a-1');
    expect(found!.cached).toBe(true);
  });

  it('findByHash() consulta DB si no hay caché y almacena resultado en caché', async () => {
    await repo.save(makeAnalysis());
    cache.clear(); // Limpiar caché para forzar consulta a DB

    const found = await repo.findByHash('abc123hash');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('a-1');
    // Verificar que se almacenó en caché tras consulta a DB
    expect(cache.has('abc123hash')).toBe(true);
  });

  it('findByHash() retorna null si no existe en caché ni en DB', async () => {
    const found = await repo.findByHash('no-existe');
    expect(found).toBeNull();
  });

  it('findByHash() retorna el análisis más reciente cuando hay múltiples con mismo hash', async () => {
    await repo.save(makeAnalysis({ id: 'a-old', analyzedAt: new Date('2025-01-01T00:00:00Z') }));
    await repo.save(makeAnalysis({ id: 'a-new', analyzedAt: new Date('2025-06-01T00:00:00Z') }));
    cache.clear();

    const found = await repo.findByHash('abc123hash');
    expect(found!.id).toBe('a-new');
  });

  // ─── findRecentByUserId() ───

  it('findRecentByUserId() retorna análisis del usuario ordenados por fecha desc', async () => {
    await repo.save(makeAnalysis({ id: 'a-1', urlHash: 'h1', analyzedAt: new Date('2025-01-01T00:00:00Z') }));
    await repo.save(makeAnalysis({ id: 'a-2', urlHash: 'h2', analyzedAt: new Date('2025-06-01T00:00:00Z') }));
    await repo.save(makeAnalysis({ id: 'a-3', urlHash: 'h3', analyzedAt: new Date('2025-03-01T00:00:00Z') }));

    const results = await repo.findRecentByUserId('u-1', 10);

    expect(results).toHaveLength(3);
    expect(results[0].id).toBe('a-2');
    expect(results[1].id).toBe('a-3');
    expect(results[2].id).toBe('a-1');
  });

  it('findRecentByUserId() respeta el límite', async () => {
    await repo.save(makeAnalysis({ id: 'a-1', urlHash: 'h1' }));
    await repo.save(makeAnalysis({ id: 'a-2', urlHash: 'h2' }));
    await repo.save(makeAnalysis({ id: 'a-3', urlHash: 'h3' }));

    const results = await repo.findRecentByUserId('u-1', 2);
    expect(results).toHaveLength(2);
  });

  it('findRecentByUserId() retorna array vacío si el usuario no tiene análisis', async () => {
    const results = await repo.findRecentByUserId('u-inexistente', 10);
    expect(results).toHaveLength(0);
  });

  it('findRecentByUserId() no retorna análisis de otros usuarios', async () => {
    await repo.save(makeAnalysis({ id: 'a-1', userId: 'u-1', urlHash: 'h1' }));
    await repo.save(makeAnalysis({ id: 'a-2', userId: 'u-2', urlHash: 'h2' }));

    const results = await repo.findRecentByUserId('u-1', 10);
    expect(results).toHaveLength(1);
    expect(results[0].userId).toBe('u-1');
  });
});
