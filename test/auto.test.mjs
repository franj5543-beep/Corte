import http from 'node:http';import fs from 'node:fs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {chromium}=createRequire('/')('playwright');const R=new URL('../site/',import.meta.url).pathname,TT=new URL('.',import.meta.url).pathname;const T={js:'text/javascript',html:'text/html',css:'text/css',wasm:'application/wasm',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];fs.readFile(R+(u==='/'?'index.html':u.slice(1)),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[u==='/'?'html':u.split('.').pop()]||'application/octet-stream');r.end(d)})}).listen(8134);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='warning'&&console.log('>',m.text().slice(0,200)));
process.on('uncaughtException',async e=>{console.log(e.message.slice(0,500),errs);await p.screenshot({path:TT+'a-fail.png'});process.exit(1)});
// Sin IA: subir, esperar y descargar. Un solo gesto.
await p.goto('http://localhost:8134/');await p.waitForSelector('.tiles');await p.screenshot({path:TT+'a1.png',fullPage:true});
await p.setInputFiles('#pick',TT+'es.mp4');await p.waitForSelector('.steps');assert.equal(await p.locator('#instr').count(),0);await p.waitForSelector('#v',{timeout:45000});await p.waitForTimeout(400);
console.log(await p.textContent('h1'),await p.$$eval('.sum li',e=>e.map(x=>x.textContent)));await p.screenshot({path:TT+'a2.png',fullPage:true});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await p.evaluate(()=>document.querySelector('[data-a=dl]').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top),'descargar a la vista');
await p.evaluate(()=>{navigator.canShare=()=>false});const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=dl]')]);assert.ok(fs.statSync(await d.path()).size>1e5);
await p.click('text=Probar otro estilo');await p.waitForSelector('#instr');assert.equal(await p.inputValue('#instr'),'');
// enseñar vídeos una vez y editar con ese estilo
await p.click('nav >> text=Inicio');await p.setInputFiles('#u-home',TT+'es.mp4');await p.waitForSelector('[data-look=mi-canal]',{timeout:45000});await p.screenshot({path:TT+'a3.png'});await p.locator('.ways').screenshot({path:TT+'a4.png'});
await p.evaluate(()=>document.querySelector('label[for=pick][data-look=mi-canal]').addEventListener('click',e=>e.preventDefault()));await p.click('label[for=pick][data-look=mi-canal]');await p.setInputFiles('#pick',TT+'es.mp4');await p.waitForSelector('#v',{timeout:45000});await p.click('text=Probar otro estilo');await p.waitForSelector('#instr');assert.equal(await p.locator('[name=style]:checked').inputValue(),'mi-canal');
// cada función tiene su apartado y hace solo lo suyo
await p.click('nav >> text=Funciones');await p.waitForSelector('.funcs');const hr=await p.$$eval('.funcs a',a=>a.map(x=>x.getAttribute('href')));assert.equal(new Set(hr).size,10);await p.screenshot({path:TT+'f1.png',fullPage:true});
for(const h of hr){await p.goto('http://localhost:8134/'+h);await p.waitForTimeout(250);const t=await p.textContent('h1');assert.ok(t&&!/Qué editamos|De la idea/.test(t),h+' '+t);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),h)}
await p.goto('http://localhost:8134/#f-subtitulos');await p.waitForSelector('[data-do=subs]');await p.screenshot({path:TT+'f2.png'});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-do=subs]')]);await fc.setFiles(TT+'es.mp4');await p.waitForSelector('#v',{timeout:45000});assert.match(await p.textContent('h1'),/0:24 → 0:24/);assert.equal(await p.getAttribute('#tb-subs','aria-selected'),'true');
await p.goto('http://localhost:8134/#f-formato');const [f2]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-do=formato]')]);await f2.setFiles(TT+'es.mp4');await p.waitForSelector('#tb-formato[aria-selected=true]',{timeout:45000});assert.match(await p.textContent('h1'),/0:24 → 0:24/);
// sin IA no se ve nada que la necesite ni que hable de ella
await p.click('#tb-ajustes');for(const k of ['cambio','subs','publicar']){await p.click('#tb-'+k);assert.doesNotMatch(await p.innerText('body'),/Claude|\bIA\b|Traducir|hashtags/)}
await p.click('#tb-cambio');await p.fill('#chg','ponme un dragón');await p.click('[data-a=change]');await p.waitForSelector('#toast.on');assert.match(await p.textContent('#toast'),/No he entendido/);await p.waitForSelector('#v');
for(const h of ['inicio','funciones',...hr.map(x=>x.slice(1)),'estilos','ajustes','guiones','canal','tendencias']){await p.goto('http://localhost:8134/#'+h);await p.waitForTimeout(200);const t=await p.innerText('body');assert.doesNotMatch(t,/Claude|\bIA\b|Mi canal|Guiones|guion|no está disponible/i,h+': '+(t.match(/.{40}(Claude|\bIA\b|Mi canal|guion).{40}/is)||[''])[0])}
await p.goto('http://localhost:8134/');await p.waitForSelector('.tiles');await p.screenshot({path:TT+'f3.png',fullPage:true});
// cancelar deja las opciones a mano
await p.click('nav >> text=Inicio');await p.setInputFiles('#pick',TT+'es.mp4');await p.waitForSelector('.steps');await p.click('[data-a=cancel]');await p.waitForSelector('#instr');
assert.deepEqual(errs,[]);console.log('AUTO OK');await b.close();s.close();
