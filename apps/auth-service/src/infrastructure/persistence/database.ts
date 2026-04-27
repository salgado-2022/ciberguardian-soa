import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../../config/env.js';

/**
 * SQL de inicialización de la tabla `users`.
 * Se ejecuta con IF NOT EXISTS para ser idempotente.
 */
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

let dbInstance: Database.Database | null = null;

/**
 * Inicializa y retorna la instancia singleton de la base de datos SQLite.
 * Crea el directorio de datos si no existe y ejecuta las migraciones iniciales.
 */
export function getDatabase(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = config.DATABASE_URL;
  const dir = dirname(dbPath);

  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  dbInstance.exec(CREATE_USERS_TABLE);

  return dbInstance;
}

/**
 * Cierra la conexión a la base de datos.
 * Útil para tests y shutdown limpio.
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
