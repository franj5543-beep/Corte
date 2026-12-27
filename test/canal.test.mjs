import http from 'node:http';import fs from 'node:fs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {chromium}=createRequire('/')('playwright');const R=new URL('../site/',import.meta.url).pathname,TT=new URL('.',import.meta.url).pathname;const T={js:'text/javascript',html:'text/html',css:'text/css',wasm:'application/wasm',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];fs.readFile(R+(u==='/'?'index.html':u.slice(1)),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[u==='/'?'html':u.split('.').pop()]||'application/octet-stream');r.end(d)})}).listen(8132);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='warning'&&console.log('>',m.text().slice(0,200)));
process.on('uncaughtException',async e=>{console.log(e.message.slice(0,500),errs);await p.screenshot({path:TT+'c-fail.png'});process.exit(1)});
await p.addInitScript(()=>{window.C=[];window.M={found:true};const prof={who:'Enseñas ciencia fácil <b>x</b>',niche:'Ciencia fácil',audience:'Curiosos',tone:'Tranquilo y claro',country:'España',followers:'',formula:[{part:'Arranque',how:'Defines el tema'},{part:'Cierre',how:'Resumes'}],phrases:['fenómeno óptico'],topics:['Clima'],ideas:['Por qué el cielo es azul','Cómo nace un rayo'],platform:'shorts',kind:'zzz',secs:55,unsure:['El humor'],edit:{subs:{on:true,color:'#ff00aa',pos:'centro'},notes:['Subtítulos rosas']}};
const sample=async()=>({});sample.limits=async()=>({webSearch:{},images:{maxCount:5}});sample.json=async(t,o)=>{C.push({t,web:!!o.webSearch,img:o.images?.length||0,keys:Object.keys(o)});if(t.includes('Localiza en internet'))return M.found?{found:true,name:'Ciencia Ya',url:'https://www.youtube.com/@cienciaya',followers:'10.000 en YouTube',about:'Divulgación',videos:[{title:'El arcoíris',views:5000}]}:{found:false};
if(t.includes('Estudia a este creador'))return prof;if(t.includes('guionista'))return{title:'Cielo',hooks:[],titles:[],blocks:[{label:'Gancho',say:'El cielo no es azul.',show:''}],caption:'',tags:[],checks:[]};if(t.includes('editor de vídeo'))return{plan:{},summary:['ok'],unsupported:[]};throw{code:'upstream_error'}};window.claude={use:async n=>n==='sample'?sample:null}});
const over=async n=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desborda '+n),shot=n=>p.screenshot({path:TT+n+'.png',fullPage:true});
await p.goto('http://localhost:8132/');await p.waitForSelector('.meetf');await over('inicio');await shot('k0');
await p.click('nav >> text=Guiones');await p.waitForSelector('.meet');assert.equal(await p.locator('#g-niche').count(),0);await shot('k1');
// sin encontrar el canal se dice, y no se inventa nada
await p.click('nav >> text=Inicio');await p.fill('#h-link','@noexiste');await p.click('[data-a=uhome]');await p.waitForSelector('#u-files',{state:'attached'});assert.equal(await p.inputValue('#u-link'),'@noexiste');await shot('k2');await p.evaluate(()=>M.found=false);await p.click('[data-a=ulearn]');await p.waitForSelector('text=No he encontrado tu canal');await p.waitForSelector('text=Enséñame tu canal');assert.equal(await p.evaluate(()=>C.length),1);
// vídeos + captura + enlace
await p.evaluate(()=>M.found=true);await p.fill('#u-link','youtube.com/@cienciaya');await p.setInputFiles('#u-files',[TT+'es.mp4',TT+'f.png']);await p.waitForSelector('text=1 vídeo y 1 captura');await over('canal vacío');await p.click('[data-a=ulearn]');await p.waitForSelector('#st-watch');await p.screenshot({path:TT+'k3.png'});await over('progreso');
await p.waitForSelector('text=Ciencia Ya',{timeout:45000});await p.waitForSelector('.formula li >> nth=1');await over('canal');await shot('k4');assert.equal(await p.locator('.lead b').count(),0);
const c=await p.evaluate(()=>C.at(-1));assert.ok(/arco/i.test(c.t)&&c.t.includes('meteorol')&&c.t.includes('El arcoíris'),'voz y web');assert.equal(c.img,4);assert.ok(!c.keys.includes('webFetch'));
// se corrige a mano y no se pisa
await p.click('#u-fix summary');await p.fill('#g-tone','Con mucho humor');
// idea -> guion con mi voz
await p.click('[data-a=uidea] >> nth=0');await p.waitForSelector('.blocks');const g=await p.evaluate(()=>C.at(-1));assert.ok(g.t.includes('Por qué el cielo es azul')&&g.t.includes('Así habla en sus vídeos')&&g.t.includes('meteorol')&&g.t.includes('Con mucho humor')&&g.t.includes('60 segundos'),'guion con voz');
await p.reload();await p.click('nav >> text=Guiones');await p.waitForSelector('text=Escribo como tú hablas');await over('guiones');await shot('k5');assert.match(await p.textContent('#g-more summary'),/Shorts, 1 minuto/);
// estilo aprendido y elegido solo
await p.click('nav >> text=Inicio');await p.waitForSelector('.tiles');assert.equal(await p.locator('.meetf').count(),0);await p.click('[data-opts]');await p.setInputFiles('#pick',TT+'es.mp4');await p.waitForSelector('#instr');assert.equal(await p.locator('[name=style]:checked').inputValue(),'mi-canal');
// no es mi canal: se olvida lo de internet, pero no lo corregido
await p.click('nav >> text=Mi canal');await p.click('[data-a=unot]');await p.waitForSelector('h1:has-text("Así es tu canal")');assert.ok(!(await p.evaluate(()=>C.at(-1).t)).includes('Ciencia Ya'));assert.ok((await p.textContent('.me')).includes('Con mucho humor'));
await p.setViewportSize({width:1280,height:900});await over('pc');await shot('k6');await p.goto('http://localhost:8132/#inicio');
// cancelar a medias
await p.click('nav >> text=Mi canal');await p.click('summary:has-text("Añadir más")');await p.setInputFiles('#u-files',TT+'es.mp4');await p.click('[data-a=ulearn]');await p.waitForSelector('#st-watch.now');await p.click('[data-a=cancel]');await p.waitForSelector('.formula');
assert.deepEqual(errs,[]);console.log('CANAL OK');await b.close();s.close();
