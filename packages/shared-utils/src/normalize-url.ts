/**
 * Normaliza una URL: lowercase del host, elimina fragmentos (#), ordena query params.
 * Diseñado para generar hashes SHA-256 consistentes de URLs equivalentes.
 */
export function normalizeUrl(url: string): string {
  const parsed = new URL(url);

  // Lowercase del host (protocol ya es lowercase por URL constructor)
  parsed.hostname = parsed.hostname.toLowerCase();

  // Eliminar fragmento
  parsed.hash = '';

  // Ordenar query params alfabéticamente
  const params = new URLSearchParams(parsed.search);
  const sorted = new URLSearchParams([...params.entries()].sort());
  parsed.search = sorted.toString();

  return parsed.toString();
}
