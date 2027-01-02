/* 합일 v43 · 40스테이지부터 마지막까지의 보스 큰 공격(12-26 AAA 점검)
   27~38스테이지(src/arcade-phase2-far-v43.js)와 같은 틀이다. 보스마다 제 이야기의 물건이 제 몸짓으로 움직인다:
   갈비뼈는 닫히고, 발톱은 할퀴고, 검기는 흐르고, 차는 미끄러지고, 편지는 낙엽처럼 떨어지고, 가면 셋은 하나로 모인다.
   판정하는 법은 src/arcade-phase2-early-v43.js 가 맡는다. 좌표는 영웅이 왼쪽 반에 있을 때의 것이다(오른쪽이면 판을 통째로 뒤집는다).
   같은 n 에는 늘 같은 자리를 돌려주어야 한다(예고·판정·잔상이 모두 이것을 되풀이해 읽는다). */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Last=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function book(A,kit){
 'use strict';
 const {W,H,RAD,lerp,cap,fit01}=kit;
 const rows=[
  {seg:505,actor:'chief',stage:40,scene:'48',card:'소환된 의목사',theme:'chief-closing-ribs'},
  {seg:519,actor:'p6_demons',stage:41,scene:'49',card:'두 주인의 각성',theme:'demons-raking-claws'},
  {seg:529,actor:'chief',stage:42,scene:'50',card:'환도의 공명',theme:'chief-resonant-sword',role:'episode'}, // 부의 마지막 보스
  {seg:544,actor:'p7_car',stage:43,scene:'52',card:'젖은 도로',theme:'car-skidding-lanes'},
  {seg:551,actor:'p7_shadow',stage:44,scene:'53',card:'떨어지는 사람',theme:'shadow-falling-letters'},
  {seg:560,actor:'p7_alarm',stage:45,scene:'54',card:'청록빌라 방화문',theme:'alarm-fire-shutters'},
  {seg:583,actor:'p8_chip',stage:47,scene:'56',card:'거대한 신경망',theme:'chip-circuit-traces'},
  {seg:596,actor:'p8_collective',stage:48,scene:'57',card:'더 큰 하나',theme:'collective-merging-masks'},
  {seg:603,actor:'p8_brainwashed_elder',stage:49,scene:'58',card:'봉인된 기억',theme:'elder-unrolling-scrolls'},
  {seg:621,actor:'rian',stage:50,scene:'60',card:'황금 육망성',theme:'rian-twin-triangles'},
  {seg:629,actor:'cultist',stage:51,scene:'59',card:'처음 세웠던 목표',theme:'cultist-walking-legs'},
  {seg:639,actor:'cultist',stage:52,scene:'61',card:'공간을 왜곡',theme:'cultist-cracking-space',role:'episode'}
 ].map(r=>({role:'main',late:true,...r}));

 const FLOOR=H-6;
 const out=(u,p=2)=>1-Math.pow(1-fit01(u),p),into=(u,p=2)=>Math.pow(fit01(u),p),glide=u=>{const v=fit01(u);return v*v*(3-2*v);};
 const press=n=>Math.exp(-n/2.2)*Math.cos(n*1.15); // 무거운 것이 내려앉은 뒤의 눌림
 const free=o=>({how:'free',...o});

 // ── S40 소환된 의목사: 양옆 벽에서 늑골이 솟아 가슴우리처럼 닫힌다. 벌어졌다 다시 닫힐 때는 반 칸 어긋난다. 뼈와 뼈 사이에 선다
 const ribs=q=>{
  const P=q.easy?140:q.hard?112:124,K=.8,live=Math.round(26*q.pace);
  const wave=(i,shift)=>{const y0=q.y+shift*P,rowsY=[];for(let y=y0-Math.ceil(y0/P)*P;y<H+50;y+=P)if(y>70)rowsY.push(y);
   const shut=n=>1-Math.pow(1-fit01((n+1)/7),2.4),set=(u,tilt,extra)=>rowsY.flatMap((y,j)=>[-1,1].map(way=>({p:'rib',x:way<0?-216*(1-u):W+216*(1-u),y:y+(j%2?2:-2),r:(way<0?1:-1)*tilt,k:K,flip:way>0,...extra})));
   return free({b:i,lead:i?48:0,live,ebb:8,snd:'chip',marks:[[2,30,y0+20,.6,1],[2,W-30,y0+20,.6,2]],hits:[[6,'splash',W/2,y0,0,200]],
    wait:n=>n<-30?null:set(.12+.1*fit01((n+30)/24)-.08*fit01((n+5)/5),-6),parts:n=>set(shut(n),-1.6*press(Math.max(0,n-6))),gone:(n,v)=>set(1-.8*v,-5*v)});};
  return [wave(0,0),wave(1,.5),wave(2,0),wave(3,.5)].slice(0,q.easy?3:4);
 };

 // ── S41 두 주인의 각성: 마주 선 두 악마의 손이 엇갈려 판을 할퀸다. 파인 자국은 끝까지 남는다. 자국과 자국 사이의 빈 종이로 옮긴다
 const rakes=q=>{
  const LONG=770,gap=40,z=q.pace,count=q.easy?2:3,end=Math.round(((count-1)*gap+44)*z);
  const rake=(px,py,deg,b)=>{const c=Math.cos(deg*RAD),s=Math.sin(deg*RAD),back=Math.min((py+70)/s,690),x0=px-back*c,y0=py-back*s,run=17,live=end-Math.round(b*gap*z);
   const at=n=>{const u=.04+.96*glide((n+2)/run);return [{p:'gouge',x:x0,y:y0,r:deg,k:.96,g:u,from:'start'},...(n<run+3?[{p:'claw',x:x0+c*LONG*.96*u,y:y0+s*LONG*.96*u,r:deg-90,k:1.02}]:[])];};
   return free({b,lead:b?50:0,live,echo:.7,ahead:b?46:104,dry:0,crumble:true,snd:'whip',marks:[[12,cap(px,20,W-20),py,.6,1]],hits:[[12,'spray',px,py,deg-90,150]],
    wait:n=>{const u=fit01((n+34)/26);return n<-34?null:[{p:'claw',x:x0+c*(70+30*u-46*fit01((n+7)/7)),y:y0+s*(70+30*u-46*fit01((n+7)/7)),r:deg-90+7*Math.sin(n*.3)*(1-u),k:1.02}];},parts:at,gone:()=>null});};
  return [rake(q.x,q.y,61,0),rake(q.x+66,q.y-30,121,1),rake(W-46,q.y,90,2)].slice(0,count);
 };

 // ── S42 환도의 공명: 허공의 환도가 한 번 휘둘릴 때마다 초승달 검기가 비스듬히 흘러내린다. 칼이 치우친 반대편으로 넘는다. 마지막은 두 줄기가 엇갈린다
 const slashes=q=>{
  const v=7.6/Math.sqrt(q.pace),live=Math.ceil((H+190)/v);
  const cut=(x,way,b,k,lead,drift=26)=>{
   const at=n=>({p:'slash',x:x+way*drift*(n/live-.6),y:-88+v*n,r:-way*(13+3*Math.sin(n*.16)),k:k*(.8+.2*fit01(n/12))});
   return free({b,lead,ahead:b?46:104,live,echo:1,snd:'whip',marks:[[Math.round((FLOOR+88)/v),x+way*4,FLOOR,.8,1]],hits:[[Math.round(live*.5),'spray',x,H*.5,0,110]],
    wait:n=>n<-32?null:[{p:'sword',x:x+way*34,y:176,r:way*lerp(-74,64,into((n+32)/32,3)),k:.62,pale:true,a:1.5*fit01((n+32)/8)}],parts:n=>[at(n)],gone:()=>null});};
  const l=cap(q.x,92,118),r=W-l;
  return q.easy?[cut(l,1,0,.72,0),cut(r,-1,1.1,.72,50),cut(l,1,2.2,.72,50)]:[cut(l,1,0,.78,0),cut(r,-1,1,.78,48),cut(l,1,2,.78,48),cut(r,-1,3,.78,48),cut(74,-1,4.1,.5,48,-40),cut(W-74,1,4.1,.5,48,-40)];
 };

 // ── S43 젖은 도로: 은회색 승용차가 젖은 길에서 미끄러지며 비스듬히 가로지른다. 바퀴 자국은 닿아도 괜찮다. 차가 온 쪽 위로 비켜난다
 const cars=q=>{
  const v=9.8/Math.sqrt(q.pace),tilt=27,live=Math.ceil((W+300)/(v*Math.cos(tilt*RAD)));
  const car=(yAt,way,b,lead)=>{const x0=-150,t=Math.tan(tilt*RAD),y=x=>yAt+(x-(way>0?q.x:W-q.x))*t;
   const at=n=>{const x=x0+v*Math.cos(tilt*RAD)*(n+live*.055*Math.sin(n/live*2*Math.PI));return {x:way>0?x:W-x,y:y(x),r:way*(1+13*Math.sin(n*.085+b*1.3)),k:.98,flip:way<0};};
   return free({b,lead,ahead:b?46:104,live,echo:.6,snd:'pan',marks:[[12,at(12).x-way*60,at(12).y+30,.6,1]],puffs:Array.from({length:3},(_,i)=>{const n=27+i*15,a=at(n);return [n,a.x-way*60,a.y+30,.5+.1*(i%2)];}),
    wait:n=>n<-26?null:[{p:'car',...at(0),x:way>0?-96+3*Math.sin(n*1.3):W+96-3*Math.sin(n*1.3),y:y(-96)}],
    parts:n=>{const a=at(n);const c=Math.cos(a.r*RAD),e=Math.sin(a.r*RAD),on=(u,v)=>({x:a.x+way*u*c-v*e,y:a.y+way*u*e+v*c});
     return [{p:'skid',...on(-58,16),r:way*tilt,k:1.15,flip:way<0,pale:true,a:1.5},{p:'shade',...on(4,36),r:a.r+way*14,k:.98,flip:way<0,pale:true,a:1.7},{p:'spray',...on(-60,34),r:way*(tilt-4+5*Math.sin(n*.7)),k:.9+.14*Math.sin(n*.55),flip:way<0,pale:true,a:1.3},{p:'spray',...on(-6,52),r:way*(tilt+2-4*Math.sin(n*.6)),k:.6+.1*Math.cos(n*.5),flip:way<0,pale:true,a:1.2},{p:'car',...a}];},gone:()=>null});};
  const up=126;
  return q.easy?[car(q.y,1,0,0),car(q.y-up,-1,1.15,48),car(q.y,1,2.3,48)]:[car(q.y,1,0,0),car(q.y-up,-1,1.05,48),car(q.y+6,1,2.1,48),car(q.y,-1,3.15,48),car(q.y-up*1.1,1,4.1,48)];
 };

 // ── S44 떨어지는 사람: 부치지 못한 편지들이 검게 젖어 낙엽처럼 좌우로 미끄러지며 떨어진다. 왼쪽과 오른쪽이 번갈아 온다. 지나간 자리로 건넌다
 const letters=q=>{
  const v=5.2/Math.sqrt(q.pace),live=Math.ceil((H+172)/v),A_=30;
  const page=(x,b,lead,s)=>{const at=n=>{const g=n*.1+s;return {p:s%2?'page2':'page',x:x+A_*Math.sin(g),y:-66+v*n+15*Math.sin(2*g),r:-25*Math.cos(g),k:.9+.05*Math.sin(2*g),flip:s%4>1};};
   return free({b,lead,ahead:b?46:104,live,echo:.6,snd:'chip',marks:[[Math.round((FLOOR+30)/v),x+A_*Math.sin((FLOOR+30)/v*.1+s),FLOOR,.5,0]],wait:n=>n<-28?null:[{...at(0),y:at(0).y-44*(1-fit01((n+28)/26))}],parts:n=>{const p=at(n),h=26*cap(1-p.y/FLOOR,.15,1);return [{p:'shade',x:p.x+h*.6,y:p.y+h,r:p.r,k:p.k,flip:p.flip,pale:true,a:1.5},p];},gone:()=>null});};
  const l=88,r=W-88;
  return [page(l,0,0,0),page(r,1.45,48,1),page(l,2.9,48,2),page(r,4.35,48,3),page(l,5.8,48,4)].slice(0,q.easy?3:5);
 };

 // ── S45 청록빌라 방화문: 철문이 천장에서 떨어져 두 칸씩 막는다. 열린 한 칸이 매번 바뀐다. 붉지 않은 칸으로 먼저 간다
 const shutters=q=>{
  const live=Math.round((q.easy?34:30)*q.pace),lane=i=>60+120*i,OPEN=q.x<121?[1,2,1,0]:[2,1,0,1]; // 열리는 칸은 늘 바로 옆 칸으로 옮겨 간다
  const door=(i,b,lead,d)=>{const x=lane(i);
   const at=n=>({p:'door',x,y:lerp(-24,H-1,into((n+1)/9,1.8))-(n>8?9*Math.max(0,press(n-8)):0),r:0,k:1.02});
   return free({b,late:d,lead,live,dry:0,ebb:6,snd:'wall',marks:[[8,x-34,FLOOR,1.25,2],[8,x+34,FLOOR,1.1,1],[13,x,FLOOR,.8,0]],hits:[[8,'spray',x,FLOOR-10,0,190],[9,'splash',x-46,FLOOR-14,-20,120],[9,'splash',x+46,FLOOR-14,20,120]],front:[[8,x,FLOOR,1]],
    wait:n=>n<-26?null:[{p:'door',x:x+1.4*Math.sin(n*2.1),y:-24+34*fit01((n+26)/14),r:0,k:1.02}],parts:n=>[at(n)],gone:(n,v)=>[{p:'door',x,y:H-1-H*.9*v*v,r:0,k:1.02}]});};
  const gap=1.35;
  return OPEN.slice(0,q.easy?3:4).flatMap((open,s)=>[0,1,2].filter(i=>i!==open).map((i,j)=>door(i,s*gap,s?48:0,j*5)));
 };

 // ── S47 거대한 신경망: 회로가 판을 가로질러 꺾이며 이어진다. 꺾이는 곳마다 접점이 박히고 끝까지 남는다. 배선과 배선 사이의 빈 칸에 선다
 const WIRE=420;
 const traces=q=>{
  const x=cap(q.x,70,170),y=cap(q.y,440,588),gap=34;
  const lines=[
   [[x+128,-14],[x+128,y-206],[x,y-78],[x,H+16]],
   [[W+16,y-112],[x+178,y-112],[x+92,y-26],[x+92,H+16]],
   [[-16,y-250],[x-6,y-250],[x+128,y-384],[x+128,-14]],
   [[W-22,-14],[W-22,y-40],[W-70,y+8],[W-70,H+16]]
  ].slice(0,q.easy?3:4),end=Math.round(((lines.length-1)*gap+40)*q.pace);
  return lines.map((pts,i)=>{
   const legs=pts.slice(1).map((p,j)=>{const a=pts[j],long=Math.hypot(p[0]-a[0],p[1]-a[1]);return {a,p,long,r:Math.atan2(p[1]-a[1],p[0]-a[0])/RAD};}),total=legs.reduce((s,l)=>s+l.long,0),run=20,live=end-Math.round(i*gap*q.pace);
   const at=n=>{let left=total*(.05+.95*out((n+1)/run,1.6));const list=[],pads=[];legs.forEach((l,j)=>{if(left<=0)return;const use=Math.min(left,l.long);for(let s=0;s<use-1;s+=WIRE)list.push({p:'wire',x:l.a[0]+(l.p[0]-l.a[0])*s/l.long,y:l.a[1]+(l.p[1]-l.a[1])*s/l.long,r:l.r,k:1,g:Math.min(1,(use-s)/WIRE),from:'start'});left-=l.long;if(left>-1&&j<legs.length-1){const u=Math.max(0,left);pads.push({p:'root',x:l.p[0],y:l.p[1],r:j*77+i*40,k:.35+.75*out(u/150,2),pale:true,a:1.7},{p:'pad',x:l.p[0],y:l.p[1],r:j*50+i*31,k:.84+.3*Math.exp(-u/70)+.16*Math.exp(-Math.pow((n-run-3)/2.4,2))});}});return [...pads.filter(a=>a.pale),...list,...pads.filter(a=>!a.pale)];};
   return free({b:i,late:0,lead:i?48:0,live,ahead:46,dry:0,crumble:true,snd:'chip',marks:[[run-4,cap(pts[1][0],14,W-14),cap(pts[1][1],60,FLOOR),.5,1]],hits:[[run-4,'splash',pts[1][0],pts[1][1],0,150]],parts:at,gone:()=>null});
  });
 };

 // ── S48 더 큰 하나: 흩어진 세 얼굴이 휘돌며 다가와 하나의 큰 얼굴이 되고, 금을 따라 두 쪽으로 갈라져 떨어진다. 얼굴들이 오는 사이로 빠져나간다
 const masks=q=>{
  const z=Math.sqrt(q.pace),GO=Math.round(36*z),HOLD=Math.round(24*z),live=GO+HOLD,BIG=1.3;
  const gather=(cx,cy,turn,b,lead)=>{
   const face=(i,u)=>{const a=(turn+i*120+72*(1-u))*RAD,R=300*(1-u);return {p:'mask',x:cx+R*Math.cos(a),y:cy+R*Math.sin(a),r:(i-1)*16*(1-u)+7*Math.sin(u*5+i),k:.5+.12*u,flip:i===1};};
   return free({b,lead,ahead:b?46:104,live,echo:.7,ebb:8,snd:'bell',marks:[[GO,cx,Math.min(cy+118,FLOOR),1.1,2]],hits:[[GO,'spray',cx,cy,0,240]],
    wait:n=>n<-34?null:[0,1,2].map(i=>({...face(i,.02),k:.5*fit01((n+34)/20)})),
    parts:n=>{if(n<GO)return [0,1,2].map(i=>face(i,.02+.98*into((n+1)/GO,1.5)));const m=n-GO;return [{p:'mask',x:cx+(m>HOLD-8?1.6*Math.sin(m*2.6):0),y:cy,r:0,k:BIG*(1+.12*press(m))}];},
    gone:(n,v)=>[-1,1].map(w=>({p:w<0?'left':'right',x:cx+w*(8+70*v),y:cy+120*v*v,r:w*26*v,k:BIG}))});};
  const x=cap(q.x,100,170),y=cap(q.y-6,440,510);
  return [gather(x,y,-90,0,0),gather(W-x,y-40,90,1.9,48),gather(W/2-10,y+14,-90,3.8,48)].slice(0,q.easy?2:3);
 };

 // ── S49 봉인된 기억: 검은 비단 두루마리가 천장에서 굴러 떨어지며 풀린다. 비스듬히 엇갈린 채 끝까지 걸려 있다. 비단과 비단 사이의 칸에 선다
 const SILK=700;
 const scrolls=q=>{
  const gap=30,list=[[q.x,q.y,7],[q.x+134,q.y,-13],[q.x+52,q.y-180,33],[W-22,q.y,4]].slice(0,q.easy?3:4),end=Math.round(((list.length-1)*gap+42)*q.pace);
  return list.map(([px,py,deg],i)=>{const c=Math.cos(deg*RAD),s=Math.sin(deg*RAD),y0=-14,x0=px+(py-y0)*Math.tan(deg*RAD),long=Math.min(SILK*1.04,(H+70)/c),run=17,live=end-Math.round(i*gap*q.pace);
   const at=n=>{const u=.05+.95*into((n+2)/run,1.5),d=long*u;return [{p:'under',x:x0+9,y:y0+7,r:deg,k:1.04,g:cap(d/(SILK*1.04),0,1),from:'start',pale:true,a:1.5},{p:'strip',x:x0,y:y0,r:deg,k:1.04,g:cap(d/(SILK*1.04),0,1),from:'start'},...(d<long-4?[{p:'roll',x:x0-s*d,y:y0+c*d,r:deg,k:1.04}]:[])];};
   return free({b:i,lead:i?48:0,live,ahead:46,dry:0,echo:.4,crumble:true,snd:'strand',marks:[[run-1,x0-s*(H/c-14),FLOOR,.8,1]],hits:[[run-2,'spray',x0-s*(H/c-30),H-26,0,120]],
    wait:n=>n<-28?null:[{p:'roll',x:x0-s*24,y:y0+c*24*fit01((n+28)/16)+2*Math.sin(n*1.5)*fit01((n+10)/6),r:deg,k:1.04}],parts:at,gone:()=>null});});
 };

 // ── S50 황금 육망성: 두 사람이 엇박으로 세모를 긋는다. 바로 선 세모, 거꾸로 선 세모가 겹쳐 육망성이 되고, 다음 별은 앞 별의 한가운데를 지난다. 획이 비운 칸으로 옮긴다
 const triangles=q=>{
  const R=152,SIDE=R*Math.sqrt(3),run=8,gap=38,z=q.pace;
  const tri=(cx,cy,up,b,stay,whole)=>{const shut=3*run,beat=n=>whole&&n>=shut?Math.exp(-(n-shut)/4):0; // whole: 이 세모가 닫히면 육망성이 된다. 그 틱에 한 번 크게 울린다
   const v=[0,1,2].map(i=>{const a=((up?-90:90)+i*120)*RAD;return [cx+R*Math.cos(a),cy+R*Math.sin(a)];}),live=Math.round(stay*z);
   const side=(i,g,pulse=0)=>{const a=v[i],p=v[(i+1)%3];return {p:'beam',x:a[0],y:a[1],r:Math.atan2(p[1]-a[1],p[0]-a[0])/RAD,k:SIDE/388,ky:1+.3*pulse,g,from:'start'};};
   const at=n=>{const list=[];for(let i=0;i<3;i++){const u=(n+2-i*run)/run;if(u>0)list.push(side(i,.08+.92*out(u,1.8),beat(n)));}for(let i=0;i<3;i++)if(n+2>i*run)list.push({p:'knot',x:v[i][0],y:v[i][1],r:0,k:.86+.3*Math.exp(-(n+2-i*run)/3)+.34*beat(n)});return list;};
   return free({b,lead:b?50:0,live,ahead:b?46:104,dry:0,ebb:6,crumble:true,snd:'chip',marks:[...v.map(([x,y],i)=>[i*run,cap(x,14,W-14),cap(y,60,FLOOR),.5,i?0:1]),...(whole?[[shut,cx,cy,0,2]]:[])],hits:[...[0,1,2].map(i=>[i*run+3,'splash',v[i][0],v[i][1],0,120]),...(whole?[0,1,2,3,4,5].map(i=>[shut+(i%2),'splash',cx+(i<3?1:-1)*(v[i%3][0]-cx),cy+(i<3?1:-1)*(v[i%3][1]-cy),0,190]):[])],wait:n=>n<-26?null:[0,1,2].map(i=>({p:'knot',x:v[i][0],y:v[i][1],r:0,k:.7*fit01((n+26)/14)})),parts:at,gone:()=>null});};
  const cx=cap(q.x+44,148,212),cy=cap(q.y-R/2,320,474); // 여섯 꼭짓점이 늘 판 안에 든다
  return [tri(cx,cy,true,0,74),tri(cx,cy,false,1,74-gap,true),tri(W-cx,cy-R/2,false,2.6,72),tri(W-cx,cy-R/2,true,3.6,72-gap,true)].slice(0,q.easy?3:4);
 };

 // ── S51 처음 세웠던 목표: 교주의 등에서 뻗은 거미 다리가 하나씩 들려 올라갔다가 내리꽂힌다. 두 마디가 꺾인 채 버티고 선다. 든 다리의 발끝 그림자를 보고 비킨다
 const THIGH=204,SHIN=306.7,BENT=12;
 const legs=q=>{
  const z=q.pace,live=Math.round(38*z);
  const pose=(way,fx,fy,k,extra)=>{ // way -1: 왼쪽 벽 밖의 엉덩이에서 뻗는다. 무릎은 위로 꺾인다
   const hx=way<0?-34:W+34,hy=cap(fy-330,40,230),a=THIGH*k,b=SHIN*k,dx=fx-hx,dy=fy-hy,d=cap(Math.hypot(dx,dy),Math.abs(a-b)+4,a+b-4),base=Math.atan2(dy,dx),turn=Math.acos(cap((a*a+d*d-b*b)/(2*a*d),-1,1)),up=way<0?-1:1,ta=base+up*turn,kx=hx+a*Math.cos(ta),ky=hy+a*Math.sin(ta),sa=Math.atan2(fy-ky,fx-kx)/RAD,L=way<0;
   return [{p:'thigh',x:hx,y:hy,r:L?ta/RAD:ta/RAD+180,k,flip:!L,...extra},{p:'shin',x:kx,y:ky,r:L?sa-BENT:sa+180+BENT,k,flip:!L,...extra},{p:'joint',x:kx,y:ky,r:0,k:k*.98,...extra}];};
  const stab=(way,fx,fy,b,lead)=>{const k=cap(Math.hypot(fx-(way<0?-34:W+34),fy-cap(fy-330,40,230))/420,.88,1.12);
   const lift=n=>{const u=n<-14?glide((n+44)/30):1-into((n+14)/14,2.6)*.55;return 92*u;};
   return free({b,lead,live,ahead:46,echo:.8,ebb:7,crumble:false,snd:'strand',marks:[[1,fx,Math.min(fy+8,FLOOR),.9,b%3|0]],hits:[[1,'spray',fx,fy-6,0,150]],front:[[1,fx,fy+4,.7]],
    wait:n=>n<-44?null:pose(way,fx-way*14*lift(n)/92,fy-lift(n),k),parts:n=>pose(way,fx,fy-41*Math.pow(1-fit01((n+1)/3),2)+1.5*press(n),k),gone:(n,v)=>pose(way,fx+way*30*v,fy-120*v,k)});};
  const x=q.x,y=cap(q.y+26,500,FLOOR-2),r=W-x;
  return [stab(-1,x+13,y+6,0,0),stab(1,cap(x+110,150,260),y-36,.8,48),stab(-1,cap(x+40,96,180),y-120,1.9,48),stab(1,cap(r,200,306),y+10,2.5,48),stab(-1,x+13,y+6,3.6,48),stab(1,cap(x+84,140,250),y-60,4.2,48)].slice(0,q.easy?4:6);
 };

 // ── S52 공간을 왜곡: 허공의 한 점이 깨지며 금이 사방으로 뻗는다. 다음 금은 다른 점에서 터진다. 금과 금 사이의 조각에 선다
 const cracks=q=>{
  const live=Math.round(34*q.pace),K=.86;
  const burst=(px,py,aim,b,lead,n0)=>{const angs=Array.from({length:n0},(_,i)=>aim+360/n0*i+(i?[0,9,-8,6,-10,7][i%6]:0));
   const fan=360/n0/60; // 면의 그림은 60도 쐐기다
   const glass=n=>angs.flatMap((r,i)=>{const far=i<n0-1?angs[i+1]:angs[0]+360,mid=(r+far)/2,fade=n<13?1.5:Math.max(.5,1.5-(n-13)*.09),slip=out((n-2)/10,2),list=[]; // 금 사이의 면이 바깥으로 밀리며 어긋난다. 다음 예고가 짙어지기 전에 옅어진다
    [['facet',3,7],['facet2',5,13],['facet3',6,20]].forEach(([p,at,far_],j)=>{if(n<at)return;const d=far_*slip;list.push({p,x:px+d*Math.cos(mid*RAD),y:py+d*Math.sin(mid*RAD),r:mid+(i%2?1:-1)*(2+2*j)*slip,k:K,ky:K*Math.min(1.3,fan),flip:false,pale:true,a:fade*(.7+.3*((i+j)%3))});});
    return list;});
   return free({b,lead,ahead:b?46:104,live,ebb:9,snd:'chip',marks:[[0,cap(px,14,W-14),cap(py,60,FLOOR),.7,1]],hits:[[0,'spray',px,py,0,210],[3,'splash',px,py,0,240]],
    wait:n=>n<-24?null:[{p:'shard',x:px,y:py,r:n*3,k:.3+.5*into((n+24)/24,2)}],
    parts:n=>[...glass(n),...angs.map((r,i)=>({p:i%2?'crack2':'crack',x:px,y:py,r,k:K,flip:false,g:.06+.94*out((n+1)/8,2.2),from:'start'}))],
    gone:(n,v)=>angs.flatMap((r,i)=>[{p:i%2?'crack2':'crack',x:px,y:py,r,k:K,flip:false,g:Math.max(.04,1-v),from:'start'},{p:'shard',x:px+Math.cos(r*RAD)*(70+60*(i%3)),y:py+Math.sin(r*RAD)*(70+60*(i%3))+150*v*v,r:r+90*v*(i%2?1:-1),k:.8+.2*(i%3)}])});};
  const aim=(x,y)=>Math.atan2(q.y-y,q.x-x)/RAD,n0=q.easy?4:5,a=[cap(q.x+96,150,250),q.y-150],b=[cap(q.x+16,70,190),cap(q.y-30,420,560)],c=[W-60,q.y-60];
  return [burst(...a,aim(...a),0,0,n0),burst(...b,-38,1.35,48,n0),burst(...c,aim(...c),2.7,48,n0),burst(W/2,q.y-190,70,4.05,48,n0)].slice(0,q.easy?3:4);
 };

 const A_=(gap,live,strikes,thud=1)=>({gap,live,thud,strikes});
 return {rows,attacks:{
  505:A_(52,26,ribs),519:A_(40,40,rakes),529:A_(44,60,slashes),544:A_(46,60,cars),551:A_(40,120,letters),560:A_(44,30,shutters,2),
  583:A_(34,60,traces),596:A_(44,60,masks,2),603:A_(30,60,scrolls),621:A_(38,60,triangles),629:A_(40,38,legs),639:{...A_(42,34,cracks),vein:true} // vein: 예고를 번진 붉은 면이 아니라 자라는 금으로 그린다
 }};
});
