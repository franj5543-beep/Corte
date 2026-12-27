// Calendario de contenido. Se guarda en el dispositivo y se puede pasar al calendario del móvil.
import { PLATFORMS } from './plan.js';
export function makeCalendar(x) {
  const { $, main, S, AI, esc, toast, ask, uid, download, wait, G } = x;
  const ST = { idea: 'Idea', guion: 'Con guion', grabado: 'Grabado', editado: 'Editado', publicado: 'Publicado' };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const monday = d => { const r = new Date(d.getFullYear(), d.getMonth(), d.getDate()); r.setDate(r.getDate() - (r.getDay() + 6) % 7); return r; };
  let at = monday(new Date()), list = [], opt = { plats: ['tiktok', 'reel'], per: 5 }, ready;
  const name = p => PLATFORMS.find(q => q.id === p)?.name || '';
  const load = () => ready ||= (async () => { list = await S.all('plan').catch(() => []); opt = { ...opt, ...(await S.get('kv', 'cal').catch(() => null))?.o }; })();
  const next = async n => { await load(); const t = iso(new Date()); return list.filter(i => i.date >= t && i.state !== 'publicado').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, n); };
  const chip = i => `<button class="ev e-${i.state}" data-a="cedit" data-id="${i.id}"><small>${esc(name(i.plat))}${i.time ? ' · ' + i.time : ''}</small><b>${esc(i.title)}</b><span>${ST[i.state]}</span></button>`;
  async function view() {
    await load(); const days = Array.from({ length: 7 }, (_, i) => day(at, i)), today = iso(new Date()), end = days[6];
    const label = `${at.getDate()}${at.getMonth() === end.getMonth() ? '' : ' de ' + at.toLocaleDateString('es', { month: 'long' })} al ${end.getDate()} de ${end.toLocaleDateString('es', { month: 'long' })}`;
    const wk = list.filter(i => i.date >= iso(at) && i.date <= iso(end)), done = wk.filter(i => i.state === 'publicado').length;
    main.innerHTML = `<section><div class="bar2"><h1>Calendario</h1><div class="row"><button data-a="cprev" aria-label="Semana anterior">Anterior</button><button data-a="cnow">Hoy</button><button data-a="cnext" aria-label="Semana siguiente">Siguiente</button></div></div><p class="dim">Semana del ${label}. ${wk.length ? `${wk.length} ${wk.length === 1 ? 'publicación' : 'publicaciones'}, ${done} ${done === 1 ? 'publicada' : 'publicadas'}.` : 'Todavía no hay nada.'}</p>
    <div class="week">${days.map(d => { const k = iso(d), it = list.filter(i => i.date === k).sort((a, b) => a.time.localeCompare(b.time)); return `<div class="day${k === today ? ' now' : ''}${it.length ? '' : ' none'}"><div class="dh"><b>${d.toLocaleDateString('es', { weekday: 'long' })}</b><span>${d.getDate()}</span><button data-a="cadd" data-d="${k}" aria-label="Añadir el ${d.toLocaleDateString('es', { weekday: 'long', day: 'numeric' })}">+</button></div>${it.map(chip).join('')}</div>`; }).join('')}</div>
    <div class="row"><button data-a="cics"${wk.length ? '' : ' disabled'}>Pasar al calendario del móvil</button></div></section>
    <section class="fill ia"><div><h2>Rellena la semana con ideas</h2><p class="dim">Usa lo que sé de tu canal${G.trends()?.length ? ' y las últimas tendencias que has buscado' : ''}. Luego lo cambias todo a tu gusto.</p></div><div class="kinds">${PLATFORMS.map(p => `<label><input type="checkbox" name="c-plat" value="${p.id}"${opt.plats.includes(p.id) ? ' checked' : ''}><span>${p.name}</span></label>`).join('')}</div>
    <div class="row"><label class="field" style="flex:1 1 180px;max-width:260px"><span>Publicaciones esta semana</span><input type="number" id="c-per" min="1" max="21" value="${opt.per}"></label></div><button class="hot big" data-a="cfill" style="justify-self:start">Proponer publicaciones</button></section>`;
  }
  function dialog(i, isNew) {
    const d = $('#dlg'), o = (a, v) => a.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    d.innerHTML = `<form method="dialog"><h2>${isNew ? 'Nueva publicación' : 'Publicación'}</h2><label class="field"><span>Título</span><input id="d-t" maxlength="140" value="${esc(i.title)}"></label><div class="fields f2"><label class="field"><span>Día</span><input type="date" id="d-d" value="${i.date}"></label><label class="field"><span>Hora</span><input type="time" id="d-h" value="${i.time}"></label><label class="field"><span>Para</span><select id="d-p">${o(PLATFORMS.map(p => [p.id, p.name]), i.plat)}</select></label><label class="field"><span>Estado</span><select id="d-s">${o(Object.entries(ST), i.state)}</select></label></div><label class="field"><span>Notas</span><textarea id="d-n" maxlength="2000">${esc(i.note)}</textarea></label>${G.all().length ? `<label class="field"><span>Guion</span><select id="d-g">${o([['', 'Ninguno'], ...G.all().map(s => [s.id, s.title])], i.script || '')}</select></label>` : ''}
    <div class="row"><button class="hot grow" value="y">Guardar</button>${isNew ? '' : `<button class="ia" value="g">${i.script ? 'Abrir guion' : 'Escribir guion'}</button><button value="x">Borrar</button>`}<button value="n">Cancelar</button></div></form>`;
    d.returnValue = 'n'; d.onclose = async () => {
      const r = d.returnValue; if (r === 'n') return;
      if (r === 'x') { if (!await ask('¿Borrar esta publicación?', 'Solo se quita del calendario.', 'Borrar')) return; list = list.filter(y => y.id !== i.id); await S.del('plan', i.id); return location.hash === '#calendario' && view(); }
      Object.assign(i, { title: $('#d-t').value.trim() || 'Sin título', date: $('#d-d').value || i.date, time: $('#d-h').value, plat: $('#d-p').value, state: $('#d-s').value, note: $('#d-n').value.trim(), script: $('#d-g')?.value || '' });
      if (i.script && i.state === 'idea') i.state = 'guion';
      if (!list.includes(i)) list.push(i); await S.put('plan', i);
      if (r === 'g') return i.script ? G.open(i.script) : G.prefill([i.title, i.note].filter(Boolean).join('. '), i.plat);
      location.hash === '#calendario' ? view() : toast('Añadido al calendario');
    };
    d.showModal();
  }
  const add = async o => { await load(); dialog({ id: uid(), date: iso(day(new Date(), 1)), time: '18:00', plat: 'tiktok', state: 'idea', title: '', note: '', script: '', ...o }, true); };
  const ics = a => { const e = s => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n'), st = (d, t) => d.replace(/-/g, '') + 'T' + (t || '18:00').replace(':', '') + '00', now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Corte//ES', ...a.flatMap(i => ['BEGIN:VEVENT', 'UID:' + i.id + '@corte', 'DTSTAMP:' + now, 'DTSTART:' + st(i.date, i.time), 'DURATION:PT15M', 'SUMMARY:' + e(`${name(i.plat)}: ${i.title}`), ...(i.note ? ['DESCRIPTION:' + e(i.note)] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(i.title), 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n'); };
  const keep = () => { opt = { plats: [...document.querySelectorAll('[name=c-plat]:checked')].map(c => c.value), per: Math.min(21, Math.max(1, +$('#c-per').value || 5)) }; S.put('kv', { id: 'cal', o: opt }).catch(() => { }); };
  return {
    view, add, next, chip, load, reset: () => { ready = null; list = []; },
    actions: {
      cprev: () => { at = day(at, -7); return view(); }, cnext: () => { at = day(at, 7); return view(); }, cnow: () => { at = monday(new Date()); return view(); },
      cadd: b => add({ date: b.dataset.d }), cedit: async b => { await load(); dialog(list.find(i => i.id === b.dataset.id)); },
      cics: () => download(new Blob([ics(list.filter(i => i.date >= iso(at) && i.date <= iso(day(at, 6))))], { type: 'text/calendar' }), 'corte ' + iso(at), 'ics'),
      cfill: b => {
        keep(); if (!opt.plats.length) return toast('Elige al menos una plataforma.');
        if (!G.channel()) { toast('Primero enséñame tu canal: basta con el enlace o unos vídeos.'); return location.hash = 'canal'; }
        const today = new Date(), from = iso(at) < iso(today) && iso(day(at, 6)) >= iso(today) ? new Date(today.getFullYear(), today.getMonth(), today.getDate()) : at, days = Math.max(1, Math.round((day(at, 7) - from) / 864e5));
        return wait(b, async signal => {
          const r = await AI.planWeek({ ch: G.channel(), plats: opt.plats, per: opt.per, days, from: from.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }), taken: list.slice(-40).map(i => i.title), trends: G.trends(), signal });
          for (const i of r) { const v = { id: uid(), date: iso(day(from, i.day)), time: '18:00', plat: i.plat, state: 'idea', title: i.title, note: i.note, script: '' }; list.push(v); await S.put('plan', v); }
          if (location.hash === '#calendario') { await view(); scrollTo(0, 0); } toast(`${r.length} ideas añadidas`);
        });
      },
    },
  };
}
