// Motor: lee, analiza, compone y exporta. Todo ocurre en el dispositivo.
import * as MB from 'mediabunny';
import { STEP, MSTEP, keepRanges, hookRanges, isKey, total, outLines, zoomTimes, outSize, toOutNear } from './plan.js';

export class UserError extends Error {}
const check = s => { if (s?.aborted) throw new DOMException('Cancelado', 'AbortError'); };
export const supported = () => 'VideoEncoder' in self && 'VideoDecoder' in self;

export async function open(file) {
  if (!supported()) throw new UserError('Este navegador no puede editar vídeo. Actualiza el sistema o abre la app en Safari o Chrome.');
  const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
  let v, a, duration;
  try {
    v = await input.getPrimaryVideoTrack(); a = await input.getPrimaryAudioTrack();
    if (v) duration = await v.computeDuration();
  } catch { throw new UserError('No se puede leer este vídeo. Puede estar dañado o en un formato no compatible.'); }
  if (!v) throw new UserError('El archivo no contiene vídeo.');
  if (!await v.canDecode()) throw new UserError('Este dispositivo no puede abrir este tipo de vídeo. En el iPhone, prueba Ajustes > Cámara > Formatos > Más compatible.');
  let audioNote = '';
  if (a && !await a.canDecode()) { a = null; audioNote = 'Este navegador no puede leer el audio de este vídeo; el resultado saldría sin sonido. Actualiza el sistema o usa Chrome.'; }
  const st = await v.computePacketStats(100).catch(() => null);
  return { input, v, a, duration, w: await v.getDisplayWidth(), h: await v.getDisplayHeight(), fps: st?.averagePacketRate || 30, audioNote, dispose() { input.dispose(); } };
}

// Volumen por tramos de 20 ms y, si hace falta transcribir, el audio a 16 kHz.
export async function readAudio(src, { pcm = false, from = 0, limit = Infinity, onProgress, signal } = {}) {
  if (!src.a) return { rms: null, pcm: null, loud: 0 };
  const dur = Math.min(src.duration, limit), n = Math.ceil(dur / STEP), sum = new Float64Array(n), cnt = new Uint32Array(n);
  const out = pcm ? new Float32Array(Math.ceil((dur - from) * 16000)) : null, oc = pcm ? new Uint8Array(out.length) : null;
  for await (const { buffer: b, timestamp: t } of new MB.AudioBufferSink(src.a).buffers(from, dur)) {
    check(signal);
    const ch = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i));
    for (let i = 0; i < b.length; i++) {
      const at = t + i / b.sampleRate; if (at < 0) continue;
      const x = ch.length > 1 ? (ch[0][i] + ch[1][i]) / 2 : ch[0][i], k = at / STEP | 0;
      if (k < n) { sum[k] += x * x; cnt[k]++; }
      if (out) { const j = Math.floor((at - from) * 16000); if (j >= 0 && j < out.length && oc[j] < 255) { out[j] += x; oc[j]++; } }
    }
    onProgress?.((t - from) / (dur - from));
  }
  if (out) for (let i = 0; i < out.length; i++) if (oc[i]) out[i] /= oc[i]; else if (i) out[i] = out[i - 1];
  const rms = Float32Array.from(sum, (s, i) => cnt[i] ? Math.sqrt(s / cnt[i]) : 0);
  const so = [...rms].sort((x, y) => x - y);
  return { rms, pcm: out, loud: so[Math.floor(so.length * 0.85)] || 0 };
}

// Dónde está la persona: el centro del movimiento entre fotogramas repartidos por el vídeo.
export async function findFocus(src, signal) {
  const W = 48, H = Math.max(8, Math.round(W * src.h / src.w)), acc = new Float64Array(W);
  const ts = Array.from({ length: 9 }, (_, i) => src.duration * (0.06 + i * 0.1)).flatMap(t => [t, Math.min(src.duration, t + 0.3)]);
  let prev = null, i = 0;
  for await (const c of new MB.CanvasSink(src.v, { width: W, height: H, fit: 'fill' }).canvasesAtTimestamps(ts)) {
    check(signal);
    const d = c && c.canvas.getContext('2d').getImageData(0, 0, W, H).data;
    if (i++ % 2 && d && prev) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, z = Math.abs(d[o] - prev[o]) + Math.abs(d[o + 1] - prev[o + 1]) + Math.abs(d[o + 2] - prev[o + 2]); if (z > 26) acc[x] += z; }
    prev = d;
  }
  const s = acc.reduce((a, b) => a + b, 0);
  return s < 1500 ? 0.5 : Math.min(0.9, Math.max(0.1, acc.reduce((a, b, x) => a + b * (x + 0.5) / W, 0) / s));
}

// Cuánto cambia la imagen cada medio segundo. Sirve para vídeos en los que no se habla.
export async function activity(src, { onProgress, signal } = {}) {
  const st = Math.max(MSTEP, src.duration / 1500), W = 32, H = 32, ts = Array.from({ length: Math.max(1, Math.floor(src.duration / st)) }, (_, i) => i * st), o = [];
  let prev = null;
  for await (const c of new MB.CanvasSink(src.v, { width: W, height: H, fit: 'fill' }).canvasesAtTimestamps(ts)) {
    check(signal); let s = 0;
    if (c) { const d = c.canvas.getContext('2d').getImageData(0, 0, W, H).data; if (prev) for (let i = 0; i < d.length; i += 4) s += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]); prev = d; }
    o.push(s / (W * H * 765)); onProgress?.(o.length / ts.length);
  }
  if (o.length > 1) o[0] = o[1];
  return { motion: o, mstep: st };
}

export async function grab(src, times, width = 512) {
  const o = [];
  for await (const c of new MB.CanvasSink(src.v, { width }).canvasesAtTimestamps(times)) {
    if (!c) continue;
    const k = c.canvas; o.push(k.convertToBlob ? await k.convertToBlob({ type: 'image/jpeg', quality: 0.8 }) : await new Promise(r => k.toBlob(r, 'image/jpeg', 0.8)));
  }
  return o;
}

// Mide un vídeo ya editado para aprender su estilo.
export async function measure(src, onProgress, signal) {
  const W = 48, H = 48, lim = Math.min(src.duration, 180), dt = 0.2, ts = Array.from({ length: Math.floor(lim / dt) }, (_, i) => i * dt);
  let prev = null, cuts = [], i = 0, L = 0, L2 = 0, S = 0, n = 0;
  for await (const c of new MB.CanvasSink(src.v, { width: W, height: H, fit: 'fill' }).canvasesAtTimestamps(ts)) {
    check(signal); onProgress?.(i / ts.length);
    if (c) {
      const d = c.canvas.getContext('2d').getImageData(0, 0, W, H).data; let df = 0;
      for (let o = 0; o < d.length; o += 4) {
        const y = (d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) / 255, mx = Math.max(d[o], d[o + 1], d[o + 2]), mn = Math.min(d[o], d[o + 1], d[o + 2]);
        L += y; L2 += y * y; S += mx ? (mx - mn) / mx : 0; n++;
        if (prev) df += Math.abs(d[o] - prev[o]) + Math.abs(d[o + 1] - prev[o + 1]) + Math.abs(d[o + 2] - prev[o + 2]);
      }
      if (prev && df / (W * H * 765) > 0.09 && (!cuts.length || ts[i] - cuts[cuts.length - 1] > 0.35)) cuts.push(ts[i]);
      prev = d;
    }
    i++;
  }
  const { rms } = await readAudio(src, { limit: lim, signal });
  let pause = null;
  if (rms) {
    const so = [...rms].sort((a, b) => a - b), thr = Math.max(0.0015, so[Math.floor(so.length * .92)] * 0.08), g = []; let run = 0;
    for (const v of rms) if (v < thr) run++; else { if (run * STEP > 0.12) g.push(run * STEP); run = 0; }
    g.sort((a, b) => a - b); pause = g.length > 2 ? g[Math.floor(g.length * .9)] : null;
  }
  const m = L / n;
  return { duration: src.duration, w: src.w, h: src.h, cutsPerMin: cuts.length / lim * 60, pause, bright: m, contrast: Math.sqrt(Math.max(0, L2 / n - m * m)), sat: S / n };
}

// Una captura del móvil pesa mucho: se reduce antes de enviarla.
export async function shrink(file, max = 1400) {
  const b = await createImageBitmap(file), k = Math.min(1, max / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.round(b.width * k), Math.round(b.height * k));
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c.convertToBlob({ type: 'image/jpeg', quality: .88 });
}

export async function decodeMusic(blob) {
  try { return await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await blob.arrayBuffer()); }
  catch { throw new UserError('No se puede leer el archivo de música. Prueba con un MP3 o un M4A.'); }
}

const SYS = '-apple-system, "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONTS = { moderna: '800 {}px ' + SYS, ancha: '900 expanded {}px Archivo, ' + SYS, estrecha: '400 {}px Anton, Impact, ' + SYS, redonda: '900 {}px Nunito, ui-rounded, ' + SYS, elegante: '800 {}px "Playfair Display", Georgia, serif', comic: '400 {}px Bangers, "Comic Sans MS", ' + SYS };
let bgA, bgB;
const grey = v => { v = Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgb(${v},${v},${v})`; };

const cover = (g, img, sx, sy, sw, sh, x, y, w, h, fx = .5, fy = .5) => { const k = Math.max(w / sw, h / sh), cw = w / k, ch = h / k; g.drawImage(img, sx + Math.min(sw - cw, Math.max(0, fx * sw - cw / 2)), sy + (sh - ch) * fy, cw, ch, x, y, w, h); };
function drawFrame(g, W, H, img, focus, z, col, fit, cam) {
  const iw = img.width, ih = img.height;
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (fit === 'dividida' && H > W) {
    const t = Math.round(H * .38); cover(g, img, cam.x * iw, cam.y * ih, cam.w * iw, cam.h * ih, 0, 0, W, t);
    const c = 1 / z; cover(g, img, iw * (1 - c) / 2, ih * (1 - c) / 2, iw * c, ih * c, 0, t, W, H - t, focus, .5);
    g.fillStyle = '#000'; g.fillRect(0, t - 2, W, 4);
  } else if (fit === 'fondo' && Math.abs(Math.log(iw / ih * H / W)) > 0.03) {
    // Desenfoque barato: encoger y agrandar en dos pasos. ctx.filter no está en todos los Safari.
    const mk = w => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, w) : Object.assign(document.createElement('canvas'), { width: w, height: w });
    bgA ||= mk(20); bgB ||= mk(90);
    const k = Math.max(W / iw, H / ih), sw = W / k, sh = H / k;
    bgA.getContext('2d').drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, 20, 20);
    const q = bgB.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(bgA, 0, 0, 90, 90);
    g.imageSmoothingQuality = 'high'; g.drawImage(bgB, 0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W, H);
    const c = Math.min(W / iw, H / ih) * z, w = iw * c, h = ih * c; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  } else {
    const k = Math.max(W / iw, H / ih) * z, sw = W / k, sh = H / k;
    g.drawImage(img, Math.min(iw - sw, Math.max(0, focus * iw - sw / 2)), Math.max(0, (ih - sh) * 0.42), sw, sh, 0, 0, W, H);
  }
  // Ajustes de color con mezclas y no con ctx.filter, que Safari no siempre admite.
  const lay = (op, f, a = 1) => { g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = f; g.fillRect(0, 0, W, H); };
  if (col.brightness > 1.01) lay('color-dodge', grey(1 - 1 / col.brightness)); else if (col.brightness < 0.99) lay('multiply', grey(col.brightness));
  if (col.contrast > 1.01) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, (col.contrast - 1) * 2); g.drawImage(g.canvas, 0, 0); } else if (col.contrast < 0.99) lay('source-over', grey(0.5), 1 - col.contrast);
  if (col.saturation < 0.99) lay('saturation', '#808080', 1 - col.saturation); else if (col.saturation > 1.01) lay('saturation', '#f00', Math.min(0.5, (col.saturation - 1) * 0.5));
  if (Math.abs(col.warm || 0) > .02) lay('soft-light', col.warm > 0 ? '#ff8a1f' : '#1f7bff', Math.min(.6, Math.abs(col.warm) * .6));
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
function drawText(g, W, H, words, o) {
  let fs = Math.min(W, H) * 0.074 * o.size;
  const max = W * 0.84, T = words.map(w => o.upper ? w.t.toLocaleUpperCase('es') : w.t);
  const FONT = FONTS[o.font] || FONTS.moderna;
  g.font = FONT.replace('{}', fs); const wide = Math.max(...T.map(t => g.measureText(t).width));
  if (wide > max) { fs *= max / wide; g.font = FONT.replace('{}', fs); }
  const base = g.font, big = o.look === 'caja' ? 1.1 : 1.28, key = words.map((w, i) => !!o.key && (w.k || isKey(w.t))), set = i => { g.font = key[i] ? FONT.replace('{}', Math.min(fs * big, fs * max / Math.max(1, wd[i]))) : base; }, wd = T.map(t => g.measureText(t).width);
  const sp = g.measureText(' ').width, rows = [[]]; let x = 0;
  T.forEach((t, i) => { set(i); const w = g.measureText(t).width; if (x && x + w > max) { rows.push([]); x = 0; } rows[rows.length - 1].push({ t, w, x, i }); x += w + sp; });
  const lh = fs * (key.some(Boolean) && o.look !== 'caja' ? 1.34 : 1.18), tall = H > W, cy = { arriba: tall ? .17 : .13, centro: .5, abajo: tall ? .7 : .84 }[o.pos] * H;
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const pop = o.pop ?? 1; if (pop < 1) { const q = .84 + .16 * pop * (2 - pop); g.save(); g.translate(W / 2, cy); g.scale(q, q); g.translate(-W / 2, -cy); }
  rows.forEach((r, j) => {
    const l = r[r.length - 1], x0 = (W - l.x - l.w) / 2, y = cy + (j - (rows.length - 1) / 2) * lh;
    if (o.look === 'caja') { const px = fs * .32, h = lh * 1.06, bx = x0 - px, bw = l.x + l.w + px * 2; g.fillStyle = o.stroke; g.beginPath(); g.roundRect ? g.roundRect(bx, y - h / 2, bw, h, fs * .2) : g.rect(bx, y - h / 2, bw, h); g.fill(); }
    else if (o.look === 'sombra') { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = fs * .28; g.shadowOffsetY = fs * .06; }
    else { g.lineWidth = fs * 0.17; g.strokeStyle = o.stroke; for (const w of r) { set(w.i); g.strokeText(w.t, x0 + w.x, y); } }
    for (const w of r) { set(w.i); g.fillStyle = w.i === o.active || key[w.i] ? o.hi : o.color; g.fillText(w.t, x0 + w.x, y); }
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0;
  });
  if (pop < 1) g.restore();
}

// Portada o miniatura. o: { text, font, color, hi, stroke, look, side, size, tilt, dark, zoom, fx, fy }. Las palabras entre asteriscos van resaltadas.
export async function drawCover(img, W, H, o) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), F = FONTS[o.font] || FONTS.ancha;
  await document.fonts.load(F.replace('{}', 40), 'áñ¿A').catch(() => {});
  const z = 1 / o.zoom, cw0 = img.width * z, ch0 = img.height * z, k = Math.max(W / cw0, H / ch0), sw = W / k, sh = H / k;
  g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - sw) * o.fx, (img.height - sh) * o.fy, sw, sh, 0, 0, W, H);
  const tall = H > W, lat = !tall && o.side !== 'centro' && o.side !== 'abajo' && o.side !== 'arriba';
  if (o.dark) { const G = lat ? g.createLinearGradient(o.side === 'izq' ? 0 : W, 0, o.side === 'izq' ? W * .75 : W * .25, 0) : g.createLinearGradient(0, o.side === 'arriba' ? 0 : H, 0, o.side === 'arriba' ? H * .7 : H * .3); G.addColorStop(0, `rgba(0,0,0,${o.dark})`); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H); }
  const words = o.text.trim().split(/\s+/).filter(Boolean); if (!words.length) return c;
  let on = false; const T = words.map(w => { if (w.startsWith('*')) on = true; const r = { t: w.replace(/\*/g, ''), h: on }; if (w.endsWith('*')) on = false; return r; }).filter(w => w.t);
  if (o.upper) T.forEach(w => w.t = w.t.toLocaleUpperCase('es'));
  const bw = W * (lat ? .5 : .88), bh = H * (tall ? .42 : lat ? .84 : .5); let fs = Math.min(W, H) * .3 * o.size, rows, lh, sp;
  for (; fs > 14; fs *= .94) { g.font = F.replace('{}', fs); sp = g.measureText(' ').width * .8; rows = [[]]; let x = 0, bad = false; for (const w of T) { const n = g.measureText(w.t).width; if (n > bw) bad = true; if (x && x + n > bw) { rows.push([]); x = 0; } rows[rows.length - 1].push({ ...w, x, n }); x += n + sp; } lh = fs * 1.06; if (!bad && rows.length * lh <= bh) break; }
  const cx = lat ? (o.side === 'izq' ? W * .05 + bw / 2 : W * .95 - bw / 2) : W / 2, cy = lat || o.side === 'centro' ? H / 2 : o.side === 'arriba' ? H * .06 + rows.length * lh / 2 : H * (tall ? .9 : .94) - rows.length * lh / 2;
  g.save(); g.translate(cx, cy); g.rotate(-o.tilt * Math.PI / 180); g.textBaseline = 'middle'; g.lineJoin = 'round';
  rows.forEach((r, i) => { const l = r[r.length - 1], w = l.x + l.n, x0 = lat ? (o.side === 'izq' ? -bw / 2 : bw / 2 - w) : -w / 2, y = (i - (rows.length - 1) / 2) * lh;
    if (o.look === 'caja') { g.fillStyle = o.stroke; g.fillRect(x0 - fs * .18, y - lh * .53, w + fs * .36, lh * 1.06); }
    if (o.look === 'sombra') { g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = fs * .22; g.shadowOffsetY = fs * .05; }
    if (o.look === 'borde') { g.strokeStyle = o.stroke; g.lineWidth = fs * .18; for (const q of r) g.strokeText(q.t, x0 + q.x, y); }
    for (const q of r) { g.fillStyle = q.h ? o.hi : o.color; g.fillText(q.t, x0 + q.x, y); } g.shadowColor = 'transparent'; });
  g.restore(); return c;
}

/* job: { src, an:{rms,duration,loud,focus}, plan, lines, logo, music, intro, outro, media: [{id, img | src}] }
   intro y outro son vídeos abiertos con open(). */
export async function render(job, { max = 1920, quality = 'alta', onProgress, signal } = {}) {
  const { src, an, plan } = job, keep = keepRanges(plan, an), hook = hookRanges(plan, an);
  const clips = [];
  let at = 0;
  const push = (s, a, b, main) => { clips.push({ s, a, b, at, main }); at += b - a; };
  if (job.intro) push(job.intro, 0, job.intro.duration);
  const hookAt = at; for (const [a, b] of hook) { push(src, a, b, false); clips.at(-1).hook = true; }
  const mainAt = at, mainLen = total(keep);
  for (const [a, b] of keep) push(src, a, b, true);
  if (job.outro) push(job.outro, 0, job.outro.duration);
  const dur = at, fps = Math.min(30, Math.max(12, Math.round(src.fps))), frames = Math.max(1, Math.round(dur * fps));
  const [W, H] = outSize(src.w, src.h, plan.format, max);
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = canvas.getContext('2d', { alpha: false });
  const bitrate = Math.round(W * H * fps * (quality === 'alta' ? 0.115 : 0.065));
  const vc = await MB.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: W, height: H, bitrate, frameRate: fps });
  if (!vc) throw new UserError('Este dispositivo no puede exportar a este tamaño. Baja la calidad en Ajustes.');
  const out = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
  const vs = new MB.CanvasSource(canvas, { codec: vc, bitrate, keyFrameInterval: 2 });
  out.addVideoTrack(vs, { frameRate: fps });
  const sound = clips.some(c => c.s.a) || plan.sfx.on || (job.music && plan.audio.music > 0), SR = 48000;
  let as = null;
  if (sound) {
    const o = { numberOfChannels: 2, sampleRate: SR, bitrate: 160000 };
    let ac = await MB.getFirstEncodableAudioCodec(['aac'], o);
    if (!ac) { const m = await import('./lib/aac-encoder.js'); m.registerAacEncoder(); ac = await MB.getFirstEncodableAudioCodec(['aac', 'opus'], o); }
    if (!ac) throw new UserError('Este navegador no puede exportar el sonido. Actualiza el sistema.');
    as = new MB.AudioBufferSource({ codec: ac, bitrate: 160000 }); out.addAudioTrack(as);
  }
  const lines = plan.subs.on && job.lines ? outLines(job.lines, keep) : [], hl = plan.subs.on && job.lines && hook.length ? outLines(job.lines, hook) : [], zs = zoomTimes(plan, keep), foc = plan.focus ?? an.focus ?? 0.5;

  // Las transiciones solo van donde se ha quitado algo largo: en cada silencio marearían.
  const joins = []; { let o = 0; keep.forEach(([s, e], i) => { if (i && s - keep[i - 1][1] >= 1 && o - (joins[joins.length - 1] ?? -9) > 2) joins.push(o); o += e - s; }); }
  if (typeof document !== 'undefined' && (plan.subs.on || plan.texts.length)) await document.fonts.load((FONTS[plan.subs.font] || FONTS.moderna).replace('{}', 40), 'áñ¿A').catch(() => {});

  const ins = plan.ins.map(i => { const x = job.media?.find(m => m.id === i.id), s = toOutNear(keep, i.at); return x && { ...i, x, s, e: Math.min(mainLen, s + i.dur) }; }).filter(i => i && i.e - i.s > .2).sort((a, b) => a.s - b.s);
  for (const i of ins) if (i.x.src) { const n = Math.ceil((i.e - i.s) * fps) + 2, d = i.x.src.duration; i.it = new MB.CanvasSink(i.x.src.v, { width: Math.min(i.x.src.w, Math.round(i.x.src.w * 1.1 * Math.max(W / i.x.src.w, H / i.x.src.h))), poolSize: 2 }).canvasesAtTimestamps(Array.from({ length: n }, (_, k) => Math.min(d - .02, k / fps))); }
  // Los vídeos de apoyo avanzan un fotograma por cada fotograma que se pinta.
  const prep = async m => { for (const i of ins) if (i.it && m >= i.s && m < i.e) { const r = await i.it.next(); if (r.value) i.cur = r.value.canvas; } else if (i.it && m >= i.e) { const t = i.it; i.it = null; await t.return?.(); } };
  const insert = (i, m) => {
    const im = i.x.img || i.cur; if (!im) return; const p = (m - i.s) / (i.e - i.s), z = i.x.img ? 1 + .08 * p : 1, a = Math.min(1, (m - i.s) / .12, (i.e - m) / .12);
    g.save(); g.globalAlpha = Math.max(.02, a);
    if (i.mode === 'entero') cover(g, im, im.width * (1 - 1 / z) / 2, im.height * (1 - 1 / z) / 2, im.width / z, im.height / z, 0, 0, W, H);
    else { let w = W * (H > W ? .8 : .42), h = w * im.height / im.width; const mh = H * .42; if (h > mh) { w *= mh / h; h = mh; } const x = H > W ? (W - w) / 2 : W * .95 - w, y = H * .09, r = w * .05; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = w * .06; g.fillStyle = '#000'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.drawImage(im, x, y, w, h); }
    g.restore();
  };

  const paint = (img, t, c) => {
    const m = t - mainAt;
    let z = 1; const own = c.main || c.hook; if (c.hook) z = 1.05 + .08 * Math.min(1, (t - hookAt) / (mainAt - hookAt));
    if (c.main) for (const q of zs) { const d = m - q; if (d >= 0 && d < 2.6) { const e = d < .35 ? d / .35 : d > 2.2 ? (2.6 - d) / .4 : 1; z = Math.max(z, 1 + plan.zoom.amount * e * e * (3 - 2 * e)); } }
    let veil = 0;
    if (c.main && plan.trans !== 'ninguna') for (const q of joins) { const d = m - q; if (plan.trans === 'fundido' ? Math.abs(d) < .2 : d >= 0 && d < .25) { const e = plan.trans === 'fundido' ? 1 - Math.abs(d) / .2 : 1 - d / .25; if (plan.trans === 'golpe') z *= 1 + .16 * e * e; else veil = e; } }
    drawFrame(g, W, H, img, own ? foc : .5, z, own ? plan.color : { brightness: 1, contrast: 1, saturation: 1 }, own || plan.fit !== 'dividida' ? plan.fit : 'fondo', plan.cam);
    const say = (L, x) => { const l = L.find(l => x >= l.s && x < l.e); if (!l) return; let ac = -1; if (plan.subs.highlight) l.words.forEach((w, i) => { if (x >= w.s - .03) ac = i; }); drawText(g, W, H, l.words, { ...plan.subs, active: ac, pop: plan.subs.key ? Math.min(1, (x - l.s) / .1) : 1 }); };
    if (c.hook) return say(hl, t - hookAt);
    if (!c.main) return;
    if (hook.length && m < .22) { g.globalAlpha = .85 * (1 - m / .22); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    for (const i of ins) if (m >= i.s && m < i.e) insert(i, m);
    if (veil) { g.globalAlpha = veil * (plan.trans === 'flash' ? .85 : 1); g.fillStyle = plan.trans === 'flash' ? '#fff' : '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (plan.bar.on) { const h = Math.max(6, H * .007); g.fillStyle = plan.bar.color; g.fillRect(0, H - h, W * Math.min(1, m / mainLen), h); }
    if (job.logo) { const w = Math.min(W, H) * 0.15 * plan.logo.size, h = w * job.logo.height / job.logo.width; g.globalAlpha = .92; g.drawImage(job.logo, plan.logo.pos === 'izq' ? W * .045 : W - w - W * .045, H * (H > W ? .075 : .05), w, h); g.globalAlpha = 1; }
    for (const x of plan.texts) if (m >= x.start && m < x.end) drawText(g, W, H, x.text.split(/\s+/).map(t => ({ t })), { ...plan.subs, size: 1.1, pos: x.pos, active: -1 });
    say(lines, m);
  };

  async function video() {
    let f = 0;
    for (const c of clips) {
      const list = []; let n = f;
      while (n < frames && (n / fps < c.at + c.b - c.a - 1e-6 || (c === clips[clips.length - 1]))) { list.push(Math.min(c.a + Math.max(0, n / fps - c.at), c.b - 0.001)); n++; }
      if (!list.length) continue;
      const k = (c.main || c.hook) && plan.fit === 'dividida' ? 1 : Math.min(1, 1.25 * Math.max(W / c.s.w, H / c.s.h)), sw = Math.round(c.s.w * k), sh = Math.round(c.s.h * k);
      let last = null;
      for await (const r of new MB.CanvasSink(c.s.v, { width: sw, height: sh, fit: 'fill', poolSize: 3 }).canvasesAtTimestamps(list)) {
        check(signal);
        if (r) last = r.canvas;
        if (c.main && ins.length) await prep(f / fps - mainAt);
        if (last) paint(last, f / fps, c); else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
        await vs.add(f / fps, 1 / fps); f++;
        if (f % 5 === 0) { onProgress?.(f / frames); await new Promise(r => setTimeout(r)); }
      }
    }
    vs.close();
  }

  async function audio() {
    if (!as) return;
    const N = Math.round(dur * SR), CH = SR, m = job.music && plan.audio.music > 0 ? job.music : null;
    const gainM = plan.audio.normalize && an.loud > 0.0005 ? Math.min(5, Math.max(0.4, 0.14 / an.loud)) : 1;
    const ml = m && [m.getChannelData(0), m.getChannelData(m.numberOfChannels > 1 ? 1 : 0)];
    // Efectos hechos aquí mismo, sin derechos de nadie: barrido en los cortes largos y golpe suave en los zooms.
    const fx = [], shot = (at, v) => fx.push({ p: Math.max(0, Math.round((mainAt + at) * SR) - (v.lead || 0)), v });
    if (plan.sfx.on) {
      const wh = new Float32Array(SR * .42), po = new Float32Array(SR * .16); let y = 0, r = 1;
      for (let i = 0; i < wh.length; i++) { const t = i / wh.length; r = r * 16807 % 2147483647; const e = Math.sin(Math.PI * t) ** 2, a = .03 + .3 * e; y += a * ((r / 1073741823 - 1) - y); wh[i] = y * e * .55; } wh.lead = wh.length >> 1;
      for (let i = 0, ph = 0; i < po.length; i++) { const t = i / SR; ph += 2 * Math.PI * (90 + 380 * Math.exp(-t * 45)) / SR; po[i] = Math.sin(ph) * Math.exp(-t * 26) * .45; }
      joins.forEach(t => shot(t, wh)); if (hook.length) shot(0, wh); let q = -9; for (const t of zs) if (t - q > 1.5 && !joins.some(j => Math.abs(j - t) < .5)) { shot(t, po); q = t; }
    }
    let buf = new AudioBuffer({ length: Math.min(CH, N), numberOfChannels: 2, sampleRate: SR }), ch = [buf.getChannelData(0), buf.getChannelData(1)], base = 0, duck = 1;
    const flush = async () => {
      check(signal);
      const L = buf.length;
      for (let i = 0; i < L; i++) {
        const p = base + i, v = Math.max(Math.abs(ch[0][i]), Math.abs(ch[1][i]));
        let mu = 0, fxv = 0;
        for (const f of fx) { const j = p - f.p; if (j >= 0 && j < f.v.length) fxv += f.v[j] * plan.sfx.vol; }
        if (m) { duck += ((v > 0.02 ? 0.4 : 1) - duck) * (v > 0.02 ? 0.002 : 0.00003); mu = plan.audio.music * duck * Math.min(1, p / SR, (N - p) / SR / 1.5); }
        for (let c = 0; c < 2; c++) { let x = ch[c][i] + fxv + (mu ? ml[c][Math.floor(p * m.sampleRate / SR) % m.length] * mu : 0); const q = Math.abs(x); if (q > .8) x = Math.sign(x) * (.8 + .2 * Math.tanh((q - .8) / .2)); ch[c][i] = x; }
      }
      await as.add(buf); base += L;
      if (base < N) { buf = new AudioBuffer({ length: Math.min(CH, N - base), numberOfChannels: 2, sampleRate: SR }); ch = [buf.getChannelData(0), buf.getChannelData(1)]; }
    };
    for (const c of clips) {
      const p0 = Math.round(c.at * SR), p1 = Math.min(N, Math.round((c.at + c.b - c.a) * SR)), fade = 0.008 * SR, gain = c.main || c.hook ? gainM : 1;
      if (c.s.a) {
        let p = p0;
        for await (const { buffer: b, timestamp: t } of new MB.AudioBufferSink(c.s.a).buffers(c.a, c.b)) {
          const d = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), r = b.sampleRate / SR;
          const end = Math.min(p1, p0 + Math.round((t + b.length / b.sampleRate - c.a) * SR)); p = Math.max(p, p0 + Math.round((t - c.a) * SR));
          for (; p < end; p++) {
            while (p >= base + buf.length) await flush();
            const q = (c.a + (p - p0) / SR - t) * b.sampleRate, i = Math.min(b.length - 1, Math.max(0, Math.floor(q))), j = Math.min(b.length - 1, i + 1), f = Math.min(1, Math.max(0, q - i));
            const e = gain * Math.min(1, (p - p0) / fade, (p1 - p) / fade);
            for (let k = 0; k < 2; k++) { const s = d[k] || d[0]; ch[k][p - base] = (s[i] + (s[j] - s[i]) * f) * e; }
          }
        }
      }
      while (base < N && p1 >= base + buf.length) await flush();
    }
    while (base < N) await flush();
    as.close();
  }

  try {
    await out.start();
    await Promise.all([video(), audio()]);
    await out.finalize();
  } catch (e) {
    await out.cancel().catch(() => {});
    if (e.name === 'AbortError' || e instanceof UserError) throw e;
    if (/memory|quota|allocation/i.test(e.message)) throw new UserError('El dispositivo se ha quedado sin memoria. Prueba con un vídeo más corto o baja la calidad en Ajustes.');
    throw e;
  }
  onProgress?.(1);
  return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), duration: dur, w: W, h: H, codec: vc, keep, hook, hookAt, lead: mainAt };
}
