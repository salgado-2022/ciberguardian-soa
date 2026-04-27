import { normalizeUrl } from '@ciberguardian/shared-utils';
import { InvalidUrlError } from './errors/invalid-url.error.js';

/**
 * Valida que la URL comience con http:// o https:// y la normaliza
 * usando la función compartida de shared-utils (lowercase host,
 * eliminar fragmentos, ordenar query params).
 *
 * @param url URL a validar y normalizar.
 * @returns URL normalizada lista para hashear con SHA-256.
 * @throws {InvalidUrlError} Si la URL no comienza con http:// o https://.
 *
 * Validates: Requirements 3.1
 */
export function validateAndNormalizeUrl(url: string): string {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    throw new InvalidUrlError();
  }

  return normalizeUrl(url);
}
