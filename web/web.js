// Entrada de la versión propia: pide el código de acceso una vez y abre la app.
window.CORTE = true;
document.documentElement.classList.add('sin-ia'); // hasta saber si hay IA, no se enseña nada que la use
navigator.serviceWorker?.register('/sw.js').catch(() => { });
const mem = { get: () => { try { return localStorage.getItem('corte-dentro'); } catch { return ''; } }, set: v => { try { localStorage.setItem('corte-dentro', v); } catch { } } };
const main = document.querySelector('#main'), nav = { set hidden(v) { document.querySelectorAll('#nav,.gear').forEach(e => { e.hidden = v; }); } };
const open = () => { nav.hidden = false; import('./app.js'); };
async function gate(msg = '') {
  nav.hidden = true;
  main.innerHTML = `<form class="gate"><h1>Entra en Corte</h1><p class="dim">Escribe el código que te han dado. Solo hace falta una vez en este dispositivo.</p><label class="field"><span>Código de acceso</span><input id="cod" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label><button class="hot big">Entrar</button><p role="alert" id="cod-m"></p></form>`;
  document.querySelector('#cod-m').textContent = msg;
  main.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { const r = await fetch('/api/entrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo: document.querySelector('#cod').value.trim() }) }); if (r.ok) { mem.set('1'); return open(); } gate(r.status === 401 ? 'Ese código no es correcto. Revísalo y prueba otra vez.' : 'El servidor no responde bien. Prueba en un momento.'); }
    catch { gate('No hay conexión. Conéctate para entrar la primera vez.'); }
  };
}
try { const r = await fetch('/api/yo'); if (r.ok) { mem.set('1'); open(); } else if (r.status === 401) { mem.set(''); gate(); } else throw 0; }
catch { mem.get() ? open() : gate('No hay conexión. Conéctate para entrar la primera vez.'); }
