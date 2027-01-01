/* 마지막 페이즈의 고조 (2027-01-01, 6차 심사 연출 "마지막 공격의 고조가 약하다"):
 * 그 보스의 마지막 페이즈에서 체력이 줄수록 보스 뒤의 한지가 갈라진다. 마지막 버티기에서 금이 끝까지 벌어지고, 쓰러지는 먹 불꽃과 함께 걷힌다.
 *  - 종이가 찢긴 자국이다: 속은 옅은 먹, 한쪽 가장자리는 밝은 종이 결. 배경 바로 위(예고·몹·탄 아래)에만 깔린다. 판정·수치는 모른다.
 *  - 금은 보스가 늘 서는 자리에서 벌어져 보스를 천천히 따라 흐른다(자리에 박아 두니 보스가 옮겨 간 뒤 나뭇가지처럼 보였다). 판 끝과 영웅이 서는 아래쪽에 닿기 전에 가늘어져 끝난다.
 *  - 스물네 걸음으로 자라고, 한 걸음 자랄 때만 작은 그림 한 장을 다시 그린다. 가벼운 그림(lite)에서는 그리지 않는다. */
(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.HapilInkCrack=api;})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var W=360,LOW=430,EDGE=36,R=250,K=1.5,STEPS=24,DRIFT_X=30,DRIFT_Y=70,TAU=Math.PI*2,cv=null,key='',parts=[],done=0,ox=0,oy=0,mx=0,my=0,show=0,want=0;
  function dice(seed){var v=seed>>>0||1;return function(){v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
  /* 금 하나: 들쭉날쭉한 꺾은선. 점마다 [x,y,왼쪽 폭,오른쪽 폭,보스에서의 거리] */
  function line(rnd,x,y,a,len,wide,from){
    var out=[[x,y,wide/2,wide/2,from]],gone=0,step,w,turn=0;
    while(gone<len){step=7+rnd()*15;turn=turn*-.45+(rnd()-.5)*1.15;gone+=step;x+=Math.cos(a+turn)*step;y+=Math.sin(a+turn)*step;
      if(x<EDGE-ox||x>W-EDGE-ox||y<EDGE-oy||y>LOW-oy)break;w=wide*Math.pow(Math.max(0,1-gone/len),.8);out.push([x,y,w*(.25+.55*rnd()),w*(.25+.55*rnd()),from+gone]);}
    return out;
  }
  function plan(seed,x,y){
    var rnd=dice(seed*7919+13),n=7,i,j,l,a;ox=x;oy=y;parts=[];
    for(i=0;i<n;i++){a=i/n*TAU+(rnd()-.5)*.6+.2;l=line(rnd,-Math.cos(a)*3,-Math.sin(a)*3,a,R*(.62+.38*rnd()),i%3?8:12,0);parts.push(l);
      for(j=3;j<l.length-2;j++)if(rnd()<.24)parts.push(line(rnd,l[j][0],l[j][1],a+(rnd()<.5?-1:1)*(.55+rnd()*.5),(R-l[j][4])*(.2+.25*rnd()),(l[j][2]+l[j][3])*.6,l[j][4]));}
  }
  /* 금을 보스에서 reach 만큼 떨어진 곳까지만 벌린 한 도형. 끝으로 갈수록 좁아져 뾰족하게 끝난다 */
  function trace(g,l,reach,grow,dx,dy){
    var L=[],E=[],k,p,q,nx,ny,d,f;for(k=0;k<l.length&&l[k][4]<reach;k++){p=l[Math.max(0,k-1)];q=l[Math.min(l.length-1,k+1)];d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;nx=-(q[1]-p[1])/d;ny=(q[0]-p[0])/d;f=Math.min(1,(reach-l[k][4])/70);
      var a=(l[k][2]+grow)*f,b=(l[k][3]+grow)*f;L.push([l[k][0]+nx*a+dx,l[k][1]+ny*a+dy]);E.push([l[k][0]-nx*b+dx,l[k][1]-ny*b+dy]);}
    if(L.length<2)return;g.beginPath();L.concat(E.reverse()).forEach(function(v,i){g[i?'lineTo':'moveTo'](v[0],v[1]);});g.closePath();g.fill();
  }
  function paint(g,reach){
    g.fillStyle='rgba(52,42,36,.2)';parts.forEach(function(l){trace(g,l,reach,2.6,1.6,2.4);});   // 들린 종이가 드리운 그늘
    g.fillStyle='rgba(255,251,241,.92)';parts.forEach(function(l){trace(g,l,reach,.9,-.5,-.7);});  // 찢긴 종이 결
    g.fillStyle='rgba(30,24,22,.94)';parts.forEach(function(l){trace(g,l,reach,0,0,0);});          // 벌어진 속
  }
  function reset(){key='';done=0;show=want=0;parts=[];}
  /* level 0~1: 얼마나 갈라졌나. 처음 0을 넘은 순간의 보스 자리에 금이 박힌다 */
  function step(level,x,y,id,dt,Ink){
    want=level;if(!(level>0)){show=Math.max(0,show-dt*1.8);if(!show&&key)reset();return 0;}
    if(key!==String(id)){reset();want=level;key=String(id);plan(id,W/2+(x-W/2)*.5,Math.min(165,y));mx=my=0;if(!cv){cv=document.createElement('canvas');cv.width=cv.height=Math.round(R*2*K);}}
    var f=Math.min(1,dt*3);mx+=(Math.max(-DRIFT_X,Math.min(DRIFT_X,x-ox))-mx)*f;my+=(Math.max(-DRIFT_Y,Math.min(DRIFT_Y,y-oy))-my)*f;
    show=Math.min(1,show+dt*4);var to=Math.floor(Math.min(1,level)*STEPS),g;if(to<=done)return 0;
    done++;g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(K,0,0,K,R*K,R*K);if(Ink&&Ink.raw)Ink.raw(1);paint(g,40+(R+30)*done/STEPS);if(Ink&&Ink.raw)Ink.raw(-1);return 1;
  }
  function draw(ctx,alpha){if(!cv||!key||!(show>0))return;ctx.save();ctx.globalAlpha=(alpha===undefined?1:alpha)*show;ctx.drawImage(cv,ox+mx-R,oy+my-R,R*2,R*2);ctx.restore();}
  return {step:step,draw:draw,reset:reset,plan:function(seed,x,y){plan(seed,x,y);return parts;},state:function(){return {key:key,done:done,all:parts.length,show:show,level:want};},R:R,LOW:LOW,DRIFT_X:DRIFT_X,DRIFT_Y:DRIFT_Y};
});
