// Las mismas funciones que ai.js, pero resueltas en el servidor de Corte, que es quien tiene la clave.
import * as C from './ai-core.js';
export const { secsOf, cleanScript } = C;
let me; const yo = () => me ||= fetch('/api/yo').then(r => r.ok ? r.json() : null).catch(() => null).then(r => { if (!r) me = null; return r; });
export const sampler = async () => (await yo())?.ia ? {} : null;
export const canSearch = async () => !!(await yo())?.ia;
export const why = e => ({ sin_sesion: 'Tu sesión ha caducado. Recarga la página y vuelve a entrar.', sin_red: 'No hay conexión con el servidor.', rate_limited: 'Has hecho muchas peticiones seguidas. Espera un rato y prueba otra vez.', tope_dia: 'La demo ha llegado a su límite de hoy. Mañana vuelve a funcionar.', saturado: 'La IA está saturada ahora mismo. Prueba en unos minutos.', sin_clave: 'La IA no está configurada en el servidor.' })[e?.code] || C.why(e);
const b64 = a => { let s = ''; const u = new Uint8Array(a); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
async function call(fn, args, signal) {
  const pack = async v => v instanceof Blob ? { $img: b64(await v.arrayBuffer()), type: v.type } : Array.isArray(v) ? v.some(x => x instanceof Blob) ? Promise.all(v.map(pack)) : v : v instanceof Float32Array ? { $f32: b64(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) } : v;
  const o = []; for (const a of args) { if (a && typeof a === 'object' && !Array.isArray(a)) { const r = {}; for (const [k, v] of Object.entries(a)) if (k !== 'signal' && typeof v !== 'function') r[k] = k === 'an' ? { ...v, rms: fn === 'findClips' && v.rms ? await pack(v.rms) : null } : k === 'style' && v ? { ...v, logo: undefined, music: undefined, intro: undefined, outro: undefined } : await pack(v); o.push(r); } else o.push(a instanceof AbortSignal ? null : await pack(a)); }
  let r; try { r = await fetch('/api/ia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fn, args: o }), signal }); r = r.status === 401 ? { error: 'sin_sesion' } : await r.json(); }
  catch (e) { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); throw { code: 'sin_red' }; }
  if (r.error) throw { code: r.error }; return r.ok;
}
// Editar y buscar clips siguen funcionando sin servidor, con las reglas sencillas.
const orLocal = (fn, f) => async a => { try { return await call(fn, [a], a.signal); } catch (e) { if (e.name === 'AbortError') throw e; const r = await f(a); r.note = 'Edición básica: ' + why(e); return r; } };
export const makePlan = orLocal('makePlan', C.makePlan), findClips = orLocal('findClips', C.findClips);
export const lookAtExamples = (i, s, signal) => call('lookAtExamples', [i, s, null], signal);
const one = fn => a => call(fn, [a], a.signal);
export const findTrends = one('findTrends'), writeScript = one('writeScript'), changeScript = one('changeScript'), publishTexts = one('publishTexts'), coverIdeas = one('coverIdeas'), translate = one('translate'), planWeek = one('planWeek'), findChannel = one('findChannel'), readChannel = one('readChannel');
