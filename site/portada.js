// Portadas y miniaturas: se dibujan aquí a partir de un fotograma o de una foto.
export function makeCover(x) {
  const { $, main, AI, esc, toast, url, ico, I, download, engine, wait } = x;
  const SIZE = { '16:9': [1280, 720, 'YouTube y Twitch'], '9:16': [1080, 1920, 'TikTok, Reels y Shorts'], '4:5': [1080, 1350, 'Instagram publicación'], '1:1': [1080, 1080, 'Cuadrada'] };
  const base = { text: '', upper: true, font: 'ancha', color: '#ffffff', hi: '#ffe14d', stroke: '#000000', look: 'borde', side: 'izq', size: 1, tilt: 0, dark: .45, zoom: 1, fx: .5, fy: .5 };
  const TPL = [['Directa', { font: 'ancha', look: 'borde', color: '#ffffff', hi: '#ffe14d', stroke: '#000000', dark: .35, tilt: 0, upper: true }], ['Impacto', { font: 'estrecha', look: 'borde', color: '#ffe14d', hi: '#ffffff', stroke: '#000000', dark: .5, tilt: 4, upper: true, size: 1.25 }], ['Etiqueta', { font: 'ancha', look: 'caja', color: '#ffffff', hi: '#ffe14d', stroke: '#f5294f', dark: 0, tilt: 2, upper: false, size: .8 }], ['Revista', { font: 'elegante', look: 'sombra', color: '#ffffff', hi: '#ffd9a0', stroke: '#000000', dark: .6, tilt: 0, upper: false }], ['Cómic', { font: 'comic', look: 'borde', color: '#ffffff', hi: '#5fe3ff', stroke: '#1b1464', dark: .15, tilt: 5, upper: true, size: 1.2 }], ['Suave', { font: 'redonda', look: 'caja', color: '#23101a', hi: '#d81b4a', stroke: '#fff6ea', dark: 0, tilt: 0, upper: false, size: .75 }]];
  let C = null, raf = 0, ideas = [];
  const fit = f => f === '9:16' || f === '4:5' || f === '1:1' ? 'abajo' : 'izq';
  async function open(J) {
    const E = await engine(), D = J.src.duration, r = J.hist[J.hi]?.plan.range || [0, D], shots = await E.grab(J.src, Array.from({ length: 8 }, (_, i) => r[0] + (r[1] - r[0]) * (.05 + i * .128)), 1280);
    const f = J.hist[J.hi]?.plan.format, fmt = SIZE[f] ? f : f === '2:3' || f === '3:4' ? '4:5' : '16:9';
    C = { shots, J, name: J.name, about: J.name + '. ' + J.words.filter(w => w.s >= r[0] && w.s < r[1]).map(w => w.t).join(' ').slice(0, 5000), fmt, o: { ...base, side: fit(fmt), text: J.name.slice(0, 40) }, img: await createImageBitmap(shots[0]), r }; ideas = [];
    location.hash = 'portada';
  }
  async function fromFile(f) { let img; try { img = await createImageBitmap(f); } catch { return toast('No se puede leer esa imagen. Prueba con un JPG o un PNG.'); } C = { shots: [], J: null, name: f.name.replace(/\.[^.]+$/, ''), about: '', fmt: C?.fmt || '16:9', o: { ...base, ...(C?.o || {}), zoom: 1, fx: .5, fy: .5 }, img }; await engine(); view(); }
  const R = (k, l, a, b, s) => `<label class="field"><span>${l}</span><input type="range" id="p-${k}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${C.o[k]}"></label>`;
  const opts = o => Object.entries(o).map(([k, t]) => [k, t]);
  const S = (k, l, o) => `<label class="field"><span>${l}</span><select id="p-${k}" data-p="${k}">${opts(o).map(([v, t]) => `<option value="${v}"${C.o[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  function view() {
    if (!C) return main.innerHTML = `<section class="empty"><h1>Portadas y miniaturas</h1><p class="dim">Elige una foto, o abre un vídeo y pulsa «Portada» para sacarla de un fotograma.</p><label class="btn hot big">${ico(I.up)}Elegir una foto<input type="file" id="p-file" accept="image/*"></label></section>`;
    main.innerHTML = `<div class="two"><section class="stick"><canvas id="p-cv" class="cv" aria-label="Portada. Arrastra para mover la imagen"></canvas><p class="dim">Arrastra la imagen para moverla.</p><div class="row"><button class="hot big grow" data-a="psave">${ico(I.down)}Descargar portada</button></div></section>
    <section><div><h1>Portada</h1></div><div class="seg s4" role="radiogroup" aria-label="Tamaño">${Object.entries(SIZE).map(([k, v]) => `<label title="${v[2]}"><input type="radio" name="p-fmt" value="${k}"${C.fmt === k ? ' checked' : ''}><span>${k}</span></label>`).join('')}</div>
    <label class="field"><span>Texto. Pon entre *asteriscos* lo que quieras resaltar</span><input id="p-text" data-p="text" maxlength="90" value="${esc(C.o.text)}"></label>
    <div class="chips2" id="p-ideas">${ideas.map(t => `<button data-a="puse">${esc(t)}</button>`).join('')}<button class="ia" data-a="pidea">Dame ideas de texto</button></div>
    <h3>Diseño</h3><div class="tpls" id="p-tpl">${TPL.map(([n], i) => `<button data-a="ptpl" data-i="${i}"><canvas></canvas><b>${n}</b></button>`).join('')}</div>
    <h3>Imagen</h3>${C.shots.length ? `<div class="shots">${C.shots.map((s, i) => `<button data-a="pshot" data-i="${i}" aria-label="Fotograma ${i + 1}"><img alt="" src="${url(s)}"></button>`).join('')}</div><label class="field"><span>Buscar otro momento</span><input type="range" id="p-seek" min="${C.r[0]}" max="${C.r[1]}" step="0.1" value="${C.r[0]}"></label>` : ''}<label class="btn" style="justify-self:start">Usar otra foto<input type="file" id="p-file" accept="image/*"></label>
    <details class="panel"><summary>Ajustar a mano</summary><div class="fields">${S('font', 'Letra', { ancha: 'Ancha', estrecha: 'Estrecha', moderna: 'Moderna', redonda: 'Redonda', elegante: 'Elegante', comic: 'Cómic' })}${S('look', 'Forma', { borde: 'Con borde', caja: 'En una caja', sombra: 'Con sombra' })}${S('side', 'Posición', { izq: 'Izquierda', der: 'Derecha', arriba: 'Arriba', centro: 'Centro', abajo: 'Abajo' })}<label class="check"><input type="checkbox" id="p-upper" data-p="upper"${C.o.upper ? ' checked' : ''}>Mayúsculas</label>${R('size', 'Tamaño', .4, 1.8, .05)}${R('tilt', 'Inclinación', -10, 10, 1)}${R('dark', 'Oscurecer detrás del texto', 0, .9, .05)}${R('zoom', 'Acercar la imagen', 1, 3, .05)}${[['color', 'Color del texto'], ['hi', 'Color resaltado'], ['stroke', 'Color del borde o la caja']].map(([k, l]) => `<label class="field"><span>${l}</span><input type="color" id="p-${k}" data-p="${k}" value="${C.o[k]}"></label>`).join('')}</div></details></section></div>`;
    const cv = $('#p-cv'); let d = null;
    cv.onpointerdown = e => { d = [e.clientX, e.clientY, C.o.fx, C.o.fy]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!d) return; const b = cv.getBoundingClientRect(), k = 1.6 / C.o.zoom; C.o.fx = Math.min(1, Math.max(0, d[2] - (e.clientX - d[0]) / b.width * k)); C.o.fy = Math.min(1, Math.max(0, d[3] - (e.clientY - d[1]) / b.height * k)); draw(); };
    cv.onpointerup = cv.onpointercancel = () => { if (d) { d = null; tpls(); } };
    draw(); tpls();
  }
  const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(async () => { const E = await engine(), [w, h] = SIZE[C.fmt], c = await E.drawCover(C.img, w, h, C.o), v = $('#p-cv'); if (v) { v.width = w; v.height = h; v.getContext('2d').drawImage(c, 0, 0); } }); };
  let tm; const tpls = () => { clearTimeout(tm); tm = setTimeout(async () => { const E = await engine(), [w, h] = SIZE[C.fmt], k = 300 / Math.max(w, h); for (const [i, b] of [...document.querySelectorAll('#p-tpl canvas')].entries()) { const c = await E.drawCover(C.img, w * k | 0, h * k | 0, { ...C.o, size: 1, ...TPL[i][1] }); b.width = c.width; b.height = c.height; b.getContext('2d').drawImage(c, 0, 0); } }, 120); };
  let sk = 0;
  return {
    view, open, fromFile,
    input(t) { const k = t.dataset.p; if (k) { C.o[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value; draw(); if (k === 'text' || k === 'zoom') tpls(); } else if (t.id === 'p-seek') { const n = ++sk; clearTimeout(t._t); t._t = setTimeout(async () => { const E = await engine(), [b] = await E.grab(C.J.src, [+t.value], 1280).catch(() => []); if (b && n === sk) { C.img = await createImageBitmap(b); draw(); tpls(); } }, 90); } },
    changed(t) { if (t.name === 'p-fmt') { C.fmt = t.value; C.o.side = fit(C.fmt); view(); document.querySelector(`[name=p-fmt][value="${C.fmt}"]`).focus(); } else if (t.id === 'p-file' && t.files[0]) return fromFile(t.files[0]); },
    actions: {
      psave: async () => { const E = await engine(), [w, h] = SIZE[C.fmt], c = await E.drawCover(C.img, w, h, C.o); let b, q = .94; do { b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); q -= .08; } while (b.size > 1.95e6 && q > .5); return download(b, C.name + ' portada', 'jpg'); },
      ptpl: b => { Object.assign(C.o, { size: 1 }, TPL[+b.dataset.i][1]); const y = scrollY; view(); scrollTo(0, y); }, pshot: async b => { C.img = await createImageBitmap(C.shots[+b.dataset.i]); draw(); tpls(); },
      puse: b => { C.o.text = b.textContent; $('#p-text').value = C.o.text; draw(); tpls(); },
      pidea: b => wait(b, async signal => { const about = C.about || C.o.text; if (!about.trim()) { toast('Escribe primero de qué va el vídeo.'); return $('#p-text').focus(); } ideas = await AI.coverIdeas({ about, plat: SIZE[C.fmt][2], signal }); if ($('#p-ideas')) { const y = scrollY; view(); scrollTo(0, y); } }),
    },
  };
}
