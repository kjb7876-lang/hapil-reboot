/* 합일 v44 · enemy-clock telegraphs. All distances are simulation pixels.
 * Stateless: no app clock, randomness, callback side effects or audio on repaint.
 * The terrain, screen shade and foreground prompts are separate passes so that
 * a threat never cuts holes into the scene or hides the player's hit point. */
(function(root,factory){
  var echo=typeof module==='object'&&module.exports?require('./arcade-boss-echo-v44.js'):root.HapilBossEchoV44;
  var duet=typeof module==='object'&&module.exports?require('./arcade-boss-duet-v44.js'):root.HapilBossDuetV44;
  var gear=typeof module==='object'&&module.exports?require('./arcade-gear-link-v44.js'):root.HapilGearLinkV44;
  var legion=typeof module==='object'&&module.exports?require('./arcade-legion-ranks-v44.js'):root.HapilLegionRanksV44;
  var sigs=typeof module==='object'&&module.exports?require('./arcade-boss-sigs-v44.js'):root.HapilBossSigsV44;
  var api=factory(root,echo,duet,gear,legion,sigs);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossRenderV44=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root,Echo,Duet,Gear,Legion,Sigs){
  'use strict';
  var W=360,H=640,TAU=Math.PI*2,UP=-Math.PI/2;
  var PAPER='#fff3dc',INK_TEXT='#211c1a',INK='#201c22',GRAY='#77736d',RED='#b8392d';
  var NONE=[],DASH=[6,5],TRACK=[2,5],HATCH=[9,4],SMALL=[3,6];
  var SFX={
    v44Dash:'charge',v44Blink:'brushStroke',v44Zone:'inkSwell',v44Mark:'countdown',
    v44Lock:'gateClang',v44Ring:'seal',v44Move:'boltRelease',v44Stop:'gateClang',
    v44GearWarn:'countdown',v44GearLive:'gateClang',v44Warn:'laserWarn',v44Escort:'grooveAccent',v44Wind:'brushStroke',
    v44LegionWarn:'countdown',v44LegionFire:'boltRelease',
    v44Echo:'inkSwell',v44EchoLock:'gateClang',v44EchoFire:'boltRelease',
    v44Duet:'grooveAccent',v44DuetCrack:'inkSwell',v44DuetBreak:'seal',v44DuetFire:'boltRelease'
  };
  // Existing audio manager owns the mute switch, per-cue gap and polyphony.
  function sound(event){if(event.indexOf('v44Sig:')===0)return event.slice(7);return Object.prototype.hasOwnProperty.call(SFX,event)?SFX[event]:null;}
  // Respect the runtime language switch. Never put translated text in a save.
  var TEXT={
    ko:['곧 정지','정지 유지','이동 준비','계속 이동','조준 벗어나기'],
    en:['Get ready to stop','Hold still','Get ready to move','Keep moving','Dodge the mark'],
    ja:['停止準備','停止を維持','移動準備','動き続ける','印を避ける'],
    'zh-Hans':['准备停止','保持静止','准备移动','保持移动','躲开标记'],
    'zh-Hant':['準備停止','保持靜止','準備移動','保持移動','避開標記'],
    es:['Prepárate a parar','No te muevas','Prepara el avance','Sigue en marcha','Esquiva la marca'],
    'pt-BR':['Prepare-se para parar','Fique parado','Prepare-se para mover','Siga em movimento','Evite a marca'],
    hi:['रुकने को तैयार','रुके रहें','चलने को तैयार','चलते रहें','निशान से बचें'],
    fr:['Prêt à s\'arrêter','Restez immobile','Prêt à bouger','Continuez de bouger','Évitez la marque'],
    id:['Siap berhenti','Tetap diam','Siap bergerak','Terus bergerak','Hindari tanda'],
    vi:['Chuẩn bị dừng','Đứng yên','Chuẩn bị di chuyển','Tiếp tục di chuyển','Tránh dấu'],
    th:['เตรียมหยุด','อยู่นิ่ง ๆ','เตรียมเคลื่อนที่','เคลื่อนที่ต่อไป','หลบเครื่องหมาย'],
    tr:['Durmaya hazırlan','Kıpırdama','Harekete hazırlan','Hareket etmeye devam','İşaretten kaç'],
    ru:['Готовься замереть','Не двигайся','Готовься двигаться','Продолжай двигаться','Уйди от метки'],
    ar:['استعد للتوقف','اثبت مكانك','استعد للحركة','واصل الحركة','تفادَ العلامة']
  };
  function ratio(a,b){return Math.max(0,Math.min(1,a/Math.max(1,b)));}
  function point(q){return q&&isFinite(q.x)&&isFinite(q.y);}
  function ends(q){return q&&isFinite(q.tx)&&isFinite(q.ty);}
  function state(s){
    var g=s&&s.v44;
    return g&&(g.seg==null||s.seg==null||g.seg===s.seg)?g:null;
  }
  function mono(){return root.HapilInk&&root.HapilInk.on&&root.HapilInk.mono===1;}
  // 붓 도구(ink-brush-v43.js). 그림을 아직 못 받았거나 수묵 화풍이 아니면 null → 예전 선 그림.
  function brush(){var B=root.HapilInkBrush,ink=root.HapilInk;return B&&ink&&ink.on&&B.ready()?B:null;}
  // 그리는 쪽에 넘기는 도구 묶음: 색, 붓, 무기 그림 도장.
  var bandArt=null; // 지금 보스의 굵은 붓결 한 장을 돌려주는 함수(앱이 건다). 원 바깥을 쓸어 내는 붓질이 쓴다
  function tools(stamp){
    var B=brush(),R=B&&root.HapilInkRisers,F=B&&root.HapilInkFx;
    return {ink:INK,paper:PAPER,gray:GRAY,red:RED,mono:mono(),brush:B,prop:stamp||null,
      riser:R&&R.put||null,fx:F&&F.ready()?F:null,hz:B&&root.HapilInkHazards||null,storm:B&&bandArt||null}; // 솟는 그림 원화 · 구운 먹 효과 · 돌담과 새긴 인장
  }
  function line(c,x0,y0,x1,y1){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);}
  function arc(c,x,y,r,f){c.beginPath();c.arc(x,y,r,UP,UP+TAU*f);}
  // Dark ground and bright paper both get a contrasting stroke.
  function edge(c,colour,width,under){
    c.strokeStyle=under||INK;c.lineWidth=width+2.4;c.stroke();
    c.strokeStyle=colour;c.lineWidth=width;c.stroke();
  }
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function start(c){
    raw(1);c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;
    c.lineJoin='round';c.lineCap='round';c.setLineDash(NONE);
  }
  function finish(c){try{c.restore();}finally{raw(-1);}}
  function vee(c,x,y,dx,dy,d){
    c.moveTo(x-d*(dx-dy*.70),y-d*(dy+dx*.70));
    c.lineTo(x,y);
    c.lineTo(x-d*(dx+dy*.70),y-d*(dy-dx*.70));
  }
  function cross(c,x,y,d,gap){ // 네 귀퉁이에서 안을 겨눈 빗금(십자 모양은 쓰지 않는다)
    var a=d*.72,b=gap*.72,i,sx,sy;c.beginPath();
    for(i=0;i<4;i++){sx=i&1?1:-1;sy=i&2?1:-1;c.moveTo(x+sx*a,y+sy*a);c.lineTo(x+sx*b,y+sy*b);}
  }
  // Draw a warning and its timer on the true boundary; never change its radius
  // merely to suggest motion. A live hazard has a solid rim and diagonal cuts.
  function hazard(c,z,kind){
    if(!point(z)||!(z.r>0))return;
    var mark=kind==='mark',track=mark&&z.age<z.track;
    var startAt=mark?z.track+z.lock:z.warn,duration=mark?z.blast:z.active;
    var live=z.age>=startAt,x=z.x,y=z.y,r=z.r;
    if(live&&duration>0&&z.age>=startAt+duration)return;
    var left=live?1-ratio(z.age-startAt,duration):track?ratio(z.age,z.track):
      mark?ratio(z.age-z.track,z.lock):ratio(z.age,z.warn);
    var B=brush();if(B)return hazardInk(c,B,x,y,r,track,live,left);
    arc(c,x,y,r,1);c.fillStyle=INK;
    c.globalAlpha=live ? .29 : track ? .10 : .15;c.fill();c.globalAlpha=1;
    c.setLineDash(live?NONE:track?TRACK:DASH);
    edge(c,INK,live?3:1.9,PAPER);c.setLineDash(NONE);
    if(live){
      // Sparse hatching is bounded by the chord, not by a canvas clip.
      var u=r*.40;c.beginPath();
      c.moveTo(x-u*1.65,y+u*.35);c.lineTo(x+u*.35,y-u*1.65);
      c.moveTo(x-u*.35,y+u*1.65);c.lineTo(x+u*1.65,y-u*.35);
      c.globalAlpha=.62;edge(c,INK,1.35,PAPER);c.globalAlpha=1;
    }
    if(left>0){
      arc(c,x,y,r+4.6,left);c.lineCap='butt';edge(c,INK,1.65,PAPER);c.lineCap='round';
    }
    if(mark||kind==='penalty'){
      cross(c,x,y,r+7,Math.max(4,r-4));edge(c,INK,2,PAPER);
      if(!track){cross(c,x,y,Math.min(11,r*.62),3);edge(c,INK,1.5,PAPER);}
    }
  }
  /* 붓 도구가 있을 때의 위험 자리: 첫 순간부터 맞을 크기 전체에 옅은 먹물이 고이고, 가운데서 번진 짙은 먹이 그 끝에 닿는 순간이 판정이다(시계 호·빗금 대신).
     둘레를 고리로 두르지 않는다(사용자 "감싸는 원 모두 없애줘", 12-24 1차 심사: 영웅 둘레의 회색 고리). 따라오는 조준은 세 쪽에서 안을 겨눈 굵은 붓 자국이 알린다. */
  function hazardInk(c,B,x,y,r,track,live,left){
    var seed=track?1:Math.abs(Math.round(x*3+y*7))%97;
    if(live){var hz=root.HapilInkHazards;if(hz&&hz.blast)hz.blast(c,B,x,y,r,{seed:seed,left:left,alpha:Math.min(1,.35+left*4)});else{B.disc(c,x,y,r+3,{tone:'paper',alpha:.7,seed:seed,spin:seed});B.disc(c,x,y,r,{alpha:.55+.4*Math.min(1,left*4),seed:seed,spin:seed});}}
    else B.omenDisc(c,x,y,r,track?0:left,{seed:seed,spin:seed}); // 붉은 물이 고이고(따라오는 동안) 자라며(멈춘 뒤) 끝에 닿으면 먹이 터진다
  }
  /* 노리는 표식: 세 쪽에서 안을 겨눈 붉은 붓 자국. 영웅 몸과 우리 탄에 묻혀 '조준 벗어나기' 라는 글만 보이고 표식은 안 보였다(12-31 4차 심사)
     → 영웅 몸 밖에서 시작하고, 1.6배 굵게, 우리 탄 위에 그린다. 조여드는 끝이 닿는 때가 맞는 때다 */
  function aimInk(c,B,z,kind){
    if(!point(z)||!(z.r>0))return;
    var mark=kind==='mark',track=mark&&z.age<z.track,at=mark?z.track+z.lock:z.warn,live=z.age>=at,i;if(live&&z.age>=at+(mark?z.blast:z.active))return;
    var left=live?0:track?1:mark?ratio(z.age-z.track,z.lock):ratio(z.age,z.warn);
    for(i=0;i<3;i++){
      var a=UP+i*TAU/3+(track?z.age*.02:0),u=Math.cos(a),v=Math.sin(a),k=Math.max(z.r,34)+(track?14:live?3:14-11*left),n=live?20:27;
      B.seg(c,z.x+u*(k+n),z.y+v*(k+n),z.x+u*k,z.y+v*k,5.2,{seed:i,tone:live?'ink':B.omen(),under:.8});
    }
  }
  var TOP=0,FOOT=H; // 대피 원이 이어질 수 있는 위아래 끝: 휴대폰에서는 판 밖 여백까지
  function reach(room){TOP=room?-room[0]:0;FOOT=room?H+room[1]:H;}
  function shelterInk(c,B,x,y,r,live,progress,bw){
    var tone=bw?'paper':'jade',seed=Math.abs(Math.round(x+y))%97;
    c.beginPath();c.rect(0,TOP,W,FOOT-TOP);c.moveTo(x+r,y);c.arc(x,y,r,0,-TAU,true);
    c.fillStyle=B.pattern(c,'ink','wash')||INK;c.globalAlpha=live?.5:.05+.1*progress;c.fill();c.globalAlpha=1;
    B.disc(c,x,y,r*1.02,{tone:'paper',alpha:live?.4:.18+.2*progress,seed:seed});
    if(live){B.ring(c,x,y,r+2,{tone:tone});B.ring(c,x,y,r+9,{tone:tone,thin:true,alpha:.7,reveal:progress,under:0});}
    else{B.ring(c,x,y,r+2,{tone:tone,alpha:.28,under:.4});B.ring(c,x,y,r+2,{tone:tone,reveal:progress});}
    var o={tone:tone,seed:2},d=r-9;
    B.tip(c,Math.min(W-14,x+d),y,-1,0,7,2.6,o);B.tip(c,Math.max(14,x-d),y,1,0,7,2.6,o);
    B.tip(c,x,Math.min(FOOT-14,y+d),0,-1,7,2.6,o);B.tip(c,x,Math.max(TOP+14,y-d),0,1,7,2.6,o);
    // 화면 끝에 잘린 원은 끝선을 따라 한 획 더 긋는다.
    if(x-r<3||x+r>W-3){var e=x-r<3?3:W-3,h=Math.sqrt(Math.max(0,r*r-(x-e)*(x-e)));B.seg(c,e,y-h,e,y+h,3,o);}
    if(y-r<TOP+3||y+r>FOOT-3){var f=y-r<TOP+3?TOP+3:FOOT-3,w=Math.sqrt(Math.max(0,r*r-(y-f)*(y-f)));B.seg(c,x-w,f,x+w,f,3,o);}
  }
  function shelter(c,q,bw){
    if(!point(q)||!(q.r>0))return;
    var x=q.x,y=q.y,r=q.r,live=q.age>=q.warn;
    if(live&&q.active>0&&q.age>=q.warn+q.active)return;
    var progress=live?1-ratio(q.age-q.warn,q.active):ratio(q.age,q.warn);
    var colour=bw?PAPER:RED,key=bw?INK:PAPER,B=brush();
    if(B)return shelterInk(c,B,x,y,r,live,progress,bw);
    // Reverse winding carves a hole in this path, not the game's existing pixels.
    c.beginPath();c.rect(0,0,W,H);c.moveTo(x+r,y);c.arc(x,y,r,0,-TAU,true);
    c.fillStyle=INK;c.globalAlpha=live ? .27 : .055;c.fill();c.globalAlpha=1;
    arc(c,x,y,r,1);edge(c,colour,live?3.2:2.2,key);
    arc(c,x,y,r+5,1);c.setLineDash(live?NONE:HATCH);edge(c,colour,1,key);c.setLineDash(NONE);
    if(progress>0){arc(c,x,y,r+9,progress);edge(c,colour,2.2,key);}
    // A clipped circle ends at the viewport. Trace the visible chord just
    // inside that edge and keep its arrow pointing at the true centre.
    c.beginPath();
    if(x-r<3||x+r>W-3){
      var u=x-r<3?3:W-3,h=Math.sqrt(Math.max(0,r*r-(x-u)*(x-u)));
      c.moveTo(u,y-h);c.lineTo(u,y+h);
    }
    if(y-r<3||y+r>H-3){
      var v=y-r<3?3:H-3,w=Math.sqrt(Math.max(0,r*r-(y-v)*(y-v)));
      c.moveTo(x-w,v);c.lineTo(x+w,v);
    }
    vee(c,Math.min(W-14,x+r-8),y,-1,0,6);vee(c,Math.max(14,x-r+8),y,1,0,6);
    vee(c,x,Math.min(H-14,y+r-8),0,-1,6);vee(c,x,Math.max(14,y-r+8),0,1,6);edge(c,colour,2.2,key);
  }
  function bossAlpha(s){
    var g=state(s),b=g&&g.blink;
    return b ? .2+.8*ratio(Math.abs(b.t-24),24):1;
  }
  /* 지금 맞는 먹이 보스 몸 위를 덮고 있나(0~1): 덮은 만큼 탄 위에 비추는 보스를 또렷하게 한다. 깃털·차·벽이 몸을 통째로 가려 누가 공격하는지 사라졌다(1-1 10차 심사 구도·UX) */
  function covered(s){
    var g=state(s),q=g&&g.sig,b=s.boss,i,st,k,m,out=0;if(!q||q.phase!=='run'||!b||!Sigs||!Sigs.margin)return 0;
    for(i=0;i<q.strokes.length;i++){st=q.strokes[i];if(st.fake||st.kind==='hold'||Sigs.stateOf(st,q.age)!==2)continue;k=q.age-st.t0-st.warn;if(st.kind==='safe'){out=Math.max(out,.8*Math.min(1,k/6));continue;} /* 원 바깥을 쓸어 내는 먹은 보스도 덮는다(1-2 27차 심사 세 명: 44·49스테이지 보스가 먹 속에 가라앉았다) */m=Sigs.margin(st,k,b.x,b.y,0);out=Math.max(out,clamp01(1-(m-20)/50)*Math.min(1,k/5));}
    return out;
  }
  function clamp01(v){return v<0?0:v>1?1:v;}
  // 그림이 보스 앞을 지나는 대응(S26 성벽)이 몸에 걸친 동안은 탄 위에 한 번 더 비추는 보스를 거둔다: 팔이 돌담을 뚫고 비쳐 보였다.
  function inFront(s){
    var g=state(s),q=g&&g.sig,b=s.boss,def=Sigs&&q&&q.phase==='run'?Sigs.DEFS[q.stage]:null,i,st,k,r;
    if(!def||!def.front||!b)return false;
    for(i=0;i<q.strokes.length;i++){
      st=q.strokes[i];k=Sigs.stateOf(st,q.age);if(st.kind!=='rect'||(k!==1&&k!==2))continue;
      r=Sigs.rectAt(st,k===2?q.age-st.t0-st.warn:0);if(r[0]<b.x+80&&r[2]>b.x-80&&r[1]<b.y+90&&r[3]>b.y-90)return true;
    }
    return false;
  }
  function warp(c,b){
    if(!ends(b)||!isFinite(b.sx)||!isFinite(b.sy))return;
    // Empty portals are distinct from filled danger circles.
    var f=ratio(b.t,48),r=9+18*f,d=24-15*f,B=brush();
    if(B){ // 떠난 자리는 먹이 말려 들고, 나타날 자리는 먹 회오리가 풀려 나온다. 채우지도 둘러싸지도 않아 위험 자리와 갈린다.
      var show=.9*(1-Math.max(0,f-.8)*4.5),i;B.disc(c,b.sx,b.sy,d+8,{alpha:.42*(1-f),seed:2,spin:f*2.4});
      for(i=0;i<3;i++){B.sweep(c,b.sx,b.sy,d+6,5,i*TAU/3-f*5,i*TAU/3-f*5-1.1,{alpha:.7*(1-f),seed:i,fleck:false});if(show>0)B.sweep(c,b.tx,b.ty,r+4+3*i,6,i*TAU/3+f*5,i*TAU/3+f*5+1.25,{alpha:show*Math.min(1,f*5),seed:i+3,fleck:false});}
      return;
    }
    c.globalAlpha=.76;c.setLineDash(SMALL);
    arc(c,b.sx,b.sy,d,1);edge(c,GRAY,1.7,PAPER);
    c.setLineDash(NONE);c.globalAlpha=1;
    c.beginPath();c.moveTo(b.tx-r,b.ty);c.lineTo(b.tx,b.ty-1.32*r);
    c.lineTo(b.tx+r,b.ty);c.lineTo(b.tx,b.ty+1.32*r);c.closePath();edge(c,GRAY,1.7,PAPER);
  }
  function charge(c,q,b){
    if(!ends(q)||!isFinite(q.sx)||!isFinite(q.sy)||q.phase==='back')return;
    var warn=q.phase==='warn',dx=q.tx-q.sx,dy=q.ty-q.sy,len=Math.sqrt(dx*dx+dy*dy);
    var col=INK;
    if(warn&&len>0){
      dx/=len;dy/=len;
      // Project the engine's 17 × 25 body onto the normal of its travel axis.
      var half=Math.sqrt(289*dy*dy+625*dx*dx),nx=half*dy,ny=-half*dx,B=brush(),f=ratio(q.t,q.warn);
      if(B){ // 돌진 길: 한지로 띄운 자리에 평붓이 달려갈 방향으로 내려그어진다
        var hot=B.omen();B.omenBar(c,q.sx,q.sy,q.tx,q.ty,2*half,f,{seed:4});
        B.seg(c,q.sx+nx,q.sy+ny,q.tx+nx,q.ty+ny,2.4,{tone:hot,under:.4,alpha:.5+.45*f});B.seg(c,q.sx-nx,q.sy-ny,q.tx-nx,q.ty-ny,2.4,{tone:hot,under:.4,alpha:.5+.45*f,seed:1});
        B.tip(c,q.tx,q.ty,dx,dy,13,3.6,{tone:hot,alpha:.5+.5*f});return;
      }
      c.beginPath();c.moveTo(q.sx+nx,q.sy+ny);c.lineTo(q.tx+nx,q.ty+ny);
      c.lineTo(q.tx-nx,q.ty-ny);c.lineTo(q.sx-nx,q.sy-ny);c.closePath();
      c.fillStyle=col;c.globalAlpha=.11+.10*ratio(q.t,q.warn);c.fill();c.globalAlpha=1;
      c.setLineDash(DASH);line(c,q.sx,q.sy,q.tx,q.ty);edge(c,col,2,PAPER);c.setLineDash(NONE);
      var n=len*ratio(q.t,q.warn);
      c.beginPath();vee(c,q.sx+dx*n,q.sy+dy*n,dx,dy,8);
      vee(c,q.tx,q.ty,dx,dy,11);edge(c,col,2.3,PAPER);
    }
    if(q.phase==='go'&&point(b)&&brush()){ // 달리는 동안: 몸을 두르는 원 대신 뒤로 끌리는 마른 붓 자국
      var tx=b.x-q.sx,ty=b.y-q.sy,run=Math.sqrt(tx*tx+ty*ty);
      if(run>12){var keep=Math.min(1,130/run);for(var j=-1;j<=1;j++){var far=keep*(j?.72:1),wx=-ty/run*12*j,wy=tx/run*12*j;brush().dab(c,b.x+wx,b.y+wy,b.x-tx*far+wx*1.5,b.y-ty*far+wy*1.5,j?17:26,{alpha:j?.38:.55,under:0,seed:j+3});}} // 달려온 자국: 세 갈래로 끌려 가늘게 빠지는 마른 붓(네모난 회색 띠는 바코드 같았다)
      return;
    }
    if(q.phase==='go'&&point(b)){
      c.save();c.translate(b.x,b.y);c.scale(1,25/17);
      arc(c,0,0,17,1);edge(c,col,2,PAPER);c.restore();
    }
  }
  function guards(c,list){
    var B=brush();
    for(var i=0;i<list.length;i++){
      var q=list[i];if(!point(q))continue;
      var x=q.x,y=q.y,aim=q.age>=0&&q.age<q.warn&&ends(q);
      if(aim&&B){ // 겨누는 선이 표적까지 자라면 쏜다
        var f=ratio(q.age,q.warn);
        var hot=B.omen();B.seg(c,x,y,q.tx,q.ty,2.2,{tone:hot,under:.4,alpha:.4,seed:i});B.seg(c,x,y,x+(q.tx-x)*f,y+(q.ty-y)*f,2.8,{tone:hot,under:.4,alpha:.55+.45*f,seed:i});
      }else if(aim){
        c.globalAlpha=.40+.35*ratio(q.age,q.warn);
        c.setLineDash(SMALL);line(c,x,y,q.tx,q.ty);edge(c,INK,1.6,PAPER);
        c.setLineDash(NONE);c.globalAlpha=1;
      }
      c.beginPath();c.moveTo(x-9,y-4);c.lineTo(x,y-12);c.lineTo(x+9,y-4);
      c.lineTo(x+7,y+6);c.lineTo(x,y+11);c.lineTo(x-7,y+6);c.closePath();
      c.fillStyle=INK;c.fill();if(B){B.stroke(c,'paper',2.2);B.tip(c,x,y+5,0,1,7,2.4,{tone:'paper',under:0});continue;}
      edge(c,PAPER,1.6);
      c.beginPath();vee(c,x,y+4,0,1,6);edge(c,PAPER,1.7);
      if(aim&&q.age>0){arc(c,x,y,14,ratio(q.age,q.warn));edge(c,INK,1.6,PAPER);}
    }
  }
  /* 보스의 눈길(1-1 9차 심사: '움직여라·멈춰라' 를 명하는 3초 동안 판에 아무것도 없어 보스가 쉬는 듯했다). 명령을 말뿐 아니라 그림으로도 한다.
     움직여라: 보스의 두 눈에서 붉은 겨눔 선이 뻗어 영웅을 한 박자 늦게 쫓으며 좁혀 든다 → 떨쳐 내고 싶어진다.
     멈춰라: 빛줄기 하나가 판을 훑고 지나간다 → 숨을 죽이고 싶어진다. 둘 다 맞지 않는 그림이고, 판정은 예전 그대로다 */
  var eye=null;
  function gaze(c,s,g,K){
    var q=g.signal,b=s.boss,p=s.player,B=brush();if(!q||q.penalty||!B||!b||!b.present||s.cardEnding||!point(p)||q.age>=q.warn+q.active)return;
    var live=q.age>=q.warn,f=ratio(q.age,q.warn),a=Math.min(1,q.age/10)*Math.min(1,(q.warn+q.active-q.age)/12),x=b.x,y=b.y+4,k,A,R,l,h,dx,dy,L;
    if(!eye||eye.q!==q)eye={q:q,x:b.x,y:b.y+180,at:-1};
    if(eye.at!==q.age){eye.at=q.age;eye.x+=(p.x-eye.x)*.15;eye.y+=(p.y-eye.y)*.15;}
    if(K.fx&&!live)K.fx.put(c,'burst',x,y,210*(1.25-.8*f),{mid:true,rot:f*2.2,alpha:.5*a*f}); // 먹이 보스에게로 빨려 든다
    if(q.kind==='stop'){
      A=Math.atan2(p.y-y,p.x-x)+.52*Math.cos(Math.PI*(q.age/(q.warn+q.active))*2.4);h=.17;R=Math.min(480,(H-6-y)/Math.max(.6,Math.sin(A)));
      function beam(rgb,w,n,from){var g1=c.createRadialGradient(x,y,24,x,y,R);g1.addColorStop(0,'rgba('+rgb+',0)');g1.addColorStop(.2,'rgba('+rgb+','+w.toFixed(3)+')');g1.addColorStop(.7,'rgba('+rgb+','+(w*.72).toFixed(3)+')');g1.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=g1;
        for(k=0;k<n;k++){l=from+(h*.45-from)*k/(n-1);c.beginPath();c.moveTo(x,y);c.arc(x,y,R,A-l,A+l);c.closePath();c.fill();}}
      c.globalAlpha=1;beam('30,27,33',.055*a,6,h*2.5);beam('255,250,236',.2*a,7,h); // 빛 바깥의 옅은 그늘, 그 안의 빛. 여러 겹으로 겹쳐 가장자리가 안개처럼 풀린다
      return;
    }
    dx=eye.x-x;dy=eye.y-y;L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;h=30-19*f+(live?1.5*Math.sin(q.age*1.9):0);R=Math.max(30,L-34);
    l=c.createLinearGradient(x,y,x+dx*R,y+dy*R);l.addColorStop(0,'rgba(184,57,45,0)');l.addColorStop(1,'rgba(184,57,45,'+((.1+.16*f)*a).toFixed(3)+')');c.fillStyle=l;c.beginPath();c.moveTo(x-dy*5,y+dx*5);c.lineTo(x+dx*R-dy*h,y+dy*R+dx*h);c.lineTo(x+dx*R+dy*h,y+dy*R-dx*h);c.lineTo(x+dy*5,y-dx*5);c.closePath();c.fill();
    for(k=-1;k<2;k+=2)B.seg(c,x+dx*40-dy*(5+h*.1)*k,y+dy*40+dx*(5+h*.1)*k,x+dx*R-dy*h*k,y+dy*R+dx*h*k,live?3:1.6+1.1*f,{tone:B.omen(),alpha:(.45+.5*f)*a,under:.6,broken:!live&&f<.5,seed:k+7,one:f>=.5});
  }
  function current(c,g,p){
    var w=g.wind;
    if(!w||!w.on||!point(p))return;
    var mag=Math.sqrt(w.vx*w.vx+w.vy*w.vy);
    if(!(mag>0))return;
    var dx=w.vx/mag,dy=w.vy/mag,col=INK;
    var a=(g.clock%24)/24,x=p.x,y=p.y,B=brush();
    // Small outward streaks flank the avatar, leaving its collision dot clear.
    c.globalAlpha=.76;c.beginPath();
    for(var k=-1;k<=1;k+=2){
      var u=Math.max(12,Math.min(W-12,x+k*dy*31)),v=Math.max(12,Math.min(H-12,y-k*dx*31));
      if(B){var o={alpha:.85*Math.sin(Math.PI*a)+.15,seed:k+1};B.seg(c,u-dx*(16-a*14),v-dy*(16-a*14),u+dx*(6+a*16),v+dy*(6+a*16),3,o);B.tip(c,u+dx*(8+a*16),v+dy*(8+a*16),dx,dy,7,2.6,o);continue;}
      c.moveTo(u-dx*12,v-dy*12);c.lineTo(u+dx*(6+a*5),v+dy*(6+a*5));
      vee(c,u+dx*(6+a*5),v+dy*(6+a*5),dx,dy,6);
    }
    if(!B)edge(c,col,1.6,PAPER);c.globalAlpha=1;
  }
  function dark(c,s){
    var g=state(s),p=s&&s.player;
    if(!g||!(g.darkAlpha>.02)||!point(p))return;
    start(c);
    try{
      var f=Math.min(.65,g.darkAlpha),grad=c.createRadialGradient(p.x,p.y,52,p.x,p.y,155);
      grad.addColorStop(0,'rgba(32,28,34,0)');grad.addColorStop(.8,'rgba(32,28,34,'+f*.45+')');
      grad.addColorStop(1,'rgba(32,28,34,'+f+')');c.fillStyle=grad;c.fillRect(-12,-12,W+24,H+24);
    }finally{finish(c);}
  }
  function dim(s){var g=state(s);return !!g&&g.darkAlpha>.02;} // 어둠이 깔린 동안(예고를 어둠 위에 그려야 보인다)
  // stamp: 앱이 주는 무기 그림 도장 (c,key,x,y,긴 변,각도,투명도) → 찍었으면 true. 없으면 고유 대응이 선 그림을 쓴다.
  var shadeTone=null; // 대피 자리 밖의 어둠이 띠는 색. 앱이 그 부의 빛깔을 눌러 알려 준다
  function tint(rgb){shadeTone=rgb||null;}
  // 판 밖 여백의 한 띠(y0~y1)에 이어지는 고유 공격과 어둠. room [위, 아래] 는 field 에 준 것과 같아야 판 끝에서 그림이 맞는다
  function beyond(c,s,stamp,room,y0,y1){var g=state(s),K;if(!g)return;K=tools(stamp);K.boss=s.boss&&s.boss.present?s.boss:null;K.shade=shadeTone;K.room=room;K.pad=[y0,y1];start(c);reach(room);
    try{(g.rings||NONE).forEach(function(z){shelter(c,z,mono());});if(Sigs&&g.sig&&!s.cardEnding)Sigs.paint(c,g.sig,K);(g.zones||NONE).forEach(function(z){if(over(z))hazard(c,z,'zone');});(g.marks||NONE).forEach(function(z){if(over(z))hazard(c,z,'mark');});}finally{reach(null);finish(c);}}
  function over(z){return point(z)&&(z.y+z.r*1.25>H-16||z.y-z.r*1.25<26);} // 동그란 위험 자리가 판 끝에 걸치는가(끝자락 띠 포함)
  function spills(s,room){var g=state(s);if(!g||!brush())return false;return !!((g.rings||NONE).length||(g.zones||NONE).some(over)||(g.marks||NONE).some(over)||Sigs&&Sigs.spills&&g.sig&&!s.cardEnding&&Sigs.spills(g.sig,room));}
  function field(c,s,stamp,room){
    var g=state(s);if(!g)return;
    var zones=g.zones||NONE,marks=g.marks||NONE,rings=g.rings||NONE,escort=g.escort||NONE;
    if(!zones.length&&!marks.length&&!rings.length&&!escort.length&&!g.gear32&&!g.legion21&&!g.sig&&!g.dash&&!g.blink&&!g.echo&&!(g.duet&&g.duet.active)&&!(g.wind&&g.wind.on)&&!g.signal)return;
    var i,K=tools(stamp);K.boss=s.boss&&s.boss.present?s.boss:null;K.shade=shadeTone;K.room=room||null;K.hero=s.player;start(c);
    try{
      reach(room);for(i=0;i<rings.length;i++)shelter(c,rings[i],mono());reach(null);
      if(g.blink)warp(c,g.blink);
      if(Echo&&g.echo&&(g.echo.age>0||g.echo.settle>0)&&!s.cardEnding)Echo.paint(c,g.echo,INK,PAPER,K);
      if(g.dash&&!g.dash.pursuit)charge(c,g.dash,s.boss);
      if(Duet&&g.duet)Duet.paint(c,g.duet,INK,PAPER,K);
      if(Gear&&g.gear32&&!s.cardEnding)Gear.paint(c,g.gear32,INK,PAPER,GRAY,RED,mono(),K);
      if(Legion&&g.legion21&&!s.cardEnding)Legion.paint(c,g.legion21,INK,PAPER,GRAY,K);
      if(Sigs&&g.sig&&!s.cardEnding)Sigs.paint(c,g.sig,K);
      guards(c,escort);
      for(i=0;i<zones.length;i++)hazard(c,zones[i],'zone');
      for(i=0;i<marks.length;i++)hazard(c,marks[i],'mark');
      if(g.signal)gaze(c,s,g,K);
      if(g.signal&&g.signal.penalty)hazard(c,g.signal.penalty,'penalty');
      current(c,g,s.player);
    }finally{finish(c);}
  }
  /* 안전한 자리로 들어가 멈춰야 하는 공격(49스테이지): 아직 고리 밖이면 '정지' 팻말을 걸지 않는다. 가라는 고리와 멈추라는 글이 함께 떠서 무엇부터 할지 알 수 없었다(1-1 9차 심사). 들어서는 순간 팻말이 선다 */
  function apart(q,p){
    var out=false;if(!point(p))return false;
    for(var i=0,z,a;i<q.strokes.length;i++){z=q.strokes[i];if(z.kind!=='safe'||z.fake)continue;a=Sigs.stateOf(z,q.age);if(a!==1&&a!==2)continue;if(Math.hypot(p.x-z.x,p.y-z.y)<=z.r)return false;out=true;}
    return out;
  }
  // 멈춰 서라: 나란히 선 두 발자국. 세로 두 줄은 왼쪽 위 일시정지 단추와 같은 그림이었다(1-1 11차 심사)
  function feet(c,x){for(var k=-1;k<=1;k+=2){c.beginPath();c.ellipse(x+k*3.9,-2.4,2.7,4.3,k*.16,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(x+k*3.3,4.7,2.1,2.3,0,0,Math.PI*2);c.fill();}}
  function overlay(c,s){
    var g=state(s),sg=g&&g.signal,cmd=!sg&&Sigs&&g&&g.sig&&Sigs.command(g.sig);
    if(cmd)sg={kind:'stop',age:cmd.live?1:0,warn:1,active:0,penalty:null,cmd:cmd};
    var aim=brush(),on=g&&!s.cardEnding&&aim&&((g.marks||NONE).length||g.signal&&g.signal.penalty);
    if(on){start(c);try{(g.marks||NONE).forEach(function(z){aimInk(c,aim,z,'mark');});if(g.signal&&g.signal.penalty)aimInk(c,aim,g.signal.penalty,'penalty');}finally{finish(c);}}
    if(!sg||cmd&&apart(g.sig,s.player))return;
    var penalty=sg.penalty,stop=sg.kind==='stop',live=sg.age>=sg.warn;
    if(!penalty&&sg.active>0&&sg.age>=sg.warn+sg.active)return;
    var idx=penalty?4:(stop?0:2)+(live?1:0),lang=root.HapilI18n&&root.HapilI18n.lang;
    var words=TEXT[lang]||TEXT.ko,colour=live||penalty?PAPER:'#d5cbbc';
    var progress=sg.cmd?sg.cmd.f:penalty?ratio(penalty.age,penalty.warn):
      live?1-ratio(sg.age-sg.warn,sg.active):ratio(sg.age,sg.warn);
    // 판 맨 아래 가운데(12-31 심사: 보스 가슴을 덮었다). 영웅이 그 자리에 있으면 옆으로 비킨다. 다가오는 탄의 길은 가리지 않는다.
    var p=s.player,here=point(p),x=here?Math.max(96,Math.min(W-96,p.x)):W/2,y=here?p.y>210?p.y-94:p.y+70:618; // 영웅 머리 위(1-2 20차 심사 UX: 판 맨 아래의 글은 조작하는 엄지가 가렸다). 맨 위에 올라가 있으면 발밑
    start(c);
    try{
      c.translate(x,y);
      c.font='800 13.5px "HapilSerif","Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang","Songti SC","SimSun",serif';
      c.textAlign='center';c.textBaseline='middle';
      var half=Math.min(79,Math.max(51,Math.ceil(c.measureText(words[idx]).width*.5)+23));
      var B=brush();
      if(B){ // 붓으로 한 번 그은 밑판. 남은 시간은 같은 획이 왼쪽부터 짙어지며 보인다
        B.plate(c,-half-14,-15,half+14,15,{tone:'paper',alpha:.86,seed:1});colour=INK_TEXT;
        c.globalAlpha=.9;B.seg(c,-half-4,13,-half-4+(2*half+8)*Math.max(.04,progress),13,3.4,{one:true,seed:2,under:0});c.globalAlpha=1; // 밑판은 다른 도움말과 같은 한지다(1-2 25차 심사 UX: 영웅 바로 위의 새까만 띠가 탄을 가렸다). 남은 시간은 아래 먹줄이 잰다
      }else{
        c.fillStyle='rgba(24,22,25,.94)';c.fillRect(-half,-13,2*half,26);
        c.strokeStyle=colour;c.lineWidth=1.2;c.setLineDash(live||penalty?NONE:SMALL);
        c.strokeRect(-half,-13,2*half,26);c.setLineDash(NONE);
        c.fillStyle=colour;c.fillRect(-half,9,2*half*progress,2);
      }
      c.fillStyle=colour;
      var z=-half+15;
      if(penalty){cross(c,z,0,7,2);edge(c,colour,1.7);}
      else if(stop)feet(c,z);
      else{c.beginPath();vee(c,z,0,1,0,6);vee(c,z+6,0,1,0,6);edge(c,colour,2);}
      c.fillStyle=B?INK_TEXT:PAPER;c.fillText(words[idx],9,B?-1:0,2*half-36);
    }finally{finish(c);}
  }
  return {field:field,beyond:beyond,spills:spills,tint:tint,dark:dark,dim:dim,overlay:overlay,bossAlpha:bossAlpha,inFront:inFront,covered:covered,sound:sound,tools:tools,bandWith:function(f){bandArt=f;}};
});
