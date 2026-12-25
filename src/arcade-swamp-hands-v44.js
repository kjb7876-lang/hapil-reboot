/* 합일 v44 · 늪의 뿔악마 마지막 카드.
 * 한쪽 늪길이 예고 후 잠깐 닫힌다. 색·그림과 판정 경계는 동일한 필드 좌표를 공유한다. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilSwampHandsV44=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  var W=360,H=640,SEAM=180,TOP=365,FADE=20,DRAIN=600;
  var INK='#201c22',PAPER='#fff3dc',CLAY='#9b8e7e';
  function live(s){var g=s.swampHands;return !!g&&g.seg===s.seg&&(g.phase==='warn'||g.phase==='live'||g.phase==='fade');} // 예고가 뜬 손은 끝까지 솟는다
  function chosen(s,g,phase){
    return !!(s.bossV44&&s.entranceAll&&!s.spellOnly&&s.stage==='card'&&s.stageIndex===2&&
      s.boss.actor==='p1_horn'&&s.boss.present&&!s.boss.leaving&&!s.boss.mid&&(!s.cardDown||live(s))&&!s.cardEnding&&
      g&&g.stage===2&&g.actor==='p1_horn'&&!g.mid&&phase&&phase.no===phase.count);
  }
  function current(s){
    var g=s&&s.swampHands;
    return g&&g.seg===s.seg&&s.stage==='card'&&(!s.cardDown||live(s))&&!s.cardEnding&&s.boss.present&&!s.boss.leaving?g:null;
  }
  function owns(s){var g=current(s);return !!g&&g.phase!=='done';}
  function clear(s){if(s.swampHands)s.swampHands=null;}
  function cancel(s){if(s.swampHands)s.swampHands.phase='done';}
  function step(s,g,phase,c){
    if(!chosen(s,g,phase)){cancel(s);return;}
    if(s.efire===false||!c.ready)return;
    var z=current(s);
    if(!z)z=s.swampHands={seg:s.seg,phase:'drain',age:0};
    if(z.phase==='done')return;
    var age=++z.age;
    if(z.phase==='drain'){
      // Do not erase or overlay an already announced projectile or floor attack.
      if(age>DRAIN){cancel(s);return;}
      if(c.busy||age<12)return;
      z.left=s.player.x<SEAM;z.x0=z.left?0:SEAM;z.x1=z.left?SEAM:W;z.y0=TOP;z.y1=H;
      z.warn=s.compact?166:140;
      z.live=s.difficulty==='gentle'?72:s.difficulty==='hell'?96:84;
      z.phase='warn';z.age=0;c.note(s,'v44SwampWarn');
    }else if(z.phase==='warn'&&age>=z.warn){
      z.phase='live';z.age=0;c.note(s,'v44SwampRise');
    }else if(z.phase==='live'&&age>=z.live){
      z.phase='fade';z.age=0;
    }else if(z.phase==='fade'&&age>=FADE)cancel(s);
  }
  /* 늪의 안쪽 위 모서리는 크게 둥글다. 판정과 물가 그림이 같은 호(반지름 BANK)를 쓴다. */
  var BANK=84;
  function hit(s){
    var z=current(s);
    if(!z||z.phase!=='live'||s.efire===false)return false;
    var p=s.player,dx=p.x-Math.max(z.x0,Math.min(z.x1,p.x)),dy=p.y-Math.max(z.y0,Math.min(z.y1,p.y));
    var bx=z.left?z.x1-BANK:z.x0+BANK,by=z.y0+BANK,u=z.left?p.x-bx:bx-p.x,v=by-p.y;
    if(u>0&&v>0)return Math.sqrt(u*u+v*v)<BANK+p.r;
    return dx*dx+dy*dy<p.r*p.r;
  }
  function edge(c,color,width){
    c.lineWidth=width+2;c.strokeStyle=INK;c.stroke();c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function hand(c,x,y,f,flip){
    c.save();c.translate(x,y);c.scale(f*flip,f);
    c.beginPath();c.moveTo(-10,14);c.quadraticCurveTo(-15,4,-15,-5);
    c.bezierCurveTo(-23,-13,-23,-18,-18,-18);c.lineTo(-12,-13);
    c.bezierCurveTo(-15,-30,-13,-33,-9,-31);c.lineTo(-5,-20);
    c.bezierCurveTo(-5,-40,-1,-43,2,-38);c.lineTo(4,-20);
    c.bezierCurveTo(8,-36,13,-35,13,-30);c.lineTo(12,-15);
    c.bezierCurveTo(19,-27,25,-21,20,-16);c.lineTo(15,-7);
    c.quadraticCurveTo(14,4,9,14);c.quadraticCurveTo(1,21,-10,14);c.closePath();
    c.fillStyle=INK;c.fill();c.strokeStyle=PAPER;c.lineWidth=1.35;c.stroke();
    c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(1,5,9,-6);
    c.strokeStyle='#b4a898';c.lineWidth=1.6;c.stroke();
    c.restore();
  }
  // 손의 자리: [종류, 가로(칸 너비 비율), 물 높이(위에서), 키, 뒤집기, 기울기]. 먼 손부터 가까운 손 차례.
  var CROWD=[[1,.24,104,96,0,-.06],[2,.72,92,60,0,.08],[0,.52,186,86,1,.05],[1,.86,204,122,1,.07],[2,.14,196,70,1,-.1],[0,.3,282,104,0,-.04],[2,.7,288,92,0,.05]];
  // 늪물의 기슭: 물결이 바깥으로만 넘실거린다. 맞는 자리 안쪽은 언제나 먹물이 덮고 있다.
  function shore(c,z,open){
    var dir=z.left?1:-1,far=z.left?z.x0-20:z.x1+20,edge=z.left?z.x1:z.x0,t=z.age*.05,i,n=26,k=10,cx=edge-dir*BANK,cy=z.y0+BANK,a,r;
    function out(u,q){return k*(.55+.3*Math.sin(u*.061+t+q)+.24*Math.sin(u*.147-t*1.4+q*2.1)+.13*Math.sin(u*.39+q));}
    c.beginPath();
    for(i=0;i<=n;i++){var x=far+(cx-far)*i/n,y=z.y0-out(x,1);if(i)c.lineTo(x,y);else c.moveTo(x,y);}
    for(i=1;i<=14;i++){a=i/14;r=BANK+out(cx,1)*(1-a)+out(cy,4)*a;a*=Math.PI/2;c.lineTo(cx+dir*Math.sin(a)*r,cy-Math.cos(a)*r);} // 모서리는 물처럼 둥글게 넘어간다
    for(i=1;i<=n;i++){var v=cy+(z.y1+24-cy)*i/n;c.lineTo(edge+dir*out(v,4),v);}
    if(!open){c.lineTo(far,z.y1+24);c.closePath();}
  }
  // 붓 도구가 있을 때: 늪바닥이 아래에서 먹으로 차오르고, 다 차는 순간 물 위로 손들이 솟는다.
  function drawInk(c,z,K){
    var B=K.brush,live=z.phase==='live',warn=z.phase==='warn',f=warn?Math.min(1,z.age/z.warn):1,a=z.phase==='fade'?Math.max(0,1-z.age/FADE):1;
    var pop=live?Math.min(1,z.age/7):warn?0:1,wide=z.x1-z.x0,i;
    c.globalAlpha=a;
    var near=z.left?-20:-12,off=z.left?12:20;c.save();shore(c,z);c.clip();
    if(warn)B.omenArea(c,z.x0+near,z.y0-12,z.x1+off,z.y1+20,f,{along:'y',from:-1,seed:3});
    else{c.fillStyle=INK;c.globalAlpha=a*.93;c.fillRect(z.x0+near,z.y0-12,wide+32,z.y1-z.y0+32);c.globalAlpha=a;
      for(i=0;i<9;i++){var ly=z.y0+16+i*29,lx=z.x0+wide*(.5+.36*Math.sin(i*2.4)),lw=wide*(.2+.12*Math.sin(i*1.7+1)),lap=5*Math.sin(z.age*.06+i);B.seg(c,lx-lw+lap,ly,lx+lw+lap,ly+2*Math.sin(i),1.5+.8*(i%3),{tone:'paper',under:0,seed:i+11,alpha:.16+.08*(i%2)});}} // 검은 물에 뜬 잔물결
    c.restore();
    if(!warn){c.save();c.lineJoin=c.lineCap='round';shore(c,z,true);c.strokeStyle=INK;for(i=0;i<3;i++){c.globalAlpha=a*(.05+.035*i);c.lineWidth=46-15*i;c.stroke();}c.restore();} // 물가 바깥으로 젖어 든 먹. 맞지 않는다
    c.save();shore(c,z);c.clip();
    for(i=0;i<CROWD.length;i++){
      var q=CROWD[i],x=z.x0+wide*(z.left?1-q[1]:q[1]),y=z.y0+q[2],rise=live||!warn?.86+.14*pop:Math.max(0,Math.min(.72,.1+f*.95-i*.035)),sway=Math.sin(z.age*.09+i*1.7)*(live?1.6:.8);
      c.globalAlpha=a;
      if(!(K.hz&&K.hz.hand(c,q[0],x+sway,y,q[3]*(1+.1*pop),{rise:rise,flip:z.left?!q[4]:!!q[4],lean:(z.left?-1:1)*q[5]+sway*.012,alpha:warn?.45+.4*f:1}))){
        if(!(K.prop&&K.prop(c,'demon-hand',x,y-q[3]*.4,q[3]*.7*(.55+.45*rise),-Math.PI/2+q[5]*2)))hand(c,x,y-q[3]*.4,.5+.5*rise,q[4]?1:-1);
      }
      // 손목을 감는 물결: 가까운 손일수록 굵다
      B.seg(c,x-q[3]*.42,y-1,x+q[3]*.42,y+1,warn?1.6:2.4,{tone:warn?B.omen():'paper',under:0,seed:i,alpha:warn?.35+.3*f:.8});
      B.seg(c,x-q[3]*.26,y+7,x+q[3]*.3,y+8,1.5,{tone:warn?B.omen():'paper',under:0,seed:i+4,alpha:warn?.2:.5});
    }
    c.restore();c.globalAlpha=a;
    // 물가에 곧은 틀을 두르지 않는다: 넘실거리는 물결의 끝이 곧 경계다.
    c.save();c.lineJoin=c.lineCap='round';shore(c,z,true);c.strokeStyle=warn?'#c8442f':PAPER;c.globalAlpha=a*(warn?.3+.4*f:.9);c.lineWidth=warn?1.6:2.6;c.stroke();c.restore();
    return true;
  }
  function draw(c,s,ink,K){
    var z=current(s);if(!z||z.phase==='drain'||z.phase==='done')return false;
    var active=z.phase==='live',warning=z.phase==='warn',edgeX=z.left?z.x1:z.x0,dir=z.left?1:-1;
    var alpha=z.phase==='fade'?Math.max(0,1-z.age/FADE):1;
    if(ink&&ink.raw)ink.raw(1);
    c.save();
    try{
      c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='round';
      if(K&&K.brush)return drawInk(c,z,K);
      c.beginPath();c.rect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);c.clip();
      c.globalAlpha=alpha*(active?.27:.12);c.fillStyle=active?INK:CLAY;
      c.fillRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);
      var lift=active?Math.min(1,.54+z.age*.053):warning?.42:.82;
      for(var row=0;row<4;row++)for(var col=0;col<3;col++){
        var x=z.x0+34+col*55+(row%2?5:-2),y=z.y0+64+row*66;
        c.globalAlpha=alpha*(warning?.29+.27*Math.min(1,z.age/z.warn):.93);
        c.fillStyle=INK;c.beginPath();c.ellipse(x,y+15,23,7,0,0,Math.PI*2);c.fill();
        hand(c,x,y,lift+(col===1?.17:0),(col+row)%2?1:-1);
      }
      c.restore();c.save();
      c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
      c.globalAlpha=alpha*(warning?.95:1);
      c.setLineDash(warning?[9,6]:[]);
      c.beginPath();c.moveTo(z.left?0:W,z.y0);c.lineTo(edgeX,z.y0);c.lineTo(edgeX,H-1);edge(c,warning?CLAY:PAPER,warning?2.1:3);
      c.setLineDash([]);
      if(warning){
        // Arrows point through the unpainted opening, without adding a pickup-like icon.
        for(var i=0;i<3;i++){
          var u=z.y0+58+i*76;
          c.beginPath();c.moveTo(edgeX-dir*12,u);c.lineTo(edgeX+dir*20,u);
          c.moveTo(edgeX+dir*11,u-9);c.lineTo(edgeX+dir*20,u);c.lineTo(edgeX+dir*11,u+9);
          edge(c,PAPER,2);
        }
        c.globalAlpha=.85;
        c.beginPath();c.moveTo(z.left?2:W-2,z.y0-12);
        c.lineTo((z.left?2:W-2)+dir*(SEAM-4)*Math.min(1,z.age/z.warn),z.y0-12);edge(c,CLAY,3);
      }
      return true;
    }finally{c.restore();if(ink&&ink.raw)ink.raw(-1);}
  }
  return {chosen:chosen,current:current,owns:owns,clear:clear,cancel:cancel,step:step,hit:hit,draw:draw};
});
