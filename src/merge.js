// Shared by the browser and the server. Merges two copies of a project without losing edits.
// Every list item has an id and `u` (time of its last edit). The newest copy of each item wins.
// Deleted items stay as { del: true } so a delete is not undone by an older copy.
export const LISTS = ["members", "phases", "tasks", "docs", "tools", "tips"];

export function merge(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a, meta: (b.meta?.u || 0) > (a.meta?.u || 0) ? b.meta : a.meta };
  for (const k of LISTS) {
    const m = new Map();
    for (const x of [...(a[k] || []), ...(b[k] || [])]) {
      const y = m.get(x.id);
      if (!y || x.u > y.u) m.set(x.id, x);
    }
    out[k] = [...m.values()];
  }
  return out;
}
