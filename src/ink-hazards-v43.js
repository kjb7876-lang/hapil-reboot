/* 합일 v43 · 솟는 그림·포탄·큰 무기·바닥 지형의 붓 판(12-24 AAA 점검)
 * 점선 화살표, 네모 돌, 매끈한 구슬로 그려지던 위험물을 붓 도구(HapilInkBrush)로 다시 그린다.
 * 예고의 문법은 하나다: 인주 붓이 오는 쪽에서 가는 쪽으로 자라고, 끝에 닿는 순간이 판정이다.
 * 자리와 크기는 모두 엔진 값(부르는 쪽이 넘긴다)이고 여기서는 그리기만 한다. 시계·난수·저장 없음.
 * 붓 그림을 못 받았으면 부르는 쪽이 예전 선 그림을 쓴다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilInkHazards=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  var W=360,H=640,TAU=Math.PI*2,INK='#1d1a20',PAPER='#fff3dc',RED='#b8392d',stampArt={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function clamp(v){return v<0?0:v>1?1:v;}
  // 그리는 동안만 먹 변환을 끈다(색을 이미 먹·한지·인주로 골라 쓴다).
  function inked(c,fn){c.save();raw(1);try{c.setLineDash([]);c.globalCompositeOperation='source-over';c.globalAlpha=1;fn();}finally{raw(-1);c.restore();}}

  // o.room=[위, 아래]: 휴대폰 여백까지 길을 이어 물들일 만큼(그림만. 1-1: 붉은 길이 판 끝에서 뚝 끊겼다).
  // 솟는 그림이 지나갈 길. 끝은 그림이 다다를 자리의 바깥 테두리(o.box, 크기 비율)까지다: 불꽃 끝·병목이 붉은 자리 밖으로 비어져 나왔다(12-25).
  function riserPath(r,o){
    var dir=r.dir||'up',side=dir==='left'||dir==='right',w=o.wide,b=o.box||[-.9,-.9,.9,.9],g=12,up=o.room?o.room[0]:0,low=o.room?o.room[1]:0,
      from=dir==='up'?H+low:dir==='right'?W:dir==='down'?-up:0,to=dir==='up'?r.apex+b[1]*r.size-g:dir==='down'?H+low:dir==='left'?r.ax+b[2]*r.size+g:r.ax+b[0]*r.size-g;
    return {side:side,from:from,edge:dir==='up'?H:dir==='down'?0:from,to:to,s:to<from?-1:1,seed:Math.round(side?r.y:r.x)&3,x0:side?Math.min(from,to):r.x-w,x1:side?Math.max(from,to):r.x+w,y0:side?r.y-w:Math.min(from,to),y1:side?r.y+w:Math.max(from,to)};
  }
  /* 솟을 자리: 지나갈 길의 폭을 인주 붓이 오는 쪽부터 물들이고, 다다를 자리에 그 그림이 옅게 비친다.
     r=엔진의 솟는 그림, o={warn:예고 틱, wide:반폭, art:구운 그림, duck:보스 앞 옅기, over:탄 위에 얹는 차례}.
     붉은 물은 탄 아래에 깐다: 탄 위에 덮으면 까만 탄이 붉게 물들어 묻혔다(12-25). 탄 위에는 방향을 알리는 붓 끝만 얹는다. */
  function riserWarn(c,B,r,o){
    var t=clamp(r.age/o.warn),dir=r.dir||'up',w=o.wide,a=Math.min(1,r.age/8)*(o.duck===undefined?1:o.duck),art=o.art,go=r.age*1.1%26,k;
    inked(c,function(){
      if(dir==='spit'){
        if(!o.over)return; // 보스 입에서 맺히는 그림이라 보스 앞에 그린다
        var v=Math.hypot(r.vx,r.vy)||1,ux=r.vx/v,uy=r.vy/v,L=760;
        c.globalAlpha=a;B.seg(c,r.x+ux*18,r.y+uy*18,r.x+ux*L,r.y+uy*L,1.8,{tone:'red',broken:true,alpha:.5,under:.45,seed:3});
        B.seg(c,r.x+ux*18,r.y+uy*18,r.x+ux*(18+L*t),r.y+uy*(18+L*t),2.6,{tone:'red',alpha:.5+.4*t,under:.45});
        B.tip(c,r.x+ux*(r.size+30+go),r.y+uy*(r.size+30+go),ux,uy,13,3.2,{tone:'red',alpha:.9,under:.6});
        if(art){var q=.25+.55*t;c.globalAlpha=a*(.45+.5*t);c.globalCompositeOperation='multiply';c.drawImage(art.image,r.x-art.half*q,r.y-art.half*q,art.half*2*q,art.half*2*q);}
        return;
      }
      if(o.over)return;
      var p0=riserPath(r,o),side=p0.side,from=p0.edge,s=p0.s;
      c.globalAlpha=a;
      B.lane(c,p0.x0,p0.y0,p0.x1,p0.y1,{along:side?'x':'y',t:t,from:s,seed:p0.seed,brush:62});
      if(art){ // 무엇이 어디에 설지: 다다를 자리(내려오는 것은 들어오는 자리)에 그림이 비친다
        var gx=side?r.ax:r.x,gy=dir==='down'?r.size*.9:side?r.y:r.apex;
        c.globalAlpha=a*(.12+.26*t);c.globalCompositeOperation='multiply';c.drawImage(art.image,gx-art.half,gy-art.half,art.half*2,art.half*2);c.globalCompositeOperation='source-over';c.globalAlpha=a;
      }
      /* 오는 쪽 끝: 솟을 폭만큼 굵은 인주 획을 바닥에 긋고, 거기서 마른 붓 혀가 가는 쪽으로 일렁인다. 꺾쇠 둘은 '이리 가라'는 화살표로 읽혔다(24차 심사 UX).
         가운데에 '危' 낙관을 찍어 그림이 선 뒤의 낙관과 같은 말로 잇는다. 물과 같은 층이라 탄을 덮지 않는다 */
      var n=Math.max(3,Math.round(w/15)),at=from+s*5,tall=18+Math.min(w,46)*.5,lick,u,X0=(side?r.y:r.x)-w*.9,X1=(side?r.y:r.x)+w*.9;
      if(side)B.seg(c,at,X0,at,X1,7,{tone:'red',alpha:.95,under:.5,seed:2});else B.seg(c,X0,at,X1,at,7,{tone:'red',alpha:.95,under:.5,seed:2});
      for(k=0;k<n;k++){u=(k+.5)/n;lick=tall*(.55+.45*Math.sin(r.age*.21+k*2.3))*(1-.5*Math.abs(u*2-1))*(.6+.6*t);u=X0+(X1-X0)*u;
        if(side)B.dab(c,at,u,at+s*lick,u,w*1.5/n,{tone:'red',alpha:.8,under:0,seed:k});else B.dab(c,u,at,u,at+s*lick,w*1.5/n,{tone:'red',alpha:.8,under:0,seed:k});}
      if(o.font)seal(c,side?from+s*19:r.x,side?r.y:from+s*19,{font:o.font,scale:o.scale,alpha:a*(.8+.2*Math.sin(r.age*.42))});
    });
  }
  /* 걷히는 쪽 끝(1-2 27차 준비: 초승달이나 주사기처럼 길보다 좁은 그림 뒤로 붉은 길의 윗변이 상자처럼 곧게 잘려 보였다): 결마다 다른 자리에서 붓이 들린 것처럼 들쭉날쭉하게 연다 */
  function raggedRoad(c,p,at){
    var a=(p.side?p.y0:p.x0)-24,b=(p.side?p.y1:p.x1)+24,end=p.to+p.s*24,room=Math.min(46,Math.abs(p.to-at)*.5),n=Math.round((b-a)/3.4),k,u,v,
      rnd=function(q){q=Math.sin((q+p.seed*17)*12.9898)*43758.5453;return q-Math.floor(q);},put=function(across,along,first){if(p.side)c[first?'moveTo':'lineTo'](along,across);else c[first?'moveTo':'lineTo'](across,along);};
    c.beginPath();put(a,end,true);
    for(k=0;k<n;k++){v=at+p.s*room*(.62*rnd(Math.floor(k/3))+.38*rnd(k+90));u=a+(b-a)*k/n;put(u,v);put(u+(b-a)/n,v+p.s*3);}
    put(b,end);c.closePath();
  }
  /* 들어온 뒤: 앞으로 지나갈 길에는 붉은 물이 남고 지나간 자리는 걷힌다(보스 고유 공격의 길과 같은 말).
     켜지는 순간 붉은색이 통째로 사라져 어디까지 오는지 알 수 없었다(12-25 심사). */
  function riserRoad(c,B,r,o){
    if(r.dir==='spit')return;
    var p=riserPath(r,o),at=p.side?r.x:r.y,left=(p.to-at)*p.s;if(left<16)return;
    inked(c,function(){
      raggedRoad(c,p,at);c.clip();
      c.globalAlpha=.9*clamp(left/90)*(o.duck===undefined?1:o.duck);
      B.lane(c,p.x0,p.y0,p.x1,p.y1,{along:p.side?'x':'y',t:1,from:p.s,seed:p.seed,wash:true});
    });
  }
  // 닿으면 다치는 그림에 찍는 낙관: 인주 바탕에 '危' 한 글자를 파낸다. 한 번만 만든다.
  function stamp(font,scale){
    var key=font+scale,hit=stampArt[key];if(hit)return hit;if(typeof root.document==='undefined')return null;
    var S=24,cv=root.document.createElement('canvas'),g,i;cv.width=cv.height=Math.ceil(S*scale);g=cv.getContext('2d');if(!g)return null;
    raw(1);
    try{
      g.scale(scale,scale);g.fillStyle=RED;g.fillRect(2,2,S-4,S-4);
      g.globalCompositeOperation='destination-out';
      for(i=0;i<30;i++){var u=((i*17+5)%31)/31,e=i%4,v=2+u*(S-4),r=.5+((i*7)%5)*.22;g.beginPath();g.arc(e<2?v:e===2?2:S-2,e===0?2:e===1?S-2:v,r,0,TAU);g.fill();} // 닳은 가장자리
      for(i=0;i<14;i++){g.globalAlpha=.5;g.beginPath();g.arc(4+((i*41)%97)/97*(S-8),4+((i*59)%89)/89*(S-8),.34,0,TAU);g.fill();} // 인주가 덜 묻은 자리
      g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle=PAPER;g.font='bold 15px '+font;g.textAlign='center';g.textBaseline='middle';g.fillText('危',S/2,S/2+1);
    }finally{raw(-1);}
    return stampArt[key]={image:cv,size:S};
  }
  function seal(c,x,y,o){var p=stamp(o.font,o.scale);if(!p)return;c.save();raw(1);c.globalCompositeOperation='source-over';c.globalAlpha=o.alpha;c.translate(x,y);c.rotate(-.07);c.drawImage(p.image,-p.size/2,-p.size/2,p.size,p.size);raw(-1);c.restore();}

  /* 먹 포탄: 겨누는 동안 인주 붓이 포탄 폭의 길을 끝까지 긋고, 다 그으면 날아간다. 몸은 유리구슬이 아니라 먹 덩이.
     k=엔진 포탄, o={lock:겨눔이 굳는 비율, face(그리는 함수)} */
  function cannon(c,B,k,o){
    var warn=k.age<=k.warn,ux=Math.cos(k.a),uy=Math.sin(k.a),t=clamp(k.age/k.warn),L=Math.hypot(W,H),R=k.r*(warn?Math.min(1,.55+.45*k.age/12):1),s;
    inked(c,function(){
      if(warn){
        c.globalAlpha=Math.min(1,k.age/10);
        c.save();c.translate(k.x,k.y);c.rotate(k.a);B.lane(c,0,-k.r,L,k.r,{along:'x',t:t,seed:1,brush:62,lock:o.lock});c.restore();
        var ah=k.r+20+k.age*2%24;B.tip(c,k.x+ux*(ah+12),k.y+uy*(ah+12),ux,uy,16,4,{tone:'red',alpha:.95,under:.7});
      }else B.bar(c,k.x-ux*k.r*2.7,k.y-uy*k.r*2.7,k.x,k.y,k.r*1.5,{alpha:.4,base:.2,from:-1,brush:40,seed:2}); // 뒤로 끌리는 마른 붓 자국
      c.globalAlpha=1;
      B.disc(c,k.x,k.y,R+3.2,{tone:'paper',spin:k.spin,alpha:.9});B.disc(c,k.x,k.y,R,{spin:k.spin});B.disc(c,k.x,k.y,R*.92,{spin:-k.spin*.6,seed:1,alpha:.9});
      if(o.face)o.face(R);
    });
  }
  /* 보스 상징: 먹 덩이에 문양을 칼로 파낸 목판 인장. 파낸 자리로 바탕이 비친다. polys=엔진 GLYPHS 의 꺾은선(-1~1), S=크기, scale=화면 배율.
     한 번 굽고 부르는 쪽이 들고 있는다. 돌려주는 모양은 솟는 그림 원화와 같다: {image, rim, half} */
  function emblem(B,polys,S,scale){
    if(typeof root.document==='undefined')return null;
    var half=S*1.15,n=Math.ceil(half*2*scale),out=[0,1].map(function(){var cv=root.document.createElement('canvas');cv.width=cv.height=n;return cv;}),g=out[0].getContext('2d'),q=out[1].getContext('2d'),i,a;
    if(!g||!q)return null;
    raw(1);
    try{
      [g,q].forEach(function(c){c.scale(scale,scale);c.translate(half,half);});
      B.disc(g,0,0,S,{seed:1});B.disc(g,0,0,S*.93,{spin:2.1});B.disc(g,0,0,S*.9,{spin:4.4,seed:2});
      B.disc(q,0,0,S+2.4,{tone:'paper',seed:1});B.disc(q,0,0,S*.93+2.4,{tone:'paper',spin:2.1});q.globalCompositeOperation='destination-out';q.setTransform(1,0,0,1,0,0);q.drawImage(out[0],0,0); // 바깥 윤곽만 남긴 한지 테
      g.globalCompositeOperation='destination-out';g.lineCap='butt';g.lineJoin='miter';g.miterLimit=3;
      for(i=0;i<5;i++){a=i*TAU/5+.3;g.lineWidth=S*(.028+.012*(i%3));g.beginPath();g.arc(0,0,S*.79,a,a+TAU/5-.1-.07*(i%2));g.stroke();} // 문양을 두르는 끊긴 칼자국
      (polys||[]).forEach(function(p,k){var m=p.length/2;if(m<2)return;
        function trace(dx,dy){g.beginPath();for(i=0;i<m;i++)g[i?'lineTo':'moveTo'](p[i*2]*S*.64+dx,p[i*2+1]*S*.64+dy);}
        trace(0,0);g.globalAlpha=1;g.lineWidth=S*(k?.045:.06);g.stroke();
        trace(0,0);B.stroke(g,'paper',S*(k?.095:.115)); // 거친 칼밥: 결이 남아 가장자리가 들쭉날쭉하다
        trace(S*.05,S*.035);g.globalAlpha=.6;B.stroke(g,'paper',S*.035);}); // 칼이 두 번 지나간 결
      g.strokeStyle='#000';g.globalAlpha=.6;g.lineWidth=S*.014;for(i=0;i<16;i++){a=i*2.39996;var r=S*(.2+.7*((i*.618034)%1)),d=S*(.05+.09*((i*7)%5)/5);g.beginPath();g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(a)*r+d,Math.sin(a)*r-d*.35);g.stroke();} // 나뭇결을 스친 잔자국
    }finally{raw(-1);}
    return {image:out[0],rim:out[1],half:half};
  }

  // 휘두른 자국을 끄는 끝점 [x,y,굵기] (무기 길이 비율, 도는 축 기준)
  var SWING={scythe:[[.47,.05,.16],[-.12,.47,.07]],axe:[[.23,-.38,.2],[-.07,.47,.08]],chakram:[[.1,-.49,.13],[.374,.332,.13],[-.474,.158,.13]]};
  /* 도는 큰 무기: 원화(art)를 도는 축에 맞춰 돌린다. 아직 못 받았으면 엔진 판정점을 만든 뼈대(paths)를 붓으로 긋는다.
     w=엔진의 무기, o={paths, len:무기 길이, art:{image, rim, half}} */
  function weapon(c,B,w,o){
    var sc=(w.sc||1)*o.len,warn=w.age<=w.warn,t=clamp(w.age/w.warn),ux=Math.cos(w.a),uy=Math.sin(w.a),L=Math.hypot(W,H),lines=o.paths,art=o.art,i,s;
    inked(c,function(){
      if(warn){
        c.globalAlpha=Math.min(1,w.age/10);var half=sc*.5;
        c.save();c.translate(w.x,w.y);c.rotate(w.a);B.lane(c,0,-half,L,half,{along:'x',t:t,seed:1,alpha:.62,lock:2});c.restore(); // 날이 도는 폭 전체가 지나갈 길이다
        B.seg(c,w.x,w.y,w.x+ux*L,w.y+uy*L,1.8,{tone:'red',broken:true,alpha:.45,under:.4});B.seg(c,w.x,w.y,w.x+ux*L*t,w.y+uy*L*t,2+2.4*t,{tone:'red',alpha:.55+.4*t,under:.5});
      }
      c.globalAlpha=warn?Math.min(1,w.age/(w.warn*.6)):1;
      (SWING[w.shape]||[]).forEach(function(q,n){var a0=w.t+Math.atan2(q[1],q[0]),r0=Math.hypot(q[0],q[1])*sc;
        B.sweep(c,w.x,w.y,r0-sc*q[2]*.5,Math.max(4,sc*q[2]),a0-.05,a0-(warn?.5:1),{alpha:.42,seed:n,dry:sc*.35,fleck:false});}); // 날 끝이 지나간 자리: 도는 쪽 뒤로 끌리는 마른 붓 자국
      c.translate(w.x,w.y);c.rotate(w.t);
      if(art){c.drawImage(art.rim,-art.half,-art.half,art.half*2,art.half*2);c.drawImage(art.image,-art.half,-art.half,art.half*2,art.half*2);return;}
      c.lineJoin='round';c.lineCap='round';var thick=Math.max(5,11*(w.sc||1));
      function trace(){c.beginPath();lines.forEach(function(p){for(i=0;i<p.length;i++)c[i?'lineTo':'moveTo'](p[i][0]*sc,p[i][1]*sc);});}
      trace();c.strokeStyle=PAPER;c.lineWidth=thick+5;c.stroke();trace();B.stroke(c,'ink',thick);c.strokeStyle=INK;c.lineWidth=thick*.7;c.stroke();
    });
  }

  /* 솟은 지형의 겉(12-31 4차 심사: 가장자리가 톱니처럼 고르게 갈라져 보였다). 떨어지는 블록과 같은 돌 겉면으로 채우고, 능선과 벼랑을 정으로 쪼은 듯 어긋난 간격으로 깎는다.
     깎는 쪽은 늘 안쪽이라 판정보다 넓어 보이지 않는다. 솟는 동안에는 바로 그리고, 멈추면 한 번 구워 둔 그림을 쓴다. 돌 그림이 아직 안 왔으면 아래의 붓결로 그린다 */
  var bluff={key:'',cv:null,seen:0};
  /* 솟은 바위의 몸(1-1): 젖은 먹 한 덩이에 능선에서 흘러내린 마른 붓결(피마준). 돌 겉면을 뒤집어 이어 붙이면 넓은 면에서 같은 무늬가 되풀이되고 갈색 사진처럼 떠 보였다 */
  function mass(q,B,pts,p,C,top){
    var i,k,N=p.length,x,y,L,lean,j,n;q.save();ring(q,[pts],0,0);q.clip();q.globalAlpha=1;q.fillStyle=B.wet(q);q.fillRect(-9,H-top-9,W+18,top+18);q.lineCap='round';
    for(k=0;k<3;k++){ // 0 짙은 골, 1 옅은 결, 2 빛 받은 능선 밑
      q.strokeStyle=k?PAPER:'#0f0d0c';
      for(i=0;i<N*(k===2?5:4);i++){var u=noise(i*1.7+k*31),v=noise(i*2.9+k*17),col=Math.min(N-1,Math.floor((i+.5)/(k===2?5:4)));if(p[col][2]<9||u<(k===1?.34:.16))continue;
        x=(i+.2+.6*v)*C/(k===2?5:4);y=p[col][1]+(k===2?2.5:3+u*p[col][2]*.42);L=k===2?5+15*u*v:14+p[col][2]*(.22+.4*v);
        var a=p[Math.max(0,col-1)],b=p[Math.min(N-1,col+1)];lean=Math.max(-.7,Math.min(.7,(b[1]-a[1])/(2*C)*.5))+(noise(i*5+k)-.5)*.16;
        q.globalAlpha=k===0?.34+.3*u:k===1?.1+.24*v:.32+.34*v;n=5;
        for(j=0;j<n;j++){var t0=j/n,t1=(j+1)/n,w0=(k===0?3.4:k===1?1.5:2.1)*(1-.8*t0)*(.6+.7*u);q.lineWidth=w0;q.beginPath();q.moveTo(x+lean*L*t0+Math.sin(t0*5+i)*1.2,y+L*t0);q.lineTo(x+lean*L*t1+Math.sin(t1*5+i)*1.2,y+L*t1);if(k!==1||noise(i*7+j)>.3)q.stroke();}}
    }
    q.restore();
  }
  function cliff(c,B,p,top,C,S,tone){
    if(!(B&&B.wet&&B.wet(c)!==INK)&&!stoneReady()||!root.document)return false;var N=p.length,key=S+'|'+(tone||'')+'|',i,k,y0=H-top-10,g=c,lit=false;for(i=0;i<N;i++)key+=(p[i][2]*2|0)+',';
    if(bluff.key===key)bluff.seen++;else{bluff.key=key;bluff.seen=0;}
    function face_(q){
      var pts=[[-9,H+9]],px=-9,py=p[0][1];pts.push([px,py]);
      function to(x,y,seed){ // 두 점 사이를 어긋난 간격으로 쪼갠다: 가파른 벼랑도 곧은 줄이 되지 않는다
        var dx=x-px,dy=y-py,L=Math.hypot(dx,dy),n=Math.max(1,Math.round(L/(7+5*noise(seed)))),nx=-dy/L,ny=dx/L;if(ny<0||(!ny&&nx<0)){nx=-nx;ny=-ny;}
        for(var j=1;j<n;j++){var t=(j+(noise(seed+j*1.7)-.5)*.7)/n,deep=noise(seed+j*3.1);deep=deep>.78?5.5*deep:2.2*deep;pts.push([px+dx*t+(Math.abs(dy)>Math.abs(dx)?(dy<0?1:-1)*deep:nx*deep),py+dy*t+Math.abs(ny)*deep]);}
        pts.push([x,y]);px=x;py=y;}
      for(i=0;i<N;i++){to(i*C+2,p[i][1]+(p[i][2]>4?3*noise(i+4):0),i*5+1);to((i+1)*C-2,p[i][1]+(p[i][2]>4?3*noise(i+9):0),i*5+3);}
      pts.push([W+9,py],[W+9,H+9]);q.lineJoin='round';q.lineCap='round';
      ring(q,[pts],0,0);q.strokeStyle=PAPER;q.globalAlpha=.6;q.lineWidth=4.8;q.stroke();if(B&&B.wet)mass(q,B,pts,p,C,top);else slab(q,[pts],{seed:7,bevel:1.5});
      q.save();ring(q,[pts],0,0);q.clip();var m=q.createLinearGradient(0,H-top,0,H);m.addColorStop(0,'rgba(196,184,166,0)');m.addColorStop(.5,'rgba(196,184,166,.05)');m.addColorStop(1,'rgba(196,184,166,.02)');q.globalAlpha=1;q.fillStyle=m;q.fillRect(-9,H-top-9,W+18,top+18); // 밑동은 안개에 잠긴다
      /* 같은 땅에서 솟은 바위(1-2 27차 심사 공간 "절벽이 바닥과 따로 논다"): 그 부의 땅빛이 몸에 비치고, 능선을 따라 흙의 켜가 가로지르고, 밑으로 갈수록 바닥 빛에 잠긴다 */
      if(tone){q.globalAlpha=1;m=q.createLinearGradient(0,H-top,0,H);m.addColorStop(0,'rgba('+tone+',.1)');m.addColorStop(.45,'rgba('+tone+',.2)');m.addColorStop(1,'rgba('+tone+',.46)');q.fillStyle=m;q.fillRect(-9,H-top-9,W+18,top+18);
        q.strokeStyle='rgb('+tone+')';q.lineCap='round';for(k=0;k<7;k++){var d=13+k*19+5*noise(k*3.3);for(i=0;i<N;i++){if(p[i][2]<d+5||noise(i*2.1+k*7)<.22)continue;q.globalAlpha=.2+.2*noise(i+k*5);q.lineWidth=.8+1.3*noise(i*1.3+k);q.beginPath();q.moveTo(i*C+1,p[i][1]+d+3*noise(i+k*2));q.quadraticCurveTo((i+.5)*C,p[i][1]+d+3+4*noise(i*3+k),(i+1)*C-1,p[i][1]+d+3*noise(i+1+k*2));q.stroke();}}}
      q.restore();ring(q,[pts],0,0);q.globalAlpha=1;q.strokeStyle=STONE_EDGE;q.lineWidth=2.6;q.stroke();
    }
    c.save();raw(1);
    try{
      if(bluff.seen<2)face_(c);
      else{if(bluff.seen===2||!bluff.cv){var cv=bluff.cv=bluff.cv||root.document.createElement('canvas');cv.width=Math.ceil(W*S);cv.height=Math.ceil((H-y0)*S);g=cv.getContext('2d');g.setTransform(S,0,0,S,0,-y0*S);face_(g);}
        c.globalAlpha=1;c.drawImage(bluff.cv,0,y0,W,H-y0);}
    }finally{raw(-1);c.restore();}
    return true;
  }
  /* 솟은 지형: 능선에서 비탈을 타고 흘러내리는 긴 붓결(피마준)로 바위 결을 낸다. 붓결의 자리와 길이는 칸으로만 정해져 솟는 동안에도 능선에 붙어 있다.
     밑동은 안개에 잠기듯 옅어지고, 능선은 밟을 수 있는 경계라 한지 테와 짙은 획으로 또렷하게. */
  /* 판 아래 여백으로 이어지는 바위 뿌리: 마른 붓으로 쓸어내린 자국이 바닥에 스민다. 전에는 바위 밑이 판 끝에서 곧게 잘려 떠 보였다 */
  function rockRoot(c,B,F,o){
    var C=o.cell,N=o.cols,i,k,h,g;for(i=0;i<N&&!(F.hill[i]>3);i++);if(i===N)return;
    inked(c,function(){for(i=0;i<N;i++){h=F.hill[i];if(h<=3)continue;var a=Math.min(1,h/16),w=C*1.25;
      g=c.createLinearGradient(0,H-2,0,H+27);g.addColorStop(0,'rgba(52,49,49,.98)');g.addColorStop(.3,'rgba(52,48,48,.9)');g.addColorStop(.62,'rgba(54,49,48,.42)');g.addColorStop(1,'rgba(54,49,48,0)');c.globalAlpha=a;c.fillStyle=g;
      if(F.hill[i-1]>3&&F.hill[i+1]>3||i===0&&F.hill[1]>3||i===N-1&&F.hill[i-1]>3)c.fillRect(i*C,H-8,C,36);else{var lf=F.hill[i-1]>3,rt=F.hill[i+1]>3;c.beginPath();c.moveTo(i*C-(lf?0:2),H-8);c.lineTo((i+1)*C+(rt?0:2),H-8);c.lineTo((i+1)*C+(rt?0:1),H);c.quadraticCurveTo((i+(rt?1:lf?.55:.8))*C,H+8,(i+(rt?1:lf?.12:.55))*C,H+28);c.lineTo((i+(lf?0:rt?.88:.45))*C,H+28);c.quadraticCurveTo((i+(lf?0:rt?.45:.2))*C,H+8,i*C-(lf?0:1),H);c.closePath();c.fill();} // 끝 칸은 안쪽으로 오므라들어 곧게 잘린 벽이 되지 않는다
      for(k=0;k<3;k++){var u=((i*13+k*29)%11)/11,v=((i*5+k*17)%7)/7;c.save();c.translate((i+.2+k*.3)*C+(u-.5)*5,H-3+9*v);c.rotate(Math.PI/2+(v-.5)*.12);c.globalAlpha=a*(.5+.35*u);B.put(c,'ink','line',i+k,0,-w*.24,18+26*v,w*.48);c.restore();}}});
  }
  /* 밑동을 감추는 것(1-1 8차 심사 구도·공간: 바위와 돌이 판 끝 높이에서 일직선으로 잘려 허공에 떴다). 솟은 바위는 산수화처럼 발치가 운무에 잠기고, 쌓인 돌은 붓으로 그은 바닥 한 획 위에 앉는다.
     판과 아래 여백에 같은 좌표로 두 번 부른다: 판 끝이 보이지 않는다. o.tone: 그 부의 한지빛(r,g,b) */
  function footing(c,B,F,o){
    var C=o.cell,N=o.cols,i,j,top;
    inked(c,function(){
      for(i=0;i<N;i=j){for(j=i,top=0;j<N&&F.hill[j]>3;j++)top=Math.max(top,F.hill[j]);if(j===i){j++;continue;}
        for(var m=i-1;m<=j;m++){var n=noise(m*3.7+1),ry=Math.min(58,30+top*.36)*(.78+.4*n),rx=C*(1.7+.5*noise(m*5.3)),g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+o.tone+',.9)');g.addColorStop(.3,'rgba('+o.tone+',.72)');g.addColorStop(.66,'rgba('+o.tone+',.24)');g.addColorStop(1,'rgba('+o.tone+',0)');
          c.save();c.globalAlpha=Math.min(1,top/22);c.translate((m+.5)*C+(n-.5)*10,H+13);c.scale(rx,ry);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}}
      if(F.grid)for(i=0;i<N;i=j){for(j=i;j<N&&F.grid[j];j++);if(j===i){j++;continue;}
        var x0=i*C,x1=j*C,w=x1-x0;c.globalAlpha=1;for(var k=0;k<3;k++)B.put(c,'wash','flat',i+k,x0-6+k*3,H+1+k*3,w+12-k*9,13-k*2);
        B.seg(c,x0-12,H+1.8,x1+14,H+2.6,4.6,{one:true,under:0,alpha:.95,seed:i+2});B.seg(c,x0+w*.14,H+6.6,x1+5,H+6.2,2,{one:true,under:0,alpha:.5,seed:i+5});}
    });
  }
  /* 솟는 바위가 다 자랐을 때의 능선을 붉은 붓으로 먼저 긋는다(12-31 4차 심사 UX: 예고 없이 발밑이 솟았다). 바위가 차오를수록 옅어진다 */
  function crest(c,B,F,o){
    var C=o.cell,N=o.cols,i=0,j,k,left,most;
    while(i<N){if(!(F.goal[i]>F.hill[i]+2)){i++;continue;}for(j=i,left=0,most=1;j<N&&F.goal[j]>2;j++){left=Math.max(left,F.goal[j]-F.hill[j]);most=Math.max(most,F.goal[j]);}
      (function(from,to,a){
        function ridge(open){var x0=from*C-2,x1=to*C+2;c.beginPath();c.moveTo(x0,H+(open?-2:4));for(k=from;k<to;k++){var x=(k+.5)*C,y=H-F.goal[k]-2,nx=k+1<to?(k+1.5)*C:x1,ny=k+1<to?H-F.goal[k+1]-2:H;if(k===from)c.lineTo((x0+x)/2,(H+y)/2+2);c.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);}c.lineTo(x1,H+(open?-2:4));}
        inked(c,function(){var g=c.createLinearGradient(0,H-most-4,0,H);g.addColorStop(0,'rgba(184,57,45,.34)');g.addColorStop(1,'rgba(184,57,45,.1)');ridge();c.closePath();c.globalAlpha=a;c.fillStyle=g;c.fill();
          ridge(true);c.lineJoin='round';c.lineCap='round';c.strokeStyle=PAPER;c.globalAlpha=.5*a;c.lineWidth=5;c.stroke();c.globalAlpha=.92*a;B.stroke(c,'red',2.6);});
      })(i,j,Math.min(1,.25+left/most*1.1));i=j+1;}
  }
  function hill(c,B,F,o){
    var C=o.cell,N=o.cols,p=[],top=0,i,k,h;
    for(i=0;i<N;i++){h=F.hill[i];top=Math.max(top,h);p.push([(i+.5)*C,H-h+(h>4?((i*37)%7-3)*1.6:0),h]);}
    if(top<.5)return;if(cliff(c,B,p,top,C,o.scale||2,o.tone))return;
    function ridge(){c.beginPath();c.moveTo(-6,p[0][1]);for(i=0;i<N;i++){var q=p[Math.min(N-1,i+1)];c.lineTo(p[i][0]-6,p[i][1]+1.5);c.quadraticCurveTo(p[i][0],p[i][1]-2,(p[i][0]+q[0])/2,(p[i][1]+q[1])/2);}c.lineTo(W+6,p[N-1][1]);}
    function fibres(tone,from,reach,every,wide,seed){ // 비탈을 따라 흘러내리는 붓결. 가파를수록 옆으로 눕고, 길이와 굵기는 가닥마다 다르다
      for(i=0;i<N;i++){if(p[i][2]<7)continue;
        var slope=(p[Math.min(N-1,i+1)][1]-p[Math.max(0,i-1)][1])/(2*C),lean=Math.max(-1,Math.min(1,slope*.9));
        for(k=0;k<every;k++){var u=((i*13+k*29+seed)%11)/11,v=((i*5+k*17+seed)%7)/7,x=p[i][0]+(k+.5-every/2)*C/every+(u-.5)*4,y=p[i][1]+slope*(x-p[i][0])+from+u*9,L=Math.min(p[i][2]*1.1,reach*(.6+.7*v)),dx=lean+(v-.5)*.16,d=Math.hypot(dx,1);
          if(L<5)continue;c.save();c.transform(dx/d,1/d,-1/d,dx/d,x,y);B.put(c,tone,'line',i+k+seed,0,-wide*(.7+.6*u)/2,L,wide*(.7+.6*u));c.restore();}
      }
    }
    inked(c,function(){
      c.lineJoin='round';c.lineCap='round';ridge();c.strokeStyle=PAPER;c.globalAlpha=.9;c.lineWidth=6;c.stroke();
      ridge();c.lineTo(W+6,H+6);c.lineTo(-6,H+6);c.closePath();
      var g=c.createLinearGradient(0,H-top,0,H);g.addColorStop(0,'#3a3334');g.addColorStop(.45,'#5d5550');g.addColorStop(1,'#a0968a');c.globalAlpha=.97;c.fillStyle=g;c.fill();
      c.save();c.clip();
      c.globalAlpha=.34;c.fillStyle=B.pattern(c,'ink','wash')||INK;c.fillRect(-6,H-top-4,W+12,top+10);
      c.strokeStyle=INK;c.globalAlpha=.13;[52,40,29,19,10].forEach(function(w){ridge();c.lineWidth=w;c.stroke();}); // 능선 아래로 번져 내려가는 먹
      c.globalAlpha=.55;fibres('ink',2,78,4,4.4,0);c.globalAlpha=.8;fibres('ink',-4,48,3,8.5,3);c.globalAlpha=.3;fibres('paper',8,40,2,2.8,5);
      c.restore();ridge();c.globalAlpha=1;B.stroke(c,'ink',4);
    });
  }
  // 칸 묶음의 바깥 윤곽만 길로 놓는다. cells=[[왼쪽x,위y,왼쪽막힘,오른쪽막힘,위막힘,아래막힘]]
  function outline(c,cells,C,inset){
    c.beginPath();cells.forEach(function(q){var x=q[0]+inset,y=q[1]+inset,z=C-inset*2;
      if(!q[2]){c.moveTo(x,q[4]?q[1]:y);c.lineTo(x,q[5]?q[1]+C:y+z);}if(!q[3]){c.moveTo(x+z,q[4]?q[1]:y);c.lineTo(x+z,q[5]?q[1]+C:y+z);}
      if(!q[4]){c.moveTo(q[2]?q[0]:x,y);c.lineTo(q[3]?q[0]+C:x+z,y);}if(!q[5]){c.moveTo(q[2]?q[0]:x,y+z);c.lineTo(q[3]?q[0]+C:x+z,y+z);}});
  }
  /* 먹돌: 떨어지는 블록과 쌓인 더미의 겉(tools/build-stone-v43.py 가 비석 원화에서 구운 돌 겉면).
     칸 묶음을 한 바퀴 도는 윤곽을 정으로 쪼은 듯 깎는다. 깎는 쪽은 늘 안쪽이라 그림이 판정 밖으로 나가지 않는다. */
  var STONE_W=172,STONE_EDGE='#14110f',face=null; // 돌 겉면 한 장이 덮는 넓이(화면 단위)
  function stoneReady(){if(!face&&root.Image){face=new root.Image();face.decoding='async';face.src='media/arcade-v43-ink/stone.webp?v=20270103';}return !!(face&&face.naturalWidth);}
  function rough(cells,C,out){ // out: 판 가장자리에 붙은 변을 화면 밖으로 밀어 테가 보이지 않게 한다
    var from={},loops=[],list=[],key=function(x,y){return Math.round(x)+','+Math.round(y);};
    function edge(x0,y0,x1,y1){var e=[x0,y0,x1,y1],k=key(x0,y0);list.push(e);(from[k]=from[k]||[]).push(e);}
    cells.forEach(function(q){var x=q[0],y=q[1];if(!q[4])edge(x,y,x+C,y);if(!q[3])edge(x+C,y,x+C,y+C);if(!q[5])edge(x+C,y+C,x,y+C);if(!q[2])edge(x,y+C,x,y);});
    list.forEach(function(first){
      if(first.used)return;var ring=[],p=[],e=first,i,k;
      while(e&&!e.used){e.used=true;ring.push(e);var next=(from[key(e[2],e[3])]||[]).filter(function(z){return !z.used;});e=next[0];}
      for(i=0;i<ring.length;i++){
        var a=ring[i],b=ring[(i+1)%ring.length],ux=(a[2]-a[0])/C,uy=(a[3]-a[1])/C,vx=(b[2]-b[0])/C,vy=(b[3]-b[1])/C,seed=a[0]*.37+a[1]*.73+ux*5+uy*3,turn=ux*vy-uy*vx;
        for(k=1;k<4;k++){var n=noise(seed+k*2.7),deep=n>.8?2.6*n:1.1*n,t=k*C/4+(noise(seed+k)-.5)*4;p.push([a[0]+ux*t-uy*deep,a[1]+uy*t+ux*deep]);} // 이 빠진 변
        if(turn>.5){var cut=1.6+4.6*noise(seed+9),c2=1.6+4.6*noise(seed+13);p.push([a[2]-ux*cut,a[3]-uy*cut],[a[2]+vx*c2,a[3]+vy*c2]);} // 떨어져 나간 모서리
        else p.push([a[2],a[3]]);
      }
      if(out)p.forEach(function(v){if(v[0]<out[0]+3)v[0]=out[0]-9;if(v[0]>out[1]-3)v[0]=out[1]+9;if(v[1]>out[2]-3)v[1]=out[2]+9;});
      loops.push(p);
    });
    return loops;
  }
  function ring(c,loops,dx,dy){c.beginPath();loops.forEach(function(p){p.forEach(function(v,i){c[i?'lineTo':'moveTo'](v[0]+dx,v[1]+dy);});c.closePath();});}
  /* 돌 한 덩이의 겉: 윤곽 안을 돌 겉면으로 채우고 빛과 그늘을 준다. 같은 윤곽을 비껴 그으면 왼쪽 위에는 빛이, 오른쪽 아래에는 그늘이 모서리를 따라 남는다.
     o={seed 겉면의 어디를 쓸지, pale 옅게, bevel 모서리 폭 배율} */
  function slab(c,loops,o){
    var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,x,y,seed=o.seed||1,ox=noise(seed)*STONE_W*.5,oy=noise(seed*3+2)*STONE_W*.5,z=o.bevel||1;
    loops.forEach(function(p){p.forEach(function(v){x0=Math.min(x0,v[0]);y0=Math.min(y0,v[1]);x1=Math.max(x1,v[0]);y1=Math.max(y1,v[1]);});});
    c.save();ring(c,loops,0,0);c.clip();c.globalAlpha=1;
    for(y=0;y*STONE_W-oy<y1-y0;y++)for(x=0;x*STONE_W-ox<x1-x0;x++){c.save();c.translate(x0-ox+(x+(x&1))*STONE_W,y0-oy+(y+(y&1))*STONE_W);c.scale(x&1?-1:1,y&1?-1:1);c.drawImage(face,0,0,STONE_W,STONE_W);c.restore();} // 뒤집어 이어 붙인다
    if(o.pale){c.globalAlpha=o.pale;c.fillStyle='#8f857a';c.fillRect(x0,y0,x1-x0,y1-y0);}
    /* 모서리는 물감을 뿜은 듯한 그러데이션이 아니라 칼자국으로 깎는다(1-3, 28차 심사 미술 "네모 조각의 재질이 사진·3D"): 왼쪽 위를 보는 변에서는 종이빛 칼자국이, 오른쪽 아래 변에서는 먹 칼자국이 안으로 빗겨 들어온다 */
    [6.4,3.4].forEach(function(w,i){w*=z;ring(c,loops,w*.46,w*.54);c.strokeStyle=PAPER;c.globalAlpha=.1+.05*i;c.lineWidth=w;c.stroke();ring(c,loops,-w*.6,-w*.72);c.strokeStyle='#120f0d';c.globalAlpha=.24+.06*i;c.lineWidth=w*1.4;c.stroke();});
    loops.forEach(function(p){hatch(c,p,z,seed);});
    ring(c,loops,1.7*z,1.9*z);c.strokeStyle=PAPER;c.globalAlpha=.5;c.lineWidth=1.3*z;c.stroke();c.restore();
  }
  function hatch(c,p,z,seed){
    for(var i=0,n=0;i<p.length;i++){
      var a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1)continue;dx/=L;dy/=L;
      var nx=-dy,ny=dx,lit=nx*.62+ny*.78,t; // 안쪽을 보는 쪽(윤곽은 시계 방향으로 돈다)
      for(t=.6;t<L;t+=1.9*z){n++;
        var r=noise(seed*7+n*1.37),k=noise(seed+n*3.1),len=(lit>0?4.5:6.5)*z*(.45+1.1*r)*Math.min(1,.35+Math.abs(lit)),w=(.45+.9*k)*z,x=a[0]+dx*t,y=a[1]+dy*t,ex=x+(nx*.86+.5*dx)*len,ey=y+(ny*.86+.5*dy)*len;
        c.globalAlpha=lit>0?.5:.62;c.fillStyle=lit>0?PAPER:'#120f0d';c.beginPath();c.moveTo(x-dx*w,y-dy*w);c.lineTo(x+dx*w,y+dy*w);c.lineTo(ex,ey);c.closePath();c.fill();}
    }
  }
  function rock(c,cells,C,o){
    var loops=rough(cells,C,o.out);c.lineJoin='round';c.lineCap='round';
    ring(c,loops,0,0);c.strokeStyle=PAPER;c.globalAlpha=.95;c.lineWidth=5.2;c.stroke();slab(c,loops,o);
    ring(c,loops,0,0);c.globalAlpha=1;c.strokeStyle=STONE_EDGE;c.lineWidth=2.2;c.stroke();
  }
  // 쌓인 돌: 더미의 모양이 바뀔 때만 다시 굽는다. o={scale 화면 배율, width, bottom}
  var pile={key:'',cv:null};
  function stones(c,B,cells,C,o){
    if(!cells.length)return;
    if(o&&stoneReady()&&root.document){
      var S=o.scale||2,top=1e9,key=S+'|';cells.forEach(function(q){top=Math.min(top,q[1]);key+=q[0]+','+q[1]+';';});top-=8;
      if(pile.key!==key){
        var cv=pile.cv=pile.cv||root.document.createElement('canvas'),g;cv.width=Math.ceil(o.width*S);cv.height=Math.ceil((Math.min(o.bottom,H+12)-top)*S);g=cv.getContext('2d');
        if(g){g.setTransform(S,0,0,S,0,-top*S);inked(g,function(){rock(g,cells.map(function(q){var x=q[0],y=q[1],has=function(dx,dy){return cells.some(function(z){return Math.abs(z[0]-x-dx)<1&&Math.abs(z[1]-y-dy)<1;});};return [x,y,has(-C,0),has(C,0),has(0,-C),has(0,C)];}),C,{seed:4,out:[0,o.width,o.bottom]});});pile.key=key;pile.top=top;}
      }
      if(pile.key===key){inked(c,function(){c.globalAlpha=1;c.drawImage(pile.cv,0,pile.top,o.width,pile.cv.height/S);});return;}
    }
    inked(c,function(){ // 돌 겉면을 아직 못 받았을 때: 세로 평붓으로 칠한 한 덩어리
      c.lineJoin='round';c.lineCap='round';outline(c,cells,C,0);c.strokeStyle=PAPER;c.globalAlpha=.9;c.lineWidth=6;c.stroke();
      c.beginPath();cells.forEach(function(q){c.rect(q[0]-.3,q[1]-.3,C+.6,C+.6);});c.globalAlpha=.97;c.fillStyle='#57504b';c.fill();
      c.save();c.clip();cells.forEach(function(q,i){c.globalAlpha=.74;B.put(c,'ink','flat',i,q[0]-2,q[1]-3,C+4,C*1.25);if(i%3===0){c.globalAlpha=.24;B.put(c,'paper','flat',i+1,q[0]+C*.2,q[1]+2,C*.34,C*.7);}});c.restore();
      outline(c,cells,C,1.6);c.globalAlpha=1;B.stroke(c,'ink',4.2);
    });
  }
  // 떨어지는 조각: 쌓일 돌과 같은 재질이되 더 짙다. 구워 두는 그림이라 칸 자리로만 정해지는 무늬를 쓴다. 돌 겉면이 왔으면 true(이제 구운 그림을 남겨도 된다).
  function block(c,B,cells,C){
    if(stoneReady()){inked(c,function(){rock(c,cells,C,{pale:.3,seed:cells.length+cells.reduce(function(n,q){return n+q[0]*.13+q[1]*.07;},0)});});return true;} // 속은 잿빛으로 눌러 탄(먹빛)과 명도를 가른다: 셋이 다 검어 무엇이 탄인지 늦게 읽혔다(1-2 18차 심사 미술·구도). 흑백은 그대로다

    inked(c,function(){
      c.lineJoin='round';c.lineCap='round';outline(c,cells,C,0);c.strokeStyle=PAPER;c.globalAlpha=.95;c.lineWidth=5.4;c.stroke();
      c.beginPath();cells.forEach(function(q){c.rect(q[0]-.3,q[1]-.3,C+.6,C+.6);});c.globalAlpha=1;c.fillStyle='#37302f';c.fill();
      c.save();c.clip();cells.forEach(function(q,i){c.globalAlpha=.9;B.put(c,'ink','flat',i,q[0]-2,q[1]-3,C+4,C*1.2);c.globalAlpha=.4;B.put(c,'paper','flat',i+1,q[0]+C*(.12+.1*(i%3)),q[1]+(q[4]?-2:3),C*.3,C*(q[4]?1.1:.86));});c.restore();
      outline(c,cells,C,1.7);c.globalAlpha=1;B.stroke(c,'ink',4);
    });
    return false;
  }
  var baked={}; // 돌담과 새긴 인장: 크기마다 한 번만 굽는다
  function bake(key,w,h,fn,room){
    var hit=baked[key],pad=room||6,S=2,cv,g;if(hit)return hit;if(typeof root.document==='undefined')return null;
    cv=root.document.createElement('canvas');cv.width=Math.ceil((w+pad*2)*S);cv.height=Math.ceil((h+pad*2)*S);g=cv.getContext('2d');if(!g)return null;
    g.scale(S,S);g.translate(pad,pad);inked(g,function(){fn(g);});
    return baked[key]={image:cv,w:w+pad*2,h:h+pad*2,pad:pad};
  }
  function noise(n){var v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v);}
  // 엇갈려 쌓은 돌담 한 조각: 돌마다 모서리가 닳았고, 뜯겨 나온 가장자리는 돌 모양대로 들쭉날쭉하다.
  function masonry(g,w,h,row,rh){
    var bricks=[],i,k,n=0;
    for(i=0;i<row;i++){
      var cut=[0],at=(i%2?.3:.52)*w*.62;while(at<w-12){cut.push(at);at+=w*(.36+.16*noise(i*7+cut.length));}cut.push(w);
      for(k=0;k<cut.length-1;k++,n++){
        var x0=k?cut[k]+1:3*noise(n+1),x1=k<cut.length-2?cut[k+1]-1:w-3*noise(n+2),y0=i?i*rh+1:3.4*noise(n+4),y1=i<row-1?(i+1)*rh-1:h-3.4*noise(n+6),u=1.5+3*noise(n*3+1),m=1.5+3.5*noise(n*5+2),q=1+2.5*noise(n*7+4),X=x0+(x1-x0)*.5,Y=y0+(y1-y0)*.55;
        bricks.push([[x0+u,y0],[X,y0+noise(n)*1.2],[x1-m,y0],[x1,y0+m],[x1-noise(n+3),Y],[x1,y1-q],[x1-q,y1],[X,y1-noise(n+5)*1.2],[x0+m*.8,y1],[x0,y1-u]]);
      }
    }
    g.lineJoin='round';ring(g,bricks,0,0);g.globalAlpha=.95;g.strokeStyle=PAPER;g.lineWidth=7.6;g.stroke();g.globalAlpha=1;g.strokeStyle=g.fillStyle=STONE_EDGE;g.lineWidth=3.4;g.stroke();g.fill();g.fillRect(5,5,w-10,h-10); // 한지 테, 돌 사이 어두운 틈
    bricks.forEach(function(b,j){slab(g,[b],{seed:j*1.7+3,bevel:.62,pale:.16*noise(j*11)});});
  }
  /* 떨어지는 성벽 조각: 엇갈려 쌓은 돌. 돌마다 붓결과 짙기가 다르고 위쪽 모서리에 마른 붓이 스친 빛이 남는다. */
  function wall(c,B,x,y,w,h){
    var real=stoneReady(),p=bake((real?'돌담':'wall')+Math.round(w)+'x'+Math.round(h),w,h,function(g){
      var row=Math.max(3,Math.round(h/24)),rh=h/row,i,n=0;if(real){masonry(g,w,h,row,rh);return;}
      g.fillStyle=PAPER;g.globalAlpha=.95;g.fillRect(-2.6,-2.6,w+5.2,h+5.2);g.globalAlpha=1;g.fillStyle='#1b1719';g.fillRect(0,0,w,h);
      g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
      for(i=0;i<row;i++){
        var cut=[0],at=(i%2?.3:.52)*w*.62;while(at<w-12){cut.push(at);at+=w*(.36+.16*noise(i*7+cut.length));}cut.push(w);
        for(var k=0;k<cut.length-1;k++,n++){
          var sx=cut[k]+1,sy=i*rh+1,sw=cut[k+1]-cut[k]-2,sh=rh-2,v=noise(n*3+1);
          g.globalAlpha=1;g.fillStyle=v<.34?'#4b4441':v<.7?'#3d3635':'#59514b';g.fillRect(sx,sy,sw,sh);
          g.save();g.beginPath();g.rect(sx,sy,sw,sh);g.clip();
          g.globalAlpha=.5+.3*v;B.put(g,'ink','flat',n,sx-2,sy-4,sw*.62,sh+10);g.globalAlpha=.26;B.put(g,'paper','flat',n+1,sx+sw*(.3+.3*v),sy-3,sw*.5,sh+8);
          g.globalAlpha=.6;g.translate(sx,sy+1.6);g.transform(0,1,1,0,0,0);B.put(g,'paper','flat',n,-1.4,0,2.8,sw);g.restore(); // 위쪽 모서리의 빛
          if(v>.72){g.globalAlpha=1;g.fillStyle='#1b1719';g.beginPath();var ex=v>.86?sx+sw:sx,d=v>.86?-1:1;g.moveTo(ex,sy+sh+1);g.lineTo(ex+d*(5+5*v),sy+sh+1);g.lineTo(ex+d*2,sy+sh-4);g.lineTo(ex,sy+sh-7);g.closePath();g.fill();} // 이 빠진 모서리
        }
      }
      g.restore();g.beginPath();g.rect(1.2,1.2,w-2.4,h-2.4);g.globalAlpha=1;B.stroke(g,'ink',3.6);
    });
    if(p)c.drawImage(p.image,x-p.pad,y-p.pad,p.w,p.h);return !!p;
  }
  /* 새긴 인장: 꽉 찬 바탕에서 글자를 파낸다(백문인). 파낸 자리로 밑이 비친다. tone 은 'ink'|'paper'. o={font,tone,rot,alpha} */
  function carved(c,x,y,size,char,o){
    var tone=o.tone==='paper'?PAPER:INK,p=bake('carved'+char+Math.round(size)+tone,size,size,function(g){
      var S=size,i,u,e,v,r;g.fillStyle=tone;g.fillRect(0,0,S,S);g.globalCompositeOperation='destination-out';
      g.lineWidth=S*.035;g.strokeStyle='#000';g.strokeRect(S*.085,S*.085,S*.83,S*.83);
      g.font='900 '+(S*.66).toFixed(1)+'px '+(o.font||'serif');g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText(char,S/2,S*.53);
      for(i=0;i<34;i++){u=noise(i+3);e=i%4;v=u*S;r=S*(.012+.03*noise(i*5+1));g.beginPath();g.arc(e<2?v:e===2?0:S,e===0?0:e===1?S:v,r,0,TAU);g.fill();} // 닳은 가장자리
      for(i=0;i<26;i++){g.globalAlpha=.35+.4*noise(i*11);g.beginPath();g.arc(noise(i*17+2)*S,noise(i*23+5)*S,S*(.006+.014*noise(i*7)),0,TAU);g.fill();} // 먹이 덜 묻은 자리
    });
    if(!p)return false;c.save();if(o.alpha!=null)c.globalAlpha*=o.alpha;c.translate(x,y);if(o.rot)c.rotate(o.rot);c.drawImage(p.image,-p.w/2,-p.h/2,p.w,p.h);c.restore();return true;
  }
  /* 가장 먼저 닿을 조각의 착지 자리(테트리스는 흑백, 사용자 11-15). 속을 비운 붓 테두리다: 속까지 채우면 이미 쌓인 돌로 읽혔다(12-25 심사).
     바깥에서 한 겹이 더 조여 들어 제자리에 포개지는 순간이 착지다. near 는 0(멀다)..1(닿기 직전). */
  function landing(c,B,cells,C,near){
    var x=1e9,y=1e9,w=0,h=0,rel;cells.forEach(function(q){x=Math.min(x,q[0]);y=Math.min(y,q[1]);});
    rel=cells.map(function(q){w=Math.max(w,q[0]-x+C);h=Math.max(h,q[1]-y+C);return [q[0]-x,q[1]-y,q[2],q[3],q[4],q[5]];});
    near=near===undefined?1:clamp(near);
    function frame(g,fill){
      var loops=rough(rel,C);g.lineJoin='round';function trace(){ring(g,loops,0,0);}
      if(fill){trace();g.save();g.clip();rel.forEach(function(q,i){g.globalAlpha=.5;B.put(g,'ink','flat',i,q[0]-1,q[1]-3,C+2,C*1.3);});g.restore();return;}
      [[9,.16],[5.4,.62]].forEach(function(v){trace();g.strokeStyle=PAPER;g.globalAlpha=v[1];g.lineWidth=v[0];g.stroke();}); // 어두운 바닥에서도 테가 읽히게
      trace();g.globalAlpha=1;B.stroke(g,'ink',2.4);
    }
    var id=rel.map(function(q){return q[0]+','+q[1];}).join(';')+(B.ready&&B.ready()?'':'?');
    function lay(fill,alpha,grow){
      var p=bake('자리'+fill+id,w,h,function(g){frame(g,fill);},16);c.save();c.translate(x+w/2,y+h/2);c.scale(1+grow/w,1+grow/h);c.globalAlpha=alpha;
      if(p)c.drawImage(p.image,-w/2-p.pad,-h/2-p.pad,p.w,p.h);else{c.translate(-w/2,-h/2);frame(c,fill);}
      c.restore();
    }
    inked(c,function(){if(near>.45)lay(true,.55*(near-.45)/.55,0);lay(false,.95,0);if(near<.94)lay(false,.2+.6*near,34*(1-near));});
  }
  /* 터지는 자리(둥근 판정): 붓을 힘껏 내리찍은 먹. 판정 원 안은 새까맣고 끝은 마른 붓털로 갈라진다. 한 겹만 찍으면 고른 잿빛 원판이라 뚫린 구멍처럼 보였다(12-25 심사).
     o={seed, alpha, left 판정이 남은 몫 1..0(붓털이 말라 간다), after 판정이 끝난 뒤의 자국} */
  function blast(c,B,x,y,r,o){
    var F=root.HapilInkFx,seed=o.seed|0,a=o.alpha===undefined?1:o.alpha,left=clamp(o.left===undefined?1:o.left),fx=!!(F&&F.finishReady&&F.finishReady());
    if(o.after){if(fx)F.bloom(c,x,y,r*2.7,{rot:seed,dry:1,alpha:a});B.disc(c,x,y,r*.9,{alpha:a*.5,seed:seed,spin:seed});return;}
    if(fx)F.bloom(c,x,y,r*3.3,{rot:seed,tone:PAPER,alpha:.7*a}); // 붓털에도 한지 테
    B.disc(c,x,y,r+3.2,{tone:'paper',alpha:.85*a,seed:seed,spin:seed});
    if(fx)F.bloom(c,x,y,r*3.15,{rot:seed,dry:.75*(1-left),alpha:a});
    B.disc(c,x,y,r,{alpha:a,seed:seed,spin:seed});B.disc(c,x,y,r*.88,{alpha:a,seed:seed+1,spin:seed+2});B.disc(c,x,y,r*.6,{alpha:.8*a,seed:seed+2,spin:seed+4});
    if(fx)F.bloom(c,x,y,r*2.3,{rot:seed+2.4,dry:1,tone:PAPER,alpha:.13*a}); // 한가운데서 밖으로 뻗은 마른 결
  }
  // 아래에서 올라올 몹: 바닥에 스민 인주 얼룩과 위로 밀어 올리는 두 획.
  function mobWarn(c,B,w){
    var a=Math.min(1,w.age/8),go=w.age%16,k;
    inked(c,function(){c.globalAlpha=a;B.disc(c,w.x,H+4,30+4*Math.sin(w.age*.3),{tone:'red',alpha:.62,seed:1});for(k=0;k<2;k++)B.tip(c,w.x,H-30-go-k*17,0,-1,15,4.4,{tone:'red',alpha:.95-.3*k,under:.8,seed:k});});
  }
  // 한곳에서 다른 곳으로 이어지는 예고 획과 화살촉(보스가 옮겨 갈 길 등).
  function path(c,B,x0,y0,x1,y1,o){
    var L=Math.hypot(x1-x0,y1-y0);if(L<10)return;var tone=o.tone||'red',f=o.reveal===undefined?1:clamp(o.reveal);
    inked(c,function(){c.globalAlpha=o.alpha===undefined?1:o.alpha;B.seg(c,x0,y0,x1,y1,o.width*.8,{tone:tone,broken:true,alpha:.55,under:.5});if(f>0)B.seg(c,x0,y0,x0+(x1-x0)*f,y0+(y1-y0)*f,o.width,{tone:tone,alpha:.95,under:.5});
      if(o.tip)B.tip(c,x1,y1,(x1-x0)/L,(y1-y0)/L,o.tip,o.width*1.25,{tone:tone,under:.6});});
  }
  // 졸개가 빨려 드는 먹 소용돌이.
  function swirl(c,B,x,y,g,spin){
    inked(c,function(){B.disc(c,x,y,10+26*g,{alpha:.25+.5*g,spin:-spin*.7});for(var k=0;k<3;k++){var a=spin+k*2.1;B.sweep(c,x,y,(50-12*k)*(1-g*.62),5.5+3*g,a,a+2.7,{alpha:(.75-.17*k)*g,seed:k,dry:16});}});
  }
  /* 늪에서 솟는 손(3스테이지 뿔악마). 사용자의 스토리월드 원화를 먹으로 구운 그림: tools/build-story-ink-v43.py
     (x,y)=손목이 잠긴 자리, high=다 솟았을 때의 키, o={rise 솟은 만큼 0..1, alpha, flip, lean} */
  var HANDS=[[0,0,232,248],[232,0,243,386],[475,0,204,222]],grasp=null;
  function hands(){if(grasp||!root.Image)return;grasp=new root.Image();grasp.decoding='async';grasp.src='media/arcade-v43-ink/swamp-hands.webp?v=20261224';}
  function hand(c,n,x,y,high,o){
    hands();if(!grasp||!grasp.naturalWidth)return false;
    var b=HANDS[n%3],up=clamp(o.rise===undefined?1:o.rise),k=high/b[3];if(up<.04)return true;
    c.save();c.translate(x,y);c.rotate(o.lean||0);c.scale(o.flip?-k:k,k);c.globalAlpha*=o.alpha===undefined?1:o.alpha;
    c.drawImage(grasp,b[0],b[1],b[2],b[3]*up,-b[2]/2,-b[3]*up,b[2],b[3]*up);c.restore();return true;
  }
  return {hands:hands,hand:hand,stoneReady:stoneReady,riserWarn:riserWarn,riserRoad:riserRoad,seal:seal,wall:wall,carved:carved,cannon:cannon,emblem:emblem,weapon:weapon,hill:hill,crest:crest,rockRoot:rockRoot,footing:footing,stones:stones,block:block,landing:landing,blast:blast,mobWarn:mobWarn,path:path,swirl:swirl};
});
