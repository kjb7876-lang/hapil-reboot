'use strict';
// 큰 공격의 붉은 예고는 보스 몸 아래 깔리고(두 번에 나눠 그린다), 보스는 한 방에 맞춰 몸짓을 한다
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {begin,raster,N,E,scene,prepare}=require('./helpers/early-panels.cjs');
test.before(()=>prepare([E.specs[18].theme,E.specs[529].theme]));
const same=(a,b)=>{let worst=0;for(let i=0;i<a.length;i++)worst=Math.max(worst,Math.abs(a[i]-b[i]));return worst;};

test('the red warning can be laid first and the rest later without changing the picture',()=>{
  const s=begin(18,'normal',180,560),start=s.tick-N.inspect(s).local,warn=N.inspect(s).timing[0],now=s.tick;
  for(const t of [0,30,warn-2,warn+4]){
    s.tick=start+t;
    const whole=raster(c=>N.paint(c,s),1,'show'),split=raster(c=>{N.paint(c,s,'floor');N.paint(c,s,'over');},1,'show');
    assert.ok(same(whole,split)<=1,'틱 '+t);
    const floor=raster(c=>{N.paint(c,s,'floor');},1,'ink'),ink=raster(c=>N.paint(c,s,'over'),1,'ink');
    assert.equal(floor.reduce((a,v)=>a+v,0),0,'예고만 그릴 때는 맞는 먹이 없다');
    assert.equal(same(ink,raster(c=>N.paint(c,s),1,'ink')),0,'맞는 먹은 나눠 그려도 같다');
  }
  s.tick=now;
});
test('the boss is told exactly when each strike lands',()=>{
  const {e}=scene(529,'normal',90),first=Math.min(...e.plan.strikes.map(k=>k.T));
  assert.deepEqual(E.cue(e,e.start+first-10),{wait:10,gone:Infinity});
  assert.equal(E.cue(e,e.start+first).gone,0);assert.equal(E.cue(e,e.start+first+3).gone,3);
});
test('the gesture moves only the drawing and rests in the reduced-motion setting',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../src/arcade-app-v43.js'),'utf8'),at=src.indexOf('function bossCall('),body=src.slice(at,src.indexOf('\n  }\n',at)+4);
  const make=(calmMotion,c)=>Function('calmMotion','Phase2','CALL_RISE','return '+body.replace('function bossCall','function'))(calmMotion,{cue:()=>c},40);
  const s={stage:'card',boss:{x:1,y:2}},copy=JSON.stringify(s);
  assert.equal(make(true,{wait:5,gone:Infinity})(s),null);assert.equal(make(false,null)(s),null);
  let last=null;for(let t=-60;t<40;t++){const q=make(false,t<0?{wait:-t,gone:Infinity}:{wait:Infinity,gone:t})(s);
    assert.ok(Math.abs(q.dy)<=12&&Math.abs(q.sy-1)<.07);if(last!==null)assert.ok(Math.abs(q.dy-last)<9,'튀지 않는다 '+t);last=q.dy;}
  assert.ok(Math.abs(last)<.6);assert.equal(JSON.stringify(s),copy);
});
