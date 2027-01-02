/* 합일 v43 · 2~9스테이지의 큰 공격(12-25 AAA 점검)
   처음 만나는 보스들의 큰 공격이 화면 아래에 뜬 작은 도형으로 보였다. 큰 먹 조각(tools/build-early-panels-v43.py)을 코드가 박자에 맞춰 움직인다.
   한 번의 공격은 '한 방(strike)'의 묶음이다. 한 방마다: 맞을 자리에 붉은 물이 들고(첫 순간부터) → 같은 붉은 붓이 차오르고 → 다 차는 틱에 조각이 먹이 되어 꽂히고 → 몇 틱 뒤 옅어져 물러난다.
   맞는 자리는 화면에 그린 먹 그대로다: 판정은 이 파일의 paint 를 그대로 되풀이해 투명도를 읽는다(HapilPhase2Source). 옅은 조각과 붉은 물은 판정에 닿지 않는다. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Early=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function bind(A,options){
 'use strict';
 const {source=null,soak=null,pour=null,looseEnds=null,hushed=null,bank=null,more=[]}=options||{}; // more: 다른 스테이지의 공격표(src/arcade-phase2-late-v43.js)
 const root=typeof globalThis!=='undefined'?globalThis:this,W=A.WIDTH,H=A.HEIGHT,RAD=Math.PI/180,DARK=140;
 const area=Object.freeze({x0:0,x1:W,y0:0,y1:H});
 // 예고 / 박자 사이. 이지는 길게, 헬은 노멀보다 조금 빠르게(난이도 규칙과 같다)
 const WARN={gentle:92,easy:92,normal:78,hell:66},GAP={gentle:1.3,easy:1.3,normal:1,hell:.86},FADE=16;
 const lerp=(a,b,t)=>a+(b-a)*t,cap=(x,a,b)=>Math.max(a,Math.min(b,x)),fit01=x=>cap(x,0,1);
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

 const rows=[
  {seg:18,actor:'violet',role:'main',stage:2,scene:'02',card:'여덟 다리의 실',theme:'violet-eight-leg-silk'},
  {seg:44,actor:'mb_04',role:'mid',stage:4,scene:'04',plain:'bell',card:'',theme:'castle-falling-towers'},
  {seg:47,actor:'p1_chaser',role:'main',stage:4,scene:'04',card:'검은 재',theme:'castle-black-ash'},
  {seg:49,actor:'p1_chaser',role:'main',stage:4,scene:'04',card:'끊어진 봉인 사슬',theme:'castle-broken-seal-chains'},
  {seg:53,actor:'mb_05',role:'mid',stage:5,scene:'05',plain:'rings',card:'',theme:'grave-rising-stones'},
  {seg:56,actor:'p1_comrade',role:'main',stage:5,scene:'05',card:'시체들로 이루어진 언덕',theme:'grave-corpse-hill'},
  {seg:58,actor:'p1_comrade',role:'main',stage:5,scene:'05',card:'익숙한 모습의 동료들',theme:'grave-comrade-delayed-echo'},
  {seg:62,actor:'mb_06',role:'mid',stage:6,scene:'06',plain:'sunflower',card:'',theme:'pillar-messenger-scorched-quills'},
  {seg:65,actor:'p1_gate',role:'main',stage:6,scene:'06',card:'기둥에 남은 불씨',theme:'pillar-gate-toppling-pillars'},
  {seg:67,actor:'p1_gate',role:'main',stage:6,scene:'06',card:'채찍 자국',theme:'pillar-gate-whip-gouges'},
  {seg:74,actor:'mb_07',role:'mid',stage:7,scene:'07',plain:'superformula',card:'',theme:'fall-mage-black-fire'},
  {seg:89,actor:'mb_08',role:'mid',stage:8,scene:'08',plain:'lissajous',card:'',theme:'ward-scream-phantom'},
  {seg:92,actor:'mask',role:'main',stage:8,scene:'08',card:'가느다란 전자음',theme:'ward-mask-thin-impulse'},
  {seg:94,actor:'mask',role:'main',stage:8,scene:'08',card:'붉은 글씨',theme:'ward-mask-bleeding-letters'},
  {seg:100,actor:'mb_09_1',role:'mid',stage:9,scene:'09-1',plain:'catenary',card:'',theme:'injection-bursting-vials'},
  {seg:103,actor:'p1_staff',role:'main',stage:9,scene:'09-1',card:'주사실',theme:'injection-closing-needles'}
 ];
 // 카드가 정말 그 스테이지의 그 이름인지. 순서가 바뀌면 엉뚱한 보스에게 붙지 않고 조용히 빠진다
 function identity(seg){
  const q=specs[seg],n=A.SEGMENTS[seg],g=n&&A.STAGES[n.stage];
  if(!q||!n||n.kind!=='card'||n.actor!==q.actor||n.name!==q.card||g?.scene!==q.scene||g.index+1!==q.stage)return null;
  if(q.role==='mid')return n.mid===true&&n.midboss===true&&n.spell===false&&n.plain===q.plain?q:null;
  return !n.mid&&n.spell&&n.scene===q.scene&&!n.formNo?q:null;
 }

 /* 한 방의 값: p 조각 · b 박자(×gap 틱) · x,y,r(도),k(배율) 꽂힌 자세 · off [dx,dy,dr,dk] 기다리는 자세 · go 꽂히러 가는 틱 · run 자라거나 달리는 틱 · live 맞는 틱
    how: free 셈으로 정한 길을 따라 움직인다(아래 free) / stab 꽂힌다 / rise 땅에서 솟는다 / grow 획이 자란다(from 어느 끝부터, flow 는 방울이 맺힌 끝이 앞장선다) / run 달려 지나간다 / flow 재가 밀려온다 / strand 사슬 / stamp 글씨
    lead 이 한 방의 붉은 예고가 시작되는 때(맞기 몇 틱 전). 없으면 처음 예고만큼. 앞의 것이 지나간 자리로 옮기게 하는 두 번째 박자에 쓴다
    foot 솟는 것의 잘린 밑동을 덮는 흙더미 · crumble 걷힐 때 토막토막 무너져 내린다 · wind 후려치기 전에 뒤로 젖히는 도 · hit [무늬,x,y,도,크기] 맞는 순간 튀는 옅은 먹
    peek 달려오기 전에 길머리로 옅은 모습을 내미는 만큼(길의 비율) · trot 발걸음의 빠르기(들썩이고 흙먼지를 남긴다)
    모두 영웅이 왼쪽 절반에 있을 때의 자리다. 오른쪽에 있으면 통째로 뒤집는다. q = {x,y} 는 공격이 시작될 때 영웅의 자리(뒤집은 뒤), q.easy 는 이지, q.hard 는 헬 */
 /* free 는 parts(n) 이 맞는 틱 n(0..live-1)에 놓인 조각들 [{p,x,y,r,k,ky,flip,g,from}…] 을 돌려준다(구르기·휘두르기·튀기·기어가기). g 는 자라는 비율, from 은 어느 끝부터.
    wait(n) 오기 전의 옅은 모습(n<0) · gone(n,v) 걷히는 모습(없으면 마지막 모습이 옅어진다) · echo 잔상 · marks [[n,x,y,먼지 크기,무게]…] 땅을 치는 틱 · hits [[n,무늬,x,y,도,크기]…] 튀는 먹 · snd 소리를 고르는 이름
    ahead 움직이기 시작한 뒤 앞길을 몇 틱 앞까지만 붉게 보일지(없으면 lead 그대로): 몸이 오면 그 몸이 곧 예고다 · puffs [[n,x,y,크기]…] 소리 없이 이는 흙먼지 · shade [[n,x,y,너비]…] 내려앉은 것의 납작한 그림자
   어느 한 방에나: shy 곧 올 것만 또렷하고 뒤의 것은 흐리다(여럿이 줄지어 내려칠 때) · dim 걷히는 모습의 진하기(없으면 .3, 무너지는 것은 .4) */
 const rows94=q=>{const step=q.easy?86:q.hard?60:72,at=[];for(let x=q.x%step;x<W-8;x+=step)if(x>12)at.push(x);return at;}; // 붉은 글씨: 줄기 하나는 영웅 위에서 흘러내린다
 // 사슬: 굽은 정도를 셈에 넣어 한 줄이 영웅이 선 자리를 지나게 한다
 const rows49=q=>{const pitch=q.easy?134:q.hard?110:116,at=[];for(let x=q.x%pitch-(q.x%pitch>70?pitch:0),i=0;x<W+10;x+=pitch)if(x>-14&&(!q.easy||at.length<3))at.push(x-30*Math.sin(q.y*.0118+.9+i++*.12));return at;};
 /* 채찍: 보스의 손에서 부챗살로 나온다. 한 줄은 영웅이 선 자리를 지나고, 나머지는 영웅의 높이에서 114픽셀씩 떨어져 좌우로 번갈아 내려친다.
    영웅을 겨눈 줄이 마지막이다. 원화의 휜 획은 손에서 512픽셀(길이의 0.8)에서 곧은 줄과 만난다 */
 const ROOT=[180,64];
 const rows67=q=>{const [bx,by]=ROOT,y=Math.max(q.y,420),step=q.easy?132:q.hard?108:114,at=[];for(let i=-3;i<4;i++){const x=q.x+i*step;if(x>-26&&x<W+26)at.push([x,y,Math.abs(i),i]);}
  return at.sort((a,b)=>b[2]-a[2]||a[3]-b[3]).slice(q.easy?-3:-4).map(([x,yy,far])=>({r:Math.atan2(yy-by,x-bx)/RAD,far}));};
 const attacks={
  // 여덟 다리: 양옆에서 거미 다리가 한 쌍씩 내려와 찍는다. 다리와 다리 사이 길이 옆으로 옮겨 가고, 마지막 쌍은 영웅이 서 있던 자리를 찍는다
  18:{gap:15,live:11,thud:1,strikes:q=>[0,1,2,3].flatMap(i=>{const y=[212,330,448,566][i],m=i<3?[168,128,164][i]:q.x>=120?q.x-58:q.x+66,l=Math.min(m-206,-10),r=Math.max(m+212,W+12),dip=i<3?16:66;return [ // 뿌리는 늘 화면 밖, 모자라면 다리가 길어진다. 마지막 왼 다리는 바닥을 긁는다
    {p:'leg',b:i,x:l,y:y+dip,r:-4+i%2*7,k:(m-45-l)/212,ky:.76,off:[-26,-34,-30,0],go:5,at:[m-40,y+dip-4],hit:['splash',m-45,y+dip-2,0,74]},
    {p:'leg',b:i,x:r,y:y-4,r:4-i%2*7,k:(r-m-34)/212,ky:.84,flip:true,off:[26,-34,30,0],go:5,at:[m+34,y],hit:['splash',m+36,y+2,0,82]}];})},
  // 무너지는 성: 성탑이 하늘에서 하나씩 떨어져 박힌다. 마지막 하나는 피해 선 가장자리로 떨어진다
  44:{gap:13,live:12,thud:2,strikes:q=>[[280,232,0],[168,330,1],[292,396,2],[186,496,3],[294,580,4],[66,512,6.4,46]].filter((v,i)=>!q.easy||i&&i<5).map(([x,y,b,lead],i)=>
    ({p:i%2?'keep':'tower',b,lead,x,y,r:[-5,4,3,-6,5,-4][i],k:1,off:[10,-430,14,0],go:13,stay:true,crumble:true,at:[x,y+60,1.35],hit:['spray',x,y+58,0,150]}))},
  // 검은 재: 오른쪽 위에서 재가 산사태처럼 쏟아져 내린다
  47:{gap:1,live:0,thud:1,strikes:q=>[{how:'flow',p:'smoke',b:0,run:52,live:52,x:262,y:320,r:97,wide:262,long:300,puffs:22}]},
  // 끊어진 봉인 사슬: 사슬이 하나씩 위에서 후려치며 내려온다. 하나는 영웅 위로. 사이의 굽은 길이 산다
  49:{gap:15,live:15,thud:1,strikes:q=>rows49(q).map((x,i)=>
    {const phase=.9+i*.12,foot=x+30*Math.sin((H-34)*.0118+phase);return {how:'strand',p:'ring',b:[1,0,2,1][i],x,bend:30,phase,run:7,live:22,k:1,at:[foot,H-20,1],hit:['spray',foot,H-30,0,132]};})},
  // 솟는 묘비: 묘비가 영웅 쪽으로 차례로 솟아오른다. 마지막은 피해 선 가장자리
  53:{gap:14,live:13,thud:2,strikes:q=>[[278,250,0],[160,330,1],[292,420,1],[cap(q.x+6,58,186),cap(q.y+34,500,592),2],[292,628,3],[66,630,5.2,46]].filter((v,i)=>!q.easy||i&&i<5).map(([x,y,b,lead],i)=>
    ({how:'rise',p:'grave',b,lead,x,y,r:[-6,5,-4,6,4,-5][i],k:[.92,.9,1,.98,1.08,1][i],run:4,foot:'soil',at:[x,y-14,1.1],hit:['spray',x,y-22,0,124]}))},
  // 시체 언덕: 오른쪽 바닥에서 두개골 언덕이 밀려 올라오고, 그것이 꺼질 무렵 왼쪽에서 작은 언덕이 솟는다
  56:{gap:15,live:0,thud:2,strikes:q=>[{how:'rise',p:'hill',b:0,x:-20,y:H+16,r:0,k:1.12,run:24,live:42,step:3,at:[270,H-4,1.5]},
    {how:'rise',p:'hill',b:4,lead:58,x:214,y:H+14,r:0,k:.64,flip:true,run:18,live:32,step:3,at:[70,H-4,1.2]}].slice(0,q.easy?1:2)},
  // 익숙한 동료들: 나란히 달려오는 동료의 그림자. 한 자리만 비어 있고, 잠시 뒤 메아리는 다른 자리를 비운다
  58:{gap:64,live:0,thud:1,strikes:q=>[[135,4,0],[225,0,0],[315,8,0],[45,6,1],[225,0,1],[315,8,1]].map(([x,late,b],i)=>
    ({how:'run',p:['mate','mate3','mate2','mate3','mate2','mate'][i],b,late,lead:b?48:0,x,y:-40,to:[x,H+320],r:0,k:[.9,.94,.88,.94,.9,.92][i],flip:i%3===2,run:26,live:26,peek:.18,trot:1.15}))},
  // 깃펜: 커다란 깃펜 두 자루가 양쪽에서 마주 가로줄을 긋는다. 마지막 한 줄은 영웅이 서 있던 높이. 줄과 줄 사이에 선다
  62:{gap:24,live:22,thud:0,strikes:q=>{const y=cap(q.y,470,548);return [[-196,0,1],[92,0,0],[-98,1,0],[-294,1,1],[0,2.1,1]].map(([d,...v])=>[d>0?H-20-y:d,...v]).filter((v,i)=>!q.easy||i!==3).map(([d,b,right],i)=>
    ({how:'grow',p:'line',b,x:right?370:-10,y:y+d,r:[-2,2,-1,1,-1][i],k:1,ky:d?1:1.24,flip:!right,run:12,from:'end',pen:'quill',hit:['spray',right?64:W-64,y+d,right?-90:90,96]}));}},
  // 불씨가 남은 기둥: 벽에 선 기둥이 좌우에서 번갈아 넘어진다
  65:{gap:18,live:13,thud:2,strikes:q=>[[1,250],[-1,358],[1,468],[-1,588]].filter((v,i)=>!q.easy||i).map(([d,y],i)=>
    ({p:'pillar',b:i,x:d>0?W+14:-14,y,r:d>0?-90:90,k:1,off:[0,0,d>0?84:-84,0],go:15,fall:2.6,stay:true,crumble:true,at:[d>0?W-132:132,y+22,1.35]}))},
  // 채찍 자국: 보스의 손에서 나온 채찍이 좌우로 번갈아 후려친다. 마지막 한 줄은 영웅이 서 있던 자리. 자국과 자국 사이로 비켜난다
  67:{gap:13,live:15,thud:1,strikes:q=>rows67(q).map(({r,far},i,all)=>{const c=Math.cos(r*RAD),n=Math.sin(r*RAD),side=r>90?1:-1;return (
    {how:'grow',p:'lash',b:i+(i===all.length-1?.4:0),x:ROOT[0]-8*c,y:ROOT[1]-8*n,r,k:1,ky:side,run:4,from:'start',tip:190,wind:-26*side,back:true,at:[ROOT[0]+430*c,ROOT[1]+430*n],hit:['spray',ROOT[0]+590*c,Math.min(H-24,ROOT[1]+590*n),r-90,104]});})},
  // 검은 불기둥: 한 칸 건너 솟고, 꺼지면 비어 있던 칸에서 솟는다
  74:{gap:50,live:18,thud:1,strikes:q=>[[45,0],[225,0],[135,1],[315,1],[45,2],[225,2]].slice(0,q.easy?4:6).map(([x,b],i)=>
    ({how:'rise',p:i%2?'fire2':'fire',b,lead:b?42:0,x,y:H+10,r:0,k:[.8,.84,.84,.8,.84,.8][i],ky:[1.02,1.16,1.12,1.04,1.1,1.14][i],flip:i>1,run:6,sway:.45,at:[x,H-30,1.2]}))},
  // 비명의 환영: 환자복의 유령이 팔을 뻗고 비스듬히 날아 지나간다. 영웅 쪽, 먼 쪽, 다시 영웅 쪽. 다음 길은 앞의 유령이 지나간 뒤에야 붉어진다
  89:{gap:76,live:0,thud:1,strikes:q=>[0,1,2].slice(0,q.easy?2:3).map(b=>{const far=b===1,x=far?262:98;return (
    {how:'run',p:'ghost',b,lead:b?60:0,x:x+(far?74:-74),y:-130,to:[x+(far?-52:52),H+170],r:far?-118:118,k:.94,flip:far,run:30,live:30,peek:.2});})},
  // 가느다란 전자음: 심전도가 영웅의 높이를 겨눠 가로로 달린다
  92:{gap:18,live:20,thud:0,strikes:q=>{const y=cap(q.y,430,592);return [[y-232,'pulse2'],[y-116,'pulse'],[y,'pulse2']].map(([h,p],i)=>
    ({how:'grow',p,b:i,x:-2,y:h,r:0,k:1,run:13,from:'start'}));}},
  // 붉은 글씨: 위에 쓰인 붉은 글씨가 검게 번져 줄기로 흘러내린다. 줄기 사이에 선다
  94:{gap:13,live:22,thud:0,strikes:q=>rows94(q).flatMap((x,i)=>{const b=[1,0,2,1,0,2][i];return [
    {how:'grow',p:'drip'+i%2,b,x,y:96,r:0,k:1,ky:i%2?1.18:.99,run:11,from:'start',flow:true,at:[x,H-20,.8]},
    {how:'stamp',p:'word'+i%3,b,x,y:86,r:[-6,5,-3][i%3],k:q.hard?.72:.86}];})},
  // 터지는 약병: 약병이 떨어져 깨지며 먹과 유리가 튄다. 마지막 하나는 피해 선 가장자리
  100:{gap:13,live:12,thud:2,strikes:q=>[[262,248,0],[150,312,1],[300,392,1],[184,444,2],[286,528,3],[164,582,3.4],[58,540,5.8,46]].filter((v,i)=>!q.easy||i!==2&&i!==6).map(([x,y,b,lead],i)=>
    ({p:'burst',pre:'vial',after:'pool',b,lead,x,y,r:i*53,k:1.06,off:[0,-380,-30+i*17,.1],go:16,pop:3,at:[x,y,1]}))},
  // 주사실: 바늘 다섯이 영웅이 선 자리를 겨눠 모여든다. 마지막 바늘은 한 박자 쉬고 곧게 꽂힌다. 옆으로 비켜난다
  103:{gap:9,live:12,thud:1,strikes:q=>{const x=cap(q.x,44,180),y=cap(q.y,380,600);return [-52,-26,0,26,52].filter((a,i)=>!q.easy||i%2===0||i===1).map(a=>{const s=Math.sin(a*RAD),c=Math.cos(a*RAD);
    return {p:'needle',b:[2,0,5.2,1,3][(a+52)/26]*(q.easy?.8:1),x:x-s*30,y:y+c*30,r:a,k:1,off:[s*250,-c*250,0,0],go:6,at:[x-s*24,y+c*24,.8],hit:['splash',x-s*30,y+c*30,a,96]};});}}
 };
 for(const book of more){ // 뒤 스테이지의 표를 잇는다. 같은 구간이 두 번 나오면 곧바로 알린다
  const late=book(A,{W,H,RAD,lerp,cap,fit01,rnd});
  for(const r of late.rows)if(attacks[r.seg]||!late.attacks[r.seg])throw Error('big attack table clash '+r.seg);
  rows.push(...late.rows);Object.assign(attacks,late.attacks);
 }
 const specs=Object.freeze(Object.fromEntries(rows.map(r=>[r.seg,Object.freeze(r)])));
 const has=seg=>Object.hasOwn(attacks,seg);

 function plan(seg,s,side){
  side=side>=0?1:-1;
  const def=attacks[seg],tier=s.difficulty,warn=WARN[tier];if(!def||!warn)return null;
  const p=s.player||{},x=Number.isFinite(p.x)?p.x:180,q={x:side>0?x:W-x,y:Number.isFinite(p.y)?p.y:540,easy:tier==='gentle'||tier==='easy',hard:tier==='hell',pace:GAP[tier]};
  let last=0;
  const strikes=def.strikes(q).map(k=>{
   const T=warn+Math.round((k.b||0)*def.gap*GAP[tier]+(k.late||0)),live=k.live||def.live||12;last=Math.max(last,T+live);
   return Object.freeze({how:'stab',r:0,k:1,go:0,run:0,...k,T,live,lead:k.lead?Math.round(k.lead*GAP[tier]):warn,...(k.ahead?{ahead:Math.round(k.ahead*GAP[tier])}:{})});
  });
  return Object.freeze({ok:true,theme:specs[seg].theme,difficulty:tier,area,side,seg,timing:Object.freeze([warn,last-warn,FADE+8]),strikes:Object.freeze(strikes)});
 }

 // ── 그리기 ──
 // 조각의 한 겹을 놓는다. from..to 는 보일 구간(붓결 방향의 비율): 원화의 정수 픽셀로 잘라야 판정이 같은 자리를 읽는다
 const WRITTEN=/^(word\d|seal|(no|halt)(-mark)?)$/; // 글씨와 부적·도장 자국은 판을 통째로 뒤집어도 거꾸로 쓰이지 않는다(자리만 옮긴다)
 function cell(ctx,e,name,layer,pose,from=0,to=1,nib=null){
  const q=e.art.pieces[name],c=q[layer];if(!c)return;
  const z=layer==='red'?e.art.scale/2:e.art.scale,[px,py]=q.pivot,flip=!!pose.flip!==(e.plan.side<0&&WRITTEN.test(name));
  let [sx,sy,sw,sh]=c;
  if(q.axis==='x'){const a=Math.round(sw*from),b=Math.round(sw*to);sx+=a;sw=b-a;}else{const a=Math.round(sh*from),b=Math.round(sh*to);sy+=a;sh=b-a;}
  if(sw<1||sh<1)return;
  ctx.save();ctx.translate(pose.x,pose.y);if(pose.r)ctx.rotate(pose.r*RAD);ctx.scale(flip?-pose.k:pose.k,pose.ky);
  if(nib){const [m,w]=nib;if(q.axis==='x'){ctx.translate(0,m);ctx.scale(1,w);ctx.translate(0,-m);}else{ctx.translate(m,0);ctx.scale(w,1);ctx.translate(-m,0);}} // 붓끝: 가운데 줄로 모은다
  ctx.drawImage(e.art.image,sx,sy,sw,sh,(sx-c[0])/z-px,(sy-c[1])/z-py+(pose.dy||0),sw/z,sh/z);
  ctx.restore();
 }
 const size=(e,name,layer)=>{const q=e.art.pieces[name],c=q[layer],z=layer==='red'?e.art.scale/2:e.art.scale;return {px:q.axis==='x'?c[2]:c[3],z,long:(q.axis==='x'?c[2]:c[3])/z};};
 const WIND=20;
 const pose=(k,x=k.x,y=k.y,r=k.r,z=k.k)=>({x,y,r,k:z,ky:(k.ky||k.k)*z/k.k,flip:k.flip,dy:0});
 const whole=a=>({...a,r:a.r||0,k:a.k||1,ky:a.ky||a.k||1,dy:0});
 // free 의 조각 하나. g 가 있으면 그만큼만 자란 획이다
 function part(ctx,e,a,layer){
  if(a.g===undefined){cell(ctx,e,a.p,layer,a);return;}
  const g=fit01(a.g);if(g>0)stroke(ctx,e,a.p,layer,a,a.from==='end'?{from:1-g,to:1}:{from:0,to:g},g,a.tip||0);
 }
 const TILT=2.4;
 const running=(k,n)=>{const g=n/k.run,beat=k.trot?Math.sin(n*k.trot+k.x):0;return pose(k,lerp(k.x,k.to[0],g),lerp(k.y,k.to[1],g)-(k.trot?4*Math.abs(beat):0),k.r+TILT*beat);}; // 걸음마다 들썩인다
 // 이 틱에 이 한 방이 어디에 어떤 모습으로 있나. state: wait(옅은 조각) / live(먹, 맞는다) / spent(걷힌다)
 function look(k,t){
  const n=t-k.T;
  if(k.how==='free'){
   const v=n<k.live?0:(n-k.live+1)/(FADE+1);if(n<-k.lead||v>=1)return null;
   const list=n<0?k.wait&&k.wait(n):v?k.gone?k.gone(n,v):k.parts(k.live-1):k.parts(n);
   return list&&list.length?{state:n<0?'wait':v?'spent':'live',n,v,list:list.map(whole)}:null;
  }
  if(k.how==='flow'||k.how==='strand')return n<0?null:n<k.live?{state:'live',n}:n<k.live+FADE?{state:'spent',n,v:(n-k.live+1)/(FADE+1)}:null;
  if(n<0){
   if(k.peek){ // 길머리에 옅은 모습으로 나타났다가, 물러섰다가, 달려온다: 무엇이 오는지 먼저 보인다
    if(n<-k.lead)return null;
    const u=fit01((n+k.lead)/16),w=fit01((n+12)/12),g=k.peek*(1-(1-u)*(1-u))*(1-w*w);
    return {state:'wait',n,p:k.p,at:pose(k,lerp(k.x,k.to[0],g),lerp(k.y,k.to[1],g)+2.5*Math.sin(n*.09+k.x))};
   }
   if(k.wind){const w=n+WIND;if(w<0)return null;const u=w/WIND,e=Math.sin(Math.min(1,u*1.35)*Math.PI/2)*(1-Math.pow(u,6));return {state:'wait',n,p:k.p,at:pose(k,k.x,k.y,k.r+k.wind*e),grow:.22+.2*u};} // 젖혔다가
   if(!k.off||n<-k.lead)return null;
   const u=k.go?fit01((n+k.go)/k.go):0,pull=k.go?fit01((n+k.go+14)/14)*(1-u):0,e=Math.pow(u,k.fall||2.2),w=(1-e)*(1+.16*pull),[dx,dy,dr,dk]=k.off;
   return {state:'wait',n,p:k.pre||k.p,at:pose(k.pre?{...k,ky:0}:k,k.x+dx*w,k.y+dy*w,(k.pre?0:k.r)+dr*w,(k.pre?1:k.k)*(1+dk*w))};
  }
  const v=n<k.live?0:(n-k.live+1)/(FADE+1);if(v>=1)return null;
  const state=v?'spent':'live',hard=Math.exp(-n/2.6);
  if(k.how==='run')return v?null:{state,n,v,p:k.p,at:running(k,n)};
  if(k.how==='grow'||k.how==='stamp'){const g=k.run?fit01((n+1)/k.run):1;return {state,n,v,p:k.p,at:pose(k),grow:(1-Math.pow(1-g,1.4))*(k.back&&v?Math.pow(1-v,.7):1)};} // 채찍은 손으로 되감긴다
  if(k.how==='rise'){
   let g=fit01((n+1)/k.run);if(k.step)g=(Math.floor(g*k.step*.999)+Math.pow(g*k.step%1||1,.5))/k.step;
   return {state,n,v,p:k.p,at:pose(k,k.x,k.y,k.r+(k.sway||0)*Math.sin(n*.55+k.x)),up:fit01(g)*(k.foot?1:1-v*.35)};
  }
  const a=pose(k,k.x+2.4*hard*Math.sin(n*2.3),k.y+2.4*hard*Math.cos(n*1.9),k.r);
  if(k.pop){const z=Math.min(1,.55+.45*(n+1)/k.pop);a.k*=z;a.ky*=z;}
  if(v&&k.off&&!k.stay&&!k.pre){const w=.45*v*v;a.x+=k.off[0]*w;a.y+=k.off[1]*w*.4;a.r+=k.off[2]*w;}
  return {state,n,v,p:v&&k.after?k.after:k.p,at:a};
 }
 // 조각에서 지금 보일 구간과, 그 구간을 놓을 때 밀어 줄 길이. 솟는 것은 잘린 자리가 늘 땅에 붙고, 흐르는 것은 맺힌 끝이 앞장선다
 function shown(e,k,name,layer,g){
  if(k.how==='rise'){const {px,z}=size(e,name,layer),low=Math.min(px,Math.round((e.art.pieces[name].pivot[1]+2)*z)),n=Math.max(1,Math.round(low*g));return {from:0,to:n/px,dy:(low-n)/z};} // 자르는 자리는 그림의 끝이 아니라 땅이다
  if(k.flow){const {px,z}=size(e,name,layer),n=Math.max(1,Math.round(px*g));return {from:1-n/px,to:1,dy:-(px-n)/z};}
  return k.from==='end'?{from:1-g,to:1,dy:0}:{from:0,to:g,dy:0};
 }
 // 자라는 획의 앞머리. 원화를 곧게 자른 금이 보이지 않게, 마지막 토막을 가늘게 썰어 가운데 줄로 모은다: 붓끝이 앞장선다
 const NIB=40,CUTS=20,THIN=60;
 const middle=(q,f)=>{const m=q.mid,at=cap(f,0,1)*(m.length-1),i=Math.floor(at);return lerp(m[i],m[Math.min(m.length-1,i+1)],at-i);};
 function stroke(ctx,e,name,layer,at,w,g,long=0){ // long: 채찍처럼 길게 가늘어지는 끝(논리 px)
  const q=e.art.pieces[name],L=size(e,name,layer).long,far=w.from>0||w.to<1,nib=long||NIB,tip=Math.min(nib/L,g*(long?.9:.7)),blunt=fit01((1-g)*L/nib),back=w.from>0;
  if(!q.mid||!far||!(tip>0)){cell(ctx,e,name,layer,at,w.from,w.to);return;}
  if(back)cell(ctx,e,name,layer,at,w.from+tip,w.to);else cell(ctx,e,name,layer,at,w.from,w.to-tip);
  const base=ctx.globalAlpha,pale=base<.99,lap=pale?0:1.5/size(e,name,layer).px,forked=/^crack/.test(name),cuts=!pale&&!forked&&ctx.canvas&&ctx.canvas.width>W*1.3?THIN:CUTS; // 선명한 화면에서는 세 배로 가늘게 썬다: 넓은 쇳물의 둥근 끝이 층계로 보였다(1-1 9차 심사). 판정을 재는 작은 판은 그대로다. 갈래가 멀리 벌어진 획은 가운데로 모으면 갈래가 층계로 끌려온다: 모으지 않고 번지듯 옅어진다 // 진한 먹은 토막끼리 한 픽셀 남짓 겹친다: 맞댄 금이 비치지 않게. 옅은 것은 겹치면 사다리 무늬가 선다
  for(let i=0;i<cuts;i++){
   const a=i/cuts,b=(i+1)/cuts,u=(i+.5)/cuts,z=1-blunt*(long?u*(pale?1:.76):1-Math.sqrt(1-u*u)),from=back?w.from+tip*(1-b):w.to-tip*(1-a),to=back?w.from+tip*(1-a):w.to-tip*(1-b);
   if(forked)ctx.globalAlpha=base*(1-blunt*u*u);
   cell(ctx,e,name,layer,at,back?from:Math.max(0,from-(forked?0:lap)),back&&!forked?Math.min(1,to+lap):to,forked?null:[middle(q,(from+to)/2),z]);
  }
  ctx.globalAlpha=base;
 }
 function piece(ctx,e,k,q,layer){
  const g=q.up!==undefined?q.up:q.grow;
  if(g===undefined){if(q.state==='spent'&&k.crumble&&ctx.canvas)crumble(ctx,e,q,layer);else cell(ctx,e,q.p,layer,q.at);}
  else{const w=shown(e,k,q.p,layer,g);stroke(ctx,e,q.p,layer,{...q.at,dy:w.dy},w,g,k.tip);}
  if(k.foot&&e.art.pieces[k.foot]){const z=k.k*(.72+.28*fit01((q.n+1)/k.run));cell(ctx,e,k.foot,layer,{x:k.x,y:k.y,r:k.r,k:z,ky:z,flip:k.flip,dy:0});} // 솟은 자리의 흙더미가 잘린 밑동을 덮는다
 }
 // 돌과 숯과 얼음은 조각조각 깨져 내린다: 금은 삐뚤빼뚤한 그물이고(네모 토막은 벽돌로 읽혔다), 위쪽 조각부터 옆으로 구르며 떨어진다(맞지 않는 모습이라 화면에만)
 const COLS=3;
 function crumble(ctx,e,q,layer){
  if(layer!=='ink')return;
  const v=q.v,m=e.art.pieces[q.p],[cx,cy,cw,ch]=m.ink,ROWS=cap(Math.round(ch/cw*2),3,6),z=e.art.scale,[px,py]=m.pivot,at=q.at,lie=Math.abs(at.r)>45,cos=Math.cos(at.r*RAD),sin=Math.sin(at.r*RAD);
  const own=Math.round(at.x)*3+Math.round(at.y); // 나란히 놓인 것들이 똑같은 금으로 깨지지 않게
  // 금이 만나는 점. 가장자리의 점은 가장자리 위에서만 움직인다
  const knot=(i,j)=>[cw*(j+(j>0&&j<COLS?.8*(rnd(i*13+j*5+3+own)-.5):0))/COLS,ch*(i+(i>0&&i<ROWS?.9*(rnd(i*7+j*11+1+own)-.5):0))/ROWS];
  for(let i=0;i<ROWS;i++)for(let j=0;j<COLS;j++){
   const net=[knot(i,j),knot(i,j+1),knot(i+1,j+1),knot(i+1,j)],xs=net.map(p=>p[0]),ys=net.map(p=>p[1]),x0=Math.floor(Math.min(...xs)),y0=Math.floor(Math.min(...ys)),w=Math.ceil(Math.max(...xs))-x0,h=Math.ceil(Math.max(...ys))-y0;
   const mx=xs.reduce((a,b)=>a+b)/4,my=ys.reduce((a,b)=>a+b)/4,way=(j-(COLS-1)/2)+(rnd(i*9+j)-.5)*1.4,far=lie?i/ROWS:(ROWS-1-i)/ROWS; // 가운데 칸에서 먼 조각일수록 멀리 구른다
   const sx=(at.flip?-1:1)*at.k*(mx/z-px),sy=at.ky*(my/z-py);
   ctx.save();
   ctx.translate(at.x+sx*cos-sy*sin+way*(lie?5:15)*v*(1+far),at.y+sx*sin+sy*cos+(10+34*far)*v*v+rnd(i+j*5)*6*v); // 떨어지는 쪽은 늘 화면 아래
   ctx.rotate(at.r*RAD+way*(.2+.4*far)*v);ctx.scale((at.flip?-at.k:at.k)/z,at.ky/z);
   ctx.beginPath();net.forEach(([x,y],n)=>n?ctx.lineTo(x-mx,y-my):ctx.moveTo(x-mx,y-my));ctx.closePath();ctx.clip();
   ctx.drawImage(e.art.image,cx+x0,cy+y0,w,h,x0-mx,y0-my,w,h);
   ctx.restore();
  }
 }
 // 사슬: 고리를 굽은 길을 따라 이어 붙인다. reach 는 끝이 내려온 길이. 몇 고리마다 찢어진 부적이 매달린다
 const LINK=49;
 function strand(ctx,e,k,layer,reach,shake,rest){
  const pitch=LINK*k.k,n=Math.ceil((H+90)/pitch),low=Math.floor((reach+24)/pitch),last=rest?n:low-low%2,x=y=>k.x+k.bend*Math.sin(y*.0118+k.phase)+shake*Math.sin(y*.031+shake);
  for(let i=0;i<n;i++){
   const y=-24+i*pitch;if(y>reach||i>last)break;
   const a=Math.atan2(x(y+6)-x(y-6),12)/RAD,end=i===last&&!rest; // 끝 갈고리는 넓은 고리가 놓일 자리에만 선다: 붉은 예고 밖으로 나가지 않게
   cell(ctx,e,end?'end':i%2?'side':'ring',layer,{x:x(y),y:end?y-11:y,r:-a,k:end?.5:k.k,ky:end?.5:k.k,dy:0}); // 앞장선 끝 고리는 앞 고리에 걸려 있다
   if(layer==='rim'&&!end&&i%4===((k.x>>3)&3)&&e.art.pieces.seal)cell(ctx,e,'seal','rim',{x:x(y)+9,y:y+12,r:-a+(i%8<4?14:-11)+shake*1.4,k:k.k,ky:k.k,dy:0});
  }
 }
 // 재의 산사태: 연기 덩이들이 앞줄부터 겹겹이 밀려 내려온다
 const front=(k,n)=>lerp(-H*.62,H*.62+k.long,n/k.run);
 function flow(ctx,e,k,n,layer){
  const c=Math.cos(k.r*RAD),s=Math.sin(k.r*RAD),head=front(k,n);
  for(let i=0;i<k.puffs;i++){
   const back=Math.floor(i/4)*(k.long/(k.puffs/4))+rnd(i)*22,across=((i%4+.5)/4-.5)*k.wide*.86+(rnd(i+40)-.5)*26+(Math.floor(i/4)%2?16:-16),u=head-back;
   const z=(.78+.3*rnd(i+80))*(1-.12*back/k.long);
   cell(ctx,e,i%3===1?'cloud':'smoke',layer,{x:k.x+c*u-s*across,y:k.y+s*u+c*across,r:rnd(i+9)*360+n*(rnd(i+20)-.5)*5,k:z,ky:z,flip:i%2===1,dy:0});
  }
 }
 const moving=k=>k.how==='run'||k.how==='flow';
 /* 지나가는 것의 예고: 지나갈 자리를 겹쳐 찍어 그림자 하나로 만들고 붉은 물을 먹인다(곧은 띠가 아니라 그 몸이 쓸고 갈 모양).
    공격마다 한 번, 한 프레임에 한 길씩 굽는다. 같은 길을 달리는 것끼리는 나눠 쓴다. */
 const roads=new WeakMap();
 // 물이 번진 가장자리: 길을 가로로 얇게 썰어 두 옆으로 2~11픽셀씩 밀어 겹친다(both 면 세로로도 썰어 위아래로). 맞는 자리에서 안쪽으로 줄어드는 곳은 없다
 const wave=(y,seed)=>{const at=(q,n)=>{const i=Math.floor(q),f=q-i,u=f*f*(3-2*f);return lerp(rnd(i+n),rnd(i+1+n),u);};return .62*at(y/31,seed)+.38*at(y/9,seed+57);};
 function ragged(doc,mask,seed,both,hem=9){ // hem: 가장자리가 들쭉날쭉한 폭
  const out=doc.createElement('canvas');out.width=W;out.height=H;const g=out.getContext('2d');if(!g)return mask;
  g.drawImage(mask,0,0);
  for(let y=0;y<H;y+=2)for(const [way,n] of [[-1,seed],[1,seed+400]])g.drawImage(mask,0,y,W,2,way*(2+Math.round(hem*wave(y,n))),y,W,2);
  if(both)for(let x=0;x<W;x+=2)for(const [way,n] of [[-1,seed+800],[1,seed+1200]])g.drawImage(mask,x,0,2,H,x,way*(2+Math.round(hem*wave(x,n))),2,H);
  return out;
 }
 // 곧게 달리는 몸이 쓸고 갈 자리. 틱마다 찍으면 가장자리에 톱니가 선다 → 한 번 찍고, 찍은 것을 절반·반의반씩 밀어 겹쳐 빈틈없이 잇는다
 const HALF=.5,OUT=290;
 function sweep(doc,ctx,e,k){
  const c=doc.createElement('canvas');c.width=(W+OUT*2)*HALF;c.height=(H+OUT*2)*HALF;const g=c.getContext('2d');if(!g)return;
  const u=(k.live-1)/k.run,dx=(k.to[0]-k.x)*u,dy=(k.to[1]-k.y)*u;
  g.save();g.scale(HALF,HALF);g.translate(OUT,OUT);for(const r of k.trot?[-TILT,TILT]:[0])cell(g,e,k.p,'red',pose(k,k.x,k.y,k.r+r));g.restore();
  for(let n=1024;n>=2;n/=2)g.drawImage(c,dx*HALF/n,dy*HALF/n);
  ctx.drawImage(c,OUT*HALF,OUT*HALF,W*HALF,H*HALF,0,0,W,H);
 }
 function road(doc,e,k,t){
  const book=roads.get(e),key=[k.p,k.x,k.y,k.flip].join();
  if(book.by.has(key))return book.by.get(key);
  if(book.at===t)return null;book.at=t;
  let mask=doc.createElement('canvas');mask.width=W;mask.height=H;
  const c=mask.getContext('2d');let wet=null;
  if(c){
   if(k.how==='flow')for(let n=0;n<=k.run;n+=4)flow(c,e,k,n,'red');
   else{sweep(doc,c,e,k);mask=ragged(doc,mask,Math.round(k.x));}
   wet=soak(doc,mask,(k.x>>4)%7);if(wet)wet.mask=mask;
  }
  book.by.set(key,wet);return wet;
 }
 /* 길이 여럿이면 종이 한 장에 모아 한 번만 칠한다(겹쳐 진해진 띠는 금처럼 보인다): 늦게 올 것부터 깔고, 먼저 올 것이 제 자리를 비우고 덮는다.
    지나간 자리는 걷히고, 앞길은 몸이 닿을 때까지 붉다 */
 function rivers(ctx,e,t){
  const list=e.plan.strikes.filter(k=>moving(k)&&t>=k.T-k.lead&&t<k.T+k.live).sort((a,b)=>b.T-a.T);if(!list.length)return;
  const doc=ctx.canvas.ownerDocument,brush=root.HapilInkBrush;
  if(!soak||!pour||!doc||!brush||!brush.ready||!brush.ready()){ // 붓 그림이 없으면 조각의 붉은 겹만 성기게
   for(const k of list){ctx.globalAlpha=k.how==='flow'?.3:.16;for(let i=0;i<=k.run;i+=k.how==='flow'?4:1)if(k.how==='flow')flow(ctx,e,k,i,'red');else cell(ctx,e,k.p,'red',look(k,k.T+Math.min(i,k.live-1)).at);}
   return;
  }
  let book=roads.get(e);if(!book)roads.set(e,book={at:-1,by:new Map(),sheet:null});
  if(!book.sheet){book.sheet=doc.createElement('canvas');book.sheet.width=W;book.sheet.height=H;}
  const g=book.sheet.getContext('2d');if(!g)return;
  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
  for(const k of list){
   const wet=road(doc,e,k,t),n=t-k.T;if(!wet)continue;
   const y=n<0?0:Math.round(cap(k.how==='flow'?k.y+Math.sin(k.r*RAD)*front(k,n)-84:lerp(k.y,k.to[1],n/k.run)-70,0,H)),a=fit01((n+k.lead+1)/8);
   g.globalCompositeOperation='destination-out';for(let i=0;i<8&&y+i*9<H;i++){const top=y+i*9,h=i<7?Math.min(9,H-top):H-top;g.globalAlpha=y?a*(i+.5)/8:a;g.drawImage(wet.mask,0,top,W,h,0,top,W,h);}g.globalCompositeOperation='source-over';
   pour(g,wet,fit01((n+k.lead+1)/k.lead),a,y);
  }
  if(looseEnds)looseEnds(g); // 붉은 물이 판의 위아래 끝에서 자로 자른 듯 끝나지 않게(12-31)
  ctx.globalAlpha=1;ctx.drawImage(book.sheet,0,0);
 }
 /* free 의 붉은 예고. 튀고 휘돌고 되돌아오는 길이라 시간으로 썬다: BIN 틱마다 그동안 몸이 덮을 자리를 작은 그림에 찍어 두고, 맞을 때가 가까운 자리일수록 진하게 물들인다.
    아직 먼 자리는 lead 틱 전에야 붉어지고, 지나간 자리는 걷힌다. 공격 전체가 종이 한 장이라 길이 겹쳐도 더 붉어지지 않는다(가장 먼저 올 것의 진하기) */
 const BIN=5,DIV=4,STILL=2,RISE=16,tides=new WeakMap(); // RISE: 붉은 물이 다 배어 나오는 틱. 짧으면 앞으로 나아가는 물의 끝에 칸칸이 층이 진다
 // 맞기 시작한 지 n 틱에 몸이 닿을 자리는 몇 틱 전부터 붉은가
 const leadAt=(k,n)=>k.ahead?Math.min(k.T+Math.max(0,n),Math.max(k.ahead,Math.round(k.lead-1.5*Math.max(0,n)))):k.lead; // 공격이 시작되기 전으로는 거슬러 가지 않는다
 /* from..to 틱에 몸이 새로 덮을 자리를 찍는다. 방금 찍은 데서 거의 안 움직인 조각은 건너뛴다(긴 팔은 조금만 돌아도 끝이 멀리 간다): 이미 와서 멈춘 것 밑은 다시 붉어지지 않는다(12-25 심사: 지나간 자리와 곧 맞을 자리가 같은 붉은색이었다).
    seen 은 앞 토막에서 이어받는 최근의 자세들. 두 틱 넘게 비었던 자리는 다시 찍는다(되돌아오는 것) */
 function trace(g,e,k,from,to,seen=[]){
  const a0=Math.max(0,Math.floor(from)),end=Math.min(k.live-1,Math.ceil(to));
  for(let n=a0;n<=end;n++){
   for(let i=seen.length-1;i>=0;i--)if(n-seen[i].n>2)seen.splice(i,1);
   for(const raw of k.parts(n)){
    if(raw.pale||raw.thin)continue; // thin: 바로 옆 조각이 같은 자리를 덮는다
    const a=whole(raw),c=e.art.pieces[a.p].red,arm=Math.hypot(c[2],c[3])*2/e.art.scale*Math.max(a.k,Math.abs(a.ky));let near=null,least=7;
    for(const b of seen)if(b.p===a.p&&!b.flip===!a.flip){const far=Math.hypot(a.x-b.x,a.y-b.y)+arm*(Math.abs(a.r-b.r)*RAD+Math.abs((a.g??1)-(b.g??1))+Math.abs(a.k-b.k)+Math.abs(a.ky-b.ky));if(far<least){least=far;near=b;}}
    if(near&&(n<end||least<1.5)){near.n=n;continue;}
    // 한 틱에 성큼 옮겨 가는 것은 그 사이도 찍는다: 드문드문 찍으면 길의 가장자리가 톱니가 된다
    let was=null,gap=90;for(const b of seen)if(n-b.n===1&&b.p===a.p&&!b.flip===!a.flip&&Math.abs(a.r-b.r)<24&&(a.g??1)===(b.g??1)){const far=Math.hypot(a.x-b.x,a.y-b.y);if(far<gap){gap=far;was=b;}}
    if(was)for(let i=1,m=Math.ceil((gap+arm*Math.abs(a.r-was.r)*RAD)/9);i<Math.min(m,12);i++){const u=i/Math.min(m,12);part(g,e,{...a,x:lerp(was.x,a.x,u),y:lerp(was.y,a.y,u),r:lerp(was.r,a.r,u)},'red');}
    part(g,e,a,'red');seen.push({...a,n});
   }
  }
 }
 function dam(doc,list,warn){
  const page=(w,h)=>{const c=doc.createElement('canvas');c.width=w;c.height=h;return c;},todo=[];
  const start=Math.min(...list.map(k=>k.T)),end=Math.max(...list.map(k=>k.T+k.live));
  for(let a=start;a<end;a+=BIN)for(const k of list)if(a+BIN>k.T&&a<k.T+k.live)todo.push({a,b:Math.min(a+BIN,k.T+k.live),lead:leadAt(k,a-k.T),dry:k.dry??DRY,ebb:k.ebb??(k.dry??DRY)+1,k});
  return {bins:[],todo,start,end,warn,page,seen:new Map(list.map(k=>[k,[]])),all:page(W*HALF,H*HALF),map:page(W/DIV,H/DIV),spare:page(W/DIV,H/DIV),cup:page(W,H),sheet:page(W,H),mask:null,wet:null,since:0,at:-9};
 }
 /* 한 번에 구우면 공격이 시작되는 프레임이 끊긴다(0.05~0.14초) → 프레임마다 BUDGET ms 씩 나눠 굽는다.
    먼저 올 칸부터 작은 그림을 찍으면서 온 길의 윤곽도 함께 모으고, 다 모이면 가장자리를 번지게 하고, 물을 먹인다. 그때까지는 고른 붉은빛으로 보인다 */
 const BUDGET=3.5,clock=()=>(root.performance||Date).now();
 function build(doc,e,d,t){
  const until=clock()+BUDGET,all=d.all.getContext('2d');
  while(d.todo.length){
   const b=d.todo[0];if(clock()>until&&b.a-t>=b.lead-BIN)return;d.todo.shift(); // 지금 보여야 할 칸은 미루지 않는다
   const c=d.page(W/DIV,H/DIV),g=c.getContext('2d');
   const seen=d.seen.get(b.k),was=seen.map(a=>({...a})); // 같은 자세들을 작은 그림과 온 길의 그림에 한 번씩
   for(const [q,z,m] of [[g,1/DIV,was],[all,HALF,seen]]){q.save();q.scale(z,z);trace(q,e,b.k,b.a-b.k.T,b.b-1-b.k.T,m);q.restore();}
   // 작게 찍은 그림을 두 겹(8픽셀) 넓힌다: 바깥 선은 아래의 wet 이 정한다. 덜 넓히면 번진 가장자리가 잘려 자로 그은 네모가 된다. 제 위에 겹쳐 찍으면 네모로 넓어져 뾰족한 끝이 뭉툭해진다 → 옮겨 가며 마름모로
   const o=d.spare.getContext('2d');o.clearRect(0,0,W/DIV,H/DIV);for(const [to,from] of [[o,c],[g,d.spare]])for(const [x,y] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])to.drawImage(from,x,y);
   d.bins.push({a:b.a,b:b.b,lead:b.lead,dry:b.dry,ebb:b.ebb,c});
  }
  if(clock()>until)return;
  if(!d.mask){all.drawImage(d.all,0,0);d.mask=d.page(W,H);d.mask.getContext('2d').drawImage(d.all,0,0,W,H);return;} // 겹쳐 찍어 옅은 틈을 메운다
  if(!d.edge){d.edge=ragged(doc,d.mask,e.seg,true,attacks[e.seg].hem);steep(d.edge.getContext('2d'),d.edge);return;}
  if(!d.rim){d.rim=brink(d);return;}
  d.wet=soak(doc,d.edge,e.seg%7);d.since=t;
 }
 /* 넓게 고인 붉은 물의 속: 가장자리에서 열여섯 픽셀 넘게 들어간 자리만 남긴 부드러운 탈. 그만큼 덜어 내면 물감이 테에 고이고 속은 맑다(12-26 심사: 넓은 면이 고른 색판으로 보였다) */
 const CORE=.4,CORE_VAST=.82;
 /* 맞을 자리의 가장자리 한 줄(1-2 14차 심사 UX·미술 "번진 붉은 면이 어디까지인지 모른다"): 물은 때가 온 자리부터 차오르지만, 선은 곧 올 자리까지 미리 두른다. 판의 위아래 끝에는 긋지 않는다 */
 const RIM=1.7,RIM_AHEAD=2.4;
 function brink(d){
  const a=d.page(W,H),g=a.getContext('2d'),t=d.page(W,H+8),q=t.getContext('2d');
  q.drawImage(d.edge,0,4);q.drawImage(d.edge,0,0,W,1,0,0,W,4);q.drawImage(d.edge,0,H-1,W,1,0,H+4,W,4);
  g.drawImage(d.edge,0,0);g.globalCompositeOperation='destination-in';for(let i=0;i<8;i++)g.drawImage(t,Math.cos(i*Math.PI/4)*RIM,Math.sin(i*Math.PI/4)*RIM-4);
  g.globalCompositeOperation='source-out';g.drawImage(d.edge,0,0);g.globalCompositeOperation='source-in';g.fillStyle=root.HapilInkBrush.TONES[root.HapilInkBrush.omen()];g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';return a;
 }
 function hollow(d){
  const w=W/DIV,h=H/DIV,a=d.page(w,h),b=d.page(w,h),g=a.getContext('2d'),q=b.getContext('2d');
  g.fillStyle='#000';g.fillRect(-1,-1,w+2,h+2);g.globalCompositeOperation='destination-out';g.drawImage(d.edge,0,0,w,h);g.globalCompositeOperation='source-over'; // 붉지 않은 자리
  for(let i=0;i<4;i++){q.clearRect(0,0,w,h);for(const [x,y] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])q.drawImage(a,x,y);g.clearRect(0,0,w,h);g.drawImage(b,0,0);} // 네 겹 넓힌다
  q.clearRect(0,0,w,h);q.globalAlpha=1/9;for(let x=-3;x<4;x+=3)for(let y=-3;y<4;y+=3){q.globalCompositeOperation='lighter';q.drawImage(a,x,y);} // 흐린다
  g.clearRect(0,0,w,h);g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';g.drawImage(b,0,0);
  /* 판을 넓게 덮을수록 속을 더 맑게 비운다(1-1 9차 심사: 붉은 물이 판의 절반을 고르게 덮으면 배경도 영웅도 붉은 판에 묻혔다). 맞을 자리는 물이 고인 테와 닥칠수록 짙어지는 겹이 말한다 */
  let sum=0;try{const px=g.getImageData(0,0,w,h).data;for(let i=3;i<px.length;i+=4)sum+=px[i];sum/=255*w*h;}catch(x){}
  d.clear=CORE+(CORE_VAST-CORE)*fit01((sum-.12)/.3);return a;
 }
 /* 진하기의 층을 고르게(1-1 12차 심사 뒤 직접 확인: 칸(BIN)마다 진하기가 달라 붉은 물에 가로 띠가 서고, 걷히는 끝이 계단으로 보였다).
    절반씩 두 번 줄였다 늘려 번지게 한다. 칸 그림은 이미 두 겹 넓고 바깥 모양은 edge 가 오리므로 맞을 자리는 그대로다 */
 function even(d){
  const w=d.map.width,h=d.map.height,a=d.wide||(d.wide=d.page(w,h)),b=d.half||(d.half=d.page(w/2,h/2)),c=d.tiny||(d.tiny=d.page(w/4,h/4));
  const copy=(to,from)=>{const q=to.getContext('2d');q.globalCompositeOperation='copy';q.globalAlpha=1;q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(from,0,0,to.width,to.height);};
  copy(b,d.map);copy(c,b);copy(b,c);copy(a,b);return a;
 }
 // 흐린 끝을 세운다: 겹쳐 지우고 겹쳐 칠하기를 번갈면 가운데를 지키면서 끝만 가팔라진다(native 의 crisp 와 같다. 1-2 17차 심사 다섯 분야: 흐린 분홍 면이라 어디까지 맞는지 모른다)
 function steep(g,image){g.globalAlpha=1;for(const how of ['destination-in','source-over','source-over','destination-in']){g.globalCompositeOperation=how;g.drawImage(image,0,0);}g.globalCompositeOperation='source-over';}
 /* 금이 가는 공격(52스테이지)의 예고. 사방으로 벌어진 금을 물로 이으면 지도처럼 생긴 붉은 면이 되어 어디가 금인지 몰랐다(20차 심사 UX·VFX).
    터질 금과 같은 그림을 붉게 한 장 구워 두고, 터질 점에서 바깥으로 자라게 드러낸다. 둘레의 물은 옅은 기운으로만 남는다. 맞을 자리는 그대로다 */
 const veined=new WeakMap();
 function veins(ctx,e,t,list){
  const doc=ctx.canvas.ownerDocument,brush=root.HapilInkBrush;
  for(const k of list){
   const n=t-k.T;if(n<-k.lead||n>=10)continue;
   let c=veined.get(k);
   if(!c){
    c=doc.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');if(!g)return;g.scale(2,2);
    const on=k.parts(k.live-1).filter(a=>!a.pale);for(const a of on)part(g,e,whole(a),'ink');
    g.globalCompositeOperation='source-in';g.fillStyle=brush.TONES[brush.omen()];g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
    c.at=[on[0].x,on[0].y];veined.set(k,c);
   }
   const u=fit01((n+k.lead+1)/k.lead),far=24+500*Math.pow(u,.62);
   ctx.save();ctx.beginPath();ctx.arc(c.at[0],c.at[1],far,0,Math.PI*2);ctx.clip();
   ctx.globalAlpha=(.5+.45*u)*fit01((n+k.lead+1)/6)*(n>0?1-n/10:1);ctx.drawImage(c,0,0,W,H);ctx.restore();
  }
 }
 function tide(ctx,e,t){
  const list=e.plan.strikes.filter(k=>k.how==='free');if(!list.length)return;
  const doc=ctx.canvas.ownerDocument,brush=root.HapilInkBrush;
  if(!soak||!doc||!brush||!brush.ready||!brush.ready()){ // 붓 그림이 없으면 lead 틱 안에 덮을 자리의 붉은 겹만
   ctx.globalAlpha=.3;for(const k of list){const n=t-k.T;let m=Math.max(0,n);if(n<-k.lead||n>=k.live)continue;while(m<k.live&&m-n<=leadAt(k,m))m++;if(m)trace(ctx,e,k,n,m-1);}return;
  }
  let d=tides.get(e);if(!d)tides.set(e,d=dam(doc,list,e.plan.timing[0]));
  if(t>=d.end+DRY)return;
  if(!d.wet&&d.built!==t){d.built=t;build(doc,e,d,t);}
  const vein=attacks[e.seg].vein,show=()=>{ctx.globalAlpha=(vein?.42:1)*(1-.4*(hushed?hushed():0));ctx.drawImage(d.sheet,0,0);if(vein)veins(ctx,e,t,list);ctx.globalAlpha=1;};
  if(d.wet&&d.settled&&t>=d.at&&t-d.at<STILL){show();return;} // 물빛은 천천히 바뀐다: 두 틱에 한 번만 새로 칠한다
  const m=d.map.getContext('2d'),c=d.cup.getContext('2d'),g=d.sheet.getContext('2d'),w=d.map.width,h=d.map.height,mix=d.wet?fit01((t-d.since+1)/10):0;
  g.globalAlpha=1;g.clearRect(0,0,W,H);d.at=t;d.settled=mix===1;
  const dye=(image,share,deep,far=1)=>{ // deep(u): 맞기까지 u(0 첫 예고만큼 멀다 .. 1 지금) 인 자리의 진하기. 어느 한 방이든 같은 잣대라 진한 쪽이 먼저 맞는다. image 가 없으면 고른 붉은빛
   if(!(share>0))return;
   if(!image&&!d.bins.some(b=>{const wait=b.a-t;return wait<b.lead*far&&t<b.b+b.dry&&share*deep(fit01(1-wait/d.warn))>.02;}))return; // 아직 눈에 보이지 않는 겹은 칠하지 않는다
   m.globalCompositeOperation='source-over';m.globalAlpha=1;m.clearRect(0,0,w,h);
   for(let i=d.bins.length-1;i>=0;i--){
    const b=d.bins[i],wait=b.a-t,lead=b.lead*far;if(wait>=lead||t>=b.b+b.dry)continue;
    const soft=fit01((lead-wait+1)/(RISE*far))*fit01((b.b+b.dry-t)/b.ebb); // ebb: 다 지나가기 전부터 옅어지는 틱(긴 몸의 꼬리 뒤가 네모로 잘려 보이지 않게)
    m.globalCompositeOperation='destination-out';m.globalAlpha=soft;m.drawImage(b.c,0,0);
    m.globalCompositeOperation='source-over';m.globalAlpha=soft*deep(fit01(1-wait/d.warn));m.drawImage(b.c,0,0);
   }
   c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);c.drawImage(d.edge?even(d):d.map,0,0,W,H);
   c.globalCompositeOperation='source-in';if(image)c.drawImage(image,0,0);else{c.fillStyle=brush.TONES[brush.omen()];c.fillRect(0,0,W,H);if(d.edge){c.globalCompositeOperation='destination-in';c.drawImage(d.edge,0,0);}}
   g.globalAlpha=share;g.drawImage(d.cup,0,0);
  };
  /* 물이 차오르는 앞머리에도 고인 선을 둔다: 움직이는 것의 예고는 때가 온 자리까지만 붉은데, 그 끝이 흐려 어디까지 비켜야 하는지 몰랐다(1-2 14차 심사).
     작은 그림을 번지게 늘린 뒤 끝을 다시 세우고, 그 안쪽을 덜어 내 선 하나만 남긴다. 한 칸을 그대로 늘리면 계단이 서고, 번진 채로 두면 붉은 안개가 된다 */
  const front=share=>{
   const k=d.kern||(d.kern=d.page(W,H)),q=k.getContext('2d'),on=[];
   for(const b of d.bins){const wait=b.a-t;if(wait<b.lead&&t<b.b+b.dry)on.push([b.c,fit01((b.lead-wait+1)/RISE)*fit01((b.b+b.dry-t)/b.ebb)]);}
   if(!on.length)return;
   m.globalCompositeOperation='source-over';m.globalAlpha=1;m.clearRect(0,0,w,h);for(const [p] of on)m.drawImage(p,0,0);
   c.globalAlpha=1;c.globalCompositeOperation='copy';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';{const z=d.nap||(d.nap=d.page(W/2,H/2)),o=z.getContext('2d');o.globalAlpha=1;o.globalCompositeOperation='copy';o.imageSmoothingEnabled=true;o.imageSmoothingQuality='high';o.drawImage(even(d),0,0,W/2,H/2);steep(o,z);steep(o,z);c.drawImage(z,0,0,W,H);}
   steep(c,d.cup);if(d.edge){c.globalCompositeOperation='destination-in';c.drawImage(d.edge,0,0);}
   c.globalCompositeOperation='source-over';if(bank)d.bank=bank(doc,d.cup,e.seg%7,d.bank); // 물가 안쪽 한 뼘의 마른 붓결: 속을 비운 만큼 여기서 위험한 쪽이 읽힌다(29차 심사)
   q.globalCompositeOperation='copy';q.drawImage(d.cup,0,0);q.globalCompositeOperation='destination-in';for(const [x,y] of [[RIM,RIM],[-RIM,RIM],[RIM,-RIM],[-RIM,-RIM]])q.drawImage(d.cup,x,y); // 네 쪽으로 밀어도 남는 속
   c.globalCompositeOperation='destination-out';c.drawImage(k,0,0);for(const [y,from] of [[0,4],[H-4,H-5]]){c.globalCompositeOperation='source-over';c.clearRect(0,y,W,4);c.drawImage(d.cup,0,from,W,1,0,y,W,4);} /* 판 끝은 물가가 아니다: 가로 테두리는 지우되, 판 밖으로 이어지는 세로 테두리는 안쪽 줄을 늘여 잇는다. 지우기만 하면 붉은 줄이 판 끝마다 끊겼다(1-3 28차 심사) */
   m.clearRect(0,0,w,h);for(const [p,soft] of on){m.globalAlpha=soft;m.drawImage(p,0,0);}m.globalAlpha=1;const calm=even(d);
   if(bank&&d.bank){const o=d.bank.c.getContext('2d');o.globalCompositeOperation='destination-in';o.drawImage(calm,0,0,d.bank.c.width,d.bank.c.height);o.globalCompositeOperation='source-over';g.globalAlpha=share*.72;g.drawImage(d.bank.c,0,0,W,H);}
   c.globalCompositeOperation='destination-in';c.drawImage(calm,0,0,W,H);c.globalCompositeOperation='source-in';c.fillStyle=brush.TONES[brush.omen()];c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
   g.globalAlpha=share;g.drawImage(d.cup,0,0);g.globalAlpha=share*.5;g.drawImage(d.cup,0,0);
  };
  dye(null,1-mix,u=>.3+.3*u*u);if(mix<1&&!vein)front(.8*(1-mix)); // 가장자리 그림을 굽는 동안에도 끝은 또렷하게 // 물이 다 구워지기 전에도 첫 순간부터 또렷하게: 옅으면 두 겹이 자리를 바꾸는 동안 붉은빛이 꺼진다
  if(mix){dye(d.wet.pool,mix,u=>.5+.26*u);dye(d.wet.deep,mix,u=>.06+.7*Math.pow(u,2.2));if(!d.core)d.core=hollow(d);g.globalCompositeOperation='destination-out';g.globalAlpha=(d.clear||CORE)*mix;g.drawImage(d.core,0,0,W,H);g.globalCompositeOperation='source-over';dye(null,mix,u=>.66*Math.pow(u,3.3));if(!vein){dye(d.rim,mix,()=>.92,RIM_AHEAD);front(mix);}} /* 속을 비워도 닥치기 직전에는 맞을 자리 전부에 옅은 붉은빛이 한 번 든다 */ // 붓결(strokes)은 넓은 물에 겹치면 세로줄 커튼이 된다: 번진 물 두 겹과, 닥칠수록 짙어지는 한 겹
  if(looseEnds)looseEnds(g);
  show();
 }
 /* 붉은 예고: 맞을 자리 전체에 옅은 물, 그 위로 같은 붓이 차오른다. 다 차는 틱이 맞는 틱이다.
    자라거나 솟는 것은 그 틱에 지워지지 않는다: 먹이 다 닿을 때까지 붉게 남고(먹이 그 위를 덮는다), 다 닿으면 몇 틱에 걸쳐 마른다 */
 const HEAD=8,STEPS=5; // 차오르는 붓의 머리: 8픽셀씩 다섯 번에 풀어 곧은 금이 보이지 않게
 const FULL=.72,DRY=5; // 다 차오른 붉은 물(옅은 물 .27 위에 .62), 다 닿은 뒤 마르는 틱
 const warned=(k,t)=>{const n=t-k.T;return !moving(k)&&k.how!=='free'&&n>=-k.lead&&n<(k.pop||k.run)+DRY;};
 const drying=(k,n)=>{const v=(n-(k.pop||k.run)+1)/(DRY+1);return v>0?Math.pow(1-v,1.4):1;};
 function wash(ctx,e,k,t){
  const n=t-k.T,at=pose(k);
  if(n>=0){
   ctx.globalAlpha=(k.how==='stamp'?.9:FULL)*drying(k,n);
   if(k.how==='strand')strand(ctx,e,k,'red',H+80,0,true);else cell(ctx,e,k.p,'red',at);
   return;
  }
  const u=fit01((n+k.lead+1)/k.lead),soft=fit01((n+k.lead+1)/8),deep=.42+.2*u;
  if(k.how==='strand'){
   ctx.globalAlpha=.27*soft;strand(ctx,e,k,'red',H+80,0,true);
   ctx.globalAlpha=deep;strand(ctx,e,k,'red',(H+60)*u,0,true);return;
  }
  ctx.globalAlpha=(k.how==='stamp'?.9:k.pop?.3+.2*u*u:.27)*soft;cell(ctx,e,k.p,'red',at);
  if(k.how==='stamp')return;
  if(k.pop){const z=.3+.7*Math.pow(u,.8);ctx.globalAlpha=.14+.3*u*u;cell(ctx,e,k.p,'red',{...at,k:at.k*z,ky:at.ky*z});return;} // 튀는 것은 가운데에서 번져 나간다
  const L=size(e,k.p,'red').long,reach=u*(L+HEAD*STEPS),end=k.how==='rise'||k.from==='end'; // 솟는 것은 땅에서부터 차오른다
  if(k.flow){const w=shown(e,k,k.p,'red',u);ctx.globalAlpha=deep;cell(ctx,e,k.p,'red',{...at,dy:w.dy},w.from,w.to);return;}
  let a=0;
  for(let i=STEPS;i>=0;i--){
   const b=fit01((reach-i*HEAD)/L);if(b<=a)continue; // i=STEPS 는 다 찬 몸통, 그 앞으로 갈수록 옅다
   ctx.globalAlpha=deep*(i/STEPS||.1);if(end)cell(ctx,e,k.p,'red',at,1-b,1-a);else cell(ctx,e,k.p,'red',at,a,b);a=b;
  }
 }
 /* 여러 예고가 겹친 자리는 더 붉어지지 않는다(진한 데가 먼저 맞을 자리로 읽힌다): 종이 한 장에 늦게 맞을 것부터 깔고, 먼저 맞을 것이 제 자리를 비우고 덮는다 */
 const sheets=new WeakMap(),FINE=1.5;
 function reds(ctx,e,t){
  const list=e.plan.strikes.filter(k=>warned(k,t)).sort((a,b)=>b.T-a.T);if(!list.length)return;
  const doc=ctx.canvas.ownerDocument;let c=sheets.get(ctx.canvas);
  if(list.length>1&&!c&&doc&&doc.createElement){c=doc.createElement('canvas');c.width=W*FINE;c.height=H*FINE;sheets.set(ctx.canvas,c);}
  const g=list.length>1&&c&&c.getContext('2d');
  if(!g||!g.setTransform){for(const k of list)wash(ctx,e,k,t);return;}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);g.setTransform(FINE,0,0,FINE,0,0);
  if(e.plan.side<0){g.translate(W,0);g.scale(-1,1);}
  for(const k of list){
   const n=t-k.T;g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=n<0?fit01((n+k.lead+1)/8):drying(k,n);
   for(let i=0;i<2;i++)if(k.how==='strand')strand(g,e,k,'red',H+80,0,true);else cell(g,e,k.p,'red',pose(k));
   g.globalCompositeOperation='source-over';wash(g,e,k,t);g.restore();
  }
  ctx.save();if(e.plan.side<0){ctx.translate(W,0);ctx.scale(-1,1);} // 종이에는 이미 뒤집어 그렸다
  ctx.globalAlpha=1;ctx.drawImage(c,0,0,W,H);ctx.restore();
 }
 // 무거운 것이 떨어진 자리에서 양옆으로 밀려나는 흙먼지. 판정과 무관한 장식이라 화면에만, 조각 아래에 깐다
 const DUST=28,PUFF=20,STEP=15;
 function puff(ctx,e,k,t){
  const n=t-k.T-(k.how==='strand'?k.run:0);if(!e.art.pieces.dust)return;
  if(k.how==='free'){for(const list of [k.marks,k.puffs])for(const [m,x,y,z=1] of list||[])settle(ctx,e,x,y,z,n-m);return;}
  if(k.trot)for(let i=1;i<k.live;i+=4){const v=(n-i)/STEP;if(v<0||v>=1)continue;const at=running(k,i),z=.34+.2*v; // 발자국마다 이는 먼지
   ctx.globalAlpha=.62*Math.pow(1-v,1.2);cell(ctx,e,'dust','rim',{x:at.x+(i%8<4?-9:9),y:at.y+3,r:0,k:z,ky:z,flip:i%8<4,dy:0});}
  if(k.at)settle(ctx,e,...k.at.slice(0,2),k.at[2]||1,n,(k.x>>4)%2===1);
 }
 // 내려앉은 것의 발밑: 닿는 틱부터 납작한 먹 그림자가 눕는다(붉은 물 위, 조각 아래)
 let blot=null;
 function shades(ctx,k,t){
  if(!k.shade||t>=k.T+k.live+6)return;
  if(!blot){const doc=ctx.canvas.ownerDocument;if(!doc)return;const c=doc.createElement('canvas');c.width=128;c.height=32;const g=c.getContext('2d');if(!g)return;g.scale(1,.25);const q=g.createRadialGradient(64,64,6,64,64,62);for(const [u,a] of [[0,.62],[.55,.5],[.82,.2],[1,0]])q.addColorStop(u,'rgba(24,18,18,'+a+')');g.fillStyle=q;g.fillRect(0,0,128,128);blot=c;}
  for(const [m,x,y,w] of k.shade){const n=t-k.T-m;if(n<0)continue;const g=1-Math.pow(1-fit01((n+1)/5),2);ctx.globalAlpha=.9*g*fit01((k.T+k.live+6-t)/6);ctx.drawImage(blot,x-w*g/2,y-w*.11*g,w*g,w*.22*g);}
 }
 // 앞먼지: 맞는 순간부터 몸 앞 밑동에서 양옆으로 밀려난다. 몸 뒤에만 이는 먼지는 큰 몸에 가려졌다(12-25 심사). 아래로 갈수록 낮게 깔려 몸의 검은 윤곽은 가리지 않는다
 // 먹 먼지는 검은 몸 앞에서 안 보인다 → 같은 먼지를 한지 빛으로 물들여 먼저 깔고, 먹 먼지는 그 위에 결로만 얹는다
 const chalks=new WeakMap();
 function chalk(ctx,e){
  let c=chalks.get(e.art.image);if(c)return c;const doc=ctx.canvas.ownerDocument;if(!doc)return null;
  const [x,y,w,h]=e.art.pieces.dust.rim;c=doc.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(!g)return null;
  for(let i=0;i<3;i++)g.drawImage(e.art.image,x,y,w,h,0,0,w,h); // 옅은 가장자리까지 세 번 겹쳐 먼지를 도톰하게
  g.globalCompositeOperation='source-in';g.fillStyle='#efe6d3';g.fillRect(0,0,w,h);chalks.set(e.art.image,c);return c;
 }
 function veil(ctx,e,k,t){
  if(k.how!=='free'||!k.front||!e.art.pieces.dust)return;
  const pale=chalk(ctx,e),[dx,dy]=e.art.pieces.dust.pivot,z2=e.art.scale;
  for(const [m,x,y,z] of k.front){const n=t-k.T-m;if(n<0||n>=PUFF)continue;const g=1-Math.pow(1-n/PUFF,2.6),lift=Math.pow(1-n/PUFF,1.1);
   for(const w of [-1,1]){ // 가운데를 비우고 양옆으로 밀려난다: 한 장으로 덮으면 물웅덩이로 보인다
    const wide=z*(.4+.34*g),tall=z*(.36+.2*g),flip=w<0,X=x+w*dx*z*(.42+.5*g);
    if(pale){ctx.save();ctx.translate(X,y+9);ctx.scale(flip?-wide:wide,tall);ctx.globalAlpha=.78*lift;ctx.drawImage(pale,-dx,-dy,pale.width/z2,pale.height/z2);ctx.restore();}
    ctx.globalAlpha=(pale?.5:.72)*lift;cell(ctx,e,'dust','rim',{x:X,y:y+7,r:0,k:wide*.94,ky:tall*.86,flip,dy:0});
   }
  }
 }
 function settle(ctx,e,x,y,z,n,flip=(Math.round(x)>>4)%2===1){
  if(!z||n<0||n>=DUST)return;
  const g=1-Math.pow(1-n/DUST,2.6);
  ctx.globalAlpha=Math.min(1,.6+n*.2)*Math.pow(1-n/DUST,1.1);
  cell(ctx,e,'dust','rim',{x,y,r:0,k:z*(.5+.62*g),ky:z*(.46+.5*g),flip,dy:0});
 }
 // 맞는 순간 그 자리에서 튀는 먹. 몸보다 옅고 조각 아래에 깔린다(맞지 않는다)
 const FLING=16;
 function fling(ctx,k,t){
  if(k.how==='free'){for(const [m,...hit] of k.hits||[])splash(ctx,hit,t-k.T-m);return;}
  if(k.hit)splash(ctx,k.hit,t-k.T-(k.how==='grow'||k.how==='strand'?k.run-1:0));
 }
 function splash(ctx,[kind,x,y,turn,big],n){
  const F=root.HapilInkFx,u=n/FLING;if(n<0||n>=FLING||!F||!F[kind])return;
  ctx.globalAlpha=.6*Math.pow(1-u,1.4);F[kind](ctx,x,y,big*(.7+.5*(1-Math.pow(1-u,3))),{rot:turn*RAD,dry:u*1.3,flip:(Math.round(x)>>3)%2===1});
 }
 const ECHO=[[7.2,.1],[4.8,.17],[2.4,.27]],ASH=28; // 잔상: 몇 틱 뒤에, 얼마나 옅게
 function trail(ctx,e,k,t){
  const n=t-k.T;
  if(k.how==='free'&&k.echo&&n>0&&n<k.live)for(const [late,a] of ECHO){const m=n-late*k.echo;if(m<0)continue;ctx.globalAlpha=a;for(const q of k.parts(m))if(!q.pale)part(ctx,e,whole(q),'ink');}
  if(k.how==='run'&&!k.trot)for(const [late,a] of ECHO){const m=n-late;if(m>=0&&m<k.live){ctx.globalAlpha=a;cell(ctx,e,k.p,'ink',running(k,m));}}
  if(k.how==='flow'){
   const c=Math.cos(k.r*RAD),s=Math.sin(k.r*RAD);
   for(let i=0;i<12;i++){const u=-H*.42+i*62,gone=n-k.run*(u+H*.62+k.long)/(H*1.24+k.long),v=gone/ASH;if(v<0||v>=1)continue; // 재의 꼬리가 지나간 틱부터
    const across=(rnd(i+3)-.5)*k.wide*.8,z=(.5+.34*rnd(i+60))*(1+.16*v);ctx.globalAlpha=.2*Math.pow(1-v,1.3);
    cell(ctx,e,i%2?'smoke':'cloud','ink',{x:k.x+c*u-s*across,y:k.y+s*u+c*across+9*v,r:rnd(i+9)*360,k:z,ky:z*.7,flip:i%3===1,dy:0});}
  }
 }
 const phaseAt=(p,age)=>{const [w,a,d]=p.timing;return age<0?null:age<w?{name:'telegraph',local:age,duration:w}:age<w+a?{name:'active',local:age-w,duration:a}:age<w+a+d?{name:'decay',local:age-w-a,duration:d}:null;};
 function alive(e,s){
  return !!(e&&e.earlySource&&s&&s.seg===e.seg&&s.stage==='card'&&!s.cardEnding&&!(s.cardDown&&s.cardDown<e.start)&&s.boss&&s.boss.hp>0&&s.boss.actor===e.actor&&phaseAt(e.plan,s.tick-e.start));
 }
 const near=(k,n)=>k.shy?lerp(k.far??.34,1,fit01((n+k.shy)/10)):1; // shy 틱 앞으로 다가온 것부터 또렷해진다. far: 그보다 먼 것의 짙기(0 이면 아직 보이지 않는다)
 const ebb=(k,v)=>(k.dim??(k.crumble?.4:.3))*Math.pow(1-v,k.crumble?1.5:1.7);
 /* only 'floor' = 붉은 예고만(보스 발밑에 깔린다) · 'over' = 나머지 · 없으면 모두 */
 function paint(ctx,e,s,only){
  if(!alive(e,s))return false;
  const t=s.tick-e.start,show=!!ctx.canvas,ink=root.HapilInk,raw=show&&ink&&ink.on&&ink.raw;
  if(only==='floor'&&!show)return false;
  if(raw)ink.raw(1);ctx.save();
  try{
   if(e.plan.side<0){ctx.translate(W,0);ctx.scale(-1,1);}
   const all=e.plan.strikes,base=ctx.globalAlpha;
   if(show&&only!=='over'){ctx.save();rivers(ctx,e,t);tide(ctx,e,t);reds(ctx,e,t);ctx.restore();}
   if(only==='floor')return true;
   if(show){ctx.save();for(const k of all)shades(ctx,k,t);for(const k of all){puff(ctx,e,k,t);trail(ctx,e,k,t);fling(ctx,k,t);}ctx.restore();}
   const now=[];for(const k of all){const q=look(k,t);if(q)now.push([k,q]);}
   for(const layer of show?['rim','ink']:['ink'])for(const [k,q] of now){
    const wait=q.state==='wait',spent=q.state==='spent';if(!show&&(wait||spent))continue;
    if(k.how==='free'){
     const a=wait?.42*fit01((q.n+k.lead)/16)*near(k,q.n):spent?ebb(k,q.v):1;
     for(const c of q.list){
      const pale=wait||c.pale;if(pale&&(layer==='rim'||!show))continue; // 옅은 것은 테가 없고, 맞지 않는다
      ctx.globalAlpha=base*a*(c.a??1)*(c.pale&&!wait?.42:1);
      if(spent&&k.crumble&&show)crumble(ctx,e,{v:q.v,p:c.p,at:c},layer);else part(ctx,e,c,e.art.pieces[c.p].ink?layer:'rim'); // 한 겹뿐인 그림(인주 자국)은 그 겹을 쓴다
     }
     continue;
    }
    // 판정이 되풀이될 때 읽는 것은 진하게 그린 먹뿐이다. 옅은 조각은 문턱(140/255)에 닿지 않는다
    const a=wait?k.wind?.34*fit01((q.n+WIND)/6):(k.peek?.5*fit01((q.n+k.lead)/12):.42*fit01((t-(k.T-k.lead*.72))/16))*(k.peek?1:.6+.4*fit01((q.at.y-60)/200))*near(k,q.n):spent?ebb(k,q.v):1;
    if(a<=0||wait&&layer==='rim')continue;ctx.globalAlpha=base*a; // 올 것은 테 없는 그림자, 간 것은 금세 마르는 자국
    if(k.how==='strand')strand(ctx,e,k,layer,(H+90)*fit01((q.n+1)/k.run),spent?0:4*Math.exp(-q.n/5)*Math.cos(q.n*1.7),q.n>=k.run);
    else if(k.how==='flow')flow(ctx,e,k,q.n,layer);
    else{
     piece(ctx,e,k,q,layer);
     if(show&&k.pen&&!spent&&layer==='ink'){ // 붓을 든 쪽: 자국만 맞고 깃펜은 옅고 테가 없다(옅은 것은 맞지 않는다)
      const w=(size(e,k.p,'ink').long*q.grow-7)*k.k*(k.flip?-1:1);ctx.globalAlpha=base*.4*(q.grow<1?1:fit01(1-(q.n-k.run)/7)); // 촉은 늘 자국의 끝에
      cell(ctx,e,k.pen,layer,{x:k.x-w*Math.cos(k.r*RAD),y:k.y-w*Math.sin(k.r*RAD),r:(k.flip?6:-6)+5*Math.sin(q.n*1.3),k:1,ky:1,flip:k.flip,dy:0});}
    }
   }
   if(show)for(const k of all)veil(ctx,e,k,t);
  }finally{ctx.restore();if(raw)ink.raw(-1);}
  return true;
 }
 function hit(e,s){
  const {x,y}=s?.player||{};
  if(!Number.isFinite(x)||!Number.isFinite(y)||!alive(e,s))return false;
  const t=s.tick-e.start;if(!e.plan.strikes.some(k=>t>=k.T&&t<k.T+k.live))return false;
  return !!source?.test({event:e,state:s,painter:paint,x,y,threshold:DARK});
 }
 // 이 틱에 꽂힌 한 방들(흔들림·소리용). 화면 좌표로 돌려준다
 function landed(e,tick){
  const t=tick-e.start,thud=attacks[e.seg].thud;let out=null;
  const tell=(x,y,heavy,k,piece)=>(out=out||[]).push({x:cap(e.plan.side>0?x:W-x,0,W),y,thud:heavy,how:k.how,piece,seg:e.seg});
  for(const k of e.plan.strikes)if(k.how==='free'){for(const [m,x,y,,heavy=thud] of k.marks||[])if(t===k.T+m)tell(x,y,heavy,k,k.snd);}
  else if(t===k.T&&k.how!=='stamp'){const [x,y]=k.at||[k.x,k.how==='run'||k.how==='flow'?60:k.y];tell(x,y,thud,k,k.pre||k.p);}
  return out;
 }
 /* 보스 몸짓용: 다음 한 방까지 남은 틱(wait)과 지난 한 방에서 지난 틱(gone). 없으면 Infinity */
 function cue(e,tick){
  const t=tick-e.start;let wait=Infinity,gone=Infinity;
  for(const k of e.plan.strikes){if(k.T>t)wait=Math.min(wait,k.T-t);else gone=Math.min(gone,t-k.T);}
  return {wait,gone};
 }
 function fits(art){
  if(!art||art.style!=='pieces'||!art.image||!art.pieces||!(art.scale>0)||!Number.isInteger(art.width)||!Number.isInteger(art.height))return false;
  if((art.image.naturalWidth??art.image.width)!==art.width||(art.image.naturalHeight??art.image.height)!==art.height)return false;
  return Object.values(art.pieces).every(q=>Array.isArray(q.pivot)&&['ink','rim','red'].every(l=>!q[l]||q[l].length===4&&q[l].every(Number.isInteger)&&q[l][0]>=0&&q[l][1]>=0&&q[l][0]+q[l][2]<=art.width&&q[l][1]+q[l][3]<=art.height));
 }
 function make(s,{art,side=1}={}){
  if(!s||s.stage!=='card'||s.cardEnding||s.cardDown||s.calm||s.formHold>s.tick||s.bossEntrance?.readyTick>s.tick||!Number.isInteger(s.tick)||!s.entranceAll||!(s.boss?.hp>0)||!s.boss.present||s.boss.leaving)return null;
  const q=identity(s.seg);
  if(!q||s.stageIndex!==q.stage-1||s.boss.actor!==q.actor||(q.role!=='mid'&&s.formKey!==q.stage-1+'|'+q.actor+'|0'))return null;
  if(art?.theme!==q.theme||!fits(art)||!source?.ready(art.image))return null;
  const p=plan(q.seg,s,side),drawn=n=>!n||!!(art.pieces[n]&&art.pieces[n].ink&&art.pieces[n].rim&&art.pieces[n].red);
  const now=k=>[0,k.live>>1,k.live-1].flatMap(n=>k.parts(n)),names=k=>k.how==='free'?now(k).filter(a=>!a.pale).map(a=>a.p):[k.p,k.pre,k.after,k.pen];
  const early=k=>k.how!=='free'||[...(k.wait&&k.wait(-1)||[]),...now(k).filter(a=>a.pale)].every(a=>art.pieces[a.p]&&(art.pieces[a.p].ink||art.pieces[a.p].rim)); // 오기 전의 옅은 모습과 먼지·불빛은 한 겹이면 된다
  if(!p||!p.strikes.every(k=>names(k).every(drawn)&&early(k)))return null;
  return Object.freeze({actor:q.actor,seg:q.seg,start:s.tick,plan:p,art,earlySource:true});
 }
 return Object.freeze({attacks,specs,identity,has,plan,make,paint,hit,landed,cue,fits,look,leadAt,threshold:DARK});
});
