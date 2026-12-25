/* 합일 v44 S11 only — two breakable parts of a single demonic refrain.
 * The arms can be interrupted by ordinary player shots, without new inputs,
 * score awards, entities, health pools on the player, or changes to authored fire. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossDuetV44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var W=360,H=640,TAU=Math.PI*2;
  function matches(s,r){return s.stageIndex===10&&r.profile.actor==='p2_demons'&&r.move==='escort';}
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
  function slot(x,y,side,needed,fireAt,tx,ty){
    return {x:x,y:y,side:side,r:17,need:needed,left:needed,fireAt:fireAt,tx:tx,ty:ty,last:-Infinity,fired:false,crack:0};
  }
  function start(s,g,c,r){
    var d=g.duet,p=s.player,b=s.boss,lead=[127,121,115][c.lvl];
    if(s.compact)lead=Math.ceil(lead*1.12);
    var rightFirst=!!(r.act&&d.round%2),y=clamp(b.y+72,218,275);
    // Each guard is just one short horizontal movement away from the
    // centre perch, and shoots only within its own half of the playfield.
    var aimY=clamp(p.y,435,588);
    d.active=true;d.age=0;d.until=lead+(r.act?18:0)+25;d.round++;
    d.lanes=[slot(86,y,0,2+r.act,lead+(rightFirst?18:0),clamp(p.x,40,145),aimY),
             slot(274,y,1,2+r.act,lead+(r.act&&!rightFirst?18:0),clamp(p.x,215,320),aimY)];
    c.note(s,'v44Duet');
  }
  function step(s,g,c,r,rest){ // rest: 이미 겨눈 두 팔은 끝까지 쏘고, 새로 겨누지 않는다
    if(!g.duet)g.duet={round:0,age:0,until:0,active:false,lanes:[]};
    var d=g.duet;
    if(!d.active){
      if(rest||c.special||c.closing){g.nextEscort=Math.max(g.nextEscort,g.clock+55);return;}
      if(g.clock>=g.nextEscort){g.nextEscort=g.clock+[295,277,258][c.lvl];start(s,g,c,r);}
      return;
    }
    d.age++;
    for(var i=0;i<2;i++){
      var q=d.lanes[i];if(q.crack>0)q.crack--;
      if(q.fired||d.age<q.fireAt||q.left<=0)continue;
      q.fired=true;
      // As in the old escort, keep the direction of the one projectile the
      // target actually saw; no scatter and no invisible knockback.
      var ang=Math.atan2(q.ty-q.y,q.tx-q.x);
      c.spawn(s,q.x,q.y,ang,[83,94,102][c.lvl],{size:1,formation:true,life:480});
      c.note(s,'v44DuetFire');
    }
    if(d.age>d.until){d.active=false;d.lanes=[];}
  }
  function entry(q,x,y,vx,vy,a){
    var dx=x-q.x,dy=y-q.y,c=dx*dx+dy*dy-q.r*q.r;
    if(c<=0)return 0;
    if(!a)return Infinity;
    var b=dx*vx+dy*vy,d=b*b-a*c;
    if(d<0)return Infinity;
    var t=(-b-Math.sqrt(d))/a;return t>=0&&t<=1?t:Infinity;
  }
  function contact(s,g,x,y,X,Y,note){
    var d=g.duet;
    if(!d||!d.active||s.efire===false||s.stage!=='card'||s.cardEnding)return null;
    var vx=X-x,vy=Y-y,a=vx*vx+vy*vy,t=Infinity,q=null;
    for(var i=0;i<d.lanes.length;i++){
      var f=d.lanes[i];if(f.left<=0||f.fired||d.age>=f.fireAt-1)continue;
      var u=entry(f,x,y,vx,vy,a);if(u<t){t=u;q=f;}
    }
    if(!q)return null;
    if(s.tick-q.last>=7){
      q.last=s.tick;q.left--;q.crack=10;
      note(s,q.left===0?'v44DuetBreak':'v44DuetCrack');
    }
    // A shot that physically struck the seal gets absorbed. Multiple shots
    // in an unchanged volley cannot instantly remove both stages of a seal.
    return [x+t*vx,y+t*vy];
  }
  function line(c,x,y,X,Y){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);}
  function inkline(c,paper,ink,w){c.strokeStyle=paper;c.lineWidth=w+2.4;c.stroke();c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
  function paint(c,d,ink,paper,K){
    if(!d||!d.active)return;var B=K&&K.brush;
    c.save();
    try{
      c.lineJoin='round';c.lineCap='round';
      for(var i=0;i<d.lanes.length;i++){
        var q=d.lanes[i],x=q.x,y=q.y,t=Math.min(1,d.age/q.fireAt),cut=q.left<=0;
        if(!cut&&!q.fired){
          var dx=q.tx-x,dy=q.ty-y,len=Math.hypot(dx,dy)||1;
          if(B){ // 겨누는 획이 표적까지 자라면 쏜다
            c.globalAlpha=1;B.seg(c,x+dx*20/len,y+dy*20/len,q.tx+dx*52/len,q.ty+dy*52/len,2.2,{tone:B.omen(),under:.4,alpha:.42,seed:i});
            B.seg(c,x+dx*20/len,y+dy*20/len,x+dx*t,y+dy*t,3,{tone:B.omen(),under:.4,alpha:.55+.45*t,seed:i});
          }else{
            c.globalAlpha=.44+.43*t;c.setLineDash([8,6]);
            line(c,x,y,q.tx+dx*52/len,q.ty+dy*52/len);inkline(c,paper,ink,1.9);
          }
        }
        c.setLineDash([]);c.globalAlpha=cut?.68:1;
        if(B&&K.prop&&K.prop(c,'hexagram',x,y,46,(q.side?-1:1)*d.age*.012,cut?.34:q.crack%4>=2?.5:1)){ // 봉인진: 쏘면 금이 가고 다 깎이면 갈라진다
          if(cut||q.crack>0){B.seg(c,x-13,y-19,x+2,y-3,3.4,{tone:'paper',seed:1});B.seg(c,x+2,y-3,x-5,y+7,3,{tone:'paper',seed:2});B.seg(c,x-5,y+7,x+11,y+20,3.4,{tone:'paper',seed:0});}
          if(!cut)for(var p=0;p<q.need;p++)B.disc(c,x+(p-(q.need-1)/2)*11,y+31,4.6,{tone:p<q.left?'ink':'paper',alpha:p<q.left?1:.7,seed:p});
          continue;
        }
        // Seal silhouette, distinct from the ordinary small escort diamonds.
        c.beginPath();c.moveTo(x-16,y+8);c.quadraticCurveTo(x-19,y-9,x-9,y-9);c.lineTo(x-13,y-19);
        c.lineTo(x-2,y-13);c.lineTo(x+2,y-13);c.lineTo(x+13,y-19);c.lineTo(x+9,y-9);
        c.quadraticCurveTo(x+19,y-9,x+16,y+8);c.lineTo(x+6,y+14);c.lineTo(x-6,y+14);c.closePath();
        if(!cut){c.fillStyle=q.crack%4>=2?paper:B?B.pattern(c,'ink','grain')||ink:ink;c.fill();}
        if(B){B.stroke(c,'paper',4.6);B.stroke(c,'ink',2.4);}else inkline(c,paper,ink,2);
        if(cut){
          c.beginPath();c.moveTo(x-7,y-12);c.lineTo(x+1,y-4);c.lineTo(x-5,y+2);c.lineTo(x+5,y+11);
          if(B){B.stroke(c,'paper',5);B.stroke(c,'ink',2.8);}else inkline(c,paper,ink,2.3);
        }else{
          c.globalAlpha=1;
          for(var k=0;k<q.need;k++){
            var bx=x+(k-(q.need-1)/2)*9;c.beginPath();c.rect(bx-2.7,y+3,5.4,4);
            c.strokeStyle=paper;c.lineWidth=1;c.stroke();if(k<q.left){c.fillStyle=paper;c.fill();}
          }
          if(!q.fired&&d.age>0&&!B){
            c.beginPath();c.arc(x,y,24,-Math.PI/2,-Math.PI/2+TAU*t);inkline(c,paper,ink,1.8);
          }
        }
      }
    }finally{c.restore();}
  }
  return {matches:matches,step:step,contact:contact,entry:entry,paint:paint};
});
