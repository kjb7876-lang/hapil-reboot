'use strict';
/* 손맛(12-24): 멈춤·느린 화면·흔들림·진동 표와 앱 연결, 음악이 물러나는 길. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const Impact=require('../src/arcade-impact-v43.js'),Audio=require('../src/audio-v37.js');
const APP=read('src/arcade-app-v43.js'),HTML=read('arcade.html');
const DT=1/60;
function spend(name,options){Impact.reset();const kick=Impact.hit(name,options||{});let ran=0,real=0,frozen=0;
 while(Impact.busy()&&real<10){const r=Impact.time(DT);assert(r>=0&&r<=DT+1e-9,'never faster than real time');if(r===0)frozen++;ran+=r;real+=DT;}
 return {kick,lost:real-ran,frozen,real};}

test('the heavier the moment, the longer the stop: a broken piece < calling a bomb < its last stroke < a phase < a hit < a mid-boss < a boss',()=>{
 const order=['piece','bomb','finish','phase','hurt','midBoss','boss'],got=order.map(n=>spend(n));
 for(let i=1;i<order.length;i++)assert(got[i].lost>got[i-1].lost,order[i]+' '+got[i].lost+' > '+order[i-1]+' '+got[i-1].lost);
 assert(got[0].lost<.05,'a broken piece costs under 3 frames');
 assert(got[4].lost>.15&&got[4].lost<.4,'a hit is felt but control returns quickly: '+got[4].lost);
 assert(got[6].lost<.8,'even the boss fall gives back control in under a second of lost time: '+got[6].lost);
 for(const n of Object.keys(Impact.TIERS)){const t=Impact.TIERS[n];assert(t.hold<=.2,n+' hold');assert(t.kick>=0&&t.kick<=16,n+' kick');assert(t.buzz.reduce((a,b)=>a+b,0)<=300,n+' buzz');}
});

test('small moments in a row do not make the field stutter, a heavier one still lands',()=>{
 Impact.reset();Impact.hit('piece',{});let stops=0,was=false;
 for(let f=0;f<60;f++){if(f%4===0)Impact.hit('piece',{});const r=Impact.time(DT);const held=r<DT*.5;if(held&&!was)stops++;was=held;}
 assert(stops<=3,'pieces broken every 4 frames stop the field at most 3 times a second: '+stops);
 Impact.reset();Impact.hit('piece',{});Impact.time(DT);Impact.hit('hurt',{});assert(Impact.held(),'a hit right after a broken piece still stops');
});

test('rhythm-laser sections keep the beat, and reduced motion never zooms',()=>{
 Impact.reset();const kick=Impact.hit('boss',{light:true});assert(kick>0);assert.equal(Impact.time(DT),DT);assert.equal(Impact.busy(),false);
 Impact.reset();Impact.hit('boss',{calm:true});for(let i=0;i<20;i++)Impact.time(DT);assert.equal(Impact.state().zoom,0);
 const el={style:{}};Impact.reset();Impact.hit('boss',{x:.5,y:.2});for(let i=0;i<8;i++)Impact.time(DT);Impact.place(el);assert.match(el.style.transform,/^scale\(1\.0\d+\)$/);
 while(Impact.busy())Impact.time(DT);Impact.place(el);assert.equal(el.style.transform,'','the field returns to its own size');
});

test('the shake pushes away from the blow once and dies out',()=>{
 Impact.reset();Impact.hit('hurt',{dx:0,dy:-1});const out={x:0,y:0};let last=99;
 for(let a=15;a>0;a--){Impact.shake(a,out);const m=Math.hypot(out.x,out.y);assert(m<=a*1.1,'within the old 0..16 scale');if(a===15)assert(out.y<0&&Math.abs(out.x)<Math.abs(out.y)*.2,'first push follows the blow');if(a<4)assert(m<=last+1,'fades');last=m;}
});

test('on a wide screen the field zooms inside its own frame, and lifting a finger reading leaves nothing behind',()=>{
 const el={style:{}};Impact.reset();Impact.hit('boss',{x:.5,y:.2});for(let i=0;i<8;i++)Impact.time(DT);Impact.place(el,true);
 const zoom=+el.style.transform.match(/^scale\(([\d.]+)\)$/)[1],cut=el.style.clipPath.match(/^inset\(([\d.]+)% ([\d.]+)% ([\d.]+)% ([\d.]+)%\)$/).slice(1).map(Number);
 assert(zoom>1.01);assert(cut.every(v=>v>=0));
 // 확대된 그림에서 잘라 낸 뒤 남는 크기가 원래 판과 같다(위아래, 양옆)
 assert(Math.abs(zoom*(1-(cut[0]+cut[2])/100)-1)<.002);assert(Math.abs(zoom*(1-(cut[1]+cut[3])/100)-1)<.002);
 Impact.flat(el);assert.equal(el.style.transform,'');assert.equal(el.style.clipPath,'');
 Impact.place(el,true);assert.match(el.style.clipPath,/^inset/);while(Impact.busy())Impact.time(DT);Impact.place(el,true);assert.equal(el.style.transform,'');assert.equal(el.style.clipPath,'');
 Impact.reset();Impact.hit('boss',{x:.5,y:.2});for(let i=0;i<8;i++)Impact.time(DT);const phone={style:{}};Impact.place(phone);assert.equal(phone.style.clipPath||'','','on a phone the picture may run past the field, there is no frame there');
 assert(/Impact\.place\(canvas,!compact\)/.test(APP));
});

/* 필살기 마지막 한 획: 판의 틱은 순간 멈춤으로 실제 시간보다 늦다. 획이 실제 시간으로 떨어지면 멈춤·진동보다 0.4초 먼저 떨어져 헛손질로 보인다 */
// wake: 큰 시계 바늘이 쓸고 간 자리의 마른 자국. 마지막 한 획이 아니므로 세지 않는다(마지막 획을 재는 잣대는 그대로다)
function strikes(hero,{lastPulse=true}={}){
 const seen=[],kit=new Proxy({ready:()=>true,finishReady:()=>true,finish:(g,name,x0,y0,x1,y1,o)=>{if(!o.wake)seen.push({name,head:o.head,x1,y1});return true;}},{get:(o,k)=>k in o?o[k]:()=>true});
 const ctx=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):k==='getTransform'?()=>[1,0,0,1,0,0]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
 const w={Image:class{constructor(){this.complete=true;this.naturalWidth=384;this.naturalHeight=512;}},document:{createElement:()=>({width:0,height:0,getContext:ctx})},HapilInk:{on:true,mono:2,raw(){}},HapilInkFx:kit,HapilArcadeHeroes:require('../src/arcade-heroes-v43.js'),HapilArcade:{clockState:()=>'normal',slowField:()=>[55,.3]}};w.window=w;
 vm.runInNewContext(read('src/hero-memory-v43.js'),w);const fx=w.HapilHeroFx,g=ctx();
 const s={hero,power:4,bombLevel:4,tick:1000,player:{x:180,y:550,invulnerableUntil:0},sn:0,sx:[],sy:[],svx:[],shoming:[],zaps:[],distorts:0,lastBomb:{hero,level:4,name:'x',x:180,y:550,targets:[180,190]},pulseInfo:null};
 const cut=hero==='memory'?'bolt':'slash';let t=10,left=null,first=null,pulsed=null,pulse=0,wait=0,done=null;fx.onEvent('bomb',s,t);
 for(let f=0;f<400;f++){t+=1/60;if(wait>0)wait--;else{s.tick++;const at=s.tick-1000;if(at>=30&&(at-30)%11===0&&pulse<(lastPulse?7:6)){pulse++;s.pulseInfo={index:pulse,targets:[180,190]};fx.onEvent('bombPulse',s,t);wait=pulse===7?12:5;if(pulse===7)pulsed=f;}}
  seen.length=0;fx.draw(g,s,t);const now=seen.find(o=>o.name===cut);if(now&&left===null)left={f,head:now.head,x:now.x1,y:now.y1};if(now&&now.head>=1&&first===null)first={f,tick:s.tick-1000,x:now.x1,y:now.y1};if(first&&!now&&done===null)done=f;}
 return {left,first,pulsed,done};}
test("a bomb's last stroke lands in the very frame its last pulse stops the field, however much time was lost before it",()=>{
 for(const hero of ['memory','seoha','seoha-b']){
  const a=strikes(hero);assert(a.first&&a.pulsed!==null,hero);assert.equal(a.first.f,a.pulsed,hero+' 획 '+a.first.f+' / 마지막 박자 '+a.pulsed);
  assert(a.left.f<a.first.f&&a.first.f-a.left.f<=4&&a.left.head<.6,hero+' 붓은 맞기 두세 프레임 전에 떠난다(원인이 결과보다 먼저): '+JSON.stringify(a.left));assert(Math.hypot(a.left.x-a.first.x,a.left.y-a.first.y)<1,hero+' 떠난 뒤 겨눈 자리가 튀지 않는다');
  assert(a.pulsed>96+20,hero+' 앞 박자들이 시간을 잡아먹은 판이어야 뜻이 있다: '+a.pulsed);assert(a.done-a.first.f>=30&&a.done-a.first.f<=45,hero+' 획은 반 초 남짓 보인다: '+(a.done-a.first.f));
  const b=strikes(hero,{lastPulse:false});assert(b.first&&b.first.tick===96,hero+' 마지막 박자가 오지 않아도(구간이 바뀐 때) 제 틱에 떨어진다: '+(b.first&&b.first.tick));
 }
 assert(/if\(!s\.bombPulse\)[^\n]*strikeHome\(s\)|strikeHome\(s\)[^\n]*if\(!s\.bombPulse\)/.test(APP)||/e==='bombPulse'[^\n]*strikeHome\(s\)/.test(APP),'the paper flash and the pushed boss come from the same event');
});

test('the app sends every big moment through the table and keeps the simulation at 60 Hz',()=>{
 for(const n of ['bigMob','bomb','finish','phase'])assert(APP.includes("bump('"+n+"'"),n);
 assert(/e==='bombPulse'\)\{[^\n]*if\(!s\.bombPulse\)bump\('finish'/.test(APP),'only the last pulse of a bomb stops the field');
 assert(APP.includes("bump(card&&card.mid?'midBoss':'boss'"));assert(APP.includes("bump(s.player.hp<=0?'fallen':'hurt'"));
 assert.equal((APP.match(/bump\('piece'/g)||[]).length,2,'broken pieces and broken risers');
 assert(/Impact&&!turbo&&!rushStage&&!drill\?Impact\.time\(elapsed\):elapsed;accumulator=Math\.min\(accumulator\+run,4\/60\)/.test(APP),'only the number of ticks per frame changes');
 assert(!/HapilImpact/.test(read('src/arcade-v43.js')),'the engine does not know about it');
 assert(HTML.indexOf('src/arcade-impact-v43.js')>0&&HTML.indexOf('src/arcade-impact-v43.js')<HTML.indexOf('src/arcade-app-v43.js'));
});

test('vibration has its own switch, shown only where a phone can really vibrate',()=>{
 assert(/id="setting-haptics-row" hidden/.test(HTML));assert(/show\('setting-haptics-row',canBuzz\(\)\)/.test(APP));
 assert(/BOOLEAN_SETTINGS=\[[^\]]*'haptics'/.test(APP));
 const had=Object.getOwnPropertyDescriptor(globalThis,'navigator');let calls=[];
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate:p=>{calls.push(p);return true;}}});
 try{assert.equal(Impact.buzz('hurt',false,1e6),false);assert.equal(calls.length,0);assert.equal(Impact.buzz('hurt',true,1e6),true);assert.equal(Impact.buzz('piece',true,1e6+20),false,'not on top of the last one');assert.equal(calls.length,1);}
 finally{if(had)Object.defineProperty(globalThis,'navigator',had);else delete globalThis.navigator;}
 assert(read('app/android/app/src/main/AndroidManifest.xml').includes('android.permission.VIBRATE'));
});

test('each big moment has its own sound, and every sound the app asks for exists',()=>{
 for(const [event,cue] of [['pieceBreak','crush'],['riserBreak','crush'],['extend','extend']])assert(new RegExp("e==='"+event+"'\\)\\{?play\\('"+cue+"'").test(APP),event+' -> '+cue);
 assert(APP.includes("play(s.player.hp<=0?'fallen':'hurt'"));assert(APP.includes("play(isSeoha(s.hero)?'bombBell':'bomb'"));assert(APP.includes("play(card&&card.mid?'bossBurst':'bossDown'"));
 assert(APP.includes("play(e==='cannonFire'?'cannon':'weaponThrow'"));
 const asked=new Set();for(const m of APP.matchAll(/\bplay\(((?:[^()]|\([^()]*\))*)\)/g))for(const q of m[1].replace(/===?'[^']*'/g,'').matchAll(/'([A-Za-z]\w*)'/g))asked.add(q[1]);
 for(const n of asked)assert(Audio.CUES[n],'unknown sound '+n);
 assert(asked.size>15);
});

test('menu buttons sound like the thing they do, and the keys they name exist',()=>{
 const stamp=APP.match(/STAMP_KEYS='([^']+)'/)[1],page=APP.match(/PAGE_KEYS='([^']+)'/)[1],made=read('src/arcade-hero-select-v43.js')+read('src/arcade-grove-v43.js')+HTML;
 for(const id of [...(stamp+','+page).matchAll(/#([a-z-]+)/g)].map(m=>m[1]))assert(made.includes("'"+id+"'")||made.includes('"'+id+'"'),'missing button '+id);
 assert(/if\(mode==='playing'\|\|!e\.isTrusted\)return/.test(APP),'never during a fight, never from scripts');
});

function music(){let now=0;const made=[];class FakeAudio{constructor(src){this.src=src;this.volume=0;this.muted=false;this.paused=true;this.currentTime=0;made.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}addEventListener(){}}
 const w={performance:{now:()=>now},Audio:FakeAudio,addEventListener(){},document:{hidden:false,addEventListener(){}},fetch:()=>Promise.resolve({ok:true,json:()=>Promise.resolve({tracks:{title:{file:'title.mp3',volume:.3},field:{file:'field.mp3',volume:.2},boss:{file:'boss.mp3',volume:.36}}})})};
 w.window=w;w.globalThis=w;vm.runInNewContext(read('src/arcade-music-v43.js'),w);return {M:w.HapilMusic,made,at:v=>{now=v;}};}
test('the music steps back for a big moment and comes back to exactly its own level',async()=>{
 const {M,made,at}=music();await new Promise(r=>setTimeout(r,5));const run={stage:'card',stageIndex:0,boss:{present:true}};
 at(0);M.update('playing',run,true);await new Promise(r=>setTimeout(r,5));M.update('playing',run,true);const full=made[0].volume;assert(full>.3);
 at(1000);M.dip(.75,.9,1.8);M.update('playing',run,true);assert(Math.abs(made[0].volume-full*.25)<1e-9);
 at(1500);M.dip(.35,.2,.7);at(1600);M.update('playing',run,true);assert(Math.abs(made[0].volume-full*.25)<1e-9,'a lighter request never lifts a deeper one');
 let last=0;for(let t=1900;t<=3700;t+=100){at(t);M.update('playing',run,true);assert(made[0].volume>=last-1e-9);last=made[0].volume;}
 at(3800);M.update('playing',run,true);assert.equal(made[0].volume,full);
 for(const n of ['hurt','bomb','phase','midBoss','boss','fallen']){const d=Impact.TIERS[n].dip;assert(d&&d[0]>0&&d[0]<.9&&d[1]+d[2]<=3,n);}
});

test('a shaken field shows no bare strip: the background reaches past every edge as far as a hit can push it',()=>{
 const body=/  var SHAKE_PAD=[\s\S]*?\n  function rollBackground\([\s\S]*?\n  \}\n/.exec(APP)[0],pad=+/SHAKE_PAD=(\d+)/.exec(body)[1],out={};let far=0;
 for(const [dx,dy] of [[0,1],[0,-1],[1,0],[.7,.7],[-.6,.8]]){Impact.reset();for(let a=16;a>0;a--){if(a===16)Impact.hit('boss',{dx,dy});Impact.shake(a,out);far=Math.max(far,Math.abs(out.x),Math.abs(out.y));}}
 assert(far>8&&far<=pad,'the strongest push is '+far);
 for(const scale of [1,1.5,2])for(const tall of [1280,947.3])for(const shift of [0,far,-far])for(let visual=0;visual<100;visual+=.77){
  const laid=[],img={width:360*scale,height:Math.round(tall*scale)+scale},ctx={drawImage(im,...n){laid.push(n.length===4?n:n.slice(4));}};
  new Function('scale','way','W','H','ctx','offsetX',body+';return rollBackground;')(scale,visual*14,360,640,ctx,shift)(img,tall); // way: 바닥이 흘러온 만큼(1초에 14칸)
  const cover=(x,w)=>{let y=-pad;for(const r of laid.filter(r=>r[0]<=x&&r[0]+r[2]>=x+w).sort((a,b)=>a[1]-b[1]))if(r[1]<=y+1e-6)y=Math.max(y,r[1]+r[3]);return y;};
  assert(cover(0,360)>=640+pad,'field '+[scale,tall,visual]);if(shift)assert(cover(shift>0?-shift:360,Math.abs(shift))>=640+pad,'side '+[scale,tall,visual,shift]);
 }
});

test('the push follows the stroke that landed, and the boss echo steps back while the last stroke is on the body',()=>{
 assert(APP.includes("aim=fall.finale&&Finale.aim();bump(card&&card.mid?'midBoss':'boss',dn.x,dn.y,aim?aim.x:0,aim?aim.y:-1)"));
 assert(APP.includes('HeroFx.strikeLevel?1-.9*HeroFx.strikeLevel():1'));
 assert(/if\(!struck&&visual>=hurtTop\)drawBulletsOver\(s\)/.test(APP),'a hero who was just hit stays on top for a moment');
});
