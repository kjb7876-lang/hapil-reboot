/* 합일 v44 · 핏빛 추격자: 고정 돌진 → 새 발자국 탐색 → 고정 재돌진 → 후퇴. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilChaserPursuitV44=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  var W=360,H=640,INK='#201c22',PAPER='#fff3dc',GRAY='#9b8e7e';
  var ACTIVE=[29,24,20],WARN=[60,54,48],BRIDGE=[52,48,44],HOLD=42,REST=126;
  function match(s){
    return !!(s&&s.stage==='card'&&s.stageIndex===3&&s.boss.actor==='p1_chaser'&&
      s.boss.present&&!s.boss.leaving&&!s.boss.mid&&!s.cardDown&&!s.cardEnding&&s.bossV44&&!s.spellOnly);
  }
  function current(s){
    var g=match(s)&&s.v44;
    return g&&g.seg===s.seg&&g.dash&&g.dash.pursuit?g.dash:null;
  }
  function owns(s){var d=current(s);return !!d&&(d.phase!=='back'||!!d.strike);}
  function clamp(n,a,b){return Math.max(a,Math.min(n,b));}
  function lock(s,d,n,c){
    var p=s.player,b=s.boss;
    d.number=n;d.phase='warn';d.t=0;d.sx=b.x;d.sy=b.y;
    d.tx=clamp(p.x,34,W-34);d.ty=clamp(p.y,188,H-48);
    d.warn=s.compact?Math.ceil(WARN[c.lvl]*1.18):WARN[c.lvl];
    d.hit=false;d.strike=null;
    c.note(s,n===1?'v44ChaserFirst':'v44ChaserLock');
  }
  function move(s,g,c,tools){
    if(!match(s)||!c.live)return false;
    if(s.efire===false)return true;
    var b=s.boss,p=s.player,d=g.dash;
    if(!d){
      if(b.y<=82||g.clock<g.nextDash)return false;
      d=g.dash={pursuit:true};lock(s,d,1,c);return true;
    }
    d.hit=false;d.strike=null;d.t++;
    if(d.phase==='warn'){
      tools.ease(b,d.sx,d.sy,.13);
      if(d.t>=d.warn){b.x=d.sx;b.y=d.sy;d.phase='go';d.t=0;c.note(s,'v44ChaserCut');}
    }else if(d.phase==='go'){
      var x=b.x,y=b.y,part=Math.min(1,d.t/ACTIVE[c.lvl]);
      b.x=d.sx+(d.tx-d.sx)*part;b.y=d.sy+(d.ty-d.sy)*part;
      d.hit=tools.touch(p,x,y,b.x,b.y);
      d.strike={x0:x,y0:y,x1:b.x,y1:b.y};
      if(d.t%8===0)tools.trail(s,g,b.x,b.y,c);
      if(part>=1){
        d.t=0;
        if(d.number===1){
          d.phase='bridge';d.bridgeLen=BRIDGE[c.lvl];d.bx=d.tx<W/2?64:W-64;
          d.by=clamp(d.ty-156,180,352);d.trackX=clamp(p.x,34,W-34);d.trackY=clamp(p.y,188,H-48);
          c.note(s,'v44ChaserSearch');
        }else{
          d.phase='back';g.nextDash=g.clock+REST;c.note(s,'v44ChaserRest');
        }
      }
    }else if(d.phase==='bridge'){
      // Only this hollow tracking cue follows the player. The next warning
      // samples once and uses the same endpoint for its tell and swept hit.
      tools.ease(b,d.bx,d.by,.075);d.trackX=clamp(p.x,34,W-34);d.trackY=clamp(p.y,188,H-48);
      if(d.t>=d.bridgeLen)lock(s,d,2,c);
    }else if(d.phase==='back'){
      tools.ease(b,W/2,150,.058);if(d.t>=HOLD)g.dash=null;
    }
    return true;
  }
  function line(c,x,y,ex,ey){c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);}
  function key(c,color,w){
    c.lineWidth=w+2.6;c.strokeStyle=INK;c.stroke();
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function vee(c,x,y,dx,dy,r){
    c.moveTo(x-r*(dx-dy*.7),y-r*(dy+dx*.7));
    c.lineTo(x,y);
    c.lineTo(x-r*(dx+dy*.7),y-r*(dy-dx*.7));
  }
  function trace(c,d){
    var dx=d.tx-d.sx,dy=d.ty-d.sy,m=Math.sqrt(dx*dx+dy*dy);
    if(m<=.01)return;
    dx/=m;dy/=m;
    var n=Math.sqrt(289*dy*dy+625*dx*dx),nx=n*dy,ny=-n*dx;
    c.globalAlpha=.13;c.fillStyle=INK;c.beginPath();
    c.moveTo(d.sx+nx,d.sy+ny);c.lineTo(d.tx+nx,d.ty+ny);c.lineTo(d.tx-nx,d.ty-ny);c.lineTo(d.sx-nx,d.sy-ny);c.closePath();c.fill();
    c.globalAlpha=d.number===2?.94:.8;c.setLineDash(d.number===2?[8,4]:[5,6]);
    if(d.number===1){line(c,d.sx,d.sy,d.tx,d.ty);key(c,GRAY,2.1);}
    else{
      line(c,d.sx+nx,d.sy+ny,d.tx+nx,d.ty+ny);key(c,PAPER,2);
      line(c,d.sx-nx,d.sy-ny,d.tx-nx,d.ty-ny);key(c,PAPER,2);
    }
    c.setLineDash([]);c.beginPath();
    var r=d.number===2?13:9,k=Math.min(1,d.t/d.warn);
    vee(c,d.sx+dx*m*k,d.sy+dy*m*k,dx,dy,r);
    vee(c,d.tx,d.ty,dx,dy,r);
    if(d.number===2)vee(c,d.tx-dx*11,d.ty-dy*11,dx,dy,r);
    key(c,PAPER,2.15);
  }
  function search(c,d){
    var x=clamp(d.trackX,22,W-22),y=clamp(d.trackY,55,H-22),r=24-6*Math.min(1,d.t/d.bridgeLen);
    c.globalAlpha=.88;c.beginPath();
    for(var j=0;j<4;j++){
      var u=j&1?-1:1,v=j&2?-1:1;
      c.moveTo(x+u*(r-7),y+v*r);c.lineTo(x+u*r,y+v*r);c.lineTo(x+u*r,y+v*(r-7));
    }
    key(c,PAPER,2.2);
  }
  function strike(c,d){
    var a=d.strike,dx=a.x1-a.x0,dy=a.y1-a.y0,n=Math.sqrt(dx*dx+dy*dy);
    if(n<.01)return;
    dx/=n;dy/=n;
    var width=d.number===2?13:9,reach=Math.min(66,Math.sqrt(Math.pow(a.x1-d.sx,2)+Math.pow(a.y1-d.sy,2)));
    c.globalAlpha=.43;line(c,a.x1-dx*reach,a.y1-dy*reach,a.x1,a.y1);c.strokeStyle=INK;c.lineWidth=width;c.stroke();
    c.globalAlpha=.86;c.lineWidth=2.9;c.strokeStyle=PAPER;c.stroke();
    c.globalAlpha=1;c.save();c.translate(a.x1,a.y1);c.scale(1,25/17);
    c.beginPath();c.arc(0,0,17,0,Math.PI*2);key(c,PAPER,2.35);c.restore();
  }
  // 붓 도구가 있을 때: 돌진 길은 평붓 획, 노리는 자리는 세 갈래 붓 자국, 달린 자리는 마른 붓결. 몸을 두르는 원은 그리지 않는다.
  function drawInk(c,d,K){
    var B=K.brush,dx,dy,m,i;
    if(d.strike){
      var a=d.strike;dx=a.x1-a.x0;dy=a.y1-a.y0;m=Math.sqrt(dx*dx+dy*dy);if(m<.01)return true;dx/=m;dy/=m;
      var back=Math.min(d.number===2?120:92,Math.sqrt(Math.pow(a.x1-d.sx,2)+Math.pow(a.y1-d.sy,2)));
      B.bar(c,a.x1-dx*back,a.y1-dy*back,a.x1,a.y1,d.number===2?38:32,{alpha:.7,base:0,from:-1,seed:3});
      for(i=-1;i<=1;i+=2)B.seg(c,a.x1-dx*back*.8-dy*i*15,a.y1-dy*back*.8+dx*i*15,a.x1-dy*i*15,a.y1+dx*i*15,2.6,{tone:'paper',under:0,alpha:.85,seed:i+1});
    }else if(d.phase==='warn'){
      dx=d.tx-d.sx;dy=d.ty-d.sy;m=Math.sqrt(dx*dx+dy*dy);if(m<=.01)return true;dx/=m;dy/=m;
      var n=Math.sqrt(289*dy*dy+625*dx*dx),nx=n*dy,ny=-n*dx,f=Math.min(1,d.t/d.warn),heavy=d.number===2;
      B.bar(c,d.sx,d.sy,d.tx,d.ty,2*n,{tone:'paper',alpha:.3,reveal:0,base:1});B.bar(c,d.sx,d.sy,d.tx,d.ty,2*n,{alpha:.24+(heavy?.4:.28)*f,reveal:Math.max(.05,f),base:.3,seed:heavy?2:4});
      for(i=-1;i<=1;i+=2)B.seg(c,d.sx+nx*i,d.sy+ny*i,d.tx+nx*i,d.ty+ny*i,heavy?3.6:2.6,{broken:true,alpha:.55+.45*f,seed:i+1});
      B.tip(c,d.tx,d.ty,dx,dy,heavy?16:12,3.6,{alpha:.5+.5*f});if(heavy)B.tip(c,d.tx-dx*13,d.ty-dy*13,dx,dy,16,3.6,{alpha:.5+.5*f,seed:1});
    }else if(d.phase==='bridge'){
      var x=clamp(d.trackX,22,W-22),y=clamp(d.trackY,55,H-22),k=1-Math.min(1,d.t/d.bridgeLen),r=20+14*k;
      for(i=0;i<3;i++){var q=-Math.PI/2+i*Math.PI*2/3+k*1.2,u=Math.cos(q),v=Math.sin(q);B.seg(c,x+u*(r+13),y+v*(r+13),x+u*r,y+v*r,3.4,{seed:i});}
    }
    return true;
  }
  function draw(c,s,ink,K){
    var d=current(s);
    if(!d||d.phase==='back'&&!d.strike)return false;
    if(ink&&ink.raw)ink.raw(1);
    c.save();
    try{
      c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='round';
      if(K&&K.brush)return drawInk(c,d,K);
      if(d.strike)strike(c,d);
      else if(d.phase==='warn')trace(c,d);
      else if(d.phase==='bridge')search(c,d);
      return true;
    }finally{c.restore();if(ink&&ink.raw)ink.raw(-1);}
  }
  return {match:match,current:current,owns:owns,move:move,draw:draw};
});
