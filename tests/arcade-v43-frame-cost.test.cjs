'use strict';
// 렉 개선(12-31): 큰 그림판을 통째로 올리지 않기, 고른 프레임 간격, 채색 단계 미리 칠하기. docs/v43/frame-cost.md
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {createCanvas}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('frames of a 60 Hz screen that jitter by a fraction of a millisecond advance the game exactly one tick each, and the clock does not drift',()=>{
  const app=read('src/arcade-app-v43.js'),from=app.indexOf('  var PACE='),to=app.indexOf('  function frame(stamp){');assert(from>0&&to>from);
  const make=()=>new Function(app.slice(from,to)+';return pace;')();
  const play=(pace,hz)=>{let acc=0,empty=0,twice=0,ticks=0,last=0,t=0;for(let i=1;i<=3600;i++){t=Math.round(i*1e4/hz)/10+((i*7919%13)-6)*.03;acc=Math.min(acc+pace((t-last)/1000),4/60);last=t;let n=0;while(acc>=1/60&&n<4){acc-=1/60;n++;}ticks+=n;if(!n)empty++;if(n>1)twice++;}return {empty,twice,drift:Math.abs(ticks-t*.06)};};
  assert(play(x=>x,60).empty>100,'without pacing hundreds of frames a minute stand still');
  for(const hz of [60,59.94,60.05]){const r=play(make(),hz);assert(r.empty<=4&&r.twice<=4,hz+' '+JSON.stringify(r));assert(r.drift<2,hz+' '+r.drift);}
  const odd=make();assert.equal(odd(.0111),.0111,'other rates pass through');assert.equal(odd(.1),.1);
});

function world(){ // 진짜 픽셀 캔버스 위에 ink-v43.js 를 올린다
  const probe=createCanvas(2,2).getContext('2d'),Ctx=probe.constructor;class Img{}
  const seen=[],make=()=>{const c=createCanvas(1,1);c.made=true;return c;};
  const draw=Ctx.prototype.drawImage;Ctx.prototype.drawImage=function(...a){seen.push([this.canvas,a]);return draw.apply(this,a);};
  const w={CanvasRenderingContext2D:Ctx,HTMLImageElement:Img,WeakMap,Map,Math,location:{search:''},document:{createElement:make,documentElement:{classList:{add(){}}},getElementById:()=>null},requestAnimationFrame:null};
  w.window=w;const own=Object.getOwnPropertyDescriptors(Ctx.prototype);vm.createContext(w);vm.runInContext(read('src/ink-v43.js'),w);
  return {w,seen,done(){for(const k of ['drawImage','stroke','fillStyle','strokeStyle','shadowColor','globalCompositeOperation'])if(own[k])Object.defineProperty(Ctx.prototype,k,own[k]);Ctx.prototype.drawImage=draw;}};
}
test('one cell of a big sheet is drawn from a small copy of that cell, with exactly the same pixels',()=>{
  const {w,seen,done}=world();try{
    w.HapilInk.raw(1);const sheet=createCanvas(1024,760),g=sheet.getContext('2d');for(let i=0;i<300;i++){g.fillStyle='rgba('+i*37%256+','+i*91%256+','+i*53%256+',.7)';g.fillRect(i*67%1000,i*131%740,40,30);}
    sheet.inkAtlas=[[100,60,200,180]];
    const shot=()=>{const c=createCanvas(120,120),d=c.getContext('2d');d.drawImage(sheet,100,60,200,180,5,7,90,81);d.drawImage(sheet,100,60,111.5,180,60,60,40,50);return Buffer.from(d.getImageData(0,0,120,120).data);};
    const first=shot(),cells=w.HapilInk.cuts().cells;assert.equal(cells,0,'the first uses come from the sheet');
    shot();seen.length=0;const later=shot();assert.equal(w.HapilInk.cuts().cells,1);
    assert(seen.every(([,a])=>a[0].width<=200),'the sheet itself is no longer touched');assert(first.equals(later));
    const plain=createCanvas(1024,760);seen.length=0;const d=createCanvas(20,20).getContext('2d');for(let i=0;i<5;i++)d.drawImage(plain,0,0,20,20,0,0,20,20);assert(seen.every(([,a])=>a[0]===plain),'a canvas that may change is always read afresh');
  }finally{done();}
});

test('the next colour level is painted ahead of time, a little per frame, and nothing in play computes a whole map at once',()=>{
  const hue=read('src/ink-hue-v43.js');
  assert.match(hue,/if\(view\.idle\)prepare\(view\)/);assert.match(hue,/clock\(\)-t<1/);
  const app=read('src/arcade-app-v43.js');assert.match(app,/hueSeen\.idle=mode==='playing'/);
});
