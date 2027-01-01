'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const C=require('../src/ink-crack-v43.js');
test('the page cracks from where the boss stood, never off the board and never down to where the hero stands',()=>{
  for(let id=1;id<=52;id++)for(const [x,y] of [[180,150],[60,120],[300,165]]){
    const L=C.plan(id,x,y);assert(L.length>=7);
    for(const l of L)for(const p of l){const px=x+p[0],py=y+p[1];assert(px-C.DRIFT_X>0&&px+C.DRIFT_X<360&&py>0&&py<=C.LOW,`${id}: ${px},${py}`);}
  }
});
test('the same stage cracks the same way, and no stage shares its cracks with the next',()=>{
  const a=JSON.stringify(C.plan(9,180,150)),b=JSON.stringify(C.plan(9,180,150)),c=JSON.stringify(C.plan(10,180,150));assert.equal(a,b);assert.notEqual(a,c);
});
test('cracks belong to the last phase of a main boss only, lie under warnings and bullets, and are off in the light mode',()=>{
  const app=read('src/arcade-app-v43.js'),page=read('arcade.html');
  assert.match(app,/function crackLevel\(s\)\{[^}]*b\.mid[^}]*!Arcade\.finalPhase\(s\)\)return 0;/);assert.match(app,/function drawCrack\(s,elapsed\)\{\s*if\(!Crack\|\|!Ink\|\|lite\)return;/);
  assert(app.indexOf('drawCrack(s,elapsed);if(Cues)Cues.drawUnder')>0);assert(page.indexOf('src/ink-crack-v43.js?v=')>0&&page.indexOf('src/ink-crack-v43.js?v=')<page.indexOf('src/arcade-app-v43.js?v='));
});
test('a crack step repaints one small picture at most once a frame and melts away when the boss falls',()=>{
  let paints=0;const g=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='clearRect'?()=>{paints++;}:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
  global.document={createElement:()=>({width:0,height:0,getContext:()=>g})};C.reset();
  for(let i=0;i<10;i++)C.step(.5,180,150,3,1/60,null);assert.equal(paints,10);for(let i=0;i<200;i++)C.step(.5,180,150,3,1/60,null);assert(paints<=12,'it rests while nothing grows');
  for(let i=0;i<60;i++)C.step(0,180,150,3,1/60,null);assert.equal(C.state().key,'');delete global.document;
});
