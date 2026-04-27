import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../../config/env.js';

/**
 * SQL de inicialización de la tabla `notification_subscriptions`.
 * Se ejecuta con IF NOT EXISTS para ser idempotente.
 */
const CREATE_SUBSCRIPTIONS_TABLE = `
CREATE TABLE IF NOT EXISTS notification_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  analysis_id TEXT NOT NULL,
  url TEXT NOT NULL,
  last_known_risk_level TEXT NOT NULL CHECK (last_known_risk_level IN ('SEGURO', 'SOSPECHOSO', 'PELIGROSO')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, analysis_id)
);
`;

const CREATE_SUBSCRIPTIONS_USER_INDEX = `
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON notification_subscriptions(user_id);
`;

/**
 * SQL de inicialización de la tabla `notification_alerts`.
 */
const CREATE_ALERTS_TABLE = `
CREATE TABLE IF NOT EXISTS notification_alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL REFERENCES notification_subscriptions(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  previous_risk_level TEXT NOT NULL,
  new_risk_level TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const CREATE_ALERTS_USER_INDEX = `
CREATE INDEX IF NOT EXISTS idx_alerts_user ON notification_alerts(user_id, created_at DESC);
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
  dbInstance.exec(CREATE_SUBSCRIPTIONS_TABLE);
  dbInstance.exec(CREATE_SUBSCRIPTIONS_USER_INDEX);
  dbInstance.exec(CREATE_ALERTS_TABLE);
  dbInstance.exec(CREATE_ALERTS_USER_INDEX);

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
