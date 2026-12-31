'use strict';
// 보스 아랫몸은 발치 먹구름에 녹아든다(사용자 11-16 "보스가 구름에 반짤린 그낌이아니라 녹아든 느낌이 들도록").
// 몸을 따로 그린 뒤 아래쪽을 번진 먹 가장자리로 지우고(destination-out), 구름을 한 겹 더 몸 앞에 얹는다. 곧은 자르기(clip)는 쓰지 않는다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'src/ink-v43.js'),'utf8'),app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8');
function inkWorld(){
  const ops=[];function Ctx(){}
  ['fillStyle','strokeStyle','shadowColor','globalAlpha','filter'].forEach(n=>Object.defineProperty(Ctx.prototype,n,{configurable:true,get(){return this['_'+n];},set(v){this['_'+n]=v;}}));
  Object.defineProperty(Ctx.prototype,'globalCompositeOperation',{configurable:true,get(){return this._gco||'source-over';},set(v){this._gco=v;}});
  ['stroke','fill','fillRect','save','restore','setLineDash','getLineDash','translate','scale','rotate','beginPath','ellipse','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','arc','clip','rect','clearRect','setTransform'].forEach(n=>{Ctx.prototype[n]=function(){return [];};});
  Ctx.prototype.drawImage=function(){ops.push(this.globalCompositeOperation);};
  Ctx.prototype.createLinearGradient=Ctx.prototype.createRadialGradient=function(){return {addColorStop(){}};};
  Ctx.prototype.getImageData=function(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};};Ctx.prototype.putImageData=function(){};
  function Grad(){}Grad.prototype.addColorStop=function(){};
  const win={location:{search:''},CanvasRenderingContext2D:Ctx,CanvasGradient:Grad,Image:function(){},document:{documentElement:{classList:{add(){}}},createElement(){return {width:0,height:0,getContext(){return new Ctx();}};}}};
  win.window=win;vm.runInNewContext(src,win);return {win,ctx:new Ctx(),ops};
}
test('the ink module offers a melt that erases the lower body with a wash-edged mask',()=>{
  const {win,ctx,ops}=inkWorld();
  assert.equal(typeof win.HapilInk.melt,'function','HapilInk.melt');
  win.HapilInk.melt(ctx,195,120,150,1.2);
  assert(ops.includes('destination-out'),'melt erases with destination-out, got '+ops.join(','));
});
test('the boss body is drawn on its own layer and melted before the foot cloud',()=>{
  const m=/function drawBoss\(s\)\{([\s\S]*?)\n  \}/.exec(app);assert(m,'drawBoss');
  assert.match(m[1],/meltBegin\(/,'drawBoss draws the body on its own layer');
  const e=/function meltEnd\([^)]*\)\{([\s\S]*?)\n  \}/.exec(app);assert(e&&/Ink\.melt\(/.test(e[1]),'meltEnd melts the lower body');
  const melt=m[1].indexOf('meltEnd('),cloud=m[1].indexOf('Ink.footCloud(');
  assert(melt>=0&&cloud>melt,'melt comes before the cloud');
  assert.match(m[1],/Ink\.footVeil\(/,'a thinner cloud layer drifts in front of the lower body');
});
test('the translucent redraw over bullets melts too, with no straight clip',()=>{
  const m=/function drawBossOver\(s\)\{([\s\S]*?)\n  \}/.exec(app);assert(m,'drawBossOver');
  assert.doesNotMatch(m[1],/ctx\.clip\(\)/,'no hard rectangular clip');
  assert.match(m[1],/meltBegin\([\s\S]*meltEnd\(/,'the redraw melts the same way');
});
// 보스 사망도 수묵화풍(사용자 11-16 "보스 사망연출도 수묵화풍으로 연출부탁"): 몸이 먹빛으로 물들고 아래부터 녹아 사라지며, 한지에 먹이 번진다.
test('a felled boss turns to ink and seeps away instead of tumbling as a picture',()=>{
  const m=/function inkFall\(s,k\)\{([\s\S]*?)\n  \}/.exec(app);assert(m,'inkFall');
  assert.match(m[1],/source-atop/,'the body is soaked with ink');
  assert.match(m[1],/Ink\.melt\(/,'the body melts away from below');
  assert.match(m[1],/stainSprite/,'an ink stain spreads on the paper');
  assert.doesNotMatch(m[1],/\.arc\(/,'no circles or rings');
  assert.match(app,/if\(Ink&&Ink\.melt&&inkFall\(s,k\)\)return;/,'ink mode uses the ink fall');
});
test('the falling boss keeps its own picture even when the next stage releases it',()=>{
  assert.match(app,/bossArt\.art===art&&bossArt\.keep\[art\+m\]/,'fall borrows the held art of the defeated form');
  assert.match(app,/function lendFall\(\)\{[^\n]*if\(!images\[key\]\)\{images\[key\]=fall\.keep\[key\];lent\.push\(key\);\}/,'only missing pictures are borrowed');
  assert.match(app,/function returnFall\(lent\)\{for\(var i=0;i<lent\.length;i\+\+\)delete images\[lent\[i\]\];\}/);
  assert.equal((app.match(/=lendFall\(\);\s*try\{/g)||[]).length,(app.match(/finally\{returnFall\(lent\);\}/g)||[]).length,'the borrowed art is handed back after every drawing, even when drawing throws');
});
// 남은 지적 개선(사용자 11-16 "녹는 경계가 … 가로 띠처럼 … 흰 섬광이 조금 과합니다 … 하트가 사라지는 몸 한가운데에 겹칩니다 /개선").
test('the melt edge rises and falls within one body width and is mottled, not a straight band',()=>{
  assert.match(src,/function nz2\(u,v\)/,'2D mottling inside the band');
  assert.match(src,/tongue=/,'ink tongues reach up into the body');
  assert.match(src,/MELT=\{w:384/,'a finer mask so the edge varies across one boss');
});
test('ink mode softens the white flash when a boss falls',()=>{
  assert.match(app,/flash=fall\.finale\?0:Ink\?\.18:\.8;/,'and no flash at all on top of the paper still of the finale');
});
test('hearts from a felled boss spring from below the foot cloud, not from the body centre',()=>{
  const eng=fs.readFileSync(path.join(root,'src/arcade-v43.js'),'utf8');
  assert.match(eng,/var DROP_BELOW=\d\d;/);
  assert.match(eng,/dropItem\(s,dropAt\(b\.actor,i,nd,b\.x,b\.y,0\),dropAt\(b\.actor,i,nd,b\.x,b\.y,1\)/,'hearts use a per-boss scatter');
});
// 2차 개선(사용자 11-16 "남은 지적 개선"): 하트는 보스마다 다른 흩뿌림, 먹 혀는 제각각 줄기, 발치 앞 구름은 보스마다 다른 덩이.
test('hearts scatter differently per boss and never sit as the same ring',()=>{
  const eng=fs.readFileSync(path.join(root,'src/arcade-v43.js'),'utf8');const m=/function dropAt\([^)]*\)\{[\s\S]*?\n/.exec(eng);assert(m,'dropAt');
  const dropAt=new Function('DROP_BELOW','return '+eng.slice(eng.indexOf('function dropAt'),eng.indexOf('return axis')).replace(/^function dropAt/,'function')+'return axis?by+DROP_BELOW-14+r(i*2+7)*30:bx+lean+(i-(n-1)/2)*(24+r(31)*14)+(r(i*2+3)-.5)*14;}')(68);
  const layout=a=>[0,1,2,3].map(i=>[Math.round(dropAt(a,i,4,180,150,0)),Math.round(dropAt(a,i,4,180,150,1))].join(',')).join(' ');
  assert.notEqual(layout('balrog'),layout('violet'));assert.notEqual(layout('violet'),layout('asmodeus'));
  for(const a of ['balrog','violet','asmodeus','lucifer'])for(let i=0;i<4;i++){const y=dropAt(a,i,4,180,150,1);assert(y>=150+50&&y<=150+90,'heart stays in the foot cloud: '+y);}
});
test('ink tongues are a handful of uneven strokes, not an even comb',()=>{
  assert.match(src,/function spikes\(L,u,lean\)/);assert.doesNotMatch(src,/tongue=Math\.pow\(nz\(C/);
  assert.match(app,/Ink\.footVeil\(ctx,bx,fy,tall,visual,(?:wet\?\.4:)?1,hash\(b\.actor\)\)/,'front cloud puffs differ per boss');
});

/* 판 전체가 한지 빛으로 비는 순간(보스 격파)에는 가장자리 먹 번짐을 걷는다: 어두운 테가 남으면 밝아진 여백과 만나는 자리에 가로줄이 선다 */
test('the dark paper rim steps back for a bright moment and returns by itself the next frame',()=>{
  const body=/  function finish\(\)\{[\s\S]*?\n  \}/.exec(src)[0],make=new Function('sheet','fiber','rawDraw','canvas','rim','overOf','var glaze=null,slow=false,still=false,hold=0;'+body+';return {finish:finish,rim:function(){return rim;}};');
  const run=(v,over)=>{const laid=[],q={save(){},restore(){},setTransform(){}};
    const m=make('rim','plain',function(im){laid.push([im,this.globalAlpha,this.globalCompositeOperation]);},{width:9,height:16,getContext:()=>q},v,over||(im=>im));m.finish();return {laid,after:m.rim()};};
  assert.deepEqual(run(1),{laid:[['rim',1,'multiply']],after:1},'평소에는 한 번만 곱한다');
  assert.deepEqual(run(0),{laid:[['plain',1,'multiply']],after:1},'밝은 순간에는 결만, 다음 프레임에는 저절로 돌아온다');
  assert.deepEqual(run(.25),{laid:[['rim',.25,'multiply'],['plain',.75,'multiply']],after:1});
  // 12-31: 미리 옮겨 둔 한지는 곱하지 않고 그냥 얹는다(곱하기는 화면을 되읽게 해 휴대폰에서 느리다). 못 옮기면 위처럼 예전 길로 곱한다.
  assert.deepEqual(run(.25,im=>im+'-over'),{laid:[['rim-over',.25,'source-over'],['plain-over',.75,'source-over']],after:1});
  const {win}=inkWorld();assert.equal(typeof win.HapilInk.rim,'function');assert.equal(typeof win.HapilInk.sheet,'function');
  assert.match(app,/if\(rim<1&&Ink&&Ink\.rim\)Ink\.rim\(rim\)/,'the app asks for it only while the field is lit');
});
