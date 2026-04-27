import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../../config/env.js';

/**
 * SQL de inicialización de la tabla `url_analyses`.
 * Se ejecuta con IF NOT EXISTS para ser idempotente.
 */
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
`;

const CREATE_INDEXES = `
CREATE INDEX IF NOT EXISTS idx_url_analyses_hash ON url_analyses(url_hash);
CREATE INDEX IF NOT EXISTS idx_url_analyses_user ON url_analyses(user_id, created_at DESC);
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
  dbInstance.exec(CREATE_URL_ANALYSES_TABLE);
  dbInstance.exec(CREATE_INDEXES);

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
