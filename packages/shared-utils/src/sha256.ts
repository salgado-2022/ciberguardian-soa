import { createHash } from 'node:crypto';

/**
 * Calcula el hash SHA-256 de un string o Buffer.
 * Retorna el hash en formato hexadecimal lowercase.
 */
export function sha256(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}
