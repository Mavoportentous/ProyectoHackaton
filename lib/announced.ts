// Registro compartido de pagos ya anunciados en voz alta.
// La pantalla de cobro y la escucha global pueden ver el mismo pago casi al mismo tiempo:
// el primero que lo marca lo anuncia y el otro se calla. Así ningún pago se dice dos veces.

const STORAGE_KEY = "pagado-anunciados";
const MAX_IDS = 200;

let ids: string[] | null = null;

function load(): string[] {
  if (ids) return ids;
  ids = [];
  try {
    const raw = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) : null;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === "string").slice(-MAX_IDS);
  } catch {
    /* sin sessionStorage: solo en memoria */
  }
  return ids;
}

/**
 * Marca un pago como anunciado. Devuelve `true` si es la primera vez (hay que anunciarlo)
 * y `false` si ya se había anunciado.
 */
export function markAnnounced(transactionId: string): boolean {
  const list = load();
  if (list.includes(transactionId)) return false;
  list.push(transactionId);
  if (list.length > MAX_IDS) list.splice(0, list.length - MAX_IDS);
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* sin sessionStorage: solo en memoria */
  }
  return true;
}

/** Solo para pruebas. */
export function resetAnnounced(): void {
  ids = null;
}
