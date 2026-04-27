import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../../config/env.js';

/**
 * SQL de inicialización de la tabla `community_reports`.
 * Se ejecuta con IF NOT EXISTS para ser idempotente.
 */
const CREATE_REPORTS_TABLE = `
CREATE TABLE IF NOT EXISTS community_reports (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga')),
  channel TEXT NOT NULL CHECK (channel IN ('WhatsApp', 'Email', 'SMS', 'Redes Sociales', 'Otro')),
  description TEXT,
  user_id TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const CREATE_REPORTS_CITY_INDEX = `
CREATE INDEX IF NOT EXISTS idx_reports_city ON community_reports(city);
`;

const CREATE_REPORTS_CREATED_INDEX = `
CREATE INDEX IF NOT EXISTS idx_reports_created ON community_reports(created_at DESC);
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
  dbInstance.exec(CREATE_REPORTS_TABLE);
  dbInstance.exec(CREATE_REPORTS_CITY_INDEX);
  dbInstance.exec(CREATE_REPORTS_CREATED_INDEX);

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
