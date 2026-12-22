/* Allied brush marks have a light paper edge so they stay legible over dark scenery. */
(function (root) {
  'use strict';
  const paper = '#f3eada';
  const ink = '#37322e';
  const seal = '#9c4638';
  const roles = {hero:seal,archon:'#514741',drone:'#59605b',angel:'#806451',archer:'#5a5247'};

  const languages = ['ko','en','ja','zh-Hans','zh-Hant','es','pt-BR','hi','fr','id','vi','th','tr','ru','ar'];
  const captions = {
    guard:['대신 방어','Guard','肩代わり','格挡','格擋','Bloqueo','Bloqueio'],
    intercept:['탄 요격','Intercept','迎撃','拦截','攔截','Intercepta','Intercepta'],
    arrow:['엄호 사격','Cover fire','援護射撃','掩护射击','掩護射擊','Cobertura','Cobertura'],
    ward:['방어막','Shield','障壁','护盾','護盾','Escudo','Escudo'],
    charge:['권능 충전','Recharge','力を充填','充能','充能','Recarga','Recarga'],
    heal:['하트 회복','Heal','ハート回復','生命恢复','生命恢復','Curación','Cura'],
    time:['탄속 감소','Slow','弾速低下','弹速减缓','彈速減緩','Ralentiza','Desacelera'],
    gravity:['탄 끌어당김','Gravity pull','弾を引き寄せ','引力牵引','引力牽引','Atracción','Atração'],
    neural:['공격 지연','Delay','攻撃遅延','延迟攻击','延遲攻擊','Retraso','Atraso']
  };
  const priority = {arrow:1,ward:2,charge:3,time:4,gravity:4,neural:4,intercept:5,guard:6,heal:7};
  const notices = new WeakMap();
  const motion = root.matchMedia?.('(prefers-reduced-motion: reduce)');

  // One actual action earns a short caption. A routine shot must never displace a rescue.
  function announce(state, slot, kind, tick) {
    if (!captions[kind]) return;
    let record = notices.get(state);
    if (!record) {
      record = {next:Object.create(null),notice:null};
      notices.set(state,record);
    }
    const current = record.notice;
    if (tick < (record.next[kind] || 0) ||
        (current && tick < current.until && priority[current.kind] >= priority[kind])) return;
    record.notice = {slot,kind,until:tick+50};
    record.next[kind] = tick + (kind === 'arrow' ? 420 : 90);
  }

  function currentNotice(state, tick) {
    const notice = notices.get(state)?.notice;
    return notice && tick < notice.until ? notice : null;
  }

  function caption(ctx, notice, actor, pilot, width, height, tick) {
    if (!notice || !actor) return;
    const locale = root.HapilI18n?.lang || root.PartyWorkshopI18n?.lang || 'ko';
    const row = captions[notice.kind], col = Math.max(0,languages.indexOf(locale));
    const text = row[col] || (col > 6 && (locale === 'hi' ? root.HapilLocaleHi : root.HapilLocaleExtra?.[locale])?.text?.[row[0]]) || row[1]; // 힌디어·12-22 언어는 언어별 파일
    ctx.save();
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const half = Math.min(43,ctx.measureText(text).width/2);
    const x = Math.min(width-half-3,Math.max(half+3,actor.x));
    const above=Math.max(9,actor.y-23), below=Math.min(height-9,actor.y+23);
    const nearHeart=y=>Math.abs(pilot.x-x)<half+10 && Math.abs(pilot.y-y)<13;
    let y=actor.y<27?below:above;
    if(nearHeart(y)) y=y===above?below:above;
    if(nearHeart(y)){ctx.restore();return;}
    ctx.globalAlpha = .91*Math.min(1,(notice.until-tick)/10);
    ctx.lineWidth = 2.6;ctx.strokeStyle = paper;ctx.strokeText(text,x,y,86);
    ctx.fillStyle = notice.kind==='heal' || notice.kind==='charge' ? seal : ink;
    ctx.fillText(text,x,y,86);ctx.restore();
  }

  function line(ctx, colour, width) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = width + 1.6;
    ctx.strokeStyle = paper;
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }

  function arrow(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-9,0); ctx.lineTo(6,0);
    ctx.moveTo(-9,-2.4); ctx.lineTo(-5,0); ctx.lineTo(-9,2);
    ctx.moveTo(1,-2.5); ctx.lineTo(6,0); ctx.lineTo(1,2.5); ctx.lineTo(2,0); ctx.closePath();
    line(ctx,roles.archer,1.15);
    ctx.fillStyle = roles.archer;
    ctx.fill();
    ctx.restore();
  }

  function action(ctx, kind, x, y, endX, endY, progress) {
    const support = kind === 'charge' || kind === 'heal';
    if (kind === 'arrow') {
      arrow(ctx,x+(endX-x)*progress,y+(endY-y)*progress,Math.atan2(endY-y,endX-x));
      return true;
    }
    if (!captions[kind] && kind!=='wardHit' && kind!=='link') return false;
    ctx.save();
    const ward=kind==='ward', remote=Math.hypot(endX-x,endY-y);
    const px=endX+(support || ward ? 12 : 0), py=endY-(support ? 14+2*progress : ward ? 9 : 0);
    // Only the release and impact get ink. Nothing bridges the intervening dodge lanes.
    if(remote>32 && kind!=='wardHit'){
      const ux=(endX-x)/remote,uy=(endY-y)/remote;
      ctx.beginPath();ctx.moveTo(x+ux*8-uy*2,y+uy*8+ux*2);
      ctx.lineTo(x+ux*14,y+uy*14);ctx.lineTo(x+ux*8+uy*2,y+uy*8-ux*2);
      line(ctx,support?seal:ink,.95);
    }
    ctx.translate(px,py);
    ctx.beginPath();
    if (kind==='guard' || ward) {
      ctx.moveTo(-7,-4);ctx.lineTo(0,-7);ctx.lineTo(7,-4);
      ctx.quadraticCurveTo(7,3,0,7);ctx.quadraticCurveTo(-7,4,-7,-4);ctx.closePath();
      if(kind==='guard'){ctx.moveTo(-3,-1);ctx.lineTo(0,2);ctx.lineTo(4,-3);}
    } else if (kind==='intercept') {
      const spread=4+progress*2;
      ctx.moveTo(-spread,-spread*.6);ctx.lineTo(-1,-1);
      ctx.moveTo(2,1);ctx.lineTo(spread,spread*.55);
      ctx.moveTo(-spread*.65,spread);ctx.lineTo(-1,1);
      ctx.moveTo(1,-1);ctx.lineTo(spread*.85,-spread);
    } else if(kind==='wardHit'){
      ctx.moveTo(-6,-2);ctx.quadraticCurveTo(0,5,6,-2);
      ctx.moveTo(-3,-5);ctx.lineTo(0,-2);ctx.lineTo(3,-5);
    } else if(kind==='time'){
      ctx.arc(0,0,6,0,2*Math.PI);ctx.moveTo(0,-4);ctx.lineTo(0,0);ctx.lineTo(3,1.5);
    } else if(kind==='gravity'){
      for(const sign of [-1,1]){
        ctx.moveTo(sign*7,-3);ctx.lineTo(sign*3,0);ctx.lineTo(sign*7,3);
      }
    } else if(kind==='neural'){
      ctx.moveTo(-2.5,-5);ctx.lineTo(-2.5,5);ctx.moveTo(2.5,-5);ctx.lineTo(2.5,5);
    } else if(kind==='link'){
      ctx.moveTo(-6,-2);ctx.lineTo(-3,-5);ctx.lineTo(1,-1);ctx.lineTo(-2,2);
      ctx.moveTo(-1,1);ctx.lineTo(2,-2);ctx.lineTo(6,2);ctx.lineTo(3,5);
    } else if (kind==='heal') {
      ctx.moveTo(-4.5,0);ctx.lineTo(4.5,0);ctx.moveTo(0,-4.5);ctx.lineTo(0,4.5);
    } else {
      ctx.moveTo(-4,3);ctx.lineTo(0,-1);ctx.lineTo(3,2);
      ctx.moveTo(-3,-2);ctx.lineTo(0,-5);ctx.lineTo(3,-2);
    }
    line(ctx,support?seal:ink,kind==='heal'?2:1.4);
    ctx.restore();
    return true;
  }

  // The broken rim marks the actual radius, with sparse, distinct strokes for each power.
  function field(ctx, x, y, radius, kind) {
    if (!(radius>0)) return;
    const tau=Math.PI*2;
    ctx.save();ctx.translate(x,y);
    ctx.beginPath();
    if (kind==='barrier') {
      for(let i=0;i<6;i++){
        const a=-Math.PI/2+i*tau/6, b=a+tau/6;
        const x0=Math.cos(a)*radius,y0=Math.sin(a)*radius,x1=Math.cos(b)*radius,y1=Math.sin(b)*radius;
        ctx.moveTo(x0+(x1-x0)*.03,y0+(y1-y0)*.03);
        ctx.lineTo(x0+(x1-x0)*.87,y0+(y1-y0)*.87);
      }
    } else {
      const count=kind==='neural'?6:4;
      for(let i=0;i<count;i++) {
        const a=-1.28+i*tau/count, b=a+tau/count*(kind==='gravity'?.38:.48);
        ctx.moveTo(Math.cos(a)*radius,Math.sin(a)*radius);
        ctx.arc(0,0,radius,a,b);
        if(kind==='time'){
          ctx.moveTo(Math.cos(a)*(radius-3.8),Math.sin(a)*(radius-3.8));
          ctx.lineTo(Math.cos(a)*(radius+1),Math.sin(a)*(radius+1));
        }else if(kind==='gravity'){
          ctx.lineTo(Math.cos(b+.07)*(radius-4.5),Math.sin(b+.07)*(radius-4.5));
        }
      }
    }
    line(ctx,kind==='barrier'?roles.angel:roles.archon,1.05);
    ctx.restore();
  }
  root.HapilPartyCues={action,arrow,field,line,roles,announce,currentNotice,caption,
    clear(state){notices.delete(state);},
    get reducedMotion(){return !!motion?.matches;}};
})(typeof globalThis==='object'?globalThis:this);
