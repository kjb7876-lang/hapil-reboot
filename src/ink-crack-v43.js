/* 마지막 페이즈의 고조 (2027-01-01, 6차 심사 연출 "마지막 공격의 고조가 약하다"):
 * 그 보스의 마지막 페이즈에서 체력이 줄수록 보스 뒤의 한지가 깨진다. 마지막 버티기에서 금이 끝까지 벌어지고, 쓰러지는 먹 불꽃과 함께 걷힌다.
 *  - 얻어맞은 자리에서 사방으로 곧게 뻗은 금(radial)과 그 사이를 잇는 금(chord)이 조각(facet)을 나눈다. 굽이치며 갈라지는 굵은 줄 몇 가닥은 마른 나뭇가지로 읽혔다(7차 심사 전 점검).
 *  - 조각마다 종이가 조금씩 들려 밝기가 다르다. 배경 바로 위(예고·몹·탄 아래)에만 깔린다. 판정·수치는 모른다.
 *  - 금의 가운데는 늘 보스 뒤에 있다. 영웅이 서는 아래쪽(LOW)으로 갈수록 옅어져 탄과 섞이지 않는다.
 *  - 스물네 걸음으로 자라고, 한 걸음 자랄 때만 작은 그림 한 장을 다시 그린다. 가벼운 그림(lite)에서는 그리지 않는다. */
(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.HapilInkCrack=api;})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var W=360,LOW=430,EDGE=36,R=250,K=1.5,STEPS=24,DRIFT_X=30,DRIFT_Y=230,TAU=Math.PI*2,cv=null,key='',parts=[],facets=[],done=0,ox=0,oy=0,mx=0,my=0,show=0,want=0;
  function dice(seed){var v=seed>>>0||1;return function(){v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
  /* 금 하나: 거의 곧은 꺾은선. 점마다 [x,y,왼쪽 폭,오른쪽 폭,보스에서의 거리] */
  function line(rnd,x,y,a,len,wide,from){
    var out=[[x,y,wide/2,wide/2,from]],gone=0,step,w,turn=0;
    while(gone<len){step=14+rnd()*26;turn=turn*-.5+(rnd()-.5)*.42;gone+=step;x+=Math.cos(a+turn)*step;y+=Math.sin(a+turn)*step;
      if(x<EDGE-ox||x>W-EDGE-ox||y<EDGE-oy||y>LOW-oy)break;w=wide*Math.pow(Math.max(0,1-gone/len),.7);out.push([x,y,w*(.3+.45*rnd()),w*(.3+.45*rnd()),from+gone]);}
    return out;
  }
  function at(l,d){for(var k=1;k<l.length;k++)if(l[k][4]>=d){var p=l[k-1],q=l[k],f=(d-p[4])/(q[4]-p[4]||1);return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];}return null;}
  /* 이웃한 두 금 사이를 잇는 금: 가운데가 한 번 꺾인다 */
  function chord(rnd,p,q,d,wide){var bow=(rnd()-.5)*.16,mx=(p[0]+q[0])/2+(q[1]-p[1])*bow,my=(p[1]+q[1])/2-(q[0]-p[0])*bow;return [[p[0],p[1],wide*.5,wide*.5,d],[mx,my,wide*.34,wide*.34,d+4],[q[0],q[1],wide*.5,wide*.5,d+8]];}
  function plan(seed,x,y){
    var rnd=dice(seed*7919+13),n=11,rays=[],i,j,a,p,q,d,e,before;ox=x;oy=y;parts=[];facets=[];
    for(i=0;i<n;i++){a=(i+(rnd()-.5)*.62)/n*TAU+.2;rays.push(line(rnd,-Math.cos(a)*3,-Math.sin(a)*3,a,R*(.55+.45*rnd()),i%3?4.2:6.4,0));}
    parts=rays.slice();
    for(i=0;i<n;i++){before=null;for(j=0;j<3;j++){d=R*[.2,.42,.68][j]*(.86+.28*rnd());e=d*(.84+.32*rnd());p=at(rays[i],d);q=at(rays[(i+1)%n],e);if(!p||!q)break;
      if(rnd()<(j?.66:.84))parts.push(chord(rnd,p,q,Math.max(d,e),3.4-.7*j));facets.push([before||[[0,0],[0,0]],[p,q],Math.max(d,e),rnd()]);before=[p,q];}}
  }
  /* 금을 보스에서 reach 만큼 떨어진 곳까지만 벌린 한 도형. 끝으로 갈수록 좁아져 뾰족하게 끝난다 */
  function trace(g,l,reach,grow,dx,dy){
    var L=[],E=[],k,p,q,nx,ny,d,f;for(k=0;k<l.length&&l[k][4]<reach;k++){p=l[Math.max(0,k-1)];q=l[Math.min(l.length-1,k+1)];d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;nx=-(q[1]-p[1])/d;ny=(q[0]-p[0])/d;f=Math.min(1,(reach-l[k][4])/70);
      var a=(l[k][2]+grow)*f,b=(l[k][3]+grow)*f;L.push([l[k][0]+nx*a+dx,l[k][1]+ny*a+dy]);E.push([l[k][0]-nx*b+dx,l[k][1]-ny*b+dy]);}
    if(L.length<2)return;g.beginPath();L.concat(E.reverse()).forEach(function(v,i){g[i?'lineTo':'moveTo'](v[0],v[1]);});g.closePath();g.fill();
  }
  function paint(g,reach){
    facets.forEach(function(f){if(f[2]>reach)return;var v=f[3];g.fillStyle=v<.5?'rgba(44,36,32,'+(.03+.16*(.5-v))+')':'rgba(255,252,244,'+(.08+.5*(v-.5))+')';g.beginPath();g.moveTo(f[0][0][0],f[0][0][1]);g.lineTo(f[1][0][0],f[1][0][1]);g.lineTo(f[1][1][0],f[1][1][1]);g.lineTo(f[0][1][0],f[0][1][1]);g.closePath();g.fill();}); // 들린 조각: 빛을 받는 각이 저마다 다르다
    g.fillStyle='rgba(52,42,36,.18)';parts.forEach(function(l){trace(g,l,reach,1.5,1.3,1.9);});   // 들린 종이가 드리운 그늘
    g.fillStyle='rgba(255,251,241,.95)';parts.forEach(function(l){trace(g,l,reach,.8,-.5,-.7);});  // 깨진 종이 결
    g.fillStyle='rgba(30,24,22,.86)';parts.forEach(function(l){trace(g,l,reach,0,0,0);});          // 벌어진 속
  }
  function reachOf(n){return 40+(R+30)*n/STEPS;}
  function reset(){key='';done=0;show=want=0;parts=[];facets=[];}
  /* level 0~1: 얼마나 갈라졌나. 처음 0을 넘은 순간의 보스 자리에 금이 박힌다 */
  function step(level,x,y,id,dt,Ink){
    want=level;if(!(level>0)){show=Math.max(0,show-dt*1.8);if(!show&&key)reset();return 0;}
    if(key!==String(id)){reset();want=level;key=String(id);plan(id,W/2+(x-W/2)*.5,Math.min(165,y));mx=my=0;if(!cv){cv=document.createElement('canvas');cv.width=cv.height=Math.round(R*2*K);}}
    var f=Math.min(1,dt*7);mx+=(Math.max(-DRIFT_X,Math.min(DRIFT_X,x-ox))-mx)*f;my+=(Math.max(-DRIFT_Y,Math.min(DRIFT_Y,y-oy))-my)*f;
    show=Math.min(1,show+dt*4);var to=Math.floor(Math.min(1,level)*STEPS),g;if(to<=done)return 0;
    done++;g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(K,0,0,K,R*K,R*K);if(Ink&&Ink.raw)Ink.raw(1);paint(g,reachOf(done));if(Ink&&Ink.raw)Ink.raw(-1);return 1;
  }
  /* 지금까지 금이 벌어진 네모만 얹는다(늘 500점 네모를 얹으면 화면 한 장 값이 더 든다). 영웅이 서는 쪽으로 옅어진다 */
  function draw(ctx,alpha){
    if(!cv||!key||!(show>0))return;var q=Math.min(R,reachOf(done)+4),l=Math.max(0,Math.min(q,ox+mx)),x=ox+mx-l,y=oy+my-q,w=l+Math.max(0,Math.min(q,W-ox-mx)),a=(alpha===undefined?1:alpha)*show,all=q*2,top=Math.min(all,LOW-90-y),i,v,h;
    function band(from,tall){if(tall>0&&w>0)ctx.drawImage(cv,(R-l)*K,(R-q+from)*K,w*K,tall*K,x,y+from,w,tall);}
    ctx.save();ctx.globalAlpha=a;if(top>0)band(0,top);
    for(i=0,v=Math.max(0,top);i<9&&v<all;i++,v+=18){h=Math.min(18,all-v);ctx.globalAlpha=a*(1-(i+1)/10);band(v,h);}
    ctx.restore();
  }
  return {step:step,draw:draw,reset:reset,plan:function(seed,x,y){plan(seed,x,y);return parts;},state:function(){return {key:key,done:done,all:parts.length,show:show,level:want};},R:R,LOW:LOW,DRIFT_X:DRIFT_X,DRIFT_Y:DRIFT_Y};
});
