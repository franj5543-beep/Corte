import * as P from './plan.js';
import * as S from './store.js';
import * as AI from './ai.js';
import { makeScripts } from './guiones.js';
import { makeCover } from './portada.js';
import { makeFuncs } from './funciones.js';
import { makeCalendar } from './calendario.js';
import { makeProfile } from './perfil.js';
let E;                                       // el motor se carga aparte para que la portada aparezca enseguida
const $ = s => document.querySelector(s), main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const mb = b => b > 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(0.1, b / 1e6).toFixed(1).replace('.', ',') + ' MB';
const mobile = matchMedia('(pointer:coarse)').matches;
const pref = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let want = '', wantClips = false, wantOpts = false, wantDo = '', ia = false, B = null, J = null, styles = [], busy = null, urls = [], editing = null;
const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
const freeUrls = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4500); };
function ask(title, body, yes, input) {
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${body ? `<p>${esc(body)}</p>` : ''}${input != null ? `<input id="dlg-in" aria-label="${esc(title)}" value="${esc(input)}" maxlength="80">` : ''}<div class="row"><button class="hot grow" value="y">${esc(yes)}</button><button value="n" class="grow">Cancelar</button></div></form>`;
  d.returnValue = 'n'; d.showModal();
  return new Promise(r => d.onclose = () => r(d.returnValue !== 'y' ? null : input != null ? $('#dlg-in').value.trim() || input : true));
}
const fail = e => { if (e?.name === 'AbortError') return; console.error(e); toast(e instanceof (E?.UserError || Error) ? e.message : /quota|space/i.test(e?.name + e?.message) ? 'No queda espacio en este dispositivo. Borra algún borrador.' : 'Algo ha fallado. Tu vídeo original no se ha tocado; prueba otra vez.'); };

// Botón que espera a Claude: se bloquea, gira y se puede volver a pulsar si falla.
async function wait(b, f) {
  if (b.disabled) return; const old = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spin"></span>' + old;
  try { if (!await AI.sampler()) return toast('Esto necesita Claude y aquí no está disponible.'); await f(); }
  catch (e) { console.warn(e); if (e?.name !== 'AbortError' && e?.code !== 'cancelled') toast(AI.why(e)); }
  finally { b.disabled = false; b.innerHTML = old; }
}
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { toast('No se ha podido copiar aquí.'); } };

/* ---------- piezas visuales ---------- */
const ico = (d, s = 24) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { up: '<path d="M12 16V4M7 9l5-5 5 5M4 15v5h16v-5"/>', down: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>', save: '<path d="M6 4h12v16l-6-4-6 4z"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', undo: '<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>', redo: '<path d="m16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h3"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>' };
// Aspectos listos para usar. Funcionan como un estilo guardado, pero no se pueden modificar.
const look = (id, name, text, plan) => ({ id: 'look-' + id, name, text, builtin: true, instr: text, plan: P.cleanPlan(plan, 9e9) });
const LOOKS = [
  look('viral', 'Viral', 'Abre con tu mejor frase, zooms y palabras gigantes', { format: '9:16', silence: { on: true, max: .22 }, hook: { on: true }, sfx: { on: true, vol: .3 }, trans: 'golpe', subs: { on: true, key: true, size: 1.35, color: '#ffffff', hi: '#ffe14d', upper: true, words: 3, pos: 'abajo' }, zoom: { on: true, amount: .18 }, color: { brightness: 1.04, contrast: 1.08, saturation: 1.15 } }),
  look('caja', 'Titular', 'Frases en caja amarilla, muy fáciles de leer', { format: '9:16', silence: { on: true, max: .35 }, hook: { on: true }, subs: { on: true, key: true, size: 1.05, color: '#23101a', stroke: '#ffe14d', hi: '#e0103c', look: 'caja', words: 4, pos: 'abajo' }, zoom: { on: true, amount: .1 } }),
  look('limpio', 'Limpio', 'Sobrio, con subtítulos pequeños y sin zooms', { format: '4:5', silence: { on: true, max: .5 }, subs: { on: true, size: .75, color: '#ffffff', look: 'sombra', highlight: false, words: 6, pos: 'abajo' } }),
  look('podcast', 'Podcast', 'Pausas naturales y frases largas en rojo', { format: '9:16', silence: { on: true, max: .8 }, subs: { on: true, size: 1, color: '#ffffff', stroke: '#e0103c', hi: '#ffffff', look: 'caja', words: 5, pos: 'abajo' } }),
  look('youtube', 'YouTube', 'Horizontal, ágil y sin subtítulos encima', { format: '16:9', silence: { on: true, max: .4 }, hook: { on: true }, zoom: { on: true, amount: .1 }, color: { brightness: 1, contrast: 1.06, saturation: 1.08 } }),
  look('directo', 'Directo', 'Tu cámara arriba y el juego debajo', { format: '9:16', fit: 'dividida', silence: { on: true, max: .8 }, subs: { on: true, size: 1.15, color: '#ffffff', hi: '#5fe3ff', upper: true, words: 3, pos: 'centro' }, zoom: { on: false }, sfx: { on: true, vol: .4 } }),
];
const ratio = f => (P.FORMATS[f] || .8).toFixed(4);
const GAME = '<svg class="who game" viewBox="0 0 90 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="90" height="100" fill="#2b2a6b"/><path d="M0 62 20 40l16 16 18-26 36 34v36H0z" fill="#4b46a8"/><path d="M0 78h90v22H0z" fill="#17c3a2"/><path d="M12 66h20v5H12zM54 56h22v5H54z" fill="#ffe14d"/><rect x="40" y="66" width="10" height="12" rx="2" fill="#f5294f"/><path d="M6 7h30v4H6z" fill="#f5294f"/><circle cx="80" cy="9" r="4" fill="#ffe14d"/></svg>';
const outline = c => [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, y]) => `${x * .07}em ${y * .07}em 0 ${c}`).join(',');
// Fotograma dibujado con los subtítulos tal y como los pone el motor.
function frame(plan, words = ['así', 'de', 'fácil'], live) {
  const u = plan.subs, n = Math.min(words.length, u.words), box = u.look === 'caja';
  return `<span class="fr" style="aspect-ratio:${ratio(plan.format)}"${P.FORMATS[plan.format] > 1.2 ? ' data-wide' : ''}>${plan.fit === 'dividida' ? GAME : ''}<svg class="who${plan.fit === 'dividida' ? ' top' : ''}" viewBox="${P.FORMATS[plan.format] > 1.2 ? '-55 12 200 113' : plan.fit === 'dividida' ? '0 18 90 80' : '0 0 90 160'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#creator"/></svg>${u.on ? `<span class="cap ${u.pos}" style="font-size:${(9.4 * u.size).toFixed(1)}cqmin;color:${u.color};${box ? '' : `text-shadow:${u.look === 'sombra' ? '0 .06em .28em #000c' : outline(u.stroke)}`}"><span${box ? ` style="background:${u.stroke};padding:.12em .32em;border-radius:.2em"` : ''}>${words.slice(0, n).map((w, i) => `<b${live ? ` class="w" style="--i:${i};--hi:${u.hi}"` : u.highlight && i === n - 1 ? ` style="color:${u.hi}"` : ''}>${esc(u.upper ? w.toLocaleUpperCase('es') : w)}</b>`).join(' ')}</span></span>` : ''}</span>`;
}
// Onda real del audio: lo cortado se apaga.
function wave(an, keep, n = 110, rg = [0, an?.duration]) {
  if (!an?.rms) return ''; const o0 = rg[0] / P.STEP, len = (rg[1] - rg[0]) / P.STEP, st = len / n, v = Array.from({ length: n }, (_, i) => { let m = 0; for (let j = o0 + i * st | 0; j < o0 + (i + 1) * st; j++) m = Math.max(m, an.rms[j] || 0); return m; }), top = Math.max(...v, .001);
  return v.map((x, i) => { const t = rg[0] + (i + .5) / n * (rg[1] - rg[0]), on = !keep || keep.some(k => t >= k[0] && t <= k[1]); return `<i${on ? '' : ' class="x"'} style="height:${Math.round(6 + 94 * Math.sqrt(x / top))}%"></i>`; }).join('');
}

/* ---------- portada ---------- */
const DEMO = Array.from({ length: 64 }, (_, i) => { const x = (i > 10 && i < 18) || (i > 31 && i < 42) || (i > 53 && i < 58); return `<i${x ? ' class="x"' : ''} style="height:${x ? 7 : Math.round(20 + 78 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .43)))}%"></i>`; }).join('');
const cards = ds => `<div class="cards">${ds.map(d => `<div class="card"><button class="th" data-a="open" data-id="${d.id}" aria-label="Abrir ${esc(d.name)}">${d.thumb ? `<img alt="" src="${url(d.thumb)}">` : 'Abrir'}<span class="tag">${mmss(d.duration)}</span></button><b>${esc(d.name)}</b><span class="dim">${new Date(d.at).toLocaleDateString('es')} · ${mb(d.size)}</span><details class="more"><summary>Opciones</summary><div class="row"><button data-a="ddl" data-id="${d.id}">Descargar</button><button data-a="ren" data-id="${d.id}">Renombrar</button><button data-a="dup" data-id="${d.id}">Duplicar</button><button data-a="ddel" data-id="${d.id}">Borrar</button></div></details></div>`).join('')}</div>`;
const drafts = async () => (await S.all('drafts').catch(() => [])).sort((a, b) => b.at - a.at);
async function draftsView() { const ds = await drafts(); main.innerHTML = `<a class="back" href="#funciones">Todas las funciones</a><section class="lead"><h1>Mis borradores</h1>${ds.length ? '' : '<p>Aquí salen los vídeos que guardes al terminar de editarlos.</p>'}</section>${ds.length ? cards(ds) : '<a class="btn hot" href="#f-editar" style="justify-self:start">Editar un vídeo</a>'}`; }
async function home() {
  const ds = await drafts();
  const soon = await CAL.next(3), back = ds.length || soon.length || G.all().length, mine = styles.some(s => s.id === 'mi-canal');
  const tile = (tag, attr, art, t, d) => `<${tag} class="tile" ${attr}><span class="art" aria-hidden="true">${art}</span><b>${t}</b><span>${d}</span></${tag}>`;
  const mini = `<i class="long"></i>${[0, 1, 2].map(i => `<i class="cut" style="--i:${i}">${frame(LOOKS[i ? i - 1 : 5].plan, ['así', 'de', 'fácil'])}</i>`).join('')}`;
  main.innerHTML = `<label class="hero${back ? ' small' : ''}" id="drop"><div class="say"><h1>${back ? '¿Qué editamos hoy?' : 'De la idea al vídeo listo para publicar'}</h1><p>${back ? 'Sube un vídeo y te lo devuelvo editado.' : 'Sube un vídeo y Corte lo edita solo: quita silencios, pone subtítulos y te lo deja listo para descargar.'}</p><span class="btn">${ico(I.up)}Editar un vídeo</span><small>Se edita en tu dispositivo. El vídeo no se sube a ningún sitio.</small></div>
  <div class="demo" aria-hidden="true"><div class="raw"><svg viewBox="-55 12 200 113" preserveAspectRatio="xMidYMid slice"><use href="#creator"/></svg><span>En bruto 4:12</span></div><div class="phone">${frame(LOOKS[0].plan, ['así', 'queda', 'editado'], true)}<span class="tag">Editado 1:38</span></div></div>
  <div class="wave demo-w" aria-hidden="true">${DEMO}</div><input type="file" id="pick" accept="video/*,.mov,.mp4,.webm,.mkv"></label>
  <section class="ways"><h2>¿Cómo lo edito?</h2><div>
  <article><h3>Que decida Corte</h3><p>Subes el vídeo y yo elijo los cortes, los subtítulos y el ritmo.</p><label class="btn hot" for="pick" data-look="look-viral">Subir y editar</label></article>
  ${mine ? `<article><h3>Con mi estilo</h3><p>Lo edito como los vídeos tuyos que ya me enseñaste.</p><label class="btn hot" for="pick" data-look="mi-canal">Subir y editar</label><label class="btn">Enseñarte otros vídeos<input type="file" id="u-home" accept="video/*,.mov,.mp4,.webm" multiple></label></article>`
    : `<article><h3>Con mi estilo</h3><p>Enséñame unos vídeos tuyos ya editados y copio cómo los haces. Solo una vez.</p><label class="btn">Enseñar mis vídeos<input type="file" id="u-home" accept="video/*,.mov,.mp4,.webm" multiple></label><small class="dim">${ia ? 'No salen de tu dispositivo. La IA recibe lo que dices en ellos y unos fotogramas.' : 'No salen de tu dispositivo.'}</small></article>`}</div>
  <p class="dim">Cuando esté hecho puedes añadir, quitar o pedirme cambios.</p><p class="opts"><label for="pick" data-opts>Prefiero elegir las opciones antes</label></p></section>
  <section><h2>${back ? 'Más cosas que puedes hacer' : 'Todo lo que rodea a un vídeo, en un sitio'}</h2><div class="tiles">
  ${tile('label', 'for="pick" data-clips', mini, 'Clips de un directo', 'Sube un vídeo largo y salen varios cortos')}
  ${!ia ? tile('a', 'href="#f-subtitulos"', '<span class="pg"><b>Subtítulos</b>Lo que dices, escrito solo.</span>', 'Solo subtítulos', 'Sin cortar nada de tu vídeo') : tile('a', 'href="#guiones"', '<span class="pg"><b>Gancho</b>Llevas años haciendo mal el arroz.</span>', 'Guiones', 'Con tendencias de tu nicho o con tu idea')}
  ${tile('a', 'href="#portada"', '<span class="th2"><svg viewBox="-10 12 150 84" preserveAspectRatio="xMidYMid slice"><use href="#creator" x="50"/></svg><b>ERROR<br><u>FATAL</u></b></span>', 'Portadas', 'Miniaturas que se leen de un vistazo')}
  ${tile('a', 'href="#calendario"', `<span class="cal2">${Array.from({ length: 14 }, (_, i) => `<i class="${{ 1: 'a', 3: 'b', 6: 'a', 9: 'c', 12: 'b' }[i] || ''}"></i>`).join('')}</span>`, 'Calendario', 'Qué publicar cada día y dónde')}</div></section>
  ${PF.known() || !ia ? '' : `<div class="band"><div><h2>Enséñame tu canal y no rellenes nada</h2><p>Miro tus vídeos y saco cómo hablas, cómo montas tus guiones y cómo editas. A partir de ahí, todo sale a tu manera.</p></div><form class="meetf"><label class="field"><span>Enlace o @ de tu canal</span><input id="h-link" maxlength="200" autocapitalize="none" spellcheck="false" placeholder="youtube.com/@tucanal"></label><button type="submit" class="btn hot" data-a="uhome">Empezar</button><a href="#canal">No tengo canal, usar unos vídeos</a></form></div>`}
  ${soon.length ? `<section><div class="bar2"><h2>Lo próximo</h2><a href="#calendario">Ver calendario</a></div><div class="soon">${soon.map(i => `<div><span class="dim">${new Date(i.date + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</span>${CAL.chip(i)}</div>`).join('')}</div></section>` : ''}
  ${ds.length ? `<section><h2>Borradores</h2>${cards(ds)}</section>` : ''}
  <section><div><h2>Empieza por un estilo</h2><p class="dim">Toca uno, elige tu vídeo y sale editado así.</p></div><div class="looks">${LOOKS.map(l => `<label class="lk tap${l.plan.format === '16:9' ? ' wide' : ''}" for="pick" data-look="${l.id}"><span class="stage">${frame(l.plan)}</span><b>${l.name}</b><span class="dim">${l.text}</span></label>`).join('')}</div></section>`;
  const d = $('#drop');
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); start(e.dataTransfer.files[0]).catch(fail); };
}
async function start(file, script = '') {
  if (!file || busy) return; const clips = wantClips, opts = wantOpts, only = wantDo; wantClips = wantOpts = false; wantDo = ''; B = null;
  toast('Abriendo el vídeo…');
  E ||= await import('./engine.js');
  const src = await E.open(file);
  const poster = (await E.grab(src, [Math.min(1, src.duration / 2)], 480).catch(() => []))[0];
  J?.src?.dispose();
  J = { file, src, poster, name: (file.name || 'Vídeo').replace(/\.[^.]+$/, ''), instr: J?.pendingInstr || '', styleId: want || styles.find(s => s.def)?.id || 'look-viral', music: null, hist: [], hi: -1, kind: clips || want === 'look-directo' ? 'gaming' : 'hablado', plat: '', script, srcId: uid(), media: [], cam: { ...P.DEFAULTS.cam }, mode: clips ? 'clips' : 'uno', co: { n: 5, len: '30-60', from: 0, to: Math.min(Math.ceil(src.duration / 60), mobile ? 20 : 120) } };
  if (clips) J.styleId = 'look-directo';
  if (script) { const s = G.all().find(s => s.id === script); if (s) { J.kind = s.kind; J.plat = s.plat; } }
  $('#toast').classList.remove('on');
  // Lo normal: se sube y se edita solo. Las opciones salen si se piden, para sacar clips o si el vídeo es demasiado largo.
  if (only) { J.styleId = ''; J.tool = only; J.base = { silence: { on: false }, ...(only === 'subs' ? { subs: { on: true, words: 4 } } : {}) }; return run('first', only === 'subs' ? 'Solo corrige la transcripción. No cambies nada más.' : ''); }
  if (!clips && !opts && src.duration <= (mobile ? 180 : 1200)) return run('first', AUTO);
  location.hash === '#editar' ? route() : location.hash = 'editar';
}
const AUTO = 'Déjalo listo para publicar: quita silencios, errores, tomas repetidas y muletillas claras. No quites nada que aporte.';

/* ---------- editar ---------- */
const shape = f => { const r = P.FORMATS[f] || 1.2, h = r > 1 ? 30 / r : 30, w = h * r; return `<i class="shp" style="width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"></i>`; };
const FNAME = { '9:16': 'Vertical', '3:4': 'Vertical', '4:5': 'Vertical', '1:1': 'Cuadrado', '4:3': 'Clásico', '16:9': 'Horizontal', '21:9': 'Cine', '2:3': 'Vertical' };
const platPick = (name, v, none) => `<div class="plats" role="radiogroup" aria-label="Plataforma o tamaño">${[none ? ['', none, 'original'] : null, ...P.PLATFORMS.map(p => [p.id, p.name, p.format]), ...Object.keys(FNAME).map(f => ['f' + f, FNAME[f], f]), ['foriginal', 'Como el original', 'original']].filter(Boolean).map(([id, n, f]) => `<label><input type="radio" name="${name}" value="${id}"${id === v ? ' checked' : ''}><span>${id ? shape(f) : ico('<path d="M4 7h16M4 12h10M4 17h13"/>', 30)}<b>${n}</b><small>${id && f !== 'original' ? f : 'automático'}</small></span></label>`).join('')}</div>`;
const target = v => { const p = P.PLATFORMS.find(p => p.id === v); return p ? { format: p.format, platform: p.id } : v?.[0] === 'f' && v.slice(1) in P.FORMATS ? { format: v.slice(1), platform: '' } : null; };
const TIPS = ['Quita los silencios', 'Ponlo vertical', 'Subtítulos grandes en amarillo', 'Hazlo dinámico', 'Quita errores y repeticiones', 'Zoom en lo importante', 'Déjalo en 30 segundos', 'Colores más vivos', 'Que se vea entero, sin recortar', 'Con barra de progreso', 'Transiciones con flash', 'Quita las partes sin movimiento', 'Tono cálido', 'Letra ancha en mayúsculas'];
const camBox = () => `<div class="camp"><p class="dim">Mueve el recuadro hasta tu cámara. Con el punto de la esquina cambias el tamaño.</p><div class="camw"><img alt="" src="${J.poster ? url(J.poster) : ''}"><button type="button" class="camb" id="camb" aria-label="Recuadro de la cámara. Muévelo con las flechas; con mayúsculas cambias el tamaño"><i></i></button></div><div class="row">${[['Abajo izquierda', 0, 1], ['Abajo derecha', 1, 1], ['Arriba izquierda', 0, 0], ['Arriba derecha', 1, 0]].map(([t, x, y]) => `<button type="button" data-a="corner" data-x="${x}" data-y="${y}">${t}</button>`).join('')}</div></div>`;
const camPos = () => { const b = $('#camb'), c = J.cam; if (b) b.style.cssText = `left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%`; };
function camShow() {
  const s = $('#camslot'); if (!s) return; const fit = $('#to-fit')?.value || $('#e-fit')?.value || styleOf()?.plan.fit, on = fit === 'dividida';
  if (!on) return s.replaceChildren(); if (s.firstChild) return;
  s.innerHTML = camBox(); camPos(); const b = $('#camb'), cl = (v, a, z) => Math.min(z, Math.max(a, v)); let d = null;
  b.onpointerdown = e => { e.preventDefault(); b.focus(); d = { x: e.clientX, y: e.clientY, c: { ...J.cam }, z: e.target !== b }; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (!d) return; const r = b.parentElement.getBoundingClientRect(), dx = (e.clientX - d.x) / r.width, dy = (e.clientY - d.y) / r.height, c = J.cam; if (d.z) { c.w = cl(d.c.w + dx, .08, 1 - c.x); c.h = cl(d.c.h + dy, .08, 1 - c.y); } else { c.x = cl(d.c.x + dx, 0, 1 - c.w); c.y = cl(d.c.y + dy, 0, 1 - c.h); } camPos(); };
  b.onpointerup = b.onpointercancel = () => d = null;
  b.onkeydown = e => { const k = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key], c = J.cam; if (!k) return; e.preventDefault(); if (e.shiftKey) { c.w = cl(c.w + k[0], .08, 1 - c.x); c.h = cl(c.h + k[1], .08, 1 - c.y); } else { c.x = cl(c.x + k[0], 0, 1 - c.w); c.y = cl(c.y + k[1], 0, 1 - c.h); } camPos(); };
}
// Guarda lo que hay en la pantalla de edición antes de volver a dibujarla.
function keepEd() {
  if (!$('#instr')) return; const r = n => $(`[name=${n}]:checked`)?.value;
  Object.assign(J, { instr: $('#instr').value.trim(), styleId: r('style') ?? '', plat: r('plat') || '', kind: r('kind') || 'hablado', script: $('#scr')?.value || '', see: $('#see').checked, fit: $('#e-fit').value, more: $('#more').open });
  if ($('#co-n')) { const a = Math.max(0, +$('#co-a').value || 0), b = +$('#co-b').value || 1; J.co = { n: +$('#co-n').value, len: $('#co-len').value, from: Math.min(a, b), to: Math.max(a + 1, b) }; }
}
function editor() {
  const clips = J.mode === 'clips', lim = mobile ? 180 : 1200, long = !clips && J.src.duration > lim, D = Math.ceil(J.src.duration / 60);
  const card = (id, name, inner) => `<label class="pickc"><input type="radio" name="style" value="${id}"${J.styleId === id ? ' checked' : ''}><span class="stage">${inner}</span><b>${esc(name)}</b></label>`;
  const op = (a, v) => a.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${t}</option>`).join('');
  main.innerHTML = `<div class="two"><div class="stick"><video controls playsinline src="${url(J.file)}"></video><p class="dim" style="margin-top:10px">${esc(J.name)} · ${mmss(J.src.duration)} · ${J.src.w}×${J.src.h}</p></div><section class="ed">
  <h1>¿Cómo lo quieres?</h1><div class="seg" role="radiogroup" aria-label="Qué hacer con el vídeo">${[['uno', 'Un vídeo editado'], ['clips', 'Varios clips cortos']].map(([k, t]) => `<label><input type="radio" name="mode" value="${k}"${J.mode === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
  ${J.src.audioNote ? `<p class="note">${esc(J.src.audioNote)}</p>` : ''}${long ? `<p class="note">Es un vídeo largo para ${mobile ? 'un móvil' : 'el navegador'}: puede tardar mucho o quedarse sin memoria. Por encima de ${lim / 60} minutos funciona mejor sacar «Varios clips cortos».</p>` : ''}
  ${clips ? `<div class="fields f2"><label class="field"><span>Cuántos clips</span><select id="co-n">${op([[3, '3'], [5, '5'], [8, '8'], [12, '12']], J.co.n)}</select></label><label class="field"><span>Cuánto duran</span><select id="co-len">${op([['12-30', 'De 12 a 30 segundos'], ['30-60', 'De 30 a 60 segundos'], ['60-90', 'De 60 a 90 segundos'], ['90-180', 'De minuto y medio a 3']], J.co.len)}</select></label>${D > 3 ? `<label class="field"><span>Buscar desde el minuto</span><input type="number" id="co-a" min="0" max="${D}" value="${J.co.from}"></label><label class="field"><span>Hasta el minuto</span><input type="number" id="co-b" min="1" max="${D}" value="${J.co.to}"></label>` : `<input type="hidden" id="co-a" value="0"><input type="hidden" id="co-b" value="${D}">`}</div>` : ''}
  <h3>Estilo</h3><div class="picks" role="radiogroup" aria-label="Estilo">${styles.map(s => card(s.id, s.name, frame(s.plan))).join('')}${LOOKS.map(l => card(l.id, l.name, frame(l.plan))).join('')}${card('', 'Sin estilo', frame(P.DEFAULTS))}</div><div id="camslot"></div>
  <h3>¿Dónde lo vas a publicar?</h3>${platPick('plat', J.plat, 'Según el estilo')}
  <h3${clips ? ' class="ia"' : ''}>${clips ? '¿Qué momentos buscas?' : '¿Algo más?'}</h3><div class="ask${clips ? ' ia' : ''}"><textarea id="instr" aria-label="Instrucciones de edición" placeholder="${clips ? 'Los momentos graciosos y cuando gano la partida' : 'Quita cuando me equivoco y déjalo en 30 segundos'}">${esc(J.instr)}</textarea><div class="chips">${(clips ? ['Momentos graciosos', 'Reacciones fuertes', 'Mejores jugadas', 'Consejos útiles', 'Historias completas', 'Opiniones polémicas'] : TIPS.filter(t => ia || P.localRules(t).did.length)).map(t => `<button data-a="tip">${t}</button>`).join('')}</div></div>
  <details class="panel" id="more"${J.more ? ' open' : ''}><summary>Más opciones</summary><section><h3>Tipo de vídeo</h3><div class="kinds" role="radiogroup" aria-label="Tipo de vídeo">${P.KINDS.map(k => `<label><input type="radio" name="kind" value="${k.id}"${J.kind === k.id ? ' checked' : ''}><span>${k.name}</span></label>`).join('')}</div>
  ${sel('e-fit', 'Cómo se coloca la imagen', J.fit || '', { '': 'Según el estilo', recortar: 'Recortar y llenar la pantalla', fondo: 'Verla entera con fondo desenfocado', dividida: 'Cámara arriba y pantalla debajo' })}
  <div class="row"><label class="btn">${ico(I.music)}${J.music ? 'Cambiar música' : 'Añadir música'}<input type="file" id="music" accept="audio/*"></label><span class="dim grow">${esc(J.music?.name || 'Usa música que puedas publicar.')}</span></div>
  ${clips ? '' : `<div class="row"><label class="btn">${ico(I.up)}Planos de apoyo<input type="file" id="e-media" accept="image/*,video/*" multiple></label><span class="dim grow">${J.media.length ? esc(J.media.map(m => m.name).join(', ')) : 'Fotos o vídeos para ilustrar lo que dices. Ponles un nombre claro.'}</span></div>`}
  ${G.all().length ? `<label class="field"><span>Guion de este vídeo</span><select id="scr"><option value="">Ninguno</option>${G.all().map(s => `<option value="${s.id}"${s.id === J.script ? ' selected' : ''}>${esc(s.title)}</option>`).join('')}</select></label>` : ''}
  <div class="ia">${chk('see', 'Dejar que Claude vea unos fotogramas. Ayuda en vídeos con poca voz', J.see ?? false)}</div></section></details>
  <button class="hot big" data-a="go">${clips ? 'Buscar clips' : 'Editar'}</button>
  <p class="dim noia">El vídeo no sale de tu dispositivo.</p><p class="dim ia">A Claude se envía el texto de lo que se dice y sus tiempos. El sonido y el vídeo no salen de aquí; los fotogramas, solo si marcas la casilla.</p></section></div>`;
  camShow();
}

/* ---------- clips de un vídeo largo ---------- */
function clipsView() {
  const n = B.list.filter(c => c.on && !c.J).length, ok = B.list.filter(c => c.J), V = B.base;
  main.innerHTML = `<section><a class="back" href="#editar">Cambiar la búsqueda</a><h1>${B.list.length === 1 ? 'Un clip' : B.list.length + ' clips'} de «${esc(V.name)}»</h1>${B.note ? `<p class="note">${esc(B.note)}</p>` : ''}
  <div class="row">${n ? `<button class="hot big" data-a="bgo">${n === 1 ? 'Montar 1 clip' : `Montar ${n} clips`}</button>` : ''}${ok.length ? `<button class="${n ? '' : 'hot '}big" data-a="bdl">${ico(I.down)}${ok.length === 1 ? 'Descargar' : 'Descargar los ' + ok.length}</button><button class="big" data-a="bsave">Guardar en borradores</button>` : ''}</div></section>
  <div class="clips">${B.list.map((c, i) => `<article class="clip${c.J ? ' done' : ''}"><div class="cv2">${c.J ? `<video controls playsinline preload="metadata" src="${url(c.J.hist[c.J.hi].out.blob)}"></video>` : `<button data-a="bplay" data-i="${i}" aria-label="Ver este momento">${c.poster ? `<img alt="" src="${url(c.poster)}">` : ''}<span class="tag">${mmss(c.end - c.start)}</span></button>`}</div>
  <input class="ttl2" data-cl="title" data-i="${i}" aria-label="Título del clip ${i + 1}" maxlength="100" value="${esc(c.title)}"><p class="dim">${esc(c.why)}</p><p class="dim">Minuto ${mmss(c.start)} a ${mmss(c.end)}</p>
  ${c.J ? `<div class="row"><button data-a="bone" data-i="${i}">Descargar</button><button data-a="bedit" data-i="${i}">Retocar</button></div>` : `<div class="row"><label class="check grow"><input type="checkbox" data-cl="on" data-i="${i}"${c.on ? ' checked' : ''}>Montar este</label></div><details><summary>Ajustar principio y final</summary><div class="nud">${[['start', 'Principio'], ['end', 'Final']].map(([k, t]) => `<span>${t}</span><button data-a="bnud" data-i="${i}" data-k="${k}" data-d="-1" aria-label="${t}: un segundo antes">1 s antes</button><button data-a="bnud" data-i="${i}" data-k="${k}" data-d="1" aria-label="${t}: un segundo después">1 s después</button>`).join('')}</div></details>`}</article>`).join('')}</div>`;
}
function clipInput(t) { const c = B.list[+t.dataset.i]; if (t.dataset.cl === 'title') { c.title = t.value; if (c.J) c.J.name = t.value || 'Clip'; } else { c.on = t.checked; const n = B.list.filter(c => c.on && !c.J).length, b = $('[data-a=bgo]'); if (b) { b.textContent = n === 1 ? 'Montar 1 clip' : `Montar ${n} clips`; b.disabled = !n; } } }
async function batch() {
  const V = J = B.base, todo = B.list.filter(c => c.on && !c.J), ctl = new AbortController(), say = progress(['render'], todo.length === 1 ? 'Montando tu clip' : 'Montando tus clips'); busy = { ctl };
  let lock; navigator.wakeLock?.request('screen').then(l => { lock = l; if (!busy) l.release(); }).catch(() => { });
  try {
    const st = styleOf(), kd = P.KINDS.find(k => k.id === V.kind) || P.KINDS[0], tg = target(V.plat), media = await assets(st); let base = P.cleanPlan(kd.plan || {}, 9e9, st?.plan || P.DEFAULTS);
    for (const t of [st?.builtin ? '' : st?.instr, st?.always, V.instr]) if (t) base = P.localRules(t, base).plan;
    base = { ...base, ...(st?.plan.fit === 'dividida' ? { fit: 'dividida' } : {}), ...(V.fit ? { fit: V.fit } : {}), cam: { ...V.cam }, ...tg, maxDur: 0 };
    for (const [i, c] of todo.entries()) {
      const fx = new Map((c.fix || []).map(([a, b]) => [a.toLowerCase().trim(), b.trim()])), bare = t => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const words = V.words.map(w => { if (w.s < c.start - 1 || w.s > c.end + 1) return w; const k = bare(w.t), n = fx.get(w.t.toLowerCase()) ?? (k && fx.has(k.toLowerCase()) ? w.t.replace(k, () => fx.get(k.toLowerCase())) : null); return n ? { ...w, t: n } : w; });
      const plan = P.cleanPlan({ ...base, range: [c.start, c.end], zoom: { ...base.zoom, times: [] } }, V.an.duration), lines = P.makeLines(words.filter(w => w.e > c.start - 1 && w.s < c.end + 1), plan.subs.words);
      const out = await E.render({ src: V.src, an: V.an, plan, lines, ...media }, { max: pref.get('q') === 'ligera' ? 1280 : 1920, quality: pref.get('q') || 'alta', signal: ctl.signal, onProgress: p => say('render', (i + p) / todo.length, `clip ${i + 1} de ${todo.length}, ${Math.round(p * 100)} %`) });
      c.J = { ...V, id: null, name: c.title, words, poster: c.poster, clip: B.list.indexOf(c), pub: null, saved: false, learn: false, hist: [{ plan, lines, out, summary: [c.why].filter(Boolean), unsupported: [], note: '', ask: '' }], hi: 0 };
    }
  } catch (e) { fail(e); } finally { busy = null; lock?.release().catch(() => { }); }
  route();
}

const STAGES = { canal: 'Buscando tu canal', watch: 'Mirando cómo editas', listen: 'Escuchando cómo hablas', learn: 'Sacando tu forma de contar las cosas', find: 'Eligiendo los clips', analyze: 'Analizando', words: 'Transcribiendo la voz', plan: 'Decidiendo los cortes', render: 'Montando y exportando' };
function progress(k, title, own) {
  const first = k.includes('analyze');
  main.innerHTML = `<section class="work${own === null ? ' solo' : ''}">${own === null ? '' : `<div class="shot">${J.poster ? `<img alt="" src="${url(J.poster)}">` : ''}<span class="scan"></span></div>`}<div class="grow2"><h1>${title}</h1><div class="wave" id="pw" aria-hidden="true">${own === null ? DEMO : wave(J.an, first ? null : cur()?.out.keep)}</div><ol class="steps">${k.map(s => `<li id="st-${s}">${STAGES[s]}<span id="tx-${s}"></span><div class="bar"><i id="ba-${s}"></i></div></li>`).join('')}</ol><p class="dim">Deja la app abierta y la pantalla encendida hasta que termine.</p><div class="row"><button data-a="cancel">Cancelar</button><button data-a="skip" id="skip" hidden>Seguir sin transcribir</button></div></div></section>`;
  return (s, p, t = '') => {
    const i = k.indexOf(s); k.forEach((x, j) => { const li = $('#st-' + x); if (li) li.className = j < i || (j === i && p >= 1) ? 'ok' : j === i ? 'now' : ''; if (j < i && $('#ba-' + x)) $('#ba-' + x).style.width = '100%'; });
    if ($('#ba-' + s)) { $('#ba-' + s).style.width = Math.min(100, p * 100) + '%'; $('#tx-' + s).textContent = t ? ': ' + t : ''; }
    if ($('#skip')) $('#skip').hidden = s !== 'words';
  };
}
let worker;
function transcribe(pcm, say, signal) {
  return new Promise((ok, no) => {
    const end = f => { signal.removeEventListener('abort', ab); busy && (busy.skip = null); f(); };
    const kill = () => { worker?.terminate(); worker = null; }, ab = () => { kill(); end(() => no(new DOMException('', 'AbortError'))); };
    signal.addEventListener('abort', ab); busy.skip = () => { kill(); end(() => ok({ words: [], note: 'Has saltado la transcripción: no hay subtítulos ni cortes por contenido.' })); };
    try { worker ||= new Worker(new URL('./whisper-worker.js', import.meta.url), { type: 'module' }); } catch (e) { return end(() => ok({ words: [], note: 'La transcripción no funciona en este navegador; el vídeo sale sin subtítulos.' })); }
    const bad = m => { console.warn('transcripción:', m); kill(); end(() => ok({ words: [], note: 'No se ha podido transcribir la voz en este dispositivo; el vídeo sale sin subtítulos.' })); };
    worker.onerror = e => bad(e.message || 'worker');
    worker.onmessage = ({ data: d }) => { if (d.error) bad(d.error); else if (d.words) end(() => ok({ words: d.words })); else if (d.p != null) say('words', .4 + d.p * .6, Math.round(d.p * 100) + ' %'); else say('words', d.load * .4, d.load < 1 ? 'preparando, la primera vez tarda más' : 'escuchando'); };
    worker.postMessage({ pcm }, [pcm.buffer]);
  });
}
const cur = () => J.hist[J.hi], styleOf = () => styles.find(s => s.id === J.styleId) || LOOKS.find(s => s.id === J.styleId);
// Los subtítulos corregidos a mano se respetan aunque cambie el número de palabras por línea.
const linesFor = (plan, prev) => prev?.lines?.length ? (prev.plan.subs.words === plan.subs.words ? prev.lines : P.makeLines(prev.lines.flatMap(l => l.words), plan.subs.words)) : P.makeLines(J.words, plan.subs.words);
async function run(kind, arg) {
  const clips = kind === 'clips', first = kind === 'first' || clips, ctl = new AbortController(), say = (first && (J.an = null), progress(clips ? ['analyze', 'words', 'find'] : first ? ['analyze', 'words', 'plan', 'render'] : ['plan', 'render'], clips ? 'Buscando los mejores momentos' : 'Editando tu vídeo')), prev = J.hi >= 0 ? cur() : null; busy = { ctl };
  let lock; navigator.wakeLock?.request('screen').then(l => { lock = l; if (!busy) l.release(); }).catch(() => { });
  try {
    E ||= await import('./engine.js');
    J.src ||= await E.open(J.file);
    const st = styleOf(), kd = P.KINDS.find(k => k.id === J.kind) || P.KINDS[0], tg = target(J.plat);
    if (first) {
      say('analyze', .02);
      const from = clips ? Math.min(J.co.from * 60, J.src.duration - 5) : 0, to = clips ? Math.min(J.src.duration, Math.max(J.co.to * 60, from + 30)) : J.src.duration;
      const a = await E.readAudio(J.src, { pcm: true, from, limit: to, signal: ctl.signal, onProgress: p => say('analyze', p * .6) });
      J.an = { duration: J.src.duration, w: J.src.w, h: J.src.h, rms: a.rms, loud: a.loud, focus: await E.findFocus(J.src, ctl.signal) }; J.words = []; J.wnote = '';
      if (kd.visual || !J.src.a || st?.plan?.still?.on) Object.assign(J.an, await E.activity(J.src, { signal: ctl.signal, onProgress: p => say('analyze', .6 + p * .4) }));
      if ($('#pw')) $('#pw').innerHTML = wave(J.an);
      say('words', 0);
      if (a.pcm && kd.novoice) J.wnote = 'Has elegido un vídeo sin voz, así que no se ha transcrito.';
      else if (a.pcm) { const r = await transcribe(a.pcm, say, ctl.signal); J.words = from ? r.words.map(w => ({ ...w, s: w.s + from, e: w.e + from })) : r.words; J.wnote = r.note || (r.words.length ? '' : 'No he encontrado voz, así que no hay subtítulos.'); }
    }
    if (clips) {
      say('find', .2); const from = J.co.from * 60, to = Math.min(J.src.duration, J.co.to * 60), [lo, hi] = J.co.len.split('-').map(Number), whole = J.an, an = { ...whole, duration: to };
      const f = await AI.findClips({ words: J.words, an, n: J.co.n, lo, hi, ask: arg, kind: kd, ch: G.channel(), signal: ctl.signal }), list = f.list.filter(c => c.end > from && c.start < to);
      if (!list.length) throw new E.UserError('No he encontrado momentos en ese tramo. Prueba con más minutos o clips más cortos.');
      const ps = await E.grab(J.src, list.map(c => Math.min(c.end, c.start + 1)), 480).catch(() => []);
      B = { base: J, note: [ia ? f.note : '', J.wnote].filter(Boolean).join(' '), list: list.map((c, i) => ({ ...c, on: true, poster: ps[i], J: null })) };
      busy = null; location.hash = 'clips'; return;
    }
    say('plan', .3);
    const media = await assets(st);
    let r, images, frames;
    if (first && J.see) { frames = Array.from({ length: 5 }, (_, i) => J.src.duration * (.08 + i * .21)); images = await E.grab(J.src, frames, 640); }
    // El tipo de vídeo manda sobre los ritmos del estilo: un vlog no se corta como un vídeo hablado.
    const cam = J.cam ? { cam: J.cam } : {}, mix = first ? { ...(st || { name: 'Sin estilo' }), plan: { ...P.cleanPlan(kd.plan || {}, 9e9, st?.plan || P.DEFAULTS), ...(st?.plan?.fit === 'dividida' ? { fit: 'dividida' } : {}), ...(J.fit ? { fit: J.fit } : {}), ...cam, ...tg } } : st;
    const base = first ? J.base : null; if (first) J.base = null;
    if (base && !base.subs) r = { plan: P.cleanPlan(base, J.an.duration), summary: ['Tu vídeo tal cual, listo para retocar'], unsupported: [], note: '' };
    else if (first || kind === 'ask') r = await AI.makePlan({ ask: arg, prev: prev?.plan, kind: kd, platform: first ? P.PLATFORMS.find(p => p.id === J.plat) : null, script: G.textOf(J.script), images, style: mix, words: J.words, an: J.an, has: { audio: !!J.src.a, music: !!media.music, logo: !!media.logo, frames, media: J.media.map(m => ({ id: m.id, nombre: m.name, tipo: m.file.type.split('/')[0] })) }, signal: ctl.signal });
    else r = { plan: P.cleanPlan(arg.plan || prev.plan, J.an.duration), summary: arg.summary, unsupported: [], note: '' };
    if (base?.subs) { r.plan = P.cleanPlan(base, J.an.duration); r.summary = ['Subtítulos puestos, sin cortar nada']; }
    if (r.plan.subs.on && !J.words.length) r.summary = r.summary?.filter(x => !/subt[ií]tul/i.test(x));
    if (r.plan.subs.on && !J.words.length) r.note = [ia ? r.note : '', J.wnote].filter(Boolean).join(' ');
    if (first && tg) Object.assign(r.plan, tg); if (first && J.fit) r.plan.fit = J.fit; if (first && J.cam) r.plan.cam = { ...J.cam };
    if (first && J.media.length && !r.plan.ins.length && r.note) { const k = P.keepRanges(r.plan, J.an), T = P.total(k); r.plan.ins = J.media.map((m, i) => ({ id: m.id, at: P.toSrc(k, T * (i + .6) / (J.media.length + .4)), dur: Math.min(3, T / 4), mode: 'entero' })); r.summary = [...(r.summary || []), 'planos de apoyo repartidos']; }
    if (!ia) {
      if (/^Edición básica/.test(r.note)) r.note = '';
      if (kind === 'ask' && JSON.stringify(P.cleanPlan(r.plan, J.an.duration)) === JSON.stringify(P.cleanPlan(prev.plan, J.an.duration))) throw new E.UserError('No he entendido ese cambio. Prueba con «subtítulos más grandes», «sin zooms» o «déjalo en 30 segundos», o hazlo a mano en «Ajustes».');
    }
    if (r.plan.still.on && !J.an.motion) Object.assign(J.an, await E.activity(J.src, { signal: ctl.signal, onProgress: p => say('plan', p) }));
    if (r.words) J.words = r.words;
    // Lo que Claude no haya concretado se elige midiendo la voz y las palabras.
    if (r.plan.hook.on && !r.plan.hook.at) r.plan.hook.at = P.pickHook(J.words, J.an, r.plan);
    if (first && r.plan.zoom.on && !r.plan.zoom.times.length) { r.plan.zoom.times = P.accents(J.words, J.an, r.plan); if (r.plan.zoom.times.length) r.summary = r.summary?.map(x => x === 'zooms suaves' ? 'zoom en los momentos fuertes' : x); }
    if (first) { const hr = P.hookRanges(r.plan, J.an); if (hr.length) { const [a, b] = r.plan.hook.at; r.summary = [`Abre con esta frase: «${J.words.filter(w => w.s >= a - .05 && w.e <= b + .1).map(w => w.t).join(' ')}»`, ...(r.summary || [])]; } }
    const lines = arg?.lines || linesFor(r.plan, prev);
    if ($('#pw')) $('#pw').innerHTML = wave(J.an, P.keepRanges(r.plan, J.an));
    say('render', 0); const t0 = performance.now();
    const out = await E.render({ src: J.src, an: J.an, plan: r.plan, lines, ...media }, { max: pref.get('q') === 'ligera' ? 1280 : 1920, quality: pref.get('q') || 'alta', signal: ctl.signal, onProgress: p => { const left = (performance.now() - t0) / 1000 * (1 - p) / p; say('render', p, p > .05 ? `${Math.round(p * 100)} %, quedan ${left < 60 ? Math.ceil(left) + ' s' : Math.ceil(left / 60) + ' min'}` : ''); } });
    J.hist = J.hist.slice(0, J.hi + 1).concat({ plan: r.plan, lines, out, summary: r.summary, unsupported: r.unsupported, note: r.note, ask: kind === 'ask' ? arg : '' });
    if (J.hist.length > 4) J.hist.shift();           // cada versión guarda su vídeo: se limitan para no llenar la memoria
    J.hi = J.hist.length - 1; J.saved = false; J.learn = !first && !!st && !st.builtin && !J.asked;
    busy = null; location.hash === '#resultado' ? route() : location.hash = 'resultado';
  } catch (e) { fail(e); busy = null; J.hi >= 0 ? (location.hash === '#resultado' ? route() : location.hash = 'resultado') : (location.hash === '#editar' ? route() : location.hash = 'editar'); }
  finally { busy = null; lock?.release().catch(() => { }); }
}
async function assets(st) {
  const o = {}, mu = J.music || st?.music;
  if (mu) o.music = J.mu?.f === mu ? J.mu.b : (J.mu = { f: mu, b: await E.decodeMusic(mu) }).b;
  if (st?.logo) o.logo = await createImageBitmap(st.logo).catch(() => null);
  if (J.media?.length) o.media = await Promise.all(J.media.map(async m => m.o ||= m.file.type.startsWith('image/') ? { id: m.id, img: await createImageBitmap(m.file) } : { id: m.id, src: await E.open(m.file) }));
  for (const k of ['intro', 'outro']) if (st?.[k]) o[k] = await E.open(st[k]);
  return o;
}

/* ---------- controles compartidos por el resultado y los estilos ---------- */
const sel = (id, l, v, o) => `<label class="field"><span>${l}</span><select id="${id}">${Object.entries(o).map(([k, t]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const rng = (id, l, v, a, b, s) => `<label class="field"><span>${l}</span><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
const numb = (id, l, v) => `<label class="field"><span>${l}</span><input type="number" inputmode="numeric" min="0" max="7200" id="${id}" value="${Math.round(v)}"></label>`;
const chk = (id, l, v) => `<label class="check"><input type="checkbox" id="${id}"${v ? ' checked' : ''}>${l}</label>`;
const col = (id, l, v) => `<label class="field"><span>${l}</span><input type="color" id="${id}" value="${v}"></label>`;
const FILTERS = { Natural: [1, 1, 1, 0], Vivo: [1.03, 1.1, 1.25, 0], Cine: [.96, 1.16, .88, .14], Cálido: [1.03, 1.03, 1.08, .4], Frío: [1, 1.06, .95, -.4], Suave: [1.08, .9, .92, .12], Intenso: [1, 1.3, 1.3, 0], 'Blanco y negro': [1, 1.12, 0, 0] };
const G4 = (t, h) => `<fieldset><legend>${t}</legend><div class="fields">${h}</div></fieldset>`;
const controls = p => `<div class="ctl">${G4('Tamaño', `${sel('c-format', 'Formato', p.format, { original: 'Como el original', ...Object.fromEntries(Object.entries(FNAME).map(([f, n]) => [f, n + ' ' + f])) })}${sel('c-fit', 'Si no encaja', p.fit, { recortar: 'Recortar y llenar la pantalla', fondo: 'Verlo entero con fondo desenfocado', dividida: 'Cámara arriba y pantalla debajo' })}${chk('c-foa', 'Encuadre automático', p.focus == null)}${rng('c-fo', 'Encuadre a mano, de izquierda a derecha', p.focus ?? .5, 0, 1, .02)}`)}
${G4('Cortes', `${chk('c-hook', 'Abrir con la mejor frase', p.hook.on)}${chk('c-sil', 'Quitar silencios', p.silence.on)}${rng('c-max', 'Pausa máxima, de corta a larga', p.silence.max, .15, 1.5, .05)}
${chk('c-st', 'Quitar partes sin movimiento ni voz', p.still.on)}${rng('c-stm', 'Cuánto puede durar un plano quieto', p.still.max, .5, 6, .1)}${sel('c-tr', 'Transición en los cortes largos', p.trans, { ninguna: 'Ninguna', flash: 'Flash', golpe: 'Golpe de zoom', fundido: 'Fundido a negro' })}${numb('c-md', 'Duración máxima en segundos, 0 sin límite', p.maxDur)}`)}
${G4('Subtítulos', `${chk('c-sub', 'Subtítulos', p.subs.on)}${sel('c-font', 'Letra', p.subs.font, { moderna: 'Moderna', ancha: 'Ancha', estrecha: 'Estrecha', redonda: 'Redonda', elegante: 'Elegante', comic: 'Cómic' })}${rng('c-size', 'Tamaño de los subtítulos', p.subs.size, .5, 2, .05)}${sel('c-pos', 'Posición', p.subs.pos, { arriba: 'Arriba', centro: 'Centro', abajo: 'Abajo' })}
${rng('c-words', 'Palabras por línea, de 1 a 10', p.subs.words, 1, 10, 1)}${col('c-color', 'Color del texto', p.subs.color)}${sel('c-look', 'Forma de los subtítulos', p.subs.look, { borde: 'Con borde', caja: 'En una caja', sombra: 'Con sombra' })}${col('c-stroke', 'Color del borde o la caja', p.subs.stroke)}${chk('c-hl', 'Resaltar la palabra que suena', p.subs.highlight)}${chk('c-key', 'Palabras fuertes más grandes', p.subs.key)}${col('c-hi', 'Color resaltado', p.subs.hi)}${chk('c-up', 'Todo en mayúsculas', p.subs.upper)}`)}
${G4('Movimiento', `${chk('c-zoom', 'Zooms', p.zoom.on)}${rng('c-za', 'Intensidad del zoom', p.zoom.amount, .03, .5, .01)}${chk('c-bar', 'Barra de progreso', p.bar.on)}${col('c-bc', 'Color de la barra', p.bar.color)}`)}
${G4('Color', `<div class="filters">${Object.keys(FILTERS).map(f => `<button type="button" data-a="filter">${f}</button>`).join('')}</div>${rng('c-br', 'Luz', p.color.brightness, .6, 1.5, .02)}${rng('c-co', 'Contraste', p.color.contrast, .6, 1.5, .02)}${rng('c-sa', 'Intensidad del color', p.color.saturation, 0, 1.6, .02)}${rng('c-wa', 'Tono, de frío a cálido', p.color.warm, -1, 1, .05)}`)}
${G4('Sonido y logo', `${chk('c-sfx', 'Efectos de sonido en cortes y zooms', p.sfx.on)}${rng('c-sfv', 'Volumen de los efectos', p.sfx.vol, 0, 1, .05)}${chk('c-norm', 'Igualar el volumen', p.audio.normalize)}${rng('c-mu', 'Volumen de la música', p.audio.music, 0, 1, .02)}${sel('c-lp', 'Posición del logo', p.logo.pos, { der: 'Arriba a la derecha', izq: 'Arriba a la izquierda' })}${rng('c-ls', 'Tamaño del logo', p.logo.size, .5, 2.5, .1)}`)}</div>`;
const readControls = p => { const v = i => $('#c-' + i).value, c = i => $('#c-' + i).checked; return { ...p, format: v('format'), platform: v('format') === p.format ? p.platform : '', fit: v('fit'), focus: c('foa') ? null : +v('fo'), still: { on: c('st'), max: +v('stm') }, sfx: { on: c('sfx'), vol: +v('sfv') }, trans: v('tr'), hook: { on: c('hook'), at: p.hook.at }, maxDur: +v('md') || 0, bar: { on: c('bar'), color: v('bc') }, logo: { pos: v('lp'), size: +v('ls') }, silence: { on: c('sil'), max: +v('max') }, subs: { on: c('sub'), size: +v('size'), pos: v('pos'), words: +v('words'), color: v('color'), stroke: v('stroke'), look: v('look'), font: v('font'), highlight: c('hl'), key: c('key'), hi: v('hi'), upper: c('up') }, zoom: { ...p.zoom, on: c('zoom'), amount: +v('za') }, color: { brightness: +v('br'), contrast: +v('co'), saturation: +v('sa'), warm: +v('wa') }, audio: { normalize: c('norm'), music: +v('mu') } }; };

/* ---------- resultado ---------- */
function cutsOf(h) { return P.subtract([h.plan.range || [0, J.an.duration]], h.out.keep).filter(r => r[1] - r[0] > .15); }
const TOOLS = [['cambio', 'Pedir un cambio'], ['recortar', 'Recortar'], ['subs', 'Subtítulos'], ['rotulos', 'Rótulos'], ['planos', 'Planos de apoyo'], ['formato', 'Otra plataforma'], ['publicar', 'Textos y publicación'], ['ajustes', 'Ajustes']];
const LANGS = ['inglés', 'español', 'portugués', 'francés', 'italiano', 'alemán', 'catalán', 'gallego', 'euskera', 'árabe', 'japonés'];
const lead = h => h.out.lead || 0, moved = (L, d) => L.map(l => ({ ...l, s: l.s + d, e: l.e + d }));
const finalLines = h => [...(h.out.hook?.length ? moved(P.outLines(h.lines, h.out.hook), h.out.hookAt) : []), ...moved(P.outLines(h.lines, h.out.keep), lead(h))];
function tool(id, h, pf) {
  const D = J.an.duration, cuts = cutsOf(h), T = h.out.duration, rg = h.plan.range || [0, D];
  if (id === 'cambio') return `<label class="field"><span>Escríbelo como se lo dirías a un editor</span><textarea id="chg" placeholder="Subtítulos más pequeños">${esc(J.pend || '')}</textarea></label><div class="chips2">${['Más dinámico', 'Subtítulos más grandes', 'Sin zooms', 'Quita el gancho del principio', 'Con efectos de sonido', 'Déjalo en 30 segundos'].map(t => `<button data-a="ctip">${t}</button>`).join('')}</div><button class="hot" data-a="change">Aplicar cambio</button>`;
  if (id === 'recortar') return `<p class="dim">Pon el vídeo en el punto que quieras y pulsa el botón, o escribe el segundo del vídeo original.</p><div class="fields f2"><div class="field"><label for="r-a">Empieza en</label><input type="number" step="0.1" min="0" max="${D.toFixed(1)}" id="r-a" value="${rg[0].toFixed(1)}"><button data-a="mark" data-k="r-a">Empezar aquí</button></div><div class="field"><label for="r-b">Termina en</label><input type="number" step="0.1" min="0" max="${D.toFixed(1)}" id="r-b" value="${rg[1].toFixed(1)}"><button data-a="mark" data-k="r-b">Terminar aquí</button></div></div><button class="hot" data-a="trim">Recortar</button>
  ${cuts.length ? `<h3>Recuperar algo cortado</h3><div class="list tall">${cuts.map((r, i) => { const w = J.words.filter(w => w.s >= r[0] - .1 && w.e <= r[1] + .1).map(w => w.t).join(' '); return `<div class="row"><span class="grow">${mmss(r[0])}, ${(r[1] - r[0]).toFixed(1).replace('.', ',')} s<br><span class="dim">${esc(w || 'Silencio')}</span></span><button data-a="back" data-i="${i}">Recuperar</button></div>`; }).join('')}</div>` : ''}`;
  if (id === 'subs') return h.lines.length ? `<div class="subs">${h.lines.map((l, i) => `<label>${mmss(l.s)}<input data-l="${i}" value="${esc(l.words.map(w => w.t).join(' '))}"></label>`).join('')}</div><button class="hot" data-a="lines">Aplicar correcciones</button><h3 class="ia">Otro idioma</h3><div class="row ia"><select id="lang" aria-label="Idioma" class="grow" style="width:auto">${LANGS.map(l => `<option>${l}</option>`).join('')}</select><button data-a="trad">Traducir subtítulos</button></div><button data-a="srt">Descargar subtítulos en archivo SRT</button>` : `<p class="dim">Este vídeo no tiene voz transcrita, así que no hay subtítulos. Puedes añadir texto en «Rótulos».</p>`;
  if (id === 'rotulos') return `<p class="dim">Textos que aparecen sobre el vídeo. Los segundos son del vídeo ya editado.</p><div id="txs">${h.plan.texts.map(t => txRow({ ...t, start: t.start + lead(h), end: t.end + lead(h) })).join('')}</div><div class="row"><button data-a="txadd">Añadir rótulo</button><button class="hot" data-a="txs">Aplicar rótulos</button></div>`;
  if (id === 'planos') return `<p class="dim">Fotos o vídeos que se ven mientras sigue sonando tu voz.</p><div class="list">${J.media.map(m => { const i = h.plan.ins.find(i => i.id === m.id); return `<div class="ins" data-m="${m.id}"><span class="tn">${m.file.type.startsWith('image/') ? `<img alt="" src="${url(m.file)}">` : `<video muted playsinline preload="metadata" src="${url(m.file)}#t=0.5"></video>`}</span><b>${esc(m.name)}</b><div class="fields f3"><label class="field"><span>Desde</span><input type="number" step="0.1" min="0" max="${T.toFixed(1)}" data-i="at" value="${(i ? P.toOutNear(h.out.keep, i.at) + lead(h) : 0).toFixed(1)}"></label><label class="field"><span>Dura</span><input type="number" step="0.5" min="0.5" max="60" data-i="dur" value="${i?.dur || 3}"></label><label class="field"><span>Cómo</span><select data-i="mode"><option value="entero">Pantalla entera</option><option value="ventana"${i?.mode === 'ventana' ? ' selected' : ''}>En ventana</option></select></label></div><div class="row"><button data-a="inow">Usar el momento actual</button><button data-a="idel">Quitar</button></div></div>`; }).join('')}</div><div class="row"><label class="btn">${ico(I.up)}Añadir fotos o vídeos<input type="file" id="r-media" accept="image/*,video/*" multiple></label>${J.media.length || h.plan.ins.length ? '<button class="hot" data-a="iok">Aplicar planos</button>' : ''}</div>`;
  if (id === 'formato') return `${platPick('to', pf ? pf.id : 'f' + h.plan.format)}${sel('to-fit', 'Cómo se coloca la imagen', h.plan.fit, { recortar: 'Recortar y llenar la pantalla', fondo: 'Verla entera con fondo desenfocado', dividida: 'Cámara arriba y pantalla debajo' })}<div id="camslot"></div><button class="hot" data-a="adapt">Crear esta versión</button><p class="dim">Descarga antes la versión actual, o vuelve a ella con deshacer.</p>`;
  if (id === 'publicar' && !ia) return '<p class="dim">Apunta qué día y en qué red vas a publicar este vídeo.</p><button class="hot" data-a="tocal">Añadir al calendario</button>';
  if (id === 'publicar') { const p = J.pub; return `<button class="${p ? '' : 'hot'}" data-a="ptext">${p ? 'Escribir otros' : 'Escribir título, descripción y hashtags'}</button>${p ? `<h3>Títulos</h3><div class="hooks">${p.titles.map(t => `<button data-a="cp" title="Copiar">${esc(t)}</button>`).join('')}</div><label class="field"><span>Descripción</span><textarea id="u-cap" style="min-height:170px">${esc([p.caption, p.chapters.length > 2 ? p.chapters.map(c => mmss(c.t) + ' ' + c.name).join('\n') : '', p.tags.join(' ')].filter(Boolean).join('\n\n'))}</textarea></label><button data-a="cpc">Copiar descripción</button>${p.comment ? `<p class="note">Para fijar en comentarios: ${esc(p.comment)}</p>` : ''}` : '<p class="dim">Salen de lo que dices en el vídeo y de «Mi canal».</p>'}<div class="row"><button data-a="tocal">Programar en el calendario</button></div>`; }
  return `${controls(h.plan)}<button class="hot sticky" data-a="manual">Aplicar ajustes</button>`;
}
function result() {
  const h = cur(), D = J.an.duration, rg = h.plan.range || [0, D], pf = P.PLATFORMS.find(p => p.id === h.plan.platform), over = pf?.max && h.out.duration > pf.max + .5 ? pf : null, li = a => `<ul class="sum">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const t = J.tool ||= 'cambio';
  main.innerHTML = `${J.clip != null && B ? '<a class="back" href="#clips">Volver a los clips</a>' : ''}<div class="two res"><section class="stick"><div class="screen"><video id="v" controls playsinline src="${url(h.out.blob)}"></video></div><div class="row"><button data-a="cmp" class="grow">Ver original</button><button data-a="undo" aria-label="Deshacer" title="Deshacer"${J.hi < 1 ? ' disabled' : ''}>${ico(I.undo)}</button><button data-a="redo" aria-label="Rehacer" title="Rehacer"${J.hi >= J.hist.length - 1 ? ' disabled' : ''}>${ico(I.redo)}</button></div></section>
  <section><div><h1 class="big-n">${mmss(rg[1] - rg[0])} → ${mmss(h.out.duration)}</h1><p class="dim">${esc(J.name)}${pf ? ' · ' + pf.name : ''} · ${h.out.w}×${h.out.h} · ${mb(h.out.blob.size)}</p></div>
  <div class="wave" role="img" aria-label="Audio del original: en rojo lo que se queda, apagado lo que se ha cortado">${wave(J.an, h.out.keep, 110, rg)}</div>
  <button class="hot big" data-a="dl">${ico(I.down)}Descargar</button><div class="row"><button class="grow" data-a="save">${J.saved ? 'Guardado' : 'Guardar en borradores'}</button><button class="grow" data-a="cover">Hacer la portada</button>${J.src && J.clip == null ? '<a class="btn grow" href="#editar">Probar otro estilo</a>' : ''}<button data-a="trash">${ico(I.bin)}Borrar</button></div>
  ${h.summary?.length ? li(h.summary) : ''}${h.unsupported?.length ? `<div class="note"><b>No he podido hacer esto</b>${li(h.unsupported)}</div>` : ''}${h.note ? `<p class="note">${esc(h.note)}</p>` : ''}${over ? `<p class="note">${over.name} suele admitir hasta ${over.max < 120 ? over.max + ' segundos' : over.max / 60 + ' minutos'} y este vídeo dura ${mmss(h.out.duration)}. Pide «déjalo en ${over.max} segundos» si te hace falta.</p>` : ''}
  ${ia && !G.data().said?.length && J.clip == null && J.words?.length > 25 ? `<div class="note"><p>¿Hablas tú en este vídeo? Puedo aprender de él para que tus guiones suenen a ti.</p><div class="row" style="margin-top:10px"><button data-a="voz">Sí, aprender de mi voz</button></div></div>` : ''}
  ${J.learn ? `<div class="note"><p>¿Quieres que tu estilo «${esc(styleOf().name)}» recuerde este cambio?</p><div class="row" style="margin-top:10px"><button data-a="learn">Sí, recordarlo</button><button class="bare" data-a="nolearn">No</button></div></div>` : ''}
  <div class="tools"><h2>Retocar</h2><div class="tabs" role="tablist" aria-label="Herramientas">${TOOLS.map(([k, n]) => k === 'publicar' && !ia ? [k, 'Programar'] : [k, n]).map(([k, n]) => `<button role="tab" id="tb-${k}" aria-controls="tool" aria-selected="${k === t}" data-a="tool" data-k="${k}">${n}</button>`).join('')}</div><section class="tool" id="tool" role="tabpanel" aria-labelledby="tb-${t}">${tool(t, h, pf)}</section></div></section></div>`;
  const tb = $('#tb-' + t); tb.parentElement.scrollLeft = tb.offsetLeft - tb.parentElement.offsetLeft - 40;
  camShow();
}
const txRow = t => `<div class="tx1"><input aria-label="Texto del rótulo" maxlength="120" placeholder="Texto" value="${esc(t.text)}"><label>Desde <input type="number" step="0.1" min="0" value="${+t.start.toFixed(1)}"></label><label>Hasta <input type="number" step="0.1" min="0" value="${+t.end.toFixed(1)}"></label><select aria-label="Posición">${['arriba', 'centro', 'abajo'].map(p => `<option${p === t.pos ? ' selected' : ''}>${p}</option>`).join('')}</select><button data-a="txdel">Quitar</button></div>`;
const again = (plan, summary, lines) => run('manual', { plan, summary, lines });
async function thumb(blob) { try { const s = await E.open(blob); const [t] = await E.grab(s, [Math.min(1, s.duration / 2)], 320); s.dispose(); return t; } catch { return null; } }
async function save() {
  const h = cur(), id = J.id ||= uid();
  navigator.storage?.persist?.().catch(() => { });
  await S.saveDraft({ id, name: J.name, at: Date.now(), duration: h.out.duration, size: J.file.size + h.out.blob.size, thumb: await thumb(h.out.blob), an: J.an, words: J.words, styleId: J.styleId, kind: J.kind, script: J.script, srcId: J.srcId, pub: J.pub || null, clip: J.clip != null, cam: J.cam, version: { ...h, out: { ...h.out, blob: null } } }, { out: h.out.blob, music: J.music, media: J.media.map(({ id, name, file }) => ({ id, name, file })) }, J.file);
  J.saved = true; toast('Guardado en borradores');
}
async function openDraft(id) {
  const [d, f] = [await S.get('drafts', id), await S.get('files', id)]; const sf = d && f && await S.source(d, f); if (!sf) throw new Error('Este borrador está incompleto.');
  E ||= await import('./engine.js'); J?.src?.dispose(); B = null;
  J = { id, file: sf, src: null, srcId: d.srcId || d.id, media: f.media || [], pub: d.pub, cam: d.cam || { ...P.DEFAULTS.cam }, name: d.name, an: d.an, words: d.words, wnote: '', styleId: [...styles, ...LOOKS].some(s => s.id === d.styleId) ? d.styleId : '', music: f.music, hist: [{ ...d.version, out: { ...d.version.out, blob: f.out } }], hi: 0, saved: true, kind: d.kind || 'hablado', plat: '', script: d.script || '' };
  J.hist[0].plan = P.cleanPlan(J.hist[0].plan, J.an.duration);
  location.hash = 'resultado';
}
const fname = (n, ext) => (n.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'corte') + (ext ? '.' + ext : '-editado.mp4');
async function download(blob, name, ext) {
  const filename = fname(name, ext);
  const d = await (window.claude?.use ? claude.use('downloads').catch(() => null) : null);
  if (d) { try { await d.save({ filename, data: blob }); toast('Descargado'); } catch (e) { if (e.code !== 'declined') toast({ too_large: 'El archivo pesa demasiado para guardarlo desde aquí. Baja la calidad en Ajustes.', host_unavailable: 'La app de Claude no puede guardar archivos aquí. Abre Corte en Safari o Chrome.' }[e.code] || 'No se ha podido descargar. Prueba otra vez en unos segundos.'); } return; }
  const file = new File([blob], filename, { type: blob.type || 'video/mp4' });
  if (mobile && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => { });
  Object.assign(document.createElement('a'), { href: url(blob), download: filename }).click();
}

/* ---------- estilos ---------- */
function stylesView() {
  main.innerHTML = `<section><a class="back" href="${ia ? '#canal">Mi canal' : '#f-estilo">Editar con mi estilo'}</a><h1>Mis estilos</h1><p class="dim">Sube vídeos que ya tengas editados y cuenta tus reglas. Cada vídeo nuevo saldrá así.</p><button class="hot" data-a="snew" style="justify-self:start">Crear estilo</button></section>
  ${styles.length ? `<div class="looks">${styles.map(s => `<div class="lk"><span class="stage">${frame(s.plan)}</span><b>${esc(s.name)}</b><span class="dim">${s.def ? 'Es el predeterminado. ' : ''}${esc(s.instr || s.always || 'Sin instrucciones')}</span><div class="row"><button data-a="sedit" data-id="${s.id}">Editar</button><button data-a="sdup" data-id="${s.id}">Duplicar</button>${s.def ? '' : `<button data-a="sdef" data-id="${s.id}">Usar siempre</button>`}<button data-a="sdel" data-id="${s.id}">Borrar</button></div></div>`).join('')}</div>` : ''}
  <section><h2>Estilos listos para usar</h2><div class="looks">${LOOKS.map(l => `<div class="lk"><span class="stage">${frame(l.plan)}</span><b>${l.name}</b><span class="dim">${l.text}</span><div class="row"><button data-a="lcopy" data-id="${l.id}">Personalizar</button></div></div>`).join('')}</div></section>`;
}
const FILES = { logo: ['Logo', 'image/*'], music: ['Música', 'audio/*'], intro: ['Intro', 'video/*'], outro: ['Cierre', 'video/*'] };
function styleEdit() {
  const s = editing, f = s.profile;
  const facts = f && [['Cortes por minuto', Math.round(f.cutsPerMin)], ['Pausa máxima', f.pause ? f.pause.toFixed(2).replace('.', ',') + ' s' : 'sin confirmar'], ['Formato', f.format], ['Duración habitual', mmss(f.duration)], ['Subtítulos', f.looked ? (s.plan.subs.on ? 'sí' : 'no') : 'sin confirmar']];
  main.innerHTML = `<section><h1>${s.isNew ? 'Nuevo estilo' : 'Editar estilo'}</h1><label class="field"><span>Nombre</span><input id="s-name" maxlength="60" value="${esc(s.name)}"></label></section>
  <section><h2>Vídeos de ejemplo</h2><p class="dim">De 1 a 10 vídeos tuyos ya editados. Se miden aquí y luego se descartan.</p>
  <div class="ia">${chk('s-look', 'Dejar que Claude mire unos fotogramas para reconocer los subtítulos y los colores', s.look)}</div>
  <label class="btn" style="justify-self:start">Elegir vídeos<input type="file" id="s-ex" accept="video/*,.mov,.mp4,.webm" multiple></label><div id="s-prog"></div>
  ${facts ? `<div class="fields">${facts.map(([a, b]) => `<div><span class="dim">${a}</span><br><b>${esc(b)}</b></div>`).join('')}</div>${f.notes?.length ? `<ul class="sum">${f.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}${f.unsure?.length ? `<p class="note">Sin confirmar: ${esc(f.unsure.join('; '))}. Revísalo abajo.</p>` : ''}` : ''}</section>
  <section><h2>Tus reglas</h2><label class="field"><span>Cómo tienen que ser tus ediciones</span><textarea id="s-instr" placeholder="Ritmo rápido, zoom cuando digo algo importante">${esc(s.instr)}</textarea></label>
  <div class="fields"><label class="field"><span>Siempre tiene que llevar</span><textarea id="s-always" placeholder="Subtítulos blancos con borde negro">${esc(s.always)}</textarea></label><label class="field"><span>Nunca debe llevar</span><textarea id="s-never" placeholder="Música">${esc(s.never)}</textarea></label></div></section>
  <section><h2>Elementos</h2><div class="fields">${Object.entries(FILES).map(([k, [l, a]]) => `<div class="row"><label class="btn">${l}<input type="file" id="s-f-${k}" data-f="${k}" accept="${a}"></label><span class="dim grow">${esc(s[k]?.name || (s[k] ? 'Añadido' : 'Ninguno'))}</span>${s[k] ? `<button class="bare" data-a="sclr" data-f="${k}">Quitar</button>` : ''}</div>`).join('')}</div></section>
  <section><h2>Ajustes del estilo</h2>${controls(s.plan)}</section><div class="row"><button class="hot grow" data-a="ssave">Guardar estilo</button><button data-a="scancel">Cancelar</button></div>`;
}
function keepForm() { if (!$('#s-name')) return; Object.assign(editing, { name: $('#s-name').value.trim(), instr: $('#s-instr').value.trim(), always: $('#s-always').value.trim(), never: $('#s-never').value.trim(), look: $('#s-look').checked, plan: readControls(editing.plan) }); }
// Mide vídeos ya publicados y, si hace falta, escucha cómo habla: el primer minuto y el final de cada uno.
async function study(files, { look, voice, say, signal }) {
  E ||= await import('./engine.js');
  const list = [...files].slice(0, voice ? 8 : 10), ms = [], imgs = [], bad = [], pcm = [];
  for (const [i, f] of list.entries()) {
    let v; try {
      v = await E.open(f); ms.push(await E.measure(v, p => say('watch', (i + p) / list.length, `${i + 1} de ${list.length}`), signal));
      if (look) imgs.push(...await E.grab(v, list.length > 3 ? [v.duration * .5] : [v.duration * .2, v.duration * .5, v.duration * .8]));
      if (voice && v.a) { const D = v.duration, cut = D > 80, a = await E.readAudio(v, { pcm: true, limit: cut ? 60 : D, signal }), z = cut ? await E.readAudio(v, { pcm: true, from: D - 15, limit: D, signal }) : null; pcm.push({ name: f.name.replace(/\.[^.]+$/, ''), parts: [a.pcm, z?.pcm].filter(Boolean) }); }
    } catch (e) { if (signal.aborted || e.name === 'AbortError') throw e; bad.push(f.name); } finally { v?.dispose(); }
  }
  if (!ms.length) throw new E.UserError('No se ha podido leer ninguno de los vídeos.');
  const said = [];
  for (const [i, p] of pcm.entries()) {
    const t = []; for (const [k, a] of p.parts.entries()) { const r = await transcribe(a, (_, q) => say('listen', (i + (k + q) / p.parts.length) / pcm.length, `${i + 1} de ${pcm.length}`), signal); t.push(r.words.map(w => w.t).join(' ')); }
    const text = t.filter(Boolean).join(' […] '); if (text.split(' ').length > 8) said.push({ name: p.name, text: text.slice(0, 3000) });
  }
  const med = k => { const a = ms.map(m => m[k]).filter(x => x != null).sort((a, b) => a - b); return a.length ? a[a.length >> 1] : null; };
  const r = med('w') / med('h'), format = Object.entries({ '9:16': 9 / 16, '4:5': .8, '1:1': 1, '16:9': 16 / 9 }).sort((a, b) => Math.abs(Math.log(a[1] / r)) - Math.abs(Math.log(b[1] / r)))[0][0];
  return { imgs, said, bad, f: { examples: ms.length, cutsPerMin: med('cutsPerMin'), pause: med('pause'), duration: med('duration'), brillo: med('bright'), contraste: med('contrast'), saturacion: med('sat'), format, notes: [], unsure: [], looked: false } };
}
// Pasa lo medido y lo visto a los ajustes de un estilo.
function applyLook(s, f, a) {
  s.profile = f; s.plan.format = f.format; if (f.pause) s.plan.silence = { on: f.pause < 1.2, max: Math.max(.15, Math.min(1.5, f.pause)) };
  if (a?.subs) { s.plan.subs = P.cleanPlan({ subs: a.subs }, 9e9, s.plan).subs; f.looked = true; f.notes = (a.notes || []).map(String).slice(0, 5); f.unsure = (a.unsure || []).map(String).slice(0, 4); }
  if (!f.looked) f.unsure = ['subtítulos y colores'];
}
async function learnExamples(files) {
  keepForm(); const s = editing, ctl = new AbortController(); busy = { ctl };
  $('#s-prog').innerHTML = '<p id="s-t"></p><div class="bar"><i id="s-b"></i></div>';
  const say = (_, p, t) => { if ($('#s-b')) { $('#s-b').style.width = p * 100 + '%'; $('#s-t').textContent = t; } };
  try {
    const r = await study(files, { look: s.look, voice: false, say: (k, p, t) => say(k, p, 'Midiendo ' + t), signal: ctl.signal }); let a = null;
    if (s.look) { say('', 1, 'Claude está mirando los fotogramas'); a = await AI.lookAtExamples(r.imgs, r.f, ctl.signal).catch(e => { console.warn(e); return null; }); }
    applyLook(s, r.f, a); if (r.bad.length) toast('No se han podido leer: ' + r.bad.join(', '));
  } finally { busy = null; }
  if (editing === s && location.hash === '#estilo') { keepForm2(); styleEdit(); }
}
// Un trabajo largo con su pantalla de progreso y su botón de cancelar.
async function analyse(stages, title, f) {
  const ctl = new AbortController(), say = progress(stages, title, null); busy = { ctl }; let lock, r;
  navigator.wakeLock?.request('screen').then(l => { lock = l; if (!busy) l.release(); }).catch(() => { });
  try { r = await f(say, ctl.signal); } catch (e) { if (!ctl.signal.aborted) e?.code ? toast(AI.why(e)) : fail(e); r = null; }
  finally { if (busy?.ctl === ctl) busy = null; lock?.release().catch(() => { }); }
  await route(); return r;
}
// Lo escrito mientras se medía no se pierde, pero los ajustes son los recién aprendidos.
function keepForm2() { const p = editing.plan; keepForm(); editing.plan = p; }

/* ---------- ajustes ---------- */
async function settings() {
  const e = await navigator.storage?.estimate?.().catch(() => null);
  main.innerHTML = `<section style="max-width:680px"><h1>Ajustes</h1>${sel('q', 'Calidad de exportación', pref.get('q') || 'alta', { alta: 'Alta, hasta 1080p', ligera: 'Ligera, hasta 720p y más rápida' })}</section>
  <section style="max-width:680px"><h2>Añadir a la pantalla de inicio</h2><div class="list"><p><b>iPhone o iPad.</b> Abre esta página en Safari, toca Compartir y después «Añadir a pantalla de inicio».</p><p><b>Android.</b> En Chrome, abre el menú de tres puntos y toca «Añadir a pantalla de inicio».</p><p><b>Ordenador.</b> En Chrome o Edge, busca «Instalar» o «Crear acceso directo» en el menú. En Safari, Archivo y «Añadir al Dock».</p></div></section>
  <section style="max-width:680px"><h2>Privacidad</h2>${ia ? '' : '<p>Los vídeos, borradores, estilos y el calendario se guardan en este dispositivo. No se envía nada a ningún sitio.</p>'}<p class="ia">Los vídeos, borradores, guiones, estilos y el calendario se guardan en este dispositivo. A Claude se envía texto: tus instrucciones, tu estilo, lo que se dice en el vídeo y, para los guiones, lo que sé de tu canal. Para conocer tu canal se envía lo que dices en los vídeos que elijas y, si lo dejas marcado, unos fotogramas y tus capturas; el enlace se busca en internet. Al traducir, escribir textos de publicación o buscar clips también se envía lo que se dice en el vídeo. Al editar, los fotogramas solo se envían si lo marcas. ${window.CORTE ? 'Ese texto pasa por el servidor de Corte, que no lo guarda. ' : ''}Al buscar tendencias, las palabras de búsqueda pueden llegar a buscadores externos.</p><p>Si borras los datos del navegador, se pierden los borradores. Descarga lo que quieras conservar.</p><p class="dim">${ia ? 'Claude: disponible. ' : ''}${e ? 'Espacio usado: ' + mb(e.usage || 0) + '.' : ''}</p>${window.CORTE ? '<button data-a="salir" style="justify-self:start">Cerrar sesión</button>' : ''}<button data-a="wipe" style="justify-self:start">Borrar todos mis datos</button></section>
  <p class="dim">Usa Mediabunny (MPL 2.0), Transformers.js (Apache 2.0), ONNX Runtime (MIT), Whisper (MIT) y FFmpeg para el audio AAC (LGPL 2.1).</p>`;
  $('#q').onchange = ev => pref.set('q', ev.target.value);
}

/* ---------- navegación y acciones ---------- */
async function route() {
  if (busy) return;
  let h = location.hash.slice(1) || 'inicio'; if (!ia && ['guiones', 'guion', 'tendencias', 'escribir', 'canal'].includes(h)) { h = 'funciones'; history.replaceState(null, '', '#funciones'); } freeUrls(); scrollTo(0, 0);
  document.querySelectorAll('#nav a,.gear').forEach(a => a.hash.slice(1) === ({ estilo: 'canal', estilos: 'canal', guion: 'guiones', clips: 'inicio', editar: 'inicio', resultado: 'inicio', portada: 'funciones', borradores: 'funciones', tendencias: 'guiones', escribir: 'guiones' }[h] || (h.startsWith('f-') ? 'funciones' : h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (h === 'editar' && (B?.base || J)?.src) { if (B) J = B.base; return editor(); }
  if (h === 'resultado' && J?.hi >= 0) return result();
  if (h === 'clips' && B) return clipsView();
  if (h === 'funciones') return FN.list();
  if (h === 'borradores') return draftsView();
  if (h === 'tendencias' || h === 'escribir') { G.mode(h === 'escribir' ? 'idea' : 'trends'); history.replaceState(null, '', '#guiones'); return G.view(); }
  if (h.startsWith('f-') && await FN.page(h.slice(2))) return;
  if (h === 'portada') return CV.view();
  if (h === 'canal') return PF.view();
  if (h === 'calendario') return CAL.view();
  if (h === 'guiones') return G.view();
  if (h === 'guion') return G.edit();
  if (h === 'estilos') return stylesView();
  if (h === 'estilo' && editing) return styleEdit();
  if (h === 'ajustes') return settings();
  return home();
}
const A = {
  tool: b => { if ($('#chg')) J.pend = $('#chg').value; J.tool = b.dataset.k; const h = cur(); document.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t === b)); $('#tool').innerHTML = tool(J.tool, h, P.PLATFORMS.find(p => p.id === h.plan.platform)); $('#tool').setAttribute('aria-labelledby', b.id); b.scrollIntoView({ block: 'nearest', inline: 'center' }); camShow(); },
  ctip: b => { const t = $('#chg'); t.value = J.pend = (t.value.trim() ? t.value.trim().replace(/[.,]?$/, '. ') : '') + b.textContent; },
  salir: async () => { await fetch('/api/salir', { method: 'POST' }).catch(() => { }); pref.set('corte-dentro', ''); location.reload(); },
  corner: b => { J.cam.x = b.dataset.x === '1' ? 1 - J.cam.w : 0; J.cam.y = b.dataset.y === '1' ? 1 - J.cam.h : 0; camPos(); },
  mark: b => { const v = $('#v'), orig = $('[data-a=cmp]').textContent !== 'Ver original'; $('#' + b.dataset.k).value = (orig ? v.currentTime : P.toSrc(cur().out.keep, Math.max(0, v.currentTime - lead(cur())))).toFixed(1); },
  trim: () => { const a = +$('#r-a').value, b = +$('#r-b').value; if (!(b - a >= .5)) return toast('El final tiene que ir después del principio.'); return again({ ...cur().plan, range: a <= .05 && b >= J.an.duration - .1 ? null : [a, b] }, ['Recortado de ' + mmss(a) + ' a ' + mmss(b)]); },
  trad: b => wait(b, async () => { const h = cur(), lang = $('#lang').value, o = await AI.translate({ lines: h.lines, lang }); await again({ ...h.plan, subs: { ...h.plan.subs, on: true } }, ['Subtítulos en ' + lang], h.lines.map((l, i) => o[i] ? P.editLine(l, o[i]) : l)); }),
  srt: () => download(new Blob([P.srt(finalLines(cur()))], { type: 'application/x-subrip' }), J.name, 'srt'),
  inow: b => { const r = b.closest('.ins'), v = $('#v'), orig = $('[data-a=cmp]').textContent !== 'Ver original'; r.querySelector('[data-i=at]').value = (orig ? P.toOutNear(cur().out.keep, v.currentTime) + lead(cur()) : v.currentTime).toFixed(1); },
  idel: b => { const r = b.closest('.ins'); J.media = J.media.filter(m => m.id !== r.dataset.m); r.remove(); if (!$('[data-a=iok]')) $('#r-media').parentElement.insertAdjacentHTML('afterend', '<button class="hot" data-a="iok">Aplicar planos</button>'); },
  iok: () => again({ ...cur().plan, ins: [...document.querySelectorAll('.ins')].map(r => { const v = k => r.querySelector(`[data-i=${k}]`).value; return { id: r.dataset.m, at: P.toSrc(cur().out.keep, Math.max(0, +v('at') - lead(cur()))), dur: +v('dur'), mode: v('mode') }; }) }, ['Planos de apoyo colocados']),
  ptext: b => wait(b, async () => { const h = cur(); const p = await AI.publishTexts({ lines: finalLines(h), plat: P.PLATFORMS.find(p => p.id === h.plan.platform), ch: G.channel(), title: J.name }); J.pub = p; J.saved = false; if (J.tool === 'publicar' && $('#tool')) $('#tool').innerHTML = tool('publicar', h); }),
  cp: b => copy(b.textContent), cpc: () => copy($('#u-cap').value), tocal: () => CAL.add({ title: J.pub?.titles[0] || J.name, plat: cur().plan.platform || 'tiktok', state: 'editado', note: J.pub?.caption || '', script: J.script || '' }),
  cover: b => { b.disabled = true; return CV.open(J).finally(() => b.disabled = false); },
  bgo: () => batch(), bplay: b => { const c = B.list[+b.dataset.i], v = document.createElement('video'); v.controls = v.playsInline = true; v.src = url(J.file || B.base.file); v.onloadedmetadata = () => { v.currentTime = c.start; v.play().catch(() => { }); }; v.ontimeupdate = () => { if (v.currentTime > c.end) v.pause(); }; b.replaceWith(v); },
  bnud: b => { const c = B.list[+b.dataset.i], k = b.dataset.k, v = c[k] + +b.dataset.d; if (k === 'start' ? v < 0 || v > c.end - 3 : v > B.base.an.duration || v < c.start + 3) return; c[k] = v; const p = b.closest('.clip'); p.querySelectorAll('.dim')[1].textContent = `Minuto ${mmss(c.start)} a ${mmss(c.end)}`; const t = p.querySelector('.tag'); if (t) t.textContent = mmss(c.end - c.start); },
  bone: b => { const c = B.list[+b.dataset.i].J; return download(c.hist[c.hi].out.blob, c.name); }, bedit: b => { J = B.list[+b.dataset.i].J; J.tool = 'cambio'; location.hash = 'resultado'; },
  bdl: async () => { const a = B.list.filter(c => c.J).map(c => new File([c.J.hist[c.J.hi].out.blob], fname(c.J.name), { type: 'video/mp4' })); if (!window.claude?.use && mobile && navigator.canShare?.({ files: a })) return navigator.share({ files: a }).catch(() => { }); for (const [i, f] of a.entries()) { if (i) await new Promise(r => setTimeout(r, 700)); await download(f, B.list.filter(c => c.J)[i].J.name); } },
  bsave: async b => { b.disabled = true; const old = J; try { for (const c of B.list) if (c.J && !c.J.saved) { J = c.J; await save(); } toast('Clips guardados en borradores'); } finally { J = old; b.disabled = false; } },
  tip: b => { const t = $('#instr'); t.value = (t.value.trim() ? t.value.trim().replace(/[.,]?$/, '. ') : '') + b.textContent; J.instr = t.value; },
  go: () => { keepEd(); return run(J.mode === 'clips' ? 'clips' : 'first', J.instr); },
  cancel: () => busy?.ctl.abort(), skip: () => busy?.skip?.(),
  cmp: b => { const v = $('#v'), o = b.textContent === 'Ver original'; v.src = url(o ? J.file : cur().out.blob); b.textContent = o ? 'Ver editado' : 'Ver original'; v.play().catch(() => { }); },
  undo: () => { J.hi--; J.saved = J.learn = false; route(); }, redo: () => { J.hi++; J.saved = false; route(); },
  dl: () => { const p = P.PLATFORMS.find(p => p.id === cur().plan.platform); return download(cur().out.blob, J.name + (p ? ' ' + p.name : '')); }, save: async b => { b.disabled = true; try { await save(); b.textContent = 'Guardado'; } finally { b.disabled = false; } },
  trash: async () => { if (!await ask('¿Borrar este vídeo?', 'Se elimina la edición y su borrador. El original de tu galería no se toca.', 'Borrar')) return; if (J.id) await S.delDraft(J.id); J.src?.dispose(); J = null; location.hash = 'inicio'; toast('Borrado'); },
  change: () => { const t = $('#chg').value.trim(); if (!t) return $('#chg').focus(); J.pend = ''; return run('ask', t); },
  lines: () => { const h = cur(), L = h.lines.map((l, i) => { const t = $(`[data-l="${i}"]`).value; return t.trim() === l.words.map(w => w.t).join(' ') ? l : P.editLine(l, t); }).filter(l => l.words.length); return again({ ...h.plan, subs: { ...h.plan.subs, on: true } }, ['Subtítulos corregidos a mano'], L); },
  back: b => { const h = cur(), r = cutsOf(h)[+b.dataset.i]; return again({ ...h.plan, protect: [...h.plan.protect, r], remove: P.subtract(h.plan.remove, [r]), maxDur: h.plan.maxDur ? h.plan.maxDur + r[1] - r[0] : 0 }, ['Fragmento recuperado']); },
  adapt: () => { const h = cur(), t = target($('[name=to]:checked')?.value); if (!t) return toast('Elige una plataforma.'); return again({ ...h.plan, ...t, fit: $('#to-fit').value, cam: J.cam }, ['Versión ' + (P.PLATFORMS.find(p => p.id === t.platform)?.name || t.format)]); },
  txadd: () => { const h = cur(); $('#txs').insertAdjacentHTML('beforeend', txRow({ text: '', start: lead(h), end: Math.min(lead(h) + 3, h.out.duration), pos: 'arriba' })); $('#txs').lastElementChild.querySelector('input').focus(); }, txdel: b => b.parentElement.remove(),
  txs: () => again({ ...cur().plan, texts: [...document.querySelectorAll('.tx1')].map(r => { const [t, a, b] = r.querySelectorAll('input'); return { text: t.value, start: Math.max(0, +a.value - lead(cur())), end: +b.value - lead(cur()), pos: r.querySelector('select').value }; }) }, ['Rótulos cambiados']),
  filter: b => { const f = FILTERS[b.textContent]; ['br', 'co', 'sa', 'wa'].forEach((k, i) => $('#c-' + k).value = f[i]); },
  manual: () => again(readControls(cur().plan), ['Ajustes aplicados a mano']),
  learn: async () => { const s = styleOf(), p = cur().plan; for (const k of ['format', 'platform', 'fit', 'still', 'trans', 'bar', 'logo', 'silence', 'subs', 'color', 'audio', 'sfx', 'cam']) s.plan[k] = structuredClone(p[k]); s.plan.hook = { on: p.hook.on, at: null }; s.plan.zoom = { ...p.zoom, times: [] }; if (cur().ask) s.instr = [s.instr, cur().ask].filter(Boolean).join('. '); await S.put('styles', s); J.learn = false; J.asked = true; route(); toast('Estilo actualizado'); },
  nolearn: () => { J.learn = false; J.asked = true; route(); },
  open: b => openDraft(b.dataset.id),
  ren: async b => { const d = await S.get('drafts', b.dataset.id), n = await ask('Cambiar el nombre', '', 'Guardar', d.name); if (n) { d.name = n; await S.put('drafts', d); if (J?.id === d.id) J.name = n; route(); } },
  dup: async b => { const d = await S.get('drafts', b.dataset.id), f = await S.get('files', b.dataset.id); d.id = uid(); d.name += ' (copia)'; d.at = Date.now(); delete f.id; await S.saveDraft(d, f); route(); },
  ddl: async b => { const d = await S.get('drafts', b.dataset.id), f = await S.get('files', b.dataset.id); return download(f.out, d.name); },
  ddel: async b => { if (await ask('¿Borrar este borrador?', 'Se elimina de este dispositivo y no se puede recuperar.', 'Borrar')) { await S.delDraft(b.dataset.id); if (J?.id === b.dataset.id) { J.src?.dispose(); J = null; } route(); } },
  snew: () => { editing = { id: uid(), isNew: true, name: '', instr: '', always: '', never: '', look: true, plan: structuredClone(P.DEFAULTS), profile: null, def: !styles.length }; location.hash = 'estilo'; },
  lcopy: b => { const l = LOOKS.find(l => l.id === b.dataset.id); editing = { id: uid(), isNew: true, name: l.name + ' a mi manera', instr: l.instr, always: '', never: '', look: true, plan: structuredClone(l.plan), profile: null, def: !styles.length }; location.hash = 'estilo'; },
  sedit: b => { editing = structuredClone(styles.find(s => s.id === b.dataset.id)); location.hash = 'estilo'; },
  sdup: async b => { const s = structuredClone(styles.find(s => s.id === b.dataset.id)); s.id = uid(); s.name += ' (copia)'; s.def = false; await S.put('styles', s); await loadStyles(); route(); },
  sdef: async b => { for (const s of styles) { s.def = s.id === b.dataset.id; await S.put('styles', s); } route(); },
  sdel: async b => { if (await ask('¿Borrar este estilo?', 'Los vídeos ya editados no cambian.', 'Borrar')) { await S.del('styles', b.dataset.id); await loadStyles(); route(); } },
  sclr: b => { keepForm(); editing[b.dataset.f] = null; styleEdit(); },
  ssave: async () => { if (busy) return toast('Espera a que terminen de medirse los ejemplos.'); keepForm(); if (!editing.name) { toast('Ponle un nombre al estilo.'); return $('#s-name').focus(); } delete editing.isNew; await S.put('styles', editing); await loadStyles(); editing = null; location.hash = 'estilos'; toast('Estilo guardado'); },
  scancel: () => { busy?.ctl.abort(); busy = null; editing = null; location.hash = 'estilos'; },
  wipe: async () => { if (await ask('¿Borrar todos tus datos?', 'Se eliminan todos los borradores, guiones, estilos y el calendario de este dispositivo.', 'Borrar todo')) { await S.wipe(); G.reset(); CAL.reset(); PF.reset(); B = null; await G.load(); J?.src?.dispose(); J = null; await loadStyles(); toast('Todo borrado'); route(); } },
};
const G = makeScripts({ $, main, S, AI, esc, toast, ask, ico, I, uid, start: (f, id) => start(f, id), plan: o => CAL.add(o) });
const FN = makeFuncs({ main, ico, ia: () => ia, style: () => styles.some(s => s.id === 'mi-canal') });
const engine = async () => E ||= await import('./engine.js');
const CV = makeCover({ $, main, AI, esc, toast, url, ico, I, download, engine, wait }), CAL = makeCalendar({ $, main, S, AI, esc, toast, ask, uid, download, wait, G });
const PF = makeProfile({ $, main, S, AI, G, esc, toast, ico, I, frame, study, analyse, engine, fail, wait, styles: () => styles, editStyle: id => A.sedit({ dataset: { id } }),
  // El estilo aprendido se aplica solo, salvo que ya hubiera otro elegido como predeterminado.
  saveStyle: async ({ f, look }) => { const o = styles.find(s => s.id === 'mi-canal'), s = o ? structuredClone(o) : { id: 'mi-canal', name: 'Mi estilo', instr: '', always: '', never: '', look: true, plan: structuredClone(P.DEFAULTS), def: !styles.some(s => s.def) }; applyLook(s, f, look); await S.put('styles', s); await loadStyles(); } });
Object.assign(A, G.actions, CV.actions, CAL.actions, PF.actions, { voz: b => PF.fromWords(b, J.name, J.words) });
const loadStyles = async () => { styles = (await S.all('styles').catch(() => [])).map(s => ({ ...s, plan: P.cleanPlan(s.plan, 9e9) })).sort((a, b) => a.name.localeCompare(b.name)); };
document.addEventListener('click', e => { const od = e.target.closest('[data-do]'); if (od) { wantDo = od.dataset.do; want = ''; wantClips = false; } else if (e.target.id !== 'pick') wantDo = ''; const lk = e.target.closest('[data-look]'); if (lk) { want = lk.dataset.look; wantClips = false; } else if (e.target.closest('[data-clips]')) { want = ''; wantClips = true; } else if (e.target.closest('#drop') && e.target.id !== 'pick') { want = ''; wantClips = false; } wantOpts = !!e.target.closest('[data-opts]') || (wantOpts && e.target.id === 'pick'); if (wantOpts && e.target.id !== 'pick') { want = ''; wantClips = false; } const b = e.target.closest('[data-a]'); if (b) Promise.resolve().then(() => A[b.dataset.a](b)).catch(fail); });
document.addEventListener('input', e => { if (/^[gk]-/.test(e.target.id)) G.input(e.target); if (/^p-/.test(e.target.id)) CV.input(e.target); if (e.target.dataset.cl) clipInput(e.target); if (e.target.id === 'instr') J.instr = e.target.value; if (e.target.id === 'chg') J.pend = e.target.value; });
document.addEventListener('change', e => {
  const t = e.target, f = t.files?.[0]; if (t.name === 'style') J.styleId = t.value; if (t.name === 'plat') J.plat = t.value; if (t.name === 'kind') J.kind = t.value; if (t.id === 'scr') J.script = t.value; if (t.id === 'see') J.see = t.checked;
  if (/^[gk]-/.test(t.id) || t.name === 'g-mode') return G.changed(t).catch(fail);
  if (t.id === 'u-home') return t.files.length ? PF.teach([...t.files]).catch(fail) : undefined;
  if (/^u-/.test(t.id)) return PF.changed(t);
  if (/^p-/.test(t.id) || t.name === 'p-fmt') return CV.changed(t)?.catch(fail);
  if (t.name === 'mode') { keepEd(); J.mode = t.value; if (J.mode === 'clips' && J.kind === 'hablado') J.kind = 'gaming'; const y = scrollY; editor(); scrollTo(0, y); return $(`[name=mode][value=${J.mode}]`).focus(); }
  if (t.name === 'style' || t.id === 'e-fit') { keepEd(); camShow(); }
  if (t.id === 'to-fit') camShow();
  if (!f) return;
  if (t.id === 'e-media' || t.id === 'r-media') { for (const x of t.files) J.media.push({ id: 'm' + uid(), name: x.name.replace(/\.[^.]+$/, ''), file: x }); if (t.id === 'e-media') { keepEd(); editor(); } else { J.tool = 'planos'; result(); } return; }
  if (t.id === 'pick') start(f).catch(fail); else if (t.id === 'music') { keepEd(); J.music = f; editor(); }
  else if (t.id === 's-ex') learnExamples(t.files).catch(fail).finally(() => { if ($('#s-prog') && !busy) $('#s-prog').textContent = ''; });
  else if (t.dataset.f) { keepForm(); editing[t.dataset.f] = f; styleEdit(); }
});
document.addEventListener('submit', e => { if (e.target.matches('.meetf')) e.preventDefault(); });
addEventListener('hashchange', route);
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });
window.claude?.hot?.snapshot(() => ({ instr: J?.instr || '' }));
const boot = async d => { ia = !!await AI.sampler(); document.documentElement.classList.toggle('sin-ia', !ia); if (d?.instr) J = { pendingInstr: d.instr, hi: -1 }; await Promise.all([loadStyles(), G.load()]); await route(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
