// Descarga Transformers.js de npm al instalar y comprueba que es exactamente el archivo esperado.
import fs from 'node:fs'; import path from 'node:path'; import { gunzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const URL_ = 'https://registry.npmjs.org/@huggingface/transformers/-/transformers-4.3.2.tgz', FILE = 'package/dist/transformers.min.js', SHA = '8b5a3171f8876bab2b1820a7d65eb87628e3d30bb5ea85b9dd398e76eb34decb';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site/lib/transformers.js'), sha = b => createHash('sha256').update(b).digest('hex');
if (fs.existsSync(out) && sha(fs.readFileSync(out)) === SHA) process.exit();
const r = await fetch(URL_); if (!r.ok) throw new Error('npm respondió ' + r.status);
const t = gunzipSync(Buffer.from(await r.arrayBuffer())), str = (a, n) => t.toString('utf8', a, a + n).replace(/\0.*$/s, '');
let body = null; for (let p = 0; p + 512 <= t.length && t[p];) { const size = parseInt(str(p + 124, 12), 8) || 0; if (str(p, 100) === FILE) { body = t.subarray(p + 512, p + 512 + size); break; } p += 512 + Math.ceil(size / 512) * 512; }
if (!body || sha(body) !== SHA) throw new Error('Transformers.js no coincide con la versión esperada.');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, body); console.log('Transformers.js 4.3.2 listo');
