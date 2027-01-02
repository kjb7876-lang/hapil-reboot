(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./arcade-phase2-signatures-v43.js'),null,require('./arcade-phase2-extra-v43.js'),require('./arcade-phase2-extra-art-v43.js'),()=>require('./arcade-v43.js'),require('./arcade-phase2-source-ink-v43.js'),require('./arcade-phase2-p1-v43.js'),require('./arcade-phase2-p1-art-v43.js'),require('./arcade-phase2-sheets-v43.js'),require('./arcade-phase2-sheets-art-v43.js'),require('./arcade-phase2-early-v43.js'),require('./arcade-phase2-early-art-v43.js'),require('./arcade-phase2-late-v43.js'),require('./arcade-phase2-late-art-v43.js'),require('./arcade-phase2-far-v43.js'),require('./arcade-phase2-far-art-v43.js'),require('./arcade-phase2-last-v43.js'),require('./arcade-phase2-last-art-v43.js'),require('./arcade-phase2-rest-v43.js'),require('./arcade-phase2-rest-art-v43.js'));
  else root.HapilPhase2Native=factory(root.HapilPhase2Local,root.HapilPhase2Art,root.HapilPhase2Extension,root.HapilPhase2ExtraArt,()=>root.HapilArcade,root.HapilPhase2Source,root.HapilPhase2P1,root.HapilPhase2P1Art,root.HapilPhase2Sheets,root.HapilPhase2SheetsArt,root.HapilPhase2Early,root.HapilPhase2EarlyArt,root.HapilPhase2Late,root.HapilPhase2LateArt,root.HapilPhase2Far,root.HapilPhase2FarArt,root.HapilPhase2Last,root.HapilPhase2LastArt,root.HapilPhase2Rest,root.HapilPhase2RestArt);
})(typeof globalThis==='undefined'?this:globalThis,function(P,art,bindExtra,extraArt,native,Source,bindP1,p1Art,bindSheets,sheetsArt,bindEarly,earlyArt,late,lateArt,far,farArt,last,lastArt,rest,restArt){
  'use strict';
  // Exact scene and native card, not art-source scene labels or a global phase heuristic.
  const slots=Object.freeze({
    p2_wrath:{role:'main',stage:18,scene:'20',segment:221,ordinal:1,mid:false,themes:['flame-cone']},
    asmodeus:{role:'main',stage:15,scene:'17',segment:178,ordinal:1,mid:false,themes:['giant-kiss','broken-heart']},
    balrog:{role:'main',stage:7,scene:'07',segment:77,ordinal:1,mid:false,themes:['meteor','spatial-slash']},
    executor:{role:'episode',stage:46,scene:'55',segment:570,ordinal:1,mid:false,themes:['falling-vehicles']}
  });
  const bySegment=new Map();
  for(const [actor,s] of Object.entries(slots)){
    Object.freeze(s.themes);Object.freeze(s);
    if(bySegment.has(s.segment)||s.themes.length>({midboss:1,main:2,episode:3}[s.role]||0))throw Error('invalid phase-two segment or signature budget');
    bySegment.set(s.segment,Object.freeze({actor,...s}));
  }
  let extra,extraSlots;
  function extension(){
    if(!extra&&bindExtra&&extraArt&&native()?.SEGMENTS){
      const reserved=Object.values(art||{}).flatMap(d=>[d,d.alternateSpec]).filter(Boolean).map(d=>d.url.split('?v=')[1]);
      const bindings=Object.fromEntries(Object.values(extraArt).map(d=>{
        if(reserved.includes(d.sha256.slice(0,12)))throw Error('duplicate priority art');
        return [d.artId,{sha256:d.sha256,path:d.path,...(d.contactRuns?{contactRuns:d.contactRuns,framesByPhase:d.framesByPhase}:{})}];
      }));
      extra=bindExtra(P,native(),bindings);
      extraSlots=Object.values(extra.specs).map(e=>Object.freeze({...e,segment:e.seg,mid:false,themes:Object.freeze([e.theme]),extra:true}));
      const counts=new Map();
      for(const e of [...bySegment.values(),...extraSlots]){
        const n=(counts.get(e.actor)||0)+e.themes.length;
        if(n>({midboss:1,main:2,episode:3}[e.role]||0))throw Error('extension exceeds actor signature budget');
        counts.set(e.actor,n);
      }
    }
    return extra;
  }
  let p1,p1Slots;
  function p1Bundle(){
    if(!p1&&bindP1&&p1Art&&native()?.SEGMENTS){
      extension();
      const oldPaths=new Set(Object.values(art||{}).flatMap(d=>[d,d.alternateSpec]).filter(Boolean).map(d=>d.url.split('?v=')[1]));
      const prior=Object.values(extraArt||{}).map(d=>d.sha256);
      const assets=Object.fromEntries(Object.values(p1Art).map(d=>{
        if(oldPaths.has(d.sha256.slice(0,12)))throw Error('duplicate prior art');
        return [d.artId,{sha256:d.sha256,path:d.path,...(d.contactRuns?{contactRuns:d.contactRuns,framesByPhase:d.framesByPhase}:{})}];
      }));
      p1=bindP1(P,native(),{assets,reservedHashes:prior,nativeOnly:true,source:Source});
      p1Slots=Object.values(p1.specs).map(e=>Object.freeze({...e,segment:e.seg,role:e.role==='mid'?'midboss':e.role,mid:e.role==='mid',themes:Object.freeze([e.theme]),p1:true}));
      const counts=new Map();
      for(const e of [...bySegment.values(),...(extraSlots||[]),...p1Slots]){
        const n=(counts.get(e.actor)||0)+e.themes.length;
        if(n>({midboss:1,main:2,episode:3}[e.role]||0))throw Error('P1 exceeds actor signature budget');
        counts.set(e.actor,n);
      }
    }
    return p1;
  }
  // 큰 먹 조각 공격(12-25): 그림과 판정은 제 모듈이 맡는다. 2~9스테이지는 시작하는 때가 1부 공격과 같고(p1), 11스테이지부터(late)는 스킬 시트처럼 남은 탄이 다 나간 뒤에 시작한다.
  const panels={...earlyArt,...lateArt,...farArt,...lastArt,...restArt};
  let early,earlySlots;
  function earlyBundle(){
    if(!early&&bindEarly&&earlyArt&&native()?.SEGMENTS){
      p1Bundle();
      early=bindEarly(native(),{source:Source,soak,pour,looseEnds,hushed:()=>hushed,bank:(doc,mask,seed,old)=>bank(doc,mask,globalThis.HapilInkBrush,globalThis.HapilInkBrush.omen(),seed,old,.5),more:[late,far,last,rest].filter(Boolean)});
      earlySlots=Object.values(early.specs).filter(e=>panels[e.theme]).map(e=>Object.freeze({...e,segment:e.seg,role:e.role==='mid'?'midboss':e.role,mid:e.role==='mid',themes:Object.freeze([e.theme]),p1:true,early:true}));
      // 새로 그린 구간에서는 옛 공격(26스테이지 문짝·좌표, 1스테이지 잔뿌리)이 물러난다
      extraSlots=(extraSlots||[]).filter(e=>!earlySlots.some(n=>n.segment===e.segment));
      p1Slots=(p1Slots||[]).filter(e=>!earlySlots.some(n=>n.segment===e.segment)); // 1스테이지의 잔뿌리(1-1)
      const counts=new Map();
      for(const e of [...bySegment.values(),...(extraSlots||[]),...(p1Slots||[]),...earlySlots]){
        if(e.encore)continue;
        const who=e.actor+'|'+e.stage,n=(counts.get(who)||0)+e.themes.length; // 통제자처럼 두 스테이지에 나오는 보스가 있다
        if(n>({midboss:1,main:2,episode:3}[e.role]||0))throw Error('early attacks exceed actor signature budget');
        counts.set(who,n);
      }
    }
    return early;
  }
  // 닷츠 CX-0191BS 11~52스테이지 보스 스킬 시트: 이미 시그니처가 있는 카드는 건너뛰고, 보스(배우)마다 예산 안에서만 붙인다.
  let sheets,sheetSlots,allSlots;
  function sheetBundle(){
    if(!sheets&&bindSheets&&sheetsArt&&native()?.SEGMENTS){
      earlyBundle();
      const counts=new Map(),taken=new Set(),booked=new Set(),who=e=>e.actor+'|'+e.stage;
      for(const e of [...bySegment.values(),...(extraSlots||[]),...(p1Slots||[]),...(earlySlots||[])]){if(!e.encore)counts.set(who(e),(counts.get(who(e))||0)+e.themes.length);(e.late?booked:taken).add(e.segment);}
      sheets=bindSheets(native(),sheetsArt,{taken,booked,source:Source});
      const allowed=new Set();
      for(const e of Object.values(sheets.specs)){
        if(e.encore)continue;
        const count=(counts.get(who(e))||0)+1;
        if(count<=({midboss:1,main:2,episode:3}[e.role]||0)){
          counts.set(who(e),count);allowed.add(e.theme);
        }
      }
      sheetSlots=Object.values(sheets.specs).filter(e=>allowed.has(e.theme))
        .map(e=>Object.freeze({...e,segment:e.seg,themes:Object.freeze([e.theme]),sheet:true}));
    }
    return sheets;
  }
  function slotFor(segment){
    if(!allSlots){
      const A=native();
      if(!A?.SEGMENTS)return bySegment.get(segment)||null;
      extension();p1Bundle();earlyBundle();sheetBundle();
      allSlots=new Map([...bySegment.values(),...(extraSlots||[]),...(p1Slots||[]),...(earlySlots||[]),...(sheetSlots||[])].map(e=>[e.segment,e]));
      // 큰 공격은 한 보스전에서 한 번씩만 보인다(사용자 12-31 "중복패턴 줄여"). 둘을 가진 보스는 첫째를 원래 페이즈에, 둘째를 마지막 빈 페이즈에 나눠 낸다.
      // 원래 페이즈가 실제 여정에서 빠졌으면 통째로 마지막 빈 페이즈로 옮긴다. 하나뿐인 공격을 되풀이하지는 않는다.
      const off=i=>!!A.offRoute?.(i);
      for(const slot of bySegment.values()){
        const first=A.SEGMENTS[slot.segment],moved=off(slot.segment);
        if(!moved&&slot.themes.length<2)continue;
        for(let i=A.SEGMENTS.length-1;i>slot.segment;i--){
          const g=A.SEGMENTS[i];
          if(g.stage!==first.stage||g.kind!=='card'||!g.spell||g.mid||off(i)||allSlots.has(i))continue;
          if(g.actor===first.actor&&A.segArt(g)===A.segArt(first)){
            allSlots.set(i,Object.freeze({...slot,segment:i,themes:moved?slot.themes:Object.freeze(slot.themes.slice(1)),encore:true,waitForClear:true}));
            if(!moved)allSlots.set(slot.segment,Object.freeze({...slot,themes:Object.freeze(slot.themes.slice(0,1))}));
            break;
          }
        }
      }
    }
    return allSlots.get(segment)||null;
  }
  const EXPANDED_OPENING_MAX=480;
  const DRAIN_LIMIT=300,PENDING_MAX=480,BUSY_LIMIT=900,OWED_MAX=600; // BUSY_LIMIT: 끝나지 않는 것 때문에 영영 기다리지 않게 하는 상한
  const expandedOpening=slot=>slot.p1&&slot.actor==='p1_staff'&&slot.stage===9&&slot.scene==='09-1'&&
    (slot.segment===103||slot.segment===105);
  const encounters=new WeakMap(),overrides=new WeakMap(); // not serialized; no save schema change.
  let stageKey='',assets=new Map();
  function getSpec(theme){
    const v=assets.get(theme);
    if(!visualReady(v,theme))return null;
    return v;
  }
  function visualReady(v,theme){
    if(v?.style==='pieces')return !!(Source&&v.theme===theme&&earlyBundle()?.fits(v)&&Source.ready(v.image));
    return !!(Source&&P.atlasSpec(v,theme)&&Source.ready(v.image)&&
      (!v.alternateSpec||P.atlasSpec(v.alternateSpec,theme)&&Source.ready(v.alternateSpec.image)));
  }
  function preload(stage,scene){
    const key=stage+'|'+scene;
    if(key===stageKey||!P||!art||typeof Image!=='function')return;
    stageKey=key;assets=new Map();
    extension();p1Bundle();earlyBundle();sheetBundle();
    const planned=[...bySegment.values(),...(extraSlots||[]),...(p1Slots||[]),...(earlySlots||[]),...(sheetSlots||[])].filter(s=>s.stage===stage&&s.scene===scene);
    if(!planned.length)return;
    function load(d){
      if(!d||!/^media\/(?:phase2-v43|phase2-extra|phase2-p1|phase2-early|phase2-late|phase2-far|phase2-last|phase2-rest|phase2-sheets)\/[A-Za-z0-9._-]+\.webp\?v=[a-f0-9]{12}$/.test(d.url))return null;
      const image=new Image();
      image.decoding='async';image.addEventListener('load',()=>{
        if(d.style==='pieces'){void Source?.prepare(image);return;} // 이미 먹으로 구운 조각이라 투명도만 읽어 둔다
        // 먹으로 굽는 쪽에 칸 크기를 알려 준다(칸 자리가 따로 적힌 시트는 통째로).
        image.inkCell=!d.cells&&d.columns*d.cellWidth===image.naturalWidth?[d.cellWidth,d.cellHeight]:[image.naturalWidth,image.naturalHeight];
        if(d.url.includes('/phase2-p1/'))image.inkHold=true; // 옅은 원화도 맞는 자리는 눈에 띄게 진하게 굽는다
        if(d.url.includes('/phase2-sheets/'))image.inkLane=[108/256,148/256]; // 전면 스킬 시트가 늘 비워 두는 가운데 길: 양옆의 곧은 단면을 붓 끝처럼 뜯어 굽는다
        if(d.url.includes('/phase2-sheets/'))image.inkShow=[344,610]; // 한 칸이 화면에 놓이는 너비·높이: 그 비율로 굽고, 뿌연 농담을 붓결로 바꾼다
        if(/-expanded-seg105\./.test(d.url))image.inkShow=[360,640]; // 9스테이지의 큰 돌 판도 화면 전체로 늘어난다: 뭉개진 면을 바위결로
        if(/-24f\.|\/siren-/.test(d.url))image.inkShow=[344,586]; // 입맞춤·깃털·고리 시트도 세로로 1.7배 늘어난다
        if(d.url.includes('/s22-p3_rampart.'))image.inkPlain=true; // 탑의 작은 둥근 창이 늘어나면 숫자처럼 뭉개진다
        if(d.url.includes('/s23-controller.'))image.inkCalm=true; // 명찰: 작은 칸에 뭉개진 글씨 대신 글줄을 새로 새긴다
        if(d.url.includes('/s36-p5_keeper.'))image.inkJoin=true; // 돌조각 베기: 조각 사이 틈을 옅은 먹으로 이어 한 획으로 읽히게 한다
        void Source?.prepare(image);const ink=globalThis.HapilInk;if(ink&&ink.prepare)void ink.prepare(image);
      },{once:true});image.src=d.url; // actual HTMLImageElement is required by the native Ink wrapper. 12-22: 투명도 읽기와 먹 굽기를 워커에 차례로 맡긴다(투명도 먼저: 준비 시간은 예전과 비슷, 굽기는 보통 보스 카드 전에 끝나 첫 프레임이 멈추지 않는다).
      const spec={...d,image};
      if(d.alternateSpec){spec.alternateSpec=load(d.alternateSpec);if(!spec.alternateSpec)return null;}
      return spec;
    }
    for(const theme of new Set(planned.flatMap(slot=>slot.themes))){
      const spec=load(art[theme]||extraArt?.[theme]||p1Art?.[theme]||panels[theme]||sheetsArt?.[theme]);if(spec)assets.set(theme,spec);
    }
  }
  function exact(s,c){
    if(!c||!s.entranceAll||s.stage!=='card'||s.cardEnding||!s.boss?.present||s.boss.leaving||s.boss.hp<=0)return null;
    const id=s.boss.actor,t=slotFor(s.seg);
    return t&&t.actor===id&&c.actor===id&&s.stageIndex+1===t.stage&&s.seg===t.segment&&c.stage===t.stage&&c.scene===t.scene&&Number.isInteger(c.ordinal)&&c.ordinal>=0&&c.role===t.role&&!!c.mid===t.mid?t:null;
  }
  function maxRootY(difficulty){
    const r=P.defaultArena,w=r.x1-r.x0,h=r.y1-r.y0,escape=Math.max(38,Math.round(w*.113));
    // Reserve the complete player escape lane and the actual actor-mouth y offset in P.plan.
    return r.y1-Math.ceil(P.target[difficulty]*w*h/(w-escape))-12;
  }
  function phase(rec,s){
    return rec?.event&&P.phaseAt(rec.event.plan,s.tick-rec.event.start);
  }
  function stopOpening(rec,s,fallback=false){if(rec.openingStart!==undefined&&rec.openingEnd===undefined)rec.openingEnd=s.tick;if(fallback)rec.openingFallback=true;}
  function step(s,c){
    if(!P)return false;
    const slot=exact(s,c);
    if(!slot){encounters.delete(s);return false;}
    let rec=encounters.get(s);
    if(!rec||rec.seg!==s.seg){rec={seg:s.seg,index:0,event:null,settle:0,skipped:[]};encounters.set(s,rec);}
    if(rec.event){
      const img=rec.event.art,alive=visualReady(img,rec.event.plan.theme);
      if(alive&&phase(rec,s)){s.calm=false;return true;}
      rec.index++;rec.event=null;rec.settle=0;rec.blocked=false;
      if(alive)rec.finishedAt=s.segTick;
      return false;
    }
    const owed=owes(s);if(owed)rec.owedWait=(rec.owedWait||0)+1;
    if(s.cardDown&&!owed)return false; // A committed cast finishes, but a defeated card never starts a new one (except the one big attack this card still owes).
    const theme=slot.themes[rec.index];
    if(!theme)return false;
    const residual=s.n>0||s.mobs?.length||s.floor?.pieces?.length||s.floor?.warns?.length||s.ripples?.length||s.brood||s.bossVolley?.queue?.length;
    // Let already-launched attacks complete before taking the field. Unloaded art never reserves a turn.
    /* 12-31 전수 점검: 앞 카드에서 시작한 '내려와 쏘기' 광선이 넘어오면 여는 틈을 놓친 카드는 큰 공격이 끝내 안 나왔다(936판 1,949카드에서 47번).
     * 정해진 틈에만 여는 카드도 그 틈에 앞 공격이 남아 있으면, 다른 카드처럼 손을 멈추고 판이 빌 때까지 기다렸다가 연다. */
    // 큰 공격이 둘인 카드(7·15스테이지): 둘째는 첫째가 끝나고 반 초 뒤에 잇는다. 본 공격이 판을 채우거나 체력이 다하기 전이라 빠지지도, 탄과 겹치지도 않는다
    const due=rec.index&&rec.finishedAt!==undefined?Math.min(48+rec.index*96,rec.finishedAt+30):48+rec.index*96;
    if(!rec.blocked&&!expandedOpening(slot)&&(slot.extra||slot.p1?c.preFire&&(c.legacyBusy||residual||s.calm):c.legacyBusy&&s.segTick>=due))rec.blocked=true;
    const reserve=slot.sheet||slot.late||slot.encore||rec.blocked||owed;
    if(reserve){
      if(!visualReady((overrides.get(s)||getSpec)(theme),theme)){rec.tardy=true;return false;} // 그림이 늦는 사이 보통 공격이 시작된다
      if(s.sp?.cur||s.formHold>s.tick||s.wrathTraverse&&!s.wrathTraverse.done)return false;
      if(c.legacyBusy||c.casting||residual||s.figPend||s.calm){
        if(rec.tardy)return false; // 뒤늦게 온 그림 때문에 보스가 5초나 손을 놓지 않게: 판이 저절로 빌 때만 들어간다
        if(rec.waitFrom===undefined)rec.waitFrom=s.tick;
        if(rec.waitSince===undefined||c.casting||c.legacyBusy&&s.tick-rec.waitFrom<BUSY_LIMIT)rec.waitSince=s.tick; // 시작한 고유 공격·광선·문양을 마저 보이는 동안은 기다린 시간으로 치지 않는다(예전에는 75틱 남기고 포기했다)
        if(s.tick-rec.waitSince>=DRAIN_LIMIT){
          rec.skipped.push(theme);rec.index++;delete rec.waitSince;delete rec.waitFrom;rec.blocked=false;
        }else rec.openingTick=s.tick;
        return false;
      }
      delete rec.waitSince;delete rec.waitFrom;
    }
    // Other authored cards keep their exact original early admission rules.
    else if(!expandedOpening(slot)&&rec.beatAt===undefined&&(c.legacyBusy||
      (slot.extra||slot.p1?((slot.p1?!c.preFire:s.segTick>2)||residual):s.segTick<due)))return false;
    const provider=overrides.get(s)||getSpec, spec=provider(theme);
    if(!visualReady(spec,theme)||(theme==='falling-vehicles'&&!spec?.alternateSpec)){
      if(rec.openingStart!==undefined)stopOpening(rec,s,true); // no wait for a lost/late source
      return false;
    }
    if(s.formHold>s.tick)return false; // 모습이 바뀌는 쉼이 끝나는 틱에 연다: 쉬는 동안 열려다 물려 큰 공격을 통째로 잃었다(10스테이지)
    if(c.casting){rec.openingTick=s.tick;return false;} // 고유 공격이 끝난 다음 판을 연다. 그동안 새 공격은 쉰다
    if(expandedOpening(slot)){
      if(rec.openingFallback||!c.preFire||s.sp?.cur){stopOpening(rec,s,true);return false;}
      if(c.legacyBusy||residual||s.calm||s.figPend?.seg===s.seg||s.formHold>s.tick){
        if(rec.openingStart===undefined)rec.openingStart=s.tick;
        if(s.tick-rec.openingStart>=EXPANDED_OPENING_MAX){stopOpening(rec,s,true);return false;}
        // This is a no-contact/no-art wait. Existing hazards still move, hit, and expire.
        rec.openingTick=s.tick;
        return false;
      }
    }
    const boss=s.boss;
    if(theme==='flame-cone'&&boss.y>maxRootY(s.difficulty)){
      // Move the actual boss up to a feasible origin before warning. No shape or danger while settling.
      if(++rec.settle>120){rec.skipped.push(theme);rec.index++;return false;}
      boss.y=Math.max(maxRootY(s.difficulty),boss.y-2);
      return true;
    }
    if(expandedOpening(slot))stopOpening(rec,s);
    if(!slot.extra&&!slot.p1&&!slot.sheet)s.calm=false;
    // 여정에서 앞 페이즈가 빠지면 화면의 순번이 달라진다. 구간 번호로 이미 하나로 정해졌으니 그림은 늘 원래 순번으로 부른다(12-31).
    // Priority art is keyed to its original card ordinal. The actual performance segment is checked by exact() and recorded by make().
    const args={stage:slot.stage,scene:slot.scene,actor:c.actor,cardOrdinal:slot.ordinal,mid:slot.mid,themeIndex:Math.max(0,slots[slot.actor]?slots[slot.actor].themes.indexOf(theme):rec.index),renderSpec:spec};
    const side=s.player.x<=180?1:-1;
    const event=slot.sheet?sheetBundle().make(s,{art:spec,side}):slot.early?earlyBundle().make(s,{art:spec,side}):slot.p1?p1Bundle().make(s,{art:spec,side}):slot.extra?extension().make(s,{art:spec,side}):(P.make(s,{...args,side})||P.make(s,{...args,side:-side}));
    if(!event){rec.skipped.push(theme);rec.index++;return false;}
    // 보스 장단(createRun song): 큰 공격이 떨어지는 순간이 곡의 한 박에 오도록 예고를 켜기 전에 잠깐(한 박 안) 뜸을 들인다. 예고 길이는 그대로다.
    if(s.song?.on&&native().songNext){
      const hit=s.tick+event.plan.timing[0];
      if(rec.beatAt===undefined)rec.beatAt=s.tick+native().songNext(s,hit,s.song.cut)-hit;
      if(s.tick<rec.beatAt)return true;
      delete rec.beatAt;
    }
    rec.event=event;rec.reach=bottomProjection(event);rec.hintStrip=null;rec.settle=0;
    return true;
  }
  /* 이 페이즈가 맡은 큰 공격이 아직 차례를 기다리는가. 고유 공격이 먼저 판을 차지한 사이 체력이 다하면 큰 공격은 끝내 못 나왔다(10·42스테이지) → 큰 공격이 먼저, 고유 공격은 그다음.
   * 끝내 못 여는 카드가 고유 공격까지 막지 않게 PENDING_MAX 틱까지만 기다려 준다. */
  function pending(s){
    const r=encounters.get(s),slot=r&&r.seg===s.seg&&!r.event&&!s.cardDown&&slotFor(s.seg),theme=slot&&slot.themes[r.index];
    if(!theme||!visualReady((overrides.get(s)||getSpec)(theme),theme))return false;
    if(r.heldAt!==s.tick){r.heldAt=s.tick;r.held=(r.held||0)+1;}
    return r.held<PENDING_MAX;
  }
  /* 체력은 다했는데 이 페이즈의 큰 공격을 아직 못 보였다: 판이 비면 한 번 보이고 쓰러진다. 큰 공격은 보스전에 한 번뿐이라 여기서 놓치면 되살릴 곳이 없다(12-31, 헬 26스테이지). */
  function owes(s){
    const r=encounters.get(s),slot=r&&r.seg===s.seg&&!r.event&&s.bossV44&&s.paced&&s.cardDown&&!s.cardEnding&&slotFor(s.seg),theme=slot&&slot.themes[r.index];
    return !!theme&&!expandedOpening(slot)&&(r.owedWait||0)<OWED_MAX&&visualReady((overrides.get(s)||getSpec)(theme),theme);
  }
  function left(s){const r=encounters.get(s),e=r?.event;return active(s)?Math.max(0,e.plan.timing[0]+e.plan.timing[1]+(e.plan.timing[2]||0)-(s.tick-e.start)):0;} // 지금 큰 공격이 끝날 때까지 남은 틱
  function active(s){const r=encounters.get(s);return !!r?.event&&r.seg===s.seg&&s.stage==='card'&&!s.cardEnding&&s.boss?.present&&!s.boss.leaving;}
  function holding(s){const r=encounters.get(s);return !!r&&r.seg===s.seg&&r.openingTick===s.tick&&!r.openingFallback&&!r.event&&
    s.stage==='card'&&!s.cardDown&&!s.cardEnding&&s.boss?.present&&s.boss.hp>0;}
  function eventPainter(e){return e.sheetSource?sheetBundle().paint:e.earlySource?earlyBundle().paint:e.p1Native?p1Bundle().paint:e.extension?extension().paint:P.paint;}
  // An arena-sized atlas includes transparent margins. These are authored impact rows in
  // its original 360×640 composition, sampled against source alpha, phase clips and both
  // mirrored dodge lanes on all three difficulties. Align real ink with the last player row.
  const impactRows=Object.freeze({
    'flame-cone':606,'machine-tentacles':546,'giant-kiss':470,'broken-heart':466,
    'meteor':446,'spatial-slash':446,'time-acceleration':406,'gravity':406,'falling-vehicles':507,
    'split-fire-corridor':454,'asymmetric-memory-gates':544,'return-coordinate-grid':420,
    'asymmetric-noiron-cables':520,'reversing-rooftop-route':495,'cause-lock-shutters':478,
    'root-tracer':406,'single-heavy-root':502,
    'feather-erasure':542,'inscription-collapse':530,'hope-mask-peel':498
  });
  function bottomProjection(e){
    const floor=native().HEIGHT-14,row=impactRows[e.plan.theme];
    if(row===undefined)return null;
    // Keep fire attached to the mouth. Cables, climbing roots and falling vehicles
    // travel from the upper edge. Detached stamps retain their proportions.
    let anchor;
    if(e.art.style==='coneFan')anchor=e.plan.origin.y;
    else if(e.art.style==='vehicleLand')anchor=e.plan.area.y0-10; // P.paintApproach's takeoff height
    else if(e.art.style==='cableFan'||e.plan.theme==='root-tracer'||e.plan.theme==='single-heavy-root')anchor=e.plan.area.y0;
    const scale=anchor===undefined?1:(floor-anchor)/(row-anchor);
    return {scale,dy:floor-scale*row};
  }
  function contact(rec,s,x,y,tick){
    const e=rec?.event;if(!e)return false;
    // Replay the original ink/mask at the inverse of the exact canvas transform.
    const probe=rec.probe||(rec.probe=Object.assign(Object.create(s),{player:{}}));
    probe.tick=tick;probe.player.x=x;probe.player.y=rec.reach?(y-rec.reach.dy)/rec.reach.scale:y;
    if(e.sheetSource)return sheetBundle().hit(e,probe);
    if(e.earlySource)return earlyBundle().hit(e,probe);
    if(e.p1Native)return p1Bundle().hit(e,probe);
    return P.hit(e,probe,eventPainter(e));
  }
  function hit(s){
    const rec=encounters.get(s),p=s?.player;
    return !!(rec?.event&&p)&&contact(rec,s,p.x,p.y,s.tick);
  }
  // 지금 이 점이 맞는 자리인가(읽기만). 만개한 꽃이 어디서 먹에 타는지 그릴 때 쓴다
  function touch(s,x,y){const rec=encounters.get(s);return !!rec?.event&&active(s)&&contact(rec,s,x,y,s.tick);}
  function project(ctx,rec){
    if(rec.reach){ctx.translate(0,rec.reach.dy);ctx.scale(1,rec.reach.scale);}
  }
  // These windups grow from smaller artwork. Foreshadow the actual incoming ink
  // in the bottom 56px, where their early frames otherwise offer no local tell.
  const hintBeat=Object.freeze({
    'single-heavy-root':.37,'giant-kiss':.3,
    'flame-cone':.28,'machine-tentacles':.26,'return-coordinate-grid':.67,
    'asymmetric-noiron-cables':.33
  });
  // 12-24 심사("어디가 위험한지 끝까지 안 보인다"): 발밑 띠만 비추던 것을, 다 자란 공격 전체의 옅은 먹 그림자로. 첫 순간부터 맞는 자리가 모두 보인다.
  function floorHint(ctx,rec,s){
    const e=rec.event,beat=hintBeat[e.plan.theme],age=s.tick-e.start,[warn,activeTicks]=e.plan.timing;
    if(beat===undefined||age<0||age>=warn)return;
    const arena=native(),height=arena.HEIGHT,top=0;
    function draw(c){
      const future=Object.create(s);future.tick=e.start+warn+Math.round((activeTicks-1)*beat);
      c.save();
      try{project(c,rec);eventPainter(e)(c,e,future);}finally{c.restore();}
    }
    // Cache one small transparent strip per cast. Reusing it avoids replaying the
    // row clips/atlas on each mobile warning frame, and keeps the same ink as the attack.
    const doc=ctx.canvas?.ownerDocument;
    if(!rec.hintStrip&&doc){
      const strip=doc.createElement('canvas');strip.width=arena.WIDTH;strip.height=height;
      const c=strip.getContext('2d');
      if(c){
        c.save();c.translate(0,-top);draw(c);c.restore();
        rec.hintStrip=strip;
      }
    }
    ctx.save();
    try{
      ctx.globalAlpha*=Math.min(1,(age+1)/12)*(.26+.16*age/warn);
      if(rec.hintStrip)ctx.drawImage(rec.hintStrip,0,top);
      else{
        ctx.beginPath();ctx.rect(0,top,arena.WIDTH,height);ctx.clip();
        draw(ctx);
      }
    }finally{ctx.restore();}
  }
  /* 위험한 자리(12-25 두 번째 심사: 예고 그림이 공격만큼 검어 언제 맞는지, 어디로 비킬지 헷갈렸다). 공격이 지나갈 자리 전체에 붉은 물이 들고,
     같은 붉은 물이 위에서부터 한 겹 더 차 내려온다. 아래 끝에 닿는 순간 먹이 되어 맞는다. 비켜설 길에는 아무것도 들지 않는다.
     공격마다 한 번, 처음 몇 프레임에 나눠 작은 그림으로 구워 두고 그 뒤로는 붙이기만 한다. 붓 도구가 없으면(검사·그림 못 받음) false → 예전 먹 그림자. */
  const dangerBeats=Object.freeze([.05,.95,.5,.27,.73,.38,.62,.84]),SOFT=9,TAIL=8;
  // 고른 색판이 아니라 번진 물: 속은 얼룩지고 가장자리에는 마르며 고인 자국이 남는다(띠 예고 HapilInkBrush.lane 과 같은 결). g·work 는 빌려 쓰는 작은 화판.
  let tallPad=null;
  function taller(mask){
    const W=mask.width,H=mask.height,c=tallPad||(tallPad=mask.ownerDocument.createElement('canvas'));c.width=W;c.height=H+8;const g=c.getContext('2d');
    g.drawImage(mask,0,4);g.drawImage(mask,0,0,W,1,0,0,W,4);g.drawImage(mask,0,H-1,W,1,0,H+4,W,4);return c;
  }
  function puddle(g,work,mask,out,brush,tone){
    const W=mask.width,H=mask.height,c=out.getContext('2d');out.width=W;out.height=H;
    c.drawImage(mask,0,0);c.globalCompositeOperation='destination-in';
    const tall=taller(mask);for(let i=0;i<8;i++)c.drawImage(tall,Math.cos(i*Math.PI/4)*2.4,Math.sin(i*Math.PI/4)*2.4-4); // 판 위아래 끝은 물의 가장자리가 아니다: 끝줄을 밖으로 이어 두어 거기에 고인 자국이 지지 않게
    c.globalCompositeOperation='source-out';c.drawImage(mask,0,0);
    g.fillStyle=brush.pattern(g,tone,'wash')||brush.TONES[tone];g.fillRect(0,0,W,H);g.globalAlpha=.16;g.fillStyle=brush.TONES[tone];g.fillRect(0,0,W,H);
    g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';
    c.globalCompositeOperation='source-over';c.globalAlpha=.62;c.drawImage(work,0,0);c.globalAlpha=1;
    return out;
  }
  /* 모양 하나(mask)에 붉은 물을 먹인다: pool 먼저 번진 물, deep 붓이 지나간 자리에 앉는 두 번째 물(크게 얼룩진 담채), strokes 붓 앞머리의 갈필.
     결을 판 끝까지 늘여 두면 넓은 길이 세로줄 커튼으로 보여서(12-25), 붓결은 차 내려오는 앞머리에만 남긴다. */
  function soak(doc,mask,seed,old){
    const brush=globalThis.HapilInkBrush,hot=brush.omen(),W=mask.width,H=mask.height,sheet=c=>{c=c||doc.createElement('canvas');c.width=W;c.height=H;return c;};
    const strokes=sheet(old?.strokes),deep=sheet(old?.deep),g=strokes.getContext('2d'),d=deep.getContext('2d');if(!g||!d)return null;
    const pool=puddle(g,strokes,mask,old?.pool||doc.createElement('canvas'),brush,hot),cut=c=>{c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);c.globalCompositeOperation='source-over';};
    g.clearRect(0,0,W,H);brush.area(g,0,0,W,H,{tone:hot,base:0,reveal:1,along:'y',brush:46,seed});cut(g);
    d.save();d.transform(2.3,.5,-.5,2,-40-seed*61,-90-seed*37);d.fillStyle=brush.pattern(d,hot,'wash')||brush.TONES[hot];d.fillRect(-200,-200,900,900);d.restore();cut(d);
    thin(doc,mask,[pool,deep]);comb(brush,[pool,deep],seed);
    return {pool,strokes,deep};
  }
  // (1-3, 24차 심사 미술·조명 "붉은 예고가 색지 같다": .46 → .56(.74 는 어느 쪽이 위험한지 안 읽혔다). 가운데는 바닥이 비치고 어디까지인지는 가장자리가 말한다)
  // 넓은 물은 가운데가 묽고 가장자리에 색이 모인다. 좁은 물은 그대로다. 아주 작게 줄였다가 두 번에 늘린 그림이 곧 안쪽의 깊이다
  function thin(doc,mask,sheets){
    const W=mask.width,H=mask.height,at=n=>{const c=doc.createElement('canvas');c.width=Math.max(2,Math.round(W/n));c.height=Math.max(2,Math.round(H/n));return c;},far=at(30),mid=at(8),f=far.getContext('2d'),m=mid.getContext('2d');if(!f||!m)return;
    f.drawImage(mask,0,0,far.width,far.height);f.globalCompositeOperation='destination-in';f.drawImage(far,0,0);
    m.drawImage(far,0,0,mid.width,mid.height);
    const gut=.56+.2*Math.min(1,Math.max(0,(coverOf(far)-.22)/.33)); // 판을 많이 덮는 물일수록 속을 비운다: 화면이 통째로 살구색이 되어 배경도 필살도 묻혔다(29차 심사 다섯 분야). 어디까지인지는 가장자리 결(bank)과 선이 말한다
    for(const c of sheets){const g=c.getContext('2d');g.save();g.globalAlpha=gut;g.globalCompositeOperation='destination-out';g.drawImage(mid,0,0,W,H);g.restore();}
  }
  // 줄인 모양에서 판을 얼마나 덮는지 어림한다. 못 읽으면(검사·보안) 좁은 것으로 본다
  function coverOf(c){try{const q=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<q.length;i+=4)n+=q[i];return n/(q.length/4)/255;}catch(e){return 0;}}
  // 가장자리 안쪽 한 뼘에 마른 붓결을 두른다: 속을 비운 만큼 위험한 쪽이 어느 쪽인지 여기서 읽힌다
  // z: 붓결 판의 크기. 프레임마다 다시 두르는 움직이는 앞머리(early)는 반으로 줄여 칠한다
  function bank(doc,mask,brush,tone,seed,old,z=1){
    const W=mask.width,H=mask.height,w=Math.round(W/20),h=Math.round(H/20),mk=(a,b)=>{const q=doc.createElement('canvas');q.width=a;q.height=b;return q;},cw=Math.round(W*z),ch=Math.round(H*z),c=old?.c||mk(cw,ch),t=old?.t||mk(w+2,h+2),g=c.getContext('2d'),q=t.getContext('2d');if(!g||!q)return null;
    // 한 줄 넓은 작은 판에 옮겨 판 끝의 줄을 밖으로 이어 둔다: 판의 끝은 물가가 아니다
    q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,w+2,h+2);q.drawImage(mask,0,0,W,H,1,1,w,h);
    q.drawImage(mask,0,0,2,H,0,1,1,h);q.drawImage(mask,W-2,0,2,H,w+1,1,1,h);q.drawImage(mask,0,0,W,2,1,0,w,1);q.drawImage(mask,0,H-2,W,2,1,h+1,w,1);
    q.globalCompositeOperation='destination-in';for(let i=0;i<4;i++)q.drawImage(t,[1,-1,0,0][i],[0,0,1,-1][i]);
    g.globalAlpha=1;g.imageSmoothingEnabled=true;g.globalCompositeOperation='copy';if(z===1)g.drawImage(mask,0,0);else g.drawImage(mask,0,0,cw,ch);g.globalCompositeOperation='destination-out';for(let i=0;i<2;i++)g.drawImage(t,1,1,w,h,0,0,cw,ch);
    g.globalCompositeOperation='source-in';g.fillStyle=brush.TONES[tone];g.fillRect(0,0,cw,ch);g.globalCompositeOperation='source-over';if(z===1){comb(brush,[c],seed+3);return {c,t};}
    // 프레임마다 두르는 판의 붓결은 한 번만 구워 두고 덜어 낸다
    let nap=old?.nap;
    if(!nap){const f=mk(W,H),a=f.getContext('2d');a.fillRect(0,0,W,H);comb(brush,[f],seed+3);nap=mk(cw,ch);const b=nap.getContext('2d');b.fillRect(0,0,cw,ch);b.globalCompositeOperation='destination-out';b.drawImage(f,0,0,cw,ch);}
    g.globalCompositeOperation='destination-out';g.drawImage(nap,0,0);g.globalCompositeOperation='source-over';return {c,t,nap};
  }
  // 고른 물감 면에 마른 붓이 지나간 결을 낸다(1-3: 39스테이지의 넓은 띠가 붉은 색지 한 장처럼 보였다). 가장자리의 줄은 그대로라 어디까지인지는 또렷하다
  function comb(brush,sheets,seed){
    const tile=brush.streaks?.();if(!tile)return;
    for(const c of sheets){const g=c.getContext('2d'),p=g.createPattern?.(tile,'repeat');if(!p)continue;g.save();g.globalAlpha=.62;g.globalCompositeOperation='destination-out';g.translate(-(seed*37)%256,-(seed*91)%512);g.fillStyle=p;g.fillRect(0,0,c.width+256,c.height+512);g.restore();}
  }
  // u 만큼 차 내려온 붉은 물을 붓는다. top 위쪽은 이미 지나간 자리라 비운다. 두 끝은 SOFT 픽셀씩 풀어 곧은 금이 보이지 않게
  const HAIR=20; // 앞머리에서 붓결이 남는 길이(SOFT 단위)
  function pour(ctx,wet,u,a,top=0){
    const {pool,strokes,deep}=wet,W=pool.width,H=pool.height,from=Math.round(top),edge=H*u,full=a*(.4+.16*u);
    const strip=(image,y,h,alpha)=>{if(h>0&&alpha>0){ctx.globalAlpha=alpha;ctx.drawImage(image,0,y,W,h,0,y,W,h);}};
    if(from>=H)return;
    const head=from>0?Math.min(H,from+SOFT*TAIL):from,solid=Math.max(head,Math.floor(edge-SOFT*8));
    for(let y=from,i=0;y<head;y+=SOFT,i++){const h=Math.min(SOFT,head-y),v=(i+.5)/TAIL;strip(pool,y,h,a*.68*v);strip(deep,y,h,full*v*Math.min(1,Math.max(0,(edge-y)/(SOFT*8))));}
    strip(pool,head,H-head,a*.68);strip(deep,head,solid-head,full);
    for(let i=0;i<8;i++)strip(deep,solid+i*SOFT,Math.min(SOFT,H-solid-i*SOFT),full*(1-(i+.5)/8));
    for(let i=0,y=Math.floor(edge)-SOFT;i<HAIR&&y>=head;i++,y-=SOFT)strip(strokes,y,Math.min(SOFT,H-y),full*(1.1-.45*u)*Math.min(1,(i+.5)/6)*(1-i/HAIR));
  }
  // 맞을 자리의 가장자리 한 줄(1-2 14차 심사: 번진 붉은 면이 어디까지인지 모른다). 물은 위에서 차 내려와도 선은 처음부터 다 두른다. 판의 위아래 끝에는 긋지 않는다
  const RIM=1.7;
  function brink(doc,mask,tone,out){
    const W=mask.width,H=mask.height,c=out||doc.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');if(!g)return null;
    const tall=taller(mask);g.drawImage(mask,0,0);g.globalCompositeOperation='destination-in';for(let i=0;i<8;i++)g.drawImage(tall,Math.cos(i*Math.PI/4)*RIM,Math.sin(i*Math.PI/4)*RIM-4);
    g.globalCompositeOperation='source-out';g.drawImage(mask,0,0);g.globalCompositeOperation='source-in';g.fillStyle=tone;g.fillRect(0,0,W,H);return c;
  }
  // 판정 한 칸 굵기로 찍힌 모양은 크게 늘리면 가장자리가 계단으로 보인다(1-1 12차 심사). 작게 줄였다 늘려 물이 번진 둥근 가장자리로 만든다
  function melt(doc,image,c){
    const t=doc.createElement('canvas');t.width=Math.round(image.width/3);t.height=Math.round(image.height/3);const g=t.getContext('2d');if(!g)return;
    g.imageSmoothingEnabled=c.imageSmoothingEnabled=true;g.imageSmoothingQuality=c.imageSmoothingQuality='high';g.drawImage(image,0,0,t.width,t.height);
    c.save();c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(t,0,0,t.width,t.height,0,0,image.width,image.height);c.restore();crisp(c,image);
  }
  // 번져서 둥글어진 끝을 다시 세운다: 겹쳐 지우고(A²) 겹쳐 칠하기(1-(1-A)²)를 번갈면 가운데를 지키면서 끝만 가팔라진다(1-2 17차 심사 다섯 분야: 흐린 분홍 면이라 어디까지 맞는지 모른다)
  function crisp(c,image){c.save();c.globalAlpha=1;for(const how of ['destination-in','source-over','source-over','destination-in']){c.globalCompositeOperation=how;c.drawImage(image,0,0);}c.restore();}
  function dangerWash(ctx,rec,s){
    const e=rec.event,[warn,activeTicks]=e.plan.timing,age=s.tick-e.start,doc=ctx.canvas?.ownerDocument,ink=globalThis.HapilInk,brush=globalThis.HapilInkBrush;
    if(age<0||age>=warn||!doc||!ink?.on||!ink.raw||!brush?.ready?.())return false;
    const arena=native(),W=arena.WIDTH,H=arena.HEIGHT,hot=brush.omen();
    let d=rec.danger;
    if(!d||d.event!==e){
      const spare=d?.image||doc.createElement('canvas');spare.width=W;spare.height=H;
      d=rec.danger={event:e,image:spare,c:spare.getContext('2d'),beats:0,wet:d?.wet||null};
    }
    if(!d.c)return false;
    if(d.beats<dangerBeats.length&&d.tick!==s.tick){d.tick=s.tick; // 한 프레임에 여러 번 불려도 굽기는 한 걸음
      const future=Object.create(s),c=d.c;future.tick=e.start+warn+Math.round((activeTicks-1)*dangerBeats[d.beats]);
      let drawn=false;c.save();
      try{project(c,rec);drawn=eventPainter(e)(c,e,future)!==false;}finally{c.restore();}
      if(!drawn&&!d.beats){d.blank=true;return false;}
      d.blank=false;d.beats++;ink.raw(1);
      try{
        c.globalAlpha=1;
        if(d.beats===dangerBeats.length)c.drawImage(d.image,0,0); // 성긴 붓결을 메워 고르게
        c.globalCompositeOperation='source-in';c.fillStyle=brush.TONES[hot];c.fillRect(0,0,W,H);
        c.globalCompositeOperation='source-over';
        if(d.beats===dangerBeats.length){looseTop(c,rec);looseEnds(c);melt(doc,d.image,c);}
        if(d.beats===dangerBeats.length){d.wet=soak(doc,d.image,e.start%7,d.wet);d.bank=null;}
      }finally{ink.raw(-1);}
    }
    else if(d.beats===dangerBeats.length&&d.lined!==e&&d.tick!==s.tick){d.lined=e;ink.raw(1);try{d.rim=brink(doc,d.image,brush.TONES[hot],d.rim);d.bank=bank(doc,d.image,brush,hot,e.start%7);}finally{ink.raw(-1);}} // 물을 먹인 다음 프레임에
    if(d.blank)return false;
    ink.raw(1);ctx.save();
    try{
      const a=ctx.globalAlpha*Math.min(1,(age+1)/8);
      if(d.wet&&d.beats===dangerBeats.length){pour(ctx,d.wet,age/Math.max(1,warn-1),a*(1-.6*hushed));if(d.rim&&d.lined===e){if(d.bank){ctx.globalAlpha=a*(.62+.3*age/warn);ctx.drawImage(d.bank.c,0,0);}ctx.globalAlpha=a*.9;ctx.drawImage(d.rim,0,0);}}
      else{ctx.globalAlpha=a*.27;ctx.drawImage(d.image,0,0);}
    }finally{ctx.restore();ink.raw(-1);}
    return true;
  }
  // 필살이 도는 동안 예고의 속은 물러나고 가장자리만 남는다: 가장 큰 한 수가 붉은 면에 묻혔다(29차 심사)
  let hushed=0;
  function hush(v){hushed=v>0?Math.min(1,v):0;}
  /* only: 'floor' 는 붉은 예고만 먼저(보스 뒤 바닥에), 'over' 는 나머지. 비우면 한 번에 모두. */
  function paint(ctx,s,only){
    const rec=encounters.get(s),e=rec?.event;
    if(!e)return false;
    if(e.earlySource)return earlyBundle().paint(ctx,e,s,only); // 예고·테·먹을 스스로 다 그린다
    let painted=false;
    if(only==='floor'){rec.washed=dangerWash(ctx,rec,s)?s.tick:-1;return rec.washed>=0;}
    const marked=only==='over'?rec.washed===s.tick:dangerWash(ctx,rec,s);
    const whole=c=>{
      c.save();
      try{
        project(c,rec);
        painted=eventPainter(e)(c,e,s)!==false;
        if(painted&&P.paintApproach&&!e.sheetSource)P.paintApproach(c,e,s);
      }finally{c.restore();}
    };
    whole.done=()=>painted;
    if(!smooth(ctx,rec,whole,s.tick,()=>{painted=true;})){
      whole(ctx);
      if(painted&&topCut.has(e.plan.theme))frayTop(ctx,rec,whole);
    }
    if(!painted)return false;
    if(!marked)floorHint(ctx,rec,s);
    return true;
  }
  /* 판 윗변에서 그림이 칼로 자른 듯 끝나는 공격(12-24): 잘린 자리 위로 붓 끝 같은 털을 덧그린다.
     윗변 바로 아래 띠를 위로 접어 뜯어낸 것이라 획이 그대로 이어져 보인다. 맞는 그림은 한 점도 지우지 않는다(맞는데 안 보이는 자리 금지). */
  const topCut=new Set(['machine-tentacles','single-heavy-root','injection-warm-delusion']);
  const FRAY=38;let strip=null,stripMask=null;
  function frayMask(doc,width){
    const c=doc.createElement('canvas');c.width=width;c.height=FRAY;
    const g=c.getContext('2d');if(!g||!g.createImageData)return null;
    const im=g.createImageData(width,FRAY),hash=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v);};
    const soft=(x,p)=>{const i=Math.floor(x/p),t=x/p-i,u=t*t*(3-2*t);return hash(i+p*31)*(1-u)+hash(i+1+p*31)*u;};
    for(let x=0;x<width;x++){
      const start=3+20*soft(x,17)+9*soft(x,3); // 넓은 붓 자락 위에 가는 털 자국
      for(let y=0;y<FRAY;y++)im.data[(y*width+x)*4+3]=255*Math.max(0,Math.min(1,(y-start)/4));
    }
    g.putImageData(im,0,0);return c;
  }
  function frayTop(ctx,rec,draw){
    const doc=ctx.canvas?.ownerDocument;if(!doc||!ctx.getTransform)return;
    const W=native().WIDTH,y=rec.event.plan.area.y0,top=rec.reach?y*rec.reach.scale+rec.reach.dy:y,k=Math.max(1,Math.min(2,ctx.getTransform().a||1));
    if(!stripMask&&!(stripMask=frayMask(doc,W)))return;
    if(!strip)strip=doc.createElement('canvas');
    const w=Math.round(W*k),h=Math.round(FRAY*k);
    if(strip.width!==w||strip.height!==h){strip.width=w;strip.height=h;}
    const c=strip.getContext('2d');if(!c)return;
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,w,h);
    c.save();c.setTransform(k,0,0,-k,0,(top+FRAY)*k);c.globalAlpha=ctx.globalAlpha;draw(c);c.restore();
    c.globalCompositeOperation='destination-in';c.drawImage(stripMask,0,0,w,h);c.globalCompositeOperation='source-over';
    ctx.save();ctx.globalAlpha=1;ctx.drawImage(strip,0,top-FRAY,W,FRAY);ctx.restore();
  }
  /* 화면에 그리는 큰 그림 공격(12-31 3차 심사 "계단 모양 가장자리, 자로 자른 윗변, 뭉개진 원화"): 판정 줄(1px 띠)로 오리면 선명한 화면에서 톱니가 진다.
     한 장에 따로 그려 부드러운 물 가장자리로 오리고, 윗변은 붓털처럼 풀고, 확대돼 흐린 먹 위에 선명한 마른 붓결을 얹은 뒤 한 번에 붙인다. 판정을 재는 쪽(작은 판)은 예전 길 그대로다. */
  let layer=null,topMask=null;const softRows=new WeakMap();
  function rowMask(doc,plan){
    const rows=plan.rows;if(!rows||plan.landings||!plan.area)return null;let m=softRows.get(rows);if(m)return m;
    const W=native().WIDTH,H=native().HEIGHT,r=plan.area,a=doc.createElement('canvas'),g=a.getContext('2d');a.width=W;a.height=H;if(!g)return null;
    for(let y=0;y<rows.length;y++){const l=rows[y];for(let i=0;i<l.length;i+=2){const x0=l[i]===r.x0?0:l[i],x1=l[i+1]===r.x1?W:l[i+1];g.fillRect(x0,r.y0+y,x1-x0,1);}}
    m=doc.createElement('canvas');m.width=W;m.height=H;const c=m.getContext('2d');
    // 물이 스민 가장자리: 둘레 여덟 자리로 한 뼘씩 밀어 겹쳐 톱니를 메운다(필터가 없는 브라우저에서도 같다)
    c.globalCompositeOperation='lighter';c.globalAlpha=1/9;for(let i=0;i<9;i++)c.drawImage(a,i?Math.cos(i*Math.PI/4)*1.5:0,i?Math.sin(i*Math.PI/4)*1.5:0);
    a.width=a.height=0;softRows.set(rows,m);return m;
  }
  function areaTop(rec){const e=rec.event,a=e.plan.area||(e.sheetSource&&sheetBundle().area);if(!a||e.plan.draw&&e.plan.draw[2]<native().WIDTH)return -1;return rec.reach?a.y0*rec.reach.scale+rec.reach.dy:a.y0;}
  const LOOSE=46,OPEN_TOP=new Set(['coneFan','impactTile']); // 윗변을 풀지 않는 그림
  function fringe(doc){
    if(topMask)return topMask;
    const W=native().WIDTH,m=doc.createElement('canvas');m.width=W;m.height=LOOSE;const g=m.getContext('2d'),im=g.createImageData(W,LOOSE),hash=n=>{const v=Math.sin(n*91.7+3.1)*43758.5453;return v-Math.floor(v);},soft=(x,p)=>{const i=Math.floor(x/p),t=x/p-i,u=t*t*(3-2*t);return hash(i+p*17)*(1-u)+hash(i+1+p*17)*u;};
    for(let x=0;x<W;x++){const start=4+20*soft(x,23)+12*soft(x,6)+7*soft(x,1.7);for(let y=0;y<LOOSE;y++)im.data[(y*W+x)*4+3]=255*(1-Math.max(0,Math.min(1,(y-start+7)/9)));}
    g.putImageData(im,0,0);topMask=m;
    return topMask;
  }
  // 판 전체에 깔리는 붉은 물이 판의 위아래 끝에서 자로 자른 듯 끝나지 않게 풀어 준다. 아래는 영웅 발밑까지 물이 남게 짧게
  const room=[false,false],around=(up,low)=>{room[0]=!!up;room[1]=!!low;}; // 판 위아래에 여백이 있는 화면(휴대폰)에서는 앱이 끝줄을 여백으로 이어 준다: 풀지 않는다
  function looseEnds(g){
    if(room[0]&&room[1])return;
    const doc=g.canvas?.ownerDocument,W=native().WIDTH,H=native().HEIGHT;if(!doc||!fringe(doc))return;
    g.save();g.globalAlpha=1;g.globalCompositeOperation='destination-out';if(!room[0])g.drawImage(topMask,0,-6,W,LOOSE);if(!room[1]){g.translate(0,H);g.scale(1,-1);g.drawImage(topMask,0,-8,W,30);}g.restore();
  }
  function looseTop(c,rec){ // 윗변을 붓털처럼 푼다. c 는 판 좌표(360 폭)
    const top=areaTop(rec),doc=c.canvas?.ownerDocument;if(!(top>24)||!doc||OPEN_TOP.has(rec.event.art.style))return false;
    if(!fringe(doc))return false;const low=rec.event.plan.theme==='single-heavy-root'?26:0; // 이 뿌리의 윗변은 보스 어깨 위까지 올라온다: 몸 뒤로 더 숨긴다
    c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=1;c.drawImage(topMask,0,top-1+low);c.fillStyle='#000';c.fillRect(0,0,native().WIDTH,Math.max(0,top-1+low));
    if(low){const q=c.createLinearGradient(0,top+low,0,top+low+72);q.addColorStop(0,'rgba(0,0,0,.94)');q.addColorStop(.5,'rgba(0,0,0,.5)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,top+low,native().WIDTH,72);} // 어깨 옆에 네모난 밑동이 떠 보였다(1-2 14차 심사): 보스의 먹구름 속에서 서서히 짙어지며 뻗어 나온다
    c.restore();return true;
  }
  /* 오려 낼 모양(판정 줄 + 붓털 같은 윗변)을 공격마다 한 번만 화면 크기로 구워 둔다. 작은 본을 매 프레임 늘여 오리는 값이 큰 공격 한 장의 절반이었다(12-31 렉) */
  const shape={image:null,event:null,k:0,rows:false,cut:false};
  function shapeMask(doc,rec,k,w,h,ink){
    if(shape.event===rec.event&&shape.k===k)return shape;
    ink.raw(1);
    try{ // 먹 변환을 끄고 구워야 가려진 데가 옅어지지 않는다
      const rows=rowMask(doc,rec.event.plan),m=shape.image||(shape.image=doc.createElement('canvas'));if(m.width!==w||m.height!==h){m.width=w;m.height=h;}
      const g=m.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);g.setTransform(k,0,0,k,0,0);g.imageSmoothingQuality='high';
      if(rows){g.save();project(g,rec);g.drawImage(rows,0,0);g.restore();}else{g.fillStyle='#000';g.fillRect(0,0,native().WIDTH,native().HEIGHT);}
      const cut=looseTop(g,rec);shape.rows=!!rows;shape.cut=!!rows||cut;shape.event=rec.event;shape.k=k;
    }finally{ink.raw(-1);}
    return shape;
  }
  let layerFor=null,layerTick=-1,layerK=0;
  const mayHurt=(e,tick)=>{const [warn,active]=e.plan.timing,age=tick-e.start;return age>=warn&&age<=warn+active;};
  function smooth(ctx,rec,whole,tick,kept){
    const doc=ctx.canvas?.ownerDocument,T=doc&&ctx.getTransform&&ctx.getTransform(),ink=globalThis.HapilInk,brush=globalThis.HapilInkBrush;
    if(!T||!(T.a>=1.4)||T.b||!ink?.on||!ink.raw||!brush?.ready?.()||!brush.pattern)return false;
    const W=native().WIDTH,H=native().HEIGHT,k=Math.min(2.2,T.a),w=Math.round(W*k),h=Math.round(H*k),e=rec.event;
    if(!layer)layer=doc.createElement('canvas');if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
    const c=layer.getContext('2d');if(!c)return false;
    // 판만 한 층을 새로 칠하는 값이 한 프레임에서 가장 컸다(12-31 렉): 한 틱 전에 칠한 것이면 그대로 한 번 더 얹는다. 맞는 동안에는 늘 새로 칠한다: 그림 칸이 넘어가는 틱에 빈 자리에서 맞았다(1-1, 3스테이지)
    const top=areaTop(rec),y0=top>24&&!OPEN_TOP.has(e.art.style)?Math.floor(top)-2:0; // 이 위는 어차피 붓털로 지운다: 칠하지도 얹지도 않는다
    const lay=()=>{ink.raw(1);ctx.save();try{ctx.drawImage(layer,0,y0*k,w,h-y0*k,0,y0,W,H-y0);}finally{ctx.restore();ink.raw(-1);}};
    if(layerFor===e&&tick>=layerTick&&tick-layerTick<=1&&layerK===k&&(tick===layerTick||!mayHurt(e,tick))){lay();kept();return true;}
    layerFor=null;layerTick=tick;layerK=k;
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,w,h);c.save();c.beginPath();c.rect(0,y0*k,w,h);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const mask=shapeMask(doc,rec,k,w,h,ink);
    c.save();c.setTransform(k,0,0,k,0,0);c.hapilSoftRows=mask.rows;try{whole(c);}finally{c.hapilSoftRows=false;c.restore();}
    ink.raw(1);c.save();
    try{
      c.setTransform(k,0,0,k,0,0);
      if(mask.cut){c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(mask.image,0,0);c.restore();}
      // 마른 붓결: 칠해진 자리에만. 원화보다 촘촘한 결이라 크게 늘린 먹도 가까이서 또렷하다
      c.globalCompositeOperation='source-atop';c.globalAlpha=.34;c.fillStyle=brush.pattern(c,'ink','grain')||'#1d1a20';c.fillRect(0,0,W,H);
      // 판 밖으로 이어지는 화면에서는 맨 끝줄을 바로 안쪽 줄로 바꾼다: 원화의 밝은 테가 끝줄에도 둘려 여백과의 이음매에 흰 줄이 섰다. 층 안에서 바꿔야 옅어진 먹이 끝줄에서 두 번 겹치지 않는다(1-1)
      if(room[1]){const two=Math.round(2*k);c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,h-two,w,two);c.drawImage(layer,0,h-Math.round(3*k),w,1,0,h-two,w,two);}
    }finally{c.restore();c.restore();ink.raw(-1);}
    lay();if(whole.done())layerFor=e;
    return true;
  }
  // Read-only projection of the first actual contact beat.
  function firstContactAt(s,x,y){
    const rec=encounters.get(s),e=rec?.event;
    return !!e&&contact(rec,s,x,y,e.start+e.plan.timing[0]);
  }
  // 이 틱에 꽂힌 큰 조각들(흔들림·소리용). 없으면 null
  function landed(s){
    const e=encounters.get(s)?.event;
    return e?.earlySource&&active(s)?earlyBundle().landed(e,s.tick):null;
  }
  // 보스가 몸으로 알리는 때: 다음 한 방까지(wait)·지난 한 방부터(gone) 몇 틱인가
  function cue(s){
    const e=encounters.get(s)?.event;if(!e||!active(s))return null;
    if(e.earlySource)return earlyBundle().cue(e,s.tick);
    const t=s.tick-e.start-e.plan.timing[0];return t<0?{wait:-t,gone:Infinity}:{wait:Infinity,gone:t};
  }
  function inspect(s){
    const r=encounters.get(s),p=r?.event?.plan,ph=phase(r,s);
    return r?{index:r.index,segment:r.seg,prep:r.settle,skipped:r.skipped.slice(),theme:p?.theme??null,phase:ph?.name??null,local:ph?.local??null,
      ...(r.openingStart===undefined?{}:{opening:{waiting:holding(s),elapsed:(r.openingEnd??s.tick)-r.openingStart,fallback:!!r.openingFallback}}),
      coverage:p?.cuts?p.coverage:null,maxClip:p&&!p.cuts?p.coverage:null,cuts:P.cutStatus(p,ph),safeLane:p?.safeLane??null,origin:p?.origin??null,timing:p?.timing??null}:null;
  }
  function fixtureAtlas(s,get){overrides.set(s,get);} // test-only injection, not a browser hook.
  const pieces=s=>!!encounters.get(s)?.event?.earlySource; // 낱낱의 조각으로 그리는 공격인가(앱이 여백을 잇는 법이 다르다)
  const api={around,pieces,slots,slotFor,preload,step,holding,pending,owes,left,active,hit,paint,hush,inspect,firstContactAt,touch,landed,cue};
  if(typeof module==='object'&&module.exports){api.fixtureAtlas=fixtureAtlas;}
  return Object.freeze(api);
});
