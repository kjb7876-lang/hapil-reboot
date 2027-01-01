/* 마지막 페이즈의 고조 (2027-01-01, 6차 심사 연출 "마지막 공격의 고조가 약하다"):
 * 그 보스의 마지막 페이즈에서 체력이 줄수록 보스 뒤의 한지가 깨진다. 마지막 버티기에서 금이 끝까지 벌어지고, 쓰러지는 먹 불꽃과 함께 걷힌다.
 *  - 얻어맞은 자리에서 사방으로 곧게 뻗은 금(radial)과 그 사이를 잇는 금(chord)이 조각(facet)을 나눈다. 굽이치며 갈라지는 굵은 줄 몇 가닥은 마른 나뭇가지로 읽혔다(7차 심사 전 점검).
 *  - 뻗은 금은 영웅의 번개 획과 같은 붓 그림(finish-ink 의 bolt)이다. 폭이 고른 선에 빛과 그늘을 넣었더니 철사 거미줄로 보였다(1-1 10차 심사).
 *  - 조각마다 종이가 조금씩 들려 밝기가 다르다. 배경 바로 위(예고·몹·탄 아래)에만 깔린다. 판정·수치는 모른다.
 *  - 금의 가운데는 늘 보스 뒤에 있다. 영웅이 서는 아래쪽(LOW)으로 갈수록 옅어져 탄과 섞이지 않는다.
 *  - 스물네 걸음으로 자라고, 한 걸음 자랄 때만 작은 그림 한 장을 다시 그린다. 가벼운 그림(lite)에서는 그리지 않는다. */
(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.HapilInkCrack=api;})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var W=360,LOW=430,EDGE=36,R=250,K=1.5,STEPS=24,DRIFT_X=30,DRIFT_Y=230,TAU=Math.PI*2,cv=null,key='',parts=[],facets=[],done=0,ox=0,oy=0,mx=0,my=0,show=0,want=0;
  function dice(seed){var v=seed>>>0||1;return function(){v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
  /* 금 하나: 붓으로 그은 번개 획의 가운데 줄. [길이 몫, 옆으로 벗어난 몫]을 보스에서 a 쪽으로 눕힌다. 점마다 [x,y,왼쪽 폭,오른쪽 폭,보스에서의 거리] */
  var SHAPE=[[0,0],[.25,-.018],[.372,.088],[.655,-.096],[.73,.03],[1,0]],NB=10;
  function inside(x,y){return x>EDGE-ox&&x<W-EDGE-ox&&y>EDGE-oy&&y<LOW-oy;}
  function bolt(a,len,fat,flip){
    var ca=Math.cos(a),sa=Math.sin(a),out,ok;
    for(;len>34;len*=.94){out=SHAPE.map(function(p){var u=p[0]*len,v=p[1]*len*fat*(flip?-1:1);return [ca*u-sa*v,sa*u+ca*v,2,2,u];});ok=out.every(function(p){return inside(p[0],p[1]);});if(ok)break;}if(!ok)out=SHAPE.map(function(p){return [ca*p[0]*20,sa*p[0]*20,1,1,p[0]*20];});
    out.a=a;out.len=len;out.fat=fat;out.flip=flip;return out;
  }
  function at(l,d){for(var k=1;k<l.length;k++)if(l[k][4]>=d){var p=l[k-1],q=l[k],f=(d-p[4])/(q[4]-p[4]||1);return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];}return null;}
  /* 이웃한 두 금 사이를 잇는 금: 가운데가 한 번 꺾인다 */
  function chord(rnd,p,q,d,wide){var bow=(rnd()-.5)*.16,mx=(p[0]+q[0])/2+(q[1]-p[1])*bow,my=(p[1]+q[1])/2-(q[0]-p[0])*bow;return [[p[0],p[1],wide*.5,wide*.5,d],[mx,my,wide*.34,wide*.34,d+4],[q[0],q[1],wide*.5,wide*.5,d+8]];}
  function plan(seed,x,y){
    var rnd=dice(seed*7919+13),n=NB,rays=[],i,j,a,p,q,d,e,before;ox=x;oy=y;parts=[];facets=[];
    for(i=0;i<n;i++){a=(i+(rnd()-.5)*.7)/n*TAU+.2;rays.push(bolt(a,R*(i%3===1?.5+.2*rnd():.74+.26*rnd()),.34+.3*rnd(),rnd()<.5));}
    parts=rays.slice();
    for(i=0;i<n;i++){before=null;for(j=0;j<2;j++){d=R*[.24,.5][j]*(.84+.32*rnd());e=d*(.8+.4*rnd());p=at(rays[i],d);q=at(rays[(i+1)%n],e);if(!p||!q)break;
      a=chord(rnd,p,q,Math.max(d,e),2.2-.6*j);if(rnd()<(j?.3:.45)&&a.every(function(v){return inside(v[0],v[1]);}))parts.push(a);facets.push([before||[[0,0],[0,0]],[p,q],Math.max(d,e),rnd()]);before=[p,q];}}
  }
  /* 금을 보스에서 reach 만큼 떨어진 곳까지만 벌린 한 도형. 끝으로 갈수록 좁아져 뾰족하게 끝난다 */
  function trace(g,l,reach,grow,dx,dy){
    var L=[],E=[],k,p,q,nx,ny,d,f;for(k=0;k<l.length&&l[k][4]<reach;k++){p=l[Math.max(0,k-1)];q=l[Math.min(l.length-1,k+1)];d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;nx=-(q[1]-p[1])/d;ny=(q[0]-p[0])/d;f=Math.min(1,(reach-l[k][4])/70);
      var a=(l[k][2]+grow)*f,b=(l[k][3]+grow)*f;L.push([l[k][0]+nx*a+dx,l[k][1]+ny*a+dy]);E.push([l[k][0]-nx*b+dx,l[k][1]-ny*b+dy]);}
    if(L.length<2)return;g.beginPath();L.concat(E.reverse()).forEach(function(v,i){g[i?'lineTo':'moveTo'](v[0],v[1]);});g.closePath();g.fill();
  }
  /* 붓 획 한 벌: 먹으로 그은 금과, 찢긴 종이 결이 될 밝은 사본. 영웅의 붉은 결은 뺀다. 한 번만 굽는다 */
  var BW=512,BH=165,inks=null;
  function strokes(){
    if(inks)return inks;var K=global.HapilInkFx,g,c,q,j;if(!K||!K.finish||!K.finishReady||!K.finishReady()||!global.document)return null;
    c=document.createElement('canvas');c.width=BW;c.height=BH*3;g=c.getContext('2d');
    for(j=0;j<2;j++){g.save();g.beginPath();g.rect(0,j*BH,BW,BH);g.clip();K.finish(g,'bolt',3,103+j*BH,508,73+j*BH,{dry:j?.8:.25,gray:true});g.restore();}
    g.globalCompositeOperation='source-atop';g.fillStyle='rgba(30,24,22,.8)';g.fillRect(0,0,BW,BH*2);g.globalCompositeOperation='source-over';
    g.save();g.beginPath();g.rect(0,BH*2,BW,BH);g.clip();K.finish(g,'bolt',3,103+BH*2,508,73+BH*2,{dry:0,gray:true});g.globalCompositeOperation='source-atop';g.fillStyle='#fffbf0';g.fillRect(0,BH*2,BW,BH);g.restore();
    return inks=c;
  }
  function lay(g,c,row,l,dx,dy,a){g.save();g.globalAlpha=a;g.translate(dx,dy);g.rotate(l.a+(l.flip?-.059:.059));g.scale(l.len/506,l.len/506*l.fat*(l.flip?-1:1)*1.02);g.drawImage(c,0,row*BH,BW,BH,-3,-103,BW,BH);g.restore();}
  function paint(g,reach){
    var c=strokes(),n=Math.min(NB,parts.length),q;
    facets.forEach(function(f){if(f[2]>reach)return;var v=f[3];g.fillStyle=v<.5?'rgba(44,36,32,'+(.04+.2*(.5-v))+')':'rgba(255,252,244,'+(.06+.44*(v-.5))+')';g.beginPath();g.moveTo(f[0][0][0],f[0][0][1]);g.lineTo(f[1][0][0],f[1][0][1]);g.lineTo(f[1][1][0],f[1][1][1]);g.lineTo(f[0][1][0],f[0][1][1]);g.closePath();g.fill();}); // 들린 조각: 빛을 받는 각이 저마다 다르다
    parts.forEach(function(l,i){if(i<n&&c){lay(g,c,2,l,-1.1,-1.3,.8);lay(g,c,i%3===2?1:0,l,0,0,.92);return;}
      g.fillStyle='rgba(255,251,241,.7)';trace(g,l,reach,.3,-.6,-.8);g.fillStyle='rgba(30,24,22,.8)';trace(g,l,reach,-.2,0,0);});
    if(!c||!g.createRadialGradient)return;g.globalCompositeOperation='destination-in';q=g.createRadialGradient(0,0,0,0,0,Math.max(60,reach));q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.74,'rgba(0,0,0,1)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);g.globalCompositeOperation='source-over';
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
