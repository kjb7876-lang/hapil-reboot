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
  var PAPER='#fff3dc',INK='#201c22',GRAY='#77736d',RED='#b8392d';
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
    ko:['곧 정지','정지 유지','이동 준비','계속 이동','표식 피하기'],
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
  function cross(c,x,y,d,gap){
    c.beginPath();
    c.moveTo(x-d,y);c.lineTo(x-gap,y);c.moveTo(x+gap,y);c.lineTo(x+d,y);
    c.moveTo(x,y-d);c.lineTo(x,y-gap);c.moveTo(x,y+gap);c.lineTo(x,y+d);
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
  function shelter(c,q,bw){
    if(!point(q)||!(q.r>0))return;
    var x=q.x,y=q.y,r=q.r,live=q.age>=q.warn;
    if(live&&q.active>0&&q.age>=q.warn+q.active)return;
    var progress=live?1-ratio(q.age-q.warn,q.active):ratio(q.age,q.warn);
    var colour=bw?PAPER:RED,key=bw?INK:PAPER;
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
  function warp(c,b){
    if(!ends(b)||!isFinite(b.sx)||!isFinite(b.sy))return;
    // Empty portals are distinct from filled danger circles.
    var f=ratio(b.t,48),r=9+18*f,d=24-15*f;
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
      var half=Math.sqrt(289*dy*dy+625*dx*dx),nx=half*dy,ny=-half*dx;
      c.beginPath();c.moveTo(q.sx+nx,q.sy+ny);c.lineTo(q.tx+nx,q.ty+ny);
      c.lineTo(q.tx-nx,q.ty-ny);c.lineTo(q.sx-nx,q.sy-ny);c.closePath();
      c.fillStyle=col;c.globalAlpha=.11+.10*ratio(q.t,q.warn);c.fill();c.globalAlpha=1;
      c.setLineDash(DASH);line(c,q.sx,q.sy,q.tx,q.ty);edge(c,col,2,PAPER);c.setLineDash(NONE);
      var n=len*ratio(q.t,q.warn);
      c.beginPath();vee(c,q.sx+dx*n,q.sy+dy*n,dx,dy,8);
      vee(c,q.tx,q.ty,dx,dy,11);edge(c,col,2.3,PAPER);
    }
    if(q.phase==='go'&&point(b)){
      c.save();c.translate(b.x,b.y);c.scale(1,25/17);
      arc(c,0,0,17,1);edge(c,col,2,PAPER);c.restore();
    }
  }
  function guards(c,list){
    for(var i=0;i<list.length;i++){
      var q=list[i];if(!point(q))continue;
      var x=q.x,y=q.y,aim=q.age>=0&&q.age<q.warn&&ends(q);
      if(aim){
        c.globalAlpha=.40+.35*ratio(q.age,q.warn);
        c.setLineDash(SMALL);line(c,x,y,q.tx,q.ty);edge(c,INK,1.6,PAPER);
        c.setLineDash(NONE);c.globalAlpha=1;
      }
      c.beginPath();c.moveTo(x-9,y-4);c.lineTo(x,y-12);c.lineTo(x+9,y-4);
      c.lineTo(x+7,y+6);c.lineTo(x,y+11);c.lineTo(x-7,y+6);c.closePath();
      c.fillStyle=INK;c.fill();edge(c,PAPER,1.6);
      c.beginPath();vee(c,x,y+4,0,1,6);edge(c,PAPER,1.7);
      if(aim&&q.age>0){arc(c,x,y,14,ratio(q.age,q.warn));edge(c,INK,1.6,PAPER);}
    }
  }
  function current(c,g,p){
    var w=g.wind;
    if(!w||!w.on||!point(p))return;
    var mag=Math.sqrt(w.vx*w.vx+w.vy*w.vy);
    if(!(mag>0))return;
    var dx=w.vx/mag,dy=w.vy/mag,col=INK;
    var a=(g.clock%24)/24,x=p.x,y=p.y;
    // Small outward streaks flank the avatar, leaving its collision dot clear.
    c.globalAlpha=.76;c.beginPath();
    for(var k=-1;k<=1;k+=2){
      var u=Math.max(12,Math.min(W-12,x+k*dy*31)),v=Math.max(12,Math.min(H-12,y-k*dx*31));
      c.moveTo(u-dx*12,v-dy*12);c.lineTo(u+dx*(6+a*5),v+dy*(6+a*5));
      vee(c,u+dx*(6+a*5),v+dy*(6+a*5),dx,dy,6);
    }
    edge(c,col,1.6,PAPER);c.globalAlpha=1;
  }
  function dark(c,s){
    var g=state(s),p=s&&s.player;
    if(!g||!(g.darkAlpha>.02)||!point(p))return;
    start(c);
    try{
      var f=Math.min(.65,g.darkAlpha),grad=c.createRadialGradient(p.x,p.y,52,p.x,p.y,155);
      grad.addColorStop(0,'rgba(32,28,34,0)');grad.addColorStop(.8,'rgba(32,28,34,'+f*.45+')');
      grad.addColorStop(1,'rgba(32,28,34,'+f+')');c.fillStyle=grad;c.fillRect(0,0,W,H);
    }finally{finish(c);}
  }
  // stamp: 앱이 주는 무기 그림 도장 (c,key,x,y,긴 변,각도,투명도) → 찍었으면 true. 없으면 고유 대응이 선 그림을 쓴다.
  function field(c,s,stamp){
    var g=state(s);if(!g)return;
    var zones=g.zones||NONE,marks=g.marks||NONE,rings=g.rings||NONE,escort=g.escort||NONE;
    if(!zones.length&&!marks.length&&!rings.length&&!escort.length&&!g.gear32&&!g.legion21&&!g.sig&&!g.dash&&!g.blink&&!g.echo&&!(g.duet&&g.duet.active)&&!(g.wind&&g.wind.on)&&!(g.signal&&g.signal.penalty))return;
    var i;start(c);
    try{
      for(i=0;i<rings.length;i++)shelter(c,rings[i],mono());
      if(g.blink)warp(c,g.blink);
      if(Echo&&g.echo&&(g.echo.age>0||g.echo.settle>0)&&!s.cardDown&&!s.cardEnding)Echo.paint(c,g.echo,INK,PAPER);
      if(g.dash&&!g.dash.pursuit)charge(c,g.dash,s.boss);
      if(Duet&&g.duet)Duet.paint(c,g.duet,INK,PAPER);
      if(Gear&&g.gear32&&!s.cardDown&&!s.cardEnding)Gear.paint(c,g.gear32,INK,PAPER,GRAY,RED,mono());
      if(Legion&&g.legion21&&!s.cardDown&&!s.cardEnding)Legion.paint(c,g.legion21,INK,PAPER,GRAY);
      if(Sigs&&g.sig&&!s.cardDown&&!s.cardEnding)Sigs.paint(c,g.sig,{ink:INK,paper:PAPER,gray:GRAY,red:RED,mono:mono(),brush:brush(),prop:stamp||null});
      guards(c,escort);
      for(i=0;i<zones.length;i++)hazard(c,zones[i],'zone');
      for(i=0;i<marks.length;i++)hazard(c,marks[i],'mark');
      if(g.signal&&g.signal.penalty)hazard(c,g.signal.penalty,'penalty');
      current(c,g,s.player);
    }finally{finish(c);}
  }
  function overlay(c,s){
    var g=state(s),sg=g&&g.signal,cmd=!sg&&Sigs&&g&&g.sig&&Sigs.command(g.sig);
    if(cmd)sg={kind:'stop',age:cmd.live?1:0,warn:1,active:0,penalty:null,cmd:cmd};
    if(!sg)return;
    var penalty=sg.penalty,stop=sg.kind==='stop',live=sg.age>=sg.warn;
    if(!penalty&&sg.active>0&&sg.age>=sg.warn+sg.active)return;
    var idx=penalty?4:(stop?0:2)+(live?1:0),lang=root.HapilI18n&&root.HapilI18n.lang;
    var words=TEXT[lang]||TEXT.ko,colour=live||penalty?PAPER:'#d5cbbc';
    var progress=sg.cmd?sg.cmd.f:penalty?ratio(penalty.age,penalty.warn):
      live?1-ratio(sg.age-sg.warn,sg.active):ratio(sg.age,sg.warn);
    // Prefer the upper margin below the card ribbon. Never cover the avatar.
    var p=s.player,x=point(p)&&p.y<162?(p.x<W/2?W-92:92):W/2,y=120;
    start(c);
    try{
      c.translate(x,y);
      c.font='700 13px system-ui,"Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif';
      c.textAlign='center';c.textBaseline='middle';
      var half=Math.min(79,Math.max(51,Math.ceil(c.measureText(words[idx]).width*.5)+23));
      c.fillStyle='rgba(24,22,25,.94)';c.fillRect(-half,-13,2*half,26);
      c.strokeStyle=colour;c.lineWidth=1.2;c.setLineDash(live||penalty?NONE:SMALL);
      c.strokeRect(-half,-13,2*half,26);c.setLineDash(NONE);
      c.fillStyle=colour;c.fillRect(-half,9,2*half*progress,2);
      var z=-half+15;
      if(penalty){cross(c,z,0,7,2);edge(c,colour,1.7);}
      else if(stop){c.fillRect(z-5,-6,3.8,12);c.fillRect(z+1.2,-6,3.8,12);}
      else{c.beginPath();vee(c,z,0,1,0,6);vee(c,z+6,0,1,0,6);edge(c,colour,2);}
      c.fillStyle=PAPER;c.fillText(words[idx],9,0,2*half-36);
    }finally{finish(c);}
  }
  return {field:field,dark:dark,overlay:overlay,bossAlpha:bossAlpha,sound:sound};
});
