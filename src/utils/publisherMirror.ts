export interface MirrorEstimate {
  count: number;
  bytes: number;
  unknown: number;
  complete: boolean;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const unit = Math.min(4, Math.floor(Math.log2(bytes) / 10));
  return `${(bytes / 1024 ** unit).toFixed(2)} ${['B', 'KiB', 'MiB', 'GiB', 'TiB'][unit]}`;
}

const samePublisher = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Core follows a name across all services. Do not restrict this inventory to music.
export async function estimateMirror(name: string, signal: AbortSignal): Promise<MirrorEstimate> {
  const totals = { count: 0, bytes: 0, unknown: 0, complete: false };
  const seen = new Set<string>();
  for (let offset = 0, page = 0; page < 100; page++) {
    const params = new URLSearchParams({ name, mode: 'ALL', exactmatchnames: 'true',
      includemetadata: 'false', limit: '500', offset: String(offset) });
    const response = await fetch(`/arbitrary/resources/search?${params}`, { signal });
    if (!response.ok) throw new Error('Publisher data unavailable');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid resource list');
    if (!rows.length) return { ...totals, complete: true };
    const before = totals.count;
    for (const row of rows) {
      if (typeof row?.name !== 'string' || !samePublisher(row.name, name) || typeof row.service !== 'string') continue;
      const key = JSON.stringify([row.service, row.identifier ?? null]);
      if (seen.has(key)) continue;
      seen.add(key);
      totals.count++;
      if (Number.isSafeInteger(row.size) && row.size > 0) totals.bytes += row.size;
      else totals.unknown++;
    }
    if (totals.count === before) return totals;
    offset += rows.length;
  }
  return totals;
}

export async function followPublisher(name: string, request = qortalRequest) {
  const call = async (options: QortalRequestOptions) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([request(options), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Hub did not respond')), 30000);
      })]);
    } finally { clearTimeout(timer); }
  };
  const list_name = 'followedNames';
  const contains = async () => {
    const entries: unknown = await call({ action: 'GET_LIST_ITEMS', list_name });
    if (!Array.isArray(entries) || !entries.every(value => typeof value === 'string')) throw new Error('List unavailable');
    return entries.some(entry => samePublisher(entry, name));
  };
  if (await contains()) return 'already';
  const result = await call({ action: 'ADD_LIST_ITEMS', list_name, items: [name] });
  if (result === false || result?.error || !await contains()) throw new Error('Follow was not confirmed');
  return 'added';
}
