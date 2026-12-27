// Transcribe en el dispositivo. El modelo son archivos de la propia app (models/), troceados si son grandes.
import { env, AutoTokenizer, AutoProcessor, WhisperForConditionalGeneration, AutomaticSpeechRecognitionPipeline } from './lib/transformers.js';
const base = new URL('./models/', self.location.href).href;
env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = new URL(base).pathname; env.useBrowserCache = false; env.useWasmCache = false;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = { mjs: new URL('./lib/ort.js', self.location.href).href, wasm: new URL('./lib/ort.wasm', self.location.href).href };
let parts, got = 0, asr;
env.fetch = async (u, o) => {
  u = new URL(String(u), base).href; const name = u.slice(base.length), p = parts[name];
  if (!u.startsWith(base) || !p) return u.startsWith(base) && !parts.files.includes(name) ? new Response('', { status: 404 }) : fetch(u, o);
  if (o?.method === 'HEAD') return new Response(null, { headers: { 'content-length': p.size } });
  let i = 0, rd;
  const body = new ReadableStream({ async pull(c) {
    for (;;) {
      if (!rd) { if (i === p.parts.length) return c.close(); const r = await fetch(base + p.parts[i++]); if (!r.ok) throw Error('modelo ' + r.status); rd = r.body.getReader(); }
      const { done, value } = await rd.read(); if (done) { rd = null; continue; }
      got += value.length; postMessage({ load: Math.min(1, got / parts.total) }); return c.enqueue(value);
    }
  } });
  return new Response(body, { headers: { 'content-length': p.size, 'content-type': 'application/octet-stream' } });
};
onmessage = async ({ data }) => {
  try {
    parts ||= await (await fetch(base + 'parts.json')).json();
    // Se monta a mano: pipeline() no detecta el procesador cuando el modelo se sirve desde la propia app.
    if (!asr) {
      const m = parts.model, [tokenizer, processor, model] = await Promise.all([AutoTokenizer.from_pretrained(m), AutoProcessor.from_pretrained(m), WhisperForConditionalGeneration.from_pretrained(m, { device: 'wasm', dtype: 'q8' })]);
      asr = new AutomaticSpeechRecognitionPipeline({ task: 'automatic-speech-recognition', model, tokenizer, processor });
    }
    postMessage({ load: 1 });
    // Ventanas de unos 28 s cortadas en el punto más silencioso, para no partir palabras y mostrar progreso real.
    const x = data.pcm, SR = 16000, words = []; let a = 0;
    while (a < x.length) {
      let b = Math.min(x.length, a + 28 * SR);
      if (b < x.length) { let best = Infinity, at = b; for (let p = b - 6 * SR; p < b; p += 800) { let s = 0; for (let i = p; i < p + 3200 && i < x.length; i += 4) s += x[i] * x[i]; if (s < best) { best = s; at = p + 1600; } } b = at; }
      const w = x.subarray(a, b); let e = 0; for (let i = 0; i < w.length; i += 8) e += w[i] * w[i];
      if (w.length > SR * 0.3 && Math.sqrt(e / (w.length / 8)) > 0.0015) {
        const r = await asr(w, { language: data.lang || 'spanish', task: 'transcribe', return_timestamps: 'word' });
        for (const c of r.chunks || []) { const t = c.text.trim(); if (!t || /^[\[(♪]/.test(t)) continue; const s = c.timestamp[0] + a / SR, en = (c.timestamp[1] ?? c.timestamp[0] + .3) + a / SR; words.push({ t, s: +s.toFixed(2), e: +Math.min(s + .35 + t.length * .09, Math.max(s + .08, en)).toFixed(2) }); }
      }
      a = b; postMessage({ p: a / x.length });
    }
    postMessage({ words });
  } catch (e) { postMessage({ error: String(e?.message || e) }); }
};
