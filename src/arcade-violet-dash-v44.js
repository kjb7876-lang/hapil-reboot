/* 합일 v44: 보라검 천사가 실제로 움직인 타격 궤적의 표시. 판정·타이밍은 엔진 소유. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilVioletDashV44=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  var INK='#201c22',PAPER='#fff3dc';
  function stroke(c,x0,y0,x1,y1,width,color){
    c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function draw(c,s,ink){
    var g=s&&s.v44,d=g&&g.seg===s.seg&&g.dash,w=d&&d.strike;
    if(!w||s.cardDown||s.cardEnding||s.stage!=='card'||s.stageIndex!==1||s.boss.actor!=='violet'||s.boss.mid||s.boss.leaving||!s.boss.present)return false;
    if(ink&&ink.raw)ink.raw(1);
    c.save();
    try{
      var dx=w.x1-w.x0,dy=w.y1-w.y0,n=Math.sqrt(dx*dx+dy*dy);
      if(!isFinite(n)||n<=0)return false;
      dx/=n;dy/=n;
      // A light ink trail marks only ground already crossed, never a new hit.
      var behind=Math.min(86,Math.sqrt(Math.pow(w.x1-d.sx,2)+Math.pow(w.y1-d.sy,2)));
      c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='source-over';
      c.globalAlpha=.47;stroke(c,w.x1-dx*behind,w.y1-dy*behind,w.x1,w.y1,13,INK);
      c.globalAlpha=.80;stroke(c,w.x1-dx*behind,w.y1-dy*behind,w.x1,w.y1,4.5,PAPER);
      c.globalAlpha=1;
      // Hit boundary is the swept 17 × 25 ellipse already used by the engine.
      // Normalize it into a round capsule; its exact dimensions are retained.
      c.save();c.translate(w.x0,w.y0);c.scale(17,25);
      c.beginPath();c.moveTo(0,0);c.lineTo((w.x1-w.x0)/17,(w.y1-w.y0)/25);
      c.lineWidth=2;c.strokeStyle='rgba(32,28,34,0.18)';c.stroke();
      c.restore();
      var nx=-dy,ny=dx,x=w.x1,y=w.y1,half=Math.sqrt(289*dy*dy+625*dx*dx);
      c.beginPath();c.moveTo(x-dx*9+nx*half*.74,y-dy*9+ny*half*.74);
      c.quadraticCurveTo(x+dx*9,y+dy*9,x-dx*9-nx*half*.74,y-dy*9-ny*half*.74);
      c.lineWidth=8;c.strokeStyle=INK;c.stroke();c.lineWidth=4.4;c.strokeStyle=PAPER;c.stroke();
      return true;
    }finally{c.restore();if(ink&&ink.raw)ink.raw(-1);}
  }
  return {draw:draw};
});
