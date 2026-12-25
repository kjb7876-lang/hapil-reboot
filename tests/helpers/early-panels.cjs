'use strict';
/* 큰 조각 공격(2~9스테이지 src/arcade-phase2-early-v43.js, 11~25스테이지 src/arcade-phase2-late-v43.js, 27~38스테이지 src/arcade-phase2-far-v43.js, 40스테이지부터 src/arcade-phase2-last-v43.js)을 노드에서 진짜 그림으로 돌려 보는 도구와, 스테이지마다 되풀이하는 검사.
   판정은 화면에 그린 먹 그대로다 → 먹만 그린 판(ink)과 화면에 보이는 판(show)을 따로 떠서 견준다. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),hash=require('node:crypto');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const A=require('../../src/arcade-v43.js'),N=require('../../src/arcade-phase2-native-v43.js'),Source=require('../../src/arcade-phase2-source-ink-v43.js');
const ART={...require('../../src/arcade-phase2-early-art-v43.js'),...require('../../src/arcade-phase2-late-art-v43.js'),...require('../../src/arcade-phase2-far-art-v43.js'),...require('../../src/arcade-phase2-last-art-v43.js'),...require('../../src/arcade-phase2-rest-art-v43.js')},E=require('../../src/arcade-phase2-early-v43.js')(A,{source:Source,more:[require('../../src/arcade-phase2-late-v43.js'),require('../../src/arcade-phase2-far-v43.js'),require('../../src/arcade-phase2-last-v43.js'),require('../../src/arcade-phase2-rest-v43.js')]});
const ROOT=path.join(__dirname,'../..'),W=A.WIDTH,H=A.HEIGHT,TIERS=['gentle','normal','hell'];
const atlases=new Map();

async function prepare(themes){ // themes: 쓸 그림만(없으면 모두)
 for(const d of Object.values(ART)){
  if(atlases.has(d.theme)||themes&&!themes.includes(d.theme))continue;
  const image=await loadImage(fs.readFileSync(path.join(ROOT,d.path))),g=createCanvas(image.width,image.height).getContext('2d');g.drawImage(image,0,0);
  const a=g.getImageData(0,0,image.width,image.height).data,alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=a[i*4+3];
  assert(Source.register(image,image.width,image.height,alpha));atlases.set(d.theme,{...d,image,alpha});
 }
 return atlases;
}
function until(s,p,max=900){for(let j=0;j<max&&!p();j++)A.step(s,{});assert(p(),JSON.stringify({tick:s.tick,stage:s.stage,seg:s.seg,segTick:s.segTick,n:s.n,view:N.inspect(s)}));}
function run(seg,difficulty='normal',x=90,y){
 const s=A.createRun({segment:seg,entranceAll:true,difficulty,spellOnly:true,seed:5815,compact:difficulty==='hell',distort:false});
 s.player.x=x;if(y!==undefined)s.player.y=y;s.bombs=0;return s;
}
// 붉은 예고가 시작된 순간까지 돌린 판
function begin(seg,difficulty,x,y){
 const s=run(seg,difficulty,x,y);N.fixtureAtlas(s,t=>atlases.get(t));s.player.invulnerableUntil=1e9;
 until(s,()=>N.inspect(s)?.phase==='telegraph');return s;
}
const boards=new Map();
// 화판에서 읽은 픽셀은 V8 이 늦게 치워 2GB 까지 쌓인다(검사 여럿이 함께 돌면 죽는다) → 가끔 직접 치운다
require('node:v8').setFlagsFromString('--expose-gc');const sweep=require('node:vm').runInNewContext('gc');let read=0;
// 한 틱을 z 배로 그린 투명도. ink: 맞는 먹만(판정이 읽는 그대로), show: 화면에 보이는 모두, tone: 투명도 대신 밝기
function raster(draw,z,what){
 let g=boards.get(z);if(!g)boards.set(z,g=createCanvas(W*z,H*z).getContext('2d'));
 g.resetTransform();g.globalAlpha=1;g.clearRect(0,0,W*z,H*z);g.scale(z,z);
 const c=what==='ink'?new Proxy(g,{get(o,k){if(k==='canvas')return undefined;const v=Reflect.get(o,k,o);return typeof v==='function'?v.bind(o):v;},set:(o,k,v)=>Reflect.set(o,k,v,o)}):g;
 assert.notEqual(draw(c),false);const a=g.getImageData(0,0,W*z,H*z).data,out=new Uint8Array(W*z*H*z);
 for(let i=0;i<out.length;i++)out[i]=what==='tone'?.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2]:a[i*4+3];if(++read%150===0)sweep();return out;
}
/* 조심스러운 사람이 살아남는가: 예고를 보고 REACT 틱 뒤부터 한 틱에 SPEED 픽셀 이하로만 움직여, 끝까지 한 번도 먹에 닿지 않는 길을 자리마다 퍼뜨려 찾는다.
   room 은 매 순간 살아 있는 자리 가운데 가장 넓은 한 덩이의 폭(가장 좁았던 순간), route 는 그 길의 틱마다의 자리, still 은 가만히 서 있으면 맞는 틱 */
const CELL=4,REACT=18,SPEED=2;
function escape(s){
 const cw=W/CELL,ch=H/CELL,every=Math.round(CELL/SPEED),x0=Math.ceil(10/CELL),x1=Math.floor((W-10)/CELL),y0=Math.ceil(300/CELL),y1=Math.floor((H-18)/CELL);
 const view=N.inspect(s),timing=view.timing,[warn,live,fade]=timing,now=s.tick,start=now-view.local,home=Math.floor(s.player.y/CELL)*cw+Math.floor(s.player.x/CELL),layers=[];
 let here=new Uint8Array(cw*ch),room=Infinity,still=null;here[home]=1;assert.equal(view.phase,'telegraph');assert.equal(view.local,0);
 for(let t=0;t<warn+live+fade;t++){
  let came=null;s.tick=start+t; // 공격은 시작할 때 다 정해지므로 엔진을 돌리지 않고 틱만 옮겨 앞을 본다
  if(t>=REACT&&t%every===0){
   const next=new Uint8Array(here);came=new Int8Array(cw*ch);
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(here[j*cw+i])for(const [d,on] of [[1,i<x1-1],[-1,i>x0],[cw,j<y1-1],[-cw,j>y0]])if(on&&!next[j*cw+i+d]){next[j*cw+i+d]=1;came[j*cw+i+d]=d;}
   here=next;
  }
  layers.push(came);
  if(t<warn||t>=warn+live)continue;
  const a=raster(c=>N.paint(c,s),1,'ink');let best=0;
  for(let j=y0;j<y1;j++){let wide=0;for(let i=x0;i<x1;i++){
   if(here[j*cw+i])scan:for(let v=0;v<CELL;v++)for(let u=0;u<CELL;u++)if(a[(j*CELL+v)*W+i*CELL+u]>=48){here[j*cw+i]=0;break scan;}
   if(here[j*cw+i]){wide+=CELL;best=Math.max(best,wide);}else wide=0;}}
  room=Math.min(room,best);if(still===null&&N.hit(s))still=t;
 }
 s.tick=now;const route=[];let at=here.indexOf(1);
 if(at>=0)for(let t=layers.length-1;t>=0;t--){route[t]=[at%cw*CELL+CELL/2,Math.floor(at/cw)*CELL+CELL/2];if(layers[t])at-=layers[t][at];}
 return {alive:at>=0,room,still,route,timing};
}
const dodge=(seg,difficulty,x,y)=>escape(begin(seg,difficulty,x,y));
// 엔진을 돌리지 않고 공격 하나만 떼어 본다: 한 방만 남긴 사건과, 그 사건의 어느 틱
function scene(seg,difficulty,x){
 const s=begin(seg,difficulty,x),art=atlases.get(E.specs[seg].theme),side=x<=180?1:-1,e=E.make(s,{art,side});assert(e,'공격이 만들어지지 않음 '+seg);
 const some=strikes=>Object.freeze({...e,plan:Object.freeze({...e.plan,strikes})}),only=k=>some([k]),at=t=>Object.assign(Object.create(s),{tick:e.start+t});
 return {s,e,some,only,at,draw:(ev,t,z,what)=>raster(c=>E.paint(c,ev,at(t)),z,what)};
}

/* 스테이지마다 되풀이하는 검사. cards 는 큰 조각으로 바뀐 구간, untouched 는 예전 탄을 그대로 쏘는 구간, waves 는 [잡몹 구간들, 이어지는 중간보스 구간] */
function suite(stage,{cards,untouched,waves}){
 const name=t=>'S'+stage+' 큰 공격 · '+t;
 test(name('그림: 파일의 해시와 조각 자리가 표와 맞고, 조각은 진짜 먹이다'),async()=>{
  await prepare(cards.map(seg=>E.specs[seg].theme));
  for(const seg of cards){
   const q=E.specs[seg],d=ART[q.theme],{alpha,image}=atlases.get(q.theme),bytes=fs.readFileSync(path.join(ROOT,d.path)),sha=hash.createHash('sha256').update(bytes).digest('hex');
   assert.equal(q.stage,stage);assert.deepEqual(E.identity(seg),q);assert.equal(N.slotFor(seg).themes[0],q.theme);assert.equal(N.slotFor(seg).early,true);
   assert.equal(d.sha256,sha);assert.equal(d.url,d.path+'?v='+sha.slice(0,12));assert.equal(d.width,image.width);assert.equal(d.height,image.height);assert(bytes.length<260*1024,'첫 스테이지들의 그림은 가볍게');
   for(const [part,p] of Object.entries(d.pieces)){
    for(const [x,y,w,h] of ['ink','rim','red'].map(l=>p[l]).filter(Boolean))assert(x>=0&&y>=0&&x+w<=d.width&&y+h<=d.height,seg+' '+part);
    if(!p.ink)continue;let dark=0;const [x,y,w,h]=p.ink;for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)if(alpha[v*d.width+u]>=E.threshold)dark++;
    assert(dark>1200,`${seg} ${part}: 먹 ${dark}`);assert(p.rim&&(p.red||part==='soil'),`${seg} ${part}: 한지 테와 붉은 겹`); // 흙더미의 예고는 그것이 덮는 묘비의 붉은 겹에 들어 있다
   }
  }
  for(const seg of untouched)assert.equal(N.slotFor(seg),null);
 });
 test(name('예고: 맞을 자리는 첫 순간부터 붉고, 먹이 되기 전과 걷힌 뒤에는 맞지 않는다'),()=>{
  for(const seg of cards)for(const difficulty of TIERS)for(const x of [96,264]){
   const {e,only,draw}=scene(seg,difficulty,x),[warn,live,fade]=e.plan.timing,covered=new Uint8Array(W*H);
   assert(warn>=(difficulty==='gentle'?92:difficulty==='normal'?78:66));assert(fade>=16&&fade<=30);
   for(const k of e.plan.strikes){
    // 한자리에 꽂히는 것은 맞기 전 내내, 길을 따라 움직이는 것(free)은 그 자리에 닿기 leadAt 틱 전부터 닿는 순간까지 붉어야 한다
    const one=only(k),roams=k.how==='free',redAt=t=>[t-E.leadAt(k,t-k.T)+8,t-1].map(v=>draw(one,v,1,'show'));let red=roams?null:redAt(k.T),hits=0,bare=0,far=0;const near=i=>red[0][i]>0&&red[1][i]>=20;
    for(let t=k.T;t<k.T+k.live;t+=Math.max(1,Math.floor(k.live/6))){
     const ink=draw(one,t,1,'ink');if(roams)red=redAt(t);
     for(let i=0;i<ink.length;i++)if(ink[i]>=E.threshold){
      hits++;covered[i]=1;if(near(i))continue;
      bare++;const x=i%W;if(![-6,-3,3,6].some(d=>x+d>=0&&x+d<W&&near(i+d)||near(i+d*W)))far++; // 물 가장자리에서 6픽셀까지는 붓의 떨림으로 본다
     }
    }
    assert(hits>40,`${seg} ${difficulty} ${k.p} 맞는 먹이 없음`);
    assert(far<=hits*.003&&bare<=hits*.025,`${seg} ${difficulty} ${k.p}: 붉은 예고 밖에서 맞는 화소 ${bare}, 그 가운데 멀리 ${far} / ${hits}`);
    assert(Math.min(k.lead,k.ahead??k.lead)>=(difficulty==='hell'?36:42),`${seg} ${k.p}: 예고 ${k.lead}·${k.ahead}틱`);
   }
   for(const t of [0,Math.floor(warn/2),warn-1,warn+live,warn+live+8])assert(draw(e,t,.5,'ink').every(a=>!a),`${seg} ${difficulty}: ${t}틱에 먹이 나옴`);
   const share=covered.reduce((a,b)=>a+b,0)/(W*H);assert(share>.05,`${seg} ${difficulty}: 화면의 ${(share*100).toFixed(1)}%만 쓴다`);
  }
 });
 test(name('판정은 화면에 보이는 먹 그대로이고, 좌우는 거울이다'),()=>{
  for(const seg of cards)for(const x of [90,270]){
   const s=begin(seg,'normal',x),[warn,live]=N.inspect(s).timing,ox=s.player.x,oy=s.player.y;let shots=0;
   for(let t=0;t<warn+live+10;t++){
    if(t%5===0||t===warn){
     const ink=raster(c=>N.paint(c,s),1,'ink'),show=raster(c=>N.paint(c,s),1,'show');
     for(let y=42;y<626;y+=7)for(let u=8+t%7;u<352;u+=7){
      s.player.x=u+.5;s.player.y=y+.5;const i=y*W+u,hit=N.hit(s);
      if(hit){shots++;assert(t>=warn&&t<warn+live);assert(ink[i]>=100&&show[i]>=100,`${seg} t${t} (${u},${y}) 보이지 않는 것에 맞음 ${ink[i]}`);}
      else assert(ink[i]<200,`${seg} t${t} (${u},${y}) 먹인데 안 맞음 ${ink[i]}`);
     }
     s.player.x=ox;s.player.y=oy;
    }
    A.step(s,{});s.player.x=ox;s.player.y=oy;
   }
   assert(shots>30,`${seg}: ${shots}`);
  }
  for(const seg of cards){const written=k=>k.how==='stamp'||!!k.parts&&k.parts(0).some(v=>/^(no|halt)$/.test(v.p)),drawn=k=>!written(k),a=scene(seg,'hell',100),b=scene(seg,'hell',260),first=a.e.plan.strikes[0],shot=t=>a.draw(a.some(a.e.plan.strikes.filter(drawn)),t,1,'ink'),rich=p=>{let n=0;for(const v of p)if(v>=E.threshold)n++;return n>400;};
   let t=first.T+(first.how==='free'?14:3),p=shot(t);while(first.how==='free'&&t+6<first.T+first.live&&!rich(p))p=shot(t+=6); // 판 밖에서 흔들려 들어오는 것은 들어온 뒤에 견준다
   const q=b.draw(b.some(b.e.plan.strikes.filter(drawn)),t,1,'ink');let off=0,on=0;
   for(let y=0;y<H;y++)for(let x=1;x<W-1;x++)if(p[y*W+x]>=E.threshold){on++;if(q[y*W+W-1-x]<60)off++;}assert((on>40||!a.e.plan.strikes.some(drawn))&&off<=on*.02,`${seg}: 거울이 어긋남 ${off}/${on}`);
   let skewed=0;for(const k of a.e.plan.strikes.filter(written)){ // 글씨는 자리만 옮기고 거꾸로 쓰지 않는다
    const flat=k.parts?{...k,parts:n=>k.parts(n).filter(v=>!v.pale).map(v=>({...v,r:0,x:180}))}:{...k,r:0,x:180},[u,v]=[a,b].map(z=>z.draw(z.only(flat),k.T+3,1,'ink'));let same=0,ink=0,turned=0;for(let i=0;i<u.length;i++)if(u[i]>=E.threshold){ink++;if(v[i]>=60)same++;const y=Math.floor(i/W);if(v[y*W+W-1-i%W]>=60)turned++;}
    assert(ink>200&&same>ink*.97&&(k.parts||turned<ink*.9),`${seg} ${k.p||'도장'}: 거꾸로 쓴 글씨 ${same} ${turned} / ${ink}`);
    if(!k.parts)continue; // 도장은 바탕까지 먹이라 윤곽으로는 못 가린다 → 새겨진 획의 밝기로 견준다
    const [m,o]=[a,b].map(z=>z.draw(z.only(flat),k.T+3,1,'tone'));let straight=0,back=0;for(let i=0;i<m.length;i++)if(u[i]>=E.threshold){straight+=Math.abs(m[i]-o[i]);back+=Math.abs(m[i]-o[Math.floor(i/W)*W+W-1-i%W]);}
    assert(straight<ink*4,`${seg}: 글씨가 다르다 ${straight/ink}`);if(back>straight*3)skewed++; // 否 처럼 좌우가 거의 같은 글자도 있다
   }
   assert(skewed||!a.e.plan.strikes.some(k=>k.parts&&written(k)),`${seg}: 좌우가 다른 글자가 하나도 없어 견줄 수 없다`);}
 });
 test(name('느린 사람도 피할 길이 있고, 그 길을 그대로 걸으면 목숨이 줄지 않는다'),()=>{
  for(const seg of cards)for(const difficulty of TIERS){
   let safe=0;const starts=[[60,560],[110,530],[180,560]];
   for(const [x,y] of starts){
    const r=dodge(seg,difficulty,x,y);assert(r.alive,`${seg} ${difficulty} (${x},${y}): 피할 길이 없음`);assert(r.room>=(difficulty==='hell'?10:16),`${seg} ${difficulty}: 가장 좁은 자리 ${r.room}`);if(r.still===null)safe++;
    if(x!==110)continue;
    const s=begin(seg,difficulty,x,y);s.player.invulnerableUntil=0;
    const hp=s.player.hp;for(let t=0;N.inspect(s)?.phase;t++){const [gx,gy]=r.route[Math.min(t+1,r.route.length-1)];A.step(s,{dx:Math.max(-4.2,Math.min(4.2,gx-s.player.x)),dy:Math.max(-4.2,Math.min(4.2,gy-s.player.y))});assert.equal(s.player.hp,hp,`${seg} ${difficulty} t${t}`);assert.equal(s.hits,0);if(N.inspect(s)?.phase)assert.equal(s.n,0,'큰 공격 동안에는 예전 탄이 끼어들지 않는다');}
    until(s,()=>s.n>0);
   }
   assert(safe<starts.length,`${seg} ${difficulty}: 가만히 서 있어도 아무 데서도 안 맞는다`);
  }
 });
 test(name('먹에 닿으면 목숨이 하나 줄고, 꽂히는 틱마다 자리와 무게를 알린다'),()=>{
  for(const seg of cards){
   const s=begin(seg,'hell',90);until(s,()=>N.inspect(s)?.phase==='active'&&N.inspect(s).local>=4);
   let point=null;const home=[s.player.x,s.player.y];
   for(let i=0;i<20&&!point;i++){ // 다음 틱에 맞을 자리. 위에서 내려오는 것은 화면에 들어올 때까지 기다린다
    s.tick++;for(let y=100;y<H-14&&!point;y++)for(let x=30;x<330&&!point;x++){s.player.x=x+.5;s.player.y=y+.5;if(N.hit(s))point=[x+.5,y+.5];}
    s.tick--;if(!point){[s.player.x,s.player.y]=home;A.step(s,{});}
   }
   assert(point);[s.player.x,s.player.y]=point;s.player.invulnerableUntil=0;const hp=s.player.hp,hits=s.hits;
   A.step(s,{});assert.equal(s.player.hp,hp-1);assert.equal(s.hits,hits+1);assert.equal(s.bombsUsed,0);assert.equal(s.autoBombs,0);
   const b=begin(seg,'normal',270),marks=[];while(N.inspect(b)?.phase){const list=N.landed(b);if(list)marks.push(...list);A.step(b,{});}
   assert(marks.length>=(seg===47?1:2));for(const m of marks)assert(m.x>=0&&m.x<=W&&m.y>=0&&m.y<=H+20&&[0,1,2].includes(m.thud)&&m.seg===seg);assert.equal(N.landed(b),null);
  }
 });
 test(name('그림이 없거나 늦으면 멈추지 않고 예전 탄으로 싸운다. 손대지 않은 카드는 그대로'),()=>{
  for(const seg of cards)for(const type of ['missing','delayed']){
   const s=run(seg);let allow=false;N.fixtureAtlas(s,t=>allow?atlases.get(t):null);until(s,()=>s.stage==='card'&&s.n>0);const first=s.tick;
   for(let i=0;i<40;i++)A.step(s,{});assert(!N.inspect(s)?.theme);if(type==='delayed')allow=true;
   for(let i=0;i<150;i++){A.step(s,{});assert(!N.inspect(s)?.theme&&!N.holding(s));}assert(s.segTick>100&&s.tick>=first+150);
  }
  for(const seg of untouched){const s=run(seg,'hell');N.fixtureAtlas(s,t=>atlases.get(t));until(s,()=>s.stage==='card'&&s.n>0);assert(!N.inspect(s)?.phase);assert.equal(s.seg,seg);}
 });
 if(waves)test(name('잡몹 구간부터 이어 달려도 중간보스에서 제때 나오고, 늦은 그림은 끼어들지 않는다'),()=>{
  const [list,mid]=waves,theme=E.specs[mid].theme;
  for(const ready of [true,false]){
   const s=A.createRun({stage:stage-1,hero:'seoha',entranceAll:true,difficulty:'gentle',compact:true,seed:5815,distort:false,pacing:true,rhythm:true,growth:true}),seen=new Set();let open=ready;
   N.fixtureAtlas(s,t=>t===theme&&open?atlases.get(t):null);
   for(let i=0;i<9500&&s.stage!=='lost';i++){
    if(s.stage==='wave')seen.add(s.seg);const m=s.mobs.find(q=>!q.retreat&&q.hp>0&&q.y>45);
    s.player.invulnerableUntil=1e9;A.step(s,{dx:m?Math.max(-3,Math.min(3,m.x-s.player.x)):0});s.events.length=0;
    if(s.stage==='card'&&s.seg===mid&&(ready?N.inspect(s)?.phase==='telegraph':s.n>0))break;
   }
   assert.deepEqual([...seen],list);assert.equal(s.seg,mid);assert.equal(s.boss.actor,E.specs[mid].actor);
   if(ready){assert.equal(N.inspect(s).theme,theme);assert.equal(s.n,0);}
   else{assert(s.n>0);open=true;for(let i=0;i<120;i++){A.step(s,{});assert(!N.inspect(s)?.phase);}}
  }
 });
}
module.exports={A,N,E,ART,Source,W,H,TIERS,prepare,atlases,until,run,begin,raster,escape,dodge,scene,suite};
