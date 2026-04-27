import type Database from 'better-sqlite3';
import { User, type IUserRepository } from '@ciberguardian/domain';

/** Fila cruda de la tabla `users` en SQLite (snake_case). */
interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string | null;
  google_id: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

/**
 * Implementación SQLite del repositorio de usuarios.
 * Usa better-sqlite3 (síncrono) envuelto en Promises para cumplir la interfaz IUserRepository.
 */
export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: Database.Database) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    return row ? this.toEntity(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? this.toEntity(row) : null;
  }

  async save(user: User): Promise<User> {
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO users (id, email, name, password_hash, google_id, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           email = excluded.email,
           name = excluded.name,
           password_hash = excluded.password_hash,
           google_id = excluded.google_id,
           updated_at = excluded.updated_at,
           last_login_at = excluded.last_login_at`,
      )
      .run(
        user.id,
        user.email,
        user.name,
        user.passwordHash || null,
        user.googleId || null,
        user.createdAt.toISOString(),
        now,
        null,
      );

    const saved = await this.findById(user.id);
    return saved!;
  }

  async updateLastLogin(id: string): Promise<void> {
    const now = new Date().toISOString();

    this.db
      .prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?')
      .run(now, now, id);
  }

  async delete(id: string): Promise<void> {
    this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }

  /**
   * Convierte una fila SQLite (snake_case) a la entidad User (camelCase).
   */
  private toEntity(row: UserRow): User {
    return new User(
      row.id,
      row.email,
      row.name,
      row.password_hash ?? '',
      row.google_id ?? undefined,
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }
}
