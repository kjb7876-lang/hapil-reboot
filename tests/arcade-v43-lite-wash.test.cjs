'use strict';
// 느린 폰(가벼운 화면): 먹그림 굽기를 그릴 크기에 맞춰 줄이고, 매 프레임 드는 캔버스 필터를 뺀다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

function inkWorld(){
  const draws=[];
  class Ctx{constructor(c){this.canvas=c;this.m={a:1,b:0,c:0,d:1,e:0,f:0};}
    drawImage(...a){draws.push({ctx:this,args:a});}
    getImageData(x,y,w,h){const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=128;d[i+3]=255;}return {data:d,width:w,height:h};}
    putImageData(){} getTransform(){return this.m;} setTransform(a,b,c,d,e,f){this.m={a,b,c,d,e,f};}
    save(){} restore(){} stroke(){} getLineDash(){return [];} setLineDash(){}
  }
  for(const k of ['fillStyle','strokeStyle','shadowColor','globalCompositeOperation','filter','globalAlpha','lineWidth'])Object.defineProperty(Ctx.prototype,k,{configurable:true,get(){return this['_'+k];},set(v){this['_'+k]=v;}});
  class Img{constructor(w,h,src){this.naturalWidth=this.width=w;this.naturalHeight=this.height=h;this.complete=true;this.src=src;}}
  const canvas=()=>{const c={width:0,height:0};c.getContext=()=>c._g||(c._g=new Ctx(c));return c;};
  const w={CanvasRenderingContext2D:Ctx,HTMLImageElement:Img,WeakMap,Math,location:{search:''},
    document:{createElement:canvas,documentElement:{classList:{add(){}}},getElementById:()=>null},requestAnimationFrame:null};
  w.window=w;vm.createContext(w);vm.runInContext(read('src/ink-v43.js'),w);
  return {w,Ink:w.HapilInk,Img,draws,screen:new Ctx(canvas())};
}

test('on a slow phone a big sprite sheet is washed at the size it is drawn, not at full size',()=>{
  const {Ink,Img,draws,screen}=inkWorld();Ink.setLite(true);
  const sheet=new Img(1776,260,'media/arcade-v43/arbelia@death.webp');
  screen.drawImage(sheet,222,0,222,260,0,0,60,70); // 70px tall on screen
  const used=draws.at(-1).args;
  assert.equal(used[0].width,888,'washed at half width (the floor)');assert.equal(used[0].height,130);
  assert.deepEqual(used.slice(1,5),[111,0,111,130],'the cell is cut from the smaller wash');
  assert.deepEqual(used.slice(5),[0,0,60,70],'and lands in the same place on screen');
});

test('a sprite washed small is washed again when it is drawn bigger, or when the normal screen comes back',()=>{
  const {Ink,Img,draws,screen}=inkWorld();Ink.setLite(true);
  const boss=new Img(600,300,'media/arcade-v43/boss.webp');
  screen.drawImage(boss,0,0,120,60);const small=draws.at(-1).args[0];assert.equal(small.height,150);
  screen.drawImage(boss,0,0,120,64);assert.equal(draws.at(-1).args[0],small,'a slightly bigger draw reuses the wash');
  screen.drawImage(boss,0,0,520,260);const big=draws.at(-1).args[0];assert.ok(big.height>small.height,'a much bigger draw washes again');
  Ink.setLite(false);screen.drawImage(boss,0,0,120,60);assert.equal(draws.at(-1).args[0].height,300,'normal screen uses full size');
});

test('small art, backgrounds and draws at natural size keep their full wash',()=>{
  const {Ink,Img,draws,screen}=inkWorld();Ink.setLite(true);
  const tiny=new Img(120,120,'media/arcade-v43/p1_horn.webp');screen.drawImage(tiny,0,0,20,20);assert.equal(draws.at(-1).args[0].width,120);
  const whole=new Img(800,400,'media/arcade-v43/m0_x.webp');screen.drawImage(whole,0,0);assert.equal(draws.at(-1).args[0].width,800);
  const bg=new Img(720,1280,'media/arcade-v43/bg-p1_castle.jpg');screen.drawImage(bg,0,0,90,160);assert.equal(draws.at(-1).args[0].width,480,'background wash keeps its own 480px size');
});

test('the light screen skips per-frame canvas filters on bosses and the story band',()=>{
  const app=read('src/arcade-app-v43.js');
  assert.match(app,/deep=!lite&&!b\.mid&&fno>=2&&'filter' in ctx/);
  assert.match(app,/else if\(bright&&s\.stage==='card'\)\{if\(lite\)ctx\.globalAlpha\*=LITE_ART_DIM;else if\('filter' in ctx\)ctx\.filter=BRIGHT_ART_DIM;\}/);
  assert.match(app,/Cut\.draw\(ctx,\{[^\n]*?\blite:lite,/); // 등장 띠는 12-25 부터 src/arcade-bosscut-v43.js 가 그린다
  const cut=read('src/arcade-bosscut-v43.js');
  assert.match(cut,/if\(!o\.lite&&'filter' in c\)c\.filter='grayscale\(1\) contrast\(1\.25\) brightness\(\.95\)'/);
  assert.equal(cut.match(/\.filter\s*=/g).length,1,'the entrance band sets a canvas filter in one guarded place');
});

test('the app no longer ships the second copy of the field music',()=>{
  assert.equal(fs.readFileSync(path.join(root,'media/music.mp3')).equals(fs.readFileSync(path.join(root,'media/bgm/field.mp3'))),true,'the old file is the same track');
  assert.doesNotMatch(read('tools/build-app-www.cjs'),/'media\/music\.mp3'/);
  assert.match(read('src/arcade-app-v43.js'),/new Audio\('media\/bgm\/field\.mp3'\)/);
  assert.doesNotMatch(read('src/arcade-music-v43.js'),/\.\.\/music\.mp3/);
});
