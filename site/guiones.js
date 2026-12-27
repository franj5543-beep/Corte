// Guiones: tendencias con fuentes, escritura, edición a mano y teleprompter.
import { PLATFORMS, KINDS } from './plan.js';
export function makeScripts(x) {
  const { $, main, S, AI, esc, toast, ask, ico, I, uid } = x;
  const F = { mode: 'trends', plat: 'tiktok', kind: 'hablado', secs: 45, tone: '', goal: 'que lo vean entero', idea: '', focus: '', search: true };
  let ch = { id: 'canal', niche: '', audience: '', tone: '', country: 'España', followers: '', stats: '', auto: true }, tr = null, list = [], cur = null, past = [], ctl = null, ready = null, tried = false;
  const load = () => ready ||= (async () => { ch = { ...ch, ...(await S.get('kv', 'canal').catch(() => null)) }; tr = await S.get('kv', 'trends').catch(() => null); Object.assign(F, (await S.get('kv', 'form').catch(() => null))?.f); list = await S.all('scripts').catch(() => []); })();
  const plat = () => PLATFORMS.find(p => p.id === F.plat) || PLATFORMS[0];
  const words = s => s.blocks.reduce((n, b) => n + AI.secsOf(b.say || ''), 0), mmss = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
  const opt = (o, v) => o.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const text = s => s.blocks.map(b => b.say).filter(Boolean).join('\n\n');
  const LEN = [[15, '15 segundos'], [30, '30 segundos'], [45, '45 segundos'], [60, '1 minuto'], [90, '1 minuto y medio'], [180, '3 minutos'], [300, '5 minutos'], [480, '8 minutos'], [720, '12 minutos']];
  const GOALS = ['que lo vean entero', 'que lo compartan', 'que comenten', 'que me sigan', 'vender un producto o servicio', 'enseñar algo'];
  const srcHTML = a => a?.length ? `<span class="src">Fuentes: ${a.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join(', ')}</span>` : '';

  async function view() {
    await load(); list.sort((a, b) => b.at - a.at);
    const seg = (m, t) => `<label><input type="radio" name="g-mode" value="${m}"${F.mode === m ? ' checked' : ''}><span>${t}</span></label>`;
    main.innerHTML = `<section><h1>Guiones</h1><p class="dim">Corte busca qué está funcionando en tu nicho o escribe la idea que ya tienes.</p></section>
    ${ch.niche ? `<p class="knows"><span>${ch.said?.length ? 'Escribo como tú hablas' : 'Escribo para tu canal'}: ${esc(ch.niche)}</span><a href="#canal">Ver mi canal</a></p>` : `<div class="meet"><div><h2>Que suene a ti</h2><p>Enséñame unos vídeos tuyos o tu canal y copiaré cómo hablas y cómo montas tus guiones.</p></div><a class="btn hot" href="#canal">Enseñar mi canal</a></div>`}
    <section><div class="seg" role="radiogroup" aria-label="Cómo empezar">${seg('trends', 'Busca qué funciona')}${seg('idea', 'Tengo una idea')}</div>
      ${F.mode === 'idea' ? `<label class="field"><span>Sobre qué va y cómo lo quieres</span><textarea id="g-idea" data-f="idea" maxlength="6000" placeholder="Tres errores al hacer arroz. Que empiece fuerte, con un ejemplo mío y sin pedir que se suscriban.">${esc(F.idea)}</textarea></label><label class="check"><input type="checkbox" id="g-search" data-f="search"${F.search ? ' checked' : ''}>Buscar datos actuales en internet</label><div class="row"><button class="hot big grow" data-a="gwrite">Escribir guion</button><button data-a="gblank">Escribirlo yo</button></div>`
      : `<label class="field"><span>Algo concreto, si quieres</span><input id="g-focus" data-f="focus" maxlength="300" value="${esc(F.focus)}" placeholder="Navidad, recetas sin horno…"></label><button class="hot big" data-a="gfind">Buscar tendencias</button><label class="check"><input type="checkbox" id="g-auto"${ch.auto ? ' checked' : ''}>Actualizar solo al entrar si han pasado más de 24 horas</label>`}
      <details class="panel" id="g-more"><summary>${esc([plat().name, LEN.find(l => l[0] === +F.secs)?.[1], KINDS.find(k => k.id === F.kind)?.name].filter(Boolean).join(', '))}</summary><section><div class="fields"><label class="field"><span>Para</span><select id="g-plat" data-f="plat">${opt(PLATFORMS.map(p => [p.id, p.name]), F.plat)}</select></label><label class="field"><span>Tipo de vídeo</span><select id="g-kind" data-f="kind">${opt(KINDS.filter(k => !k.novoice).map(k => [k.id, k.name]), F.kind)}</select></label><label class="field"><span>Duración</span><select id="g-secs" data-f="secs">${opt(LEN, F.secs)}</select></label><label class="field"><span>Qué quieres conseguir</span><select id="g-goal" data-f="goal">${opt(GOALS.map(g => [g, g[0].toUpperCase() + g.slice(1)]), F.goal)}</select></label></div></section></details>
      <div id="g-busy"></div></section>
    ${F.mode === 'trends' && tr ? `<section><div><h2>Lo que está funcionando</h2><p class="dim">Actualizado el ${new Date(tr.at).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} para ${esc(PLATFORMS.find(p => p.id === tr.plat)?.name)}. Sale de páginas públicas, no de los datos internos de las plataformas.</p></div>
      ${tr.searches.length ? `<div class="tagsrow">${tr.searches.map((s, i) => `<button data-a="guse" data-i="${i}">${esc(s)}</button>`).join('')}</div>` : ''}
      <div class="trends">${tr.list.map((t, i) => `<article class="s-${t.strength}"><span class="lvl">${{ alta: 'Varias fuentes recientes', media: 'Una fuente', baja: 'Deducción de Claude' }[t.strength]}</span><h3>${esc(t.title)}</h3><p>${esc(t.angle)}</p><p class="dim">${esc(t.why)}</p>${t.hook ? `<blockquote>${esc(t.hook)}</blockquote>` : ''}${t.evidence ? `<p class="dim">${esc(t.evidence)}${t.date ? ' (' + esc(t.date) + ')' : ''}</p>` : ''}${srcHTML(t.sources)}<button class="hot" data-a="gtrend" data-i="${i}">Escribir este guion</button></article>`).join('')}</div></section>` : ''}
    <section><h2>Mis guiones</h2>${list.length ? `<div class="list">${list.map(s => `<div class="row"><span class="grow"><b>${esc(s.title)}</b><br><span class="dim">${mmss(words(s))} · ${esc(PLATFORMS.find(p => p.id === s.plat)?.name || '')} · ${new Date(s.at).toLocaleDateString('es')}</span></span><button data-a="gopen" data-id="${s.id}">Abrir</button><button data-a="gdup" data-id="${s.id}">Duplicar</button><button data-a="gdel" data-id="${s.id}">Borrar</button></div>`).join('')}</div>` : '<p class="dim">Los guiones que escribas se guardan aquí solos.</p>'}</section>`;
    // Se renueva sola una vez por visita, y solo si ya había una búsqueda antigua.
    if (!tried && F.mode === 'trends' && ch.auto && ch.niche && tr && Date.now() - tr.at > 864e5) { tried = true; if (await AI.canSearch() && location.hash === '#guiones') find(); }
  }
  async function work(msg, f) {
    if (ctl) return; ctl = new AbortController(); const b = $('#g-busy'); document.querySelectorAll('main button').forEach(b => b.disabled = true);
    if (b) { b.innerHTML = `<div class="note row"><span class="spin"></span><span class="grow">${msg}</span><button data-a="gstop">Parar</button></div>`; b.scrollIntoView({ block: 'nearest' }); }
    try { if (!await AI.sampler()) { toast('Los guiones necesitan Claude y aquí no está disponible.'); return false; } await f(ctl.signal); return true; }
    catch (e) { console.warn('guion', e); if (e?.code !== 'cancelled' && e?.name !== 'AbortError') toast(AI.why(e)); return false; }
    finally { ctl = null; if ($('#g-busy')) $('#g-busy').textContent = ''; document.querySelectorAll('main button').forEach(b => b.disabled = false); }
  }
  async function find() {
    if (!ch.niche) { toast('Primero enséñame tu canal: basta con el enlace o unos vídeos.'); return location.hash = 'canal'; }
    if (await AI.sampler() && !await AI.canSearch()) return toast('La búsqueda en internet no está disponible aquí. Usa «Tengo una idea».');
    if (await work('Buscando qué funciona en tu nicho. Suele tardar uno o dos minutos.', async signal => { tr = { id: 'trends', ...await AI.findTrends({ ch, plat: plat(), focus: F.focus, signal }) }; await S.put('kv', tr); }) && location.hash === '#guiones') view();
  }
  async function write(trend) {
    if (!trend && !F.idea.trim()) { toast('Cuéntame de qué va el vídeo.'); return $('#g-idea').focus(); }
    let made; const search = !trend && F.search && await AI.canSearch();
    if (await work('Escribiendo tu guion', async signal => { made = await AI.writeScript({ ch, plat: plat(), kind: KINDS.find(k => k.id === F.kind), secs: +F.secs, idea: F.idea, trend, tone: '', goal: F.goal, search, signal }); })) { await add(made); location.hash = 'guion'; }
  }
  async function add(s) { cur = { ...s, id: uid(), at: Date.now(), plat: F.plat, kind: F.kind, secs: +F.secs }; past = []; list.push(cur); await S.put('scripts', cur); }
  const save = () => { cur.at = Date.now(); list = list.map(s => s.id === cur.id ? cur : s); return S.put('scripts', cur); };
  const step = () => { past.push(structuredClone(cur)); if (past.length > 30) past.shift(); };

  function edit() {
    if (!cur) return location.hash = 'guiones';
    const s = cur, t = words(s), hk = s.hooks?.filter(h => !(s.blocks[0]?.say || "").startsWith(h)) || [];
    main.innerHTML = `<section><a class="back" href="#guiones">Todos los guiones</a><input id="k-title" class="ttl" aria-label="Título" maxlength="160" value="${esc(s.title)}"><p class="dim"><b id="k-time">${mmss(t)}</b> leyendo en voz alta, de ${mmss(s.secs)} previstos · ${esc(PLATFORMS.find(p => p.id === s.plat)?.name || '')}</p>
      <div class="row"><button class="hot" data-a="ktele">Leer en teleprompter</button><label class="btn">${ico(I.up)}Editar un vídeo con este guion<input type="file" id="k-pick" accept="video/*,.mov,.mp4,.webm,.mkv"></label><button data-a="kcal">Programar</button><button data-a="kcopy">Copiar</button><button data-a="kundo" aria-label="Deshacer" title="Deshacer"${past.length ? '' : ' disabled'}>${ico(I.undo)}</button></div></section>
    ${s.checks?.length ? `<div class="note"><b>Compruébalo antes de grabar</b><ul class="sum">${s.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
    <div class="two"><section>${hk.length ? `<div><h2>Otra forma de empezar</h2></div><div class="hooks">${hk.map(h => `<button data-a="khook" data-i="${s.hooks.indexOf(h)}">${esc(h)}</button>`).join('')}</div>` : ''}
      <div class="blocks">${s.blocks.map((b, i) => `<article><div class="row"><input class="lab" id="k-l${i}" data-b="${i}" data-k="label" aria-label="Nombre del bloque ${i + 1}" maxlength="60" value="${esc(b.label)}"><span class="dim" id="k-s${i}">${AI.secsOf(b.say || '')} s</span></div><textarea id="k-y${i}" data-b="${i}" data-k="say" aria-label="Lo que dices" placeholder="Lo que dices">${esc(b.say)}</textarea><input id="k-w${i}" data-b="${i}" data-k="show" aria-label="Lo que se ve" placeholder="Lo que se ve" maxlength="600" value="${esc(b.show)}"><div class="row"><button data-a="kre" data-i="${i}">Reescribir</button><button data-a="kup" data-i="${i}"${i ? '' : ' disabled'} aria-label="Subir bloque">Subir</button><button data-a="kdown" data-i="${i}"${i < s.blocks.length - 1 ? '' : ' disabled'} aria-label="Bajar bloque">Bajar</button><button data-a="kdel" data-i="${i}"${s.blocks.length > 1 ? '' : ' disabled'}>Quitar</button></div></article>`).join('')}<button data-a="kadd">Añadir bloque</button></div></section>
    <section class="stick"><h2>Pide un cambio</h2><textarea id="k-ask" aria-label="Cambio en el guion" placeholder="Más corto, con más humor y sin saludar al principio"></textarea><button class="hot" data-a="kask">Cambiar guion</button><div id="g-busy"></div>
      <h2>Para publicar</h2>${s.titles?.length ? `<ul class="sum">${s.titles.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<label class="field"><span>Descripción</span><textarea id="k-cap" maxlength="3000">${esc(s.caption || '')}</textarea></label><label class="field"><span>Hashtags</span><input id="k-tags" value="${esc((s.tags || []).join(' '))}"></label><button data-a="kcap">Copiar descripción y hashtags</button>${srcHTML(s.sources)}</section></div>`;
    fit();
  }
  const fit = () => document.querySelectorAll('.blocks textarea').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; });
  const change = f => { step(); f(); save(); const y = scrollY; edit(); scrollTo(0, y); };

  function tele() {
    const t = document.createElement('div'); t.className = 'tele'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Teleprompter');
    let on = false, sp = 45, fs = Math.min(64, Math.max(34, innerWidth / 11)), y = 0, last = 0, lock, flip = false;
    t.innerHTML = `<div class="tx"><div>${cur.blocks.map(b => `<p>${esc(b.say).replace(/\n/g, '<br>')}</p>`).join('')}</div></div><div class="row tc"><button class="hot" id="t-go">Empezar</button><label>Velocidad<input type="range" id="t-sp" min="10" max="160" value="${sp}"></label><label>Letra<input type="range" id="t-fs" min="24" max="110" value="${fs}"></label><button id="t-fl">Espejo</button><button id="t-0">Al principio</button><button id="t-x">Cerrar</button></div>`;
    document.body.append(t); const tx = t.querySelector('.tx'), q = i => t.querySelector('#t-' + i), size = () => tx.style.fontSize = fs + 'px'; size();
    const play = v => { on = v; last = 0; y = tx.scrollTop; q('go').textContent = on ? 'Pausa' : 'Seguir'; if (on) requestAnimationFrame(tick); };
    const tick = n => { if (!on || !t.isConnected) return; if (last) { if (Math.abs(tx.scrollTop - y) > 3) y = tx.scrollTop; y += (n - last) / 1000 * sp * fs / 48; tx.scrollTop = y; if (y > tx.scrollHeight - tx.clientHeight + 2) return play(false); } last = n; requestAnimationFrame(tick); };
    const close = () => { on = false; lock?.release().catch(() => { }); removeEventListener('keydown', key); t.remove(); };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(!on); } };
    q('go').onclick = tx.onclick = () => play(!on); q('sp').oninput = e => sp = +e.target.value; q('fs').oninput = e => { fs = +e.target.value; size(); }; q('fl').onclick = () => { flip = !flip; tx.style.transform = flip ? 'scaleX(-1)' : ''; }; q('0').onclick = () => { tx.scrollTop = y = 0; }; q('x').onclick = close; addEventListener('keydown', key); addEventListener('hashchange', close, { once: true });
    navigator.wakeLock?.request('screen').then(l => t.isConnected ? lock = l : l.release()).catch(() => { }); q('go').focus();
  }
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { toast('No se ha podido copiar aquí.'); } };
  const A = {
    gfind: find, gwrite: () => write(), gtrend: b => write(tr.list[+b.dataset.i]), gstop: () => ctl?.abort(),
    guse: b => { F.idea = tr.searches[+b.dataset.i]; F.mode = 'idea'; form(); return view(); },
    gblank: async () => { await add({ title: F.idea.trim().slice(0, 80) || 'Guion nuevo', hooks: [], titles: [], tags: [], checks: [], sources: [], caption: '', blocks: [{ label: 'Gancho', say: '', show: '' }, { label: 'Desarrollo', say: '', show: '' }, { label: 'Cierre', say: '', show: '' }] }); location.hash = 'guion'; },
    gopen: b => { cur = list.find(s => s.id === b.dataset.id); past = []; location.hash = 'guion'; },
    gdup: async b => { const s = { ...structuredClone(list.find(s => s.id === b.dataset.id)), id: uid(), at: Date.now() }; s.title += ' (copia)'; list.push(s); await S.put('scripts', s); return view(); },
    gdel: async b => { if (!await ask('¿Borrar este guion?', 'No se puede recuperar.', 'Borrar')) return; await S.del('scripts', b.dataset.id); list = list.filter(s => s.id !== b.dataset.id); return view(); },
    ktele: () => text(cur).trim() ? tele() : toast('El guion está vacío.'), kcopy: () => copy(cur.title + '\n\n' + text(cur)), kcap: () => copy([cur.caption, (cur.tags || []).join(' ')].filter(Boolean).join('\n\n')),
    kcal: () => x.plan({ title: cur.title, plat: cur.plat, script: cur.id, state: 'guion' }),
    kundo: () => { cur = past.pop(); save(); edit(); },
    khook: b => change(() => { const h = cur.hooks[+b.dataset.i], f = cur.blocks[0]; const m = f.say.match(/^[^.!?…]+[.!?…]*\s*/)?.[0] || ''; if (m.trim() && !cur.hooks.includes(m.trim())) cur.hooks.push(m.trim()); f.say = h + ' ' + f.say.slice(m.length); }),
    kup: b => change(() => { const i = +b.dataset.i; cur.blocks.splice(i - 1, 0, cur.blocks.splice(i, 1)[0]); }), kdown: b => change(() => { const i = +b.dataset.i; cur.blocks.splice(i + 1, 0, cur.blocks.splice(i, 1)[0]); }),
    kdel: b => change(() => cur.blocks.splice(+b.dataset.i, 1)), kadd: () => change(() => cur.blocks.push({ label: 'Bloque nuevo', say: '', show: '' })),
    kre: async b => { const i = +b.dataset.i, q = await ask('Reescribir este bloque', 'Di cómo lo quieres.', 'Reescribir', 'Más directo y natural'); if (q) return redo(q, i); },
    kask: () => { const q = $('#k-ask').value.trim(); return q ? redo(q) : $('#k-ask').focus(); },
  };
  async function redo(q, block) { let r; if (await work('Reescribiendo', async signal => { r = await AI.changeScript({ script: cur, ask: q, block, ch, signal }); })) { step(); cur = r; await save(); edit(); toast('Guion cambiado'); } }
  const form = () => S.put('kv', { id: 'form', f: { ...F } }).catch(() => { });
  function input(t) {
    if (t.dataset.ch) { ch[t.dataset.ch] = t.value; ch.mine = { ...ch.mine, [t.dataset.ch]: !!t.value }; S.put('kv', ch).catch(() => { }); }
    else if (t.dataset.f && t.id.startsWith('g-')) { F[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; F.touched = F.touched || /plat|kind|secs/.test(t.dataset.f); form(); }
    else if (t.dataset.b) { const b = cur.blocks[+t.dataset.b]; b[t.dataset.k] = t.value; if (t.dataset.k === 'say') { $('#k-s' + t.dataset.b).textContent = AI.secsOf(t.value) + ' s'; $('#k-time').textContent = mmss(words(cur)); t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; } save(); }
    else if (t.id === 'k-title') { cur.title = t.value; save(); } else if (t.id === 'k-cap') { cur.caption = t.value; save(); } else if (t.id === 'k-tags') { cur.tags = t.value.split(/\s+/).filter(Boolean); save(); }
  }
  async function changed(t) {
    if (t.name === 'g-mode') { F.mode = t.value; form(); await view(); document.querySelector(`[name=g-mode][value=${F.mode}]`).focus(); }
    else if (t.id === 'g-auto') { ch.auto = t.checked; await S.put('kv', ch); }
    else if (t.id === 'g-csv' && t.files[0]) { const s = (await t.files[0].text()).slice(0, 20000); ch.stats = [ch.stats, s].filter(Boolean).join('\n').slice(0, 20000); $('#g-stats').value = ch.stats; await S.put('kv', ch); toast('Estadísticas añadidas'); t.value = ''; }
    else if (t.id === 'k-pick' && t.files[0]) return x.start(t.files[0], cur.id);
  }
  return { mode: m => { F.mode = m; }, data: () => ch, set: async o => { ch = { ...ch, ...o, mine: ch.mine }; await S.put('kv', ch); }, idea: t => { F.idea = t; F.mode = 'idea'; form(); return write(); },
    // Lo habitual del canal queda elegido, salvo que ya lo haya cambiado la persona.
    prefs: r => { if (F.touched) return; if (r.platform) F.plat = r.platform; if (r.kind) F.kind = r.kind; if (r.secs) F.secs = LEN.reduce((a, l) => Math.abs(l[0] - r.secs) < Math.abs(a - r.secs) ? l[0] : a, 45); form(); },
    channel: () => ch.niche ? ch : null, trends: () => tr?.list.map(t => t.title + ': ' + t.angle), open: id => { cur = list.find(s => s.id === id); past = []; location.hash = cur ? 'guion' : 'guiones'; }, prefill: (t, p) => { F.idea = t; F.plat = p; F.mode = 'idea'; form(); location.hash = 'guiones'; },
    view, edit, actions: A, input, changed, load, reset: () => { ready = null; tr = cur = null; ch = { id: 'canal', niche: '', audience: '', tone: '', country: 'España', followers: '', stats: '', auto: true }; }, all: () => list, textOf: id => { const s = list.find(s => s.id === id); return s ? text(s) : ''; } };
}
