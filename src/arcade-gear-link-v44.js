/* 합일 v44 · S32 일반 수문장 — 맞물린 두 톱니.
 * Two opposite openings on each clock. One ring closes at a time; each plotted
 * capsule is the same path sampled for paint and collision. The atlas cards
 * and their own clocks are untouched. No timers, randomness or DOM in the rule. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilGearLinkV44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var STAGE=31,SEG=406,FIRST=407,ACTOR='p5_common',EXCLUSIVE='gear32';
  var PI=Math.PI,TAU=2*PI,DX=44,R=68,JOIN=Math.sqrt(R*R-DX*DX);
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
  // FIRST: 이름 없는 여는 페이즈(406)를 건너뛰는 실제 여정에서 이 보스가 처음 치르는 페이즈
  function matches(s,r){return s.stageIndex===STAGE&&(s.seg===SEG||s.paced&&s.seg===FIRST)&&s.bossV44&&s.entranceAll&&!s.spellOnly&&
    s.stage==='card'&&s.boss.present&&!s.boss.mid&&s.boss.actor===ACTOR&&r.act===0&&r.gimmicks.indexOf('gear_link')>=0;}
  function cuts(x,y,theta,half){
    var strokes=[],j,k;
    for(j=0;j<2;j++){
      var from=theta+j*PI+half,span=PI-2*half,points=[];
      for(k=0;k<=28;k++){
        var a=from+span*k/28;points.push([x+R*Math.cos(a),y+R*Math.sin(a)]);
      }
      strokes.push(points);
    }return strokes;
  }
  function build(p,compact,level){
    // Both true intersections and two outside escape lanes fit inside the screen.
    // From the usual lower-centre start the encounter brackets the current row:
    // the upper joint is open first; the lower joint is open on the return beat.
    var x=clamp(p.x,138,222),y=clamp(p.y-JOIN,180,536),a=Math.atan2(JOIN,DX);
    var half=compact?.56:.51,w0=[107,100,94][level];
    var q={age:0,leg:0,phase:'warn',warn:compact?Math.ceil(w0*1.12):w0,
      active:[34,37,40][level],rest:9,width:[8,9,10][level],half:half,
      rings:[{x:x-DX,y:y,theta:-a},{x:x+DX,y:y,theta:PI-a}],
      joints:[[x,y-JOIN],[x,y+JOIN]]};
    q.rings.forEach(function(g){g.strokes=cuts(g.x,g.y,g.theta,half);});return q;
  }
  function admit(s,g,r,c){
    if(g.gear32)return true;
    if(!matches(s,r)||s.v44Gear32Seen||g.exclusive||g.clock>48||!c.live||s.efire===false||
       c.busy||c.special||(s.risers||[]).some(function(q){return !q.fade;})||
       (s.floor&&s.floor.hill&&s.floor.hill.some(function(h){return h>1;}))||s.nudgeCue)return false;
    // Only start on an empty field. Never wipe or force-release an older volley.
    // A bomb/card transition clears the visible state but cannot replay it within this run.
    s.v44Gear32Seen=true;g.exclusive=EXCLUSIVE;g.gear32=build(s.player,s.compact,c.lvl);
    c.note(s,'v44GearWarn');return true;
  }
  function near(x,y,a,b){
    var dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy);
  }
  function margin(p,q){
    var arcs=q.rings[q.leg].strokes,d=Infinity;
    for(var j=0;j<arcs.length;j++)for(var i=1;i<arcs[j].length;i++)d=Math.min(d,near(p.x,p.y,arcs[j][i-1],arcs[j][i]));
    return d-q.width/2-(p.r||0);
  }
  function hit(p,q){return !!q&&q.phase==='active'&&margin(p,q)<=0;}
  function stop(g){g.gear32=null;if(g.exclusive===EXCLUSIVE)g.exclusive='';}
  function step(s,g,c){
    var q=g.gear32;
    if(!q||s.efire===false||!c.live)return false;
    if(s.cardEnding){stop(g);return false;}
    q.age++;
    if(q.age===q.warn){q.phase='active';c.note(s,'v44GearLive');}
    if(q.age===q.warn+q.active){
      q.phase='rest';
      if(q.leg===1){stop(g);return false;}
    }
    if(q.age>=q.warn+q.active+q.rest){q.age=0;q.leg=1;q.phase='warn';c.note(s,'v44GearWarn');}
    return hit(s.player,q);
  }
  function halo(c,x,y,r,a,b){c.beginPath();c.arc(x,y,r,a,b);}
  function path(c,l){c.moveTo(l[0][0],l[0][1]);for(var i=1;i<l.length;i++)c.lineTo(l[i][0],l[i][1]);}
  function edge(c,body,key,width){c.lineWidth=width+2.5;c.strokeStyle=key;c.stroke();c.lineWidth=width;c.strokeStyle=body;c.stroke();}
  function point(x,y,r,a){return [x+r*Math.cos(a),y+r*Math.sin(a)];}
  // 붓 도구가 있을 때: 깨진 시계판 둘이 맞물려 돌고, 닫히는 둘레는 붓 띠가 돌아가며 채운다. 열린 두 곳은 비취색 화살촉이 가리킨다.
  function paintInk(c,q,K){
    var B=K.brush,tone=K.mono?'paper':'jade'; // 비키면 사는 자리는 비취색, 맞는 자리만 인주색
    for(var j=0;j<2;j++){
      var s=q.rings[j],selected=j===q.leg,warning=selected&&q.phase==='warn',live=selected&&q.phase==='active',t=warning?q.age/q.warn:live?1:0,spin=(j?1:-1)*t*PI/5;
      if(!(K.prop&&K.prop(c,'p5_ring',s.x,s.y,2*(R-9),spin+j*.6,selected?.5+.35*t:.3)))B.ring(c,s.x,s.y,R-16,{alpha:selected?.5:.25,thin:true,spin:spin});
      if(!warning&&!live)continue;
      for(var m=0;m<2;m++){
        var a0=s.theta+m*PI+q.half,a1=s.theta+(m+1)*PI-q.half;
        if(live){B.band(c,s.x,s.y,R,q.width+5,a0,a1,{tone:'paper',alpha:.7,seed:m});B.band(c,s.x,s.y,R,q.width,a0,a1,{seed:m});}
        else B.omenBand(c,s.x,s.y,R,q.width,a0,a1,t,{seed:m});
        var b=s.theta+m*PI,dx=Math.cos(b),dy=Math.sin(b);
        for(var n=-1;n<=1;n+=2)B.tip(c,s.x+dx*(R+n*11),s.y+dy*(R+n*11),-dx*n,-dy*n,9,3,{tone:tone,seed:n+1,alpha:live?1:.6+.4*t});
      }
    }
  }
  function paint(c,q,ink,paper,gray,aid,mono,K){
    if(!q)return;
    if(K&&K.brush){c.save();try{paintInk(c,q,K);}finally{c.restore();}return;}
    c.save();
    try{
      c.lineJoin='round';c.lineCap='round';c.setLineDash([]);c.globalCompositeOperation='source-over';
      for(var j=0;j<2;j++){
        var s=q.rings[j],selected=j===q.leg,warning=selected&&q.phase==='warn',live=selected&&q.phase==='active',
          spin=(j?1:-1)*(warning?q.age/q.warn:live?1:0)*PI/5;
        // Cosmetic inner teeth are soft gray, detached from the actual strike radius.
        c.globalAlpha=selected?.47:.23;
        c.beginPath();
        for(var k=0;k<16;k++){
          var a=k*TAU/16+spin,z=point(s.x,s.y,R-14,a),v=point(s.x,s.y,R-8,a);
          c.moveTo(z[0],z[1]);c.lineTo(v[0],v[1]);
        }
        edge(c,gray,paper,1.1);
        c.globalAlpha=selected?.56:.24;
        halo(c,s.x,s.y,13,0,TAU);edge(c,gray,paper,1.3);
        c.beginPath();
        for(var i=0;i<3;i++){var t=point(s.x,s.y,23,TAU*i/3+spin);c.moveTo(s.x,s.y);c.lineTo(t[0],t[1]);}
        edge(c,gray,paper,1.45);
        if(!warning&&!live)continue;
        if(warning){
          c.globalAlpha=.11+.12*q.age/q.warn;c.beginPath();s.strokes.forEach(function(l){path(c,l);});
          c.strokeStyle=ink;c.lineWidth=q.width;c.stroke();
        }
        c.globalAlpha=live?1:.85;c.setLineDash(warning?[9,6]:[]);c.beginPath();
        s.strokes.forEach(function(l){path(c,l);});edge(c,ink,paper,live?q.width:2);
        c.setLineDash([]);
        // The two completely open arcs are not painted over: paired outward
        // brackets and inward-facing markers identify openings without hue.
        c.globalAlpha=live?1:.88;c.beginPath();
        for(var m=0;m<2;m++){
          var b=s.theta+m*PI,dx=Math.cos(b),dy=Math.sin(b),mid=point(s.x,s.y,R,b),tx=-dy,ty=dx;
          for(var n=-1;n<=1;n+=2){
            var x=mid[0]+dx*n*14,y=mid[1]+dy*n*14;
            c.moveTo(x+dx*n*5+tx*5,y+dy*n*5+ty*5);c.lineTo(x,y);
            c.lineTo(x+dx*n*5-tx*5,y+dy*n*5-ty*5);
          }
        }
        edge(c,mono?gray:aid,paper,2.2);
        if(warning){var t0=q.age/q.warn;c.globalAlpha=.95;halo(c,s.x,s.y,18,-PI/2,-PI/2+TAU*t0);edge(c,ink,paper,1.4);}
      }
    }finally{c.restore();}
  }
  return {matches:matches,admit:admit,build:build,step:step,hit:hit,margin:margin,paint:paint};
});
