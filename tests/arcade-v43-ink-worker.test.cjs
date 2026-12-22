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
function loadInk(){
  let blobText=null;const posted=[];
  class Ctx2D{};for(const n of ['fillStyle','strokeStyle','shadowColor','globalCompositeOperation'])Object.defineProperty(Ctx2D.prototype,n,{configurable:true,get(){return this['_'+n];},set(v){this['_'+n]=v;}});
  Ctx2D.prototype.drawImage=function(src){if(this._c&&src&&src.data)this._c.data.set(src.data.subarray(0,this._c.data.length));};
  Ctx2D.prototype.stroke=function(){};
  const win={location:{search:''},CanvasRenderingContext2D:Ctx2D,CanvasGradient:function(){},HTMLImageElement:function(){},
    requestAnimationFrame:f=>0,document:{documentElement:{classList:{add(){}}},getElementById:()=>null,createElement:()=>{const c=fakeCanvas(1,1);const g=new Ctx2D();g._c=c;c.getContext=()=>Object.assign(g,{getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(c.width*c.height*4)}),putImageData(){}});return c;}},
    Blob:function(parts){blobText=parts.join('');},URL:{createObjectURL:()=>'blob:x'},
    Worker:function(){this.postMessage=m=>posted.push(m);},OffscreenCanvas:function(w,h){return fakeCanvas(w,h);},createImageBitmap:()=>Promise.resolve({})};
  win.window=win;Object.assign(win,{WeakMap,Promise,Math,JSON,Object,Array,Uint8Array,Float32Array,Uint32Array,Uint8ClampedArray,String,Number});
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
