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

  /* 솟을 자리: 지나갈 길의 폭을 인주 붓이 오는 쪽부터 물들이고, 다다를 자리에 그 그림이 옅게 비친다.
     r=엔진의 솟는 그림, o={warn:예고 틱, wide:반폭, art:구운 그림, duck:보스 앞 옅기} */
  function riserWarn(c,B,r,o){
    var t=clamp(r.age/o.warn),dir=r.dir||'up',w=o.wide,a=Math.min(1,r.age/8)*(o.duck===undefined?1:o.duck),art=o.art,go=r.age*1.1%26,k;
    inked(c,function(){
      if(dir==='spit'){
        var v=Math.hypot(r.vx,r.vy)||1,ux=r.vx/v,uy=r.vy/v,L=760;
        c.globalAlpha=a;B.seg(c,r.x+ux*18,r.y+uy*18,r.x+ux*L,r.y+uy*L,1.8,{tone:'red',broken:true,alpha:.5,under:.45,seed:3});
        B.seg(c,r.x+ux*18,r.y+uy*18,r.x+ux*(18+L*t),r.y+uy*(18+L*t),2.6,{tone:'red',alpha:.5+.4*t,under:.45});
        B.tip(c,r.x+ux*(r.size+30+go),r.y+uy*(r.size+30+go),ux,uy,13,3.2,{tone:'red',alpha:.9,under:.6});
        if(art){var q=.25+.55*t;c.globalAlpha=a*(.45+.5*t);c.globalCompositeOperation='multiply';c.drawImage(art.image,r.x-art.half*q,r.y-art.half*q,art.half*2*q,art.half*2*q);}
        return;
      }
      var side=dir==='left'||dir==='right',from=dir==='up'?H:dir==='down'?0:dir==='left'?0:W,to=dir==='up'?r.apex-r.size*.8:dir==='down'?H:dir==='left'?r.ax+r.size*.8:r.ax-r.size*.8,s=to<from?-1:1,at=from+(to-from)*t;
      var x0=side?Math.min(from,to):r.x-w,x1=side?Math.max(from,to):r.x+w,y0=side?r.y-w:Math.min(from,to),y1=side?r.y+w:Math.max(from,to);
      c.globalAlpha=a;
      B.lane(c,x0,y0,x1,y1,{along:side?'x':'y',t:t,from:s,seed:2,brush:62});
      if(art){ // 무엇이 어디에 설지: 다다를 자리(내려오는 것은 들어오는 자리)에 그림이 비친다
        var gx=side?r.ax:r.x,gy=dir==='down'?r.size*.9:side?r.y:r.apex;
        c.globalAlpha=a*(.12+.26*t);c.globalCompositeOperation='multiply';c.drawImage(art.image,gx-art.half,gy-art.half,art.half*2,art.half*2);c.globalCompositeOperation='source-over';c.globalAlpha=a;
      }
      for(k=0;k<2;k++){var p=from+s*(34+go+k*18);if(side)B.tip(c,p,r.y,s,0,14,4,{tone:'red',alpha:.95-.3*k,under:.7,seed:k});else B.tip(c,r.x,p,0,s,14,4,{tone:'red',alpha:.95-.3*k,under:.7,seed:k});}
      if(Math.abs(at-from)>8){if(side)B.seg(c,at,r.y-w,at,r.y+w,3,{tone:'red',alpha:.75,under:0});else B.seg(c,r.x-w,at,r.x+w,at,3,{tone:'red',alpha:.75,under:0});}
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

  /* 솟은 지형: 능선에서 비탈을 타고 흘러내리는 긴 붓결(피마준)로 바위 결을 낸다. 붓결의 자리와 길이는 칸으로만 정해져 솟는 동안에도 능선에 붙어 있다.
     밑동은 안개에 잠기듯 옅어지고, 능선은 밟을 수 있는 경계라 한지 테와 짙은 획으로 또렷하게. */
  function hill(c,B,F,o){
    var C=o.cell,N=o.cols,p=[],top=0,i,k,h;
    for(i=0;i<N;i++){h=F.hill[i];top=Math.max(top,h);p.push([(i+.5)*C,H-h+(h>4?((i*37)%7-3)*1.6:0),h]);}
    if(top<.5)return;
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
  // 쌓인 돌: 이음매 없는 한 덩어리를 세로 평붓으로 칠하고 바깥 윤곽에만 먹이 고인다.
  function stones(c,B,cells,C){
    if(!cells.length)return;
    inked(c,function(){
      c.lineJoin='round';c.lineCap='round';outline(c,cells,C,0);c.strokeStyle=PAPER;c.globalAlpha=.9;c.lineWidth=6;c.stroke();
      c.beginPath();cells.forEach(function(q){c.rect(q[0]-.3,q[1]-.3,C+.6,C+.6);});c.globalAlpha=.97;c.fillStyle='#57504b';c.fill();
      c.save();c.clip();cells.forEach(function(q,i){c.globalAlpha=.74;B.put(c,'ink','flat',i,q[0]-2,q[1]-3,C+4,C*1.25);if(i%3===0){c.globalAlpha=.24;B.put(c,'paper','flat',i+1,q[0]+C*.2,q[1]+2,C*.34,C*.7);}});c.restore();
      outline(c,cells,C,1.6);c.globalAlpha=1;B.stroke(c,'ink',4.2);
    });
  }
  /* 떨어지는 조각: 바닥에 쌓일 돌과 같은 재질이되 훨씬 짙다. 칸 이음매 없이 한 덩어리로 칠하고, 위쪽에 마른 붓이 스친 빛, 모서리에 이 빠진 자국을 남긴다.
     구워 두는 그림이라 칸 자리로만 정해지는 무늬를 쓴다. */
  function block(c,B,cells,C){
    inked(c,function(){
      c.lineJoin='round';c.lineCap='round';outline(c,cells,C,0);c.strokeStyle=PAPER;c.globalAlpha=.95;c.lineWidth=5.4;c.stroke();
      c.beginPath();cells.forEach(function(q){c.rect(q[0]-.3,q[1]-.3,C+.6,C+.6);});c.globalAlpha=1;c.fillStyle='#37302f';c.fill();
      c.save();c.clip();
      cells.forEach(function(q,i){
        c.globalAlpha=.9;B.put(c,'ink','flat',i,q[0]-2,q[1]-3,C+4,C*1.2);
        c.globalAlpha=.4;B.put(c,'paper','flat',i+1,q[0]+C*(.12+.1*(i%3)),q[1]+(q[4]?-2:3),C*.3,C*(q[4]?1.1:.86));
        if(!q[4]){c.save();c.globalAlpha=.55;c.translate(q[0],q[1]+4.2);c.transform(0,1,1,0,0,0);B.put(c,'paper','flat',i,-2.2,0,4.4,C);c.restore();}
      });
      c.restore();
      outline(c,cells,C,1.7);c.globalAlpha=1;B.stroke(c,'ink',4);
      c.fillStyle=PAPER;c.globalAlpha=.9;cells.forEach(function(q,i){var k=(i*7+cells.length*3)%4; // 이 빠진 모서리
        if(!q[4]&&!q[k&1?3:2]){var x=q[0]+(k&1?C:0),s=k&1?-1:1;c.beginPath();c.moveTo(x-s,q[1]-1);c.lineTo(x+s*(5+k),q[1]-1);c.lineTo(x+s*2.4,q[1]+2.6);c.lineTo(x-s,q[1]+6+k);c.closePath();c.fill();}});
    });
  }
  var baked={}; // 돌담과 새긴 인장: 크기마다 한 번만 굽는다
  function bake(key,w,h,fn){
    var hit=baked[key],pad=6,S=2,cv,g;if(hit)return hit;if(typeof root.document==='undefined')return null;
    cv=root.document.createElement('canvas');cv.width=Math.ceil((w+pad*2)*S);cv.height=Math.ceil((h+pad*2)*S);g=cv.getContext('2d');if(!g)return null;
    g.scale(S,S);g.translate(pad,pad);inked(g,function(){fn(g);});
    return baked[key]={image:cv,w:w+pad*2,h:h+pad*2,pad:pad};
  }
  function noise(n){var v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v);}
  /* 떨어지는 성벽 조각: 엇갈려 쌓은 돌. 돌마다 붓결과 짙기가 다르고 위쪽 모서리에 마른 붓이 스친 빛이 남는다. */
  function wall(c,B,x,y,w,h){
    var p=bake('wall'+Math.round(w)+'x'+Math.round(h),w,h,function(g){
      var row=Math.max(3,Math.round(h/24)),rh=h/row,i,n=0;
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
  // 가장 먼저 닿을 조각의 착지 자리: 떨어질 돌의 그림자처럼 옅은 먹 번짐과 붓으로 한 번 두른 윤곽(테트리스는 흑백, 사용자 11-15).
  function landing(c,B,cells,C){
    inked(c,function(){
      c.lineJoin='round';c.lineCap='round';outline(c,cells,C,1.6);c.strokeStyle=PAPER;c.globalAlpha=.55;c.lineWidth=6.4;c.stroke();
      c.save();c.beginPath();cells.forEach(function(q){c.rect(q[0],q[1],C,C);});c.clip();
      c.globalAlpha=.2;c.fillStyle=B.pattern(c,'ink','wash')||INK;cells.forEach(function(q){c.fillRect(q[0],q[1],C,C);});
      cells.forEach(function(q,i){c.globalAlpha=.24;B.put(c,'ink','flat',i,q[0]-1,q[1]-3,C+2,C*1.3);});
      c.restore();outline(c,cells,C,1.6);c.globalAlpha=.78;B.stroke(c,'ink',3);
    });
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
  return {hands:hands,hand:hand,riserWarn:riserWarn,seal:seal,wall:wall,carved:carved,cannon:cannon,emblem:emblem,weapon:weapon,hill:hill,stones:stones,block:block,landing:landing,mobWarn:mobWarn,path:path,swirl:swirl};
});
