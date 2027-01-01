/* 합일 v44 · S21 강철 군단 — 아래로 밀려 내려오는 두 차례 포대 사격.
 * One open slot in each moving rank. The second rank changes slot only
 * after the first has left the arena. No independent clock, RNG or saves. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilLegionRanksV44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var W=360,H=640,STAGE=20,SEG=259,FIRST=260,ACTOR='p3_legion',EXCLUSIVE='legion21',SOURCE=-9;
  // FIRST: 이름 없는 여는 페이즈(259)를 건너뛰는 실제 여정에서 이 보스가 처음 치르는 페이즈
  function matches(s,r){
    return s.stageIndex===STAGE&&(s.seg===SEG||s.paced&&s.seg===FIRST)&&s.bossV44&&s.entranceAll&&!s.spellOnly&&s.stage==='card'&&
      s.boss.present&&!s.boss.mid&&s.boss.actor===ACTOR&&r.act===0&&r.gimmicks.indexOf('artillery_ranks')>=0;
  }
  function build(p,compact,lv){
    var base=Math.min(4,Math.max(0,Math.round((p.x-60)/60)));
    var first=base<2?base+1:base>2?base-1:p.x<=180?base-1:base+1;
    // Snap once to the initial grid for a reachable course. The guns do not track.
    var warn=[84,80,76][lv],follow=[60,58,56][lv];
    return {phase:'warn',age:0,rank:0,slots:[60+first*60,60+base*60],gap:[30,28,26][lv]+(compact?2:0),
      warn:compact?Math.ceil(warn*1.17):warn,follow:compact?Math.ceil(follow*1.17):follow,rest:11,speed:[15,16,17][lv],depth:[8,9,10][lv],y:SOURCE,prev:SOURCE};
  }
  function admit(s,g,r,c){
    if(g.legion21)return true;
    if(!matches(s,r)||s.v44Legion21Seen||g.exclusive||g.clock>42||!c.live||s.efire===false||
       c.busy||c.special||(s.risers||[]).some(function(q){return !q.fade;})||s.nudgeCue||
       (s.floor&&s.floor.hill&&s.floor.hill.some(function(h){return h>1;})))return false;
    s.v44Legion21Seen=true;g.exclusive=EXCLUSIVE;g.legion21=build(s.player,s.compact,c.lvl);
    c.note(s,'v44LegionWarn');return true;
  }
  function edges(q){
    var x=q.slots[q.rank];
    return {left:x-q.gap,right:x+q.gap,top:q.prev-q.depth,bottom:q.y+q.depth};
  }
  function margin(p,q){
    var b=edges(q),dy=Math.max(b.top-p.y,p.y-b.bottom,0);
    var dx=Math.max(0,Math.min(p.x-b.left,b.right-p.x));
    return Math.hypot(dx,dy)-(p.r||0);
  }
  function hit(p,q){return q.phase==='active'&&margin(p,q)<=0;}
  function stop(g){g.legion21=null;if(g.exclusive===EXCLUSIVE)g.exclusive='';}
  function step(s,g,c){
    var q=g.legion21;
    if(!q||s.efire===false||!c.live)return false;
    if(s.cardEnding){stop(g);return false;}
    if(q.phase==='warn'&&++q.age>=q.warn){
      q.age=0;q.phase='active';c.note(s,'v44LegionFire');
    }else if(q.phase==='active'){
      q.prev=q.y;q.y+=q.speed;q.age++;
      if(q.prev-q.depth>H+1){
        if(q.rank===1){stop(g);return false;}
        q.phase='rest';q.age=0;
      }
    }else if(q.phase==='rest'&&++q.age>=q.rest){
      q.phase='warn';q.age=0;q.rank=1;q.warn=q.follow;q.y=q.prev=SOURCE;c.note(s,'v44LegionWarn');
    }
    return hit(s.player,q);
  }
  function edge(c,ink,paper,width){
    c.strokeStyle=paper;c.lineWidth=width+2.6;c.stroke();
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function nose(c,x,y){c.moveTo(x-5,y-4);c.lineTo(x,y+2);c.lineTo(x+5,y-4);}
  function block(c,x0,x1,t,b,ink,paper){
    var len=x1-x0;if(len<1)return;
    // These two rectangles are both the painted volley and the swept hit volume.
    c.fillStyle=ink;c.fillRect(x0,t,len,b-t);
    c.strokeStyle=paper;c.lineWidth=1.7;c.strokeRect(x0+.85,t+.85,len-1.7,b-t-1.7);
    // Faint breech panels imply a massed formation, not false dodge slots.
    c.globalAlpha=.30;c.beginPath();
    c.moveTo(x0+3,t+7);c.lineTo(x1-3,t+7);
    for(var z=x0+13;z<x1-12;z+=18){c.moveTo(z,t+7);c.lineTo(z-4,t+12);c.lineTo(z-4,t+17);}
    c.lineWidth=1;c.stroke();c.globalAlpha=1;c.beginPath();
    for(var x=x0+10;x<x1-9;x+=18)nose(c,x,b-5);
    c.lineWidth=1.4;c.stroke();
  }
  // 붓 도구가 있을 때: 포열이 내려오는 자리는 평붓 띠, 그 앞머리에 포탄 그림이 나란히 내리꽂힌다. 빈칸은 한지 그대로 남는다.
  function paintInk(c,q,K){
    var b=edges(q),warn=q.phase==='warn',t=warn?q.age/q.warn:1,B=K.brush,tone=K.mono?'paper':'jade',x,i;
    function shells(y,long,a){for(x=12;x<W;x+=24)if(x<b.left-9||x>b.right+9)if(!(K.prop&&K.prop(c,'p3_casing',x,y+(Math.round(x/24)%2?6:0),long,Math.PI/2,a)))B.disc(c,x,y,long*.2,{alpha:a,seed:x});}
    if(warn){
      // 포구 앞의 먹 바림이 짙어지다 끝까지 닿는 순간 쏜다. 빈칸 양 끝만 아래까지 획으로 이어 준다.
      var L=H-72,g=c.createLinearGradient(0,60,0,60+L*(.25+.75*t)),rgb=K.mono?'29,26,32,':'184,57,45,';g.addColorStop(0,'rgba('+rgb+'0)');g.addColorStop(.09,'rgba('+rgb+(.4+.2*t).toFixed(3)+')');g.addColorStop(1,'rgba('+rgb+(K.mono?0:.1)+')');
      c.fillStyle=g;c.fillRect(0,60,b.left,L);c.fillRect(b.right,60,W-b.right,L);
      B.seg(c,b.left,62,b.left,606,2.4,{tone:B.omen(),under:.4,alpha:.45+.5*t});B.seg(c,b.right,62,b.right,606,2.4,{tone:B.omen(),under:.4,alpha:.45+.5*t,seed:1});
      shells(40+14*t,54,.55+.45*t);
      for(i=0;i<=q.rank;i++)B.tip(c,(b.left+b.right)/2,92+i*13,0,1,10,3,{tone:tone,alpha:.6+.4*t,seed:i});
    }else{
      if(b.bottom+12<600){B.seg(c,b.left,b.bottom+12,b.left,606,2.8,{broken:true,alpha:.7});B.seg(c,b.right,b.bottom+12,b.right,606,2.8,{broken:true,alpha:.7,seed:1});}
      [[0,b.left],[b.right,W]].forEach(function(r,n){
        var top=Math.max(-20,b.top-74);if(r[1]-r[0]<2)return;
        B.area(c,r[0],top,r[1],b.top+2,{along:'y',alpha:.4,base:.25,from:-1,seed:n});
        B.area(c,r[0],b.top,r[1],b.bottom,{tone:'paper',base:1,reveal:0,alpha:.6});B.area(c,r[0],b.top,r[1],b.bottom,{along:'x',base:.75,seed:n+1,brush:34});
        B.box(c,r[0],b.top,r[1],b.bottom,3.4,{seed:n});
      });
      shells(b.bottom-25,58,1);
    }
  }
  function paint(c,q,ink,paper,gray,K){
    if(!q||q.phase==='rest')return;
    if(K&&K.brush){c.save();try{paintInk(c,q,K);}finally{c.restore();}return;}
    var b=edges(q),warn=q.phase==='warn',x=(b.left+b.right)/2,t=warn?q.age/q.warn:1;
    c.save();
    try{
      c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='butt';
      // A narrow outlined guide, not a filled field. Beneath the avatar.
      var y0=warn?72:Math.max(72,b.bottom+10);
      if(y0<606){
        c.globalAlpha=warn?.74:.58;c.setLineDash([5,8]);c.beginPath();
        c.moveTo(b.left,y0);c.lineTo(b.left,606);c.moveTo(b.right,y0);c.lineTo(b.right,606);
        edge(c,gray,paper,1.5);c.setLineDash([]);
        c.globalAlpha=.91;c.beginPath();
        for(var y=118;y<=596;y+=84)if(y>=y0+6){c.moveTo(b.left,y+10);c.lineTo(b.left+7,y+10);c.moveTo(b.right,y+10);c.lineTo(b.right-7,y+10);}
        edge(c,ink,paper,1.3);
      }
      c.globalAlpha=1;c.setLineDash([]);
      if(warn){
        // Charge fills in place. One/two ticks show firing order without color or words.
        c.beginPath();c.moveTo(6,59);c.lineTo(b.left,59);c.moveTo(b.right,59);c.lineTo(354,59);
        c.setLineDash([6,5]);edge(c,ink,paper,2);c.setLineDash([]);
        c.beginPath();
        for(var a=24;a<=336;a+=24)if(a<b.left-8||a>b.right+8)nose(c,a,68);
        edge(c,ink,paper,1.8);
        c.beginPath();for(var i=0;i<=q.rank;i++){var xx=x+(i-q.rank/2)*9;c.moveTo(xx,49);c.lineTo(xx,58);}
        edge(c,gray,paper,2.1);
        c.fillStyle=ink;c.fillRect(x-16,62,32,4);c.fillStyle=paper;c.fillRect(x-15,63,30*t,2);
      }else{
        block(c,0,b.left,b.top,b.bottom,ink,paper);block(c,b.right,W,b.top,b.bottom,ink,paper);
        if(b.bottom>29&&b.bottom<609){
          // Opposed shoulder brackets hug the actual opening; not heal markers.
          c.beginPath();
          c.moveTo(b.left,b.bottom+1);c.lineTo(b.left,b.bottom+8);c.lineTo(b.left+7,b.bottom+8);
          c.moveTo(b.right,b.bottom+1);c.lineTo(b.right,b.bottom+8);c.lineTo(b.right-7,b.bottom+8);
          edge(c,ink,paper,1.7);
        }
      }
    }finally{c.restore();}
  }
  return {matches:matches,build:build,admit:admit,edges:edges,margin:margin,hit:hit,step:step,paint:paint};
});
