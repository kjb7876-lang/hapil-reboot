/* 합일 v43 · 11~25스테이지 보스의 큰 공격(12-25 AAA 점검)
   예전에는 서른일곱 보스의 큰 공격이 모두 '양옆 붓 벽과 가운데 길' 한 가지였다. 보스마다 제 이야기의 물건 하나가 제 몸짓으로 움직인다:
   검은 바다는 밀려오고, 뱀은 기어가고, 동전은 튀고, 성벽은 내려오고, 거부권은 도장을 찍는다.
   그리고 판정하는 법은 src/arcade-phase2-early-v43.js 가 맡고, 여기에는 무엇이 어떻게 움직이는지만 적는다. 좌표는 영웅이 왼쪽 반에 있을 때의 것이다(오른쪽이면 판을 통째로 뒤집는다).
   free 한 방: parts(n) 은 맞기 시작한 지 n 틱에 놓일 조각들, wait(n<0) 는 다가오는 옅은 모습, gone(n,v) 는 걷히는 모습(v 0..1).
   같은 n 에는 늘 같은 자리를 돌려주어야 한다(예고·판정·잔상이 모두 이것을 되풀이해 읽는다). */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Late=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function book(A,kit){
 'use strict';
 const {W,H,RAD,lerp,cap,fit01,rnd}=kit;
 const rows=[
  {seg:130,actor:'p2_demons',stage:11,scene:'13',card:'검은 바다',theme:'demons-black-waves'},
  {seg:139,actor:'p2_belphegor',stage:12,scene:'14',card:'쓰레기 산',theme:'sloth-thrown-trash'},
  {seg:152,actor:'p2_leviathan',stage:13,scene:'15',card:'질투의 뱀',theme:'envy-crawling-serpent'},
  {seg:165,actor:'p2_beelzebub',stage:14,scene:'16',card:'식칼과 프라이팬',theme:'gluttony-swinging-kitchen'},
  {seg:199,actor:'p2_greed',stage:16,scene:'18',card:'같은 뒷면',theme:'greed-bouncing-coins'},
  {seg:214,actor:'p2_mammon',stage:17,scene:'19',card:'기억 보존',theme:'snow-ice-jaws'},
  {seg:241,actor:'pride',stage:19,scene:'21',card:'하늘에 서려는 자',theme:'pride-forked-storm'},
  {seg:251,actor:'p2_core',stage:20,scene:'22',card:'복제된 패턴',theme:'core-copied-tiles',role:'episode'},
  {seg:262,actor:'p3_legion',stage:21,scene:'24',card:'폭격의 루프',theme:'legion-walking-barrage'},
  {seg:275,actor:'p3_rampart',stage:22,scene:'25',card:'무너진 경계',theme:'rampart-moving-gates'},
  {seg:283,actor:'controller',stage:23,scene:'26',card:'시스템의 거부권',theme:'controller-veto-seals'},
  {seg:300,actor:'controller',stage:24,scene:'27',card:'학대의 방',theme:'abuse-falling-lamps'},
  {seg:307,actor:'p3_body',stage:25,scene:'28',card:'중앙 코어 이주실',theme:'body-caged-core'}
 ].map(r=>({role:'main',late:true,...r}));

 const FLOOR=H-6,HAND=[180,150]; // 바닥, 보스의 손
 const out=(u,p=2)=>1-Math.pow(1-fit01(u),p),into=(u,p=2)=>Math.pow(fit01(u),p); // 뛰쳐나가 멎는다 / 서서히 빨라진다
 const spin=n=>Math.sin(n*2.3)*2.4*Math.exp(-n/2.6); // 박힌 뒤의 떨림
 const press=n=>Math.exp(-n/2.2)*Math.cos(n*1.15); // 무거운 것이 내려앉은 뒤의 눌림: 납작해졌다가 되튄다
 const free=o=>({how:'free',...o});

 // ── S11 검은 바다: 파도가 왼쪽에서, 더 큰 파도가 오른쪽에서, 마지막에는 양쪽에서 밀려와 부딪친다. 갈수록 높이 올라가 피한다
 const RUN=22,HOLD=32,LOW=48;
 const surge=(way,reach,k,n)=>{ // way 1: 왼쪽에서 온다. reach: 마루가 닿는 x. k: 크기
  const u=out(n/RUN,1.7),v=into((n-HOLD)/(LOW-HOLD),1.8),x=lerp(-175*k,reach-40*k,u)+way*0+14*v;
  return {p:'wave',x:way>0?x:W-x,y:H+16+70*(1-u)*(1-u)+230*k*v,r:way*(lerp(-9,3,u)+5*v),k,flip:way<0};
 };
 const waves=q=>{
  const top=cap(q.y,470,600),first=cap((H+16-top+(q.hard?84:104))/226,.66,.98);
  return [
   free({b:0,live:LOW,snd:'wave',hits:[[RUN-2,'spray',214,H-150*first,40,150]],marks:[[RUN-4,190,H-10,0]],parts:n=>[surge(1,226,first,n)]}),
   free({b:1,lead:46,live:LOW,snd:'wave',hits:[[RUN-2,'spray',150,H-176,-40,160]],marks:[[RUN-4,170,H-10,0]],parts:n=>[surge(-1,238,q.easy?.92:1.04,n)]}),
   free({b:2.1,lead:48,live:LOW+4,snd:'wave',hits:[[RUN+1,'splash',180,H-196,0,190],[RUN+4,'spray',180,H-220,0,170]],marks:[[RUN,180,H-10,0]],parts:n=>[surge(-1,190,1.14,n-3),surge(1,190,1.2,n)]})
  ].slice(0,q.easy?2:3);
 };

 // ── S12 쓰레기 산: 봉투 더미와 쓰레기통이 포물선으로 날아와 쌓인다. 쌓인 것은 끝까지 남아 설 자리가 줄어든다
 const FLY=34,HEAPS=[['heap',1.02],['heap2',.87],['heap3',.9]];
 const trash=q=>{
  const x=cap(q.x,56,186),y=cap(q.y,440,590),spots=[[x,y],[x+128,y+24],[x-6,y-104],[300,y-26],[x+118,y-92],[58,y-208],[300,y+66],[196,y-224]].filter((v,i)=>!q.easy||![3,6,7].includes(i));
  const gap=15,end=Math.round(((spots.length-1)*gap+26)*q.pace);
  return spots.map(([tx,ty],i)=>{
   const at=Math.round(i*gap*q.pace),way=i%2?1:-1,lean=way*(1.5+2*rnd(i+3)),[p,size]=HEAPS[i%3],k=size*(.95+.1*rnd(i+17)),X=cap(tx,62,W-62),foot=cap(ty+42,300,H-9),flip=i%4>1;
   return free({b:i,lead:i?54:0,live:end-at,crumble:true,dim:.28,snd:'heap',marks:[[0,X,foot-6,.9,i?1:2]],hits:[[0,'spray',X,foot-22,0,132]],front:[[0,X,foot,1.3]],shade:[[0,X,foot,196]],
    wait:n=>{const u=(n+FLY)/FLY;return u<0?null:[{p,x:lerp(HAND[0],X,u),y:lerp(HAND[1]+20,foot,u)-4*u*(1-u)*(120+20*(i%3)),r:lean+way*78*(1-u)*(1.3+u),k:k*(.34+.66*u),flip}];}, // 날아오는 것과 내려앉은 것은 같은 그림이다
    parts:n=>{const v=press(n);return [{p,x:X,y:foot,r:lean,k:k*(1+.12*v),ky:k*(1-.24*v),flip}];}});
  });
 };

 // ── S13 질투의 뱀: S 자로 기어 내려온다. 영웅이 선 자리를 지나는 굽이를 고른다. 굽이 안쪽 주머니에 선다
 const PACE=15.5,LINKS=27,PITCH=18;
 const trail=(x,y,up)=>{ // 길이로 잰 길: 1픽셀마다의 자리와 방향
  const amp=112,turn=440,psi=Math.asin(cap((x-W/2)/amp,-1,1)),at=v=>W/2+amp*Math.sin((v-y)*Math.PI*2/turn+psi),pts=[];
  let px=at(-70),py=-70,far=0;pts.push([px,py]);
  for(let v=-70+.25;v<H+90;v+=.25){const nx=at(v);far+=Math.hypot(nx-px,v-py);px=nx;py=v;if(far>=pts.length)pts.push([px,py]);}
  if(up)pts.reverse();return pts;
 };
 const serpent=(x,y,up,pace)=>{
  const road=trail(x,y,up),speed=PACE/Math.sqrt(pace),live=Math.ceil((road.length+LINKS*PITCH)/speed);
  const put=(d,p,k,extra)=>{const i=Math.round(d);if(i<0||i>=road.length)return null;const a=road[Math.max(0,i-5)],b=road[Math.min(road.length-1,i+5)];
   return {p,x:road[i][0],y:road[i][1],r:Math.atan2(b[1]-a[1],b[0]-a[0])/RAD-90,k,...extra};};
  return free({live,lead:up?56:0,dry:0,ebb:26,snd:'serpent',marks:[[4,x,60,0]],parts:n=>{
   const head=n*speed,list=[];
   for(let i=LINKS;i>0;i--){
    const d=head-i*PITCH,u=i/LINKS,sway=1+.05*Math.sin(n*.5-i*.7),k=(1.06-.62*u*u)*sway;
    const q=i===LINKS?put(d+9,'tail',.66):put(d,i%4===2?'fin':'coil',k,{ky:.98,thin:i%2===1});if(q)list.push(q);
   }
   const top=put(head,'head',1.04);if(top)list.push(top);
   return list;
  }});
 };

 // ── S14 식칼과 프라이팬: 도마질하듯 식칼이 한 줄을 훑고, 프라이팬이 파리채처럼 내려치고, 구석에서 크게 휘두른다
 const kitchen=q=>{
  const y=cap(q.y,430,588),chop=(x,cy,b,left,lead)=>({p:'cleaver',b,lead,x:left?x-168:x+168,y:cy-46,r:left?3:-3,k:1,flip:!left,off:[0,-46,left?-44:44,.06],go:5,fall:2.4,stay:true,shy:24,dim:.16,at:[x,cy+50,1],hit:['spray',x,cy+44,0,120]});
  const row=[46,140,234,328].map((x,i)=>({...chop(x,y,i*.62,true,0),live:i<3?8:12,shy:i?13:0,far:0})); // 다음 칼이 떨어지면 앞의 칼은 걷힌다: 검은 칼 둘이 겹치면 긴 쇳덩이로 보인다
  const slap=(x,cy,b)=>({p:'pan',b,lead:46,x:x+254,y:cy,r:-5,k:1,flip:true,off:[0,-34,58,.12],go:6,fall:2.6,stay:true,shy:30,dim:.2,at:[x,cy+54,1.3],hit:['splash',x,cy+30,0,170]});
  const swing=free({b:7.2,lead:48,live:17,dim:.2,echo:.8,snd:'pan',marks:[[8,190,H-24,1.2]],
   wait:n=>{const u=fit01((n+22)/22);return n<-22?null:[{p:'pan',x:W+34,y:H+44,r:lerp(56,100,out(u)),k:1,flip:true}];},
   parts:n=>{const u=out(n/16,1.5);return [{p:'pan',x:W+34,y:H+44,r:lerp(96,2,u),k:1.02,flip:true}];}});
  return [...row,slap(cap(q.x+14,74,190),y-134,3.8),...(q.easy?[]:[swing])];
 };

 // ── S16 같은 뒷면: 큰 동전이 바닥을 튀며 지나간다. 첫 동전은 영웅 위에 떨어진다. 둥근 길 아래, 튀는 자리와 자리 사이에 선다
 const HOP=172,RISE=196,DISC=50;
 const coin=(x0,way,b,pace,lead)=>{
  const beat=33*Math.sqrt(pace),vx=HOP/beat,g=8*RISE/(beat*beat),base=FLOOR-DISC,drop=Math.sqrt(2*(base+DISC+10)/g),first=way>0?x0:W-x0;
  const span=way>0?W+DISC+12-first:first+DISC+12,live=Math.ceil(drop+span/vx),hits=[];for(let t=drop;t<live&&hits.length<4;t+=beat)hits.push(Math.round(t));
  const at=n=>{const t=n-drop;let y;if(t<0)y=base-g*t*t/2;else{const f=t/beat%1;y=base-4*RISE*f*(1-f);}return [first+way*vx*t,y];};
  return free({b,lead,ahead:44,live,echo:.7,snd:'coin',front:hits.map(n=>[n,at(n)[0],FLOOR+3,.72]),marks:hits.map((n,i)=>[n,at(n)[0],FLOOR,.8,i?1:2]),hits:hits.map(n=>[n,'spray',at(n)[0],FLOOR-10,0,112]),
   parts:n=>{const [x,y]=at(n),t=n-drop,near=t<0?1:Math.min(t/beat%1,1-t/beat%1)*beat,z=near<2.4?.9+.1*near/2.4:1;return [{p:'coin',x,y:y+DISC*(1-z),r:way*vx*t/DISC/RAD,k:.98*(2-z),ky:.98*z}];}});
 };

 // ── S17 기억 보존: 천장의 고드름과 바닥의 얼음 이빨이 엇갈려 물고, 부서지고, 자리를 바꿔 다시 문다. 고드름이 닿지 않는 칸의 아래에 선다
 const jaws=q=>{
  const cols=[36,108,180,252,324],mine=cols.reduce((a,x,i)=>Math.abs(x-q.x)<Math.abs(cols[a]-q.x)?i:a,0)%2;
  return [0,1,2].slice(0,q.easy?2:3).map(b=>free({b,lead:b?44:0,live:16,crumble:true,snd:'ice',marks:cols.filter((x,i)=>(i+b)%2===mine).map((x,i)=>[1,x,H-10,.9,i?0:2]),front:cols.filter((x,i)=>(i+b)%2===mine).map(x=>[1,x,H-1,.62]),
   parts:n=>{const u=out((n+1)/5,2.2),shut=(1-u)*330;return cols.map((x,i)=>{const low=(i+b)%2===mine,tall=.94+.12*rnd(i*3+b*7);
    return low?{p:i%2?'ice':'ice2',x:x+spin(n)*.4,y:H+10+shut,r:0,k:.78,ky:.96*tall,flip:i%2===b%2}:{p:i%2?'ice2':'ice',x,y:-12-shut,r:180,k:.76,ky:1.24*tall,flip:i%2!==b%2};});}}));
 };

 // ── S19 하늘에 서려는 자: 하늘에서 갈라진 번개가 내리꽂힌다. 첫 번개의 가지 하나가 영웅을 겨눈다. 가지와 가지 사이에 선다
 const storm=q=>{
  const LIMB=[[268,164],[316,112],[364,138],[426,74],[474,98],[542,40],[580,58],[632,30]]; // 왼 가지가 꺾이는 자리(tools/build-late-panels-v43.py bolts)
  const i=Math.max(0,LIMB.findIndex(p=>p[0]>q.y)-1),[a,z]=[LIMB[i],LIMB[Math.min(LIMB.length-1,i+1)]],limb=W/2-170+lerp(a[1],z[1],fit01((q.y+8-a[0])/Math.max(1,z[0]-a[0]))),first=cap(q.x-limb,-46,72);
  const bolt=(dx,flip,b,lead)=>({how:'grow',p:'storm',b,lead,x:W/2+dx,y:-8,flip,run:3,from:'start',at:[W/2+dx,H-20,0],hit:['spray',W/2+dx+(flip?-12:12),H-26,0,150]});
  return [bolt(first,false,0,0),bolt(first>8?-40:52,true,1,44),bolt(first>8?46:-34,first<=8,2,44)].slice(0,q.easy?2:3);
 };

 // ── S20 복제된 패턴: 회로판이 바둑판의 반을 덮고, 뒤집혀 나머지 반을 덮는다. 비어 있는 칸으로 건너간다
 const CHIPS=['chip','chip2','chip3'],TILE=119,tileX=i=>W/2+(i-1)*TILE,tileY=j=>H-4-TILE*(j+.5);
 const tiles=q=>{
  const i0=Math.round((q.x-W/2)/TILE)+1,j0=cap(Math.round((H-4-q.y)/TILE-.5),0,3),odd=(i0+j0)%2,all=[];for(let j=0;j<4;j++)for(let i=0;i<3;i++)all.push([i,j]);
  return [0,1,2].slice(0,q.easy?2:3).map(b=>{const on=all.filter(([i,j])=>(i+j+b)%2===odd);const face=(i,j)=>({p:CHIPS[(i*2+j+b*2)%3],flip:(i+j*2+b)%4>1});return free({b,lead:b?44:0,live:17,crumble:true,snd:'chip',marks:on.map(([i,j],n)=>[1,tileX(i),tileY(j)+50,.62,n?0:2]),
   wait:n=>n<-13?null:on.map(([i,j])=>({...face(i,j),x:tileX(i),y:tileY(j),r:0,k:.98*Math.max(.06,Math.abs(Math.cos((n+13)/13*Math.PI*1.5+Math.PI/2))),ky:.98*(1.1-.1*(n+13)/13)})),
   parts:n=>on.map(([i,j])=>({...face(i,j),x:tileX(i),y:tileY(j)+spin(n)*.5,r:0,k:.98*(1+.05*press(n)),ky:.98*(1+.05*press(n))}))});});
 };

 // ── S21 폭격의 루프: 폭격이 한 칸씩 걸어 지나갔다가, 높이를 바꿔 되돌아온다. 한 줄에서 폭발과 폭발 사이에 선다
 const barrage=q=>{
  const step=Math.round(13*q.pace),burst=12,cols=[45,135,225,315],rows0=[H-54,H-234,H-414],span=(cols.length-1)*step+burst;
  const near=i=>rows0.map(y=>y-(i%2)*90),phase=cap(Math.round((H-54-q.y)/90),0,2)%2,mineCol=cols.reduce((a,x,i)=>Math.abs(x-q.x)<Math.abs(cols[a]-q.x)?i:a,0);
  return [0,1].map(b=>free({b:0,late:b*(span+Math.round(50*q.pace)),lead:b?48:0,live:span,snd:'blast',
   marks:cols.map((x,c)=>[c*step,b?W-x:x,H-20,0,1]),hits:[],
   ...(()=>{
    const boom=cols.map((x,c)=>{const X=b?W-x:x,i=cols.indexOf(X),lift=(i+mineCol+phase+b)%2;return {at:c*step,X,ys:near(lift),c};});
    const one=n=>boom.flatMap(({at,X,ys,c})=>{const m=n-at;return m<-12||m>=burst+20?[]:ys.map((y,j)=>m<0?{p:'shell',x:X+m*1.2,y:y+m*21,r:-3,k:.8,pale:true,a:.5*fit01((m+12)/5)}:
     m<burst?{p:'blast',x:X,y,r:(c*47+j*71)%360,k:.84*(.62+.38*out((m+1)/3))}:{p:'pit',x:X,y,r:(c*31+j*53)%360,k:.78,pale:true,a:.32*Math.pow(1-(m-burst)/20,1.6)});});
    return {wait:n=>n<-12?null:one(n),parts:one,gone:one};
   })()})).slice(0,q.easy?1:2);
 };

 // ── S22 무너진 경계: 톱니바퀴를 매단 성벽이 문 하나만 열어 두고 내려온다. 다음 성벽의 문은 다른 자리에 있고, 앞의 성벽이 지나간 다음에야 붉어진다
 const DOOR=43,FALL=8.4,BODY=122; // 문 폭의 반, 내려오는 빠르기, 성벽 몸의 높이
 const walls=q=>{
  const speed=FALL/Math.sqrt(q.pace),live=Math.ceil((H+214)/speed),a=cap(q.x<120?q.x+92:q.x-88,70,290),b=cap(a<180?a+104:a-104,70,290),c=cap(b<180?b+92:b-100,70,290);
  return [a,b,c].slice(0,q.easy?2:3).map((door,i)=>free({b:i,lead:i?42:0,ahead:42,live,snd:'wall',marks:[[0,180,20,0,2]],
   puffs:Array.from({length:11},(_,j)=>{const y=70+j*55,x=j%2?door-DOOR-62-j%3*48:door+DOOR+62+(j+1)%3*48;return [Math.ceil((y-8+BODY)/speed),x,y,.8+.1*(j%3)];}), // 지나간 자리에 남는 흙먼지
   parts:n=>{const y=8+n*speed,shake=1.5*Math.sin(n*.9),list=[{p:'wall',x:door-DOOR,y:y+shake,r:0,k:1},{p:'wall',x:door+DOOR,y:y-shake,r:0,k:1,flip:true}];
    for(let j=0;j<4;j++)for(const way of [-1,1]){const u=(n*.055+j*.37+(way>0?.22:0))%1;list.push({p:'dust',x:door+way*(DOOR+58+j*66),y:y+6,r:0,k:.44+.3*u,ky:.36+.3*u,flip:way>0,pale:true,a:2.1*Math.pow(1-u,.8)*fit01(u*6)});} // 바닥을 긁으며 앞으로 밀리는 먼지
    return list;},gone:()=>null}));
 };

 // ── S23 시스템의 거부권: 도장이 구불구불 칸을 옮기며 찍힌다. 찍혀 마른 칸으로 옮겨 선다
 const seals=q=>{
  const j0=cap(Math.round((H-4-q.y)/TILE-.5),0,1),line=[0,1,2],path=[];
  for(const [t,j] of [j0,j0+1,j0?0:2].entries())for(const i of t%2?[...line].reverse():line)path.push([i,j]);
  return path.slice(0,q.easy?6:9).map(([i,j],n0)=>{const X=tileX(i),Y=tileY(j),word=n0%2?'halt':'no',tilt=(n0%3-1)*2.5;return free({b:n0,lead:n0?46:0,live:14,snd:'seal',marks:[[0,X,Y+54,.8,n0%3?1:2]],
   wait:n=>{const u=fit01((n+15)/15),v=fit01((n+46)/46),mark={p:word+'-mark',x:X,y:Y,r:tilt,k:.95,a:.4+1.6*v*v}; // 인주 자국이 먼저 배어 나오고, 그 위로 도장이 떨어진다
    return n<-46?null:n<-15?[mark]:[mark,{p:'stamp',x:X,y:Y+57-150*(1-into(u,2.4)),r:tilt*2*(1-u),k:.94}];},
   parts:n=>[{p:word,x:X,y:Y,r:tilt,k:.95},{p:'stamp',x:X+10*out(n/9),y:Y+57-104*out(n/9),r:tilt+7*fit01(n/9),k:.94,pale:true,a:1.1*(1-fit01(n/12))}]});});
 };

 // ── S24 학대의 방: 천장에 매달려 깜빡이던 형광등이 좌우로 번갈아 떨어져 바닥에서 깨진다. 불이 떨어지는 쪽의 반대편으로 건너간다
 const lamps=q=>{
  const z=Math.sqrt(q.pace),top=62,floor=H-52,V=2.4,G=.15,fall=Math.ceil(z*(Math.sqrt(V*V+2*G*(floor-top))-V)/G),near=cap(q.x,92,104),far=W-near;
  return [near,far,near+6,far-6].slice(0,q.easy?3:4).map((x,i)=>{
   const way=i%2?-1:1,down=n=>{const t=cap(n,0,fall)/z;return Math.min(floor,top+V*t+G*t*t/2);};
   const tilt=n=>n<0?4.5*Math.sin(n*.1):way*8*out(n/22)*(n<fall?1:.5),lit=n=>rnd(Math.floor((n+900)/3)+i*31)>.3?1:.2; // 한쪽 사슬이 먼저 끊겨 기운 채 떨어진다. 불빛은 접촉이 나쁜 것처럼 껌뻑인다
   const hung=(n,y,r,slack)=>{const list=[{p:'glow',x:x-26*r*RAD,y:y+34,r,k:.86,pale:true,a:(n<0?1.9:.5)*lit(n)}],c=Math.cos(r*RAD),v=Math.sin(r*RAD); // 불빛과 끊어진 사슬. 떨어지기 시작하면 불빛을 낮춘다: 곧 맞을 붉은 자리를 하얗게 씻으면 안 된다
    for(const s of [-1,1])for(let j=0;j<6;j++){const up=41+j*(23+slack*(1+j*.35)),sway=slack*(j+1)*1.1*Math.sin(n*.21+j*.8+s);list.push({p:j%2?'side':'ring',x:x+s*65*c+up*v+sway,y:y+s*65*v-up*c,r:sway*3,k:.44,pale:true,a:1.25*(1-j/7)});}return list;};
   return free({b:i,lead:i?46:0,ahead:44,live:fall+8,dry:0,ebb:6,crumble:true,dim:.5,snd:'lamp',marks:[[fall,x,floor+36,1.1,2]],hits:[[fall,'splash',x,floor+8,0,200]],front:[[fall,x,floor+43,1.5]],shade:[[fall,x,floor+42,236]],
    wait:n=>[...hung(n,top,tilt(n),0),{p:'lamp',x,y:top,r:tilt(n),k:.92}],
    parts:n=>{const m=n-fall,r=tilt(n),y=down(n);if(m<0)return [...hung(n,y,r,fit01(n/20)),{p:'lamp',x,y,r,k:.92}];
     const v=press(m);return [{p:'glow',x,y:floor-4,r:0,k:1.1,pale:true,a:2.2*Math.exp(-m/3)},{p:'lamp',x,y:floor+6,r,k:.92*(1+.05*v),ky:.92*(1-.22*v)},{p:'glass',x,y:floor-6-2*m,r:i*40,k:.92+.12*m,ky:.66+.07*m}];}, // 닿는 틱에 유리가 터져 나간다
    gone:(n,v)=>[{p:'lamp',x,y:floor+6,r:tilt(n),k:.92},{p:'glass',x,y:floor-24+26*v*v,r:i*40+8*v,k:1.88+.5*v,ky:1.2+.2*v}]});
  });
 };

 // ── S25 중앙 코어 이주실: 우리에 갇힌 코어가 영웅에게 날아와 벽과 바닥을 튕긴다. 붉은 물이 다음 길을 먼저 보여 준다
 const BALL=62;
 const core=q=>{
  const speed=8.2/Math.sqrt(q.pace),live=Math.round((q.easy?120:168)*Math.sqrt(q.pace)),box=[BALL,W-BALL,70,FLOOR-BALL+2],pts=[],marks=[],hits=[];
  let x=HAND[0],y=HAND[1],vx=cap(q.x,BALL,W-BALL)-x,vy=cap(q.y,300,FLOOR-BALL)-y,turn=0;
  if(Math.abs(vx)<40)vx=-40;const long=Math.hypot(vx,vy);vx*=speed/long;vy*=speed/long;
  for(let n=0;n<=live;n++){
   pts.push([x,y,turn]);x+=vx;y+=vy;turn+=(vx>0?1:-1)*4.6;
   if(x<box[0]||x>box[1]){x=cap(x,box[0],box[1]);vx=-vx;hits.push([n+1,'spray',x<W/2?6:W-6,y,x<W/2?90:-90,130]);marks.push([n+1,x<W/2?10:W-10,y,0,1]);}
   if(y>box[3]){y=box[3];vy=-vy;marks.push([n+1,x,FLOOR,1.2,2]);hits.push([n+1,'splash',x,FLOOR-14,0,150]);}
   if(y<box[2]){y=box[2];vy=-vy;}
  }
  const at=n=>{const i=cap(n,0,live-1),a=Math.floor(i),f=i-a,p=pts[a],r=pts[a+1];return {p:'orb',x:lerp(p[0],r[0],f),y:lerp(p[1],r[1],f),r:lerp(p[2],r[2],f),k:.92};};
  return [free({b:0,ahead:46,live,echo:1,snd:'orb',marks,hits,front:hits.filter(h=>h[1]==='splash').map(([n,,at_])=>[n,at_,FLOOR+3,.9]),parts:n=>[at(n)],gone:(n,v)=>[{...at(live-1),y:at(live-1).y+30*v*v}],crumble:true})];
 };

 return {rows,attacks:{
  130:{gap:60,live:LOW,thud:2,strikes:waves},
  139:{gap:15,live:20,thud:1,strikes:trash},
  152:{gap:70,live:90,thud:0,strikes:q=>[serpent(cap(q.x,74,180),q.y,false,q.pace),...(q.easy?[]:[{...serpent(W-cap(q.x,74,180),q.y,true,q.pace),b:1}])]},
  165:{gap:15,live:12,thud:1,strikes:kitchen},
  199:{gap:76,live:90,thud:1,strikes:q=>{const x=cap(q.x,58,176);return [coin(x,1,0,q.pace,0),coin(W-(x+HOP*1.5>W-40?x+HOP*.5:x+HOP*1.5),-1,1,q.pace,48),coin(x+10,1,2,q.pace,48)].slice(0,q.easy?2:3);}},
  214:{gap:60,live:16,thud:2,strikes:jaws},
  241:{gap:56,live:12,thud:2,strikes:storm},
  251:{gap:62,live:17,thud:2,strikes:tiles},
  262:{gap:1,live:60,thud:1,strikes:barrage},
  275:{gap:67,live:90,thud:2,strikes:walls},
  283:{gap:13,live:14,thud:1,strikes:seals},
  300:{gap:56,live:100,thud:2,strikes:lamps},
  307:{gap:1,live:168,thud:1,strikes:core}
 }};
});
