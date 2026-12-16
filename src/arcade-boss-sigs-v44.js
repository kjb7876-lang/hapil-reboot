/* 합일 v44 · 보스 고유 대응(시그니처) 공통 틀.
 * 보스마다 한 가지 '읽고 움직이는' 동작을 준다. 한 시그니처는 획(stroke) 목록이고
 * 획 하나는 예고(warn) 뒤 판정(active)이 켜지는 도형이다. 그림과 판정은 같은 도형 함수를 쓴다.
 * 빈 화면에서만 시작한다(이미 예고된 탄·바닥을 지우지 않는다). 독자 시계·난수·DOM·저장 없음. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossSigsV44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var W=360,H=640,TAU=Math.PI*2,EXCLUSIVE='sig',DRAIN=600,GRACE=8,LIGHT_AFTER=70,LIGHT_BULLETS=10;
  var DEFS=Object.create(null);
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function define(stage,actor,def){def.stage=stage;def.actor=actor;DEFS[stage]=def;return def;}
  function defOf(s){
    var d=DEFS[s.stageIndex];
    return d&&s.bossV44&&s.entranceAll&&!s.spellOnly&&s.stage==='card'&&s.boss&&s.boss.present&&!s.boss.mid&&s.boss.actor===d.actor?d:null;
  }
  // 획 만들기 도구. 난도(lv 0·1·2)와 모바일(compact)에 따라 예고 길이만 달라진다.
  function kit(lv,compact){
    var scale=[1,.93,.86][lv]*(compact?1.18:1);
    return {lv:lv,compact:compact,w:function(n){return Math.ceil(n*scale);},pick:function(a){return a[lv];},
      rect:function(t0,warn,active,x0,y0,x1,y1,o){return add({kind:'rect',t0:t0,warn:warn,active:active,x0:x0,y0:y0,x1:x1,y1:y1,vx:0,vy:0},o);},
      disc:function(t0,warn,active,x,y,r,o){return add({kind:'disc',t0:t0,warn:warn,active:active,x:x,y:y,r:r,dr:0},o);},
      safe:function(t0,warn,active,x,y,r,o){return add({kind:'safe',t0:t0,warn:warn,active:active,x:x,y:y,r:r,vx:0,vy:0},o);},
      bar:function(t0,warn,active,x0,y0,x1,y1,w,o){return add({kind:'bar',t0:t0,warn:warn,active:active,x0:x0,y0:y0,x1:x1,y1:y1,w:w,om:0,px:0,py:0},o);},
      ring:function(t0,warn,active,x,y,r,w,dr,gap,half,o){return add({kind:'ring',t0:t0,warn:warn,active:active,x:x,y:y,r:r,w:w,dr:dr,gap:gap,half:half},o);},
      hold:function(t0,warn,active,o){return add({kind:'hold',t0:t0,warn:warn,active:active},o);}};
  }
  function add(st,o){if(o)for(var k in o)st[k]=o[k];return st;}
  function total(strokes){var t=0;for(var i=0;i<strokes.length;i++)t=Math.max(t,strokes[i].t0+strokes[i].warn+strokes[i].active);return t;}
  function build(def,p,lv,compact,act,round){
    var strokes=def.build({x:clamp(p.x,8,W-8),y:clamp(p.y,40,H-14)},kit(lv,compact),act||0,round||0);
    return {phase:'run',age:0,strokes:strokes,total:total(strokes)+14,idle:0,stage:def.stage};
  }
  // 획의 지금 상태: 0 아직, 1 예고, 2 판정, 3 끝.
  function stateOf(st,T){var l=T-st.t0;return l<0?0:l<st.warn?1:l<st.warn+st.active?2:3;}
  // 판정 순간(k틱째)의 실제 도형. 그림도 이 값을 쓴다.
  function rectAt(st,k){var dx=st.vx*k,dy=st.vy*k;return [st.x0+dx,st.y0+dy,st.x1+dx,st.y1+dy];}
  function barAt(st,k){
    if(!st.om)return [st.x0,st.y0,st.x1,st.y1];
    var a=st.om*k,c=Math.cos(a),n=Math.sin(a),ax=st.x0-st.px,ay=st.y0-st.py,bx=st.x1-st.px,by=st.y1-st.py;
    return [st.px+ax*c-ay*n,st.py+ax*n+ay*c,st.px+bx*c-by*n,st.py+bx*n+by*c];
  }
  function segDist(x,y,l){
    var dx=l[2]-l[0],dy=l[3]-l[1],u=clamp(((x-l[0])*dx+(y-l[1])*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-l[0]-u*dx,y-l[1]-u*dy);
  }
  function angleGap(a,b){var d=Math.abs(a-b)%TAU;return d>Math.PI?TAU-d:d;}
  // 도형까지 여유(음수면 닿음). hold 는 여기서 다루지 않는다.
  function margin(st,k,x,y,pr){
    if(st.kind==='rect'){
      var r=rectAt(st,k),dx=x-clamp(x,r[0],r[2]),dy=y-clamp(y,r[1],r[3]);
      return Math.hypot(dx,dy)-pr;
    }
    if(st.kind==='disc')return Math.hypot(x-st.x-(st.vx||0)*k,y-st.y-(st.vy||0)*k)-(st.r+st.dr*k)-pr;
    if(st.kind==='safe')return st.r-pr-Math.hypot(x-st.x-st.vx*k,y-st.y-st.vy*k);
    if(st.kind==='bar')return segDist(x,y,barAt(st,k))-st.w/2-pr;
    if(st.kind==='ring'){
      var d=Math.hypot(x-st.x,y-st.y),R=st.r+st.dr*k,band=Math.abs(d-R)-st.w/2-pr;
      if(band>0)return band;
      // 열린 쐐기 안쪽이면 안전. 쐐기 가장자리는 피격점 반지름만큼 좁게 본다.
      var open=st.half-pr/Math.max(1,d)-angleGap(Math.atan2(y-st.y,x-st.x),st.gap);
      return open>0?open*d:band;
    }
    return Infinity;
  }
  function danger(q,T,x,y,pr){
    for(var i=0;i<q.strokes.length;i++){
      var st=q.strokes[i];
      if(st.kind!=='hold'&&!st.fake&&stateOf(st,T)===2&&margin(st,T-st.t0-st.warn,x,y,pr)<=0)return true;
    }
    return false;
  }
  // 정지 명령이 판정 중인가(유예 GRACE 틱 뒤부터 움직이면 맞는다).
  function holding(q,T){
    for(var i=0;i<q.strokes.length;i++){var st=q.strokes[i];if(st.kind==='hold'&&stateOf(st,T)===2)return st;}
    return null;
  }
  function stop(g,cool){g.sig=null;if(g.exclusive===EXCLUSIVE)g.exclusive='';if(cool)g.nextSig=g.clock+cool;}
  function fieldClear(s,c,age){
    // 빈 화면이 원칙. 다만 떠나는 탄 몇 발만 남았으면 예고를 겹쳐 시작해 보스가 멍하니 서 있는 시간을 줄인다.
    return (!c.busy||age>=LIGHT_AFTER&&c.light&&c.bullets<=LIGHT_BULLETS)&&!c.special&&!(s.risers||[]).some(function(q){return !q.fade;})&&!s.nudgeCue&&
      !(s.floor&&s.floor.hill&&s.floor.hill.some(function(h){return h>1;}));
  }
  // 매 틱 clock 에서 부른다. true 면 이 틱의 다른 v44 독점 기믹을 건너뛴다.
  function admit(s,g,r,c){
    var q=g.sig;
    if(q){
      if(q.phase!=='drain')return true;
      if(c.special||++q.age>DRAIN){stop(g,90);return false;}
      if(q.age<12||!fieldClear(s,c,q.age))return true;
      var def=defOf(s);if(!def){stop(g,0);return false;}
      g.sigRound=(g.sigRound||0)+1;
      g.sig=build(def,s.player,c.lvl,s.compact,r.act,g.sigRound-1);
      return true;
    }
    var d=defOf(s);
    if(!d||g.exclusive||!c.live||s.efire===false||c.special||g.dash||g.blink||g.signal||g.rings.length)return false;
    if(g.nextSig==null)g.nextSig=d.first||130;
    if(g.clock<g.nextSig)return false;
    g.exclusive=EXCLUSIVE;g.sig={phase:'drain',age:0,strokes:[],total:0,stage:d.stage};
    return true;
  }
  function step(s,g,c){
    var q=g.sig;
    if(!q||q.phase==='drain'||s.efire===false||!c.live)return false;
    var def=DEFS[q.stage];
    if(c.special||s.cardDown||s.cardEnding||!def){stop(g,120);return false;}
    var T=q.age++,i,st,l;
    for(i=0;i<q.strokes.length;i++){
      st=q.strokes[i];l=T-st.t0;
      if(l===0&&!st.mute)c.note(s,'v44Sig:'+(st.cueWarn||def.cueWarn||'countdown'));
      else if(l===st.warn&&!st.mute)c.note(s,'v44Sig:'+(st.cueLive||def.cueLive||'gateClang'));
    }
    if(T>=q.total){stop(g,(def.every||[420,380,340])[c.lvl]);return false;}
    var p=s.player,hit=danger(q,T,p.x,p.y,p.r||0),h=holding(q,T);
    if(h){
      q.idle=c.travel>1.2?q.idle+1:0;
      if(q.idle>=GRACE){q.idle=0;hit=true;}
    }else q.idle=0;
    return hit;
  }
  // 보스는 시그니처 동안 정해진 자리에서 연기한다.
  function pose(s,g,ease){
    var q=g.sig,def=q&&DEFS[q.stage],at=def&&def.pose||[W/2,170];
    ease(s.boss,at[0],at[1],.05);
  }

  /* ── 그림 ── 판정과 같은 도형 위에 먹선으로 그린다. 예고는 끊긴 선, 판정은 실선+먹 채움. */
  function edge(c,K,col,width,under){c.strokeStyle=under||K.paper;c.lineWidth=width+2.4;c.stroke();c.strokeStyle=col;c.lineWidth=width;c.stroke();}
  function trace(c,st,k){
    c.beginPath();
    if(st.kind==='rect'){var r=rectAt(st,k);c.rect(r[0],r[1],r[2]-r[0],r[3]-r[1]);}
    else if(st.kind==='disc'||st.kind==='safe')c.arc(st.x+(st.vx||0)*k,st.y+(st.vy||0)*k,st.r+(st.dr||0)*k,0,TAU);
    else if(st.kind==='bar'){
      var l=barAt(st,k),a=Math.atan2(l[3]-l[1],l[2]-l[0]),h=st.w/2;
      c.arc(l[0],l[1],h,a+Math.PI/2,a-Math.PI/2);c.arc(l[2],l[3],h,a-Math.PI/2,a+Math.PI/2);c.closePath();
    }else if(st.kind==='ring'){
      var R=st.r+st.dr*k,h2=st.w/2;
      c.arc(st.x,st.y,R+h2,st.gap+st.half,st.gap-st.half+TAU);c.arc(st.x,st.y,Math.max(1,R-h2),st.gap-st.half+TAU,st.gap+st.half,true);c.closePath();
    }
  }
  function anchor(st){
    if(st.kind==='rect')return [(st.x0+st.x1)/2,clamp((st.y0+st.y1)/2,60,H-40)];
    if(st.kind==='bar')return [(st.x0+st.x1)/2,(st.y0+st.y1)/2];
    return [st.x,st.y];
  }
  // 판정 면은 납작한 회색 판이 아니라 마른 붓결이 지나간 먹 면으로 칠한다(도형 안쪽으로만, 판정 경계는 그대로).
  function bounds(st,k){
    if(st.kind==='rect')return rectAt(st,k);
    if(st.kind==='bar'){var l=barAt(st,k),h=st.w/2;return [Math.min(l[0],l[2])-h,Math.min(l[1],l[3])-h,Math.max(l[0],l[2])+h,Math.max(l[1],l[3])+h];}
    var R=st.r+(st.dr||0)*k+(st.w||0)/2;return [st.x-R,st.y-R,st.x+R,st.y+R];
  }
  function wash(c,st,k,K){
    var b=bounds(st,k),x0=Math.max(-10,b[0]),y0=Math.max(-10,b[1]),x1=Math.min(W+10,b[2]),y1=Math.min(H+10,b[3]);
    if(x1-x0<2||y1-y0<2)return;
    c.save();trace(c,st,k);c.clip();
    c.strokeStyle=K.ink;c.lineCap='butt';
    var wide=x1-x0>y1-y0,span=wide?y1-y0:x1-x0,len0=wide?x0:y0,len1=wide?x1:y1,seed=Math.round(st.t0*7+(st.x0||st.x||0));
    for(var d=3,n=0;d<span;d+=5,n++){
      var h=Math.sin((n+seed)*12.9898)*43758.5453;h-=Math.floor(h);
      var u=(wide?y0:x0)+d,a0=len0+(len1-len0)*h*.25,a1=len1-(len1-len0)*(1-h)*.2;
      c.globalAlpha=.07+.2*h;c.lineWidth=2+3.5*h;c.beginPath();
      if(wide){c.moveTo(a0,u);c.lineTo(a1,u);}else{c.moveTo(u,a0);c.lineTo(u,a1);}c.stroke();
    }
    c.restore();
  }
  function paintStroke(c,st,T,K,def){
    var state=stateOf(st,T);if(state===0||st.kind==='hold')return;
    if(st.fake&&state!==1)return;
    if(state===3){
      // 판정이 끝난 자리에 먹 자국이 잠깐 남았다 번져 사라진다(판정은 없다).
      var gone=T-st.t0-st.warn-st.active;if(gone>=12||st.kind==='safe')return;
      c.globalAlpha=.34*(1-gone/12);trace(c,st,st.active);c.fillStyle=K.ink;c.fill();
      c.setLineDash([2,7]);c.strokeStyle=K.ink;c.lineWidth=1.4+gone*.5;c.stroke();c.setLineDash([]);c.globalAlpha=1;return;
    }
    var l=T-st.t0,live=state===2,k=live?l-st.warn:0,f=live?1:l/Math.max(1,st.warn);
    // 속임 획: 예고 앞부분에만 보이다 흩어진다(판정 없음).
    if(st.fake){if(live)return;if(f>.62){if(f>.9)return;var g=(f-.62)/.28;c.globalAlpha=.55*(1-g);trace(c,st,0);c.setLineDash([1,6+g*14]);c.strokeStyle=K.ink;c.lineWidth=2.4;c.stroke();c.setLineDash([]);c.globalAlpha=1;return;}c.globalAlpha=1-f/.62*.4;}
    if(st.kind==='safe'){
      var sx=st.x+st.vx*k,sy=st.y+st.vy*k,RED=(st.fake||(!live&&st.veil&&f<st.veil))?K.ink:(K.mono?K.paper:K.red);
      if(!live&&(st.vx||st.vy)){c.setLineDash([3,7]);c.beginPath();c.moveTo(st.x,st.y);c.lineTo(st.x+st.vx*st.active,st.y+st.vy*st.active);edge(c,K,RED,1.8,K.mono?K.ink:K.paper);
        c.beginPath();c.arc(st.x+st.vx*st.active,st.y+st.vy*st.active,st.r,0,TAU);edge(c,K,RED,1.2,K.mono?K.ink:K.paper);c.setLineDash([]);}
      c.beginPath();c.rect(0,0,W,H);c.moveTo(sx+st.r,sy);c.arc(sx,sy,st.r,0,-TAU,true);
      c.fillStyle=K.ink;c.globalAlpha=live?.30:.05;c.fill();c.globalAlpha=1;
      // 대피 원 안은 한지색으로 밝혀 어떤 배경 위에서도 '여기'가 읽히게 한다.
      trace(c,st,k);c.fillStyle=K.paper;c.globalAlpha=live?.30:.10+.14*f;c.fill();c.globalAlpha=1;
      c.beginPath();c.arc(sx,sy,st.r+3.5,0,TAU);c.strokeStyle=K.ink;c.lineWidth=1.2;c.stroke();
      trace(c,st,k);c.setLineDash(live?[]:[9,4]);edge(c,K,RED,live?3.2:2.2,K.mono?K.ink:K.paper);c.setLineDash([]);
      c.beginPath();c.arc(sx,sy,st.r+7,-Math.PI/2,-Math.PI/2+TAU*(live?1-k/st.active:f));edge(c,K,RED,2,K.mono?K.ink:K.paper);
    }else{
      if(!live&&(st.vx||st.vy||st.om||st.dr)){
        // 움직이는 획은 지나갈 자리를 옅게 미리 보여 준다.
        c.globalAlpha=.07+.06*f;c.fillStyle=K.ink;
        for(var j=1;j<=4;j++){trace(c,st,st.active*j/4);c.fill();}
        c.globalAlpha=1;
      }
      // 한지색 밑판을 한 겹 깔아 배경 무늬에서 떼어 낸 뒤 먹을 올린다. 예고는 옅게, 판정은 짙게.
      trace(c,st,k);c.fillStyle=K.paper;c.globalAlpha=live?.34:.10+.12*f;c.fill();
      c.fillStyle=K.ink;c.globalAlpha=live?.30:.04+.08*f;c.fill();c.globalAlpha=1;
      if(live)wash(c,st,k,K);
      if(live&&k<5){c.fillStyle=K.paper;c.globalAlpha=.5*(1-k/5);c.fill();c.globalAlpha=1;}
      c.setLineDash(live?[]:[7,5]);trace(c,st,k);edge(c,K,K.ink,live?3.2:1.9);c.setLineDash([]);
      if(!live&&!st.quiet){var a=anchor(st);c.beginPath();c.arc(a[0],a[1],11,-Math.PI/2,-Math.PI/2+TAU*f);edge(c,K,K.ink,1.8);}
    }
    var art=st.art||def.art;
    if(art){c.save();try{art(c,st,{live:live,f:f,k:k,T:T,rect:st.kind==='rect'?rectAt(st,k):null,bar:st.kind==='bar'?barAt(st,k):null},K);}finally{c.restore();}}
  }
  function paint(c,q,K){
    if(!q||q.phase==='drain')return;
    var def=DEFS[q.stage];if(!def)return;
    c.save();
    try{
      c.lineJoin='round';c.lineCap='round';c.setLineDash([]);c.globalCompositeOperation='source-over';
      if(def.scene){c.save();try{def.scene(c,q,q.age,K);}finally{c.restore();}}
      for(var i=0;i<q.strokes.length;i++)paintStroke(c,q.strokes[i],q.age,K,def);
    }finally{c.restore();}
  }
  function hint(c,K,x,y,half,f){
    var h=half,d=Math.min(12,h*.5),col=K.mono?K.paper:K.red;c.globalAlpha=.55+.4*f;c.beginPath();
    for(var sx=-1;sx<=1;sx+=2)for(var sy=-1;sy<=1;sy+=2){c.moveTo(x+sx*h,y+sy*(h-d));c.lineTo(x+sx*h,y+sy*h);c.lineTo(x+sx*(h-d),y+sy*h);}
    edge(c,K,col,2.2,K.mono?K.ink:K.paper);c.globalAlpha=1;
  }
  // 정지 명령 표지(화면 위 팻말은 render 쪽이 그린다).
  function command(q){
    if(!q||q.phase==='drain')return null;
    for(var i=0;i<q.strokes.length;i++){
      var st=q.strokes[i],state=st.kind==='hold'?stateOf(st,q.age):0;
      if(state===1||state===2){var l=q.age-st.t0;return {live:state===2,f:state===2?1-(l-st.warn)/st.active:l/st.warn};}
    }
    return null;
  }
  return {W:W,H:H,EXCLUSIVE:EXCLUSIVE,GRACE:GRACE,DEFS:DEFS,define:define,defOf:defOf,kit:kit,build:build,stateOf:stateOf,
    margin:margin,danger:danger,holding:holding,admit:admit,step:step,pose:pose,paint:paint,command:command,hint:hint,rectAt:rectAt,barAt:barAt,edge:edge,clamp:clamp};
});
