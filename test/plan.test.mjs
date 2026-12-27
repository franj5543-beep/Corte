import test from 'node:test'; import assert from 'node:assert/strict'; import * as P from '../site/plan.js';
const rms=(d,sp)=>Float32Array.from({length:d/P.STEP},(_,i)=>sp.some(([a,b])=>i*P.STEP>=a&&i*P.STEP<b)?0.1:0.0005);
const an={duration:10,rms:rms(10,[[1,3],[5,8]])};
test('silencios sin comerse la voz',()=>{const k=P.keepRanges(P.cleanPlan({},10),an);assert.equal(k.length,2);assert.ok(k[0][0]<1&&k[0][1]>3&&k[1][0]<5&&k[1][1]>8)});
test('ruido constante no se corta',()=>assert.equal(P.speech(new Float32Array(500).fill(.1)).ranges.length,1));
test('plan basura queda válido',()=>{const p=P.cleanPlan({remove:[[9,2],['x',1],[-5,2],[1,3]],format:'zzz',subs:{size:99,color:'red',on:'si'},zoom:{times:[-1,4,900]},maxDur:null},10);assert.deepEqual(p.remove,[[0,3]]);assert.equal(p.format,'original');assert.equal(p.subs.size,2);assert.equal(p.subs.color,'#ffffff');assert.deepEqual(p.zoom.times,[4])});
test('proteger gana a quitar',()=>{const k=P.keepRanges(P.cleanPlan({silence:{on:false},remove:[[2,6]],protect:[[3,4]]},10),an);assert.deepEqual(k,[[0,2],[3,4],[6,10]])});
test('duración máxima',()=>assert.ok(Math.abs(P.total(P.keepRanges(P.cleanPlan({maxDur:2.5},10),an))-2.5)<1e-6));
test('subtítulos siguen los cortes',()=>{const l=P.outLines([{s:5,e:6,words:[{t:'a',s:5,e:5.5},{t:'b',s:5.5,e:6}]}],[[1,3],[5,8]]);assert.ok(Math.abs(l[0].s-2)<1e-6);assert.equal(P.outLines([{s:4,e:4.5,words:[{t:'x',s:4,e:4.5}]}],[[1,3],[5,8]]).length,0)});
test('editar una línea',()=>{const l=P.editLine({s:0,e:2,words:[{t:'a',s:0,e:2}]},'uno dos');assert.equal(l.words[1].s,1)});
test('órdenes locales',()=>{const p=P.localRules('Quita los silencios, hazlo vertical y con subtítulos grandes en amarillo').plan;assert.ok(p.silence.on&&p.subs.on&&p.subs.size>1);assert.equal(p.format,'9:16');assert.equal(p.subs.color,'#ffd400');
 const q=P.localRules('subtítulos más pequeños',p).plan;assert.ok(q.subs.size<p.subs.size);assert.equal(q.format,'9:16');assert.equal(P.localRules('sin subtítulos',p).plan.subs.on,false);assert.equal(P.localRules('quita los silencios y pon subtítulos').plan.subs.on,true);assert.equal(P.localRules('no cortes los silencios').plan.silence.on,false)});
test('tamaños pares',()=>{assert.deepEqual(P.outSize(1920,1080,'9:16'),[1080,1920]);assert.deepEqual(P.outSize(3840,2160,'original'),[1920,1080])});
test('el corte se ajusta al silencio',()=>assert.ok(P.snap(an.rms,2.9)>2.98));
test('muletillas y repeticiones',()=>assert.deepEqual(P.fillers([{t:'Hola',s:0,e:.5},{t:'ehh,',s:.6,e:1},{t:'vamos',s:1,e:1.4},{t:'vamos',s:1.5,e:2},{t:'muy',s:2,e:2.2},{t:'muy',s:2.2,e:2.4}]),[[.6,1.5]]));
test('la última palabra no se pierde',()=>assert.equal(P.outLines([{s:7.9,e:9,words:[{t:'fin.',s:7.9,e:9}]}],[[5,8.1]]).length,1));
test('plataformas y formatos',()=>{const f=t=>{const p=P.localRules(t).plan;return p.format+' '+p.platform};assert.equal(f('hazlo para TikTok'),'9:16 tiktok');assert.equal(f('para instagram'),'4:5 feed');assert.equal(f('para un reel de instagram'),'9:16 reel');assert.equal(f('para youtube'),'16:9 youtube');assert.equal(f('youtube shorts'),'9:16 shorts');assert.equal(f('en 4:4'),'1:1 ');assert.equal(f('en 3:4'),'3:4 ');for(const k in P.FORMATS){const[w,h]=P.outSize(1920,1080,k);assert.ok(w%2===0&&h%2===0&&w<=1920&&h<=1920,k)}});
test('partes quietas fuera, salvo si se habla',()=>{const m=[...Array(6).fill(.05),...Array(10).fill(0),...Array(4).fill(.05)];const p=P.cleanPlan({silence:{on:false},still:{on:true,max:1}},10);assert.deepEqual(P.keepRanges(p,{duration:10,motion:m,mstep:.5}),[[0,4],[8,10]]);assert.ok(P.total(P.keepRanges(p,{...an,motion:m,mstep:.5}))>8)});
test('tipos de vídeo válidos',()=>{for(const k of P.KINDS)P.cleanPlan(k.plan||{},60)});
test('sin transiciones se entiende',()=>{assert.equal(P.localRules('sin transiciones').plan.trans,'ninguna');assert.equal(P.localRules('con transiciones').plan.trans,'flash');assert.equal(P.localRules('mejora la calidad').plan.color.warm,0)});
test('tramo, planos de apoyo, clips y srt', () => {
  const an = { duration: 120, rms: Float32Array.from({ length: 6000 }, (_, i) => { const t = i * .02; return t % 5 > 4 ? .0004 : (t > 60 && t < 80 ? .3 : .05); }) };
  const p = P.cleanPlan({ range: [20, 50], silence: { on: true, max: .3 }, ins: [{ id: 'a', at: 24.5, dur: 2 }, { id: 3 }], fit: 'dividida', cam: { x: .9, y: .9, w: .3, h: .3 } }, 120), k = P.keepRanges(p, an);
  assert.ok(k[0][0] >= 20 && k.at(-1)[1] <= 50); assert.equal(p.ins.length, 1); assert.ok(p.cam.x <= .7 + 1e-9);
  assert.ok(P.toOutNear(k, 0) === 0 && Math.abs(P.toSrc(k, P.toOutNear(k, 22)) - 22) < 1e-6);
  const c = P.localClips(an, [], 3, 10, 20); assert.ok(c.length >= 2 && c[0].end > 60 && c[0].start < 80); for (const a of c) for (const b of c) assert.ok(a === b || a.start >= b.end || a.end <= b.start);
  assert.match(P.srt([{ s: 0, e: 1.5, words: [{ t: 'Hola' }] }]), /00:00:00,000 --> 00:00:01,500\nHola/);
});

// voz de 40 s: frases de 3 s con pausas de 1 s
const HA=()=>{const rms=Array.from({length:2000},(_,i)=>(i*P.STEP)%4<3?.1:.0005),T=['hola a todos los del canal','hoy vengo a contaros una cosa','esto lo hago casi cada semana','mirad como queda la mesa','y luego lo pongo encima','nadie te cuenta este error','pues lo dejamos un rato','se queda bastante bien','asi que nada mas','hasta la semana que viene'];return{an:{duration:40,rms,loud:.1},words:T.flatMap((t,i)=>t.split(' ').map((w,j,a)=>({t:w,s:i*4+.05+j*2.8/a.length,e:i*4+.05+(j+1)*2.8/a.length})))}};
test('gancho: elige la frase con fuerza y no la primera',()=>{const {an,words}=HA(),pl=P.cleanPlan({hook:{on:true}},40);const at=P.pickHook(words,an,pl);assert.ok(Math.abs(at[0]-20)<.2&&at[1]<23.2,String(at));const q=P.cleanPlan({hook:{on:true,at}},40);assert.ok(P.total(P.hookRanges(q,an))>2.5);
 assert.equal(P.pickHook(words.filter(w=>!/nadie|error/.test(w.t)),an,pl),null);assert.deepEqual(P.hookRanges(P.cleanPlan({hook:{on:true,at},remove:[at]},40),an),[]);assert.deepEqual(P.hookRanges(P.cleanPlan({hook:{on:false,at}},40),an),[]);
 const m=P.cleanPlan({hook:{on:true,at},maxDur:15},40);assert.ok(Math.abs(P.total(P.keepRanges(m,an))+P.total(P.hookRanges(m,an))-15)<.1)});
test('palabras fuertes y órdenes',()=>{for(const t of ['Nunca','ERROR,','300','20%','¡Gratis!','secreto'])assert.ok(P.isKey(t),t);for(const t of ['mesa','de','hola'])assert.ok(!P.isKey(t),t);assert.equal(P.localRules('Quita el gancho del principio',P.cleanPlan({hook:{on:true,at:[1,4]}},40)).plan.hook.on,false);assert.equal(P.localRules('destaca las palabras clave').plan.subs.key,true);const l=P.outLines(P.makeLines([{t:'a',s:0,e:1,k:true}],4),[[0,2]]);assert.equal(l[0].words[0].k,true)});
