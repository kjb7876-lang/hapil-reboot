(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Sheets=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function bind(A,art,{taken=new Set(),booked=new Set(),source=null}={}){
 /* 닷츠 CX-0191BS 보스 스킬 시트(11~52스테이지, 사용자 11-25 "교만보스랑 연산핵등 여러보스 프레임애니메이션 이펙트 스킬패턴이 적용 안되어 있는데?").
  * 보스마다 시트 주제와 이름이 같은 스펠 카드(없으면 그 보스의 첫 스펠)를 및 같은 모습의 다른 스펠에서: 예고(0~7칸, 판정 없음) → 공격(8~15칸) → 사라짐(16~23칸).
  * 공격 먹이 영웅의 최하단까지 닿도록 시트의 투명 여백을 제외해 펼친다. 세로 길(약 54px)은 24칸 내내 비어 있어 피할 수 있다.
  * 길이 늘 한가운데면 서 있기만 해도 산다 → 양옆 벽을 따로 놓아 길이 보스와 차례마다 한가운데·먼 쪽·가까운 쪽으로 옮겨 간다(12-25).
  * 판정은 그림 알파(174 이상, 닷츠 규격)를 48×64 격자로 미리 줄인 비트표(art.mask)로 본다 → 노드·브라우저가 같은 결과.
  * 시그니처가 도는 동안 보스는 쏘지 않고 카드 시계도 멈춘다(엔진 sweeping). */
 if(!A?.SEGMENTS||!A?.STAGES)throw Error('native routes required');
 const area=Object.freeze({x0:8,x1:352,y0:40,y1:A.HEIGHT}),AW=area.x1-area.x0,AH=area.y1-area.y0;
 const TIMING=Object.freeze({gentle:[110,46,36],easy:[110,46,36],normal:[96,48,36],hell:[84,50,36]}); // 예고·공격·사라짐 틱
 const LANE=Object.freeze([108/256,148/256]),LANE_SHIFT=39,LANE_TURN=[[1,-1],[-1,1],[1,0]]; // 시트에서 비어 있는 길(칸 너비 비율)·옮기는 거리(판 좌표 px)·보스와 차례마다 먼 쪽(1)·가까운 쪽(-1)·한가운데(0). 첫 차례는 늘 옮겨 간다
 const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 function unpack(str){
  const out=new Uint8Array(Math.floor(str.replace(/=+$/,'').length*3/4));let bits=0,acc=0,j=0;
  for(const ch of str){if(ch==='=')break;const v=B64.indexOf(ch);if(v<0)throw Error('bad mask');acc=(acc<<6)|v;bits+=6;if(bits>=8){bits-=8;out[j++]=(acc>>bits)&255;}}
  return out;
 }
 // Match the last playable row to a substantial band of actual ink, not the transparent
 // bottom margin of the WebP. Measure the imported grids just once per boss.
 function projection(mask){
  const frames=Object.entries(mask.frames);
  for(let y=mask.h-2;y>=0;y--){
   let legible=0,preview=null;
   for(const [frame,bits] of frames){
    let cells=0;
    for(let x=0;x<mask.w;x++){const i=y*mask.w+x;if(bits[i>>3]&(1<<(i&7)))cells++;}
    if(cells>=Math.ceil(mask.w*.12)){legible++;if(preview===null)preview=Number(frame);}
   }
   if(legible>=Math.ceil(frames.length*.625))return {drawHeight:(A.HEIGHT-14-area.y0)*mask.h/(y+.5),preview};
  }
  return {drawHeight:AH,preview:Number(frames[0][0])};
 }
 const finals={};
 A.STAGES.forEach((g,i)=>{finals[g.part]=Math.max(finals[g.part]??-1,i);});
 const art2=A.segArt||(n=>n.form||n.actor);
 const specs={},masks={};
 for(const d of Object.values(art||{})){
  const si=d.stage-1,st=A.STAGES[si];if(!st||!d.mask)continue;
  let mine=[];
  A.SEGMENTS.forEach((n,i)=>{if(n.kind==='card'&&n.stage===si&&n.spell&&!n.mid&&(n.actor===d.actor||art2(n)===d.actor)&&!taken.has(i))mine.push(i);});
  if(mine.some(i=>!A.offRoute?.(i)))mine=mine.filter(i=>!A.offRoute?.(i)); // 실제 여정에서 빠진 페이즈에는 붙이지 않는다
  if(!mine.length)continue;
  const named=mine.find(i=>A.SEGMENTS[i].name&&String(d.topic||'').includes(A.SEGMENTS[i].name));
  const seg=named??mine[0],n=A.SEGMENTS[seg];
  // Keep the themed card, then bookend it with a second spell of this exact visible form.
  const other=mine.filter(i=>i!==seg&&art2(A.SEGMENTS[i])===art2(n))
    .sort((a,b)=>Math.abs(b-seg)-Math.abs(a-seg)||b-a)[0];
  // 그 보스에게 큰 조각 공격(arcade-phase2-late-v43.js·arcade-phase2-far-v43.js)이 있으면 시트는 한 번만: 둘 가운데 그 카드에서 먼 쪽
  const own=mine.find(i=>booked.has(i)),pair=[seg,other].filter(i=>i!==undefined),far=own===undefined?null:pair.filter(i=>i!==own).sort((a,b)=>Math.abs(b-own)-Math.abs(a-own)||a-b)[0];
  for(const i of own===undefined?pair:far===undefined?[]:[far]){
   taken.add(i);
   specs[i]=Object.freeze({seg:i,actor:n.actor,stage:d.stage,scene:String(st.scene),theme:d.theme,
    role:si===finals[st.part]?'episode':'main',mid:false,encore:own===undefined&&i!==seg,waitForClear:true});
  }
  const fr={};for(const [k,v] of Object.entries(d.mask.frames))fr[k]=unpack(v);
  const mask={w:d.mask.w,h:d.mask.h,frames:Object.freeze(fr)};
  masks[d.theme]=Object.freeze(Object.assign(mask,projection(mask)));
 }
 Object.freeze(specs);
 function identity(seg){
  const q=specs[seg],n=A.SEGMENTS[seg];
  return q&&n&&n.kind==='card'&&n.spell&&!n.mid&&n.actor===q.actor&&A.STAGES[n.stage]?.index+1===q.stage?q:null;
 }
 function make(s,{art:spec,side=1}={}){
  const q=identity(s.seg);if(!q||!spec||spec.theme!==q.theme||!masks[q.theme])return null;
  const t=TIMING[s.difficulty]||TIMING.normal,again=s.segTick>600?1:0,shift=LANE_SHIFT*side*LANE_TURN[q.stage%3][again];
  return Object.freeze({actor:q.actor,seg:q.seg,start:s.tick,art:spec,sheetSource:true,
   plan:Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,area,timing:Object.freeze(t.slice()),
    safeLane:Object.freeze(LANE.map(u=>area.x0+AW*u+shift))})});
 }
 function phase(e,s){
  const p=e?.plan,age=s.tick-e.start;if(!p?.ok||age<0)return null;const [w,a,d]=p.timing;
  return age<w?{name:'telegraph',local:age,duration:w}:age<w+a?{name:'active',local:age-w,duration:a}:age<w+a+d?{name:'decay',local:age-w-a,duration:d}:null;
 }
 function frameOf(e,s){
  if(!e?.sheetSource||s?.seg!==e.seg||s.stage!=='card'||s.cardEnding||(s.cardDown&&s.cardDown<e.start)||!(s.boss?.hp>0)||s.boss.actor!==e.actor)return null;
  const f=phase(e,s);if(!f)return null;
  const r=e.art.framesByPhase[f.name],u=f.local/Math.max(1,f.duration-1);
  return {phase:f.name,frame:Math.min(r[1],Math.round(r[0]+u*(r[1]-r[0])))};
 }
 function at(m,frame,x,y,[l0,l1]){
  const bits=m.frames[frame];if(!bits)return false;
  if(y>=area.y1)return false;
  const u=x<l0?(x-area.x0)/(l0-area.x0)*LANE[0]:x<l1?-1:LANE[1]+(x-l1)/(area.x1-l1)*(1-LANE[1]);
  const gx=Math.floor(u*m.w),gy=Math.floor((y-area.y0)*m.h/m.drawHeight);
  if(gx<0||gy<0||gx>=m.w||gy>=m.h)return false;
  const i=gy*m.w+gx;return !!(bits[i>>3]&(1<<(i&7)));
 }
 const LANE_FRAY=6; // 굽기(ink-v43 fray)가 뜯는 깊이의 절반쯤(판 좌표 px)
 function hit(e,s){
  const f=frameOf(e,s),p=s.player;if(f?.phase!=='active'||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
  if(p.x>e.plan.safeLane[0]-LANE_FRAY&&p.x<e.plan.safeLane[1]+LANE_FRAY)return false; // 길 양옆은 뜯긴 붓 끝이라 먹이 성기다: 거기까지는 길로 친다
  return at(masks[e.plan.theme],f.frame,p.x,p.y,e.plan.safeLane)&&
   (!source||source.test({event:e,state:s,painter:paint,x:p.x,y:p.y,threshold:120}));
 }
 function paint(ctx,e,s){
  const f=frameOf(e,s);if(!f)return false;
  const a=e.art,k=f.frame;
  ctx.save();try{
   ctx.beginPath();ctx.rect(area.x0,area.y0,AW,AH);ctx.clip();
   const ph=phase(e,s),[l0,l1]=e.plan.safeLane,wide=a.cellWidth*LANE[0],h=masks[e.plan.theme].drawHeight;
   const walls=n=>{const x=(n%a.columns)*a.cellWidth,y=Math.floor(n/a.columns)*a.cellHeight; // 길 왼쪽 벽과 오른쪽 벽
    ctx.drawImage(a.image,x,y,wide,a.cellHeight,area.x0,area.y0,l0-area.x0,h);
    ctx.drawImage(a.image,x+a.cellWidth*LANE[1],y,a.cellWidth-a.cellWidth*LANE[1],a.cellHeight,l1,area.y0,area.x1-l1,h);};
   if(f.phase==='telegraph'){
    // 예고(심사 11-25 "예고가 너무 옅다"): 곧 닫힐 벽(공격 첫 칸)의 그림자를 점점 짙게 미리 보이고, 피할 길 양 끝에 인주색 안내 눈금(플레이어를 돕는 표시).
    const u=ph.local/Math.max(1,ph.duration-1);
    const brush=globalThis.HapilInkBrush,ink=globalThis.HapilInk;
    if(ctx.canvas&&ink?.on&&brush?.ready()){ // 맞을 자리의 붉은 물은 부르는 쪽(dangerWash)이 깐다. 닥쳐오는 그림은 반쯤 비치게, 비켜설 길은 한지빛으로 환하게(12-25 심사: 길 양옆의 붉은 줄이 오히려 위험한 길로 읽혔다)
     ink.raw(1);const LOW=36,lit=ctx.createLinearGradient(l0,0,l1,0),k0=.5*Math.min(1,(ph.local+1)/10);for(const [q,v] of [[0,0],[.3,1],[.7,1],[1,0]])lit.addColorStop(q,'rgba(255,248,230,'+(k0*v).toFixed(3)+')');ctx.fillStyle=lit;const soft=ctx.globalAlpha;for(let y=area.y0;y<area.y1;){const up=Math.min(1,(y-area.y0+4)/112),low=area.y1-y,h=up<1?8:low>LOW?low-LOW:Math.min(4,low);ctx.globalAlpha=soft*Math.min(up,low>LOW?1:low/LOW);ctx.fillRect(l0,y,l1-l0,h);y+=h;}ctx.globalAlpha=soft;ink.raw(-1); // 위아래 끝은 자로 자른 듯 서지 않게 서서히 밝아지고 옅어진다
     ctx.globalAlpha=.34+.26*u;walls(k);
    }else{
     ctx.globalAlpha=(.12+.3*u)*Math.min(1,(ph.local+1)/8);walls(masks[e.plan.theme].preview);
     ctx.globalAlpha=1;walls(k);
     ctx.globalAlpha=(.78-.22*Math.cos(ph.local*.10))*(.5+.5*u);ctx.fillStyle='#c8442f';
     for(let y=area.y0+40;y<area.y1;y+=58){ctx.fillRect(l0-1,y,3,16);ctx.fillRect(l1-2,y,3,16);}
    }
   }else{
    if(f.phase==='decay'){const u=ph.local/Math.max(1,ph.duration-1);ctx.globalAlpha=1-u*u*(3-2*u);}
    walls(k);
    if(f.phase==='active'){ctx.globalAlpha=.35;ctx.globalCompositeOperation='multiply';walls(k);} // 공격 칸은 한 번 더 곱해 짙게: 맞는 먹이 무해한 바탕보다 확실히 어둡다
   }
  }finally{ctx.restore();}
  return true;
 }
 // 검사용: 공격 칸에서 판정이 있는 격자 비율과 가운데 길이 비었는지.
 function audit(theme){
  const m=masks[theme];if(!m)return null;const lane=[Math.floor(m.w*LANE[0]),Math.ceil(m.w*LANE[1])];let laneHits=0,cover=0;
  for(const bits of Object.values(m.frames))for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const i=y*m.w+x;if(bits[i>>3]&(1<<(i&7))){cover++;if(x>=lane[0]&&x<lane[1])laneHits++;}}
  return {coverage:cover/(m.w*m.h*Object.keys(m.frames).length),laneHits};
 }
 return Object.freeze({specs,identity,make,hit,paint,phase,frameOf,audit,area});
});
