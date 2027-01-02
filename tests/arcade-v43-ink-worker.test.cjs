'use strict';
/* 12-22 모바일 최적화: 먹 화풍 굽기를 워커에서 돌린다(src/ink-v43.js HapilInk.prepare).
 * 워커 글은 주 스레드 함수(toInk·spritePx·paperPx·glowPx)를 글로 옮겨 만든다 → 바깥 이름을 새로 쓰면 워커 안에서만 깨진다.
 * 여기서는 브라우저 없이 ink-v43.js 를 띄워 워커 글을 받아 따로 돌려 보고, 결과가 주 스레드 굽기와 같은지 본다. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),vm=require('vm');
const SRC=fs.readFileSync(path.join(__dirname,'../src/ink-v43.js'),'utf8');

function pixels(w,h){const p=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){p[i*4]=(i*37)%256;p[i*4+1]=(i*91)%256;p[i*4+2]=(i*13)%256;p[i*4+3]=(i%5)?255:0;}return p;}
// 그리기 흉내: drawImage 는 원본 픽셀(src.data)을 그대로 깐다(크기 같을 때만 쓴다)
function fakeCanvas(w,h){
  const c={width:w,height:h,data:new Uint8ClampedArray(w*h*4)};
  c.getContext=()=>({drawImage(src){if(src&&src.data)c.data.set(src.data.subarray(0,c.data.length));},getImageData:()=>({data:new Uint8ClampedArray(c.data)}),putImageData(im){c.data.set(im.data);},
    setTransform(){},save(){},restore(){},translate(){},scale(){},fillRect(){},beginPath(){},arc(){},fill(){},stroke(){},createRadialGradient:()=>({addColorStop(){}})});
  c.transferToImageBitmap=()=>({width:c.width,height:c.height,data:new Uint8ClampedArray(c.data),close(){}});
  return c;
}
function loadInk(extra){
  let blobText=null;const posted=[];
  class Ctx2D{};for(const n of ['fillStyle','strokeStyle','shadowColor','globalCompositeOperation'])Object.defineProperty(Ctx2D.prototype,n,{configurable:true,get(){return this['_'+n];},set(v){this['_'+n]=v;}});
  Ctx2D.prototype.drawImage=function(src){if(this._c&&src&&src.data)this._c.data.set(src.data.subarray(0,this._c.data.length));};
  Ctx2D.prototype.stroke=function(){};
  const win={location:{search:''},CanvasRenderingContext2D:Ctx2D,CanvasGradient:function(){},HTMLImageElement:function(){},
    requestAnimationFrame:f=>0,document:{documentElement:{classList:{add(){}}},getElementById:()=>null,createElement:()=>{const c=fakeCanvas(1,1);const g=new Ctx2D();g._c=c;c.getContext=()=>Object.assign(g,{getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(c.width*c.height*4)}),putImageData(){}});return c;}},
    Blob:function(parts){blobText=parts.join('');},URL:{createObjectURL:()=>'blob:x'},
    Worker:function(){this.postMessage=m=>posted.push(m);},OffscreenCanvas:function(w,h){return fakeCanvas(w,h);},createImageBitmap:()=>Promise.resolve({})};
  Object.assign(win,extra);win.window=win;Object.assign(win,{WeakMap,Promise,Math,JSON,Object,Array,Uint8Array,Float32Array,Uint32Array,Uint8ClampedArray,String,Number});
  vm.runInNewContext(SRC,Object.assign(win,{URL:win.URL,Blob:win.Blob,Worker:win.Worker,OffscreenCanvas:win.OffscreenCanvas,createImageBitmap:win.createImageBitmap}));
  return {win,posted,blob:()=>blobText};
}
function runWorker(text,msg){
  const out=[];const ctx={postMessage:m=>out.push(m),OffscreenCanvas:function(w,h){return fakeCanvas(w,h);},Math,Uint8Array,Float32Array,Uint32Array,Uint8ClampedArray,JSON,String,fetch:()=>Promise.reject(new Error('no fetch'))};
  vm.runInNewContext(text,ctx);ctx.onmessage({data:msg});return out;
}

test('prepare builds a self-contained worker whose ink bake runs outside the page',async()=>{
  const {win,posted,blob}=loadInk();
  assert.equal(typeof win.HapilInk.prepare,'function');assert.equal(typeof win.HapilInk.alphaOf,'function');
  const img={complete:true,naturalWidth:6,naturalHeight:4,src:'http://x/media/arcade-v43/mob.webp'};
  const job=win.HapilInk.prepare(img);
  assert.ok(blob(),'worker source was created');
  assert.equal(posted.length,1);assert.equal(posted[0].kind,'sprite');assert.equal(posted[0].url,img.src);
  for(const kind of ['sprite','bg','glow']){
    const w=6,h=4,src={width:w,height:h,data:pixels(w,h),close(){}};
    const out=runWorker(blob(),{id:9,kind,w,h,seed:7,hero:false,bmp:src});
    assert.equal(out.length,1,kind);assert.ok(!out[0].err,kind+': '+out[0].err);
    assert.notDeepEqual(Array.from(out[0].bmp.data),Array.from(src.data),kind+' pixels were baked');
  }
  const a=runWorker(blob(),{id:3,kind:'alpha',w:6,h:4,bmp:{data:pixels(6,4),close(){}}});
  assert.equal(a[0].alpha.length,24);assert.equal(a[0].alpha[0],0);assert.equal(a[0].alpha[1],255);
  // 워커가 주소로 못 받으면(file:// 등) 다시 해 보라고 알린다 → 주 스레드가 풀어서 넘긴다
  const miss=[];const ctx={postMessage:m=>miss.push(m),OffscreenCanvas:function(w,h){return fakeCanvas(w,h);},Math,Uint8Array,Float32Array,Uint32Array,Uint8ClampedArray,JSON,String,fetch:()=>Promise.reject(new Error('blocked'))};
  vm.runInNewContext(blob(),ctx);ctx.onmessage({data:{id:5,kind:'sprite',w:2,h:2,url:'file:///x.webp'}});await new Promise(r=>setTimeout(r,10));
  assert.equal(miss.length,1);assert.equal(miss[0].retry,true);
  void job;
});

test('worker bake is repeatable and uses only names that exist inside a worker',()=>{
  // 워커 글은 주 스레드 굽기(washSprite·washGlow·washPaper)와 같은 함수 글이다: 같은 입력이면 같은 결과, 페이지 전용 이름은 없어야 한다
  const {win,blob}=loadInk();win.HapilInk.prepare({complete:true,naturalWidth:2,naturalHeight:2,src:'http://x/a.webp'});const text=blob();
  for(const kind of ['sprite','glow']){
    const w=8,h=6,src=pixels(w,h);
    const a=runWorker(text,{id:1,kind,w,h,hero:false,bmp:{data:src,close(){}}})[0].bmp.data;
    const b=runWorker(text,{id:2,kind,w,h,hero:false,bmp:{data:new Uint8ClampedArray(src),close(){}}})[0].bmp.data;
    assert.deepEqual(Array.from(a),Array.from(b),kind+' is deterministic');
  }
  assert.match(text,/function spritePx\(/);assert.match(text,/function paperPx\(/);assert.match(text,/function glowPx\(/);assert.match(text,/function toInk\(/);
  assert.doesNotMatch(text,/\brawDraw\b|\bdocument\b|\bglobal\./,'worker source touches page-only names');
});

test('a stalled or dead worker never blocks the pictures behind it (12-26)',async()=>{
  // 워커가 첫 그림에서 멈추면 줄 전체가 멈춰, 그 뒤 보스 그림이 게임 끝까지 얼룩으로만 보였다
  const timers=[];let made=0,killed=0;const sent=[];
  const {win}=loadInk({setTimeout:(f,ms)=>{timers.push({f,ms,on:true});return timers.length;},clearTimeout:i=>{if(timers[i-1])timers[i-1].on=false;},
    Worker:function(){const no=++made,self=this;this.terminate=()=>{killed++;};this.postMessage=m=>{sent.push({no,m,reply:d=>self.onmessage({data:{id:m.id,...d}})});};}});
  const fire=()=>{const t=timers.filter(q=>q.on).pop();assert.ok(t,'지킴이가 켜져 있다');t.on=false;t.f();},rest=()=>new Promise(r=>setImmediate(r));
  const pic=n=>({complete:true,naturalWidth:6,naturalHeight:4,src:'http://x/media/arcade-v43/'+n+'.webp'});
  const done=[],a=pic('a'),b=pic('b');win.HapilInk.prepare(a).then(()=>done.push('a'));win.HapilInk.prepare(b).then(()=>done.push('b'));
  assert.deepEqual(sent.map(q=>q.m.url),[a.src]);
  fire();await rest();await rest();
  assert.equal(killed,1);assert.equal(made,2);assert.equal(sent[1].m.url,b.src,'멈춘 그림 뒤의 그림이 새 워커로 간다');
  sent[1].reply({got:1});assert.equal(timers.filter(q=>q.on).pop().ms,30000,'받은 뒤에는 굽는 시간을 준다');
  sent[1].reply({err:'x'});await rest();await rest();assert.ok(done.includes('b'));
  assert.equal(sent[2].m.url,a.src);assert.ok(sent[2].m.bmp,'멈췄던 그림은 주 스레드가 풀어 다시 넘긴다');
  sent[0].reply({err:'late'});assert.ok(timers.some(q=>q.on),'옛 워커의 늦은 답은 지금 일을 건드리지 않는다');
  fire();await rest();await rest();assert.ok(done.includes('a'),'두 번 멈추면 그 그림은 예전처럼 처음 그릴 때 굽는다');
  // 거듭 죽으면 워커 없이 간다: 기다리던 그림도 모두 풀려난다
  const many=Array.from({length:6},(_,i)=>pic('m'+i));let freed=0;many.forEach(q=>win.HapilInk.prepare(q).then(()=>freed++));
  for(let i=0;i<8&&freed<6;i++){if(timers.some(q=>q.on))fire();await rest();await rest();}
  assert.equal(freed,6);
});

test('the pictures of the stage on screen are baked before older and later ones (12-26)',async()=>{
  const sent=[];let w;
  const {win}=loadInk({setTimeout:()=>1,clearTimeout:()=>{},Worker:function(){w=this;this.terminate=()=>{};this.postMessage=m=>sent.push(m);}});
  const pic=n=>({complete:true,naturalWidth:6,naturalHeight:4,src:'http://x/media/arcade-v43/'+n+'.webp'}),I=win.HapilInk;
  const p=Object.fromEntries(['first','old','shared','next','prop','mob','boss'].map(n=>[n,pic(n)]));
  I.prepare(p.first,2);I.prepare(p.old,2);I.prepare(p.shared,2);
  I.settle();I.prepare(p.shared,2);            // 스테이지가 바뀌었고 shared 는 이번에도 쓴다
  I.prepare(p.next,8);I.prepare(p.prop);I.prepare(p.mob,2);I.prepare(p.boss,1);
  for(let i=0;i<7;i++)w.onmessage({data:{id:sent[i].id,err:'x'}});
  assert.deepEqual(sent.map(m=>m.url.match(/([a-z]+)\.webp/)[1]),['first','boss','shared','mob','prop','next','old']);
  assert.equal(I.queue().waiting,0);
});
test('길을 이은 바닥 사본도 배경으로 알아본다(인물처럼 구우면 바닥이 새까매진다)',()=>{
  const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8'),ink=fs.readFileSync(path.join(root,'src/ink-v43.js'),'utf8');
  const scenes=Object.keys(Function('return '+app.match(/var OPEN_FLOORS=(\{[^}]+\})/)[1])()),part=app.match(/'(media\/arcade-v43-ink\/floors\/[^']*)'\+key\.slice\(8\)\+'\.webp'/)[1],rule=new RegExp(ink.match(/var bg=\/(.+?)\/\.test\(img\.src\)/)[1]);
  assert.ok(scenes.length>=4);for(const n of scenes){const file=part+n+'.webp';assert.ok(fs.existsSync(path.join(root,file)),file);assert.match('https://x/'+file,rule);}
});
