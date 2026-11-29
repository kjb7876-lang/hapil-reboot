(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2P1=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function bind(B,A,{assets={},reservedHashes=[],offlineOnly=false,nativeOnly=false,source=null}={}){
 if(!B?.atlasSpec||!B?.impactIndex||!A?.SEGMENTS||!A?.STAGES)throw Error('exact base and native routes required');
 const rows=[
  {seg:100,actor:'mb_09_1',role:'mid',stage:9,scene:'09-1',plain:'catenary',card:'',form:undefined,formNo:undefined,theme:'injection-shadow-shutters',artId:'stage9-shadow-shutters'},
  {seg:103,actor:'p1_staff',role:'main',stage:9,scene:'09-1',card:'주사실',form:undefined,formNo:0,theme:'injection-still-glass',artId:'stage9-still-glass'},
  {seg:105,actor:'p1_staff',role:'main',stage:9,scene:'09-1',card:'펜타닐',form:undefined,formNo:0,theme:'injection-warm-delusion',artId:'stage9-warm-delusion'},
  {seg:89,actor:'mb_08',role:'mid',stage:8,scene:'08',plain:'lissajous',card:'',form:undefined,formNo:undefined,theme:'ward-scream-phantom',artId:'stage8-scream-phantom'},
  {seg:92,actor:'mask',role:'main',stage:8,scene:'08',card:'가느다란 전자음',form:undefined,formNo:0,theme:'ward-mask-thin-impulse',artId:'stage8-thin-impulse'},
  {seg:94,actor:'mask',role:'main',stage:8,scene:'08',card:'붉은 글씨',form:undefined,formNo:0,theme:'ward-mask-ink-fragments',artId:'stage8-ink-fragments'},
  {seg:74,actor:'mb_07',role:'mid',stage:7,scene:'07',plain:'superformula',card:'',form:undefined,formNo:undefined,theme:'fall-mage-charred-columns',artId:'stage7-charred-columns'},
  {seg:62,actor:'mb_06',role:'mid',stage:6,scene:'06',plain:'sunflower',card:'',form:undefined,formNo:undefined,theme:'pillar-messenger-scorched-quills',artId:'stage6-scorched-quills'},
  {seg:65,actor:'p1_gate',role:'main',stage:6,scene:'06',card:'기둥에 남은 불씨',form:undefined,formNo:0,theme:'pillar-gate-bank-of-embers',artId:'stage6-bank-of-embers'},
  {seg:67,actor:'p1_gate',role:'main',stage:6,scene:'06',card:'채찍 자국',form:undefined,formNo:0,theme:'pillar-gate-whip-gouges',artId:'stage6-whip-gouges'},
  {seg:53,actor:'mb_05',role:'mid',stage:5,scene:'05',plain:'rings',card:'',form:undefined,formNo:undefined,theme:'grave-mid-stitched-shroud',artId:'stage5-stitched-shroud'},
  {seg:56,actor:'p1_comrade',role:'main',stage:5,scene:'05',card:'시체들로 이루어진 언덕',form:undefined,formNo:0,theme:'grave-armor-mounds',artId:'stage5-armor-mounds'},
  {seg:58,actor:'p1_comrade',role:'main',stage:5,scene:'05',card:'익숙한 모습의 동료들',form:undefined,formNo:0,theme:'grave-comrade-delayed-echo',artId:'stage5-delayed-echo'},
  {seg:44,actor:'mb_04',role:'mid',stage:4,scene:'04',plain:'bell',card:'',form:undefined,formNo:undefined,theme:'castle-mid-claw-gouges',artId:'stage4-claw-gouges'},
  {seg:47,actor:'p1_chaser',role:'main',stage:4,scene:'04',card:'검은 재',form:undefined,formNo:0,theme:'castle-black-ash',artId:'stage4-black-ash'},
  {seg:49,actor:'p1_chaser',role:'main',stage:4,scene:'04',card:'끊어진 봉인 사슬',form:undefined,formNo:0,theme:'castle-broken-seal-chains',artId:'stage4-broken-seal-chains'},
  {seg:29,actor:'mb_03',role:'mid',stage:3,scene:'03',plain:'spiral',card:'',form:undefined,formNo:undefined,theme:'swamp-horn-ripples',artId:'stage3-horn-ripples'},
  {seg:32,actor:'p1_horn',role:'main',stage:3,scene:'03',card:'얼굴을 닮은 수초',form:undefined,formNo:0,theme:'horn-face-reeds',artId:'stage3-face-reeds'},
  {seg:34,actor:'p1_horn',role:'main',stage:3,scene:'03',card:'물속에서 올라온 손',form:undefined,formNo:0,theme:'horn-water-hands',artId:'stage3-water-hands'},
  {seg:13,actor:'mb_02',role:'mid',stage:2,scene:'02',plain:'cardioid',card:'',form:undefined,formNo:undefined,theme:'eggkeeper-silk',artId:'stage2-eggkeeper-silk'},
  {seg:16,actor:'violet',role:'main',stage:2,scene:'02',card:'흰 날개',form:undefined,formNo:0,theme:'violet-white-wings',artId:'stage2-violet-wings'},
  {seg:18,actor:'violet',role:'main',stage:2,scene:'02',card:'여덟 다리의 실',form:undefined,formNo:0,theme:'violet-eight-leg-silk',artId:'stage2-violet-silk'},
  {seg:3,actor:'mb_01',role:'mid',stage:1,scene:'01',plain:'hypocycloid',card:'',form:undefined,formNo:undefined,theme:'root-tracer',artId:'root-tracer-r1'},
  {seg:6,actor:'p1_tree',role:'main',stage:1,scene:'01',card:'다가오는 뿌리',form:undefined,formNo:0,theme:'sequential-rootlets',artId:'p1-approaching-roots'},
  {seg:8,actor:'p1_tree',role:'main',stage:1,scene:'01',card:'가장 굵은 뿌리',form:undefined,formNo:0,theme:'single-heavy-root',artId:'p1-thick-root'},
  {seg:115,actor:'lucifer',role:'episode',stage:10,scene:'11',card:'존재를 지우는 힘',form:'p1_seraph',formNo:0,theme:'feather-erasure',artId:'lucifer-feather-erasure'},
  {seg:119,actor:'lucifer',role:'episode',stage:10,scene:'11',card:'검은 숫자 666',form:'lucifer',formNo:1,theme:'inscription-collapse',artId:'lucifer-black-inscription'},
  {seg:123,actor:'lucifer',role:'episode',stage:10,scene:'11',card:'연단은 소망을',form:'lucifer_alt11',formNo:2,theme:'hope-mask-peel',artId:'lucifer-hope-mask-peel'}
 ];
 const specs=Object.freeze(Object.fromEntries(rows.map(r=>[r.seg,Object.freeze(r)])));
 const verified={},seen=new Set(reservedHashes), paths=new Set();
 for(const [id,v] of Object.entries(assets)){
  if(!rows.some(x=>x.artId===id)||!v||!/^[a-f0-9]{64}$/.test(v.sha256)||!/^media\/[a-zA-Z0-9/_\-.]+\.webp$/.test(v.path)||v.path.includes('..')||seen.has(v.sha256)||paths.has(v.path))throw Error('unknown or reused art '+id);
  seen.add(v.sha256); paths.add(v.path); verified[id]=Object.freeze({...v});
 }
 Object.freeze(verified);
 const area=Object.freeze({x0:8,x1:352,y0:40,y1:626});const W=344,H=586,N=W*H;
 function identity(seg){
  const q=specs[seg],n=A.SEGMENTS[seg],s=n&&A.STAGES[n.stage];if(!q||!n||n.kind!=='card'||n.actor!==q.actor||n.name!==q.card||s?.scene!==q.scene||s.index+1!==q.stage||n.form!==q.form||n.formNo!==q.formNo)return null;
  if(q.role==='mid')return n.mid===true&&n.midboss===true&&n.spell===false&&n.plain===q.plain?q:null;
  if(q.form&&A.segArt(n)!==q.form)return null;
  return !n.mid&&n.spell&&n.scene===q.scene?q:null;
 }
 const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
 const h=(u,v)=>Math.hypot(u,v);
 function rank(theme,x,y){
  switch(theme){
  case 'root-tracer':return Math.min(Math.abs(x-.44-.13*Math.sin(y*7.3)),.05+Math.abs(x-.70-.1*Math.sin(y*9-1.6)))+.026*Math.sin(y*36+x*15);
  case 'sequential-rootlets':{
   const k=Math.min(2,Math.floor(y*3)), f=y*3-k, c=[.31,.68,.48][k]+.09*Math.sin(f*5.2+k*1.8);
   return Math.min(Math.abs(x-c),.095+Math.abs(x-(1-c)*.75))+.022*Math.cos(f*9.2+x*24);
  }
  case 'single-heavy-root':return Math.abs(x-.54-.12*Math.sin(y*5.8+.42)-.10*y)+.028*Math.cos(y*29+x*18);
  case 'feather-erasure':return Math.min(Math.abs(x-.64-.32*(y-.5)+.09*Math.sin(y*8)),.065+Math.abs(x-.38-.26*(y-.5)))+.021*Math.cos(x*28-y*17);
  case 'inscription-collapse':return Math.min(Math.abs(y-.21-.19*x),Math.abs(y-.61-.19*x),.07+Math.abs(x-.66+.14*y))+.017*Math.sin(x*33+y*12);
  case 'hope-mask-peel':return Math.min(h((x-.55)*.93,(y-.42)*.84),h((x-.79)*1.05,(y-.74)*.94)+.045)+.036*(x-.48)*Math.sin(y*11);
  }
 }
 function plan(seg,tier,side=1){
  const q=identity(seg);if(!q||!Object.hasOwn(B.target,tier))return null;if(q.stage===2)return stage2Plan(q,{difficulty:tier},side);if(q.stage===3)return stage3Plan(q,{difficulty:tier},side);if(q.stage===4)return stage4Plan(q,{difficulty:tier},side);if(q.stage===5)return stage5Plan(q,{difficulty:tier},side);if(q.stage===6)return stage6Plan(q,{difficulty:tier},side);if(q.stage===7)return stage7Plan(q,{difficulty:tier},side);if(q.stage===8)return stage8Plan(q,{difficulty:tier},side);if(q.stage===9)return stage9Plan(q,{difficulty:tier},side);
  const easy=tier==='gentle'||tier==='easy', sequential=q.theme==='sequential-rootlets';
  side=side>=0?1:-1;
  const lane=q.stage===1&&easy?64:q.stage===1&&tier==='normal'?49:42;
  const keep=side>0?[area.x0,area.x0+lane]:[area.x1-lane,area.x1];
  const scores=new Uint16Array(N), hist=new Uint32Array(2049), wanted=Math.round(B.target[tier]*N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const k=y*W+x,a=x+area.x0;if(a>=keep[0]&&a<keep[1]){scores[k]=65535;continue;}
   const xx=(x+.5)/W,yy=(y+.5)/H;
   const t=cap(Math.round((.061+rank(q.theme,side>0?xx:1-xx,yy))*2048),0,2048);
   scores[k]=t;hist[t]++;
  }
  let edge=0,before=0;while(before+hist[edge]<wanted)before+=hist[edge++];
  let ties=wanted-before,count=0;const spans=[];
  for(let y=0;y<H;y++){
   const l=[];let st=-1;for(let x=0;x<W;x++){
    const s=scores[y*W+x],yes=s<edge||(s===edge&&ties-->0);
    if(yes){count++;if(st===-1)st=x;}else if(st>=0){l.push(area.x0+st,area.x0+x);st=-1;}
   }
   if(st>=0)l.push(area.x0+st,area.x1);spans.push(Object.freeze(l));
  }
  if(count!==wanted)throw Error('mask size mismatch');
  // P0's unchanged active-group selector acts every seven ticks. Rootlets rise in three
  // consecutive rows: warned union keeps target %, instantaneous active group is smaller.
  const blank=Object.freeze([]);
  const landings=sequential?Object.freeze([0,1,2].map(k=>Object.freeze(spans.map((l,y)=>Math.min(2,Math.floor(y*3/H))===k?l:blank)))):null;
  const warn=q.stage===1&&easy?180:easy?154:tier==='normal'?145:136;
  return Object.freeze({ok:true,theme:q.theme,difficulty:tier,area,rows:Object.freeze(spans),landings,coverage:count/N,cells:count,target:B.target[tier],safeLane:Object.freeze(keep),side,timing:Object.freeze([warn,sequential?21:easy?12:tier==='normal'?15:17,easy?33:tier==='normal'?35:36])});
 }
 function make(s,{art,side=1,priorEvent=null,blocked=false}={}){
  if((!offlineOnly&&!nativeOnly)||!s||blocked||s.stage!=='card'||s.cardEnding||s.cardDown||s.calm||s.formHold>s.tick||s.bossEntrance?.readyTick>s.tick||!(s.boss?.hp>0))return null;
  const q=identity(s.seg);if(!q||s.stageIndex!==q.stage-1||s.boss.actor!==q.actor||!Number.isInteger(s.tick)||!verified[q.artId])return null;
  if(nativeOnly&&(!s.entranceAll||!s.boss.present||s.boss.leaving||
      (q.role!=='mid'&&s.formKey!==q.stage-1+'|'+q.actor+'|'+(q.formNo||0))))return null;
  if(priorEvent&&priorEvent.seg===s.seg&&B.phaseAt(priorEvent.plan,s.tick-priorEvent.start))return null;
  const a=verified[q.artId];if(!art||art.artId!==q.artId||art.path!==a.path||art.sha256!==a.sha256||art.frameCount<20||!B.atlasSpec(art,q.theme))return null;
  const p=q.stage===2?stage2Plan(q,s,side):q.stage===3?stage3Plan(q,s,side):q.stage===4?stage4Plan(q,s,side):q.stage===5?stage5Plan(q,s,side):q.stage===6?stage6Plan(q,s,side):q.stage===7?stage7Plan(q,s,side):q.stage===8?stage8Plan(q,s,side):q.stage===9?stage9Plan(q,s,side):plan(q.seg,s.difficulty,side);if(!p)return null;
  if(q.stage===2&&(!source?.ready(art.image)||art.frameCount!==24||art.columns!==6||!art.framesByPhase||
      (q.seg===13&&(!Array.isArray(art.contact)||art.contact.length!==24||art.contact[17]?.length!==350))))return null;
  if(q.stage===3&&(!source?.ready(art.image)||art.frameCount!==24||art.columns!==6||!art.framesByPhase||
      (q.seg===29&&(!Array.isArray(art.contact)||art.contact.length!==24||art.contact[16]?.length!==271))))return null;
  if((q.stage===4||q.stage===5||q.stage===6||q.stage===7||q.stage===8||q.stage===9)&&(!source?.ready(art.image)||art.frameCount!==24||art.columns!==6||!castleRuns(art,a)))return null;
  const ar=Object.freeze({...art,cells:art.cells&&Object.freeze(art.cells.map(c=>Object.freeze([...c]))),framesByPhase:art.framesByPhase&&Object.freeze(Object.fromEntries(Object.entries(art.framesByPhase).map(([k,v])=>[k,Object.freeze([...v])])))});
  return Object.freeze({actor:q.actor,seg:q.seg,start:s.tick,plan:impactRows[q.seg]===undefined?p:landSource(p,ar),art:ar,offlineOnly:!nativeOnly,p1Native:nativeOnly,stage2Source:q.stage===2,stage3Source:q.stage===3,...(q.stage===4?{stage4Source:true}:q.stage===5?{stage5Source:true}:q.stage===6?{stage6Source:true}:q.stage===7?{stage7Source:true}:q.stage===8?{stage8Source:true}:q.stage===9?{stage9Source:true}:{})});
 }
 // Source pixel rows occupied by the authored attack strokes. Project these through
 // the hero's last playable row rather than aligning the bottom of a transparent cell.
 const impactRows=Object.freeze({
  13:120,16:208,18:216,29:80,32:254,34:273,44:100,47:109,49:161,53:110,56:131,58:134,
  62:86,65:115,67:107,74:121,89:125,92:116,94:106,100:109,103:165,105:167
 });
 const sourceArea=Object.freeze({...area,y1:A.HEIGHT});
 function landSource(plan,art){
  const [x,fromY,w,originalHeight]=plan.draw,row=impactRows[plan.seg],floor=A.HEIGHT-14;
  // The two full-field glass patterns grow from the top edge. Keep their upper
  // strokes in view as the lower strokes arrive at the last playable row.
  const fullField=w===A.WIDTH;
  const h=fullField?(floor-fromY)*art.cellHeight/(row+.5):originalHeight;
  const y=fullField?fromY:Math.round(floor-(row+.5)*h/art.cellHeight);
  return Object.freeze({...plan,area:sourceArea,fromY,draw:Object.freeze([x,y,w,h])});
 }
 const fit=(x,a,b)=>Math.max(a,Math.min(b,x));
 function stage2Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[64,16,24]:s.difficulty==='normal'?[74,19,27]:[86,22,31];
  const egg=q.seg===13,sw=egg?286:q.seg===16?315:312,sh=egg?303:q.seg===16?350:455;
  const x=fit(Number(s.boss?.x)||180, egg?153:167,egg?207:193)-sw/2;
  const y=egg?fit((Number(s.boss?.y)||102)-303*62/192+18,58,141):q.seg===16?58:93;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage2Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,sw,sh]),seg:q.seg});
 }
 function stage3Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const ridge=q.seg===29,w=ridge?292:310,h=ridge?302:q.seg===32?420:448;
  const x=fit(Number(s.boss?.x)||180,ridge?162:175,ridge?198:185)-w/2;
  const y=ridge?fit((Number(s.boss?.y)||112)-32,68,126):q.seg===32?86:102;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage3Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage4Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const claw=q.seg===44,w=claw?308:316,h=claw?356:q.seg===47?423:451;
  const x=fit(Number(s.boss?.x)||180,claw?162:174,claw?198:186)-w/2;
  const y=claw?fit((Number(s.boss?.y)||108)-44,61,119):q.seg===47?78:85;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage4Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage5Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const mid=q.seg===53,w=mid?306:318,h=mid?353:q.seg===56?416:192;
  const x=fit(Number(s.boss?.x)||180,mid?162:174,mid?198:186)-w/2;
  const y=mid?fit((Number(s.boss?.y)||108)-44,61,119):q.seg===56?89:77;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage5Source:true,area,
   side:q.seg===58?1:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage6Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const mid=q.seg===62,w=mid?306:318,h=mid?360:q.seg===65?429:412;
  const x=fit(Number(s.boss?.x)||180,mid?162:174,mid?198:186)-w/2;
  const y=mid?fit((Number(s.boss?.y)||108)-44,61,119):q.seg===65?76:91;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage6Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage7Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const w=290,h=382;
  const x=fit(Number(s.boss?.x)||180,161,199)-w/2;
  const y=fit((Number(s.boss?.y)||108)-44,61,118);
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage7Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage8Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  const mid=q.seg===89,w=mid?292:310,h=mid?369:q.seg===92?415:428;
  const x=fit(Number(s.boss?.x)||180,mid?162:174,mid?198:186)-w/2;
  const y=mid?fit((Number(s.boss?.y)||108)-44,61,119):q.seg===92?80:88;
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage8Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function stage9Plan(q,s,side){
  if(!Object.hasOwn(B.target,s.difficulty))return null;
  const clock=s.difficulty==='hell'?[65,16,25]:s.difficulty==='normal'?[76,19,28]:[88,22,32];
  // Exact expanded p1_staff cards only. The authored source still owns all contact.
  const own=q.seg===103||q.seg===105;
  const w=own?360:292,h=own?640:380;
  const x=own?0:fit(Number(s.boss?.x)||180,162,198)-w/2;
  const y=own?0:fit((Number(s.boss?.y)||108)-44,61,119);
  return Object.freeze({ok:true,theme:q.theme,difficulty:s.difficulty,stage9Source:true,area,
   side:side>=0?1:-1,timing:Object.freeze(clock),draw:Object.freeze([x,y,w,h]),seg:q.seg});
 }
 function castleRuns(art,expect){
  if(art.cellWidth!==192||art.cellHeight!==192||!Array.isArray(expect.contactRuns)||expect.contactRuns.length!==24||art.contactRuns!==expect.contactRuns)return false;
  return ['telegraph','active','decay'].every(k=>Array.isArray(art.framesByPhase?.[k])&&
   art.framesByPhase[k][0]===expect.framesByPhase[k][0]&&art.framesByPhase[k][1]===expect.framesByPhase[k][1]);
 }
 function castleHas(ranges,ix,iy){
  const point=iy*192+ix;
  let lo=0,hi=ranges.length/2-1;
  while(lo<=hi){const mid=(lo+hi)>>1,j=mid*2;if(point<ranges[j])hi=mid-1;else if(point>ranges[j+1])lo=mid+1;else return true;}
  return false;
 }
 // Each of the seven falling embers has a hand-marked glowing core. Include the
 // opaque rim of that same ember while keeping its thin smoke and the gaps harmless.
 let emberBounds;
 function nearEmberCore(art,frame,x,y){
  if(!emberBounds){
   emberBounds=art.contactRuns.map(runs=>{
    const bounds=Array(7).fill(null);
    for(let i=0;i<runs.length;i+=2){
     const x0=runs[i]%192,x1=runs[i+1]%192,row=Math.floor(runs[i]/192),lane=Math.floor(x0*7/192);
     const box=bounds[lane]||(bounds[lane]=[x0,row,x1,row]);
     box[0]=Math.min(box[0],x0);box[1]=Math.min(box[1],row);
     box[2]=Math.max(box[2],x1);box[3]=Math.max(box[3],row);
    }
    return bounds;
   });
  }
  const b=emberBounds[frame][Math.floor(x*7/192)];
  return b&&x>=b[0]-4&&x<=b[2]+4&&y>=b[1]-4&&y<=b[3]+4;
 }
 function stage2Frame(e,s){
  if(!(e?.stage2Source||e?.stage3Source||e?.stage4Source||e?.stage5Source||e?.stage6Source||e?.stage7Source||e?.stage8Source||e?.stage9Source)||s?.seg!==e.seg||s.stage!=='card'||s.cardEnding||(s.cardDown&&s.cardDown<e.start)||!(s.boss?.hp>0)||s.boss.actor!==e.actor)return null;
  const f=B.phaseAt(e.plan,s.tick-e.start);if(!f)return null;
  const a=e.art.framesByPhase[f.name],p=f.local/Math.max(1,f.duration-1);
  return {phase:f.name,frame:Math.round(a[0]+p*(a[1]-a[0]))};
 }
 function stage2Paint(ctx,e,s){
  const it=stage2Frame(e,s);if(!it)return false;
  const a=e.art,f=it.frame,[x,impactY,w,h]=e.plan.draw,{x0,y0,x1,y1}=e.plan.area;
  // The anticipation travels from the caster, then rests at the exact impact
  // position for most of the warning. Full-field source patterns are already staged.
  const ph=B.phaseAt(e.plan,s.tick-e.start),advance=ph.name==='telegraph'&&w<360?Math.min(1,ph.local/(ph.duration*.33)):1;
  const y=impactY+(e.plan.fromY-impactY)*(1-advance)*(1-advance);
  ctx.save();try{
   ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
   if(e.plan.side<0){ctx.translate(x*2+w,0);ctx.scale(-1,1);}
   if(ph.name==='telegraph'&&advance>=1){
    // Sparse source warnings sometimes end above the feet. Preview the lower part
    // of the impending stroke; leave the field and its authored gaps otherwise clear.
    const preview=a.framesByPhase.active[1],strength=Math.min(1,(ph.local-ph.duration*.33)/(ph.duration*.22));
    if(strength>0){
     ctx.save();ctx.beginPath();ctx.rect(x0,A.HEIGHT-72,x1-x0,72);ctx.clip();
     ctx.globalAlpha=.18+.28*strength;
     ctx.drawImage(a.image,(preview%a.columns)*a.cellWidth,Math.floor(preview/a.columns)*a.cellHeight,a.cellWidth,a.cellHeight,x,impactY,w,h);
     ctx.restore();
    }
   }
   ctx.drawImage(a.image,(f%a.columns)*a.cellWidth,Math.floor(f/a.columns)*a.cellHeight,a.cellWidth,a.cellHeight,x,y,w,h);
  }finally{ctx.restore();}
  return true;
 }
 function stage2Hit(e,s){
  const f=stage2Frame(e,s),{x,y}=s.player||{};
  if(f?.phase!=='active'||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(e.seg===13||e.seg===29||e.stage4Source||e.stage5Source||e.stage6Source||e.stage7Source||e.stage8Source||e.stage9Source){
   const [dx,dy,w,h]=e.plan.draw,a=e.art;
   const ix=Math.floor((e.plan.side<0?dx+w-x:x-dx)*a.cellWidth/w),iy=Math.floor((y-dy)*a.cellHeight/h);
   if(ix<0||iy<0||ix>=a.cellWidth||iy>=a.cellHeight)return false;
   if(!(e.seg===65?nearEmberCore(a,f.frame,ix,iy):(e.stage4Source||e.stage5Source||e.stage6Source||e.stage7Source||e.stage8Source||e.stage9Source)?castleHas(a.contactRuns[f.frame],ix,iy):a.contact[f.frame].includes(iy*a.cellWidth+ix)))return false;
  }
  // Chromium DPR2 rendered the silk's fine fringe below the visible hit floor
  // even at predicted alpha 106. Keep contact in its more opaque source ink.
  const threshold=e.seg===29?184:e.stage3Source?132:e.seg===13?158:e.seg===18?124:(e.stage4Source||e.stage5Source||e.stage6Source||e.stage7Source||e.stage8Source||e.stage9Source)?158:104;
  return !!source?.test({event:e,state:s,painter:stage2Paint,x,y,threshold});
 }
 function paint(ctx,event,s){
  if(event?.stage2Source||event?.stage3Source||event?.stage4Source||event?.stage5Source||event?.stage6Source||event?.stage7Source||event?.stage8Source||event?.stage9Source)return stage2Paint(ctx,event,s);
  if(event?.plan.theme!=='sequential-rootlets')return B.paint(ctx,event,s);
  const ph=B.phaseAt(event.plan,s.tick-event.start),group=B.impactIndex(event.plan,ph);
  const shim=new Proxy(ctx,{
   get(o,k){
    if(k==='drawImage')return (img,sx,sy,sw,sh,dx,dy,dw,dh)=>{
     // Reproject the already approved decal inside the correct sequential burst rows.
     // Native drawImage remains the immediate call; B's exact geometry clip stays in force.
     const groups=group===null?[0,1,2]:[group], newH=dh/3;
     for(const z of groups){
      if(sw===320&&sh===320){
       // Exactly the existing roots, enlarged within each native sequential band.
       // Only transparent donor margins are cropped. Collision replays the same draw.
       const wind=ph?.name==='telegraph';
       if(ph?.name==='active'){
        // Each of the three actual bursts gets a complete source growth beat,
        // rather than beginning the later groups from the old group's fade.
        const cell=8+Math.round((ph.local%7)*7/6);
        sx=(cell%event.art.columns)*sw;sy=Math.floor(cell/event.art.columns)*sh;
       }
       o.drawImage(img,sx+24,sy+145,262,112,dx+dw*.06,dy+z*newH+newH*(wind?.24:.11),dw*.88,newH*(wind?.52:.78));
      }else o.drawImage(img,sx,sy,sw,sh,dx,dy+z*newH,dw,newH);
     }
    };
    const v=Reflect.get(o,k,o);return typeof v==='function'?v.bind(o):v;
   },
   set(o,k,v){return Reflect.set(o,k,v,o);}
  });
  return B.paint(shim,event,s);
 }
 return Object.freeze({specs,verified,identity,plan,make,hit:(e,s)=>(e?.stage2Source||e?.stage3Source||e?.stage4Source||e?.stage5Source||e?.stage6Source||e?.stage7Source||e?.stage8Source||e?.stage9Source)?stage2Hit(e,s):B.hit(e,s,paint),paint,held:!nativeOnly});
});
