// Borradores y estilos: solo en este dispositivo (IndexedDB).
let dbp;
const ALL = ['drafts', 'files', 'styles', 'kv', 'scripts', 'plan'];
const db = () => dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('corte', 3);
  r.onupgradeneeded = () => { for (const s of ALL) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); }; r.onerror = () => { dbp = null; no(r.error); };
});
const tx = async (st, mode, f) => {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
};
export const all = s => tx(s, 'readonly', t => t.objectStore(s).getAll());
export const get = (s, id) => tx(s, 'readonly', t => t.objectStore(s).get(id));
export const put = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).put(v));
export const del = (s, id) => tx(s, 'readwrite', t => t.objectStore(s).delete(id));
// La ficha del borrador y sus vídeos van juntos: o se guardan o se borran los dos.
// El original se guarda una sola vez aunque salgan de él varios clips.
export const saveDraft = (d, files, src) => tx(['drafts', 'files'], 'readwrite', t => { const f = t.objectStore('files'); t.objectStore('drafts').put(d); if (files) f.put({ id: d.id, ...files }); if (src) { const k = f.getKey('src-' + d.srcId); k.onsuccess = () => { if (!k.result) f.put({ id: 'src-' + d.srcId, src }); }; } });
export const source = async (d, f) => f.src || (await get('files', 'src-' + d.srcId))?.src;
export const delDraft = id => tx(['drafts', 'files'], 'readwrite', t => { const D = t.objectStore('drafts'), f = t.objectStore('files'), g = D.getAll(); g.onsuccess = () => { const me = g.result.find(d => d.id === id); D.delete(id); f.delete(id); if (me?.srcId && !g.result.some(d => d.id !== id && d.srcId === me.srcId)) f.delete('src-' + me.srcId); }; });
export const wipe = () => tx(ALL, 'readwrite', t => { for (const s of ALL) t.objectStore(s).clear(); });
