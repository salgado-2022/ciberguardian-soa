import Database from 'better-sqlite3';
import { User } from '@ciberguardian/domain';
import { SqliteUserRepository } from './sqlite-user-repository';

const CREATE_USERS_TABLE = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT,
  google_id TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);
`;

function makeUser(overrides: Partial<{ id: string; email: string; name: string; passwordHash: string; googleId: string | undefined }>  = {}): User {
  return new User(
    overrides.id ?? 'u-1',
    overrides.email ?? 'test@example.com',
    overrides.name ?? 'Test User',
    overrides.passwordHash ?? '$2b$12$hashedpassword',
    overrides.googleId,
    new Date('2025-01-01T00:00:00Z'),
    new Date('2025-01-01T00:00:00Z'),
  );
}

describe('SqliteUserRepository', () => {
  let db: Database.Database;
  let repo: SqliteUserRepository;

  beforeEach(() => {
    db = new Database(':memory:');
    db.pragma('foreign_keys = ON');
    db.exec(CREATE_USERS_TABLE);
    repo = new SqliteUserRepository(db);
  });

  afterEach(() => {
    db.close();
  });

  it('save() persiste un usuario y lo retorna', async () => {
    const user = makeUser();
    const saved = await repo.save(user);

    expect(saved.id).toBe('u-1');
    expect(saved.email).toBe('test@example.com');
    expect(saved.name).toBe('Test User');
    expect(saved.passwordHash).toBe('$2b$12$hashedpassword');
  });

  it('findByEmail() retorna el usuario correcto', async () => {
    await repo.save(makeUser());
    const found = await repo.findByEmail('test@example.com');

    expect(found).not.toBeNull();
    expect(found!.email).toBe('test@example.com');
  });

  it('findByEmail() retorna null si no existe', async () => {
    const found = await repo.findByEmail('noexiste@example.com');
    expect(found).toBeNull();
  });

  it('findById() retorna el usuario correcto', async () => {
    await repo.save(makeUser());
    const found = await repo.findById('u-1');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('u-1');
  });

  it('findById() retorna null si no existe', async () => {
    const found = await repo.findById('no-existe');
    expect(found).toBeNull();
  });

  it('save() actualiza un usuario existente (upsert)', async () => {
    await repo.save(makeUser());
    const updated = makeUser({ name: 'Nombre Actualizado' });
    const saved = await repo.save(updated);

    expect(saved.name).toBe('Nombre Actualizado');

    const found = await repo.findById('u-1');
    expect(found!.name).toBe('Nombre Actualizado');
  });

  it('updateLastLogin() actualiza la fecha de último login', async () => {
    await repo.save(makeUser());
    await repo.updateLastLogin('u-1');

    const row = db.prepare('SELECT last_login_at FROM users WHERE id = ?').get('u-1') as { last_login_at: string };
    expect(row.last_login_at).toBeTruthy();
  });

  it('delete() elimina el usuario', async () => {
    await repo.save(makeUser());
    await repo.delete('u-1');

    const found = await repo.findById('u-1');
    expect(found).toBeNull();
  });

  it('save() persiste usuario con googleId', async () => {
    const user = makeUser({ googleId: 'google-123' });
    const saved = await repo.save(user);

    expect(saved.googleId).toBe('google-123');
  });

  it('save() persiste usuario sin passwordHash (Google OAuth)', async () => {
    const user = makeUser({ passwordHash: '' });
    const saved = await repo.save(user);

    expect(saved.passwordHash).toBe('');
  });
});
