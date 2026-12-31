/* 합일 v44 · S05 동료의 악마화 잔상. Enemy-clock only; no independent randomness.
 * One visible ink bolt from the departed body; the live boss remains the authored attacker.
 * Both the browser paint and simulation use the same swept capsule. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossEchoV44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var W=360,H=640,TAU=Math.PI*2;
  function matches(s,r){return s.stageIndex===4&&r.profile.actor==='p1_comrade'&&r.move==='blink';}
  function norm(x,y){var z=Math.sqrt(x*x+y*y);return z?[x/z,y/z]:[0,1];}
  function safePoint(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
  function start(s,g,f,r,c){
    if(g.echo||c.special||c.closing||!safePoint(s.player))return;
    var track=r.act?24:0,pre=[66,62,58][c.lvl],lock=s.compact?Math.ceil(pre*1.18):pre;
    var p=s.player,xy=norm(p.x-f.sx,p.y-f.sy),settle=!!(track&&oldThreatAt(s,p));
    g.echo={age:0,track:track,lock:lock,phase:settle?'settle':track?'track':'lock',settle:0,
      x:f.sx,y:f.sy,tx:p.x,ty:p.y,dx:xy[0],dy:xy[1],r:s.compact?8:9,tail:24,
      speed:[4.2,4.8,5.4][c.lvl],travel:0,step:0};
    if(track)g.exclusive='echo';
    // 예고 소리는 첫 step(age 0)에서 낸다: 같은 틱에 막이 끝나면 step 이 안 돌아 소리·그림이 남지 않는다(S05, 12-20).
  }
  function bounds(q){
    return [q.x+q.dx*Math.max(0,q.travel-q.tail-q.step),q.y+q.dy*Math.max(0,q.travel-q.tail-q.step),
      q.x+q.dx*q.travel,q.y+q.dy*q.travel];
  }
  function dist2(p,a,b,x,y){
    var dx=x-a,dy=y-b,px=p.x-a,py=p.y-b;
    var t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
    var u=px-t*dx,v=py-t*dy;return u*u+v*v;
  }
  function oldThreatAt(s,p){
    if((s.lasers||[]).some(function(l){return l.age<l.warn+l.active;})||
       (s.figures||[]).length||(s.risers||[]).some(function(r){return !r.fade;})||
       (s.floor&&((s.floor.warns||[]).length||(s.floor.pieces||[]).length)))return true;
    for(var i=0;i<s.n;i++){
      if(s.bexit&&s.bexit[i])continue;
      var x=s.bx[i],y=s.by[i],v=s.bs[i]*1.52,endX=x+Math.cos(s.ba[i])*v,endY=y+Math.sin(s.ba[i])*v;
      if(dist2(p,x,y,endX,endY)<88*88)return true;
    }
    return false;
  }
  function done(g){g.echo=null;if(g.exclusive==='echo')g.exclusive='';}
  function step(s,g,c){
    var q=g.echo,p=s.player;if(!q)return false;
    if(q.phase==='settle'){
      // Preserve in-flight patterns. Yield briefly when their projected path crosses
      // the player’s escape area; distant bullets need not clear the whole display.
      // 165틱이 지나도 안 비면 예고(겨눔+굳힘)를 그대로 다 보이고 쏜다: 예전에는 떠난 몸이 나타났다가 아무것도 안 하고 사라졌다(12-31)
      if(oldThreatAt(s,p)&&++q.settle<165)return false;
      q.phase='track';
    }
    if(q.age===0){
      c.note(s,'v44Echo');
      if(!q.track)c.note(s,'v44EchoLock');
    }
    q.age++;
    if(q.phase==='track'){
      if(q.age<q.track&&safePoint(p)){
        q.tx=p.x;q.ty=p.y;var xy=norm(q.tx-q.x,q.ty-q.y);
        q.dx=xy[0];q.dy=xy[1];
      }else if(q.age>=q.track){
        q.phase='lock';c.note(s,'v44EchoLock');
      }
    }
    if(q.phase==='lock'&&q.age>=q.track+q.lock){q.phase='shot';c.note(s,'v44EchoFire');}
    if(q.phase!=='shot')return false;
    // Only the swept capsule does damage. A dotted aim or the ghost itself never hits.
    q.step=q.speed;q.travel+=q.step;
    var v=bounds(q),r=q.r+p.r,hit=dist2(p,v[0],v[1],v[2],v[3])<r*r;
    var x=v[0],y=v[1];
    if(x<-q.r-4||x>W+q.r+4||y<-q.r-4||y>H+q.r+4||q.travel>850)done(g);
    return hit;
  }
  function line(c,x,y,X,Y){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);}
  function high(c,lo,hi,w){c.strokeStyle=lo;c.lineWidth=w+2.6;c.stroke();c.strokeStyle=hi;c.lineWidth=w;c.stroke();}
  function halo(c,x,y,r,a){c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*a);}
  // 붓 도구가 있을 때: 떠난 몸의 그림이 먹 잔상으로 남고, 겨눈 획이 끝까지 자라면 쏜다.
  function paintInk(c,q,K){
    var B=K.brush,v;
    if(q.phase==='shot'){
      v=bounds(q);var back=Math.min(70,q.travel);
      B.bar(c,v[2]-q.dx*back,v[3]-q.dy*back,v[2],v[3],2*q.r+5,{tone:'paper',reveal:0,base:.9,alpha:.6});B.bar(c,v[2]-q.dx*back,v[3]-q.dy*back,v[2],v[3],2*q.r,{base:.5,brush:90,seed:2,from:-1});
      if(!(K.prop&&K.prop(c,'skull',v[2]-q.dx*6,v[3]-q.dy*6,42,Math.atan2(q.dy,q.dx))))B.disc(c,v[2],v[3],q.r+2,{seed:1});return;
    }
    var settled=q.phase!=='settle',locked=q.phase==='lock',left=locked?(q.age-q.track)/q.lock:q.age/Math.max(1,q.track),breathe=.5+.08*Math.sin(q.age*.16);
    if(!(K.prop&&K.prop(c,'p1_comrade',q.x,q.y,92,0,locked?.5+.4*left:breathe)))B.disc(c,q.x,q.y,17,{alpha:.6,seed:1,spin:q.age*.01});
    if(!settled)return;
    var ex=q.dx>0?(W+8-q.x)/q.dx:q.dx<0?(-8-q.x)/q.dx:Infinity,ey=q.dy>0?(H+8-q.y)/q.dy:q.dy<0?(-8-q.y)/q.dy:Infinity,len=Math.min(ex,ey);
    if(!Number.isFinite(len)||len<30)return;
    var x0=q.x+q.dx*24,y0=q.y+q.dy*24,run=len-24;
    var hot=B.omen();
    if(!locked)B.seg(c,x0,y0,x0+q.dx*run,y0+q.dy*run,2.6,{tone:hot,under:.4,alpha:.6});
    else{var f=Math.min(1,left);B.omenBar(c,x0,y0,x0+q.dx*run,y0+q.dy*run,2*q.r,f);B.tip(c,x0+q.dx*run*f,y0+q.dy*run*f,q.dx,q.dy,10,3,{tone:hot});}
  }
  function paint(c,q,ink,paper,K){
    if(!q)return;
    c.save();
    try{
      c.lineCap='round';c.lineJoin='round';c.setLineDash([]);
      if(K&&K.brush)return paintInk(c,q,K);
      if(q.phase==='shot'){
        var v=bounds(q);
        c.globalAlpha=1;line(c,v[0],v[1],v[2],v[3]);
        high(c,paper,ink,2*q.r);
        // Directional brush streak; the thin highlight never extends the hitbox.
        c.globalAlpha=.78;line(c,v[0]+q.dx*4,v[1]+q.dy*4,v[2],v[3]);
        c.strokeStyle=paper;c.lineWidth=2;c.stroke();
        return;
      }
      var settled=q.phase!=='settle',locked=q.phase==='lock',left=locked?(q.age-q.track)/q.lock:q.age/Math.max(1,q.track);
      // Traced from the actual old position to the aimed edge. Two strokes
      // (tracking) and one sealed brush line (locked) are distinct in monochrome.
      var ex=q.dx>0?(W+8-q.x)/q.dx:q.dx<0?(-8-q.x)/q.dx:Infinity;
      var ey=q.dy>0?(H+8-q.y)/q.dy:q.dy<0?(-8-q.y)/q.dy:Infinity;
      var len=Math.min(ex,ey);if(!Number.isFinite(len))len=0;
      c.setLineDash(locked?[12,6]:[3,8]);c.globalAlpha=locked?.86:.55;
      if(settled){line(c,q.x,q.y,q.x+q.dx*len,q.y+q.dy*len);high(c,paper,ink,locked?2.1:1.5);}
      c.setLineDash([]);c.globalAlpha=1;
      // Empty brush likeness: jagged cloak and offset ink silhouette, no false collision ring.
      c.beginPath();c.moveTo(q.x-12,q.y+14);c.quadraticCurveTo(q.x-12,q.y+2,q.x-9,q.y-4);
      c.quadraticCurveTo(q.x-8,q.y-14,q.x,q.y-15);c.quadraticCurveTo(q.x+8,q.y-14,q.x+10,q.y-5);
      c.lineTo(q.x+14,q.y+13);c.lineTo(q.x+4,q.y+10);c.lineTo(q.x-4,q.y+15);c.closePath();
      c.fillStyle=ink;c.globalAlpha=.65;c.fill();c.globalAlpha=1;high(c,ink,paper,1.5);
      if(left>0){halo(c,q.x,q.y,21,Math.min(1,left));high(c,paper,ink,1.9);}
      if(locked&&len>20){
        var d=Math.min(len-7,42),x=q.x+q.dx*d,y=q.y+q.dy*d;
        c.beginPath();c.moveTo(x-q.dx*7-q.dy*5,y-q.dy*7+q.dx*5);c.lineTo(x,y);
        c.lineTo(x-q.dx*7+q.dy*5,y-q.dy*7-q.dx*5);high(c,paper,ink,2.1);
      }
    }finally{c.restore();}
  }
  return {matches:matches,start:start,step:step,bounds:bounds,dist2:dist2,paint:paint};
});
