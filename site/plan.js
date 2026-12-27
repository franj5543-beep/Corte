// Lógica pura: del análisis y los ajustes sale la línea de tiempo. Sin DOM ni vídeo, para poder probarla.
export const STEP = 0.02;
export const MSTEP = 0.5;
export const FORMATS = { original: 0, '9:16': 9 / 16, '2:3': 2 / 3, '3:4': 3 / 4, '4:5': 4 / 5, '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9, '21:9': 21 / 9 };
// max: duración a partir de la que se avisa, en segundos. re: cómo la nombra la gente al escribir.
export const PLATFORMS = [
  { id: 'tiktok', name: 'TikTok', format: '9:16', re: /tik ?tok/ },
  { id: 'reel', name: 'Instagram Reel', format: '9:16', max: 180, re: /\breels?\b/ },
  { id: 'story', name: 'Instagram Story', format: '9:16', max: 60, re: /\bstor(y|ies)\b|historias? de insta/ },
  { id: 'feed', name: 'Instagram publicación', format: '4:5', re: /instagram|\binsta\b|\bfeed\b/ },
  { id: 'shorts', name: 'YouTube Shorts', format: '9:16', max: 180, re: /\bshorts?\b/ },
  { id: 'youtube', name: 'YouTube', format: '16:9', re: /youtube/ },
  { id: 'facebook', name: 'Facebook', format: '4:5', re: /facebook/ },
  { id: 'x', name: 'X', format: '1:1', re: /twitter|\bpara x\b/ },
  { id: 'linkedin', name: 'LinkedIn', format: '4:5', re: /linkedin/ },
  { id: 'pinterest', name: 'Pinterest', format: '2:3', re: /pinterest/ },
  { id: 'twitch', name: 'Twitch', format: '16:9', re: /twitch/ },
];
// visual: el interés está en la imagen y no en lo que se dice.
// Cuenta en palabras sencillas lo que hace un plan, para cuando no hay IA que lo explique.
export const describe = p => [p.silence.on && 'silencios recortados', p.subs.on && (p.subs.key ? 'subtítulos con las palabras fuertes destacadas' : 'subtítulos puestos'), p.zoom.on && (p.zoom.times.length ? 'zoom en los momentos fuertes' : 'zooms suaves'), p.sfx.on && 'efectos de sonido', p.format !== 'original' && 'formato ' + p.format].filter(Boolean);
export const KINDS = [
  { id: 'hablado', name: 'Hablando a cámara', hint: 'Persona hablando a cámara. Lo importante es lo que dice: fuera pausas, errores y repeticiones.' },
  { id: 'tutorial', name: 'Tutorial', hint: 'Tutorial paso a paso. No quites ningún paso. Añade rótulos cortos con cada paso.', plan: { silence: { on: true, max: .6 } } },
  { id: 'vlog', name: 'Vlog', hint: 'Vlog. Mezcla de voz y momentos sin hablar: conserva los planos con acción y ambiente.', visual: true, plan: { silence: { on: false }, still: { on: true, max: 2 } } },
  { id: 'viaje', name: 'Viajes', hint: 'Vídeo de viaje. Mandan los paisajes y el movimiento.', visual: true, plan: { silence: { on: false }, still: { on: true, max: 2.5 }, color: { saturation: 1.15, contrast: 1.06 } } },
  { id: 'gaming', name: 'Gaming', hint: 'Partida o directo. Quédate con la acción y las reacciones; quita esperas y menús. No recortes los bordes si hay marcador.', visual: true, plan: { silence: { on: false }, still: { on: true, max: 1.5 }, fit: 'fondo' } },
  { id: 'receta', name: 'Cocina', hint: 'Receta. Conserva cada paso y el plato final. Rótulos con ingredientes y pasos si se mencionan.', visual: true, plan: { silence: { on: false }, still: { on: true, max: 1.2 }, color: { saturation: 1.12, brightness: 1.05 } } },
  { id: 'entrevista', name: 'Entrevista o podcast', hint: 'Conversación. Respeta las pausas naturales y no cortes respuestas a medias. Busca el fragmento con más interés si piden algo corto.', plan: { silence: { on: true, max: .9 } } },
  { id: 'resena', name: 'Reseña o unboxing', hint: 'Reseña de producto. Conserva los planos del producto y las conclusiones. No añadas afirmaciones que no se digan.', plan: { silence: { on: true, max: .6 } } },
  { id: 'fitness', name: 'Deporte', hint: 'Entrenamiento. Conserva las repeticiones completas y las indicaciones.', visual: true, plan: { silence: { on: false }, still: { on: true, max: 1.5 } } },
  { id: 'belleza', name: 'Moda y belleza', hint: 'Moda o maquillaje. Conserva los cambios y el resultado final. Color fiel.', visual: true, plan: { silence: { on: true, max: 1 } } },
  { id: 'humor', name: 'Humor', hint: 'Humor. El ritmo es la gracia: conserva la pausa justo antes y después del remate.', plan: { silence: { on: true, max: .6 } } },
  { id: 'educativo', name: 'Noticias y divulgación', hint: 'Explicación informativa. No cambies el sentido de ninguna frase al cortar. Rótulos con datos que se digan.', plan: { silence: { on: true, max: .4 } } },
  { id: 'anuncio', name: 'Anuncio o negocio', hint: 'Vídeo comercial. Directo al beneficio y con la llamada a la acción al final. No inventes ofertas.', plan: { silence: { on: true, max: .3 } } },
  { id: 'sinvoz', name: 'Sin voz, con música', hint: 'Vídeo sin voz. Guíate por el movimiento y quita lo que no aporta.', visual: true, novoice: true, plan: { silence: { on: false }, subs: { on: false }, still: { on: true, max: 1.5 } } },
];
export const DEFAULTS = {
  platform: '',
  hook: { on: false, at: null }, // abrir con la mejor frase: at = [inicio, fin] del original
  range: null,           // [inicio, fin] del original: solo se usa ese tramo
  cam: { x: 0, y: .68, w: .28, h: .32 }, // dónde está la cámara del directo, en fracciones de la imagen
  ins: [],               // planos de apoyo { id, at (segundo del original), dur, mode }
  sfx: { on: false, vol: .5 },
  fit: 'recortar',       // recortar = llena la pantalla | fondo = entero con fondo desenfocado | dividida = cámara arriba y pantalla abajo
  trans: 'ninguna',      // ninguna | flash | golpe | fundido: solo en los cortes largos
  bar: { on: false, color: '#ffe14d' },
  still: { on: false, max: 2 }, // quita tramos sin movimiento ni voz
  logo: { pos: 'der', size: 1 },
  silence: { on: true, max: 0.45 },
  remove: [],            // tramos del original que se quitan [inicio, fin]
  protect: [],           // tramos que no se cortan nunca
  maxDur: 0,             // 0 = sin límite
  format: 'original',    // original | 9:16 | 4:5 | 1:1 | 16:9
  focus: null,           // 0..1 encuadre horizontal; null = automático
  subs: { on: false, size: 1, color: '#ffffff', stroke: '#000000', hi: '#ffd400', look: 'borde', font: 'moderna', highlight: true, key: false, pos: 'abajo', upper: false, words: 4 },
  zoom: { on: false, amount: 0.12, times: [] },
  color: { brightness: 1, contrast: 1, saturation: 1, warm: 0 },
  audio: { normalize: true, music: 0.18 },
  texts: [],             // { text, start, end, pos } en segundos del vídeo final
};
const num = (v, lo, hi, d) => Number.isFinite(+v) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.min(hi, Math.max(lo, +v)) : d;
const bool = (v, d) => typeof v === 'boolean' ? v : d;
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
const pick = (v, a, d) => a.includes(v) ? v : d;
export function mergeRanges(rs) {
  const o = [];
  for (const [a, b] of [...rs].sort((x, y) => x[0] - y[0])) {
    const l = o[o.length - 1];
    if (l && a <= l[1] + 1e-6) l[1] = Math.max(l[1], b); else if (b > a) o.push([a, b]);
  }
  return o;
}
export function subtract(base, cut) {
  let o = base.map(r => [...r]);
  for (const [a, b] of cut) o = o.flatMap(([s, e]) => b <= s || a >= e ? [[s, e]] : [[s, a], [b, e]].filter(r => r[1] - r[0] > 1e-6));
  return o;
}
const ranges = (v, dur) => mergeRanges((Array.isArray(v) ? v : []).slice(0, 500)
  .filter(r => Array.isArray(r) && Number.isFinite(+r[0]) && Number.isFinite(+r[1]))
  .map(r => [Math.max(0, +r[0]), Math.min(dur, +r[1])]).filter(r => r[1] > r[0]));

// Todo lo que venga de la IA pasa por aquí: nada fuera de rango llega al motor.
export function cleanPlan(p, dur, base = DEFAULTS) {
  p = p && typeof p === 'object' ? p : {};
  const g = k => ({ ...DEFAULTS[k], ...base[k], ...(p[k] && typeof p[k] === 'object' ? p[k] : {}) });
  const D = k => ({ ...DEFAULTS[k], ...base[k] });
  const s = g('silence'), u = g('subs'), z = g('zoom'), c = g('color'), a = g('audio'), st = g('still'), ba = g('bar'), lo = g('logo'), cm = g('cam'), sx = g('sfx'), hk = g('hook'), ha = Array.isArray(hk.at) ? ranges([hk.at], dur)[0] : null, rg = 'range' in p ? p.range : base.range;
  const r0 = Array.isArray(rg) ? ranges([rg], dur)[0] : null, cw = num(cm.w, .08, 1, .28), chh = num(cm.h, .08, 1, .32);
  const f = 'focus' in p ? p.focus : base.focus;
  return {
    platform: pick(p.platform, ['', ...PLATFORMS.map(x => x.id)], base.platform ?? ''),
    fit: pick(p.fit, ['recortar', 'fondo', 'dividida'], base.fit ?? 'recortar'),
    hook: { on: bool(hk.on, false), at: ha && ha[1] - ha[0] >= .8 ? [ha[0], Math.min(ha[1], ha[0] + 8)] : null },
    range: r0 && r0[1] - r0[0] >= .5 ? r0 : null,
    cam: { w: cw, h: chh, x: num(cm.x, 0, 1 - cw, 0), y: num(cm.y, 0, 1 - chh, 1 - chh) },
    ins: (Array.isArray(p.ins) ? p.ins : base.ins || []).slice(0, 40).filter(i => i && typeof i.id === 'string' && Number.isFinite(+i.at)).map(i => ({ id: i.id.slice(0, 40), at: num(i.at, 0, dur, 0), dur: num(i.dur, .5, 60, 3), mode: pick(i.mode, ['entero', 'ventana'], 'entero') })),
    sfx: { on: bool(sx.on, false), vol: num(sx.vol, 0, 1, .5) },
    trans: pick(p.trans, ['ninguna', 'flash', 'golpe', 'fundido'], base.trans ?? 'ninguna'),
    bar: { on: bool(ba.on, false), color: hex(ba.color, D('bar').color) },
    still: { on: bool(st.on, false), max: num(st.max, 0.5, 10, 2) },
    logo: { pos: pick(lo.pos, ['izq', 'der'], 'der'), size: num(lo.size, 0.5, 2.5, 1) },
    silence: { on: bool(s.on, D('silence').on), max: num(s.max, 0.15, 3, 0.45) },
    remove: ranges(p.remove ?? base.remove, dur),
    protect: ranges(p.protect ?? base.protect, dur),
    maxDur: num(p.maxDur ?? base.maxDur, 0, 36000, 0),
    format: pick(p.format, Object.keys(FORMATS), base.format),
    focus: f == null ? null : num(f, 0, 1, null),
    subs: { on: bool(u.on, false), size: num(u.size, 0.5, 2, 1), color: hex(u.color, D('subs').color), stroke: hex(u.stroke, D('subs').stroke), hi: hex(u.hi, D('subs').hi), look: pick(u.look, ['borde', 'caja', 'sombra'], D('subs').look), font: pick(u.font, ['moderna', 'ancha', 'estrecha', 'redonda', 'elegante', 'comic'], D('subs').font), highlight: bool(u.highlight, true), key: bool(u.key, false), pos: pick(u.pos, ['arriba', 'centro', 'abajo'], D('subs').pos), upper: bool(u.upper, false), words: Math.round(num(u.words, 1, 10, 4)) },
    zoom: { on: bool(z.on, false), amount: num(z.amount, 0.03, 0.5, 0.12), times: (Array.isArray(z.times) ? z.times : []).filter(t => Number.isFinite(+t) && t >= 0 && t <= dur).map(Number).sort((x, y) => x - y).slice(0, 200) },
    color: { brightness: num(c.brightness, 0.6, 1.5, 1), contrast: num(c.contrast, 0.6, 1.5, 1), saturation: num(c.saturation, 0, 1.6, 1), warm: num(c.warm, -1, 1, 0) },
    audio: { normalize: bool(a.normalize, true), music: num(a.music, 0, 1, 0.18) },
    texts: (Array.isArray(p.texts) ? p.texts : base.texts).slice(0, 30).filter(t => t && typeof t.text === 'string' && t.text.trim())
      .map(t => { const st = num(t.start, 0, 36000, 0); return { text: t.text.trim().slice(0, 120), start: st, end: Math.max(st + 0.3, num(t.end, 0, 36000, st + 3)), pos: pick(t.pos, ['arriba', 'centro', 'abajo'], 'arriba') }; }),
  };
}

// Tramos con voz. El umbral se adapta al ruido de fondo de cada grabación.
export function speech(rms, maxGap = 0.45, pad = 0.1) {
  const db = Array.from(rms, v => 20 * Math.log10(v + 1e-6)), so = [...db].sort((a, b) => a - b);
  const q = p => so[Math.min(so.length - 1, Math.floor(p * so.length))];
  const lo = q(0.08), hi = q(0.92), dur = rms.length * STEP;
  if (!so.length || hi < -60) return { ranges: [[0, dur]], clear: false };
  if (hi - lo < 9) return { ranges: [[0, dur]], clear: false };
  const thr = Math.max(-58, lo + (hi - lo) * 0.32);
  const raw = [];
  let a = -1;
  for (let i = 0; i <= db.length; i++) {
    const on = i < db.length && db[i] > thr;
    if (on && a < 0) a = i;
    if (!on && a >= 0) { if (i - a >= 3) raw.push([a * STEP, i * STEP]); a = -1; }
  }
  if (!raw.length) return { ranges: [[0, dur]], clear: false };
  const o = [];
  for (const r of raw) { const l = o[o.length - 1]; if (l && r[0] - l[1] <= maxGap) l[1] = r[1]; else o.push([...r]); }
  return { ranges: mergeRanges(o.map(([s, e]) => [Math.max(0, s - pad), Math.min(dur, e + pad + 0.06)])), clear: true };
}

// Los tiempos de la transcripción bailan un poco: el corte se lleva al punto más silencioso cercano.
export function snap(rms, t, w = 0.16) {
  const c = Math.round(t / STEP), n = Math.round(w / STEP); let best = Infinity, at = c;
  for (let i = Math.max(1, c - n); i <= Math.min(rms.length - 2, c + n); i++) { const v = (rms[i - 1] + rms[i] + rms[i + 1]) * (1 + Math.abs(i - c) / n * 0.3); if (v < best) { best = v; at = i; } }
  return best === Infinity ? t : Math.abs(at - c) ? at * STEP : t;
}
// Muletillas sueltas y palabras repetidas seguidas, para cuando no hay IA.
export function fillers(words) {
  const n = w => w.t.toLowerCase().replace(/[^\p{L}]/gu, ''), o = [];
  words.forEach((w, i) => { if (/^(e+h*|e+m+|m{2,}|a+h+|u+m+|h+m+)$/.test(n(w))) o.push([w.s, w.e]); else if (words[i + 1] && n(w).length > 1 && n(w) === n(words[i + 1]) && words[i + 1].s - w.e < 0.6 && !/^(no|muy|si|sí|ya)$/.test(n(w))) o.push([w.s, words[i + 1].s]); });
  return mergeRanges(o);
}
// Tramos quietos y sin voz. Se deja el principio de cada uno para que el plano se entienda.
export function stillRanges(an, max) {
  const so = [...an.motion].sort((a, b) => a - b), md = so[so.length >> 1] || 0, thr = Math.max(0.003, Math.min(0.02, md * 0.3)), st = an.mstep || MSTEP, o = [];
  let a = -1;
  for (let i = 0; i <= an.motion.length; i++) { const q = i < an.motion.length && an.motion[i] < thr; if (q && a < 0) a = i; if (!q && a >= 0) { if ((i - a) * st > max + 0.3) o.push([a * st + max, i * st]); a = -1; } }
  const sp = an.rms && speech(an.rms, 0.6); return sp?.clear ? subtract(o, sp.ranges) : o;
}
export function keepRanges(plan, an) {
  let k = plan.silence.on && an.rms ? speech(an.rms, plan.silence.max).ranges.map(r => [r[0], Math.min(r[1], an.duration)]) : [[0, an.duration]];
  if (plan.still.on && an.motion) k = subtract(k, stillRanges(an, plan.still.max));
  k = subtract(k, an.rms ? plan.remove.map(([a, b]) => [snap(an.rms, a), snap(an.rms, b)]).filter(r => r[1] > r[0]) : plan.remove);
  k = mergeRanges([...k, ...plan.protect]);
  if (plan.range) k = subtract(k, [[0, plan.range[0]], [plan.range[1], an.duration + 1]]);
  k = k.filter(r => r[1] - r[0] >= 0.12);
  if (!k.length) k = [plan.range ? [...plan.range] : [0, an.duration]];
  if (plan.maxDur > 0) {
    let left = plan.maxDur - total(hookRanges(plan, an)); const o = [];
    for (const [s, e] of k) { if (left < 0.12) break; const d = Math.min(e - s, left); o.push([s, s + d]); left -= d; }
    k = o;
  }
  return k;
}
// La frase del principio, ya sin sus silencios. Si se ha cortado casi entera, no hay gancho.
export function hookRanges(plan, an) {
  if (!plan.hook?.on || !plan.hook.at) return [];
  const [a, b] = plan.hook.at, k = keepRanges({ ...plan, maxDur: 0 }, an).map(([s, e]) => [Math.max(a, s), Math.min(b, e)]).filter(r => r[1] - r[0] >= .12);
  return total(k) >= Math.max(.7, (b - a) * .5) && (!plan.maxDur || plan.maxDur >= 12) ? k : [];
}
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%€$ñ]/g, '');
const STRONG = /^(nunca|jamas|siempre|nadie|secretos?|errores|error|peor|peores|mejor|mejores|gratis|dinero|euros|importantes?|increibles?|imposibles?|trucos?|claves?|prohibid[oa]s?|cuidado|atencion|brutal(es)?|locura|fatal|facil|rapido|millon(es)?|miles|doble|triple|cero|urgente|peligros[oa]s?|verdad|mentiras?|gane|gano|perdi|arruin\w+|descubri\w*)$/;
export const isKey = t => { const x = plain(t); return STRONG.test(x) || /^[€$]?\d+([%€$k]|mil)?$/.test(x); };
// Frases completas, para no abrir el vídeo con media idea.
export function sentences(words) {
  const o = []; let l = null;
  for (const w of words) { if (!l || w.s - l.e > .55 || /[.!?…]$/.test(l.words.at(-1).t)) { l = { s: w.s, e: w.e, words: [] }; o.push(l); } l.words.push(w); l.e = w.e; }
  return o;
}
const loudness = (an, a, b) => { let s = 0, n = 0; for (let i = a / STEP | 0; i < b / STEP && i < an.rms.length; i++) { s += an.rms[i]; n++; } return n ? s / n : 0; };
// Solo propone gancho si hay una frase con fuerza de verdad: abrir con una cualquiera es peor que no abrir.
export function pickHook(words, an, plan) {
  if (!an.rms) return null; const k = keepRanges({ ...plan, maxDur: 0 }, an), T = total(k); if (T < 20) return null;
  const all = sentences(words).filter(s => (toOut(k, (s.s + s.e) / 2) ?? -1) >= 0), avg = all.reduce((n, s) => n + loudness(an, s.s, s.e), 0) / (all.length || 1) || 1;
  const c = all.filter(s => { const d = s.e - s.s, at = toOutNear(k, s.s); return d >= 1.2 && d <= 5.5 && s.words.length >= 4 && at > 6; }).map(s => {
    const strong = s.words.filter(w => w.k || isKey(w.t)).length, q = /[¿?¡!]/.test(s.words.map(w => w.t).join(' '));
    return { s, strong: strong || q, v: Math.min(3, strong) * 1.2 + (q ? 1 : 0) + Math.min(2, loudness(an, s.s, s.e) / avg) - (/^(y|o|pero|entonces|pues|porque|que|asi)$/.test(plain(s.words[0].t)) ? 1.2 : 0) };
  }).filter(x => x.strong).sort((a, b) => b.v - a.v)[0];
  return c && c.v >= 2 ? [Math.max(0, c.s.s - .06), Math.min(an.duration, c.s.e + .12)] : null;
}
// Zoom donde sube la voz o cae una palabra fuerte, en vez de a ritmo fijo.
export function accents(words, an, plan) {
  if (!an.rms || words.length < 8) return []; const k = keepRanges(plan, an), S = sentences(words), avg = S.reduce((n, s) => n + loudness(an, s.s, s.e), 0) / S.length || 1, o = [];
  const c = words.map((w, i) => ({ t: w.s, v: (w.k || isKey(w.t) ? 1.5 : 0) + loudness(an, w.s, w.e) / avg + (i && w.s - words[i - 1].e > .3 ? .25 : 0) })).filter(x => x.v > 1.5 && toOut(k, x.t) != null).sort((a, b) => b.v - a.v);
  for (const x of c) { const p = toOut(k, x.t); if (o.length < total(k) / 5 && !o.some(y => Math.abs(y.p - p) < 3.5)) o.push({ ...x, p }); }
  return o.length > 1 ? o.map(x => x.t).sort((a, b) => a - b) : [];
}
export const total = k => k.reduce((n, r) => n + r[1] - r[0], 0);
export function toOut(k, t) {
  let o = 0;
  for (const [s, e] of k) { if (t < s) return null; if (t <= e) return o + t - s; o += e - s; }
  return null;
}

// Como toOut, pero si ese punto se ha cortado devuelve el siguiente que queda.
export function toOutNear(k, t) { let o = 0; for (const [s, e] of k) { if (t < s) return o; if (t <= e) return o + t - s; o += e - s; } return o; }
export function toSrc(k, t) { let o = 0; for (const [s, e] of k) { if (t <= o + e - s) return s + Math.max(0, t - o); o += e - s; } return k.length ? k[k.length - 1][1] : 0; }

// Mejores momentos sin IA: subidas de voz, ritmo de habla, movimiento y si alguien dice «clip».
export function localClips(an, words, n, lo, hi) {
  const N = Math.ceil(an.duration), L = new Float64Array(N), W = new Float64Array(N), q = Math.round(1 / STEP);
  if (an.rms) for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let j = i * q; j < (i + 1) * q && j < an.rms.length; j++) { s += an.rms[j]; c++; } L[i] = c ? s / c : 0; }
  for (const w of words) if (w.s < N) W[w.s | 0]++;
  const M = Float64Array.from(L, (_, i) => an.motion?.[Math.floor(i / (an.mstep || MSTEP))] || 0);
  const norm = a => { const m = a.reduce((x, y) => x + y, 0) / N, d = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / N) || 1; return a.map(v => (v - m) / d); };
  const l = norm(L), w = norm(W), m = norm(M), sp = an.rms ? speech(an.rms, .7).ranges : [], ends = sp.map(r => r[1]);
  const st = sp.length > 3 ? sp.map(r => r[0]) : Array.from({ length: Math.ceil(an.duration / 5) }, (_, i) => i * 5), marks = words.filter(x => /^clip/i.test(x.t.replace(/[^\p{L}]/gu, ''))).map(x => x.s);
  const c = st.filter(s => an.duration - s >= Math.min(lo, an.duration * .9)).map(s => {
    const fit = ends.filter(e => e >= s + lo && e <= s + hi), e = Math.min(an.duration, fit.length ? fit[fit.length >> 1] : s + (lo + hi) / 2);
    let v = 0, pk = 0, k = 0; for (let i = s | 0; i < e && i < N; i++) { v += l[i] + .5 * w[i] + .4 * m[i]; pk = Math.max(pk, l[i]); k++; }
    return { start: s, end: e, score: v / (k || 1) + pk * .35 + (marks.some(t => t > s && t < e + 20) ? 2 : 0) };
  }).sort((a, b) => b.score - a.score), o = [];
  for (const x of c) { if (o.length >= n) break; if (!o.some(y => x.start < y.end && x.end > y.start)) o.push(x); }
  return o.map(x => ({ ...x, title: words.filter(w => w.s >= x.start - .1).slice(0, 6).map(w => w.t).join(' ') || 'Momento ' + (x.start / 60 | 0) + ':' + String(x.start % 60 | 0).padStart(2, '0'), why: marks.some(t => t > x.start && t < x.end + 20) ? 'Dijiste «clip» en ese momento' : 'Sube la voz o la acción' }));
}
// Subtítulos en archivo aparte, para YouTube.
export function srt(lines) { const f = t => { const m = Math.round(t * 1000), p = (n, k = 2) => String(n).padStart(k, '0'); return `${p(m / 36e5 | 0)}:${p((m / 6e4 | 0) % 60)}:${p((m / 1e3 | 0) % 60)},${p(m % 1000, 3)}`; }; return lines.map((l, i) => `${i + 1}\n${f(l.s)} --> ${f(l.e)}\n${l.words.map(w => w.t).join(' ')}\n`).join('\n'); }

// Líneas de subtítulos en tiempo del original. Editar el texto de una línea no toca las demás.
export function makeLines(words, per) {
  const o = [];
  let l = null;
  for (const w of words) {
    if (!l || l.words.length >= per || w.s - l.e > 0.6 || /[.!?…]$/.test(l.words[l.words.length - 1].t)) { l = { s: w.s, e: w.e, words: [] }; o.push(l); }
    l.words.push({ ...w }); l.e = w.e;
  }
  return o;
}
export function editLine(line, text) {
  const t = text.trim().split(/\s+/).filter(Boolean);
  const n = t.length, same = n === line.words.length, d = (line.e - line.s) / (n || 1);
  return { ...line, edited: true, words: t.map((x, i) => same ? { ...line.words[i], t: x } : { t: x, s: line.s + i * d, e: line.s + (i + 1) * d }) };
}
export function outLines(lines, k) {
  const o = [];
  for (const l of lines) {
    const ws = l.words.map(w => { let m = (w.s + w.e) / 2, a = toOut(k, m); if (a == null) a = toOut(k, m = w.s + Math.min(0.08, (w.e - w.s) / 2)); return a == null ? null : { t: w.t, ...(w.k ? { k: true } : {}), s: Math.max(0, a - (m - w.s)), e: a + (w.e - m) }; }).filter(Boolean);
    if (ws.length) o.push({ s: ws[0].s, e: Math.max(ws[0].s + 0.3, ws[ws.length - 1].e + 0.15), words: ws });
  }
  for (let i = 0; i < o.length - 1; i++) o[i].e = Math.min(o[i].e, Math.max(o[i].s + 0.05, o[i + 1].s));
  return o;
}
export function zoomTimes(plan, k) {
  if (!plan.zoom.on) return [];
  if (plan.zoom.times.length) return plan.zoom.times.map(t => toOut(k, t)).filter(t => t != null);
  const o = []; let at = 0, last = -9;            // sin indicaciones: un zoom al entrar en frases alternas
  k.forEach(([s, e], i) => { if (i % 2 && at - last > 3) { o.push(at); last = at; } at += e - s; });
  if (!o.length) for (let t = 3; t < at - 1; t += 7) o.push(t);
  return o;
}
export function outSize(w, h, format, max = 1920) {
  const r = FORMATS[format] || w / h;
  let ow, oh;
  if (format === 'original') { ow = w; oh = h; } else if (r < 1) { ow = 1080; oh = 1080 / r; } else if (r === 1) { ow = oh = 1080; } else { ow = 1920; oh = 1920 / r; if (oh > 1080) { oh = 1080; ow = 1080 * r; } }
  const src = Math.max(w, h), k = Math.min(1, max / Math.max(ow, oh), Math.max(720, src) / Math.max(ow, oh));
  const ev = v => Math.max(2, Math.round(v * k / 2) * 2);
  return [ev(ow), ev(oh)];
}

// Órdenes en español sin IA. Cubre lo básico cuando Claude no está disponible.
const COL = { amarill: '#ffd400', blanc: '#ffffff', roj: '#ff3b30', verde: '#34e36f', azul: '#3aa0ff', rosa: '#ff5fa2', naranja: '#ff8a1f', negr: '#000000', morad: '#a566ff' };
export function localRules(text, base = DEFAULTS) {
  const t = ' ' + text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ', p = structuredClone(base), did = [];
  const no = w => new RegExp(`(\\bsin|\\bno|\\bnunca|\\bquita\\w*|\\belimina\\w*|\\bborra\\w*)\\s+(\\w+\\s+){0,2}${w}`).test(t);
  if (/silenci|pausa/.test(t)) { p.silence.on = !/(deja|manten|conserva|no (quites|cortes|elimines))\s+(\w+\s+){0,2}(silenci|pausa)/.test(t); did.push(p.silence.on ? 'silencios fuera' : 'silencios conservados'); }
  if (/dinamic|rapid|ritmo|agil/.test(t)) { p.silence = { on: true, max: 0.25 }; p.zoom.on = true; did.push('ritmo más rápido con zooms'); }
  if (/subtitul/.test(t)) {
    p.subs.on = !no('subtitul'); did.push(p.subs.on ? 'subtítulos' : 'sin subtítulos');
    if (/grande/.test(t)) p.subs.size = Math.min(2, p.subs.size * 1.3);
    if (/pequen/.test(t)) p.subs.size = Math.max(0.5, p.subs.size * 0.75);
    if (/mayuscul/.test(t)) p.subs.upper = true;
    if (/caja|fondo|recuadro/.test(t)) p.subs.look = 'caja'; else if (/sombra/.test(t)) p.subs.look = 'sombra'; else if (/borde/.test(t)) p.subs.look = 'borde';
    if (/arriba/.test(t)) p.subs.pos = 'arriba'; else if (/centro|medio/.test(t)) p.subs.pos = 'centro'; else if (/abajo/.test(t)) p.subs.pos = 'abajo';
    const c = Object.keys(COL).find(k => new RegExp(`\\b${k}`).test(t)); if (c) { p.subs.color = COL[c]; if (c === 'negr') p.subs.stroke = '#ffffff'; }
  }
  if (/zoom/.test(t)) { p.zoom.on = !no('zoom'); did.push(p.zoom.on ? 'zooms' : 'sin zooms'); }
  const pl = PLATFORMS.find(x => x.re.test(t)), fx = t.match(/\b(9:16|2:3|3:4|4:5|1:1|4:4|4:3|16:9|21:9)\b/)?.[1];
  const f = fx ? (fx === '4:4' ? '1:1' : fx) : pl ? pl.format : /vertical/.test(t) ? '9:16' : /cuadrad/.test(t) ? '1:1' : /panoramic|\bcine\b/.test(t) ? '21:9' : /horizontal/.test(t) ? '16:9' : null;
  if (f) { p.format = f; p.platform = pl && !fx ? pl.id : ''; did.push('formato ' + f + (pl && !fx ? ' para ' + pl.name : '')); }
  if (/sin recortar|no (me )?recortes|difuminad|desenfocad|que se vea (todo|entero)/.test(t)) { p.fit = 'fondo'; did.push('imagen entera con fondo desenfocado'); } else if (/llena la pantalla|pantalla completa/.test(t)) { p.fit = 'recortar'; did.push('a pantalla completa'); }
  if (/sin movimiento|partes? (muerta|aburrida|quieta)|esperas/.test(t)) { p.still.on = true; did.push('partes sin movimiento fuera'); }
  if (/pantalla dividida|camara arriba/.test(t)) { p.fit = 'dividida'; if (p.format === 'original') p.format = '9:16'; did.push('cámara arriba y pantalla abajo'); }
  if (/efectos? de sonido|sonidos/.test(t)) { p.sfx.on = !no('(efecto|sonido)'); did.push(p.sfx.on ? 'efectos de sonido' : 'sin efectos de sonido'); }
  if (/gancho|mejor frase|frase del principio/.test(t)) { p.hook = { on: !no('(gancho|mejor|frase)'), at: null }; did.push(p.hook.on ? 'abre con la mejor frase' : 'sin gancho al principio'); }
  if (/palabras? (fuerte|clave|importante|destacad)/.test(t)) { p.subs.key = !no('palabra'); did.push(p.subs.key ? 'palabras fuertes destacadas' : 'sin palabras destacadas'); }
  if (/barra de progreso/.test(t)) { p.bar.on = !no('barra'); did.push(p.bar.on ? 'barra de progreso' : 'sin barra de progreso'); }
  if (/transicion|flash|fundido/.test(t)) { p.trans = no('(transicion|flash|fundido)') ? 'ninguna' : /fundido/.test(t) ? 'fundido' : /golpe/.test(t) ? 'golpe' : 'flash'; did.push(p.trans === 'ninguna' ? 'sin transiciones' : 'transiciones'); }
  if (/calid/.test(t) && !/calidad/.test(t)) { p.color.warm = .35; did.push('tono cálido'); } else if (/tono frio|colores frios/.test(t)) { p.color.warm = -.35; did.push('tono frío'); }
  const d = t.match(/(\d+)\s*(segundos|seg\b|s\b|minutos?|min\b)/); if (d) { p.maxDur = d[1] * (d[2][0] === 'm' ? 60 : 1); did.push(`máximo ${p.maxDur} s`); }
  if (/mas (brillo|luz|luminos)|brillante|aclara/.test(t)) { p.color.brightness = 1.15; did.push('más luz'); }
  if (/contraste/.test(t)) { p.color.contrast = 1.15; did.push('más contraste'); }
  if (/blanco y negro/.test(t)) { p.color.saturation = 0; did.push('blanco y negro'); } else if (/color(es)? viv|satura/.test(t)) { p.color.saturation = 1.25; did.push('colores más vivos'); }
  if (no('musica')) { p.audio.music = 0; did.push('sin música'); }
  return { plan: p, did };
}
