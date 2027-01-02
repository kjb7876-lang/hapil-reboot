/* 합일 v44 전투 감독. 52개 실제 스테이지 순서(같은 actor라도 별도 전투).
 * 기존 정경, 저장, 패턴 데이터와 별개. DOM·벽시계·독자 난수 없음. */
(function(root,factory){
  var echo=typeof module==='object'&&module.exports?require('./arcade-boss-echo-v44.js'):root.HapilBossEchoV44;
  var duet=typeof module==='object'&&module.exports?require('./arcade-boss-duet-v44.js'):root.HapilBossDuetV44;
  var gear=typeof module==='object'&&module.exports?require('./arcade-gear-link-v44.js'):root.HapilGearLinkV44;
  var legion=typeof module==='object'&&module.exports?require('./arcade-legion-ranks-v44.js'):root.HapilLegionRanksV44;
  var sigs=typeof module==='object'&&module.exports?require('./arcade-boss-sigs-v44.js'):root.HapilBossSigsV44;
  if(typeof module==='object'&&module.exports){require('./arcade-boss-sigs-p12-v44.js');require('./arcade-boss-sigs-p35-v44.js');require('./arcade-boss-sigs-p68-v44.js');}
  var api=factory(echo,duet,gear,legion,sigs);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossProfiles=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Echo,Duet,Gear,Legion,Sigs){
  'use strict';
  var W=360,H=640;
  function list(s){return s?s.split(','):[];}
  function row(part,actor,moves,gimmicks,specials,opening,charts,extra){
    var m=list(moves),g=gimmicks.split('/').map(list);
    if(m.length!==g.length)throw new Error('v44 act count: '+actor);
    return {part:part,actor:actor,move:m,gimmick:g,specials:list(specials),rhythmOpening:!!opening,charts:list(charts),extra:list(extra)};
  }
  var Pursuit=typeof module==='object'&&module.exports&&typeof require==='function'
    ?require('./arcade-chaser-pursuit-v44.js'):(typeof window!=='undefined'?window:globalThis).HapilChaserPursuitV44;
  var chaserTools={ease:ease,touch:segmentTouch,trail:function(s,g,x,y,c){zone(s,g,x,y,23,54,126,'dash',c);}};
  var PROFILES=[
    row(1,'p1_tree','roam,roam','/linger'),
    row(1,'violet','roam,dash,dash','/dash_trail/dash_trail'),
    row(1,'p1_horn','roam,orbit','/'),
    row(1,'p1_chaser','dash,dash','dash_trail/dash_trail'),
    row(1,'p1_comrade','blink,blink','linger/linger'),
    row(1,'p1_gate','anchor,anchor','rhythm_only/rhythm_only','laser',true,'trill'),
    row(1,'balrog','roam,dash,anchor','/linger/linger'),
    row(1,'mask','blink,blink','/'),
    row(1,'p1_staff','orbit,orbit','drop_mark/drop_mark'),
    row(1,'lucifer','roam,anchor,dash','/dark,safe_ring/rhythm_only','laser',true,'swing'),
    row(2,'p2_demons','escort,escort','/'),
    row(2,'p2_belphegor','anchor,anchor','linger/linger'),
    row(2,'p2_leviathan','orbit,orbit','linger/linger','',false,'','weapon'),
    row(2,'p2_beelzebub','anchor,anchor','wind_in/wind_in','',false,'','weapon'),
    row(2,'asmodeus','blink,anchor,blink','/wind_out/'),
    row(2,'p2_greed','roam,anchor','linger/linger'),
    row(2,'p2_mammon','orbit,orbit','drop_mark/drop_mark'),
    row(2,'p2_wrath','dash,dash','linger/linger'),
    row(2,'pride','escort,escort','rhythm_only/linger','laser',true,'squeeze'),
    row(2,'p2_core','anchor,orbit,anchor','wind_in,linger/drop_mark,wind_out/rhythm_only,safe_ring','laser',false,'swing'),
    row(3,'p3_legion','escort,escort','artillery_ranks/'),
    row(3,'p3_rampart','anchor,anchor','rhythm_only/rhythm_only','tetris'),
    row(3,'controller','roam,blink','/'),
    row(3,'controller','orbit,orbit','rhythm_only/rhythm_only','laser',true,'climb'),
    row(3,'p3_body','anchor,anchor','safe_ring/safe_ring'),
    row(3,'p3_gate','anchor,escort','signal/signal','tetris'),
    row(4,'goblin','dash,escort,dash','dash_trail/linger/dash_trail','',false,'','weapon'),
    row(4,'p4_knight','roam,orbit,dash','//safe_ring','',false,'','weapon'),
    row(4,'insomnia','blink,blink,anchor','dark/signal/drop_mark'),
    row(5,'p5_cult','anchor,anchor','/','drawing'),
    row(5,'p5_archon','anchor,anchor','/'),
    row(5,'p5_common','orbit,orbit','gear_link/'),
    row(5,'p5_grand','anchor,anchor','rhythm_only/rhythm_only','stones'),
    row(5,'p5_furnace','anchor,anchor','wind_up/linger'),
    row(5,'p5_neuron','roam,roam','rhythm_only/rhythm_only','laser',true,'slide,climb'),
    row(5,'p5_keeper','blink,blink','linger/linger','stones'),
    row(5,'p5_rings','anchor,anchor','safe_ring/safe_ring','drawing'),
    row(5,'arbelia','blink,orbit,anchor','drop_mark/signal/drop_mark','drawing'),
    row(5,'siren','orbit,anchor,anchor','wind_in/rhythm_only/dark,safe_ring','laser',true,'jangdan'),
    row(6,'chief','escort,dash','/'),
    row(6,'p6_demons','escort,escort','linger/linger'),
    row(6,'chief','blink,escort,dash','dark/dark/drop_mark'),
    row(7,'p7_car','dash,dash','dash_trail/dash_trail'),
    row(7,'p7_shadow','blink,blink','dark/dark'),
    row(7,'p7_alarm','anchor,anchor','drop_mark/linger'),
    row(7,'executor','orbit,anchor','signal/rhythm_only','laser',true,'slide'),
    row(8,'p8_chip','anchor,anchor','rhythm_only/rhythm_only','tetris'),
    row(8,'p8_collective','escort,escort','wind_side/wind_side'),
    row(8,'p8_brainwashed_elder','roam,anchor','safe_ring/wind_out','drawing'),
    row(8,'rian','escort,dash,orbit','linger/drop_mark/linger','',false,'','weapon'),
    row(8,'cultist','anchor,blink','drop_mark/drop_mark','drawing'),
    row(8,'cultist','roam,anchor,orbit,blink,anchor','linger,dash_trail/wind_in,drop_mark/signal,grid/dark,safe_ring/rhythm_only','drawing,laser',false,'trill,jangdan,climb,slide,squeeze,swing')
  ];
  function getProfile(stageIndex,actor){var p=PROFILES[stageIndex];return p&&p.actor===actor?p:null;}
  function actIndex(no,count,acts){return Math.max(0,Math.min(acts-1,Math.floor(((no||1)-1)*acts/Math.max(1,count||1))));}
  function rules(s,g,pi){
    if(!s.bossV44||!s.entranceAll||s.spellOnly||!g||g.mid||g.kind!=='card'||!pi)return null;
    var p=getProfile(g.stage,g.actor);if(!p)return null;
    var a=actIndex(pi.no,pi.count,p.move.length),specials=p.specials;
    // Only the score's rhythm acts (except the optional, separately authored opener).
    if(specials.indexOf('laser')!==-1&&p.gimmick[a].indexOf('rhythm_only')===-1)specials=specials.filter(function(k){return k!=='laser';});
    // The finale's early geometry uses the inherited card and drawing only in the opening act.
    if(g.stage===51)specials=a===0?['drawing']:a===4?['laser']:[];
    return {profile:p,act:a,move:p.move[a],gimmicks:p.gimmick[a],specials:specials,extra:p.extra,rhythmOpening:p.rhythmOpening};
  }
  function opening(s,g){
    var p=getProfile(g.stage,g.actor);
    return !!(s.bossV44&&s.entranceAll&&!s.spellOnly&&!g.mid&&p&&p.rhythmOpening);
  }
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function length(dx,dy){return Math.sqrt(dx*dx+dy*dy);}
  function has(r,k){return r.gimmicks.indexOf(k)>=0;}
  function warn(s,n){return s.compact?Math.ceil(n*1.18):n;}
  function radius(s,n){return (s.compact ? .88 : 1)*n;}
  function fresh(s,r){
    return {seg:s.seg,act:r.act,clock:0,zones:[],marks:[],rings:[],dash:null,blink:null,escort:[],darkAlpha:0,signal:null,
      wind:{vx:0,vy:0,mode:'',on:false},exclusive:'',grid:null,gridRounds:0,drain:0,again:0,nextZone:100,nextMark:126,nextExclusive:r.move==='dash'?150:1,nextEscort:94,nextDash:84,nextBlink:Echo&&Echo.matches(s,r)&&r.act||Sigs&&s.sigShown===s.stageIndex||s.paced&&(s.stageIndex===37||s.stageIndex===41)?92:190}; // 고유 공격을 한 번 보인 뒤의 카드에서는 순간이동이 고유 공격 차례(130)보다 먼저 온다: 늘 뒤로 밀려 한 번도 안 나오던 보스가 셋 있었다(12-31). 38·42스테이지는 순간이동하는 막이 첫 페이즈 하나뿐이라 고유 공격보다 먼저 온다
  }
  function clear(s){if(s.v44)s.v44=null;}
  /* 이미 예고했거나 켜진 것이 남아 있는가(사용자 12-25 "패턴이 다 연출되기전에 사라지는 버그"). 남아 있으면 카드·큰 공격이 기다려 준다.
   * 빈 화면을 기다리기만 하던 차례(drain)는 아직 아무것도 보여 주지 않았으니 세지 않는다. */
  function owes(s){return !!(Sigs&&Sigs.owes(s));}
  function aiming(g){return g.escort.some(function(a){return a.age>=0;})||!!(g.duet&&g.duet.active);}
  function casting(s){
    var g=s.v44;if(!g||g.seg!==s.seg)return false;
    return !!(g.sig&&g.sig.phase!=='drain'||g.signal||g.grid||g.rings.length||g.zones.length||g.marks.length||g.echo||g.gear32||g.legion21||
      g.blink||g.dash&&(g.dash.phase!=='back'||g.dash.strike)||aiming(g)||g.darkAlpha>.04);
  }
  function ensure(s,r){var g=s.v44;if(!g||g.seg!==s.seg||g.act!==r.act)g=s.v44=fresh(s,r);return g;}
  function ready(g,key,t){if(g.clock<g[key])return false;g[key]=g.clock+t;return true;}
  function circle(x,y,r,age,warnT,active,tag){return {x:x,y:y,r:r,age:age,warn:warnT,active:active,tag:tag};}
  function zone(s,g,x,y,r,w,a,tag,c){
    if(g.zones.length>=4)return;
    g.zones.push(circle(x,y,radius(s,r),0,warn(s,w),a,tag));c.note(s,'v44Zone');
  }
  function ringTarget(s,c){
    var p=s.player;
    for(var i=0;i<7;i++){
      var a=c.rand(s)*Math.PI*2,d=86+c.rand(s)*44;
      var x=clamp(p.x+Math.cos(a)*d,34,W-34),y=clamp(p.y+Math.sin(a)*d,66,H-40),actual=length(x-p.x,y-p.y);
      if(actual>=70&&actual<=132&&(!c.safePoint||c.safePoint(s,x,y)))return [x,y];
    }
    var toward=p.y>H/2?-1:1,candidates=[[clamp(p.x,34,W-34),clamp(p.y+92*toward,66,H-40)], [clamp(p.x+(p.x<W/2?96:-96),34,W-34),clamp(p.y,66,H-40)]];
    for(i=0;i<candidates.length;i++){var k=candidates[i];if(length(k[0]-p.x,k[1]-p.y)<=132&&(!c.safePoint||c.safePoint(s,k[0],k[1])))return k;}
    return null;
  }
  // Prepare this tick's clock, before any new legacy pattern can start.
  function clock(s,r,c){
    var g=ensure(s,r);
    if(s.efire===false||!c.live)return g;
    g.clock++;
    if(g.sig&&g.sig.phase==='drain'&&!c.owed&&(c.closing||c.down)){g.sig=null;g.exclusive='';g.nextSig=g.clock+90;}
    if(c.closing){ // 마무리만 한다: 기다리던 차례는 물리고 새로 열지 않는다. 이 싸움에서 아직 못 보인 고유 공격 하나만은 연다(c.owed)
      if((g.exclusive==='ring'||g.exclusive==='signal'||g.exclusive==='grid')&&!g.signal&&!g.grid&&!g.rings.length){g.exclusive='';g.nextExclusive=g.clock+66;}
      if(c.owed&&Sigs)Sigs.admit(s,g,r,c);
      return g;
    }
    if(Gear&&Gear.admit(s,g,r,c))return g;
    if(Legion&&Legion.admit(s,g,r,c))return g;
    if(Sigs&&!(c.big&&!g.sig)&&Sigs.admit(s,g,r,c))return g; // 이 페이즈의 큰 공격이 먼저 나온다
    var rules=has(r,'safe_ring')?'ring':has(r,'signal')?'signal':'';
    if(!g.exclusive&&!c.special&&rules&&!g.dash&&!g.blink&&g.clock>=g.nextExclusive){
      g.exclusive=rules;g.drain=0;g.nextExclusive=g.clock+(rules==='ring'?375:275);
    }
    if(g.exclusive&&g.exclusive!=='echo'&&!g.signal&&!g.grid&&!g.rings.length){
      g.drain++;
      // Let already cast authored projectiles leave naturally. If the field
      // cannot be freed, abandon this attempt, not the entire legacy pattern.
      if(g.drain>600){g.exclusive='';g.nextExclusive=g.clock+66;}
      else if(!c.busy&&g.drain>=12){
        if(g.exclusive==='ring'){
          var xy=ringTarget(s,c);
          if(xy){g.rings.push(circle(xy[0],xy[1],radius(s,[67,63,60][c.lvl]),0,warn(s,120),45,'safe'));c.note(s,'v44Ring');}
          else{g.exclusive='';g.nextExclusive=g.clock+44;}
        }else if(g.exclusive==='grid'){
          var gd=c.grid?c.grid(s,warn(s,78),44):{warn:warn(s,78),active:44};
          g.grid={age:0,warn:gd.warn,active:gd.active,fade:gd.fade||14};g.gridRounds++;
        }else{
          var kind=g.again++%2?'stop':'move';if(has(r,'grid'))g.gridRounds++;
          g.signal={kind:kind,age:0,warn:warn(s,60),active:45,failed:false,idle:0,penalty:null};
          c.note(s,kind==='stop'?'v44Stop':'v44Move');
        }
      }
    }
    return g;
  }
  /* 탄을 비우고 혼자 도는 기믹(환한 고리·신호·격자) 뒤에는 본 공격이 적어도 이만큼 돈다(1-2 13차 심사 UX "후반 보스전이 비어 보인다"):
     앞선 탄이 나가기를 오래 기다린 뒤에는 다음 차례가 이미 지나 있어서, 같은 기믹이 곧바로 한 번 더 돌며 판이 6초 넘게 비었다 */
  var GIMMICK_REST=150;
  function rest(g){g.nextExclusive=Math.max(g.nextExclusive,g.clock+GIMMICK_REST);}
  function ease(b,x,y,k){b.targetX=x;b.targetY=y;b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;}
  function move(s,r,c){
    var g=ensure(s,r),b=s.boss,m=r.move,t=g.clock;if(g.dash)g.dash.hit=false;
    if(s.efire===false)return true;
    if(!c.live)return false;
    if(Sigs&&g.exclusive===Sigs.EXCLUSIVE){if(g.sig&&g.sig.phase!=='drain')Sigs.pose(s,g,ease);return !!(g.sig&&g.sig.phase!=='drain')||m!=='roam';}
    if(g.exclusive==='ring'||g.exclusive==='signal'){
      if(m==='anchor')ease(b,W/2,232,.035);
      return m!=='roam';
    }
    if(m==='anchor'){ease(b,W/2+Math.sin(t*.019)*16,232+Math.sin(t*.014)*16,.034);return true;}
    if(m==='orbit'){
      var a=t/265*Math.PI;
      // 보스와 등 뒤 고리가 판 밖으로 잘리지 않고, 영웅 앞까지 내려와 판을 반으로 막지 않는 만큼만 돈다(심사 12-31: 9·17·39스테이지)
      ease(b,W/2+Math.cos(a)*92,204+Math.sin(a*2)*44+Math.abs(Math.cos(a))*36,.043);
      return true;
    }
    if(m==='blink'){
      if(!g.blink&&!c.closing&&!c.special&&g.exclusive!=='echo'&&b.y>80&&ready(g,'nextBlink',[240,215,190][c.lvl])){
        var spots=[[94,150],[W-94,150],[W/2,121],[W/2,228]],at=Math.floor(c.rand(s)*4);
        if(length(spots[at][0]-b.x,spots[at][1]-b.y)<56)at=(at+1)%4;
        g.blink={t:0,sx:b.x,sy:b.y,tx:spots[at][0],ty:spots[at][1],phase:'out'};c.note(s,'v44Blink');
      }
      if(g.blink){
        var f=g.blink;f.t++;
        if(f.t===24){f.phase='in';if(!g.exclusive&&!c.closing){if(Echo&&Echo.matches(s,r))Echo.start(s,g,f,r,c);else zone(s,g,f.sx,f.sy,32,60,150,'blink',c);}b.x=b.targetX=f.tx;b.y=b.targetY=f.ty;}
        if(f.t>=48)g.blink=null;
        return true;
      }
      return b.y>=80;
    }
    if(m==='dash'&&Pursuit&&Pursuit.match(s))return Pursuit.move(s,g,c,chaserTools);
    var dashMode=m==='dash'||has(r,'dash_trail')&&s.stageIndex===51;
    if(dashMode&&!c.wrath){
      var d=g.dash,p=s.player;
      if(!d&&!c.closing&&!c.special&&b.y>82&&ready(g,'nextDash',[254,223,198][c.lvl])){
        var tx=clamp(p.x,34,W-34),ty=clamp(p.y,188,H-48),sx=b.x,sy=b.y;
        if(s.stageIndex===42){sx=48+Math.min(3,Math.floor(p.x/(W/4)))*88;tx=sx;ty=H-47;}
        else if(s.stageIndex===1&&r.act===2)tx=tx<W/2?W-42:42;
        d=g.dash={phase:'warn',t:0,warn:warn(s,[60,54,48][c.lvl]),sx:sx,sy:sy,tx:tx,ty:ty,hit:false};c.note(s,'v44Dash');
      }
      if(!d)return false;
      d.t++;
      if(d.phase==='warn'){
        ease(b,d.sx,d.sy,.13);
        if(d.t>=d.warn){b.x=d.sx;b.y=d.sy;d.phase='go';d.t=0;}
      }else if(d.phase==='go'){
        var ox=b.x,oy=b.y,part=Math.min(1,d.t/[29,24,20][c.lvl]);
        b.x=d.sx+(d.tx-d.sx)*part;b.y=d.sy+(d.ty-d.sy)*part;
        d.hit=segmentTouch(p,ox,oy,b.x,b.y);
        if(d.t%8===0&&has(r,'dash_trail'))zone(s,g,b.x,b.y,23,54,126,'dash',c);
        if(part>=1){d.phase='back';d.t=0;if(s.stageIndex===3&&(g.dashSeries=(g.dashSeries||0)+1)%2===1)g.nextDash=g.clock+49;}
      }else{
        ease(b,W/2,150,s.stageIndex===51?.13:.058);if(d.t>=42)g.dash=null; // 마지막 보스는 몸이 커서 영웅 위에 머물면 누가 누군지 안 보인다: 찍고 바로 물러난다(1-2 18차 심사 네 분야)
      }
      return true;
    }
    return false;
  }
  function segmentTouch(p,x0,y0,x,y){
    var rx=17+p.r,ry=25+p.r,dx=(x-x0)/rx,dy=(y-y0)/ry,px=(p.x-x0)/rx,py=(p.y-y0)/ry;
    var u=clamp((px*dx+py*dy)/(dx*dx+dy*dy||1),0,1);
    return (px-dx*u)*(px-dx*u)+(py-dy*u)*(py-dy*u)<1;
  }
  function inside(p,z,margin){var x=p.x-z.x,y=p.y-z.y,r=z.r+margin;return x*x+y*y<r*r;}
  function hazard(s,g,z,p,c){z.age++;return z.age>=z.warn&&z.age<z.warn+z.active&&inside(p,z,p.r);}
  function signalStep(s,g,c,gridAfter){
    var q=g.signal,p=s.player;if(!q)return false;
    q.age++;
    if(q.age>=q.warn&&q.age<q.warn+q.active&&!q.failed){
      q.idle=q.kind==='stop'?(c.travel>1.2?q.idle+1:0):(c.travel<.32?q.idle+1:0);
      if(q.idle>=8){
        q.failed=true;q.penalty=circle(p.x,p.y,radius(s,24),0,warn(s,50),15,'signal');
        c.note(s,'v44Warn');
      }
    }
    var hit=q.penalty&&hazard(s,g,q.penalty,p,c);
    if(q.penalty&&q.penalty.age>=q.penalty.warn+q.penalty.active)q.penalty=null;
    if(q.age>=q.warn+q.active&&!q.penalty){g.signal=null;g.exclusive=gridAfter?'grid':'';g.drain=0;if(!gridAfter)rest(g);}
    return !!hit;
  }
  function escortStep(s,g,c,rest){ // rest: 겨누던 한 발만 마저 쏘고 새로 겨누지 않는다
    var b=s.boss,p=s.player;
    for(var i=0;i<2;i++){
      var x=clamp(b.x+(i?92:-92),30,W-30),y=clamp(b.y+27+i*8,110,260),a=g.escort[i];
      if(!a)a=g.escort[i]={x:x,y:y,age:-1,warn:0,tx:x,ty:y};
      if(a.age<0){a.x=x;a.y=y;}else if(++a.age>=a.warn){
        var angle=Math.atan2(a.ty-a.y,a.tx-a.x);
        c.spawn(s,a.x,a.y,angle,[83,94,102][c.lvl],{size:1,formation:true,life:480});
        a.age=-1;
      }
    }
    if(!rest&&ready(g,'nextEscort',[154,128,106][c.lvl])){
      var ix=g.again++%2;
      for(var j=0;j<(s.stageIndex===10?2:1);j++){
        var k=g.escort[(ix+j)%2];k.tx=p.x;k.ty=p.y;k.age=0;k.warn=warn(s,54);
      }
      c.note(s,'v44Escort');
    }
  }
  function fields(s,r,c){
    var g=ensure(s,r),p=s.player;
    if(s.efire===false||!c.live)return false;
    var i,z,hit=!!(g.dash&&g.dash.hit);
    g.darkAlpha=clamp(g.darkAlpha+((has(r,'dark')&&!c.closing ? .66 : 0)-g.darkAlpha)*.041,0,.66);
    if(!g.exclusive&&!c.special&&!c.closing){
      if(has(r,'linger')&&ready(g,'nextZone',[185,156,129][c.lvl])){
        var x=44+c.rand(s)*(W-88),y=236+c.rand(s)*(H-298);
        if(s.stageIndex===15)x=(g.again++%2)?62:W-62;
        if(s.stageIndex===11)y=380+(g.again++%4)*41;
        // Preserve the authored RNG stream; S05's departed-body echo replaces the anonymous zone.
        if(!(Echo&&Echo.matches(s,r)))zone(s,g,x,y,[34,39,43][c.lvl],54,210+20*c.lvl,'linger',c);
      }
      if(has(r,'drop_mark')&&g.marks.length<1&&ready(g,'nextMark',[225,202,178][c.lvl])){
        g.marks.push({x:p.x,y:p.y,r:radius(s,46),age:0,track:90,lock:warn(s,42),blast:24});c.note(s,'v44Mark');
      }
      if(c.wrath&&s.wrathTraverse&&s.wrathTraverse.active&&g.clock%22===1)zone(s,g,s.boss.x,s.boss.y,26,54,176,'dash',c);
      if(r.move==='escort'){if(Duet&&Duet.matches(s,r))Duet.step(s,g,c,r);else escortStep(s,g,c);}
      else g.escort.length=0;
    }else{ // 독점 차례·특수 페이즈·마무리: 겨누던 것은 끝까지, 새로 겨누지는 않는다
      if(g.duet)Duet.step(s,g,c,r,true);
      if(g.escort.some(function(a){return a.age>=0;}))escortStep(s,g,c,true);else g.escort.length=0;
    }
    for(i=g.zones.length-1;i>=0;i--){
      z=g.zones[i];if(hazard(s,g,z,p,c))hit=true;
      if(z.age>=z.warn+z.active)g.zones.splice(i,1);
    }
    for(i=g.marks.length-1;i>=0;i--){
      z=g.marks[i];z.age++;
      if(z.age<z.track){z.x=p.x;z.y=p.y;}
      else if(z.age===z.track)c.note(s,'v44Lock');
      else if(z.age===z.track+z.lock){
        // Three or four outward sparks start away from the center; the radius is
        // already announced and the spaces between directions stay open.
        var count=c.lvl?4:3;
        for(var k=0;k<count;k++){var a=(k+.5)*Math.PI*2/count;
          c.spawn(s,z.x+Math.cos(a)*z.r*.55,z.y+Math.sin(a)*z.r*.55,a,68+c.lvl*8,{size:1,formation:true,life:180});}
      }
      if(z.age>=z.track+z.lock&&z.age<z.track+z.lock+z.blast&&inside(p,z,p.r))hit=true;
      if(z.age>=z.track+z.lock+z.blast)g.marks.splice(i,1);
    }
    if(g.rings.length){
      z=g.rings[0];z.age++;
      if(z.age>=z.warn&&z.age<z.warn+z.active&&!inside(p,z,-p.r))hit=true;
      if(z.age>=z.warn+z.active){g.rings.length=0;g.exclusive='';rest(g);}
    }
    if(g.grid&&++g.grid.age>=g.grid.warn+g.grid.active+g.grid.fade+2){g.grid=null;g.exclusive='';rest(g);}
    if(Echo&&g.echo&&Echo.step(s,g,c))hit=true;
    if(Gear&&g.gear32&&Gear.step(s,g,c))hit=true;
    if(Legion&&g.legion21&&Legion.step(s,g,c))hit=true;
    if(Sigs&&g.sig&&Sigs.step(s,g,c))hit=true;
    return signalStep(s,g,c,has(r,'grid'))||hit;
  }
  function wind(s,r,c){
    var g=s.v44,b=s.boss,p=s.player;
    if(!g||s.efire===false)return;
    var w=g.wind,prev=w.on;
    w.vx=0;w.vy=0;w.mode='';w.on=false;
    if(!c.live||c.closing||g.exclusive||g.clock%240>=150)return;
    var mode='';for(var i=0;i<r.gimmicks.length;i++)if(r.gimmicks[i].indexOf('wind_')===0){mode=r.gimmicks[i];break;}
    if(!mode)return;
    var scale=(p.focus ? .6 : 1)*[.65,.85,1.05][c.lvl],dx=b.x-p.x,dy=b.y-p.y,len=length(dx,dy)||1;
    if(mode==='wind_up')w.vy=-scale;
    else if(mode==='wind_side')w.vx=(Math.floor(g.clock/240)%2?-1:1)*scale;
    else{var sign=mode==='wind_out'?-1:1;w.vx=sign*dx/len*scale;w.vy=sign*dy/len*scale;}
    w.on=true;w.mode=mode;
    if(!prev&&(g.clock===1||g.clock%240===0))c.note(s,'v44Wind');
    p.x=clamp(p.x+w.vx,8,W-8);p.y=clamp(p.y+w.vy,40,H-14);
  }
  function escortContact(s,x,y,X,Y,note){
    var g=s.v44;
    if(!Duet||s.stageIndex!==10||s.boss.actor!=='p2_demons'||!g||g.seg!==s.seg||!g.duet)return null;
    return Duet.contact(s,g,x,y,X,Y,note);
  }
  return {escortContact:escortContact,PROFILES:PROFILES,getProfile:getProfile,actIndex:actIndex,rules:rules,opening:opening,clear:clear,casting:casting,owes:owes,aiming:aiming,clock:clock,
    move:move,fields:fields,wind:wind,ringTarget:ringTarget,segmentTouch:segmentTouch};
});
