import Database from 'better-sqlite3';
import { FileAnalysis } from '@ciberguardian/domain';
import { InMemoryCache } from '@ciberguardian/shared-utils';
import { SqliteFileAnalysisRepository } from './sqlite-file-analysis-repository';

const CREATE_FILE_ANALYSES_TABLE = `
CREATE TABLE IF NOT EXISTS file_analyses (
  id TEXT PRIMARY KEY,
  file_name TEXT NOT NULL,
  file_hash TEXT NOT NULL,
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
CREATE INDEX IF NOT EXISTS idx_file_analyses_hash ON file_analyses(file_hash);
`;

const TTL_MS = 86_400_000; // 24h

function makeAnalysis(overrides: Partial<{
  id: string; fileName: string; fileHash: string; userId: string;
  riskLevel: 'SEGURO' | 'SOSPECHOSO' | 'PELIGROSO';
  positives: number; total: number; threatType: string;
  explanation: string; cached: boolean; analyzedAt: Date;
}> = {}): FileAnalysis {
  return new FileAnalysis(
    overrides.id ?? 'fa-1',
    overrides.fileName ?? 'documento.pdf',
    overrides.fileHash ?? 'abc123filehash',
    overrides.userId ?? 'u-1',
    overrides.riskLevel ?? 'SEGURO',
    overrides.positives ?? 0,
    overrides.total ?? 70,
    overrides.threatType ?? 'clean',
    overrides.explanation ?? 'Este archivo parece seguro.',
    overrides.cached ?? false,
    overrides.analyzedAt ?? new Date('2025-06-01T12:00:00Z'),
  );
}

describe('SqliteFileAnalysisRepository', () => {
  let db: Database.Database;
  let cache: InMemoryCache<FileAnalysis>;
  let repo: SqliteFileAnalysisRepository;

  beforeEach(() => {
    db = new Database(':memory:');
    db.exec(CREATE_FILE_ANALYSES_TABLE);
    cache = new InMemoryCache<FileAnalysis>(TTL_MS);
    repo = new SqliteFileAnalysisRepository(db, cache, TTL_MS);
  });

  afterEach(() => {
    db.close();
  });

  // ─── save() ───

  it('save() persiste un análisis y lo retorna', async () => {
    const analysis = makeAnalysis();
    const saved = await repo.save(analysis);

    expect(saved.id).toBe('fa-1');
    expect(saved.fileName).toBe('documento.pdf');
    expect(saved.riskLevel).toBe('SEGURO');
  });

  it('save() almacena el análisis en caché por fileHash', async () => {
    const analysis = makeAnalysis();
    await repo.save(analysis);

    expect(cache.has('abc123filehash')).toBe(true);
    const cached = cache.get('abc123filehash');
    expect(cached!.id).toBe('fa-1');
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
    cache.set('abc123filehash', analysis, TTL_MS);

    const found = await repo.findByHash('abc123filehash');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('fa-1');
    expect(found!.cached).toBe(true);
  });

  it('findByHash() consulta DB si no hay caché y almacena resultado en caché', async () => {
    await repo.save(makeAnalysis());
    cache.clear();

    const found = await repo.findByHash('abc123filehash');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('fa-1');
    expect(cache.has('abc123filehash')).toBe(true);
  });

  it('findByHash() retorna null si no existe en caché ni en DB', async () => {
    const found = await repo.findByHash('no-existe');
    expect(found).toBeNull();
  });

  it('findByHash() retorna el análisis más reciente cuando hay múltiples con mismo hash', async () => {
    await repo.save(makeAnalysis({ id: 'fa-old', analyzedAt: new Date('2025-01-01T00:00:00Z') }));
    await repo.save(makeAnalysis({ id: 'fa-new', analyzedAt: new Date('2025-06-01T00:00:00Z') }));
    cache.clear();

    const found = await repo.findByHash('abc123filehash');
    expect(found!.id).toBe('fa-new');
  });
});
