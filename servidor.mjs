// Servidor de Corte: entrega la app y habla con Claude. No recibe vídeos ni guarda lo que se escribe.
import http from 'node:http'; import { homedir } from 'node:os'; import fs from 'node:fs'; import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'; import { AsyncLocalStorage } from 'node:async_hooks'; import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const DIR = path.dirname(fileURLToPath(import.meta.url)), env = process.env;
if (process.argv[2] === 'codigo') { console.log(randomBytes(12).toString('base64url')); process.exit(); }
const LOG = path.join(env.DATOS || path.join(DIR, 'datos'), 'uso.jsonl');
if (process.argv[2] === 'uso') {
  const t = {}; for (const l of fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean) : []) { const u = JSON.parse(l), k = u.t.slice(0, 7) + ' ' + u.quien, o = t[k] ||= { peticiones: 0, entrada: 0, salida: 0, busquedas: 0 }; o.peticiones++; o.entrada += u.entrada; o.salida += u.salida; o.busquedas += u.busquedas; }
  console.table(t); process.exit();
}
const PORT = +env.PORT || 3000, HOST = env.HOST || '127.0.0.1', MODEL = env.MODELO || 'claude-opus-5-6', HOURLY = +env.LIMITE_HORA || 60, DAILY = +env.LIMITE_DIA || 0, local = HOST === '127.0.0.1' || HOST === 'localhost';
const sha = s => createHash('sha256').update(s).digest();
const users = [env.CLIENTES, env.CODIGO_DEMO?.trim() && 'demo:' + env.CODIGO_DEMO.trim()].filter(Boolean).join(',').split(',').map(s => s.trim()).filter(Boolean).map(s => { const i = s.indexOf(':'), code = s.slice(i + 1); if (i < 1 || code.length < 12) { console.error('CLIENTES y CODIGO_DEMO: cada cliente va como nombre:codigo, con códigos de 12 caracteres o más. Crea uno con: node servidor.mjs codigo'); process.exit(1); } return { name: s.slice(0, i), hash: sha(code) }; });
if (!users.length && !local) { console.error('Falta CLIENTES o CODIGO_DEMO. Sin códigos de acceso cualquiera gastaría tu saldo de IA.'); process.exit(1); }
const who = code => { const h = sha(code || ''); let r = null; for (const u of users) if (timingSafeEqual(u.hash, h)) r = u; return r; };
const session = q => users.length ? who(decodeURIComponent((q.headers.cookie || '').match(/(?:^|;\s*)corte=([^;]*)/)?.[1] || '')) : { name: 'local' };

/* ---------- Claude ---------- */
let client = null; try { client = env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN || env.ANTHROPIC_PROFILE || fs.existsSync(path.join(homedir(), '.config/anthropic')) ? new Anthropic() : null; } catch (e) { console.error(e.message); }
const ctx = new AsyncLocalStorage(), bad = code => Object.assign(new Error(code), { code });
const note = (m, fn, quien) => { const l = JSON.stringify({ t: new Date().toISOString(), quien, fn, modelo: m.model, entrada: (m.usage.input_tokens || 0) + (m.usage.cache_creation_input_tokens || 0) + (m.usage.cache_read_input_tokens || 0), salida: m.usage.output_tokens || 0, busquedas: m.usage.server_tool_use?.web_search_requests || 0 }); fs.promises.mkdir(path.dirname(LOG), { recursive: true }).then(() => fs.promises.appendFile(LOG, l + '\n')).catch(() => { }); console.log(l); };
function parse(t) {
  const s = t.replace(/```(?:json)?/g, ''), z = s.lastIndexOf('}'); 
  for (let i = s.indexOf('{'); i >= 0 && i < z; i = s.indexOf('{', i + 1)) { try { return JSON.parse(s.slice(i, z + 1)); } catch { } }
  throw bad('invalid_json');
}
const sample = {
  limits: async () => ({ webSearch: {}, images: { maxCount: 20 } }),
  async json(prompt, { images = [], webSearch, webFetch } = {}) {
    const { signal, fn, name } = ctx.getStore(), messages = [{ role: 'user', content: [...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.$img } })), { type: 'text', text: prompt }] }];
    try {
      let box = '';
      for (let turn = 0; turn < 5; turn++) {
        const m = await client.beta.messages.stream({ model: MODEL, max_tokens: 64000, output_config: { effort: 'medium' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', messages, ...(webSearch ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8 }, ...(webFetch ? [{ type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 6 }] : [])] } : {}), ...(box ? { container: box } : {}) }, { signal }).finalMessage();
        note(m, fn, name);
        if (m.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: m.content }); box = m.container?.id || ''; continue; }
        if (m.stop_reason === 'refusal') throw bad('refused');
        if (m.stop_reason !== 'end_turn') throw bad('invalid_json');
        return parse(m.content.filter(b => b.type === 'text').map(b => b.text).join(''));
      }
      throw bad('invalid_json');
    } catch (e) {
      if (signal.aborted) throw bad('cancelled'); if (!(e instanceof Anthropic.APIError)) throw e;
      console.error('Claude:', e.status ?? '', e.type ?? e.name, e.requestID ?? '');
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw bad('sin_clave');
      throw bad(e instanceof Anthropic.RateLimitError || e.type === 'overloaded_error' || e.type === 'rate_limit_error' ? 'saturado' : 'upstream_error');
    }
  },
};
// Datos públicos de un canal de YouTube por su API oficial. Sin YOUTUBE_API_KEY se usa solo la búsqueda.
async function youtube(link) {
  const key = env.YOUTUBE_API_KEY, m = String(link).match(/youtube\.com\/(?:(@[^/?#\s]+)|channel\/(UC[\w-]{22}))/i); if (!key || !m) return null;
  const { signal } = ctx.getStore(), get = async (p, q) => { const r = await fetch(`${env.YOUTUBE_API_URL || 'https://www.googleapis.com'}/youtube/v3/${p}?${new URLSearchParams(q)}`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }); if (!r.ok) throw new Error('YouTube ' + r.status); return r.json(); };
  const c = (await get('channels', { part: 'snippet,statistics,contentDetails', ...(m[2] ? { id: m[2] } : { forHandle: decodeURIComponent(m[1]) }) })).items?.[0]; if (!c) return null;
  const ids = (await get('playlistItems', { part: 'contentDetails', maxResults: 50, playlistId: c.contentDetails.relatedPlaylists.uploads })).items?.map(i => i.contentDetails.videoId) || [], v = ids.length ? (await get('videos', { part: 'snippet,statistics,contentDetails', id: ids.join(',') })).items || [] : [];
  return { nombre: c.snippet.title, descripcion: c.snippet.description?.slice(0, 1000), pais: c.snippet.country, suscriptores: c.statistics.subscriberCount, videos: v.map(i => ({ titulo: i.snippet.title, fecha: i.snippet.publishedAt?.slice(0, 10), visitas: i.statistics?.viewCount, duracion: i.contentDetails?.duration })) };
}
globalThis.claude = { use: async () => client ? sample : null, channel: l => youtube(l).catch(e => { console.error(e.message); return null; }) };
const AI = await import('./site/ai.js'), FNS = new Set(['makePlan', 'lookAtExamples', 'findTrends', 'writeScript', 'changeScript', 'findClips', 'publishTexts', 'coverIdeas', 'translate', 'planWeek', 'findChannel', 'readChannel']);
const IMG = /^image\/(jpeg|png|webp|gif)$/;
const revive = (k, v) => { if (v && typeof v === 'object') { if (typeof v.$f32 === 'string') { const b = Buffer.from(v.$f32, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); } if ('$img' in v && (typeof v.$img !== 'string' || !IMG.test(v.type))) throw bad('bad_request'); } return v; };

/* ---------- archivos ---------- */
const TYPE = { js: 'text/javascript', html: 'text/html; charset=utf-8', css: 'text/css', wasm: 'application/wasm', json: 'application/json', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' }, files = new Map();
const walk = (d, u = '/') => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name), u + f.name + '/') : files.set(u + f.name, { file: path.join(d, f.name) }); };
walk(path.join(DIR, 'site')); files.set('/ai-core.js', files.get('/ai.js')); walk(path.join(DIR, 'web'));
let html = fs.readFileSync(path.join(DIR, 'site/index.html'), 'utf8').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/, '<link rel="stylesheet" href="fuentes.css"><link rel="manifest" href="manifest.webmanifest">').replace('src="app.js"', 'src="web.js"').replace(/<meta name="claude:search"[^>]*>\n?/, '');
const mapHash = createHash('sha256').update(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).digest('base64');
const shell = [...files.keys()].filter(f => !/^\/(lib|models)\/|index\.html|sw\.js/.test(f)), ver = createHash('sha256').update(html); for (const f of shell) ver.update(fs.readFileSync(files.get(f).file)); const version = ver.digest('hex').slice(0, 12);
files.set('/', { body: Buffer.from(html), type: TYPE.html }); files.delete('/index.html');
files.set('/sw.js', { body: Buffer.from(fs.readFileSync(path.join(DIR, 'web/sw.js'), 'utf8').replace('__VERSION__', version).replace('__LISTA__', JSON.stringify(['/', ...shell]))), type: TYPE.js });
const HEAD = { 'content-security-policy': `default-src 'none'; script-src 'self' 'wasm-unsafe-eval' blob: 'sha256-${mapHash}'; worker-src 'self' blob:; connect-src 'self' blob: data:; img-src 'self' blob: data:; media-src blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000' };
const json = (r, s, o, h = {}) => r.writeHead(s, { ...HEAD, 'content-type': 'application/json', 'cache-control': 'no-store', ...h }).end(JSON.stringify(o));
const body = (q, max) => new Promise((ok, no) => { const c = []; let n = 0; q.on('data', d => { n += d.length; if (n > max) { no(bad('demasiado_grande')); q.pause(); } else c.push(d); }); q.on('end', () => ok(Buffer.concat(c).toString())); q.on('error', no); });

/* ---------- peticiones ---------- */
const hits = new Map(), busy = new Map();
// Tope de todos juntos por día (LIMITE_DIA): protege el saldo mientras es una demo.
let day = '', used = 0;
const spent = () => { const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; } return DAILY && used >= DAILY; };
const limited = n => { const t = Date.now(), a = (hits.get(n) || []).filter(x => t - x < 36e5); hits.set(n, a); if (a.length >= HOURLY || (busy.get(n) || 0) >= 3) return true; a.push(t); return false; };
const server = http.createServer(async (q, r) => {
  const p = q.url.split('?')[0];
  try {
    if (p === '/salud') return r.writeHead(200, HEAD).end('ok');
    if (p.startsWith('/api/')) {
      if (p === '/api/yo') { const u = session(q); return u ? json(r, 200, { nombre: u.name, ia: !!client }) : json(r, 401, {}); }
      if (q.method !== 'POST') return json(r, 405, {});
      const ck = (v, age) => `corte=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`;
      if (p === '/api/salir') return json(r, 200, {}, { 'set-cookie': ck('', 0) });
      if (!/^application\/json/.test(q.headers['content-type'] || '')) return json(r, 415, {});
      if (p === '/api/entrar') { const c = String(JSON.parse(await body(q, 2000)).codigo || ''); if (who(c)) return json(r, 200, {}, { 'set-cookie': ck(encodeURIComponent(c), 31536000) }); await new Promise(f => setTimeout(f, 600)); return json(r, 401, {}); }
      if (p !== '/api/ia') return json(r, 404, {});
      const u = session(q); if (!u) return json(r, 401, {});
      if (!client) return json(r, 200, { error: 'sin_clave' });
      const { fn, args } = JSON.parse(await body(q, 24e6), revive); if (!FNS.has(fn) || !Array.isArray(args)) return json(r, 400, { error: 'bad_request' });
      if (spent()) return json(r, 200, { error: 'tope_dia' }); if (limited(u.name)) return json(r, 200, { error: 'rate_limited' }); used++;
      const ac = new AbortController(), beat = setInterval(() => r.write(' '), 10000); r.on('close', () => { clearInterval(beat); ac.abort(); });
      // La respuesta empieza ya y late cada 10 s: así ningún intermediario corta una búsqueda larga.
      r.writeHead(200, { ...HEAD, 'content-type': 'application/json', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); r.write(' '); busy.set(u.name, (busy.get(u.name) || 0) + 1);
      let o; try { const a = args.map(x => x && typeof x === 'object' && !Array.isArray(x) ? { ...x, signal: ac.signal } : x); o = { ok: await ctx.run({ signal: ac.signal, fn, name: u.name }, () => AI[fn](...a)) }; }
      catch (e) { if (!e?.code && e?.name !== 'AbortError') console.error(fn, e?.message); o = { error: typeof e?.code === 'string' ? e.code : 'upstream_error' }; }
      finally { clearInterval(beat); busy.set(u.name, busy.get(u.name) - 1); }
      return r.end(JSON.stringify(o));
    }
    const f = files.get(p); if (!f || !['GET', 'HEAD'].includes(q.method)) return r.writeHead(f ? 405 : 404, HEAD).end();
    const type = f.type || TYPE[p.split('.').pop()] || 'application/octet-stream', big = /^\/(lib|models)\//.test(p), st = f.body ? null : fs.statSync(f.file), tag = `"${st ? st.size.toString(36) + '-' + st.mtimeMs.toString(36) : version}"`, h = { ...HEAD, 'content-type': type, etag: tag, 'cache-control': big ? 'public, max-age=604800' : 'no-cache' };
    if (q.headers['if-none-match'] === tag) return r.writeHead(304, h).end();
    r.writeHead(200, { ...h, 'content-length': st ? st.size : f.body.length }); if (q.method === 'HEAD') return r.end();
    f.body ? r.end(f.body) : fs.createReadStream(f.file).on('error', () => r.destroy()).pipe(r);
  } catch (e) { if (r.headersSent) return r.destroy(); json(r, e.code === 'demasiado_grande' ? 413 : e instanceof SyntaxError || e.code === 'bad_request' ? 400 : 500, { error: 'bad_request' }); if (!(e instanceof SyntaxError) && !e.code) console.error(e); }
});
server.requestTimeout = 120000;
server.listen(PORT, HOST, () => console.log(`Corte en http://${HOST}:${PORT} · ${users.length || 'sin'} clientes · IA ${client ? 'lista' : 'sin clave: solo edición básica'}`));
