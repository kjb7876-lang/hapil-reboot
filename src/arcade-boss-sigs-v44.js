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
  /* 판 위아래 끝에 닿은 획은 휴대폰 여백까지 이어 그린다(1-1: 판 아래에서 자로 자른 듯 끝났다). 그림만 길어지고 판정은 st 그대로다.
     own 은 칸 크기가 뜻인 획(횡단보도·격자): 늘이지 않고 제 칸만 그린다. LOW·HIGH 는 지금 그리는 화면의 아래끝과 위끝. 여백이 없으면 판의 끝이다 */
  var LOW=H,HIGH=0,longs=typeof WeakMap==='function'?new WeakMap():null;
  function shown(st){
    var bar=st.kind==='bar',d,o,L,ux,uy,t,end;if(LOW===H&&HIGH===0||st.own||st.kind!=='rect'&&(!bar||st.om))return st;
    if(longs&&(d=longs.get(st))&&d.low===LOW&&d.high===HIGH)return d.st;
    o=Object.create(st);
    if(!bar){if(st.y1>=H-3)o.y1=Math.max(st.y1,LOW-Math.min(0,st.vy*st.active));if(st.y0<=1&&!st.vy)o.y0=Math.min(st.y0,HIGH);}
    else{
      L=Math.hypot(st.x1-st.x0,st.y1-st.y0)||1;
      for(end=0;end<2;end++){ux=(end?st.x1-st.x0:st.x0-st.x1)/L;uy=(end?st.y1-st.y0:st.y0-st.y1)/L;d=end?st.y1:st.y0;
        if(Math.abs(uy)<.2||!(uy>0?d>=H-1:d<=1))continue;t=uy>0?(LOW+st.w-d)/uy:(HIGH-st.w-d)/uy;if(!(t>0))continue;
        o[end?'x1':'x0']=(end?st.x1:st.x0)+ux*t;o[end?'y1':'y0']=d+uy*t;}
    }
    if(longs)longs.set(st,{low:LOW,high:HIGH,st:o});return o;
  }
  function away(y){return y>=H?LOW+10:y<=0?HIGH-10:y;} // 판을 벗어나는 길은 여백 끝까지
  // 획이 판 안팎의 y0~y1 띠에 한 번이라도 걸치는가(움직이는 길까지)
  function reaches(st,y0,y1){
    var n=st.active,a,b,d;
    if(st.kind==='rect'){d=st.vy*n;a=st.y0+Math.min(0,d);b=st.y1+Math.max(0,d);}
    else if(st.kind==='bar'){if(st.om)return true;a=Math.min(st.y0,st.y1)-st.w/2;b=Math.max(st.y0,st.y1)+st.w/2;}
    else if(st.kind==='disc'||st.kind==='ring'){d=(st.vy||0)*n;b=st.r+Math.max(0,st.dr*n)+(st.w||0)/2;a=st.y+Math.min(0,d)-b;b=st.y+Math.max(0,d)+b;}
    else return false;
    return b+8>y0&&a-8<y1;
  }
  // 지금 보이는 획 가운데 판 위아래 밖으로 이어지는 것이 있는가. 앱이 여백을 매 프레임 다시 그릴지 정한다
  function spills(q,room){
    var i,st,v,was=[LOW,HIGH];if(!q||q.phase!=='run'||!room)return false;LOW=H+room[1];HIGH=-room[0];
    try{for(i=0;i<q.strokes.length;i++){st=q.strokes[i];v=stateOf(st,q.age);if(v!==1&&v!==2&&!(v===3&&q.age-st.t0-st.warn-st.active<15))continue;if(st.kind==='safe'||reaches(shown(st),-1e4,0)||reaches(shown(st),H,1e4))return true;}}finally{LOW=was[0];HIGH=was[1];}
    return false;
  }
  // 켜진 먹이 판 위쪽 여백의 체력 줄(가운데 x 100~260) 뒤를 덮고 있는가. 앱이 줄 밑에 한지를 깔지 정한다
  function roofed(q,room){
    var i,x,st,v,was=[LOW,HIGH];if(!q||q.phase!=='run'||!room||!(room[0]>0))return false;LOW=H+room[1];HIGH=-room[0];
    try{for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold'||stateOf(st,q.age)!==2)continue;v=shown(st);for(x=100;x<=260;x+=20)if(margin(v,q.age-st.t0-st.warn,x,-room[0]*.45,6)<=0)return true;}}finally{LOW=was[0];HIGH=was[1];}
    return false;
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
  // 이 보스전에서 고유 공격을 아직 한 번도 못 보였는가. 체력이 빨리 다하면 빈 화면을 기다리다 끝나 버려, 이지 보스전 셋 중 하나는 고유 공격이 아예 안 나왔다(전수 측정 12-31).
  function owes(s){var d=defOf(s);return !!d&&s.sigShown!==d.stage;}
  // 페이즈가 길어진 만큼 같은 페이즈의 다음 고유 공격은 더 늦게 온다: 같은 그림이 12초마다 되풀이되고 그때마다 탄막이 비던 것(12-31 "중복패턴 줄여")
  var AGAIN=2.2;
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
      g.sigRound=(g.sigRound||0)+1;s.sigShown=def.stage;
      g.sig=build(def,s.player,c.lvl,s.compact,r.act,g.sigRound-1);
      return true;
    }
    var d=defOf(s);
    if(c.down&&!c.owed)return false; // 체력이 다한 뒤에는 밀린 한 번만 낸다
    if(!d||g.exclusive||!c.live||s.efire===false||c.special||g.dash||g.blink||g.signal||g.rings.length)return false;
    if(c.climax&&s.sigShown===d.stage)return false; // 보스전의 끝에는 이미 보인 공격 대신 본 탄막
    if(g.nextSig==null)g.nextSig=d.first||130;
    if(g.clock<(c.owed?Math.min(40,g.nextSig):g.nextSig))return false;
    g.exclusive=EXCLUSIVE;g.sig={phase:'drain',age:0,strokes:[],total:0,stage:d.stage};
    return true;
  }
  function step(s,g,c){
    var q=g.sig;
    if(!q||q.phase==='drain'||s.efire===false||!c.live)return false;
    var def=DEFS[q.stage];
    if(s.cardEnding||!def){stop(g,120);return false;} // 보스 체력이 다해도 시작한 공격은 끝까지 간다(사용자 12-25)
    var T=q.age++,i,st,l;
    for(i=0;i<q.strokes.length;i++){
      st=q.strokes[i];l=T-st.t0;
      if(l===0&&!st.mute)c.note(s,'v44Sig:'+(st.cueWarn||def.cueWarn||'countdown'));
      else if(l===st.warn&&!st.mute)c.note(s,'v44Sig:'+(st.cueLive||def.cueLive||'gateClang'));
    }
    if(T>=q.total){stop(g,Math.round((def.every||[420,380,340])[c.lvl]*(s.paced?AGAIN:1)));return false;}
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
  function edge(c,K,col,width,under){
    var B=K.brush;
    if(B){ // 붓 도구가 있으면 같은 길을 마른 붓결로 긋는다(12-24: 벡터 아이콘 선이 설계도처럼 보였다)
      var a=c.globalAlpha,tone=col===K.paper?'paper':col===K.red?'red':'ink',low=tone==='paper'?'ink':'paper';
      c.globalAlpha=a*.7;B.stroke(c,under===K.ink?'ink':under===K.paper?'paper':low,width+2);
      c.globalAlpha=col===K.gray?a*.55:a;B.stroke(c,tone,width*1.2);c.globalAlpha=a;return;
    }
    c.strokeStyle=under||K.paper;c.lineWidth=width+2.4;c.stroke();c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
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
  /* 붓으로 칠한 획(12-24). 예고: 한지색으로 자리를 띄우고, 평붓이 예고 시간만큼 천천히 내려그어진다(획이 끝까지 닿는 순간이 판정이다).
     판정: 같은 자리가 짙은 먹으로 꽉 찬다. 판정 뒤에는 먹이 옅어지며 남는다. 점선 상자와 가운데 초시계 호는 쓰지 않는다. */
  function ghost(c,st,k,B,seed,a,tone){ // 도형 하나를 그 모양대로 칠한다
    if(st.kind==='rect'){var r=rectAt(st,k);B.area(c,r[0],r[1],r[2],r[3],{alpha:a,reveal:0,base:1,seed:seed,tone:tone});}
    else if(st.kind==='bar'){var l=barAt(st,k);B.bar(c,l[0],l[1],l[2],l[3],st.w,{alpha:a,reveal:0,base:1,seed:seed,tone:tone});}
    else if(st.kind==='ring')B.band(c,st.x,st.y,st.r+st.dr*k,st.w,st.gap+st.half,st.gap-st.half+TAU,{alpha:a,seed:seed,tone:tone});
    else B.disc(c,st.x+(st.vx||0)*k,st.y+(st.vy||0)*k,st.r+(st.dr||0)*k,{alpha:a,seed:seed,tone:tone});
  }
  function fill(c,st,k,B,seed,a,reveal,base,hz){
    if(st.kind==='rect'){var r=rectAt(st,k);B.area(c,r[0],r[1],r[2],r[3],{alpha:a,reveal:reveal,base:base,seed:seed,from:st.vy<0||st.vx<0?-1:1});}
    else if(st.kind==='bar'){var l=barAt(st,k);B.bar(c,l[0],l[1],l[2],l[3],st.w,{alpha:a,reveal:reveal,base:base,seed:seed,brush:90});}
    else if(st.kind==='ring'){var a0=st.gap+st.half,a1=st.gap-st.half+TAU;B.band(c,st.x,st.y,st.r+st.dr*k,st.w,a0,a0+(a1-a0)*reveal,{alpha:a,seed:seed,burst:st.dr>0?1:0});}
    else{ // 원: 맞을 크기 전체에 먹물이 먼저 고이고, 짙은 먹이 가운데서 번져 그 끝에 닿는다. 둘레 고리는 두르지 않는다(사용자 "감싸는 원 모두 없애줘")
      var x=st.x+(st.vx||0)*k,y=st.y+(st.vy||0)*k,R=st.r+(st.dr||0)*k;
      if(reveal>=1&&hz&&hz.blast){hz.blast(c,B,x,y,R,{seed:seed,alpha:a,after:base<.5});return;}
      if(reveal<1)B.disc(c,x,y,R,{alpha:Math.max(.24,a*.8),seed:seed+3,spin:seed});B.disc(c,x,y,R*(reveal<1?.3+.7*reveal:1),{alpha:a,seed:seed,spin:seed});}
  }
  // 켜진 판정 면을 젖은 먹 한 면으로(ink-brush 의 slab). 가는 막대와 고리·원은 false → fill 이 맡는다.
  function soak(c,st,k,B,seed,a,halo){
    if(!B.slab)return false;if(!(a>.01))return true;var o={alpha:a,seed:seed%977};if(halo!=null)o.halo=halo;
    if(st.kind==='rect'){var r=rectAt(st,k);if(Math.min(r[2]-r[0],r[3]-r[1])<14)return false;return B.slab(c,r[0],r[1],r[2],r[3],o);}
    if(st.kind==='bar'&&st.w>=14){var l=barAt(st,k);return B.slabBar(c,l[0],l[1],l[2],l[3],st.w,o);}
    return false;
  }
  /* 먹 면에 새긴 결(1-1 12차 심사 미술: 보스는 판화처럼 촘촘한데 그 공격은 납작한 검은 면이었다). 두 긴 변에서 안으로 비스듬히 새긴 짧은 한지빛 금:
     빛 받는 변은 길고 촘촘하게, 그늘진 변은 짧고 성기게. 길 하나로 모아 한 번만 긋는다 */
  function engrave(c,st,k,K,seed){
    var x0,y0,ux,uy,L,w,l,r,side,d,n,z,ins,gap;if(K.mono)return;
    if(st.kind==='rect'){r=rectAt(st,k);if(r[2]-r[0]>r[3]-r[1]){x0=r[0];y0=(r[1]+r[3])/2;ux=1;uy=0;L=r[2]-r[0];w=r[3]-r[1];}else{x0=(r[0]+r[2])/2;y0=r[1];ux=0;uy=1;L=r[3]-r[1];w=r[2]-r[0];}}
    else if(st.kind==='bar'){l=barAt(st,k);x0=l[0];y0=l[1];L=Math.hypot(l[2]-x0,l[3]-y0)||1;ux=(l[2]-x0)/L;uy=(l[3]-y0)/L;w=st.w;}else return;
    if(w<22)return;gap=w>60?7:6;c.save();c.strokeStyle=K.paper;c.lineCap='round';
    for(side=-1;side<=1;side+=2){c.beginPath();c.lineWidth=side<0?1:.8;c.globalAlpha*=side<0?.34:.6;
      for(d=6,n=0;d<L-8;d+=gap*(side<0?1:1.5)*(.55+.9*chance(n*1.7+seed%43)),n++){z=chance(n*3.1+seed%97+side);var tuft=chance(Math.floor(d/58)*5.7+seed%61+side*3);if(z<.16||tuft<.44)continue;ins=w*.5-2-5*chance(n+seed%31);var len=Math.min(w*.34,30)*(.2+.8*z)*(.45+.75*tuft)*(side<0?1:.6),px=x0+ux*d-uy*side*ins,py=y0+uy*d+ux*side*ins; // 칼금은 몇 군데 뭉쳐서만 새긴다: 변마다 고른 빗금이 자로 그은 눈금처럼 보였다(1-2 21차 심사 미술)
        if(px<-20||px>W+20||py<HIGH-20||py>LOW+20)continue;var lean=.3+.75*chance(n*2.3+seed%19);c.moveTo(px,py);c.lineTo(px+uy*side*len+ux*len*lean,py-ux*side*len+uy*len*lean);}
      c.stroke();}
    c.restore();
  }
  // 예고: 맞을 자리 전체에 붉은 물이 들고 같은 붉은 붓이 f 만큼 자란다(붓 도구의 omen). 먹은 판정이 켜질 때에만 쓴다.
  /* 지금 맞는 먹이 깔려 있는 동안 다음 예고는 테두리만 남는다(1-2 19차 심사 UX: 먹과 붉은 면이 판을 다 덮어 지금 괜찮은 자리가 없어 보였다). 0 = 제 모습, 1 = 테두리만 */
  var HUSH=0;
  function omen(c,st,k,B,seed,f){
    var o={seed:seed,hush:HUSH};
    if(st.kind==='rect'){var r=rectAt(st,k);if(st.vy<0){r[3]=Math.min(r[3],LOW+10);o.along='y';}o.from=st.vy<0||st.vx<0?-1:1;B.omenArea(c,r[0],r[1],r[2],r[3],f,o);}
    else if(st.kind==='bar'){var l=barAt(st,k);B.omenBar(c,l[0],l[1],l[2],l[3],st.w,f,o);}
    else if(st.kind==='ring')B.omenBand(c,st.x,st.y,st.r+st.dr*k,st.w,st.gap+st.half,st.gap-st.half+TAU,f,o);
    else B.omenDisc(c,st.x+(st.vx||0)*k,st.y+(st.vy||0)*k,st.r+(st.dr||0)*k,f,o);
  }
  /* 맞는 순간(1-2 19차 심사 VFX·조명: 예고와 여운이 맞는 순간보다 셌다. 첫 틱에 한지빛 판이 덮여 오히려 밝아졌다): 면은 가장 짙은 먹으로 눌리고 둘레만 환하게 튄다. 아홉 틱이면 제 먹빛으로 풀린다 */
  function slam(c,st,k,B,seed){
    var u=k/9,r,l,dx,dy,L,a=c.globalAlpha;if(u>=1)return;c.save();c.fillStyle='#17141a';c.globalAlpha=a*.62*(1-u*u);
    if(st.kind==='rect'){r=rectAt(st,k);c.fillRect(r[0]+2,r[1]+2,r[2]-r[0]-4,r[3]-r[1]-4);}
    else{l=barAt(st,k);dx=l[2]-l[0];dy=l[3]-l[1];L=Math.hypot(dx,dy)||1;c.translate(l[0],l[1]);c.rotate(Math.atan2(dy,dx));c.fillRect(-st.w/2+2,-st.w/2+2,L+st.w-4,st.w-4);}
    c.restore();
    /* 번쩍임은 먹이 밀려난 두 긴 변에만, 붓끝이 갈라진 채로 선다: 네 변을 두른 흰 테는 첫 칸이 네모 상자로 보였다(1-2 21차 심사 VFX) */
    if(st.kind==='rect'){r=rectAt(st,k);if(r[3]-r[1]>=r[2]-r[0])l=[r[0],r[1],r[0],r[3],r[2],r[1],r[2],r[3]];else l=[r[0],r[1],r[2],r[1],r[0],r[3],r[2],r[3]];}
    else{var w=st.w/2;dx/=L;dy/=L;l=[l[0]-dy*w,l[1]+dx*w,l[2]-dy*w,l[3]+dx*w,l[0]+dy*w,l[1]-dx*w,l[2]+dy*w,l[3]-dx*w];}
    for(var i=0;i<2;i++){dx=l[i*4+2]-l[i*4];dy=l[i*4+3]-l[i*4+1];var h0=.05+.16*chance(seed%23+i*7),h1=1-.22*chance(seed%37+i*3);B.seg(c,l[i*4]+dx*h0,l[i*4+1]+dy*h0,l[i*4]+dx*h1,l[i*4+1]+dy*h1,(2+6*(1-u))*(i?.8:1),{one:true,seed:seed+21+i,alpha:a*(1-u),tone:'paper',under:.3});}
  }
  /* 꽂히는 힘(1-2 20차 심사 VFX: 예고와 여운은 큰데 맞는 순간이 약했다): 첫 열두 틱 동안 두 긴 변에서 먹이 바깥으로 튀고, 밀어낸 자리가 한지빛으로 번쩍인다 */
  /* 튀는 것은 보스마다 다르다(1-2 22차 심사 VFX "맞는 순간이 어느 보스나 같은 틀이다"): 나무는 가시, 불은 불티, 유리는 조각, 성벽은 벽돌, 시계와 쇠사슬은 쇳조각, 회로는 번개, 금고는 동전, 천사는 깃, 늪과 바다는 물방울.
     [조각 몇 배, 얼마나 커지나, 얼마나 멀리, 아래로 떨어지는 힘(음수면 떠오른다), 도는 빠르기, 몇 틱] */
  var BITS={drop:[1.3,1,1.1,9,0,12],thorn:[1.7,3.6,1.3,5,1.2,17],ember:[2.3,2,1.2,-34,.4,19],shard:[1.6,3.9,1.5,12,3.2,17],brick:[1.3,4.4,1,36,1.5,19],scrap:[1.2,3.7,1.25,20,2.6,18],zig:[1,5.4,1.5,0,0,11],coin:[1.4,3.1,1.2,28,0,19],feather:[1.3,4.6,1.1,13,.9,20],needle:[2,4.8,1.7,0,0,12]};
  var BIT_OF=('thorn feather drop ember needle thorn ember feather needle feather needle drop shard ember needle coin coin ember shard zig needle brick zig zig drop scrap thorn feather ember scrap scrap scrap brick scrap shard brick drop scrap drop brick thorn brick brick needle drop scrap zig thorn drop ember needle shard').split(' ');
  function bitPath(c,kind,z,e,turn){ // 한 조각의 모양. 원점이 조각의 한가운데, x 가 날아가는 쪽
    var w,i,n;c.beginPath();
    if(kind==='thorn'){c.moveTo(z*1.5,0);c.quadraticCurveTo(-z*.2,-z*.55,-z*1.2,-z*.3*(1+e));c.lineTo(-z*.9,z*.34);c.quadraticCurveTo(0,z*.2,z*1.5,0);}
    else if(kind==='ember'){c.moveTo(z*1.7,0);c.quadraticCurveTo(z*.1,-z*.8,-z*.9,-z*.1);c.quadraticCurveTo(-z*.1,z*.9,z*1.7,0);}
    else if(kind==='shard'){c.moveTo(z*1.9,-z*.12);c.lineTo(z*.2,-z*(.3+.26*e));c.lineTo(-z*.7,-z*.22);c.lineTo(-z*1.5,z*.1);c.lineTo(-z*.3,z*(.16+.2*e));c.lineTo(z*.7,z*.2);} // 길쭉하게 쪼개진 조각
    else if(kind==='brick'){for(i=0;i<9;i++){w=z*(.46+.52*Math.abs(Math.sin(i*2.63+e*9.1)));c.lineTo(Math.cos(i*TAU/9)*w*1.15,Math.sin(i*TAU/9)*w*.82);}} // 먹 묻은 돌 부스러기: 네모 상자로 보이지 않게 아홉 모를 들쭉날쭉(1-2 23차 심사 VFX)
    else if(kind==='scrap'){n=3+Math.floor(e*2);for(i=0;i<=n;i++){w=-1+2*i/n;c.lineTo(z*w,-z*(.35+.3*(i%2)));}c.quadraticCurveTo(z*.5,z*.42,0,z*.3);c.quadraticCurveTo(-z*.6,z*.42,-z,-z*.1);}
    else if(kind==='zig'){c.moveTo(-z*1.5,0);c.lineTo(-z*.35,-z*.52);c.lineTo(-z*.15,z*.02);c.lineTo(z*1.7,-z*(.2+.3*e));c.lineTo(z*.1,z*.5);c.lineTo(-z*.1,-z*.02);}
    else if(kind==='coin'){w=Math.max(.16,Math.abs(Math.cos(turn)));for(i=0;i<12;i++)c.lineTo(Math.cos(i*TAU/12)*z*w,Math.sin(i*TAU/12)*z);c.closePath();if(w>.45){c.rect(-z*w*.26,-z*.26,z*w*.52,z*.52);}}
    else if(kind==='feather'){c.moveTo(z*1.5,z*.1);c.quadraticCurveTo(z*.3,-z*.72,-z*1.1,-z*.3);c.lineTo(-z*.72,-z*.06);c.lineTo(-z*1.3,z*.06);c.quadraticCurveTo(z*.1,z*.32,z*1.5,z*.1);}
    else{c.moveTo(z*1.9,0);c.lineTo(-z*.6,-z*.17);c.lineTo(-z*1.5,0);c.lineTo(-z*.6,z*.17);}
    c.closePath();
  }
  function spray(c,st,k,seed,K){
    var kind=BIT_OF[K.stage]||'drop',hero=K.hero,b=BITS[kind],u=k/b[5],out=1-Math.pow(1-u,3),r,l,x0,y0,dx,dy,L,T,n,i,s,t,d,z,a=c.globalAlpha,turn;if(u>=1||st.kind!=='rect'&&st.kind!=='bar')return;
    if(st.kind==='rect'){r=rectAt(st,k);if(r[3]-r[1]>=r[2]-r[0]){x0=(r[0]+r[2])/2;y0=r[1];dx=0;dy=1;L=r[3]-r[1];T=r[2]-r[0];}else{x0=r[0];y0=(r[1]+r[3])/2;dx=1;dy=0;L=r[2]-r[0];T=r[3]-r[1];}}
    else{l=barAt(st,k);dx=l[2]-l[0];dy=l[3]-l[1];L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;x0=l[0];y0=l[1];T=st.w;}
    /* 물방울은 둥근 머리에 꼬리가 달렸다: 획이 달린 쪽으로 비스듬히 날아가며 꼬리가 짧아지고, 끝에는 떨어진다. 옆으로 누운 타원이 고르게 박혀 점선으로 보였다(1-2 21차 심사 VFX) */
    n=Math.max(8,Math.min(44,Math.round(L/30*b[0])));c.save();c.fillStyle='#17141a';
    for(i=0;i<n;i++){s=chance(i*9.7+seed%29)<.5?1:-1;t=L*(i+1.6*chance(i*3.3+seed%41)-.3)/n;z=1+3.6*Math.pow(chance(i*5.9+seed%53),2);d=T/2-2+(8+34*chance(i*7.1+seed%37))*out*(1.25-z*.12)*b[2];
      var run=(.15+.95*chance(i*4.3+seed%31))*(d-T/2+2),px=x0+dx*(t+run)-dy*s*d,py=y0+dy*(t+run)+dx*s*d+b[3]*u*u,ux=-dy*s*.8+dx*.5,uy=dx*s*.8+dy*.5+(b[3]>0?.9*u:b[3]<0?-1.4*u:0),ul=Math.hypot(ux,uy)||1,tail=z*(4.6*(1-u)+1.2);if(px<-6||px>W+6)continue;ux/=ul;uy/=ul;
      c.globalAlpha=a*(1-u*u*u)*(kind==='drop'?1:.86)*(hero&&Math.hypot(px-hero.x,py-hero.y)<50?.3:1); // 영웅 곁에서는 옅게: 조각은 맞지 않는 그림이라 탄으로 읽히면 안 된다
      if(kind!=='drop'){z=(1.1+.5*z)*b[1]*(kind==='ember'||kind==='zig'?1-.55*u:1);turn=b[4]*(u*3+chance(i*6.7)*6)*(s);c.save();if(kind==='feather')px+=7*Math.sin(u*5+i);c.translate(px,py);c.rotate(Math.atan2(uy,ux)+(kind==='coin'?0:turn*(kind==='thorn'||kind==='ember'||kind==='feather'||kind==='shard'?.3:1)));bitPath(c,kind,z,chance(i*8.9+seed%43),u*9+i*2);c.fill(kind==='coin'?'evenodd':'nonzero');if(z>3&&(kind==='scrap'||kind==='thorn')){c.globalAlpha*=.42;c.fillStyle='#efe6d2';c.scale(.62,.5);c.translate(-z*.1,-z*.34);bitPath(c,kind,z*.9,chance(i*8.9+seed%43),0);c.fill();c.fillStyle='#17141a';}c.restore();continue;}
      c.beginPath();c.moveTo(px-ux*tail,py-uy*tail);c.quadraticCurveTo(px-ux*z-uy*z*.5,py-uy*z+ux*z*.5,px-uy*z,py+ux*z);c.arc(px,py,z,Math.atan2(ux,-uy),Math.atan2(-ux,uy),true);c.quadraticCurveTo(px-ux*z+uy*z*.5,py-uy*z-ux*z*.5,px-ux*tail,py-uy*tail);c.fill();}
    c.restore();
  }
  function rim(c,st,k,B,seed,width,broken,a,tone){
    if(st.kind==='rect'){var r=rectAt(st,k);B.box(c,r[0],r[1],r[2],r[3],width,{broken:broken,seed:seed,alpha:a,tone:tone,under:tone==='red'?.4:.75});}
    else if(st.kind==='bar'){
      var l=barAt(st,k),dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*st.w/2,ny=dx/L*st.w/2;
      B.seg(c,l[0]+nx,l[1]+ny,l[2]+nx,l[3]+ny,width,{broken:broken,seed:seed,alpha:a,tone:tone,under:tone==='red'?.4:.75});B.seg(c,l[0]-nx,l[1]-ny,l[2]-nx,l[3]-ny,width,{broken:broken,seed:seed+1,alpha:a,tone:tone,under:tone==='red'?.4:.75});
    }
  }
  /* 움직이는 획이 지나갈 자리. 지나갈 길 끝까지 첫 순간부터 붉은 물이 들고(12-25 3차 심사: 물이 영웅 높이에서 끊겨 그 아래가 안전해 보였다),
     가는 쪽으로 붓이 자라며 그 방향으로 끊긴 붓 자국이 흐른다. */
  function inkAt(a,tone){return (tone==='red'?'rgba(184,57,45,':'rgba(29,26,32,')+a.toFixed(3)+')';}
  function flow(c,x,y,dx,dy,len,T,f,B,seed){ // 머리에서 앞으로 흘러 나가는 붓 자국 하나
    var run=Math.min(len,150),u=((T*1.6+seed*37)%60)/60,from=run*u*.45;if(run<16)return;
    B.seg(c,x+dx*(6+from),y+dy*(6+from),x+dx*(6+from+run*.5),y+dy*(6+from+run*.5),2.6,{broken:true,tone:B.omen(),under:.5,alpha:(.4+.5*f)*(1-u*u),seed:seed});
  }
  // 켜져 움직이는 동안: 이미 지난 자리는 지우고 아직 가지 않은 길에만 붉은 물을 남긴다. 길의 물 자국은 그대로 두고 잘라 보인다(움직일 때마다 다시 번지지 않게).
  function road(c,st,k,B,seed){
    var n=st.active,dx=(st.vx||0),dy=(st.vy||0),D=Math.hypot(dx,dy),left=D*(n-k),r,q,vert,fwd,x0,y0,x1,y1;if(!(left>12))return;
    c.save();c.globalAlpha*=.8*Math.min(1,left/70);c.beginPath();
    if(st.kind==='rect'){
      r=rectAt(st,k);q=rectAt(st,n);vert=Math.abs(dy)>=Math.abs(dx);fwd=vert?dy>0:dx>0;
      if(vert)c.rect(0,fwd?r[3]:HIGH-20,W,fwd?LOW+20-r[3]:r[1]-HIGH+20);else c.rect(fwd?r[2]:0,HIGH-20,fwd?W:r[0],LOW-HIGH+40);
      c.clip();r=rectAt(st,0);
      if(vert){y0=clamp(fwd?r[3]:r[1],HIGH-10,LOW+10);y1=away(fwd?q[3]:q[1]);x0=r[0];x1=r[2];}else{x0=clamp(fwd?r[2]:r[0],-10,W+10);x1=clamp(fwd?q[2]:q[0],-10,W+10);y0=r[1];y1=r[3];}
      B.omenArea(c,Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1),1,{along:vert?'y':'x',from:fwd?1:-1,seed:seed,wash:true});
      stopLine(c,st,B,seed,.95);
    }else{
      x0=st.x+dx*k;y0=st.y+dy*k;dx/=D;dy/=D;x1=900;
      c.moveTo(x0-dy*x1,y0+dx*x1);c.lineTo(x0+dy*x1,y0-dx*x1);c.lineTo(x0+dy*x1+dx*x1,y0-dx*x1+dy*x1);c.lineTo(x0-dy*x1+dx*x1,y0+dx*x1+dy*x1);c.closePath();c.clip();
      B.omenBar(c,st.x,st.y,st.x+dx*D*n,st.y+dy*D*n,st.r*1.9,1,{seed:seed,wash:true});
    }
    c.restore();
  }
  /* 밀려오는 획이 멈출 금: 그 너머가 살 자리라 비취색이다(1-2 19차 심사 UX: 40스테이지에서 붉은 두 줄이 한 번은 위험, 한 번은 안전을 뜻했다). 붉은색은 위험한 면에만 쓴다 */
  var SHORED=false; // 이번 프레임에 멈출 금이 살 쪽을 이미 알려 주었다: 고리까지 겹쳐 세우지 않는다
  function stopLine(c,st,B,seed,a){
    a*=1-Math.min(1,HUSH*1.5);if(a<.1)return; // 먼저 맞을 것이 남은 동안에는 다음 공격의 살 자리를 가리키지 않는다: 지금 떨어질 붉은 기둥 안에 초록 길이 그려져 그리로 들어가 맞았다(1-2 23차 심사 UX)
    var q=rectAt(st,st.active),vert=Math.abs(st.vy)>=Math.abs(st.vx),e,o={tone:B.omen()==='red'?'jade':'paper',under:.55,alpha:a,seed:seed+9,one:true};
    if(vert){e=st.vy>0?q[3]+3:q[1]-3;if(e>HIGH+20&&e<LOW-20&&q[2]-q[0]>=W-4)SHORED=true,shore(c,Math.max(0,q[0]),e,Math.min(W,q[2]),e,0,st.vy>0?1:-1,a,o.tone),guide(c,B,Math.max(6,q[0]),e,Math.min(W-6,q[2]),e,o);}
    else{e=st.vx>0?q[2]+3:q[0]-3;if(e>12&&e<W-12)SHORED=true,shore(c,e,Math.max(q[1],HIGH),e,Math.min(q[3],LOW),st.vx>0?1:-1,0,a,o.tone),guide(c,B,e,Math.max(q[1]+10,HIGH+8),e,Math.min(q[3],LOW-8),o);}
  }
  /* 금에서 살 쪽으로 번지는 옅은 비취 물: 줄 한 가닥만으로는 어느 쪽이 안전한지 말해 주지 않았다(29차 심사 UX) */
  function shore(c,x0,y0,x1,y1,dx,dy,a,tone){
    var D=46,g=c.createLinearGradient&&c.createLinearGradient(x0,y0,x0+dx*D,y0+dy*D),rgb=tone==='jade'?'70,168,136':'255,243,220';if(!g||!g.addColorStop)return;
    g.addColorStop(0,'rgba('+rgb+','+(.44*a).toFixed(3)+')');g.addColorStop(.4,'rgba('+rgb+','+(.2*a).toFixed(3)+')');g.addColorStop(1,'rgba('+rgb+',0)');
    c.save();c.fillStyle=g;if(dx)c.fillRect(Math.min(x0,x0+dx*D),y0,D,y1-y0);else c.fillRect(x0,Math.min(y0,y0+dy*D),x1-x0,D);c.restore();
  }
  /* 비취색 금은 자로 그은 줄이 아니라 붓 한 획이다: 눌러 시작해 가늘어졌다 다시 눌리고, 살짝 휘며, 끝에서 빠진다(1-2 20차 심사 미술: 곧은 초록 줄이 화면 위의 도형 같았다) */
  function guide(c,B,x0,y0,x1,y1,o){
    var tone=B.TONES&&B.TONES[o.tone],L=Math.hypot(x1-x0,y1-y0),n,s=o.seed||0;if(!tone||!(L>30)||!c.quadraticCurveTo)return B.seg(c,x0,y0,x1,y1,3.8,o);
    n=Math.max(12,Math.min(44,Math.round(L/12)));c.save();c.globalAlpha*=o.alpha==null?1:o.alpha;
    taper(c,{paper:B.TONES.paper,ink:'#1d1a20'},path(x0,y0,x1,y1,n,(s%2?1:-1)*Math.min(4,L*.012)),function(t){return Math.max(.5,(1.9+1.15*Math.sin(t*7.3+s)+.6*Math.sin(t*17.1+s*1.7))*Math.min(1,t*14+.35)*Math.min(1,(1-t)*6+.12));},{rim:1.5,dry:.55,seed:s,col:tone,fade:1});c.restore();
  }
  function preview(c,st,T,f,B,seed){
    var n=st.active,a=.2+.16*f,i;if(st.kind==='rect'&&(st.vx||st.vy))stopLine(c,st,B,seed,.35+.6*f);
    if(st.kind==='rect'){
      var r=rectAt(st,0),q=rectAt(st,n),vert=Math.abs(st.vy)>=Math.abs(st.vx),fwd=vert?st.vy>0:st.vx>0;
      if(vert){
        var y0=clamp(fwd?r[3]:r[1],HIGH-10,LOW+10),y1=away(fwd?q[3]:q[1]),L=Math.abs(y1-y0),w=r[2]-r[0],m=clamp(Math.round(w/76),1,5);if(L<4)return;
        B.omenArea(c,r[0],Math.min(y0,y1),r[2],Math.max(y0,y1),.2+.8*f,{along:'y',from:fwd?1:-1,alpha:w>150?.66:.86,seed:seed,brush:62,hush:HUSH});
        for(i=0;i<m;i++)flow(c,r[0]+w*(i+.5)/m,y0,0,fwd?1:-1,L,T,f,B,seed+i);
      }else{
        var x0=clamp(fwd?r[2]:r[0],-10,W+10),x1=clamp(fwd?q[2]:q[0],-10,W+10),L2=Math.abs(x1-x0),h=r[3]-r[1],m2=clamp(Math.round(h/90),1,5);if(L2<4)return;
        B.omenArea(c,Math.min(x0,x1),r[1],Math.max(x0,x1),r[3],.2+.8*f,{along:'x',from:fwd?1:-1,alpha:h>150?.66:.86,seed:seed,brush:62,hush:HUSH});
        for(i=0;i<m2;i++)flow(c,x0,r[1]+h*(i+.5)/m2,fwd?1:-1,0,L2,T,f,B,seed+i);
      }
    }else if(st.kind==='disc'){
      var dx=(st.vx||0)*n,dy=(st.vy||0)*n,D=Math.hypot(dx,dy);
      if(D>4){
        B.omenBar(c,st.x,st.y,st.x+dx,st.y+dy,st.r*1.9,.2+.8*f,{alpha:.62,seed:seed,brush:Math.max(54,st.r*.9)});
        // 화면 밖에서 들어오는 원은 화면 안에 들어온 자리부터 흐름을 그린다.
        var ux=dx/D,uy=dy/D,s0=st.r;if(st.x<0&&ux>0)s0=-st.x/ux;else if(st.x>W&&ux<0)s0=(st.x-W)/-ux;
        for(i=-1;i<=1;i++)flow(c,st.x+ux*s0-uy*i*st.r*.6,st.y+uy*s0+ux*i*st.r*.6,ux,uy,D,T,f,B,seed+i+1);
      }
      if(st.dr>0)B.disc(c,st.x+dx,st.y+dy,st.r+st.dr*n,{alpha:.12+.12*f,spin:seed,seed:seed+1,tone:B.omen()}); // 다 번졌을 때의 크기
    }else if(st.kind==='bar'&&st.om){
      // 도는 막대: 쓸고 갈 부채꼴을 도는 쪽으로 옅어지게
      var l=barAt(st,0),sw=st.om*n,N=12;
      for(var e=0;e<2;e++){
        var ex=l[e*2]-st.px,ey=l[e*2+1]-st.py,R=Math.hypot(ex,ey);if(R<40)continue;
        var a0=Math.atan2(ey,ex);
        for(i=0;i<N;i++){c.beginPath();c.moveTo(st.px,st.py);c.arc(st.px,st.py,R,a0+sw*i/N,a0+sw*(i+1)/N,sw<0);c.closePath();c.fillStyle=inkAt(a*.62*Math.pow(1-i/N,1.6)+.02,B.omen());c.fill();}
      }
    }else if(st.kind==='ring'&&st.dr>0){
      // 번지는 고리: 열린 쐐기의 두 가장자리를 앞쪽으로 그어 빠져나갈 길을 보인다
      for(i=-1;i<=1;i+=2){var b=st.gap+i*st.half,co=Math.cos(b),si=Math.sin(b),R1=st.r+st.w/2,R2=Math.min(R1+190,st.r+st.dr*n);
        B.seg(c,st.x+co*R1,st.y+si*R1,st.x+co*R2,st.y+si*R2,2.4,{broken:true,tone:B.omen(),under:.5,alpha:.4+.5*f,seed:seed+i});}
    }
  }
  /* 공격이 걷히는 모습(1-1 11차 심사 "큰 공격이 투명도만 내려 사라진다"): 먹 면이 얼룩으로 갈라져 온 쪽부터 마르며 걷힌다. 판정은 이미 끝났다 */
  var DRY=20,DRY_FAST=12,SINK=10;
  /* 다음 예고가 이미 깔린 자리에서는 끝난 먹이 빨리 걷힌다(1-2 25차 심사 UX·조명: 덜 걷힌 먹과 붉은 예고가 섞여 안전한 길이 보이지 않았다). 획마다 처음부터 정해지므로 중간에 튀지 않는다 */
  function dryLife(st,K){var end=st.t0+st.warn+st.active,L=K.strokes||[],i,z;for(i=0;i<L.length;i++){z=L[i];if(!z.fake&&z.kind!=='safe'&&z.kind!=='hold'&&z.t0<end+DRY_FAST&&z.t0+z.warn>end+4)return DRY_FAST;}return DRY;}
  // 마른 결은 처음부터 옅은 얼룩으로만 남는다(1-1 15차 심사 VFX·UX: 걷히는 줄무늬가 진해 다음 예고와 섞였다)
  function traceOf(past,life){return .13*Math.min(1,past/4)*(past<9?1:1-(past-9)/Math.max(1,life-9));}
  /* 먹이 마르는 모습: 면이 제자리에서 붓결을 따라 갈라지며 열 틱 안에 빠진다. 테두리는 판정이 끝나는 틱에 먼저 사라진다.
     (1-2 16차 심사: 네모 판째로 옅어져 아직 아픈 자리로 보였다 → 두 변에서 좁아지게 했더니 17차 심사 세 분야가 각진 끈이 꿈틀거리는 것 같다고 했다) */
  function fade(past,fast){var n=fast?7:SINK;return past<n?(fast?.6:.78)*Math.pow(1-past/n,fast?1.7:1.35):0;} // fast: 다음 예고가 이미 선 자리. 여섯 틱(0.1초)이면 비워 준다(1-2 27차 심사 UX·연출 "끝난 먹이 짙게 남은 채 다음 예고가 켜진다")
  function crackOf(past){return past<SINK?.06+.84*Math.pow(past/SINK,.8):Math.min(.97,.1+past/15);}
  function dryAway(c,st,past,life,seed,K,way){
    var box,L,T,e,a=c.globalAlpha,l,dx,dy;if(!K||!K.dry||!K.ready()||!(life>4))return false;
    c.save();
    if(st.kind==='rect'){box=rectAt(st,st.active);var w=box[2]-box[0],h=box[3]-box[1],wide=w>h;if(Math.min(w,h)<14){c.restore();return false;}L=wide?w:h;T=wide?h:w;
      if(wide){if(st.vx<0){c.translate(box[2],box[1]);c.transform(0,1,-1,0,0,0);}else{c.translate(box[0],box[1]);c.transform(0,1,1,0,0,0);}}
      else if(st.vy<0){c.translate(box[0],box[3]);c.scale(1,-1);}else c.translate(box[0],box[1]);}
    else if(st.kind==='bar'&&st.w>=14){l=barAt(st,st.active);dx=l[2]-l[0];dy=l[3]-l[1];L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;T=st.w;c.transform(-dy,dx,dx,dy,l[0]+dy*T/2-dx*T/2,l[1]-dx*T/2-dy*T/2);L+=T;}
    else{c.restore();return false;}
    /* 판정이 끝난 자리는 바로 옅어진다: 아홉 틱 안에 짙기 15% 밑으로(1-2 13차 심사 UX: 끝난 길의 자국이 아직 아픈 먹으로 보였다). 결은 보스마다 다르다 */
    e=past/life;if(e<1){c.globalAlpha=a*Math.max(fade(past,st.fast),traceOf(past,life)*(st.fast?.4:1));K.dry(c,T,L,crackOf(past),{way:way,seed:seed%97});}
    c.restore();return true;
  }
  /* '지금은 안, 곧 밖'인 공격: 들어와 있어야 하는 동안에는 같은 자리의 다음 붉은 예고가 비켜 있다가, 나갈 때가 되면 선다(1-2 25차 심사 UX·조명 "초록 고리 안이 분홍이다"). 고리가 걷히고도 피할 시간은 40틱 넘게 남는다 */
  function yieldTo(st,T,K){for(var L=K.strokes||[],i=0,z,left;i<L.length;i++){z=L[i];if(z.kind!=='safe'||z.fake||stateOf(z,T)!==2||Math.hypot(z.x-st.x,z.y-st.y)>z.r)continue;left=z.t0+z.warn+z.active-T;return st.t0+st.warn-T-left<30?1:.12+.88*Math.max(0,Math.min(1,1-(left-2)/12));}return 1;}
  /* 안전 고리가 선 자리를 덮는 그다음 예고는 이번 한 방이 지나갈 때까지 물러나 있는다(1-2 27차 심사 UX "고리 위에 붉은 예고가 겹친다"). 고리가 걷히고도 피할 시간이 34틱 넘게 남을 때만 */
  function offHome(st,T,h){var at=st.t0+st.warn,near=at-h.hit<34,k=(T-(near?at-34:h.hit))/8,low=near?.5:.1;if(at<=h.hit+5||k>=1||margin(st,0,h.spot[0],h.spot[1],h.r)>0)return 1;return low+(1-low)*Math.max(0,k);}
  // 갈라진 끝: 창끝이 앞서고 양옆이 뒤따르는 들쭉날쭉한 쐐기. far 쪽(아래 또는 위)만 남기고 자른다
  function tear(c,st,y,far,seed){
    var x0=st.x0-44,x1=st.x1+44,m=(x0+x1)/2,half=(st.x1-st.x0)/2,n,x;c.beginPath();c.moveTo(-60,far);c.lineTo(-60,y-half*1.5);
    for(n=0;n<=12;n++){x=x0+(x1-x0)*n/12;c.lineTo(x,y-Math.min(half*1.5,Math.abs(x-m)*1.25)-(n===6?0:14*chance(n*3.7+seed%53)));}
    c.lineTo(W+60,y-half*1.5);c.lineTo(W+60,far);c.closePath();c.clip();
  }
  // 내리꽂히는 것의 끝이 k 틱에 닿아 있는 높이. 그림(창)과 먹 자국이 같은 값을 쓴다
  function lunge(st,k,n){return st.y0+70+(H-st.y0-70)*Math.pow(Math.min(1,(k+1)/n),1.6);}
  function paintBrush(c,real,T,K,def,B){
    var st=shown(real),state=stateOf(st,T),seed=Math.abs(Math.round(real.t0*7+(real.x0||real.x||0)*3+(real.y0||0)));
    if(state===3){
      var past=T-st.t0-st.warn-st.active,life=dryLife(st,K),quick=life<DRY,gone=past/(quick?8:Math.min(14,life));if(quick){st=Object.create(st);st.fast=true;}if(st.kind==='safe'||past>=life)return;
      if(!(st.trail||def.trail)&&dryAway(c,st,past,Math.min(life,K.end-st.t0-st.warn-st.active),seed,B,(+K.stage||0)%3))return;if(!(st.trail||def.trail)&&st.kind==='disc'&&B.disc)return dryDisc(c,st,past,Math.min(life,K.end-st.t0-st.warn-st.active),seed,B,K);if(gone>=1)return;
      // trail: 그림이 몸인 대응은 자국도 그 그림이 마르며 남는다(먹 띠로 바뀌면 다른 공격처럼 보였다)
      if((st.trail||def.trail)&&def.art){c.save();try{def.art(c,st,{live:true,fade:.5*(1-gone)*(1-gone),f:1,k:st.active,T:T,rect:st.kind==='rect'?rectAt(st,st.active):null,bar:st.kind==='bar'?barAt(st,st.active):null,span:st.kind==='bar'?barAt(real,st.active):null},K);}finally{c.restore();}return;}
      if(!soak(c,st,st.active,B,seed,.55*(1-gone)*(1-gone),0))fill(c,st,st.active,B,seed,.5*(1-gone)*(1-gone),1,.3,K.hz);return;
    }
    var l=T-st.t0,live=state===2,k=live?l-st.warn:0,f=live?1:l/Math.max(1,st.warn),veil=1,hush=0,body=st.body!=null?st.body:def.body==null||(st.art&&st.art!==def.art)?1:def.body; // body: 그림이 몸을 대신하는 대응은 먹 면을 그만큼만 깐다 함수면 지금 그릴 수 있는 그림에 맞춰 정한다
    if(typeof body==='function')body=body(K);
    if(st.fake){if(live||f>.9)return;veil=f>.62?1-(f-.62)/.28:1;}
    else if(!live&&K.hot>0&&st.kind!=='safe')hush=Math.min(1,K.hot/7)*(1-Math.max(0,Math.min(1,(f-.7)/.22))); // 지금 맞는 먹이 깔려 있는 동안 다음 예고는 옅게 물러나 있다: 지금 안전한 자리가 붉게 덮여 어디로 가라는지 헷갈렸다(1-1 10차 심사)
    // 먼저 맞을 것이 남아 있으면 그다음 예고는 물러나 있고 그림도 아직 없다(1-1 12차 심사 UX·조명: 지금 비어 있는 길에 다음 창 그림이 떠 있어 막힌 길로 읽혔다). 먼저 것이 맞는 순간 제 모습으로 나온다
    var late=!live&&!st.fake&&st.kind!=='safe'&&K.next<1e8?Math.max(0,Math.min(1,(st.t0+st.warn-K.next-14)/12)):0;hush=Math.max(hush,late);var big=st.kind==='rect'&&Math.min(Math.abs(st.x1-st.x0),Math.abs(st.y1-st.y0))>150;veil*=1-.3*hush;HUSH=big?hush:hush*.68; // 좁은 예고는 물러나 있어도 속이 비지 않는다: 가는 줄 두 가닥만 남으면 줄 사이가 위험한지 줄이 위험한지 몰랐다(1-2 23차 심사 UX)
    
    if(!live&&st.kind==='disc')veil*=yieldTo(st,T,K);if(!live&&K.home&&st.kind!=='safe')veil*=offHome(st,T,K.home);
    c.save();c.globalAlpha=veil;
    if(st.kind==='safe'){
      var sx=st.x+st.vx*k,sy=st.y+st.vy*k,help=st.fake||(!live&&st.veil&&f<st.veil)?'ink':K.mono?'paper':'jade';
      if(!live&&(st.vx||st.vy)){B.seg(c,st.x,st.y,st.x+st.vx*st.active,st.y+st.vy*st.active,2.4,{broken:true,tone:help,alpha:.7});B.ring(c,st.x+st.vx*st.active,st.y+st.vy*st.active,st.r,{tone:help,alpha:.4});}
      // 바깥은 먹 번짐으로 어두워지고 안은 한지 그대로 남는다.
      gloomAt(c,st,T,K,veil);c.globalAlpha=veil;
      if(live)storm(c,st,sx,sy,k,K);
      haven(c,B,sx,sy,st.r,help,f,live,live?1-k/st.active:0,seed);
    }else{
      if(!live&&(st.vx||st.vy||st.om||st.dr))preview(c,st,T,f,B,seed);
      if(live&&(st.vx||st.vy)&&(st.kind==='rect'||st.kind==='disc'))road(c,st,k,B,seed);
      // 그림이 몸인 획 밑에는 한지 네모를 깔지 않는다(1-2 13차 심사: 큰 붓 획 둘레에 기울어진 네모가 비쳤다). 그림이 다 펼쳐질 때까지 붉은 예고가 남아 자리를 알린다
      var bare=live&&body<.2&&(st.kind==='rect'||st.kind==='bar');
      if(bare){if(k<8){c.save();c.globalAlpha*=1-k/8;omen(c,st,k,B,seed,1);c.restore();}}else if(live)ghost(c,st,k,B,seed+3,.5,'paper');
      if(live){
        /* 내리꽂히는 창이 지나간 만큼만 갈라진다(28차 심사 VFX "창이 닿기 전에 틈이 이미 다 벌어져 있다"). 아직 안 갈라진 아래쪽은 붉은 예고가 그대로 남아 위험을 말한다 */
        var cut=def.plunge&&st.kind==='rect'&&!st.vx&&!st.vy&&k+1<def.plunge?lunge(st,k,def.plunge):null;
        if(cut!=null){c.save();tear(c,st,cut,LOW+80,seed);omen(c,st,k,B,seed,1);c.restore();tear(c,st,cut,HIGH-60,seed);}
        if(st.kind==='disc')burst(c,st,k,K,seed);
        var wet=soak(c,st,k,B,seed,.96*body);if(!wet)fill(c,st,k,B,seed,.92*body,1,.6,K.hz);
        if(wet&&body>.4)engrave(c,st,k,K,seed);
        if(k<20&&c.ellipse)spray(c,st,k,seed,K);
        if(wet&&body>.4)slam(c,st,k,B,seed);else if(k<5&&!bare)ghost(c,st,k,B,seed,.6*(1-k/5),'paper');
        if(body&&!wet)rim(c,st,k,B,seed,4.4,false,.25+.75*body); // 0이면 그림이 판정 자리를 다 채운다(성벽 돌담)
      }else{
        omen(c,st,k,B,seed,f); // 물이 마르며 고인 자국이 곧 테두리다. 붉은 선을 따로 두르지 않는다
      }
    }
    c.restore();
    var art=late>.5||!live&&!st.fake&&st.kind!=='safe'&&K.hot>3&&f<.6?null:st.art||def.art; // 지금 맞는 것이 걷히기 전에는 다음 것의 그림을 세우지 않는다: 안전한 칸마다 흐린 동전이 떠 모든 칸이 위험해 보였다(1-2 23차 심사 UX)
    if(art&&st.kind==='safe'&&def.crest!==false)return crest(c,B,art,st,sx,sy,{live:live,f:f,k:k,T:T,rect:null,bar:null,span:null},K,veil);
    if(art){c.save();try{art(c,st,{live:live,f:f,k:k,T:T,rect:st.kind==='rect'?rectAt(st,k):null,bar:st.kind==='bar'?barAt(st,k):null,span:st.kind==='bar'?barAt(real,k):null},K);}finally{c.restore();}}
    if(live&&k<4&&st.kind==='disc')B.disc(c,st.x+(st.vx||0)*k,st.y+(st.vy||0)*k,(st.r+(st.dr||0)*k)*(.8+.12*k),{tone:'paper',alpha:.9*(1-k/4),seed:seed}); // 터지는 첫 순간의 흰 섬광
  }
  /* 원이 터지는 순간(1-1 12차 심사 VFX: 작은 원 공격이 검은 동그라미로 바뀔 뿐이었다): 밑으로 먹이 사방에 튀고 잔 방울이 날아간다. 14틱이면 스러진다 */
  function burst(c,st,k,K,seed){
    var F=K.fx,R=st.r+(st.dr||0)*k,x=st.x+(st.vx||0)*k,y=st.y+(st.vy||0)*k,u,out,n,i,a,d,z;if(!F||!F.put||k>=14||K.mono)return;u=k/14;out=1-Math.pow(1-u,3);
    F.put(c,'splat',x,y,R*(2.3+1.1*out),{mid:true,rot:seed*.7,alpha:.85*(1-u)});n=R>60?11:7;
    for(i=0;i<n;i++){a=(i+.6*chance(i*3.1+seed%31))*TAU/n;d=R*(.9+(.5+.5*chance(i*5.3+seed%17))*out);z=Math.min(13,R*.24)*(1-.75*u)*(.6+.7*chance(i*7.7));K.brush.disc(c,x+Math.cos(a)*d,y+Math.sin(a)*d,z/2,{alpha:.9*(1-u*u),seed:i});}
  }
  // 원이 걷힌다: 가운데부터 말라 둥근 물 자국만 남았다가 스러진다
  function dryDisc(c,st,past,life,seed,B,K){
    var k=st.active,e=past/life,x=st.x+(st.vx||0)*k,y=st.y+(st.vy||0)*k,R=st.r+(st.dr||0)*k,a=c.globalAlpha;if(e>=1)return;
    var F=K&&!K.mono&&K.fx,u,i,t,d;if(F&&F.put){ // 둥근 판이 아니라 튄 먹 자국으로 걷힌다: 매끈하거나 나이테 진 원은 나무토막이나 갈색 공으로 보였다(1-2 18차 심사 VFX)
      u=Math.min(1,past/(st.fast?6:SINK));if(u>=1)return;F.put(c,'splat',x,y,R*(2.15+.3*u),{mid:true,rot:seed*.7,alpha:a*.8*Math.pow(1-u,1.5)});
      for(i=0;i<7;i++){t=(i+.5*chance(i*3.7+seed%29))*TAU/7;d=R*(.5+.55*chance(i*5.9+seed%23)+.16*u);B.disc(c,x+Math.cos(t)*d,y+Math.sin(t)*d,(1.6+R*.05*chance(i*2.3+seed%13))*(1-.5*u),{alpha:a*.85*(1-u),seed:i});}return;}
    a*=Math.max(fade(past,st.fast),traceOf(past,life));if(!(a>0))return;
    c.save();c.globalAlpha=Math.min(1,a*1.25);if(!B.dryRound||!B.dryRound(c,x,y,R*(1+.05*e),crackOf(past),{seed:seed%97})){c.globalAlpha=1;B.disc(c,x,y,R,{alpha:a,seed:seed,spin:seed});}c.restore();
  }
  /* 보스의 표식은 고리 밖에 작은 쪽지로 건다(1-1 7차 심사: 고리 안 그림이 보스마다 달라 무엇이 안전한 자리인지 다시 읽어야 했다). 고리 안은 늘 빈 한지다. 거짓 자리만 안에 빗금이 그어진다 */
  var CREST=13;
  function crest(c,B,art,st,x,y,i,K,veil){
    var up=y-st.r-CREST-4>CREST+6,cy=up?y-st.r-CREST-3:y+st.r+CREST+3,z=CREST*1.5/st.r;if(i.live&&i.k>24)veil*=Math.max(.35,1-(i.k-24)/20);
    c.save();c.globalAlpha=veil;
    if(st.fake&&i.f>.35)B.seg(c,x-st.r*.55,y-st.r*.55,x+st.r*.55,y+st.r*.55,8,{seed:5,one:true,alpha:Math.min(1,(i.f-.35)*6)});
    B.disc(c,x,cy,CREST+3,{tone:'paper',alpha:.92,seed:4});
    c.translate(x,cy);c.scale(z,z);c.translate(-x,-y);c.beginPath();c.rect(x-CREST/z,y-CREST/z,CREST*2/z,CREST*2/z);c.clip();
    try{art(c,st,i,K);}finally{c.restore();}
  }
  /* 들어와야 하는 자리의 한 가지 모양(1-1 8차 심사: 피할 자리와 같은 붉은 고리라 헷갈렸다 → 안전한 자리는 보상과 같은 비취색, 붉은색은 피할 자리에만. 6차 심사 두 분야: 공격마다 고리가 달라 뜻을 다시 배워야 했다): 속은 밝은 한지, 붓 고리 하나, 네 쪽에서 안을 가리키는 붓 자국. live 면 남은 시간만큼 바깥 가는 고리가 줄어든다 */
  function haven(c,B,x,y,r,tone,f,live,left,seed){
    var a=c.globalAlpha,o={tone:tone,seed:2,alpha:live?1:.55+.45*f},d=r-8;
    /* 오려 붙인 흰 종이가 아니라 바닥이 비치는 빛 웅덩이다(1-2 20차 심사 조명): 속은 반만 덮고, 가운데에서 번진 빛이 고리 밖까지 새어 나온다 */
    B.disc(c,x,y,r*1.02,{tone:'frost',alpha:live?.48:.56+.14*f,seed:seed||0});c.globalAlpha=a; // 붉은 예고 위에 서도 속이 분홍으로 보이지 않게 푸른 기가 도는 맑은 빛으로(1-2 25차 심사 UX·조명: 23·31스테이지)
    if(c.createRadialGradient){var lit=c.createRadialGradient(x,y,r*.1,x,y,r*1.5);if(lit&&lit.addColorStop){lit.addColorStop(0,'rgba(232,248,234,'+(live?.42:.24+.16*f).toFixed(3)+')');lit.addColorStop(.62,'rgba(226,244,230,'+(live?.34:.18).toFixed(3)+')');lit.addColorStop(1,'rgba(226,244,230,0)');c.fillStyle=lit;c.fillRect(x-r*1.5,y-r*1.5,r*3,r*3);}}
    if(live){B.ring(c,x,y,r+2,{tone:tone});B.ring(c,x,y,r+9,{tone:tone,thin:true,alpha:.7,reveal:left,under:0});}
    else{B.ring(c,x,y,r+5,{tone:'paper',under:0,alpha:.8});B.ring(c,x,y,r+2,{tone:tone,alpha:.34,under:.5});B.ring(c,x,y,r+2,{tone:tone,under:.9,reveal:Math.max(.08,f)});} // 초록 바닥(8·30스테이지)에서도 갈리도록 한지빛 테를 먼저 두른다(28차 심사 조명)
    if(r<20)return;
    B.tip(c,Math.min(W-14,x+d),y,-1,0,7,2.6,o);B.tip(c,Math.max(14,x-d),y,1,0,7,2.6,o);B.tip(c,x,Math.min(H-14,y+d),0,-1,7,2.6,o);B.tip(c,x,Math.max(14,y-d),0,1,7,2.6,o);
  }
  /* 들어와야 하는 자리 바깥의 어둠(1-1 6차 심사 세 분야: 판 크기의 잿빛 네모가 위아래에서 일자로 끊겼다): 그 자리에서 멀어질수록 짙어지는 먹빛이고, 보스 둘레는 걷혀 있다.
     판보다 큰 작은 그림 한 장에 섞어 한 번만 얹는다. 앱이 같은 그림을 판 밖 여백에도 얹어(paint 의 pad) 끝이 보이지 않는다 */
  // 어둠은 쪽빛 섞인 먹이다: 누런 종이 위에서 순수한 먹빛은 흙탕물처럼 갈회색이 됐다(1-1 8차 심사)
  var GLOOM_K=.3,GLOOM_TOP=150,GLOOM_LOW=170,GLOOM_SIDE=30,gloomCv=null;
  function gloomAt(c,st,T,K,veil){
    var state=stateOf(st,T),l=T-st.t0,live=state===2,k=live?l-st.warn:0,f=live?1:l/Math.max(1,st.warn),B=K.brush;if(!B||state!==1&&state!==2||st.fake||typeof document==='undefined')return;
    if(!live&&st.veil&&f<st.veil)return; // 어느 쪽이 진짜인지 아직 숨긴 동안에는 어둠도 말하지 않는다
    var x=st.x+st.vx*k,y=st.y+st.vy*k,red=!live&&!K.mono,rgb=red?'176,48,38':'18,22,48',a=live?.3+.24*Math.min(1,k/7):.06+.2*f,w=Math.round((W+GLOOM_SIDE*2)*GLOOM_K),h=Math.round((H+GLOOM_TOP+GLOOM_LOW)*GLOOM_K),g,q,b=K.boss;
    if(!gloomCv){gloomCv=document.createElement('canvas');gloomCv.width=w;gloomCv.height=h;}
    g=gloomCv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.fillStyle='rgba(0,0,0,0)';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';g.setTransform(GLOOM_K,0,0,GLOOM_K,GLOOM_SIDE*GLOOM_K,GLOOM_TOP*GLOOM_K);
    q=g.createRadialGradient(x,y,st.r*.84,x,y,470);q.addColorStop(0,'rgba('+rgb+',0)');q.addColorStop(Math.min(.2,st.r*.18/(470-st.r*.84)),'rgba('+rgb+','+(a*.34).toFixed(3)+')');q.addColorStop(.3,'rgba('+rgb+','+(a*.72).toFixed(3)+')');q.addColorStop(1,'rgba('+rgb+','+a.toFixed(3)+')');g.fillStyle=q;g.fillRect(-GLOOM_SIDE,-GLOOM_TOP,W+GLOOM_SIDE*2,H+GLOOM_TOP+GLOOM_LOW);
    g.globalCompositeOperation='destination-out';
    if(b){q=g.createRadialGradient(b.x,b.y,30,b.x,b.y,135);q.addColorStop(0,'rgba(0,0,0,.72)');q.addColorStop(.5,'rgba(0,0,0,.5)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(b.x-136,b.y-136,272,272);}
    q=B.pattern(g,'paper','wash');if(q){g.globalAlpha=.2;g.fillStyle=q;g.fillRect(-GLOOM_SIDE,-GLOOM_TOP,W+GLOOM_SIDE*2,H+GLOOM_TOP+GLOOM_LOW);g.globalAlpha=1;} // 물이 고르지 않게 번진 결
    c.globalAlpha=veil;c.drawImage(gloomCv,-GLOOM_SIDE,-GLOOM_TOP,W+GLOOM_SIDE*2,H+GLOOM_TOP+GLOOM_LOW);c.globalAlpha=1;
  }
  /* 원 바깥을 쓸어 내는 붓질(1-1 10차 심사 "들어가야 하는 공격은 맞는 순간에도 판이 비어 있다"): 그 보스의 굵은 붓결이 비스듬히 판을 휩쓸고, 원이 그것을 밀어낸다.
     맞는 자리는 원 바깥 전체 그대로다(판정은 모른다). 한 획을 네 가닥으로 나눠 붓끝이 들쭉날쭉하게 나간다 */
  var STORM_K=1.5,STORM_BOX=[-30,-150,420,960],stormCv=null,stormKey='',STRIP=[1344,150,112],strip=null,stripTile=null;
  // 그 보스의 붓결을 먹 몸 위에 얹은 띠 한 장. 결만 깔면 흰 빗줄기가 되고, 결이 짙으면 잔선이 보스보다 밝다(1-1 11차 심사)
  function stripFor(K,tile){
    if(stripTile===tile)return strip;if(!strip)strip=document.createElement('canvas');strip.width=STRIP[0];strip.height=STRIP[1];var g=strip.getContext('2d');
    g.save();g.translate(0,STRIP[1]/2);K.brush.beam(g,0,STRIP[0],STRIP[2]);g.restore();g.globalAlpha=tile.drawn==='asmodeus'||tile.drawn==='p7_shadow'?.3:.62;g.drawImage(tile,0,0,tile.width,tile.height,0,(STRIP[1]-STRIP[2])/2+6,STRIP[0],STRIP[2]-12);stripTile=tile;return strip;
  }
  // 길 pts 를 따라 띠를 감는다. head 는 지금까지 지나간 몫, half(t) 는 자리마다의 굵기 몫
  function ribbon(g,S,pts,wide,head,seed,half){
    var i,n=pts.length,L=[0],k=STRIP[2]/wide,at,end,a,b,d,sx,h,t,f,fine=[pts[0]],run=0,all=0,j,m;
    // 가늘어지는 두 끝은 잘게 나눠 긋는다: 마디가 길면 폭이 계단으로 줄어 모서리가 층졌다(1-1 12차 심사)
    for(i=1;i<n;i++)all+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);all*=head;
    for(i=1;i<n;i++){a=pts[i-1];b=pts[i];d=Math.hypot(b[0]-a[0],b[1]-a[1]);m=run<wide*.95||run+d>all-wide*1.25&&run<all?Math.ceil(d/2.5):1;for(j=1;j<=m;j++)fine.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m]);run+=d;}pts=fine;n=pts.length;
    for(i=1;i<n;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));end=L[n-1]*head;at=(seed*211)%STRIP[0];if(!(end>2))return;
    for(i=1;i<n&&L[i-1]<end;i++){a=pts[i-1];b=pts[i];d=Math.min(L[i],end)-L[i-1];t=L[i-1]/L[n-1];f=half?half(t):1;f*=Math.min(1,Math.pow((end-L[i-1])/(wide*1.1),.6))*Math.min(1,.45+L[i-1]/(wide*.9));h=STRIP[1]/k*f;if(h<1)continue;sx=(at+L[i-1]*k)%STRIP[0];
      var ang=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=pts[i+1]||b,turn=i+1<n?Math.abs(Math.atan2(nx[1]-b[1],nx[0]-b[0])-ang):0;if(turn>Math.PI)turn=TAU-turn;var lap=1+Math.min(18,h*.5*turn); // 굽이에서는 바깥쪽이 벌어지지 않게 그만큼 더 겹친다
      if(sx+(d+lap)*k>STRIP[0])sx=STRIP[0]-(d+lap)*k;g.save();g.translate(a[0],a[1]);g.rotate(ang);g.drawImage(S,sx,0,(d+lap)*k,STRIP[1],0,-h/2,d+lap,h);g.restore();}
  }
  function turnPath(list,r){ // 꺾인 길을 둥글게 돌려 잇는다
    var out=[],i,a,b,c,j,l1,l2,q,p;for(i=0;i<list.length;i++){b=list[i];a=list[i-1];c=list[i+1];if(!a||!c){if(!a)out.push(b.slice());else line2(out,b);continue;}l1=Math.hypot(b[0]-a[0],b[1]-a[1]);l2=Math.hypot(c[0]-b[0],c[1]-b[1]);q=[b[0]-(b[0]-a[0])/l1*r,b[1]-(b[1]-a[1])/l1*r];p=[b[0]+(c[0]-b[0])/l2*r,b[1]+(c[1]-b[1])/l2*r];line2(out,q);for(j=1;j<=8;j++){var t=j/8,u=1-t;out.push([u*u*q[0]+2*u*t*b[0]+t*t*p[0],u*u*q[1]+2*u*t*b[1]+t*t*p[1]]);}}return out;
  }
  function line2(out,b){var a=out[out.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/16)),j;for(j=1;j<=n;j++)out.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);}
  /* 보스마다 붓이 지나가는 길이 다르다: 15 는 휘감기는 비단, 20·23 은 직각으로 꺾이는 회로, 31 은 보스에게서 뻗는 사슬, 44 는 내리는 긴 그림자, 49 는 옆으로 밀려오는 물결 */
  var STORM_WAYS={
    silk:function(b,dir){var out=[],i,y,p;for(i=0;i<6;i++){p=[];for(y=-150;y<=812;y+=14)p.push([-34+i*84+34*Math.sin(y/118+i*1.15)*dir+(y-320)*.1*dir,y]);out.push({pts:p,wide:[86,50,98,46,90,58][i],late:[0,3,1,5,2,4][i]});}return out;},
    circuit:function(b,dir,tall){var out=[],i,x,y,X=function(v){return dir>0?v:W-v;},rows=tall?[[28,90,392],[112,250,-34],[196,400,392],[286,560,-34],[60,700,392],[338,150,392]]:[[-34,96,330],[-34,236,74],[-34,392,290],[-34,560,140],[-34,700,350],[-34,20,210]];
      for(i=0;i<rows.length;i++){x=rows[i];out.push({pts:turnPath(tall?[[X(x[0]),-152],[X(x[0]),x[1]],[X(x[2]),x[1]]]:[[X(x[0]),x[1]],[X(x[2]),x[1]],[X(x[2]),i%2?812:-152]],30),wide:[70,54,76,58,66,46][i],late:[0,2,1,3,2,4][i]});}return out;},
    fan:function(b){var out=[],i,j,p,t,n=9;for(i=0;i<n;i++){t=Math.PI*(-.14+1.28*i/(n-1));p=[];for(j=3;j<=58;j++)p.push([b.x+Math.cos(t)*j*15,b.y+Math.sin(t)*j*15]);out.push({pts:p,wide:84,late:Math.abs(i-4)*.9,half:function(u){return .34+.95*u;}});}return out;},
    fall:function(b,dir){var out=[],i,y,p,x,L;for(i=0;i<9;i++){p=[];x=-16+i*49;L=[720,930,560,860,640,960,600,880,690][i];for(y=0;y<=L;y+=15)p.push([x+y*.05*dir,-152+y]);out.push({pts:p,wide:[58,34,64,40,70,36,60,44,56][i],late:[2,0,4,1,3,0,5,2,1][i]});}return out;},
    wave:function(b,dir){var out=[],i,x,p,y;for(i=0;i<9;i++){p=[];y=-112+i*108;for(x=-40;x<=402;x+=12)p.push([i%2?W-x:x,y+17*Math.sin(x/46+i*1.9)+9*Math.sin(x/21+i)]);out.push({pts:p,wide:[78,60,84,64,80,58,86,62,76][i],late:Math.abs(i-4)*.8});}return out;}
  };
  var STORM_OF={14:['silk'],19:['circuit',true],22:['circuit',false],30:['fan'],43:['fall'],48:['wave']};
  function storm(c,st,x,y,k,K){
    var tile=K.storm&&K.storm(),out=Math.max(0,Math.min(1,(st.active-k)/9)),b=K.boss||{x:W/2,y:150},X=STORM_BOX,grow=Math.min(k,18),key,g,q,way=STORM_OF[K.stage]||['silk'],dir=(st.t0+Math.round(st.x))%2?1:-1,S,i,p,list;if(!tile||!(out>0)||typeof document==='undefined')return;
    key=[K.stage,st.t0,Math.round(grow*2)].join();
    if(!stormCv){stormCv=document.createElement('canvas');stormCv.width=X[2]*STORM_K;stormCv.height=X[3]*STORM_K;}
    if(stormKey!==key){stormKey=key;S=stripFor(K,tile);g=stormCv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,stormCv.width,stormCv.height);g.setTransform(STORM_K,0,0,STORM_K,-X[0]*STORM_K,-X[1]*STORM_K);
      list=STORM_WAYS[way[0]](b,dir,way[1]);for(i=0;i<list.length;i++){p=Math.max(0,Math.min(1,(grow-list[i].late)/12));if(p>0){g.globalAlpha=1;ribbon(g,S,list[i].pts,list[i].wide,1-Math.pow(1-p,2.2),i*3+1,list[i].half);}}
      g.globalAlpha=1;g.globalCompositeOperation='destination-out'; // 휘두르는 보스와 체력 막대는 가리지 않는다
      q=g.createRadialGradient(b.x,b.y,58,b.x,b.y,158);q.addColorStop(0,'rgba(0,0,0,.94)');q.addColorStop(.55,'rgba(0,0,0,.72)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(b.x-160,b.y-160,320,320);g.globalCompositeOperation='source-over';}
    c.save();c.beginPath();c.rect(-60,-260,W+120,H+520);c.moveTo(x+st.r+7,y);c.arc(x,y,st.r+7,0,TAU,true);c.clip('evenodd');c.globalAlpha*=out*.93;c.drawImage(stormCv,X[0],X[1],X[2],X[3]);c.restore();
  }
  function paintStroke(c,st,T,K,def){
    var state=stateOf(st,T);if(state===0||st.kind==='hold')return;
    if(st.fake&&state!==1)return;
    if(K.brush)return paintBrush(c,st,T,K,def,K.brush);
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
    if(art){c.save();try{art(c,st,{live:live,f:f,k:k,T:T,rect:st.kind==='rect'?rectAt(st,k):null,bar:st.kind==='bar'?barAt(st,k):null,span:st.kind==='bar'?barAt(st,k):null},K);}finally{c.restore();}}
  }
  /* 판의 절반 넘게 덮는 공격의 빈 길(1-1 11차 심사 "어디가 안전한지 붉은 자리를 다 읽은 뒤에야 안다"): 대피 자리와 같은 비취색 붓 선이 빈 길의 안쪽을 따라 선다.
     움직이지 않는 네모끼리만 셈한다. 도는 획이나 원이 섞이거나 대응이 제 표시를 가졌으면 그리지 않는다 */
  function presses(st){return st.kind==='rect'&&!!(st.vx&&!st.vy&&st.y1-st.y0>H*.4||st.vy&&!st.vx&&st.x1-st.x0>=W-4);} // 벽째로 밀려오는 획: 멈출 자리까지를 위험으로 셈하면 남는 길이 정해진다
  function sweepOf(st){var a=rectAt(st,0),b=rectAt(st,st.active);return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];}
  function openings(c,q,K){
    var B=K.brush,T=q.age,hit=1e9,i,st,at,f=0,cov=0,edge=0,gap=[],flat=null,top=0,low=LOW,a=[],far,wet=99,r,on,still=false,later=99,next=[];if(!B||K.mono)return false;
    for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.kind==='safe'||st.kind==='hold')return false;if(st.fake)continue;on=stateOf(st,T);
      if(on===2){if(!presses(st)){if(st.kind!=='rect'||st.vx||st.vy||st.om)return false;still=true;}hit=Math.min(hit,T);}else if(on===1)hit=Math.min(hit,st.t0+st.warn);else if(on===3)wet=Math.min(wet,T-st.t0-st.warn-st.active);}
    wet=Math.max(0,Math.min(1,(wet-3)/6));if(!wet)return true; // 방금 맞은 먹이 마르기 전에는 열린 길이라고 하지 않는다(1-2 17차 심사 UX: 덜 걷힌 먹에 초록 테두리가 둘렸다)
    for(i=0;i<q.strokes.length;i++){st=q.strokes[i];at=st.t0+st.warn;on=stateOf(st,T);if(st.fake||on!==1&&on!==2||on===1&&at>hit+5&&!still)continue;if(still&&on===1&&(st.kind!=='rect'||st.vx||st.vy)){later=Math.min(later,at-T);if(st.kind==='rect')next.push(rectAt(st,0));else if(st.kind==='bar')next.push([Math.min(st.x0,st.x1),Math.min(st.y0,st.y1),Math.max(st.x0,st.x1),Math.max(st.y0,st.y1)]);else if(later<46)return false;continue;}if(st.kind!=='rect'||(st.vx||st.vy||st.om)&&!presses(st))return false;r=sweepOf(st);
      var broad=r[0]<=3&&r[2]>=W-3,tall=!broad&&r[3]>=H-44&&r[1]<=H*.6;if(tall===broad||flat!=null&&flat!==broad)return false;flat=broad;f=Math.max(f,on===2?1:(T-st.t0)/Math.max(1,st.warn));if(tall)top=Math.max(top,r[1]);a.push(broad?[r[1],r[3]]:[Math.max(0,r[0]),Math.min(W,r[2])]);}
    if(!a.length)return false;far=flat?H:W;edge=flat?Math.min.apply(null,a.map(function(z){return z[0];})):0;a.sort(function(m,n){return m[0]-n[0];});
    for(i=0;i<a.length;i++){if(a[i][0]-edge>=30)gap.push([edge,a[i][0]]);cov+=Math.max(0,Math.min(far,a[i][1])-Math.max(edge,a[i][0]));edge=Math.max(edge,a[i][1]);}
    if(far-edge>=30)gap.push([edge,far]);if(cov<far*.42||!gap.length||gap.length>3)return false;
    gap=gap.filter(function(z){return !next.some(function(r){var lo=flat?r[1]:r[0],hi=flat?r[3]:r[2];return lo<z[1]-4&&hi>z[0]+4;});});if(!gap.length)return false; // 이어서 올 것이 서 있는 길은 가리키지 않는다(그때는 고리가 살 자리를 짚는다)
    c.save();c.globalAlpha=Math.min(1,.25+f*1.1)*wet*Math.max(0,Math.min(1,(later-16)/24)); // 곧 다른 것이 이 길로 오면 초록은 먼저 물러난다
    // 지나갈 길은 한지가 환하게 드러난 자리다(1-1 12차 심사: 비취 줄 두 가닥만으로는 빈 길인지 몰랐다). 바탕이 살구빛이면 더 환하게: 붉은 면과 밝기로 갈린다(1-2 19차 심사 조명)
    gap.forEach(function(z,n){c.save();c.globalAlpha*=.62+.2*(B.warmth&&B.warmth()||0);if(flat)B.area(c,0,z[0]+5,W,z[1]-5,{tone:'paper',base:.9,reveal:0});else{B.area(c,z[0]>1?z[0]+5:-1,top+8,z[1]<W-1?z[1]-5:W+1,low,{tone:'paper',base:.9,reveal:0,soft:top>1?190:0});}c.restore();});
    gap.forEach(function(z,n){for(var e=0;e<2;e++){var p=e?z[1]-6:z[0]+6;if(p<9||p>far-9)continue;
      if(flat)B.seg(c,14,p,W-14,p,3.6,{tone:'jade',seed:n*2+e,one:true,under:.5});else B.seg(c,p,top+16,p,low-3,3.6,{tone:'jade',seed:n*2+e,one:true,under:.5});}});
    c.restore();return true;
  }
  /* 피할 자리 표시 하나로(1-2 22차 심사 UX "초록 표시가 있는 공격과 없는 공격이 섞여 규칙으로 배우지 못한다"): 제 표시도 빈 길도 없는 큰 공격이면, 영웅에게서 가장 가까운 안전한 자리에 같은 비취색 고리를 세운다.
     한 방마다 한 번만 고르고 그 자리를 지킨다. 다음 한 방에도 살 자리면 옮기지 않는다. 영웅 둘레가 별로 덮이지 않는 작은 공격에는 세우지 않는다(서 있는 자리가 맞을 자리면 아무리 가는 공격이라도 세운다. 둘레에 없으면 더 멀리까지 찾는다: 1-3 29차 심사 UX "20·26·27·43 스테이지에는 표시가 없다") */
  var ROOM_R=25,ROOM_MIN=15,AROUND=126,FAR=198,NEED=.3,homes=typeof WeakMap==='function'?new WeakMap():null;
  function livesAt(q,x,y,pr,from,to){ // from~to 틱 사이에 이 자리가 얼마나 여유로운가(가장 좁을 때의 거리)
    var m=1e9,i,st,a,b,t;for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold')continue;a=Math.max(from,st.t0+st.warn);b=st.t0+st.warn+st.active-1;if(a>to||a>b)continue;if(!(st.vx||st.vy||st.om||st.dr))b=Math.min(b,to); // 움직이는 획은 지나갈 길 전부를 본다
      
      for(t=a;;t=Math.min(b,t+5)){m=Math.min(m,margin(st,t-st.t0-st.warn,x,y,pr));if(m<=0)return m;if(t>=b||!(st.vx||st.vy||st.om||st.dr))break;}}
    return m;
  }
  /* 영웅이 그 자리까지 걸어가는 길에 지금 맞는 것·곧 맞을 것이 있는가(1-2 27차 심사 UX "고리가 붉은 띠 건너편에 선다"). 지나갈 때 맞으면 1, 아직 마르지 않은 붉은 자리를 건너기만 하면 .5(이미 그 안에 서 있으면 .15) */
  function wayBad(q,p,x,y,T){
    var d=Math.hypot(x-p.x,y-p.y),n=Math.ceil(d/20),i,k,st,t,at,bad=0;for(k=1;k<n;k++){t=T+d*k/n/2.2;for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold'||st.kind==='safe')continue;at=st.t0+st.warn;if(at>t+6||at+st.active<=t||margin(st,Math.max(0,t-at),p.x+(x-p.x)*k/n,p.y+(y-p.y)*k/n,3)>0){if(stateOf(st,T)===1&&margin(st,0,p.x+(x-p.x)*k/n,p.y+(y-p.y)*k/n,0)<=0)bad=margin(st,0,p.x,p.y,0)<=0?Math.max(bad,.15):.5;continue;}return 1;}}
    return bad;
  }
  /* 고리는 그 한 방의 먹이 다 걷힐 때까지 선다(1-3 28차 심사 UX "떨어지는 순간 고리가 흐려진다"): 맞고 20틱이면 스러져, 먹이 아직 아픈 동안 어디가 안전한지 사라졌다. 그사이 다른 것이 이 자리로 오면 그 앞에서 멈춘다 */
  function stay(q,h,T){
    var end=0,i,st,at;for(i=0;i<q.strokes.length;i++){st=q.strokes[i];at=st.t0+st.warn;if(!st.fake&&st.kind!=='hold'&&at<=h.hit+6&&at+st.active>h.hit)end=Math.max(end,at+st.active);}
    end=Math.min(end,h.hit+90);while(h.until<end&&livesAt(q,h.spot[0],h.spot[1],Math.max(3,h.r-8),T,h.until+6)>0)h.until+=6;return h;
  }
  function homeOf(q,p){
    var T=q.age,hit=1e9,end=0,i,st,at,on,h=homes&&homes.get(q),n=0,bad=0,a,r,x,y,m,v,best=null,top=-1e9,until,way,tight=null,low=-1e9,key,was;if(!homes)return null;
    for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold')continue;on=stateOf(st,T);at=st.t0+st.warn;if(on===1)hit=Math.min(hit,at);else if(on===2)end=Math.max(end,at+st.active);}
    if(h&&h.spot&&T<h.until&&livesAt(q,h.spot[0],h.spot[1],3,T,h.until)>0&&(hit>1e8||h.hit===hit))return h; // 한번 짚은 자리는 제 몫이 끝날 때까지 지킨다
    if(hit>1e8&&!end)return null;key=hit>1e8?-end:hit;
    if(h&&h.key===key&&(T<h.until||!h.kept))return h.spot?h:null;
    if(hit<1e8&&h&&h.spot&&livesAt(q,h.spot[0],h.spot[1],h.r-6,T,hit+20)>0){h.hit=hit;h.key=key;h.until=hit+20;h.kept=false;return stay(q,h,T);}
    until=hit>1e8?end:hit+20;was=h&&h.spot&&T<h.until?h:null;h={key:key,hit:hit>1e8?until:hit,from:T,until:until,spot:null,r:ROOM_R};homes.set(q,h);function none(){if(was){was.key=key;was.kept=true;homes.set(q,was);}return was;} // 새 자리를 못 찾으면 짚어 둔 자리를 마저 지킨다
    if(until-T<(hit>1e8?24:38))return none();
    for(r=0;r<=AROUND||r<=FAR&&!best&&!tight;r+=18)for(i=0,a=r?Math.round(r*.36):1;i<a;i++){x=p.x+Math.cos(i*TAU/a+.4)*r;y=p.y+Math.sin(i*TAU/a+.4)*r;if(x<ROOM_R+6||x>W-ROOM_R-6||y<250||y>H-46)continue;
      n++;m=livesAt(q,x,y,4,T,until);if(m<=0||hit<1e8&&livesAt(q,x,y,4,hit+21,hit+44)<=0)bad++;if(m<ROOM_MIN)continue;way=wayBad(q,p,x,y,T);v=Math.min(m,46)*.9-r*.55-way*70;if(livesAt(q,x,y,ROOM_R-6,until+1,until+50)>0)v+=26;if(m<ROOM_R){if(v>low){low=v;tight=[x,y,m];}}else if(v>top){top=v;best=[x,y];}}
    if(!best&&tight){best=tight;h.r=Math.max(ROOM_MIN,Math.floor(tight[2]));} // 틈이 좁은 공격은 고리도 작게: 없는 것보다 작은 고리가 낫다
    if(best&&n&&(livesAt(q,p.x,p.y,4,T,until)<=0||bad/n>=NEED))h.spot=best;return h.spot?stay(q,h,T):none();
  }
  /* 멈춰 서서는 피할 수 없는 공격의 고리(1-2 27차 심사 UX "안전 표시가 없는 공격이 있다"): 조여 오거나 번지는 먹 고리는 열린 틈과 만날 자리에, 여러 팔이 도는 공격은 두 팔 사이에서 함께 도는 고리를 세운다 */
  var guides=typeof WeakMap==='function'?new WeakMap():null,GATE_R=22;
  function guideOf(q,p){
    if(!guides||!p||!(p.x>=0))return null;var T=q.age,i,st,on,at,g=guides.get(q),L=q.strokes,best=null,near=1e9,arms=[],k,d,a,x,y,left;if(!g)guides.set(q,g={d:{},arm:null});
    function keepIn(cx,cy,d,a){for(;d>40;d-=6){x=cx+Math.cos(a)*d;y=cy+Math.sin(a)*d;if(x>=34&&x<=W-34&&y>=70&&y<=H-26)return d;}return 0;}
    for(i=0;i<L.length;i++){st=L[i];if(st.fake)continue;on=stateOf(st,T);if(on!==1&&on!==2)continue;at=st.t0+st.warn;
      if(st.kind==='ring'&&st.half&&st.dr){if(g.d[i]===undefined){d=Math.hypot(p.x-st.x,p.y-st.y);g.d[i]=keepIn(st.x,st.y,st.dr<0?Math.max(70,Math.min(130,d)):Math.max(st.r+44,Math.min(st.r+150,d)),st.gap);}d=g.d[i];if(!d||st.dr>0&&d<st.r+18)continue;
        left=at+(d-st.r)/st.dr+16/Math.abs(st.dr)-T;if(left<=0||left>=near)continue;near=left;best={x:st.x+Math.cos(st.gap)*d,y:st.y+Math.sin(st.gap)*d,r:Math.min(GATE_R,Math.round(d*Math.sin(Math.min(1.5,st.half))-5),st.dr>0?Math.round(d-st.r-st.w/2+4):99),f:Math.min(1,(T-st.t0)/40),left:left};}
      else if(st.slot!=null&&st.kind==='rect'&&st.vy>0){ // 내려오는 벽은 접힌 틈이 펴지고 나서, 그 틈이 영웅 높이를 지나갈 자리에(28차 심사 UX: 12스테이지 두 번째 벽)
        if(g.d[i]===undefined)g.d[i]=Math.max(300,Math.min(H-60,p.y));y=g.d[i];a=on===2?1:Math.min(1,((T-st.t0)/Math.max(1,st.warn)-.5)/.2);left=at+(y+GATE_R-st.y0)/st.vy-T;
        if(a<=0||left<=0||left>=near)continue;near=left;best={x:st.slot,y:y,r:Math.min(GATE_R,st.slotHalf-6),f:a,left:left};}
      else if(st.kind==='bar'&&st.om)arms.push(st);}
    if(best||arms.length<3)return best&&best.r>=12?best:null;
    st=arms[0];k=Math.max(0,T-st.t0-st.warn);for(i=1;i<arms.length;i++)if(arms[i].px!==st.px||arms[i].py!==st.py||arms[i].om!==st.om||arms[i].t0!==st.t0)return null;
    a=arms.map(function(z){return Math.atan2((z.y0+z.y1)/2-z.py,(z.x0+z.x1)/2-z.px);}).sort(function(m,n){return m-n;});
    if(g.arm===null){d=Math.atan2(p.y-st.py,p.x-st.px);for(i=0;i<a.length;i++){at=(a[i]+(i+1<a.length?a[i+1]:a[0]+TAU))/2;x=Math.abs(Math.atan2(Math.sin(at-d),Math.cos(at-d)));if(x<near){near=x;g.arm=at;}}}
    left=st.t0+st.warn+st.active-T;if(left<=0)return null;at=g.arm+st.om*k;d=Math.max(64,keepIn(st.px,st.py,92,at));return {x:st.px+Math.cos(at)*d,y:st.py+Math.sin(at)*d,r:GATE_R,f:Math.min(1,(T-st.t0)/40),left:left};
  }
  function safeNow(q){return q.strokes.some(function(z){var on=z.kind==='safe'&&stateOf(z,q.age);return on===1||on===2;});} // 대피 원이 서 있는 동안만 고리를 내린다: 원이 한 번이라도 나오는 공격이면 앞뒤 박에 아무 표시도 없었다(28차 심사 UX)
  function refuge(c,q,K){
    var p=K.hero,h,f,a;if(SHORED||!K.brush||K.mono||K.pad||!p||!(p.x>=0))return;h=guideOf(q,p);
    if(h){c.save();c.globalAlpha=Math.min(1,h.f*3)*Math.min(1,h.left/12);haven(c,K.brush,h.x,h.y,h.r,'jade',h.f,false,0,3);c.restore();return;}
    h=homeOf(q,p);if(!h)return;if(q.strokes.some(function(z){var on=z.kind==='hold'&&stateOf(z,q.age);return on===1||on===2;})&&livesAt(q,p.x,p.y,4,q.age,h.until)>0)return; /* 멈추라는 공격에서 지금 선 자리가 살 자리면 고리는 없다: '곧 정지'와 비켜난 고리가 서로 엇갈렸다(29차 심사 UX) */f=(q.age-h.from)/Math.max(1,h.hit-h.from);a=Math.min(1,f*4)*(q.age>h.hit?Math.max(0,Math.min(1,(h.until-q.age)/12)):1);if(!(a>.02))return;
    c.save();c.globalAlpha=a;haven(c,K.brush,h.spot[0],h.spot[1],h.r,'jade',Math.min(1,f),false,0,3);c.restore();
  }
  // K.room [위, 아래]: 판 밖 여백의 크기. K.pad [y0, y1]: 여백 한쪽만 다시 그릴 때의 띠(걸치는 획만 그린다)
  function paint(c,q,K){
    if(!q||q.phase==='drain')return;
    var def=DEFS[q.stage],pad=K.pad;if(!def||pad&&(!K.brush||q.phase!=='run'))return;
    HIGH=K.room?-K.room[0]:0;LOW=K.room?H+K.room[1]:H;K.low=LOW;K.high=HIGH;K.stage=q.stage;K.end=q.total;K.hinted=false;K.calls=[];
    c.save();
    try{
      c.lineJoin='round';c.lineCap='round';c.setLineDash([]);c.globalCompositeOperation='source-over';
      if(def.scene){c.save();try{def.scene(c,q,q.age,K);}finally{c.restore();}}
      // 예고는 땅의 얼룩이라 먼저 깔고, 지금 맞는 먹은 그 위에 그린다: 뒤차의 붉은 예고가 달리는 차를 덮어 붉게 묻혔다(12-31 심사). 대피 자리는 제 차례를 지킨다
      var under=function(st){return st.kind!=='safe'&&stateOf(st,q.age)===1;};
      SHORED=false;K.hot=0;K.next=1e9;K.strokes=q.strokes;q.strokes.forEach(function(z){if(z.fake||z.kind==='safe'||z.kind==='hold')return;var now=stateOf(z,q.age);if(now===1)K.next=Math.min(K.next,z.t0+z.warn);else if(now===2)K.hot=Math.max(K.hot,z.t0+z.warn+z.active-q.age);});
      K.home=K.brush&&!K.mono&&K.hero&&K.hero.x>=0&&!safeNow(q)&&!guideOf(q,K.hero)?homeOf(q,K.hero):null;
      for(var pass=0;pass<2;pass++)for(var i=0;i<q.strokes.length;i++){var st=q.strokes[i];if(under(st)!==!pass)continue;
        if(pad){if(st.kind==='safe'){gloomAt(c,st,q.age,K,1);c.globalAlpha=1;if(stateOf(st,q.age)===2&&!st.fake){var in_=q.age-st.t0-st.warn;storm(c,st,st.x+st.vx*in_,st.y+st.vy*in_,in_,K);}continue;}if(!reaches(shown(st),pad[0],pad[1]))continue;}
        paintStroke(c,st,q.age,K,def);}
      if(!K.hinted&&!openings(c,q,K)&&!safeNow(q))refuge(c,q,K); // 휴대폰 아래 여백에서도 빈 길은 이어진다
      // 나갈 문 고리는 모든 먹 위에 놓는다(1-2 17차 심사 UX: 상자 틀과 육각 벽이 고리를 절반 넘게 덮었다)
      K.calls.forEach(function(z){c.globalAlpha=1;haven(c,K.brush,z[0],z[1],z[2],K.mono?'paper':'jade',z[3],false,0,3);});
    }finally{K.calls=null;c.restore();LOW=H;HIGH=0;}
  }
  // 열린 문 자리: 붓판에서는 대피 원과 같은 한 붓 고리(예고 시간만큼 이어진다), 선 그림판에서는 네 귀퉁이 꺾쇠.
  function hint(c,K,x,y,half,f){
    K.hinted=true;
    if(K.brush&&K.calls){K.calls.push([x,y,half+3,f]);return;}
    if(K.brush){haven(c,K.brush,x,y,half+3,K.mono?'paper':'jade',f,false,0,3);return;}
    var h=half,d=Math.min(12,h*.5),col=K.mono?K.paper:K.red;c.globalAlpha=.55+.4*f;c.beginPath();
    for(var sx=-1;sx<=1;sx+=2)for(var sy=-1;sy<=1;sy+=2){c.moveTo(x+sx*h,y+sy*(h-d));c.lineTo(x+sx*h,y+sy*h);c.lineTo(x+sx*(h-d),y+sy*h);}
    edge(c,K,col,2.2,K.mono?K.ink:K.paper);c.globalAlpha=1;
  }
  // 그 보스가 던지는 무기 그림을 대응 도형 위에 찍는다. 수묵 화면이 아니거나 그림을 아직 못 받았으면 false → 부르는 쪽이 선 그림을 쓴다.
  function stamp(c,K,key,x,y,long,rot,alpha){return !!(K.brush&&K.prop&&K.prop(c,key,x,y,long,rot||0,alpha));}
  /* 같은 그림이 여럿 늘어서면 하나하나 다른 것으로 보이게 한다(28차 심사 VFX "솟는 공격이 한 장 그림을 복사한 것 같다"): 자리(z)마다 좌우를 뒤집고 크기 ±8%, 기울기 ±4도. across=true 면 누운 그림이라 위아래로 뒤집는다 */
  function stampV(c,K,key,x,y,long,rot,z,across,alpha){
    var ok;if(!K.brush||!K.prop)return false;c.save();c.translate(x,y);c.rotate((rot||0)+(chance(z*7.1+4)-.5)*.14);if(chance(z*3.7+1)<.5)c.scale(across?1:-1,across?-1:1);ok=stamp(c,K,key,0,0,long*(.92+.16*chance(z*5.3+2)),0,alpha);c.restore();return ok;
  }
  // 솟는 그림 원화를 빌려 찍는다. 아직 못 받았으면 false → 선 그림. 쓸 소재는 정의의 risers 에 적어 미리 받게 한다.
  function riser(c,K,kind,x,y,size,o){return !!(K.brush&&K.riser&&K.riser(c,kind,x,y,size,o));}
  /* 고유 공격의 몸을 그리는 붓 도구(1-1). 자로 그은 막대 대신 모양이 있는 먹 덩이를 놓는다. 색은 늘 먹과 한지뿐이고, 크기는 부르는 쪽이 판정 폭에 맞춘다. */
  function chance(z){z=Math.sin(z*12.9898+4.1)*43758.5453;return z-Math.floor(z);}
  // 마른 결: 붓털이 떨어져 한지가 비친 긴 줄. 한 줄이 여러 마디를 이어 달리다 끊긴다(짧은 토막이면 바느질 자국처럼 보인다).
  function streaks(c,K,left,right,dry,seed,rows){
    var n=left.length,base=c.globalAlpha,row,q,on,g;c.strokeStyle=K.paper;c.lineCap='round';c.lineJoin='round';
    for(row=0;row<rows;row++){g=.13+.74*(row+.5*chance(row*3+seed))/rows;c.lineWidth=.6+1.3*chance(row*7+seed);c.globalAlpha=base*dry*(.55+.75*chance(row*5+seed+1));c.beginPath();on=0;
      for(q=1;q<n-1;q++){if(on>0){c.lineTo(left[q][0]*(1-g)+right[q][0]*g+(chance(q+row*9)-.5)*.9,left[q][1]*(1-g)+right[q][1]*g+(chance(q*3+row)-.5)*.9);on--;}
        else if(chance(q*11+row*37+seed)<.24){on=3+Math.floor(chance(q*13+row+seed)*9);c.moveTo(left[q][0]*(1-g)+right[q][0]*g,left[q][1]*(1-g)+right[q][1]*g);}}
      c.stroke();}
    c.globalAlpha=base;
  }
  // 길 pts 를 따라 반폭 half(t, n) 로 채운 덩이. rim 은 한지 테의 굵기, dry 는 마른 결의 짙기.
  function taper(c,K,pts,half,o){
    var n=pts.length,q,a,b,dx,dy,L,h,left=[],right=[],fade=o&&o.fade!=null?o.fade:1,rim=o&&o.rim!=null?o.rim:3.4,dry=o&&o.dry!=null?o.dry:.34,seed=o&&o.seed||0;if(n<2)return;
    for(q=0;q<n;q++){a=pts[Math.max(0,q-1)];b=pts[Math.min(n-1,q+1)];dx=b[0]-a[0];dy=b[1]-a[1];L=Math.sqrt(dx*dx+dy*dy)||1;h=half(q/(n-1),q);left.push([pts[q][0]-dy/L*h,pts[q][1]+dx/L*h]);right.push([pts[q][0]+dy/L*h,pts[q][1]-dx/L*h]);}
    c.save();c.globalAlpha*=fade;var base=c.globalAlpha;c.lineJoin='round';c.beginPath();c.moveTo(left[0][0],left[0][1]);for(q=1;q<n;q++)c.lineTo(left[q][0],left[q][1]);for(q=n-1;q>=0;q--)c.lineTo(right[q][0],right[q][1]);c.closePath();
    if(rim){c.save();c.fillStyle=c.strokeStyle=K.paper;c.lineWidth=rim>1.5?rim*.42:rim;c.stroke(); // 한지 테는 길을 따라 두꺼워졌다 가늘어진다: 한결같은 굵기는 오려 붙인 도형으로 보였다(1-2 22차 심사 미술)
      if(rim>1.5){c.beginPath();for(q=0;q<2*n;q++){a=q<n?q:2*n-1-q;b=q<n?left[a]:right[a];dx=b[0]-pts[a][0];dy=b[1]-pts[a][1];L=Math.sqrt(dx*dx+dy*dy)||1;h=rim*Math.max(.1,.5+.42*Math.sin(a*.9+seed+(q<n?0:2.1))+.3*Math.sin(a*2.3+seed*1.7+(q<n?0:4)));c[q?'lineTo':'moveTo'](b[0]+dx/L*h,b[1]+dy/L*h);}c.closePath();c.fill();}
      c.restore();c.beginPath();c.moveTo(left[0][0],left[0][1]);for(q=1;q<n;q++)c.lineTo(left[q][0],left[q][1]);for(q=n-1;q>=0;q--)c.lineTo(right[q][0],right[q][1]);c.closePath();}
    c.fillStyle=o&&o.col?o.col:o&&o.flat?K.ink:K.brush&&K.brush.wet?K.brush.wet(c):K.ink;c.fill();if(!(o&&o.col)){c.strokeStyle=K.ink;c.lineWidth=1.3;c.stroke();}
    if(dry>0)streaks(c,K,left,right,dry,seed,5);
    c.restore();
  }
  // 두 점 사이를 step 마다 나눈 길. bend 는 가운데가 휘는 만큼.
  function path(x0,y0,x1,y1,step,bend){var L=Math.hypot(x1-x0,y1-y0)||1,n=Math.max(4,Math.ceil(L/(step||12))),nx=-(y1-y0)/L,ny=(x1-x0)/L,out=[];for(var q=0;q<=n;q++){var t=q/n,b=(bend||0)*Math.sin(Math.PI*t);out.push([x0+(x1-x0)*t+nx*b,y0+(y1-y0)*t+ny*b]);}return out;}
  /* 큰 붓 한 획: 눌러 시작해 판정 폭을 다 채우며 달리고, 끝에서 붓털이 갈라진다. l 은 [x0,y0,x1,y1], grow 0~1 은 뻗은 만큼. */
  function sweepStroke(c,K,l,w,grow,o){
    var x0=l[0],y0=l[1],dx=l[2]-x0,dy=l[3]-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,far=L*grow,seed=o&&o.seed||0,tail=Math.min(o&&o.tail!=null?o.tail:120,far*.34),body=far-tail,bend=o&&o.bend||0,H2=w*.5,left=[],right=[],q,n,d,h,b,cx,cy,teeth=Math.max(4,Math.round(w/8)),e,g,z;if(far<12)return;
    /* 구운 붓 획이 있으면 그 획으로 긋는다(1-1 8차 심사: 코드로 그은 나란한 흰 줄이 나무판자로 읽혔다). 획은 뒤로 갈수록 가늘다 → 판 밖까지 길게 그어 판 안에서는 판정 폭을 다 채운다 */
    var F=K.fx,out=l[2]<0||l[2]>W||l[3]<0||l[3]>H;
    if(F&&F.finish&&F.finishReady&&F.finishReady()){
      var back=w*.4,end=L*(out?1.62:1.2),all=end+back;
      F.finish(c,'slash',x0-ux*back,y0-uy*back,x0+ux*end,y0+uy*end,{head:Math.min(1,(far*(grow>=1?2:1)+back)/all),fat:w*(out?1.1:1.2)*1016/(104*all),dry:o&&o.dry!=null?o.dry:.16,flip:!!(seed&1)});
      c.save();c.fillStyle=K.ink;for(e=0;e<9;e++){g=(chance(e*7+seed)<.5?-1:1)*(H2+3+11*chance(e+seed));d=far*chance(e*3+seed);z=.8+2.1*chance(e*11+seed);c.beginPath();c.ellipse(x0+ux*d-uy*g,y0+uy*d+ux*g,z*(1.2+chance(e*5)),z*.7,Math.atan2(uy,ux),0,TAU);c.fill();}c.restore();return;
    }
    function at(d,off){var b=bend*Math.sin(Math.PI*Math.min(1,d/L));return [x0+ux*d-uy*(b+off),y0+uy*d+ux*(b+off)];}
    n=Math.max(10,Math.ceil((body+H2)/9));
    for(q=0;q<=n;q++){d=-H2+(body+H2)*q/n;z=Math.min(1,(d+H2)/H2);h=H2*Math.sqrt(Math.max(.02,z*(2-z)))*(1+(chance(q*3+seed)-.5)*.1);left.push(at(d,h));right.push(at(d,-h*(1+(chance(q*7+seed)-.5)*.08)));}
    c.save();c.lineJoin='round';c.beginPath();c.moveTo(left[0][0],left[0][1]);for(q=1;q<=n;q++)c.lineTo(left[q][0],left[q][1]);
    // 끝은 붓털이 갈라진 이빨: 저마다 길이가 다르고 사이가 깊이 팬다
    for(e=0;e<teeth;e++){g=H2*(1-2*(e+.5)/teeth);b=at(body+tail*(.35+.65*chance(e*9+seed)),g*(.9+.2*chance(e)));c.lineTo(b[0],b[1]);if(e<teeth-1){b=at(body-tail*.5*chance(e*5+seed+2),H2*(1-2*(e+1)/teeth));c.lineTo(b[0],b[1]);}}
    for(q=n;q>=0;q--)c.lineTo(right[q][0],right[q][1]);c.closePath();
    c.strokeStyle=K.paper;c.lineWidth=3.4;c.stroke();c.fillStyle=K.brush&&K.brush.wet?K.brush.wet(c):K.ink;c.fill();
    streaks(c,K,left,right,.8,seed,Math.max(5,Math.round(w/6)));
    // 획 밖으로 튄 먹방울
    c.fillStyle=K.ink;for(e=0;e<7;e++){b=at(body*chance(e*3+seed),(chance(e*7+seed)<.5?-1:1)*(H2+3+8*chance(e+seed)));c.beginPath();c.arc(b[0],b[1],.8+1.6*chance(e*11+seed),0,TAU);c.fill();}
    c.restore();
  }
  /* 쇠사슬: 마주 보는 고리와 모로 선 고리를 번갈아 꿴다. w 는 판정 폭이고 마주 보는 고리가 그 폭을 채운다. grow 0~1 은 뻗은 만큼, sag 는 처진 만큼 */
  function links(c,K,x0,y0,x1,y1,w,grow,o){
    var L=Math.hypot(x1-x0,y1-y0)||1,a=Math.atan2(y1-y0,x1-x0),step=w*.92,n=Math.max(2,Math.round(L/step)),m=Math.ceil(n*Math.max(0,Math.min(1,grow))),q,t,pass,sag=o&&o.sag||0,jolt=o&&o.jolt||0;
    c.save();c.translate(x0,y0);c.rotate(a);step=L/n;c.lineCap='round';
    function ringAt(q){t=(q+.5)/n;return [step*(q+.5),sag*Math.sin(Math.PI*t)+jolt*(chance(q*3.3+jolt)-.5)];}
    for(pass=0;pass<2;pass++)for(q=pass;q<m;q+=2){var p=ringAt(q),h=w*(pass?.16:.39),r=step*(pass?.8:.74);
      c.beginPath();if(pass){c.moveTo(p[0]-r+h,p[1]);c.lineTo(p[0]+r-h,p[1]);}else c.ellipse(p[0],p[1],r,h,0,0,TAU);
      c.strokeStyle=K.paper;c.lineWidth=(pass?h*2:w*.22)+3.2;c.stroke();c.strokeStyle=K.ink;c.lineWidth=pass?h*2:w*.22;c.stroke();
      c.strokeStyle=K.paper;c.globalAlpha*=.5;c.lineWidth=1;c.beginPath();if(pass){c.moveTo(p[0]-r*.5,p[1]-h*.35);c.lineTo(p[0]+r*.4,p[1]-h*.35);}else c.ellipse(p[0],p[1],r,h,0,Math.PI*1.15,Math.PI*1.6);c.stroke();c.globalAlpha*=2;}
    c.restore();
  }
  /* 큰 깃털 하나: (x,y)가 깃촉, (ux,uy)로 len 만큼. 깃가지는 깃대에서 뒤로 비스듬하고 군데군데 벌어진다. */
  function feather(c,K,x,y,ux,uy,len,w,seed){
    var n=Math.max(10,Math.ceil(len/13)),pts=path(x,y,x+ux*len,y+uy*len,len/n,len*.035*(chance(seed)<.5?1:-1)),q,t,h,a=c.globalAlpha,g;
    function half(t,q){var v=t<.1?.05+t*1.6:t<.26?.21+(t-.1)*1.8:t<.8?.5:.5*Math.sqrt(Math.max(0,1-(t-.8)*(t-.8)/.04));return Math.max(.6,w*v*(1-.16*(chance(q*3.1+seed)<.22?1:0)));}
    taper(c,K,pts,half,{dry:0,rim:3});
    c.save();c.strokeStyle=K.paper;c.lineCap='round';
    for(g=0;g<2;g++){c.beginPath();c.lineWidth=g?.8:1.5;c.globalAlpha=a*(g?.34:.62);for(q=2;q<n;q++)for(var s=-1;s<=1;s+=2)if(chance(q*5+s*2+seed+g*40)<(g?.8:.36)){t=q/n;h=half(t,q)*.94;var p=pts[q],bx=p[0]-ux*h*.62-uy*s*h,by=p[1]-uy*h*.62+ux*s*h;c.moveTo(p[0],p[1]);c.quadraticCurveTo(p[0]-ux*h*.12-uy*s*h*.55,p[1]-uy*h*.12+ux*s*h*.55,bx,by);}c.stroke();}
    c.restore();taper(c,K,pts,function(t){return Math.max(.3,w*.045*(1-t));},{rim:0,dry:0,col:K.paper});
  }
  /* 먹 번개: 세 틱마다 꺾임이 바뀐다. 굵은 줄기에 한지빛 심, 곁가지 몇 */
  /* 박히는 순간(1-2 19차 심사 VFX: 창이 지나간 뒤 자국도 파편도 없이 사라졌다): u 틱째. 한지빛이 한 번 튀고, 눌린 먹이 사방으로 터지고, 바닥이 갈라진다. 맞는 자리 안의 그림일 뿐 판정은 그대로다 */
  function impact(c,K,x,y,u,size,seed){
    var F=K.fx,B=K.brush,a=c.globalAlpha,n,i,t,d,out,z;if(!B||u<0||u>=16)return;out=1-Math.pow(1-Math.min(1,u/7),3);c.save();
    for(i=0;i<6;i++){t=i*TAU/6+.5*chance(i*3.1+seed)+.2;d=size*(.7+.75*chance(i*5.7+seed))*out;z=[[x,y]];for(n=1;n<=3;n++)z.push([x+Math.cos(t+(chance(n*2.3+i+seed)-.5)*.5)*d*n/3,y+Math.sin(t+(chance(n*2.3+i+seed)-.5)*.5)*d*n/3*.62]);c.globalAlpha=a*(u<9?1:1-(u-9)/7);taper(c,K,z,function(v){return Math.max(.35,size*.055*(1-v));},{rim:1.6,dry:0,flat:true});}
    c.globalAlpha=a;if(F&&F.put)F.put(c,'splat',x,y,size*(1.5+.9*out),{mid:true,rot:seed*1.3,alpha:a*(1-Math.pow(u/16,2))});
    for(i=0;i<9;i++){t=-Math.PI*(.08+.84*chance(i*2.9+seed));d=size*(.5+1.1*chance(i*6.1+seed))*out;B.disc(c,x+Math.cos(t)*d,y+Math.sin(t)*d*1.1+size*.9*Math.pow(u/16,2),(1.2+size*.05*chance(i*4.7+seed))*(1-u/20),{alpha:a*(1-u/16),seed:i});}
    if(u<4)B.disc(c,x,y,size*(.5+.16*u),{tone:'paper',alpha:a*(1-u/4),seed:seed});
    c.restore();
  }
  function bolt(c,K,x0,y0,x1,y1,w,o){
    /* 붓으로 내리친 번개(1-2 18·19차 심사 VFX: 굵기가 같은 꺾인 관처럼 보였다): 마디마다 눌렀다 빼 굵기가 달라지고, 잔가지는 꺾인 자리에서 갈라져 나와 더 가는 가지를 친다 */
    var L=Math.hypot(x1-x0,y1-y0)||1,ux=(x1-x0)/L,uy=(y1-y0)/L,beat=o&&o.beat||0,n=Math.max(4,Math.round(L/27)),pts=[[x0,y0]],fat=[.5],q,j,k,e;
    for(q=1;q<n;q++){j=(chance(q*3.7+beat*11.3)-.5)*w*1.5;k=(q+(chance(q+beat*5)-.5)*.62)/n*L;pts.push([x0+ux*k-uy*j,y0+uy*k+ux*j]);fat.push(.42+.85*Math.pow(chance(q*2.3+beat*7.1),1.3));}pts.push([x1,y1]);fat.push(.5);
    function shape(grow,keen){var l=[],r=[],i,a,b,dx,dy,d,h,m;for(i=0;i<pts.length;i++){a=pts[Math.max(0,i-1)];b=pts[Math.min(pts.length-1,i+1)];dx=b[0]-a[0];dy=b[1]-a[1];d=Math.hypot(dx,dy)||1;h=w*.56*(keen?fat[i]*.26:fat[i])+grow;l.push([pts[i][0]-dy/d*h,pts[i][1]+dx/d*h]);r.push([pts[i][0]+dy/d*h,pts[i][1]-dx/d*h]);
        if(i<pts.length-1){b=pts[i+1];a=pts[i];m=.46;h=w*.24*(keen?.22:1)+grow;dx=b[0]-a[0];dy=b[1]-a[1];d=Math.hypot(dx,dy)||1;l.push([a[0]+dx*m-dy/d*h,a[1]+dy*m+dx/d*h]);r.push([a[0]+dx*m+dy/d*h,a[1]+dy*m-dx/d*h]);}}
      c.beginPath();c.moveTo(l[0][0],l[0][1]);for(i=1;i<l.length;i++)c.lineTo(l[i][0],l[i][1]);for(i=r.length-1;i>=0;i--)c.lineTo(r[i][0],r[i][1]);c.closePath();c.fill();}
    function twig(p,s,z,deep,id){var t=.55+.5*chance(id*3.3+beat),a=Math.atan2(uy,ux)+s*t,m=[p[0]+Math.cos(a)*z*.5,p[1]+Math.sin(a)*z*.5],b=a-s*(.5+.4*chance(id+beat*2)),g=[m[0]+Math.cos(b)*z*.55,m[1]+Math.sin(b)*z*.55];
      taper(c,K,[p,[(p[0]+m[0])/2+uy*s*2,(p[1]+m[1])/2-ux*s*2],m,g],function(v){return Math.max(.3,w*(deep?.13:.24)*(1-v*.92));},{rim:deep?1.4:2,dry:0,flat:true});if(!deep)twig(m,-s,z*.55,1,id+17);}
    c.save();c.lineJoin='round';
    for(q=1;q<pts.length-1;q++)if(chance(q*5.1+beat*3)<.62)twig(pts[q],chance(q+beat)<.5?1:-1,w*(1.5+2.1*chance(q*2+beat)),0,q);
    c.fillStyle=K.paper;shape(2.6,false);c.fillStyle=K.ink;shape(0,false);c.fillStyle=K.paper;shape(0,true);
    for(q=0;q<6;q++){e=pts[1+Math.floor(chance(q*9.1+beat)*(pts.length-2))];j=(chance(q*4.3+beat)-.5)*w*3.4;c.beginPath();c.arc(e[0]-uy*j,e[1]+ux*j,.7+1.5*chance(q*6.1+beat),0,TAU);c.fillStyle=K.ink;c.fill();}
    c.restore();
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
  /* 보스 몸짓이 따라갈 박자(1-1 12차 심사 연출·VFX: 공격은 터지는데 보스는 가만히 서 있다): 다음 한 방까지 남은 틱, 지난 한 방 뒤 지난 틱, 그 자리 */
  function cue(q){
    if(!q||q.phase!=='run')return null;var wait=Infinity,gone=Infinity,x=null,y=null,since=Infinity,rest=Infinity,live=false,lx=null,i,st,d;
    for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold')continue;d=st.t0+st.warn-q.age;
      if(d<=0){if(-d<since){since=0-d;lx=st.kind==='rect'||st.kind==='bar'?(st.x0+st.x1)/2:st.x;}if(-d<st.active)live=true;else rest=Math.min(rest,-d-st.active);} // 맞는 먹이 서 있는 동안과 걷힌 뒤에도 몸이 따라가게(26차 심사)
      if(d>0?d<wait:-d<gone&&-d<24){if(d>0)wait=d;else gone=0-d;
      if(d>0||gone<12){x=st.kind==='rect'?(st.x0+st.x1)/2:st.kind==='bar'?(st.x0+st.x1)/2:st.x;y=st.kind==='rect'||st.kind==='bar'?(st.y0+st.y1)/2:st.y;}}}
    return {wait:wait,gone:gone,x:x,y:y,since:since,live:live,rest:rest,lx:lx};
  }
  return {W:W,H:H,EXCLUSIVE:EXCLUSIVE,GRACE:GRACE,DEFS:DEFS,define:define,defOf:defOf,kit:kit,build:build,stateOf:stateOf,
    margin:margin,danger:danger,holding:holding,admit:admit,owes:owes,step:step,pose:pose,spills:spills,roofed:roofed,paint:paint,command:command,cue:cue,hint:hint,stamp:stamp,stampV:stampV,lunge:lunge,riser:riser,taper:taper,path:path,sweepStroke:sweepStroke,links:links,feather:feather,bolt:bolt,impact:impact,chance:chance,rectAt:rectAt,barAt:barAt,edge:edge,clamp:clamp};
});
