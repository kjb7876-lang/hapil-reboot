/* One pilot owns all stocks. AI companions operate on the actual campaign projectile field. */
(function (root) {
  'use strict';
  const formation = typeof module==='object'&&module.exports ? require('./arcade-party-formation-v43.js') : root.HapilPartyFormation;
  const positions = formation.offsets;
  const types = ['archon','drone','angel','archer'];
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const integer = (n,min,max) => Number.isFinite(n) ? clamp(Math.floor(n),min,max) : min;
  const neutralEffects = Object.freeze({droneDamage:1,archerDamage:1,archonCooldown:1,wardCapacity:0,powerCharge:1,reformTime:1,evadeSeconds:0});
  function create(config, player, auto) {
    if (!config || !Array.isArray(config.companions)) return null;
    const allies = [], slots = new Set(), roster = new Set();
    const center=formation.anchor(player,360,640);
    for (const c of config.companions) {
      if (!c || !types.includes(c.kind) || !Object.prototype.hasOwnProperty.call(positions,c.slot) || slots.has(c.slot) || roster.has(c.kind)) continue;
      slots.add(c.slot); roster.add(c.kind);
      const stars = integer(c.stars,1,7), gear = integer(c.gear,0,2), supply = integer(c.supply,0,3);
      const health = 2 + Math.floor((stars-1)/3) + (c.slot==='rear'?1:0) + (c.kind==='archon'&&c.slot==='front'?2:0);
      const offset = positions[c.slot];
      allies.push({kind:c.kind,slot:c.slot,stars,gear,supply,x:center.x+offset.x,y:center.y+offset.y,
        integrity:health,maxIntegrity:health,excessWounds:0,ready:36+allies.length*12,nextShot:0,reform:0,invuln:0,guardReady:0,
        action:null,blocks:0,damage:0,disabled:0,casts:0});
    }
    return {allies,center,shiftX:0,shiftY:0,reserve:{},frontGuard:allies.find(a=>a.kind==='archon'&&a.slot==='front'),healer:allies.find(a=>a.kind==='angel'),
      effects:{...neutralEffects,...config.effects},auto:!!auto,lineage:['time','gravity','neural'].includes(config.lineage)?config.lineage:'time',
      charge:100,powerUses:0,autoPowers:0,linkUsed:false,neuralUntil:0,field:null,ward:null,rescue:0,extends:0,boostUntil:0,recoverUntil:0,evades:0,rewardNext:0,
      moveX:player.x,moveY:player.y,lastMove:-100,autoX:0,autoY:0,guardTick:-100,wasAuto:!!auto,
      laserRead:null,guardBeam:null,healedStage:-1,healTicks:0,arrowReady:false,wasFocus:false,grazes:0,hits:0};
  }
  function readyBullet(s,i) {
    return !s.bexit[i] && s.bage[i]>=s.bgrace[i];
  }
  // Select an approaching projectile by distance at closest approach, rather than dispersion density.
  function danger(s,x,y,range,smallOnly,interceptOnly=false) {
    let best=-1,score=Infinity;
    for(let i=0;i<s.n;i++){
      const dx=s.bx[i]-x,dy=s.by[i]-y;
      if(Math.abs(dx)>range||Math.abs(dy)>range||!readyBullet(s,i)||(smallOnly&&s.bsize[i]===5))continue;
      const vx=Math.cos(s.ba[i])*s.bs[i]/60,vy=Math.sin(s.ba[i])*s.bs[i]/60;
      const closing=-(dx*vx+dy*vy);
      if(interceptOnly&&(closing<=0||(s.bsize[i]>1&&s.bsize[i]!==3)))continue;
      const t=clamp(closing/(vx*vx+vy*vy||1),0,30);
      const ex=dx+vx*t,ey=dy+vy*t,dist=ex*ex+ey*ey;
      if(dist>24*24 || dist+t*2>=score)continue;
      best=i;score=dist+t*2;
    }
    return best;
  }
  function away(s,index,x,y) {
    const angle=s.ba[index],nx=-Math.sin(angle),ny=Math.cos(angle);
    let sign=(x-s.bx[index])*nx+(y-s.by[index])*ny>=0?1:-1;
    if(x+nx*sign*35<10||x+nx*sign*35>350)sign=-sign;
    return [nx*sign,ny*sign];
  }
  function rayDistance(l,x,y) {
    const c=Math.cos(l.angle),sn=Math.sin(l.angle),dx=x-l.x,dy=y-l.y;
    if(!l.full&&dx*c+dy*sn<0)return Infinity;
    return Math.abs(dx*sn-dy*c);
  }
  function steer(s,input) {
    const q=s.party,p=s.player;
    if(q.wasAuto!==q.auto){
      q.wasAuto=q.auto;q.boostUntil=0;q.laserRead=null;q.lastMove=-100;
    }
    if(!q.auto)return input;
    if(s.tick%4===1){
      const front=q.allies.find(a=>a.slot==='front'&&!a.reform);
      const look=front?{archon:123,drone:102,angel:84,archer:90}[front.kind]:68;
      const i=danger(s,p.x,p.y,look,false);
      if(i>=0)[q.autoX,q.autoY]=away(s,i,p.x,p.y);
      else {
        const beam=s.lasers.find(l=>l.age<l.warn+l.active && l.age+26>=l.warn && rayDistance(l,p.x,p.y)<l.width*.5+18);
        if(beam){
          const nx=-Math.sin(beam.angle),ny=Math.cos(beam.angle);
          let side=(p.x-beam.x)*nx+(p.y-beam.y)*ny>=0?1:-1;
          if(p.x+side*nx*28<9||p.x+side*nx*28>351)side=-side;
          q.autoX=side*nx;q.autoY=side*ny;
        } else {
          const target=s.boss.present?s.boss.x:180;
          q.autoX=clamp((target-p.x)/90,-.38,.38);q.autoY=clamp((528-p.y)/90,-.3,.3);
        }
      }
    }
    return {dx:q.autoX*3.25,dy:q.autoY*3.25,bomb:!!(input&&input.bomb),bloom:!!(input&&input.bloom),focus:!!(input&&input.focus)};
  }
  function mark(s,a,kind,x,y){
    const tick=s.tick;
    if(kind==='shot'&&a.action&&a.action.kind!=='shot'&&a.action.until>tick)return;
    if((kind==='charge'||kind==='ward')&&a.action?.kind==='heal'&&a.action.until>tick)return;
    a.action={kind,from:tick,until:tick+(kind==='shot'?8:22),startX:a.x,startY:a.y,x,y};
    if(kind!=='shot')root.HapilPartyCues?.announce(s.party,a.slot,kind,tick);
  }
  function field(s,manual,source) {
    const q=s.party,p=s.player,linked=manual&&!q.linkUsed&&q.allies.some(a=>a.kind==='archon'&&!a.reform)&&
      q.allies.some(a=>a.kind==='drone'&&!a.reform)&&q.allies.some(a=>(a.kind==='archon'||a.kind==='drone')&&a.stars===7&&!a.reform);
    const radius=manual?150:97, clock=s.tick+(manual?144:81)+(linked?39:0);
    let x=q.lineage==='gravity'?clamp(p.x+(p.x>180?84:-84),20,340):p.x, y=Math.max(96,p.y-(manual?63:82));
    if(!manual&&q.field&&q.field.manual&&s.tick<q.field.until)return false;
    if(q.lineage==='neural'){
      const delay=(manual?66:33)+(linked?27:0);
      const l=s.lasers.find(b=>b.age<b.warn&&!b.partyDelayed);
      if(l){l.warn+=delay;l.partyDelayed=true;x=l.x;y=l.y;}
      else if(s.stage==='card'&&!s.cardEnding&&!s.cardDown){q.neuralUntil=Math.max(q.neuralUntil,s.tick+delay);x=s.boss.x;y=s.boss.y;}
      else {
        const mob=s.mobs.find(m=>m.hp>0&&!m.retreat&&m.y>=0&&!m.brood);
        if(!mob)return false;
        mob.next=Math.max(mob.age,Number.isFinite(mob.next)?mob.next:mob.first||0)+delay;
        if(mob.cueAt>s.tick)mob.cueAt+=delay;
        x=mob.x;y=mob.y;
      }
    }
    q.field={x,y,radius,until:clock,strength:manual?.52:.36,lineage:q.lineage,manual,source,
      from:s.tick,startX:source.x,startY:source.y};
    if(manual)root.HapilPartyCues?.announce(q,'hero',q.lineage,s.tick);
    if(linked)q.linkUsed=true;
    else if(manual&&!q.linkUsed){
      const angel=q.allies.find(a=>a.kind==='angel'&&a.stars===7&&!a.reform);
      if(angel&&q.allies.some(a=>a!==angel&&!a.reform)){
        q.linkUsed=true;q.ward={x:p.x,y:p.y-12,capacity:2+q.effects.wardCapacity,radius:42,until:s.tick+87,owner:angel};
        mark(s,angel,'ward',q.ward.x,q.ward.y);
      } else if(q.allies.some(a=>a.kind==='archer'&&a.stars===7&&!a.reform)&&q.allies.some(a=>a.kind!=='archer'&&!a.reform)){
        q.linkUsed=true;q.arrowReady=true;
      }
    }
    return true;
  }
  function refit(s,config) {
    const q=s.party,next=create(config,s.player,q.auto);
    if(!next)return;
    for(const old of q.allies){
      if(!next.allies.some(n=>n.kind===old.kind))q.reserve[old.kind]=saveAlly(old,s.tick);
    }
    for(const n of next.allies){
      const old=q.allies.find(a=>a.kind===n.kind);
      if(!old){
        const saved=q.reserve[n.kind];
        if(saved){restoreAlly(n,saved,s.tick);delete q.reserve[n.kind];}
        else n.ready+=s.tick;
        continue;
      }
      const wounds=old.maxIntegrity-old.integrity+old.excessWounds;
      Object.assign(old,{slot:n.slot,stars:n.stars,gear:n.gear,supply:n.supply,maxIntegrity:n.maxIntegrity});
      applyWounds(old,wounds);
      Object.assign(n,old);n.action=null;
    }
    root.HapilPartyCues?.clear(q);
    q.allies=next.allies;q.frontGuard=next.frontGuard;q.healer=next.healer;
    q.center=next.center;q.shiftX=0;q.shiftY=0;
    if(q.allies.length>1)follow(s);
    q.lineage=next.lineage;q.effects=next.effects;q.field=null;q.ward=null;q.wardHit=null;q.linkUsed=false;q.arrowReady=false;q.laserRead=null;q.guardBeam=null;
  }
  // Checkpoints reopen the current segment with the same remaining support resources.
  // Store relative durations because the restored engine starts its clock at zero.
  function applyWounds(a,wounds){
    a.integrity=a.reform?0:Math.max(1,a.maxIntegrity-wounds);
    // Moving out of a bonus-health slot must not erase wounds when moving back into it.
    a.excessWounds=a.reform?0:Math.max(0,wounds-a.maxIntegrity+a.integrity);
  }
  function saveAlly(a,tick){
    const left=until=>Math.max(0,until-tick);
    return {kind:a.kind,wounds:a.maxIntegrity-a.integrity+a.excessWounds,reform:left(a.reform),
      ready:left(a.ready),shot:left(a.nextShot),invuln:left(a.invuln),guard:left(a.guardReady)};
  }
  function restoreAlly(a,old,t){
    a.reform=old.reform?t+integer(old.reform,0,240):0;
    applyWounds(a,integer(old.wounds,0,8));
    a.ready=t+integer(old.ready,0,510);a.nextShot=t+integer(old.shot,0,43);a.invuln=t+integer(old.invuln,0,80);
    a.guardReady=t+integer(old.guard,0,150);
  }
  function checkpoint(s) {
    const q=s.party, left=until=>Math.max(0,until-s.tick);
    return {charge:q.charge,rescue:q.rescue,healTicks:q.healTicks,healedStage:q.healedStage,linkUsed:q.linkUsed,arrowReady:q.arrowReady,boost:left(q.boostUntil),recover:left(q.recoverUntil),
      allies:q.allies.map(a=>saveAlly(a,s.tick)).concat(Object.values(q.reserve))};
  }
  function restore(s,carry) {
    if(!carry||!Array.isArray(carry.allies))return;
    const q=s.party,t=s.tick;
    q.charge=clamp(Number(carry.charge)||0,0,100);q.rescue=integer(carry.rescue,0,2);q.linkUsed=carry.linkUsed===true;
    q.healedStage=integer(carry.healedStage,-1,51);q.healTicks=integer(carry.healTicks,0,479);q.arrowReady=carry.arrowReady===true;
    q.boostUntil=q.auto?0:t+integer(carry.boost,0,400);q.recoverUntil=t+integer(carry.recover,0,60);
    q.reserve={};
    for(const old of carry.allies){
      if(!old||!types.includes(old.kind))continue;
      const a=q.allies.find(ally=>ally.kind===old.kind);
      if(a)restoreAlly(a,old,t);else q.reserve[old.kind]=old;
    }
  }
  function cast(s,a,i,tools) {
    const q=s.party,p=s.player,bx=s.bx[i],by=s.by[i];
    if(a.kind==='drone'){
      tools.removeBullet(s,i);a.blocks++;
      mark(s,a,'intercept',bx,by);
    } else if(a.kind==='archon'){
      if(!field(s,false,a))return false;
      mark(s,a,q.lineage,q.field.x,q.field.y);
    } else {
      q.ward={x:p.x,y:p.y-12,capacity:(a.slot==='rear'?2:1)+q.effects.wardCapacity,radius:35+a.stars*1.2,
        until:s.tick+69,owner:a};
      mark(s,a,'ward',q.ward.x,q.ward.y);
    }
    a.casts++;
    const base=a.kind==='drone'?126:a.kind==='archon'?480*q.effects.archonCooldown:510;
    a.ready=s.tick+Math.max(38,Math.round(base*(a.slot==='front'?.75:1)/(1+.048*(a.stars-1)+.04*a.gear+.025*a.supply)));
    return true;
  }
  function enemy(s,a) {
    let best=null,distance=Infinity;
    if(s.stage==='card' && s.boss.present&&!s.boss.leaving&&!s.cardDown&&!s.cardEnding&&s.boss.hp>0) {
      best=s.boss;distance=Math.hypot(best.x-a.x,best.y-a.y);
      if(a.kind==='archer')return best;
    }
    for(const m of s.mobs){
      if(m.hp<=0||m.y<0)continue;
      const d=Math.hypot(m.x-a.x,m.y-a.y);
      if(d<distance){best=m;distance=d;}
    }
    return best;
  }
  function healingPoint(s,angel) {
    const q=s.party,p=s.player;
    if(angel.slot!=='rear'||p.hp<=0||p.hp>=p.maxHp||(s.difficulty==='hell'&&q.healedStage===s.stageIndex))return;
    if(++q.rescue<3)return;
    q.rescue=0;q.healTicks=0;q.healedStage=s.stageIndex;q.extends++;p.hp++;
    if(s.events.length<48)s.events.push('extend');
    mark(s,angel,'heal',p.x,p.y);
  }
  function tendPilot(s) {
    const q=s.party,p=s.player,angel=q.healer;
    if(p.hp<=0||p.hp>=p.maxHp){q.rescue=0;q.healTicks=0;return;}
    if(!angel||angel.reform||angel.slot!=='rear'||(s.difficulty==='hell'&&q.healedStage===s.stageIndex))return;
    const enemyPresent=s.stage==='card'&&s.boss.present&&!s.boss.leaving&&s.boss.hp>0&&!s.cardDown&&!s.cardEnding||
      s.stage==='wave'&&s.mobs.some(m=>m.hp>0&&m.y>=0&&m.y<=640&&!m.retreat);
    if(enemyPresent&&++q.healTicks>=480){
      q.healTicks=0;healingPoint(s,angel);
    }
  }
  function follow(s) {
    const q=s.party;
    // The compact HUD keeps its touch targets at the two bottom corners.
    const corner=s.compact?clamp((Math.abs(s.player.x-180)-64)/42,0,1):0;
    const arenaHeight=640-44*corner;
    q.center=formation.anchor(s.player,360,arenaHeight,q.center,q.shiftX,q.shiftY);
    for(const ally of q.allies){
      const offset=positions[ally.slot];
      ally.x=q.center.x+offset.x;ally.y=q.center.y+offset.y;
    }
  }
  function dodgeTogether(s) {
    const q=s.party;
    if(s.tick%6!==0)return;
    q.shiftX=0;q.shiftY=0;
    for(const ally of q.allies){
      if(ally.reform||ally===q.frontGuard)continue;
      const i=danger(s,ally.x,ally.y,78,false);
      if(i<0)continue;
      const [dx,dy]=away(s,i,ally.x,ally.y);
      q.shiftX=dx*12;q.shiftY=dy*12;
      break;
    }
  }
  function update(s,tools) {
    const q=s.party,p=s.player;
    tendPilot(s);
    if(q.field && s.tick>q.field.until)q.field=null;
    if(q.ward && (s.tick>q.ward.until||q.ward.owner.reform))q.ward=null;
    const active=s.stage==='wave'||s.stage==='card';
    if(active){
      const rear=q.allies.some(a=>a.slot==='rear'&&!a.reform);
      q.charge=Math.min(100,q.charge+(rear?.12:.1)*q.effects.powerCharge);
      if(q.charge>=100){
        const command=p.focus&&!q.wasFocus;
        const alerted=!command&&q.auto&&s.tick%8===0&&s.tick>=p.invulnerableUntil&&(
          danger(s,p.x,p.y,122,true)>=0 || s.lasers.some(l=>l.age<l.warn&&l.age+35>=l.warn&&rayDistance(l,p.x,p.y)<l.width*.5+12));
        if((command||alerted)&&field(s,true,p)){
          q.charge=0;q.powerUses++;if(alerted)q.autoPowers++;
        }
      }
    }
    const moved=Math.hypot(p.x-q.moveX,p.y-q.moveY);
    if(!q.auto&&moved>.7)q.lastMove=s.tick;
    q.moveX=p.x;q.moveY=p.y;
    if(!q.auto&&!q.laserRead&&s.tick>=p.invulnerableUntil&&active){
      const line=s.lasers.find(l=>l.age<l.warn&&rayDistance(l,p.x,p.y)<=l.width*.5+p.r);
      if(line)q.laserRead={line,x:p.x,y:p.y,hits:s.hits,bombs:s.bombsUsed};
    }
    dodgeTogether(s);follow(s);
    for(let index=0;index<q.allies.length;index++){
      const a=q.allies[index];
      if(a.reform){
        if(s.tick<a.reform)continue;
        a.reform=0;a.integrity=a.maxIntegrity;a.excessWounds=0;a.invuln=s.tick+60;
      }
      if(!active)continue;
      if(a.kind!=='archer' && s.tick>=a.ready && (s.tick+index)%4===0){
        const i=danger(s,p.x,p.y,a.kind==='archon'?135:96,true,a.kind==='drone');
        if(i>=0 && (a.kind!=='drone'||Math.hypot(s.bx[i]-a.x,s.by[i]-a.y)<136)){
          if(cast(s,a,i,tools))continue;
        }
      }
      if(s.tick<a.nextShot)continue;
      const target=enemy(s,a);
      if(!target)continue;
      const archer=a.kind==='archer';
      const base=archer?2.2*q.effects.archerDamage:a.kind==='drone'?1.4*q.effects.droneDamage:a.kind==='archon'?.65:.5;
      const position=archer&&a.slot==='rear'?1.6:a.slot==='wing'?1.45:1;
      const hit=base*position*(1+.095*(a.stars-1)+.08*a.gear+.06*a.supply)*(archer&&q.arrowReady?2:1);
      if(archer)q.arrowReady=false;
      a.damage+=Math.min(hit,target.hp);
      tools.hitFoe(s,target,hit);
      a.nextShot=s.tick+(archer?32:a.kind==='drone'?23:43);
      mark(s,a,archer?'arrow':'shot',target.x,target.y);
    }
    q.wasFocus=p.focus;
  }
  function fieldSpeed(s,i) {
    const f=s.party.field;
    if(!f||s.bsize[i]===5||Math.abs(s.bx[i]-f.x)>f.radius||Math.abs(s.by[i]-f.y)>f.radius)return 1;
    if((s.bx[i]-f.x)**2+(s.by[i]-f.y)**2>f.radius*f.radius)return 1;
    if(f.lineage==='gravity'){
      const a=s.ba[i],toward=Math.atan2(f.y-s.by[i],f.x-s.bx[i]);
      const delta=Math.atan2(Math.sin(toward-a),Math.cos(toward-a));
      s.ba[i]+=clamp(delta,-.018,.018);return 1;
    }
    return f.lineage==='time'?1-f.strength:1;
  }
  function wound(s,a) {
    a.integrity--;a.invuln=s.tick+80;
    if(a.integrity<=0){a.reform=s.tick+Math.round(240*s.party.effects.reformTime);a.disabled++;a.action=null;}
  }
  function guardImpact(s,a,x,y) {
    a.guardReady=s.tick+150;a.blocks++;s.party.guardTick=s.tick;
    wound(s,a);
    mark(s,a,'guard',x,y);
  }
  function guardLaser(s,l) {
    const q=s.party,a=q.frontGuard,p=s.player;
    if(!a||a.reform||l.solid||p.hp<=0||s.tick<p.invulnerableUntil||a.y>p.y-8)return false;
    const dx=Math.cos(l.angle),dy=Math.sin(l.angle);
    const pilot=(p.x-l.x)*dx+(p.y-l.y)*dy,guard=(a.x-l.x)*dx+(a.y-l.y)*dy;
    // The shield must actually cross this beam upstream of the pilot.
    if(pilot*guard<0||Math.abs(guard)>=Math.abs(pilot)||rayDistance(l,a.x,a.y)>l.width*.5+24||
        Math.hypot(a.x-p.x,a.y-p.y)>120)return false;
    if(q.guardBeam&&q.guardBeam.line===l&&s.tick<q.guardBeam.until)return true;
    if(s.tick<a.guardReady||s.tick<a.invuln)return false;
    guardImpact(s,a,a.x,a.y-8);
    q.guardBeam={line:l,until:s.tick+30};
    return true;
  }
  function guardBullet(s,i,x,y,r) {
    const q=s.party,a=q.frontGuard,p=s.player;
    if(!a||a.reform||s.tick<a.guardReady||s.tick<a.invuln||a.y>p.y-8||
        Math.abs(x-a.x)>25+r||Math.abs(y-a.y)>10+r||s.bs[i]<=0||s.bexit[i])return false;
    const dx=Math.cos(s.ba[i]),dy=Math.sin(s.ba[i]),px=p.x-x,py=p.y-y;
    if(px*dx+py*dy<=0||Math.abs(px*dy-py*dx)>r+16)return false;
    guardImpact(s,a,x,y);
    return true;
  }
  function contact(s,i,x,y,r) {
    const q=s.party,p=s.player,w=q.ward;
    if(guardBullet(s,i,x,y,r))return true;
    if(w&&!w.owner.reform&&s.bsize[i]!==5){
      const dx=x-w.x,dy=y-w.y,D=w.radius+r;
      if(dx*dx+dy*dy<=D*D){
        w.owner.blocks++;q.guardTick=s.tick;
        q.wardHit={x,y,from:s.tick};
        if(--w.capacity<=0)q.ward=null;
        const vx=Math.cos(s.ba[i])*s.bs[i]/60,vy=Math.sin(s.ba[i])*s.bs[i]/60;
        const t=clamp(((p.x-x)*vx+(p.y-y)*vy)/(vx*vx+vy*vy||1),0,45);
        const saved=Math.hypot(x+t*vx-p.x,y+t*vy-p.y)<=r*s.rules.hitScale+p.r+1;
        if(saved&&s.tick>=p.invulnerableUntil&&p.hp>0){
          if(q.charge<100){
            q.charge=Math.min(100,q.charge+8);
            mark(s,w.owner,'charge',p.x,p.y);
          }
          healingPoint(s,w.owner);
        }
        return true;
      }
    }
    if(s.bsize[i]===5)return false;
    for(const a of q.allies){
      if(a.reform||s.tick<a.invuln)continue;
      if((x-a.x)**2+(y-a.y)**2>(r+4)**2)continue;
      wound(s,a);
      return true;
    }
    return false;
  }
  function finish(s) {
    const q=s.party,p=s.player,hurt=s.hits>q.hits;
    if(hurt){
      q.laserRead=null;q.boostUntil=0;
      if(!q.auto)q.recoverUntil=s.tick+60;
    }
    let cleanRead=false;
    if(q.laserRead){
      const w=q.laserRead,l=w.line;
      if(!s.lasers.includes(l)||q.auto||w.hits!==s.hits||w.bombs!==s.bombsUsed)q.laserRead=null;
      else if(l.age>=l.warn){
        cleanRead=Math.hypot(w.x-p.x,w.y-p.y)>=16&&rayDistance(l,p.x,p.y)>l.width*.5+p.r+4;
        q.laserRead=null;
      }
    }
    if(!q.auto&&!hurt&&s.tick>=p.invulnerableUntil&&s.tick>=q.rewardNext&&s.tick-q.guardTick>18&&
        (cleanRead||(s.graze>q.grazes&&s.tick-q.lastMove<=8))){
      q.evades++;q.boostUntil=s.tick+180+Math.round(60*q.effects.evadeSeconds);q.rewardNext=s.tick+42;
    }
    q.grazes=s.graze;q.hits=s.hits;
  }
  function draw(ctx,s,sprites) {
    const q=s.party;
    if(!q||s.stage==='lost'||s.stage==='won')return;
    const cues=root.HapilPartyCues;
    ctx.save();ctx.lineWidth=1.2;
    if(cues&&q.field){
      const f=q.field;
      if(f.lineage!=='neural'){ctx.globalAlpha=.51;cues.field(ctx,f.x,f.y,f.radius,f.lineage);}
      if(f.manual && s.tick-f.from<24){
        ctx.globalAlpha=.8;
        cues.action(ctx,f.lineage,f.startX,f.startY,f.x,f.y,cues.reducedMotion?.5:(s.tick-f.from)/24);
      }
    }
    if(cues&&q.wardHit && s.tick-q.wardHit.from<18){
      const hit=q.wardHit;ctx.globalAlpha=.8*(1-(s.tick-hit.from)/18);
      cues.action(ctx,'wardHit',hit.x,hit.y,hit.x,hit.y,0);
    }
    if(cues&&q.ward){ctx.globalAlpha=.77;cues.field(ctx,q.ward.x,q.ward.y,q.ward.radius,'barrier');}
    if(q.boostUntil>s.tick||q.recoverUntil>s.tick){
      const x=s.player.x,y=s.player.y,recover=q.recoverUntil>s.tick;
      ctx.globalAlpha=.8;ctx.beginPath();
      for(const side of [-1,1]){
        ctx.moveTo(x+side*8,y+9);ctx.lineTo(x+side*12,y+(recover?12:5));
      }
      if(cues)cues.line(ctx,recover?'#6d6558':'#9c4638',1.4);
    }
    for(const a of q.allies){
      if(a.reform){
        if(cues&&a.action?.kind==='guard' && a.action.until>s.tick){
          ctx.globalAlpha=.83;cues.action(ctx,'guard',a.action.startX,a.action.startY,a.action.x,a.action.y,0);
        }
        continue;
      }
      const key=a.kind==='archon'?{time:'archon',gravity:'archonGravity',neural:'archonNeural'}[q.lineage]:a.kind;
      const col=cues?cues.roles[a.kind]:'#534d43',img=sprites&&(sprites[key]||sprites[a.kind]);
      ctx.globalAlpha=s.tick<a.invuln?.58:.9;
      if(img && img.complete && img.naturalWidth){
        const size=a.kind==='drone'?38:43,ratio=img.naturalWidth/img.naturalHeight,h=size/Math.max(1,ratio),w=h*ratio;
        ctx.drawImage(img,a.x-w/2,a.y-h/2,w,h);
      }else{
        ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(a.x,a.y-9);ctx.lineTo(a.x+8,a.y+4);ctx.lineTo(a.x-8,a.y+4);ctx.closePath();ctx.fill();
      }
      if(a.action&&a.action.until>s.tick){
        const cue=a.action,progress=(s.tick-cue.from)/(cue.until-cue.from);
        ctx.globalAlpha=cue.kind==='arrow'?.85:.9-.5*progress;
        if(cue.kind==='shot'){
          // Short allied tracers leave the continuous lines to enemy beam warnings.
          const dx=cue.x-cue.startX,dy=cue.y-cue.startY,scale=Math.min(1,8/(Math.hypot(dx,dy)||1));
          const x=cue.startX+dx*progress,y=cue.startY+dy*progress;
          ctx.globalAlpha=.67;ctx.beginPath();
          ctx.moveTo(x-dx*scale,y-dy*scale);ctx.lineTo(x,y);if(cues)cues.line(ctx,col,1);
        }else if(cues){
          const t=cues.reducedMotion && cue.kind!=='arrow' ? .5 : progress;
          cues.action(ctx,cue.kind,cue.startX,cue.startY,cue.x,cue.y,t);
        }
      }
    }
    const notice=cues?.currentNotice(q,s.tick);
    if(notice){
      const actor=notice.slot==='hero'?s.player:q.allies.find(a=>a.slot===notice.slot);
      cues.caption(ctx,notice,actor,s.player,360,640,s.tick);
    }
    ctx.restore();
  }
  const api={create,refit,checkpoint,restore,steer,follow,update,fieldSpeed,contact,guardLaser,finish,draw};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HapilArcadeParty=api;
})(typeof globalThis==='object'?globalThis:this);
