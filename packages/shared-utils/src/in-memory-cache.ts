/**
 * Caché en memoria con TTL automático.
 * Reemplaza Redis para el entorno local/demo.
 * TTL por defecto: 86400000 ms (24 horas).
 */
export class InMemoryCache<T> {
  private store: Map<string, { value: T; expiresAt: number }>;

  constructor(private defaultTtlMs: number = 86_400_000) {
    this.store = new Map();
  }

  /** Retorna el valor asociado a la clave, o undefined si no existe o está expirado. */
  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  /** Almacena un valor con TTL opcional (usa defaultTtlMs si no se especifica). */
  set(key: string, value: T, ttlMs?: number): void {
    const ttl = ttlMs ?? this.defaultTtlMs;
    this.store.set(key, { value, expiresAt: Date.now() + ttl });
  }

  /** Verifica si la clave existe y no está expirada. */
  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  /** Elimina una entrada de la caché. */
  delete(key: string): void {
    this.store.delete(key);
  }

  /** Elimina todas las entradas de la caché. */
  clear(): void {
    this.store.clear();
  }

  /** Retorna el número de entradas no expiradas. */
  size(): number {
    let count = 0;
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
      } else {
        count++;
      }
    }
    return count;
  }
}
