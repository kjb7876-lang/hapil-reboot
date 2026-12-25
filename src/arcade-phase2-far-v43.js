/* 합일 v43 · 27스테이지부터의 보스 큰 공격(12-25 AAA 점검)
   11~25스테이지(src/arcade-phase2-late-v43.js)와 같은 틀이다. '양옆 붓 벽과 가운데 길' 하나뿐이던 큰 공격을, 보스마다 제 이야기의 물건이 제 몸짓으로 움직이게 바꾼다:
   늑대는 뛰고, 대검은 꽂힌 채 남고, 등은 흔들리고, 낫은 훑고, 시계는 하늘로 끌려 올라가고, 기둥은 곤두박질치며 넘어온다.
   판정하는 법은 src/arcade-phase2-early-v43.js 가 맡는다. 좌표는 영웅이 왼쪽 반에 있을 때의 것이다(오른쪽이면 판을 통째로 뒤집는다).
   같은 n 에는 늘 같은 자리를 돌려주어야 한다(예고·판정·잔상이 모두 이것을 되풀이해 읽는다). */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.HapilPhase2Far=factory;
})(typeof globalThis!=='undefined'?globalThis:this,function book(A,kit){
 'use strict';
 const {W,H,RAD,lerp,cap,fit01,rnd}=kit;
 const rows=[
  {seg:337,actor:'goblin',stage:27,scene:'32',card:'늑대를 조종하는 피리',theme:'goblin-leaping-wolves'},
  {seg:361,actor:'p4_knight',stage:28,scene:'33',card:'성벽 밖 검은 바다',theme:'knight-planted-blades'},
  {seg:369,actor:'insomnia',stage:29,scene:'35',card:'잠들지 못하는 마을',theme:'insomnia-swinging-lanterns',role:'episode'}, // 부의 마지막 보스
  {seg:387,actor:'p5_cult',stage:30,scene:'37',card:'침공 파동',theme:'cult-returning-wheel'},
  {seg:397,actor:'p5_archon',stage:31,scene:'38',card:'첫 수확 관문',theme:'archon-mowing-scythe'},
  {seg:407,actor:'p5_common',stage:32,scene:'39',card:'빼앗긴 시간',theme:'common-stolen-watches'},
  {seg:423,actor:'p5_grand',stage:33,scene:'40',card:'행동할 순간',theme:'grand-tumbling-stone'},
  {seg:431,actor:'p5_furnace',stage:34,scene:'41',card:'삭제된 가능성',theme:'furnace-pouring-cauldron'},
  {seg:441,actor:'p5_neuron',stage:35,scene:'42',card:'뇌와 아르콘',theme:'neuron-branching-nerves'},
  {seg:453,actor:'p5_keeper',stage:36,scene:'43',card:'시계 파편',theme:'keeper-gathering-dial'},
  {seg:461,actor:'p5_rings',stage:37,scene:'44',card:'검은 모래 기둥',theme:'rings-walking-sand'},
  {seg:477,actor:'arbelia',stage:38,scene:'45',card:'변조된 명령의 실',theme:'arbelia-stitching-needle'}
 ].map(r=>({role:'main',late:true,...r}));

 const FLOOR=H-6,HAND=[180,150];
 const out=(u,p=2)=>1-Math.pow(1-fit01(u),p),into=(u,p=2)=>Math.pow(fit01(u),p),glide=u=>{const v=fit01(u);return v*v*(3-2*v);};
 const press=n=>Math.exp(-n/2.2)*Math.cos(n*1.15); // 무거운 것이 내려앉은 뒤의 눌림
 const free=o=>({how:'free',...o});
 // 사슬: (x0,y0) 에서 (x1,y1) 까지 옅은 고리를 잇는다(맞지 않는다)
 const chain=(x0,y0,x1,y1,k=.44,a=1.3)=>{const long=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.floor(long/(52*k))),r=Math.atan2(y1-y0,x1-x0)/RAD-90,list=[];
  for(let j=0;j<n;j++){const u=(j+.5)/n;list.push({p:j%2?'side':'ring',x:lerp(x0,x1,u),y:lerp(y0,y1,u),r,k,pale:true,a});}return list;};

 // ── S27 늑대를 조종하는 피리: 늑대가 옆에서 뛰쳐나와 한 층을 달려 지나가고, 작은 늑대가 바로 뒤를 따른다(이지는 한 마리씩). 다음 늑대는 다른 층, 마지막은 위아래 두 마리. 비어 있는 층으로 옮긴다
 const GAIT=['wolf','wolf2','wolf3','wolf4'],TIER=122;
 const wolves=q=>{
  const y0=cap(q.y,500,588),speed=10.4/Math.sqrt(q.pace),BACK=132,live=Math.ceil((W+230+(q.easy?0:BACK))/speed);
  const run=(y,way,b,lead,off=0)=>{
   const one=(n,late,k,sink)=>{const g=(n+off+late)/15,hop=Math.abs(Math.sin(g*Math.PI)),x=-110+speed*n;return {p:GAIT[Math.floor(g*4)%4],x:way>0?x:W-x,y:y+13+sink-20*hop,r:way*(7*Math.cos(g*Math.PI)*(Math.sin(g*Math.PI)>=0?1:-1)*.7),k,flip:way<0};};
   const at=n=>one(n,0,.94,0),pack=n=>q.easy||n*speed<BACK-20?[at(n)]:[one(n-BACK/speed,22,.76,9),at(n)];
   return free({b,lead,ahead:b?46:104,live,echo:.8,snd:'wolf',marks:[[3,way>0?26:W-26,y+44,.7,1]],
    puffs:Array.from({length:Math.floor(live/15)},(_,i)=>{const n=i*15+1-off%15;return [n,at(n).x-way*30,y+48,.5+.12*(i%2)];}),
    wait:n=>{const u=fit01((n+40)/16),v=fit01((n+13)/13);return n<-40?null:[{...at(0),p:'wolf3',x:way>0?-84+34*u*(1-v)-26*v:W+84-34*u*(1-v)+26*v,y:y+13+3*Math.sin(n*.5),r:way*5*v}];},
    parts:pack,gone:()=>null});
  };
  return q.easy?[run(y0,-1,0,0),run(y0-TIER,1,1,48),run(y0,-1,2,48)]:[run(y0,-1,0,0),run(y0-TIER,1,1,48),run(y0,-1,2,48),run(y0-TIER*2,1,2.25,48,7),run(y0-TIER,-1,3.1,48),run(y0-TIER*2,1,3.1,48,5)];
 };

 // ── S28 성벽 밖 검은 바다: 타락천사의 대검이 하늘에서 엇갈려 꽂힌 채 남는다. 여섯 번째까지 창살이 되고, 마름모 빈칸에 선다
 const blades=q=>{
  const x=cap(q.x,70,170),y=cap(q.y,480,590),gap=17,list=[[x+4,y+52,24],[x+150,y-14,-25],[x+196,y+58,24],[x-34,y-92,-25],[x+104,y-128,24],[x+262,y-70,-25]].filter((v,i)=>!q.easy||i<4),end=Math.round(((list.length-1)*gap+30)*q.pace);
  return list.map(([tx,ty,r],i)=>({p:'blade',b:i,lead:i?52:0,live:end-Math.round(i*gap*q.pace),x:tx,y:ty,r,k:.92,off:[Math.sin(r*RAD)*330,-Math.cos(r*RAD)*330,0,0],go:7,fall:2.6,stay:true,shy:22,far:.2,crumble:true,at:[tx,ty-4,.9],hit:['spray',tx,ty-8,0,128]}));
 };

 // ── S29 잠들지 못하는 마을: 사슬에 매달린 등이 진자처럼 흔들린다. 긴 사슬의 등은 바닥을, 짧은 사슬의 등은 가운데를 쓸고 간다. 번갈아 비는 높이로 오르내린다
 const lanterns=q=>{
  const P=Math.round(66*Math.sqrt(q.pace));
  const swing=(L,way,b,lead)=>{
   const A=Math.asin(206/L); // 양 끝에서 등이 판 가장자리에 반쯤 걸린다: 붙들린 등이 먼저 보인다
   const at=n=>{const g=way*A*Math.cos(Math.PI*cap(n,-6,P+6)/P),x=W/2+L*Math.sin(g),y=-34+L*Math.cos(g),r=-g/RAD;return [...chain(W/2,-34,x,y,.4,1.2),{p:'glow',x:x-72*Math.sin(r*RAD),y:y+72,r:0,k:.8,pale:true,a:1.1},{p:'lantern',x,y,r:r*1.12,k:.96}];};
   return free({b,lead,ahead:b?46:104,live:P,echo:.7,snd:'lamp',marks:[[Math.round(P/2),W/2,Math.min(FLOOR,L+140),.6,1]],parts:at,
    wait:n=>n<-34?null:at(-6+3*Math.sin(n*.2)),gone:()=>null});
  };
  const low=cap(q.y-60,440,476)+cap(q.y-575,0,45),mid=low-196; // 맨 아랫줄에 붙어 서면 사슬이 그만큼 길어진다
  return [swing(low,-1,0,0),swing(mid,1,1,48),swing(low,1,2,48),swing(mid,-1,3,48)].slice(0,q.easy?3:4);
 };

 // ── S30 침공 파동: 순환의 칼바퀴가 손을 떠나 큰 고리를 그리며 되돌아온다. 처음은 바깥을 돌고, 다음은 한가운데를 지난다. 고리의 안과 밖을 오간다
 const wheels=q=>{
  const z=Math.sqrt(q.pace),low=cap(q.y+20,540,582);
  const loop=(rx,way,ticks,b,lead)=>{
   const live=Math.round(ticks*z),at=n=>{const u=Math.PI*2*glide(n/live*.96+.02);return {p:'wheel',x:HAND[0]-way*rx*Math.sin(u),y:lerp(HAND[1],low,(1-Math.cos(u))/2),r:-way*n*13,k:.92};};
   const turn=Math.round(live/2);
   return free({b,lead,ahead:46,live,echo:1,snd:'coin',marks:[[turn,HAND[0],FLOOR,.9,2]],hits:[[turn,'spray',HAND[0],low+56,0,150]],parts:n=>[at(n)],wait:n=>n<-26?null:[{...at(0),r:-way*n*(6+(n+26)*.3),k:.92*fit01((n+26)/12)}],gone:(n,v)=>[{...at(live-1),k:.92*(1-.5*v)}]});
  };
  return [loop(116,1,104,0,0),loop(26,-1,84,1,48),loop(116,-1,104,1.9,48)].slice(0,q.easy?2:3);
 };

 // ── S31 첫 수확 관문: 벽 밖의 수문장이 자루 긴 낫을 휘둘러 반대편까지 훑는다. 자루 쪽은 비어 있다: 낫이 나오는 벽으로 붙는다. 다음 낫은 맞은편 벽에서 나온다
 const scythes=q=>{
  const z=Math.sqrt(q.pace),R=352,py=372,live=Math.round(50*z);
  const reap=(way,b,lead)=>{ // way 1: 오른쪽 벽이 축이다
   const px=W+24,ang=n=>lerp(-4,176,n<0?0:.5*(n/live)+.5*glide(n/live));
   const at=(n,only)=>{const r=ang(n),s=Math.sin(r*RAD),c=Math.cos(r*RAD),x=px-R*s,y=py+R*c,f=v=>way>0?v:{...v,x:W-v.x,r:-v.r,flip:!v.flip};
    const list=[[62],[62+158],[62+316]].map(([d])=>f({p:'staff',x:x+s*(d-50),y:y-c*(d-50),r,k:1,pale:true,a:1.7}));if(!only)list.push(f({p:'reap',x,y,r,k:.98}));return list;};
   const cut=[.2,.36,.52,.68,.84].map((u,i)=>{const n=Math.round(u*live),r=ang(n)*RAD,x=px-(R-60)*Math.sin(r),y=py+(R-60)*Math.cos(r);return [n,way>0?x:W-x,y,.42+.1*(i%2)];});
   return free({b,lead,ahead:b?46:104,live,echo:.8,snd:'pan',marks:[[Math.round(live*.3),way>0?W*.45:W*.55,FLOOR,.9,2]],puffs:cut,hits:cut.slice(0,3).map(([n,x,y])=>[n,'spray',x,y,-way*40,120]),parts:n=>at(n),
    wait:n=>n<-30?null:at(0).map(v=>v.p==='reap'?{...v,x:v.x-way*20*fit01((n+30)/20)}:v),gone:()=>null});
  };
  return [reap(1,0,0),reap(-1,1,48),reap(1,2,48)].slice(0,q.easy?2:3);
 };

 // ── S32 빼앗긴 시간: 바닥에 놓인 시계들이 사슬에 채여 하늘로 끌려 올라간다. 아래에서 위로 떨어지는 셈이다. 덜컹거리는 시계의 줄에서 비켜난다
 const watches=q=>{
  const lanes=[62,180,298],mine=q.x<121?0:1,at_=i=>lanes[(mine+i)%3],pull=.86/q.pace,live=Math.ceil(Math.sqrt(2*(H+60)/pull));
  const list=[[0,0],[1,1],[2,2],[0,3.2],[1,3.2],[2,4.7],[0,4.7]].filter((v,i)=>!q.easy||i<5);
  return list.map(([lane,b],i)=>{
   const x0=at_(lane),big=i%2?'watch2':'watch',flip=i%4===2,hook=big==='watch'?x0+(flip?-34:34):x0,top=H-108,at=(n,shake=0)=>{const y=top-pull*n*n/2,r=shake*3.4+3*Math.sin(n*.5+i);return [...chain(hook,-24,hook,y+3,.42,1.3),{p:big,x:hook,y,r,k:.9,flip}];};
   return free({b,lead:i?50:0,live,ebb:6,echo:.5,snd:'strand',marks:[[0,x0,FLOOR,.9,i%2?1:2]],front:[[0,x0,FLOOR+3,.8]],hits:[[1,'spray',x0,H-30,0,140]],
    wait:n=>{const u=fit01((n+30)/30);return n<-30?null:at(0,n>-24?Math.sin(n*1.7)*(n+24)/24:0).map(v=>v.pale?{...v,a:1.3*u}:v);},parts:n=>at(n),gone:()=>null});
  });
 };

 // ── S33 행동할 순간: 돌기둥이 제 끝을 딛고 곤두박질치며 내려온다. 쿵 하고 멎는 사이가 짧은 틈이다. 기둥이 지나는 쪽의 반대편으로 건너간다
 const LONG=214;
 const stones=q=>{
  const beat=Math.round(30*Math.sqrt(q.pace)),steps=4,live=beat*steps;
  const tumble=(x,way,b,lead,top)=>{ // way -1: 왼쪽으로 넘어간다
   const at=n=>{const j=Math.min(steps-1,Math.floor(n/beat)),u=(n-j*beat+1)/beat,a=Math.PI*into(u/.84,2.1),py=top+j*LONG,rest=u>.84?press((u-.84)*beat):0;
    return {p:'stone',x:x+way*LONG/2*Math.sin(a),y:py-LONG/2*Math.cos(a)+1.5*rest,r:way*a/RAD+(j%2?180:0),k:1+.05*rest,ky:1-.07*rest};};
   const land=Array.from({length:steps},(_,j)=>[Math.round((j+.84)*beat),x,top+(j+1)*LONG]).filter(v=>v[2]<H+30&&v[2]>60);
   return free({b,lead,ahead:b?46:104,live,echo:.8,snd:'wall',marks:land.map(([n,X,y])=>[n,X,Math.min(y+6,FLOOR),1,2]),hits:land.map(([n,X,y])=>[n,'spray',X,Math.min(y,FLOOR-8),0,150]),front:land.filter(v=>v[2]<H-8).map(([n,X,y])=>[n,X,y+8,.9]),
    wait:n=>n<-24?null:[{...at(0),y:at(0).y-30*(1-out((n+24)/20))}],parts:n=>[at(n)],gone:()=>null});
  };
  const l=cap(q.x,96,136),top=cap(q.y-LONG*2.5,60,190)-LONG*.5;
  return [tumble(l,-1,0,0,top-LONG*.3),tumble(W-l,1,1,48,top),tumble(l+10,-1,2,48,top)].slice(0,q.easy?2:3);
 };

 // ── S34 삭제된 가능성: 쇳물 솥이 기울어 검은 쇳물을 붓는다. 줄기는 옆으로 조금씩 밀려오고, 바닥에는 웅덩이가 번진다. 솥이 기우는 쪽의 반대로, 웅덩이 위로 비켜 선다
 const pours=q=>{
  const z=Math.sqrt(q.pace),live=Math.round(52*z),x=cap(q.x,66,176);
  const pour=(X,way,b,lead)=>{
   const lipx=X-way*4,drift=n=>way*30*glide(n/live),tilt=n=>way*lerp(8,58,out((n+16)/16));
   const pot=n=>{const g=drift(cap(n,0,live)),r=-tilt(n);return {p:'pot',x:lipx+g+way*78,y:176,r,k:.94};};
   const pool=n=>{const u=out((n-9)/26);return u>0?[{p:'pool',x:lipx+drift(n),y:FLOOR-15,r:0,k:.34+.62*u,ky:.55+.35*u}]:[];};
   return free({b,lead,ahead:46,live,dry:0,ebb:14,crumble:false,dim:.4,snd:'wave',marks:[[9,lipx,FLOOR,1,2]],hits:[[9,'splash',lipx,FLOOR-14,0,170],[20,'spray',lipx,FLOOR-12,0,120]],
    wait:n=>{const u=fit01((n+44)/20);return n<-44?null:[{...pot(n),y:176-46*(1-out(u))}];},
    parts:n=>[{p:'melt',x:lipx+drift(n),y:126,r:0,k:1+.05*Math.sin(n*.7),ky:.92,g:fit01((n+1)/9),from:'start',flip:way<0},...pool(n),pot(n)],
    gone:(n,v)=>[{p:'melt',x:lipx+drift(live),y:126+150*v,r:0,k:1-.6*v,ky:.92,flip:way<0},...pool(live),{...pot(live),y:176-30*v}]});
  };
  return [pour(x,1,0,0),pour(W-70,-1,1,48),pour(x+66,-1,2,48),pour(46,1,3,48)].slice(0,q.easy?3:4);
 };

 // ── S35 뇌와 아르콘: 신경 세포가 한 점에서 확 뻗어 자리를 차지하고, 이웃 세포로 신호가 옮아간다. 가지와 가지 사이에 선다
 const nerves=q=>{
  const x=cap(q.x,80,170),y=cap(q.y,470,570),list=[[x,y-8,0,.86],[x+168,y-92,48,.9],[x+4,y-196,-30,.84],[x+176,y+66,100,.86],[x+66,y-40,200,.94]].slice(0,q.easy?3:5);
  return list.map(([X,Y,r,k],i)=>{
   const p=i%2?'nerve2':'nerve',grown=n=>{const u=fit01((n+1)/7);return k*(.16+.84*(1+1.6*Math.pow(1-u,2)*u)*out(u,2.2));};
   return free({b:i,lead:i?48:0,live:34,ebb:6,snd:'chip',marks:[[1,X,Y+20,.5,i%2?1:2]],hits:[[2,'splash',X,Y,r,190]],
    wait:n=>{const u=fit01((n+24)/24);return n<-24?null:[{p,x:X,y:Y,r:r-14*(1-u),k:k*(.1+.13*u+.03*Math.sin(n*.9))}];},
    parts:n=>[{p,x:X+1.3*Math.sin(n*1.9)*Math.exp(-n/8),y:Y,r:r+2.2*Math.sin(n*.35),k:grown(n)*(1+.018*Math.sin(n*.7))}],gone:(n,v)=>[{p,x:X,y:Y,r,k:k*(1-.6*v)}]});
  });
 };

 // ── S36 시계 파편: 흩어져 떠돌던 시계 조각이 날아와 하나로 맞물리는 순간 판이 되어 짓누르고, 멈췄다가, 다시 터져 네 조각이 날아간다. 판 밖으로 나갔다가 조각과 조각 사이에 선다
 const CUTS=[0,41,93,131,184,222,275,318],DIAL=122,BIG=.8;
 const dials=q=>{
  const z=Math.sqrt(q.pace),HOLD=Math.max(40,Math.round(44*z)),OUT=Math.round(36*z),live=HOLD+OUT;
  const gather=(cx,cy,turn,b,lead)=>{
   const shard=(i,far,spin,extra)=>{const mid=((CUTS[i]+(CUTS[i+1]??360))/2+turn)*RAD;return {p:'part'+i,x:cx+(DIAL*.56*BIG+far)*Math.cos(mid),y:cy+(DIAL*.56*BIG+far)*Math.sin(mid),r:turn+spin*(i%2?1:-1),k:BIG,...extra};};
   const all=(far,spin,extra)=>CUTS.map((_,i)=>shard(i,far*(1+.12*(i%3)),spin,extra));
   return free({b,lead,ahead:44,live,echo:.6,snd:'bell',marks:[[0,cx,Math.min(cy+DIAL*BIG,FLOOR),1.1,2],[HOLD,cx,cy+30,1,2]],hits:[[0,'spray',cx,cy,0,250],[HOLD,'splash',cx,cy,0,230]],
    wait:n=>{const u=fit01((n+46)/46),v=into((n+15)/15,1.8);return n<-46?null:all((206+14*Math.sin(n*.12)-16*u)*(1-v),(56-20*u)*(1-v));}, // 모여드는 동안은 옅다(맞지 않는다)
    parts:n=>{if(n<HOLD){const shake=n>HOLD-10?1.6*Math.sin(n*2.7):0;return all(.6+2.4*Math.exp(-n/3)*Math.abs(Math.cos(n*1.1))+Math.abs(shake),shake*.6);}
     const u=(n-HOLD+1)/OUT;return CUTS.map((_,i)=>i%2?shard(i,330*(.3*u+.7*u*u)+6,70*u):{...shard(i,5+26*u,24*u),y:shard(i,5+26*u,24*u).y+60*u*u,k:BIG*(1-.3*u),pale:true,a:1.6*(1-u)});},gone:()=>null}); // 하나 걸러 하나만 날아간다. 나머지는 그 자리에서 부스러진다(맞지 않는다)
  };
  const x=cap(q.x,96,176),y=cap(q.y-16,440,520);
  return [gather(x,y,0,0,0),gather(W-x+6,y-30,24,1,48),gather(W/2,y-70,-15,2,48)].slice(0,q.easy?2:3);
 };

 // ── S37 검은 모래 기둥: 하늘까지 닿은 모래 기둥들이 천천히 걸어간다. 기둥과 기둥 사이에 끼어 같은 걸음으로 걷는다. 서두르면 부딪힌다
 const sands=q=>{
  const z=Math.sqrt(q.pace),wide=q.easy?196:q.hard?178:184,live=Math.round((q.easy?120:176)*z),c0=cap(q.x+wide*.34,104,190),step=q.easy?1:q.hard?1.45:1.3,legs=[[0,c0],[14,c0],[14+72*z,c0+72*step],[14+84*z,c0+72*step],[live,c0-14]];
  const way=n=>{let i=0;while(i<legs.length-2&&n>legs[i+1][0])i++;const [a,x]=legs[i],[b,y]=legs[i+1];return lerp(x,y,glide((n-a)/(b-a))*.45+fit01((n-a)/(b-a))*.55);};
  return [free({b:0,ahead:48,live,ebb:8,snd:'wall',marks:[[0,c0-wide/2,FLOOR,1.1,2],[1,c0+wide/2,FLOOR,1.1,0]],puffs:Array.from({length:Math.floor(live/13)},(_,i)=>{const n=i*13+4;return [n,way(n)+(i%2?.5:-.5)*wide,FLOOR,.7];}),
   parts:n=>[...[-1.5,-.5,.5,1.5].map((d,i)=>({p:'sand'+((n>>1)+i)%3,x:way(n)+d*wide+3*Math.sin(n*.13+i*2),y:H+10,r:1.6*Math.sin(n*.09+i*1.7)-1.7*(way(n+1)-way(n)),k:.92,ky:1.04,g:fit01((n+1)/9),from:'end'})),...(n<15?[-1.5,-.5,.5,1.5].map(d=>({p:'dust',x:way(n)+d*wide,y:H+10-(n<8?612*(n+1)/9:640),r:0,k:.5+.05*n,ky:.7+.07*n,pale:true,a:2.2*(1-n/15)})):[])],
   gone:(n,v)=>[-1.5,-.5,.5,1.5].map((d,i)=>({p:'sand'+i%3,x:way(live)+d*wide,y:H+10+90*v*v,r:0,k:.92*(1+.2*v),ky:1.04*(1-.4*v)}))})];
 };

 // ── S38 변조된 명령의 실: 긴 바늘이 판을 가로질러 꿰매며 내려온다. 지나간 자리에 남은 실에도 닿으면 안 된다. 실과 실 사이의 세모난 칸에 선다
 const NEEDLE=168;
 const stitches=q=>{
  const drop=q.easy?98:q.hard?84:88,dart=Math.round(15*Math.sqrt(q.pace)),count=q.easy?4:5,gap=27,end=Math.round(((count-1)*gap+34)*q.pace);
  const along=(q.x+26)/(W+52),mine=q.y-drop*(count-2+(count%2?along:1-along)); // 끝에서 두 번째 실이 영웅이 선 자리를 지난다
  const y0=cap(mine,166,292),edge=i=>[i%2?-26:W+26,y0+i*drop];
  return Array.from({length:count},(_,i)=>{
   const [ax,ay]=edge(i),[bx,by]=edge(i+1),long=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/long,uy=(by-ay)/long,r=Math.atan2(uy,ux)/RAD,all=long+NEEDLE;
   const parts=n=>{const s=all*(1-Math.pow(1-fit01((n+1)/dart),1.25)),list=[],t=cap(s-NEEDLE*.96,0,long),hum=n>dart?1.8*Math.sin(n*2.1)*Math.exp(-(n-dart)/7):0;
    if(t>4)list.push({p:'thread',x:ax-uy*hum,y:ay+ux*hum,r,k:long/560,ky:1,g:t/long,from:'start',tip:1});
    if(s<all)list.push({p:'needle',x:ax+ux*s,y:ay+uy*s,r:r-90,k:.92});return list;};
   return free({b:i,lead:i?50:0,live:end-Math.round(i*gap*q.pace),dry:3,snd:'strand',marks:by<H?[[dart-3,cap(bx,14,W-14),by,.5,1]]:[[2,cap(ax,14,W-14),Math.min(ay,H),.5,1]],hits:[[2,'spray',cap(ax,12,W-12),ay,r+90,96],[dart-3,'spray',cap(bx,12,W-12),by,r-90,110]],
    wait:n=>{const u=fit01((n+18)/18);return n<-18?null:[{p:'needle',x:ax+ux*(34-30*into(u,3)),y:ay+uy*(34-30*into(u,3)),r:r-90,k:.92}];},parts,
    gone:(n,v)=>[{p:'thread',x:ax,y:ay+26*v*v,r,k:long/560,ky:1-.5*v}]});
  });
 };

 return {rows,attacks:{
  337:{gap:58,live:60,thud:1,strikes:wolves},
  361:{gap:17,live:40,thud:2,strikes:blades},
  369:{gap:58,live:66,thud:1,strikes:lanterns},
  387:{gap:92,live:104,thud:1,strikes:wheels},
  397:{gap:70,live:50,thud:1,strikes:scythes},
  407:{gap:31,live:40,thud:1,strikes:watches},
  423:{gap:74,live:120,thud:2,strikes:stones},
  431:{gap:52,live:52,thud:1,strikes:pours},
  441:{gap:31,live:34,thud:1,strikes:nerves},
  453:{gap:108,live:80,thud:2,strikes:dials},
  461:{gap:1,live:176,thud:1,strikes:sands},
  477:{gap:27,live:40,thud:1,strikes:stitches}
 }};
});
