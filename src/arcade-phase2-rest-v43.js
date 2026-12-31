/* 합일 v43 · 옛 그림으로 남아 있던 26·39스테이지 보스의 큰 공격(12-26 최종 점검)과 1스테이지 보스의 첫 큰 공격(1-1)
   27~52스테이지(src/arcade-phase2-far-v43.js, -last-v43.js)와 같은 틀이다. 톱니바퀴는 구르고, 열쇠는 꽂혀 돌고, 화살표는 땅에서 솟고, 시계 추는 흔들린다.
   판정하는 법은 src/arcade-phase2-early-v43.js 가 맡는다. 좌표는 영웅이 왼쪽 반에 있을 때의 것이다(오른쪽이면 판을 통째로 뒤집는다).
   같은 n 에는 늘 같은 자리를 돌려주어야 한다(예고·판정·잔상이 모두 이것을 되풀이해 읽는다). */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Rest=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function book(A,kit){
 'use strict';
 const {W,H,RAD,lerp,cap,fit01}=kit;
 const rows=[
  {seg:6,actor:'p1_tree',role:'main',stage:1,scene:'01',card:'다가오는 뿌리',theme:'tree-marching-roots'},
  {seg:319,actor:'p3_gate',stage:26,scene:'29',card:'기계 괴물의 갑옷',theme:'gate-rolling-gears'},
  {seg:321,actor:'p3_gate',stage:26,scene:'29',card:'기억의 문',theme:'gate-turning-key'},
  {seg:325,actor:'p3_gate',stage:26,scene:'29',card:'귀환 좌표',theme:'gate-homeward-arrows'},
  {seg:487,actor:'siren',stage:39,scene:'46',card:'시간 수확',theme:'siren-harvest-pendulum'},
  // 같은 보스의 뒤 단계에서 한 번 더
  {seg:323,actor:'p3_gate',stage:26,scene:'29',card:'반복을 명령하는 연결',theme:'gate-rolling-gears',encore:true},
  {seg:497,actor:'siren',stage:39,scene:'46',card:'자유의지의 시간',theme:'siren-harvest-pendulum',encore:true}
 ].map(r=>({role:'episode',late:true,...r}));

 const FLOOR=H-6;
 const out=(u,p=2)=>1-Math.pow(1-fit01(u),p),into=(u,p=2)=>Math.pow(fit01(u),p),glide=u=>{const v=fit01(u);return v*v*(3-2*v);};
 const free=o=>({how:'free',...o});

 // ── S1 다가오는 뿌리: 보스의 발치에서 땅이 갈라지며 뿌리가 한 줄로 솟아 영웅에게 다가온다. 줄 옆으로 비켜서면 산다. 다음 줄은 비켜선 자리 너머에서 온다
 const roots=q=>{
  const STEP=q.easy?82:74,BEAT=Math.round(7*q.pace),STAY=Math.round(20*q.pace),SINK=9;
  const trail=(x1,b,lead,seed)=>{
   const ends=q.y+12,at=[];for(let y=ends;y>205;y-=STEP)at.unshift(y);for(let y=ends+STEP;y<H+30;y+=STEP)at.push(y); // 한 그루는 꼭 영웅이 선 높이에서 솟는다
   const spots=at.map((y,i)=>{const u=fit01((y-150)/(ends-150));return {x:lerp(180,x1,Math.pow(u,.72))+(y===ends?0:(i%2?9:-9)),y,big:i%2===seed%2,flip:(i+seed)%3===1,at:i*BEAT};}),last=spots.length-1,live=last*BEAT+STAY;
   const from=i=>i?spots[i-1]:{x:180,y:158};
   const rise=(e,n)=>{const m=n-e.at,u=out((m+1)/5,2.6),k=e.big?.74:.8;return {p:e.big?'spike':'hand',x:e.x,y:e.y,r:(e.flip?5:-5)+2.6*Math.exp(-m/5)*Math.sin(m*1.9),k:k*(.72+.28*u),ky:k*(.12+.88*u)*(1+.12*Math.exp(-m/3)*Math.sin(m*1.3)),flip:e.flip};};
   const seam=(i,g,a)=>{const s=from(i),e=spots[i],dx=e.x-s.x,dy=e.y-s.y;return {p:'seam',x:s.x,y:s.y,r:Math.atan2(dy,dx)/RAD,k:Math.hypot(dx,dy)/104*g,ky:.9,pale:true,a};}; // 뿌리보다 먼저 땅이 갈라져 온다
   const parts=n=>{const list=[];spots.forEach((e,i)=>{const m=n-e.at;if(m>=-9)list.push(seam(i,into((m+10)/10,1.4),1.7*(1-.6*fit01((m-STAY)/20))));});
    spots.forEach(e=>{const m=n-e.at;if(m<0)return;if(m<STAY)list.push(rise(e,n));else if(m<STAY+SINK){const v=(m-STAY)/SINK,w=rise(e,n);list.push({...w,ky:w.ky*(1-.8*v*v),pale:true,a:1.5*(1-v)});}});return list;};
   return free({b,lead,ahead:b?46:104,live,ebb:9,echo:0,dim:.4,snd:'chip',marks:spots.map((e,i)=>[e.at,e.x,Math.min(FLOOR,e.y-4),e.big?1.2:.9,i%2?1:2]),hits:spots.filter((e,i)=>i%2===last%2).map(e=>[e.at,'spray',e.x,e.y-26,0,120]),
    wait:n=>n<-22?null:[seam(0,into((n+22)/22,1.4),1.7)],parts,gone:(n,v)=>[{...rise(spots[last],live-1),ky:.8*(1-.8*v*v)}]});};
  const x=cap(q.x,34,180),near=cap(x+134,170,310),far=x>120?x-132:x+266;
  return q.easy?[trail(x,0,0,0),trail(near,1,50,1)]:[trail(x,0,0,0),trail(near,1,48,1),trail(far,2,48,0)];
 };

 // ── S26 기계 괴물의 갑옷: 갑옷에서 빠진 톱니바퀴가 굴러 내려온다. 왼쪽, 오른쪽, 마지막은 바닥을 가로로 구른다. 구르는 길 밖으로 비킨다
 const gears=q=>{
  const v=8.8/Math.sqrt(q.pace),R=103,r=62;
  const fall=(x,way,b,lead)=>{const live=Math.ceil((H+R*2+40)/v);
   const at=n=>[{p:'gear',x:x+way*7*Math.sin(n*.09),y:-R-14+v*n,r:way*(v*n/R)/RAD,k:1}];
   return free({b,lead,ahead:b?46:104,live,echo:.7,snd:'chip',marks:[[Math.round(H*.5/v),x-way*60,H*.42,1,1],[Math.round((H+R)/v),x,FLOOR,1.7,2]],hits:[[Math.round((H+40)/v),'splash',x,FLOOR-20,0,290]],
    wait:n=>n<-26?null:[{p:'gear',x:x+1.6*Math.sin(n*1.9),y:-R-14+26*into((n+26)/26),r:way*10*into((n+26)/26),k:1}],parts:at,gone:()=>null});};
  const roll=(y,way,b,lead)=>{const live=Math.ceil((W+R*4+r*2)/v),x0=-R-18;
   const at=n=>{const x=x0+v*n,s=(v*n/R)/RAD,back=x-R-r+10;return [{p:'gear',x:way>0?x:W-x,y:y-R,r:way*s,k:1},{p:'cog',x:way>0?back:W-back,y:y-R*1.25,r:-way*(s*R/r+9),k:1}];};
   return free({b,lead,ahead:b?46:104,live,echo:.7,snd:'chip',marks:[[Math.round((R+40)/v),way>0?40:W-40,FLOOR,1.3,1],[Math.round((R+150)/v),way>0?150:W-150,FLOOR,1.2,2],[Math.round((R+270)/v),way>0?270:W-270,FLOOR,1.3,1]],hits:[[Math.round((R+30)/v),'spray',way>0?50:W-50,FLOOR-14,way>0?-20:200,230]],
    wait:n=>n<-26?null:[{p:'gear',x:way>0?x0+24*into((n+26)/26):W-x0-24*into((n+26)/26),y:y-R,r:way*8*into((n+26)/26),k:1}],parts:at,gone:()=>null});};
  const x=cap(q.x,84,104);
  return q.easy?[fall(x,1,0,0),fall(W-x,-1,1.1,50),roll(FLOOR,1,2.5,54)]:[fall(x,1,0,0),fall(W-x,-1,1,48),fall(x,1,2,48),roll(FLOOR,-1,3.3,52)];
 };

 // ── S26 기억의 문: 거대한 열쇠가 위에서 꽂히고, 자물쇠를 돌리듯 돌아가며 판을 쓴다. 도는 반대쪽으로 빠진다. 다음 열쇠는 맞은편에서 거꾸로 돈다
 const keys=q=>{
  const IN=9,HOLD=Math.round(15*q.pace),TURN=Math.round(38*q.pace),live=IN+HOLD+TURN,K=.98,LONG=470*.88*K;
  const stab=(x,way,turn,b,lead)=>{const top=q.y+44-LONG;
   const at=n=>{const u=out((n+1)/IN,2.4),t=n-IN-HOLD,a=t<0?(n>IN?2.2*Math.sin(n*1.7)*Math.exp(-(n-IN)/4):0)-way*3*into((t+7)/7):way*(-3+(turn+3)*glide(t/TURN)); // 꽂히며 떨고, 살짝 되감았다가 돈다
    return [{p:'key',x,y:lerp(top-LONG-40,top,u),r:-a,k:K,flip:way<0}];};
   return free({b,lead,ahead:b?46:104,live,ebb:9,echo:.6,snd:'pan',marks:[[IN,x,q.y+44,1.5,1],[IN+2,x-way*40,cap(q.y+52,0,FLOOR),1,2],[IN+HOLD+Math.round(TURN*.5),x+way*130,cap(q.y+10,0,FLOOR),1.1,2]],hits:[[IN,'splash',x,q.y+44,0,300],[IN+HOLD+Math.round(TURN*.6),'spray',x+way*70,cap(q.y+20,0,FLOOR),way>0?0:180,210]],
    wait:n=>n<-30?null:[{p:'key',x,y:top-LONG-40+44*into((n+30)/30),r:0,k:K,flip:way<0}],parts:at,gone:(n,v)=>{const w=at(live)[0];return [{...w,y:w.y-90*v*v}];}});};
  const x=cap(q.x,82,104);
  return q.easy?[stab(x,1,30,0,0),stab(W-x,-1,30,1.25,50)]:[stab(x,1,34,0,0),stab(W-x,-1,34,1.05,48),stab(W/2,1,30,2.1,48)];
 };

 // ── S26 귀환 좌표: 돌아갈 곳을 가리키는 붓 화살표가 땅에서 솟구친다. 화살 사이의 빈 줄에 선다. 마지막은 모두 문 쪽으로 모인다
 const arrows=q=>{
  const v=15.5/Math.sqrt(q.pace),k=.8,LONG=356*k,live=Math.ceil((H+LONG+30)/v);
  const shoot=(list,b,lead)=>{const at=(n,j)=>{const [x,r,late]=list[j],m=Math.max(0,n-late),s=v*m*(m<8?.55+.45*m/8:1)-0;return {p:'arrow',x:x+Math.sin(r*RAD)*s,y:H+LONG/2+4-Math.cos(r*RAD)*s,r,k};};
   const last=Math.max(...list.map(e=>e[2]));
   return free({b,lead,ahead:b?46:104,live:live+last,echo:.8,snd:'whip',marks:list.map(([x,,late],j)=>[2+late,cap(x,16,W-16),FLOOR,.75,1+j%2]),
    hits:list.slice(0,2).map(([x,r,late])=>[6+late,'spray',x,FLOOR-20,-90+r,130]),
    wait:n=>n<-22?null:list.map(([x,r],j)=>({p:'arrow',x,y:H+LONG/2+4-30*into((n+22)/22),r,k})),parts:n=>list.map((e,j)=>at(n,j)),gone:()=>null});};
  const x=cap(q.x,62,118),step=176,row=(x0,d=0)=>{const l=[];for(let c=x0;c>-30;c-=step)l.unshift(c);for(let c=x0+step;c<W+30;c+=step)l.push(c);return l.map((c,j)=>[c,0,d*j]);};
  const home=[[-6,17,0],[104,7,4],[256,-7,4],[366,-17,0]];
  return q.easy?[shoot(row(x),0,0),shoot(row(x+step/2),1.1,50),shoot(row(x),2.2,50)]:[shoot(row(x,3),0,0),shoot(row(x+step/2,3),1,48),shoot(row(x,3),2,48),shoot(home,3.05,48)];
 };

 // ── S39 시간 수확: 천장에 매단 시계 추가 낮게, 높게, 다시 낮게 흔들린다. 갈수록 빠르다. 막대는 그림자라 맞지 않는다. 낮으면 위로, 높으면 아래로 비킨다
 const pendulum=q=>{
  const PIV=[W/2,-60];
  const swing=(low,way,b,lead,quick)=>{
   const long=low?FLOOR-74-PIV[1]:FLOOR-74-168-PIV[1],amp=low?25.5:31,run=Math.round((low?64:58)*q.pace*quick),live=run;
   const tilt=n=>-way*amp*Math.cos(Math.PI*fit01(n/run))*1.06;
   const at=n=>{const a=tilt(n),s=Math.sin(a*RAD),c=Math.cos(a*RAD),x=PIV[0]+s*long,y=PIV[1]+c*long;
    const rods=[0,1].map(j=>({p:'rod',x:PIV[0]+s*(long-70-j*560*.98),y:PIV[1]+c*(long-70-j*560*.98),r:-a,k:.98,pale:true,a:2.2}));
    return [...rods,{p:'bob',x,y,r:-a+n*1.5*way,k:1}];};
   return free({b,lead,ahead:b?46:104,live,echo:.8,snd:'pan',marks:[[Math.round(run*.5),PIV[0]-way*40,low?FLOOR:FLOOR-150,1.3,1],[Math.round(run*.62),PIV[0]+way*50,low?FLOOR:FLOOR-150,1,2]],hits:[[Math.round(run*.5),'spray',PIV[0],PIV[1]+long,way>0?0:180,240]],
    wait:n=>n<-30?null:at(0).map(e=>({...e,x:e.x-way*18*(1-into((n+30)/30))})),parts:at,gone:()=>null});};
  return q.easy?[swing(true,1,0,0,1.1),swing(false,-1,1.35,50,1.1),swing(true,1,2.7,50,1)]:[swing(true,1,0,0,1),swing(false,-1,1.1,48,.92),swing(true,1,2.15,46,.86),swing(false,-1,3.15,46,.8)];
 };

 const A_=(gap,live,strikes,thud=1)=>({gap,live,thud,strikes});
 const rolling=A_(50,80,gears,2),swinging=A_(58,64,pendulum);
 return {rows,attacks:{6:A_(46,60,roots,2),319:rolling,323:rolling,321:A_(58,62,keys,2),325:A_(44,64,arrows),487:swinging,497:swinging}};
});
