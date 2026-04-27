/**
 * Genera un par de claves RSA 2048-bit para firma JWT RS256.
 *
 * Las claves se guardan en ./keys/public.pem y ./keys/private.pem.
 * Si los archivos ya existen, no se sobrescriben.
 * Si el directorio ./keys/ no existe, se crea automáticamente.
 */

import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KEYS_DIR = join(process.cwd(), 'keys');
const PRIVATE_KEY_PATH = join(KEYS_DIR, 'private.pem');
const PUBLIC_KEY_PATH = join(KEYS_DIR, 'public.pem');

function main(): void {
  if (existsSync(PRIVATE_KEY_PATH) && existsSync(PUBLIC_KEY_PATH)) {
    console.log('Las claves RSA ya existen en ./keys/. No se generan nuevas.');
    return;
  }

  if (!existsSync(KEYS_DIR)) {
    mkdirSync(KEYS_DIR, { recursive: true });
    console.log('Directorio ./keys/ creado.');
  }

  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  writeFileSync(PRIVATE_KEY_PATH, privateKey, { mode: 0o600 });
  writeFileSync(PUBLIC_KEY_PATH, publicKey, { mode: 0o644 });

  console.log('Par de claves RSA 2048-bit generado exitosamente:');
  console.log(`  Clave privada: ${PRIVATE_KEY_PATH}`);
  console.log(`  Clave pública: ${PUBLIC_KEY_PATH}`);
}

main();
