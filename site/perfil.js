// Tu canal: se aprende de los vídeos, del enlace y de capturas. El formulario solo queda para corregir.
export function makeProfile(x) {
  const { $, main, S, AI, G, esc, toast, ico, I, frame, study, analyse, engine, fail, wait, styles } = x;
  let files = [], link = '', look = true, open = false;
  const ch = () => G.data(), known = () => !!(ch().who || ch().niche), isImg = f => f.type.startsWith('image/');
  const count = () => { const v = files.filter(f => !isImg(f)).length, c = files.length - v; return [v && (v === 1 ? '1 vídeo' : v + ' vídeos'), c && (c === 1 ? '1 captura' : c + ' capturas')].filter(Boolean).join(' y '); };
  const chips = (a, t) => a?.length ? `<div><h3>${t}</h3><div class="said">${a.map(p => `<span>${esc(p)}</span>`).join('')}</div></div>` : '';
  const form = c => `<div class="feed"><section class="feedcard"><h2>Tus vídeos</h2><p class="dim">De 3 a 8 que te representen, ya publicados. De aquí saco cómo hablas y cómo editas.</p><label class="btn">${ico(I.up)}${files.length ? 'Cambiar la selección' : 'Elegir vídeos'}<input type="file" id="u-files" accept="video/*,image/*,.mov,.mp4,.webm" multiple></label><p id="u-n"><b>${count()}</b></p><p class="dim">También valen capturas de tu perfil o de tus estadísticas.</p></section>
    <section class="feedcard"><h2>Tu canal</h2><p class="dim">Busco en internet de qué vas y qué has publicado.</p><label class="field"><span>Enlace o @</span><input id="u-link" maxlength="200" autocapitalize="none" spellcheck="false" inputmode="url" value="${esc(link || c.link || '')}" placeholder="youtube.com/@tucanal"></label><p class="dim">En TikTok e Instagram se ve poco desde fuera. Ahí ayudan más los vídeos o una captura.</p></section></div>
    <label class="check"><input type="checkbox" id="u-look"${look ? ' checked' : ''}>Dejar que Claude vea las capturas y unos fotogramas de los vídeos</label>
    <button class="hot big" data-a="ulearn" style="justify-self:start">${known() ? 'Volver a mirar mi canal' : 'Conocer mi canal'}</button>
    <p class="dim">Con los vídeos o con el enlace basta. Los vídeos no salen de tu dispositivo: a Claude va el texto de lo que dices y, si lo dejas marcado, esas imágenes. El enlace se busca en internet.</p>`;
  const field = (k, id, l, ph, n = 200) => `<label class="field"><span>${l}</span><input id="g-${id}" data-ch="${k}" maxlength="${n}" value="${esc(ch()[k])}" placeholder="${ph}"></label>`;
  const fix = c => `<details class="panel" id="u-fix"${open ? ' open' : ''}><summary>${known() ? 'Corregir algo a mano' : 'Prefiero escribirlo yo'}</summary><section><div class="fields">${field('niche', 'niche', 'De qué va tu canal', 'Cocina fácil para estudiantes')}${field('audience', 'aud', 'Quién te ve', 'Gente de 18 a 25 que vive sola')}${field('tone', 'tone', 'Tu forma de hablar', 'Directo, con humor, de tú', 400)}${field('country', 'country', 'País de tu público', 'España', 60)}${field('followers', 'fol', 'Seguidores', '12.000 en TikTok', 60)}</div>
    <label class="field"><span>Tus estadísticas y los vídeos que mejor te han ido</span><textarea id="g-stats" data-ch="stats" maxlength="20000" placeholder="Título, visitas, retención, guardados…">${esc(c.stats)}</textarea></label><label class="btn" style="justify-self:start">Importar estadísticas en CSV<input type="file" id="g-csv" accept=".csv,.tsv,.txt,text/csv"></label></section></details>`;
  function view() {
    const c = ch(), st = styles().find(s => s.id === 'mi-canal') || styles().find(s => s.def), f = st?.profile, w = c.web;
    if (!known()) return main.innerHTML = `<section class="lead"><h1>Enséñame tu canal</h1><p>Yo miro cómo hablas, cómo montas tus guiones y cómo editas. Tú no rellenas nada.</p></section><section>${form(c)}</section>${fix(c)}`;
    const facts = f && [[Math.round(f.cutsPerMin), 'cortes por minuto'], [f.duration < 100 ? Math.round(f.duration) + ' s' : Math.round(f.duration / 60) + ' min', 'duración habitual'], [f.format, 'formato']];
    main.innerHTML = `<section class="lead"><h1>${esc(w?.name || 'Así es tu canal')}</h1><p>${esc(c.who || c.niche)}</p>${w?.url ? `<p class="dim row"><a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">${esc(w.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a><button data-a="unot">Este no es mi canal</button></p>` : ''}${c.miss ? `<p class="note">${esc(c.miss)}</p>` : ''}</section>
    ${c.ideas?.length ? `<section><h2>Vídeos que podrías grabar ya</h2><div class="ideas">${c.ideas.map((t, i) => `<article><p>${esc(t)}</p><button class="hot" data-a="uidea" data-i="${i}">Escribir el guion</button></article>`).join('')}</div><div id="g-busy"></div></section>` : '<div id="g-busy"></div>'}
    <div class="me"><section><h2>Cómo hablas</h2><p>${esc(c.tone || 'Todavía no lo sé. Añade vídeos en los que hables.')}</p>${chips(c.phrases, 'Expresiones tuyas')}${chips(c.topics, 'Tus temas')}</section>
    <section><h2>Cómo montas tus guiones</h2>${c.formula?.length ? `<ol class="formula">${c.formula.map(p => `<li><b>${esc(p.part)}</b><span>${esc(p.how)}</span></li>`).join('')}</ol>` : '<p class="dim">Para verlo necesito vídeos en los que hables.</p>'}</section></div>
    <section><h2>Cómo editas</h2>${st ? `<div class="edits"><span class="stage">${frame(st.plan)}</span><div>${facts ? `<dl>${facts.map(([a, b]) => `<div><dt>${b}</dt><dd>${esc(a)}</dd></div>`).join('')}</dl>` : ''}${f?.notes?.length ? `<ul class="sum">${f.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<p class="dim">Es tu estilo «${esc(st.name)}»${st.def ? ' y se aplica solo a cada vídeo nuevo' : ''}.</p><div class="row"><button data-a="ustyle" data-id="${st.id}">Ajustar</button><a class="btn" href="#estilos">Todos los estilos</a></div></div></div>` : '<p class="dim">Añade vídeos ya editados y copiaré tu ritmo, tus subtítulos y tus colores.</p><a class="btn" href="#estilos" style="justify-self:start">Ver estilos</a>'}</section>
    ${c.unsure?.length ? `<p class="note">No lo tengo claro: ${esc(c.unsure.join('; '))}. Añade más vídeos o corrígelo abajo.</p>` : ''}
    ${fix(c)}<details class="panel"><summary>Añadir más vídeos o volver a mirar</summary><section>${form(c)}</section></details>`;
  }
  // Junta lo aprendido sin pisar lo que la persona haya corregido a mano.
  async function keep(r) { const c = ch(), o = { ...r }; for (const k of Object.keys(c.mine || {})) if (c[k]) delete o[k]; for (const k of ['niche', 'audience', 'tone', 'country', 'followers']) if (!o[k]) delete o[k]; await G.set(o); G.prefs(r); }
  async function learn(quick) {
    if (quick) { link = ''; look = true; } else { link = $('#u-link').value.trim(); look = $('#u-look').checked; }
    const c = ch(), vids = files.filter(f => !isImg(f)).slice(0, 8), caps = files.filter(isImg).slice(0, 3);
    if (!vids.length && !caps.length && !link) { toast('Elige unos vídeos o pon el enlace de tu canal.'); return $('#u-link').focus(); }
    if (!vids.length && caps.length && !link && !look) return toast('Para leer las capturas, deja marcada la casilla.');
    const ai = !!await AI.sampler(); if (!ai && !vids.length) return toast('Para esto hace falta Claude y aquí no está disponible.');
    const search = ai && link && await AI.canSearch(), stages = [search && 'canal', vids.length && 'watch', vids.length && 'listen', ai && 'learn'].filter(Boolean);
    let miss = '';
    const done = await analyse(stages, 'Conociendo tu canal', async (say, signal) => {
      // La búsqueda va a la vez que se miran los vídeos.
      if (search && stages[0] === 'canal') say('canal', .2);
      const web = search ? AI.findChannel({ link, signal }).catch(e => { if (signal.aborted || e?.name === 'AbortError') throw e; console.warn(e); return { error: AI.why(e) }; }) : null;
      let s = null; if (vids.length) { if (web) web.catch(() => { }); s = await study(vids, { look: look && ai, voice: true, say, signal }); }
      if (web && !vids.length) say('canal', .6);
      const w = web ? await web : null, found = w?.found ? w : null;
      if (link && !found) miss = w?.error ? 'No he podido buscar tu canal: ' + w.error : 'No he encontrado tu canal buscándolo en internet' + (vids.length || caps.length ? ', así que lo he sacado todo de lo que has subido.' : '.');
      if (s?.bad.length) miss = [miss, 'No se han podido leer: ' + s.bad.join(', ') + '.'].filter(Boolean).join(' ');
      const said = [...(s?.said || []), ...(c.said || []).filter(a => !s?.said.some(b => b.name === a.name))].slice(0, 8);
      let style = null, r = null;
      if (ai && (found || said.length || s || (caps.length && look))) {
        say('learn', .3); const E = await engine(), pics = look ? (await Promise.all(caps.map(f => E.shrink(f).catch(() => null)))).filter(Boolean) : [];
        try { r = await AI.readChannel({ web: found, said, stats: s?.f || null, caps: pics, images: look ? s?.imgs || [] : [], old: { stats: c.stats }, signal }); }
        catch (e) { if (signal.aborted || !s) throw e; console.warn(e); miss = 'He medido tus vídeos, pero falta entender cómo hablas. ' + AI.why(e); }
      }
      if (s) style = { f: s.f, look: r?.edit };
      if (!r && !s) return false;
      await keep({ ...(r?.channel || {}), said, web: found || (link ? null : c.web), link: link || c.link || '', miss });
      if (style) await x.saveStyle(style);
      return true;
    });
    if (done === false) toast(miss ? miss + ' Elige unos vídeos tuyos o una captura del perfil.' : 'No he podido sacar nada. Prueba con unos vídeos tuyos.');
    if (done) { files = []; open = false; toast(quick ? 'Ya tengo tu estilo. Ahora sube el vídeo que quieras editar.' : 'Ya conozco tu canal'); }
  }
  return {
    view, known,
    teach: fs => { files = fs; return learn(true); },
    // Aprende de un vídeo que se acaba de editar, sin volver a subir nada.
    async fromWords(b, name, words) { return wait(b, async signal => { const c = ch(), said = [{ name, text: words.map(w => w.t).join(' ').slice(0, 3000) }, ...(c.said || []).filter(s => s.name !== name)].slice(0, 8); const r = await AI.readChannel({ web: c.web, said, stats: null, caps: [], images: [], old: { stats: c.stats }, signal }); await keep({ ...r.channel, said, miss: '' }); location.hash = 'canal'; }); },
    changed(t) { if (t.id === 'u-files') { files = [...t.files]; $('#u-n').innerHTML = `<b>${count()}</b>`; } else if (t.id === 'u-look') look = t.checked; },
    actions: {
      ulearn: () => learn(), uidea: b => G.idea(ch().ideas[+b.dataset.i]), ustyle: b => x.editStyle(b.dataset.id),
      uhome: async () => { link = $('#h-link').value.trim(); location.hash = 'canal'; },
      unot: async b => { const c = ch(); link = ''; if (!c.said?.length) { await G.set({ web: null, link: '', who: '', niche: c.mine?.niche ? c.niche : '', audience: '', tone: '', followers: '', formula: [], phrases: [], topics: [], ideas: [], unsure: [], miss: '' }); toast('Olvidado. Prueba con el enlace completo o con unos vídeos.'); return view(); } return wait(b, async signal => { const r = await AI.readChannel({ web: null, said: c.said, stats: null, caps: [], images: [], old: { stats: c.stats }, signal }); await keep({ ...r.channel, web: null, link: '', miss: '' }); view(); }); },
    },
    reset() { files = []; link = ''; },
  };
}
