/* 합일 v37 · 전투 음향 연출.
 * 전투 규칙(core)을 읽기만 하고 절대 쓰지 않는다. 굵직한 순간은 원음 묶음(CLIPS, src/sfx-bank-v43.js)으로 울리고,
 * 묶음을 아직 못 받았거나 없는 곳에서는 같은 이름의 합성음(VOICE)이 대신 울린다(빗소리 적중음·장구·가야금은 따로 있는 짧은 원음).
 * 관찰(collect)과 합성(create)을 분리해 관찰 규칙은 브라우저 없이 검사한다. */
(function(root){
  'use strict';
  // gap: 같은 신호의 최소 간격(ms) · level: 마스터 이전 음량 · rank: 동시 발음이 많을 때 남길 우선순위
  var CUES={
    graze:{gap:48,level:.14,rank:1},
    item:{gap:70,level:.12,rank:0},
    bomb:{gap:400,level:.42,rank:5},
    bossHit:{gap:90,level:.1,rank:0},
    bossHitLow:{gap:90,level:.12,rank:1},
    kill:{gap:80,level:.22,rank:2},
    hurt:{gap:220,level:.5,rank:5},
    charge:{gap:420,level:.32,rank:4},
    bossCutin:{gap:1500,level:.32,rank:5},
    laserWarn:{gap:380,level:.2,rank:3},
    laserFire:{gap:260,level:.34,rank:4},
    skillMemory:{gap:200,level:.15,rank:3},
    skillDelay:{gap:200,level:.2,rank:3},
    skillCounter:{gap:160,level:.24,rank:3},
    skillEgo:{gap:400,level:.18,rank:3},
    phaseBreak:{gap:500,level:.4,rank:5},
    summon:{gap:500,level:.24,rank:3},
    seal:{gap:300,level:.3,rank:4},
    awakening:{gap:900,level:.34,rank:5},
    warning:{gap:1500,level:.26,rank:4},
    win:{gap:1500,level:.44,rank:5},
    lose:{gap:1500,level:.4,rank:5},
    heartbeat:{gap:700,level:.3,rank:2},
    countdown:{gap:400,level:.17,rank:2},
    countdownLast:{gap:400,level:.18,rank:3},
    // 시계 소리(사용자 11-18 "시계소리도 적절히 사용"): 시간을 다루는 패턴 이름·서하의 시간 기술·시공간 왜곡·막판 초읽기에만 쓴다. 배경음보다 크고 효과음 중에선 작게.
    groove:{gap:120,level:.15,rank:1},
    grooveAccent:{gap:120,level:.22,rank:2},
    clockTick:{gap:300,level:.15,rank:2},
    clockSlow:{gap:800,level:.2,rank:3},
    clockChime:{gap:900,level:.2,rank:3},
    // 위험마다 소리와 움직임을 짝짓는다(11-20 연출 검토): 솟는 먹물은 낮은 두드림(레이저의 상승 예고음과 구별), 대수문장 빗장의 금속음·풀림, 환도 세 박자, 스펠 첫 획.
    inkSwell:{gap:380,level:.26,rank:3},
    gateClang:{gap:300,level:.24,rank:3},
    boltRelease:{gap:200,level:.2,rank:3},
    hwandoThree:{gap:2000,level:.3,rank:4},
    brushStroke:{gap:400,level:.2,rank:2},
    // 채색·만개(12-30): 스칠 때마다 가야금이 한 음씩 올라가 색이 차는 만큼 가락이 높아진다. 만개 중 꽃잎은 잇달아 구르는 가락. 음은 늘 지금 배경음의 음계.
    hueGraze:{gap:62,level:.17,rank:2},
    hueUp:{gap:200,level:.26,rank:4},
    hueReady:{gap:600,level:.3,rank:5},
    hueBloom:{gap:600,level:.4,rank:5},
    huePetal:{gap:58,level:.17,rank:2},
    hueShield:{gap:300,level:.34,rank:5},
    hueDown:{gap:400,level:.2,rank:3},
    hueEnd:{gap:600,level:.22,rank:4},
    // 붓길 편대(12-31): 한 획을 다 잡으면 붓이 스치며 두 음이 오르고, 이어 잡을수록 높아진다. 글자를 다 쓰면 한 가락이 맺힌다.
    inkStroke:{gap:160,level:.24,rank:4},
    inkGlyph:{gap:600,level:.32,rank:5},
    // 영웅 공격 손맛(사용자 11-20 "기억사수 모든공격 롤제리 느낌", "서하 … 시간폭탄"): 짧은 고역 지지직·작은 째깍·낮은 터짐. 배경음보다 크되 적 위험음보다 작게, 귀 아픈 고음은 대역 필터로 깎는다.
    // 적중음(사용자 11-20): 빗소리 조각을 무작위로 번갈아 튼다. 오래 들어도 피곤하지 않게 간격을 두고 음량은 낮게(배경음보다 크되 적 위험음보다 작게).
    rainHitMemory:{gap:90,level:.1,rank:0},
    rainHitSeoha:{gap:110,level:.095,rank:0},
    sparkFire:{gap:110,level:.09,rank:1},
    sparkHit:{gap:90,level:.11,rank:1},
    tbStick:{gap:150,level:.12,rank:1},
    tbBoom:{gap:140,level:.17,rank:2},
    // 리듬 레이저: 음표가 켜지는 박에 장구(쿵 왼손·덕 오른손·덩 양손)와 가야금 다섯 음. 켜진 레이저를 알리는 소리라 목소리가 모자라도 버리지 않는다(rank 4).
    // 폰 스피커에서 다른 효과음에 묻히지 않는 크기(사용자 12-22 홍보 영상의 새 북소리 "북소리괜춘").
    noteKung:{gap:50,level:.38,rank:4},
    noteDeok:{gap:50,level:.46,rank:4},
    noteDung:{gap:50,level:.27,rank:4},
    notePluck0:{gap:50,level:.25,rank:4},
    notePluck1:{gap:50,level:.25,rank:4},
    notePluck2:{gap:50,level:.25,rank:4},
    notePluck3:{gap:50,level:.25,rank:4},
    notePluck4:{gap:50,level:.25,rank:4},
    // 큰 순간마다 제 소리를 준다(12-24): 덩어리가 부서짐·영웅이 쓰러짐·보스가 터지고 무너짐·서하의 시계탑 종·큰 무기·대포·목숨 얻음·화면 단추.
    crush:{gap:90,level:.26,rank:3},
    fallen:{gap:900,level:.5,rank:5},
    bossBurst:{gap:70,level:.26,rank:4},
    bossBloom:{gap:600,level:.4,rank:5},
    bossDown:{gap:1200,level:.44,rank:5},
    bombBell:{gap:400,level:.42,rank:5},
    weaponThrow:{gap:260,level:.3,rank:4},
    cannon:{gap:260,level:.34,rank:4},
    extend:{gap:300,level:.26,rank:5},
    uiTap:{gap:40,level:.12,rank:4},
    uiPage:{gap:90,level:.1,rank:4},
    uiStamp:{gap:200,level:.22,rank:5}
  };
  /* 원음으로 울리는 신호. 이름: [조각들(번갈아), 제한기 앞 크기(dB), 높낮이 흔들림].
   * 제한기는 짧게 치는 소리는 누르고 이어지는 소리는 키운다. 그래서 숫자를 감으로 정하지 않고, 실제로 울려 제한기 뒤에서 잰
   * 들리는 크기(K-가중 50ms)가 아래 차례가 되게 맞췄다. 배경음은 약 -25dB 다.
   *   보스 무너짐 -14.5 · 마지막 먹 불꽃 -15 · 필살기 -15.5 · 쓰러짐 -16 · 보스 등장 -17 · 피격 -17.5 · 패턴 격파 -19.5 · 광선 발사 -20.5 · 도장 -21.5
   *   부서짐·나팔 -22.5 · 예고(기 모음·광선·솟는 먹물·빗장) -24~-25 · 잔몹 -29.5 · 단추 -33 · 스침 -39 */
  var CLIPS={
    bossDown:[['bossDown'],-15.6,0],bomb:[['bomb'],-15.5,0],bombBell:[['bombBell'],-18.3,0],fallen:[['fallen'],-17.1,0],win:[['win'],-18.7,0],
    hurt:[['hurt'],-12.7,.02],bossCutin:[['reveal'],-17.1,0],lose:[['lose'],-20.3,0],phaseBreak:[['phase'],-24.3,0],cannon:[['cannon'],-21.6,.03],
    laserFire:[['laserFire'],-24.8,.03],seal:[['stamp'],-16.6,0],uiStamp:[['stamp'],-19.2,0],bossBurst:[['burst1','burst2'],-17.9,.05],bossBloom:[['bloom'],-15,0],crush:[['crush1','crush2'],-18.7,.05],
    weaponThrow:[['throw1','throw2'],-23.6,.04],warning:[['horn'],-26.6,0],charge:[['charge'],-28.2,.02],laserWarn:[['laserWarn'],-28.8,.02],
    gateClang:[['gate'],-19.6,.04],inkSwell:[['swell1','swell2'],-29.2,.05],summon:[['summon'],-29.7,.02],heartbeat:[['heart'],-27.7,0],
    kill:[['kill1','kill2','kill3'],-25.8,.05],grooveAccent:[['wood'],-22.3,0],groove:[['wood'],-27.3,0],brushStroke:[['page'],-34.9,.06],
    tbBoom:[['burst1','burst2'],-28.5,.06],uiTap:[['tap'],-26.6,.03],uiPage:[['page'],-37.9,.04],graze:[['flick'],-35.3,.12]
  };
  // 가야금 다섯 음(MIDI): 배경음 곡마다 음계가 다르다(boss 미, boss2 라, boss3·final 레 계면조. 도중 곡 field 라 계면조, field2 미 메나리, field3 레 경토리, field4 솔 평조)
  var STRINGS={field:[60,62,64,67,69],field2:[60,62,64,67,69],field3:[62,64,66,69,71],field4:[60,62,64,67,69],boss:[62,64,67,69,71],boss2:[62,64,67,69,72],boss3:[62,65,67,69,72],final:[62,65,67,69,72]};
  // 'phase' 이벤트는 다음 패턴·구간이 시작될 때 나오므로 격파음에 쓰지 않는다(격파는 아래 단계 전환으로 잡는다).
  var EVENT_CUES={hurt:'hurt',kill:'kill',summon:'summon',seal:'seal',release:'seal',awakening:'awakening',win:'win',lose:'lose'};
  var SKILL_CUES={memory:'skillMemory',delay:'skillDelay',counter:'skillCounter',ego:'skillEgo'};
  var STAGE_BOSS='boss',STAGE_WAVE='waves',STAGE_INTRO='bossIntro',STAGE_BREAK='transition';
  var FIELD_WIDTH=360,LOW_BOSS_HEALTH=.2,COUNTDOWN_SECONDS=10,HEARTBEAT_TICKS=66,MAX_TRACKED_LASERS=96;

  function newState(){return {runId:null,graze:0,hitUntil:0,action:'',stage:'',lasers:Object.create(null),laserCount:0,heartbeatAt:0,countdown:-1};}
  function pan(x){return typeof x==='number'&&isFinite(x)?Math.max(-1,Math.min(1,(x/FIELD_WIDTH-.5)*1.4)):0;}
  function adopt(state,world){
    var boss=world.boss;
    state.runId=world.runId;state.graze=world.graze||0;state.hitUntil=boss?boss.hitUntil||0:0;state.action=boss?boss.action||'':'';
    state.stage=world.stage;state.lasers=Object.create(null);state.laserCount=0;state.heartbeatAt=0;state.countdown=-1;
    var hazards=world.hazards||[];
    for(var i=0;i<hazards.length&&state.laserCount<MAX_TRACKED_LASERS;i++)if(hazards[i].kind==='laser'){state.lasers[hazards[i].id]=hazards[i].phase;state.laserCount++;}
  }
  /* 직전 관찰과 현재 world·이번 프레임 이벤트를 비교해 울릴 신호 목록을 돌려준다.
   * world와 events는 수정하지 않는다. 새 판·이어하기 직후 첫 관찰은 기준만 잡고 소리를 내지 않는다. */
  function collect(state,world,events){
    var cues=[];if(!world)return cues;
    if(state.runId!==world.runId){adopt(state,world);if(world.stage===STAGE_INTRO)cues.push({name:'warning',pan:0});return cues;}
    var i,boss=world.boss,player=world.player||{},bossPan=boss?pan(boss.x):0,playerPan=pan(player.x);
    for(i=0;events&&i<events.length;i++){
      var e=events[i],name=e.type==='skill'?SKILL_CUES[e.name]:EVENT_CUES[e.type];
      if(name)cues.push({name:name,pan:name==='hurt'||name.indexOf('skill')===0?playerPan:bossPan});
    }
    var graze=world.graze||0;if(graze>state.graze)cues.push({name:'graze',pan:playerPan,count:graze-state.graze});state.graze=graze;
    var hitUntil=boss?boss.hitUntil||0:0;
    if(boss&&hitUntil>state.hitUntil)cues.push({name:boss.maxHp>0&&boss.hp/boss.maxHp<=LOW_BOSS_HEALTH?'bossHitLow':'bossHit',pan:bossPan});
    state.hitUntil=hitUntil;
    var action=boss?boss.action||'':'';if(action==='charge'&&state.action!=='charge')cues.push({name:'charge',pan:bossPan});state.action=action;
    // 광선이 없는 대부분의 프레임에서는 추적표를 새로 만들지 않는다.
    var hazards=world.hazards||[],idle=!hazards.length&&!state.laserCount,live=idle?state.lasers:Object.create(null),liveCount=0,warned=0,fired=0,firePan=0;
    for(i=0;i<hazards.length;i++){
      var h=hazards[i];if(h.kind!=='laser'||liveCount>=MAX_TRACKED_LASERS)continue;
      var before=state.lasers[h.id];live[h.id]=h.phase;liveCount++;
      if(h.phase==='warning'&&before===undefined)warned++;
      else if(h.phase==='active'&&before!=='active'){fired++;firePan+=pan((h.x1+h.x2)/2);}
    }
    state.lasers=live;state.laserCount=liveCount;
    if(warned)cues.push({name:'laserWarn',pan:bossPan,count:warned});
    if(fired)cues.push({name:'laserFire',pan:firePan/fired,count:fired});
    if(world.stage!==state.stage&&world.stage===STAGE_INTRO)cues.push({name:'warning',pan:0});
    // 보스 패턴이 실제로 격파된 틱: boss → transition.
    if(state.stage===STAGE_BOSS&&world.stage===STAGE_BREAK)cues.push({name:'phaseBreak',pan:bossPan});
    state.stage=world.stage;
    var fighting=world.stage===STAGE_BOSS||world.stage===STAGE_WAVE;
    if(fighting&&player.hp===1&&player.maxHp>1){if(world.tick>=state.heartbeatAt){cues.push({name:'heartbeat',pan:0});state.heartbeatAt=world.tick+HEARTBEAT_TICKS;}}
    else state.heartbeatAt=0;
    var left=world.stage===STAGE_BOSS&&world.phaseTimeout>0?Math.ceil(world.phaseTimeout-world.phaseTime):-1;
    if(left>=1&&left<=COUNTDOWN_SECONDS&&left!==state.countdown&&state.countdown!==-1)cues.push({name:left<=3?'countdownLast':'countdown',pan:0});
    state.countdown=left>=1&&left<=COUNTDOWN_SECONDS+1?left:-1;
    return cues;
  }

  function create(options){
    options=options||{};
    var Ctor=options.AudioContext||root.AudioContext||root.webkitAudioContext;
    var clock=options.now||function(){return root.performance&&root.performance.now?root.performance.now():Date.now();};
    var ctx=null,master=null,noiseBuffer=null,enabled=true,suspended=false,volume=1,state=newState(),last=Object.create(null),voices=0,played=0,skipped=0,failed=false,active=[],background=!!(root.document&&root.document.hidden),pageAway=false,listening=false;
    var MAX_VOICES=28,MASTER_LEVEL=.55;
    var bank=root.HapilSfx||null,sheet=null,sheetAsked=false,sheetShift=0;

    function visibility(){background=!!(root.document&&root.document.hidden);applyLevel();if(background)stopVoices();}
    function pagehide(){pageAway=true;applyLevel();stopVoices();}
    function pageshow(){pageAway=false;visibility();}
    function listen(on){
      if(listening===on)return;listening=on;var action=on?'addEventListener':'removeEventListener';
      if(root.document&&root.document[action])root.document[action]('visibilitychange',visibility);
      if(root[action]){root[action]('pagehide',pagehide);root[action]('pageshow',pageshow);}
    }
    function ensure(){
      listen(true);
      if(ctx&&ctx.state==='closed'){ctx=null;master=null;noiseBuffer=null;}
      if(ctx||failed||!Ctor)return !!ctx;
      try{
        ctx=new Ctor();master=ctx.createGain();applyLevel();
        var limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=10;limiter.ratio.value=8;limiter.attack.value=.003;limiter.release.value=.18;
        master.connect(limiter);limiter.connect(ctx.destination);
        var length=Math.floor(ctx.sampleRate*.6),seed=0x2545f491;noiseBuffer=ctx.createBuffer(1,length,ctx.sampleRate);var data=noiseBuffer.getChannelData(0);
        for(var i=0;i<length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;data[i]=((seed>>>0)/2147483648)-1;}
      }catch(e){failed=true;ctx=null;master=null;}
      loadSheet();
      return !!ctx;
    }
    // 원음 묶음은 자리표 파일(src/sfx-bank-v43.js)이 받아서 풀어 준다. 못 받으면(오프라인·file://) 합성음으로 계속 간다.
    function loadSheet(){
      if(sheetAsked||!bank||!bank.load||!ctx||!ctx.decodeAudioData)return;
      sheetAsked=true;bank.load(ctx,function(buffer,shift){sheet=buffer;sheetShift=shift;});
    }
    function unlock(){if(!ensure())return false;if(ctx.state!=='running'&&ctx.resume){try{var p=ctx.resume();if(p&&p.catch)p.catch(function(){});}catch(e){}}return true;}
    function applyLevel(){if(master)master.gain.value=enabled&&!suspended&&!background&&!pageAway?MASTER_LEVEL*volume:0;}
    function disconnect(node){if(node&&node.disconnect)try{node.disconnect();}catch(e){}}
    function stopVoices(){
      active.slice().forEach(function(v){try{v.source.stop();}catch(e){}v.finish();});
    }
    function out(panValue){
      if(!panValue||!ctx.createStereoPanner)return master;
      var node=ctx.createStereoPanner();node.pan.value=panValue;node.connect(master);return node;
    }
    function envelope(gainNode,at,attack,hold,level){
      var g=gainNode.gain;g.setValueAtTime(.0001,at);g.exponentialRampToValueAtTime(Math.max(.0002,level),at+attack);g.exponentialRampToValueAtTime(.0001,at+attack+hold);
    }
    function finish(source,at,length,nodes,dest,offset){
      var done=false,entry={source:source,finish:cleanup,dest:dest},side=dest===band; // 곁길(장단)은 효과음 자리 수에 세지 않는다
      function cleanup(){
        if(done)return;done=true;var i=active.indexOf(entry);if(i>=0)active.splice(i,1);if(!side)voices=Math.max(0,voices-1);
        disconnect(source);nodes.forEach(disconnect);
        if(dest!==master&&!side&&!active.some(function(v){return v.dest===dest;}))disconnect(dest);
      }
      if(!side)voices++;active.push(entry);source.onended=cleanup;
      try{if(offset===undefined)source.start(at);else source.start(at,offset);source.stop(at+length+.03);}catch(e){cleanup();throw e;}
    }
    // 원음 조각 하나: db 는 귀에 들리는 크기(자리표의 배수가 조각마다 다른 원음 크기를 맞춰 준다).
    function clip(dest,name,db,rate,delay){
      var c=bank.at[name],s=ctx.createBufferSource(),g=ctx.createGain();rate=rate||1;s.buffer=sheet;s.playbackRate.value=rate;
      g.gain.value=c[2]*Math.pow(10,(db-bank.ref)/20)/MASTER_LEVEL;s.connect(g);g.connect(dest);
      finish(s,ctx.currentTime+(delay||0),c[1]/rate,[g],dest,Math.max(0,c[0]+sheetShift));
    }
    // 원음으로 울리는 신호: 조각을 번갈아 쓰고 높낮이를 조금씩 흔들어 같은 소리가 되풀이되는 느낌을 없앤다.
    var turn=Object.create(null),wobble=0;
    function clips(dest,name,rate,db){
      var c=CLIPS[name],k=turn[name]=((turn[name]||0)+1)%c[0].length;wobble=(wobble+2)%5;
      clip(dest,c[0][k],c[1]+(db||0),(rate||1)*(1+(wobble-2)*.5*c[2]));
    }
    // 잇달아 쓰러뜨리면 반음씩 올라간다(0.7초 안에 이어질 때, 다섯 번까지). 끊기면 처음 높이로.
    var chain=0,chainAt=-1e9,rollStep=0,rollAt=-1e9;
    function chained(){var now=clock();chain=now-chainAt<700?Math.min(5,chain+1):0;chainAt=now;return Math.pow(2,chain/12);}
    // 음정이 있는 한 음: from→to Hz로 미끄러지며 사라진다.
    function tone(dest,shape,from,to,length,level,delay,attack){
      var at=ctx.currentTime+(delay||0),o=ctx.createOscillator(),g=ctx.createGain();o.type=shape;
      o.frequency.setValueAtTime(from,at);if(to!==from)o.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+length);
      envelope(g,at,attack||.004,length,level);o.connect(g);g.connect(dest);finish(o,at,length,[g],dest);
    }
    // 걸러낸 잡음: 타격·폭발·바람 소리의 몸통.
    function noise(dest,filterType,from,to,q,length,level,delay,attack){
      var at=ctx.currentTime+(delay||0),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuffer;s.loop=true;
      f.type=filterType;f.Q.value=q;f.frequency.setValueAtTime(from,at);if(to!==from)f.frequency.exponentialRampToValueAtTime(Math.max(30,to),at+length);
      envelope(g,at,attack||.003,length,level);s.connect(f);f.connect(g);g.connect(dest);finish(s,at,length,[f,g],dest);
    }
    function bell(dest,base,length,level,delay){tone(dest,'sine',base,base,length,level,delay,.002);tone(dest,'sine',base*2.76,base*2.76,length*.55,level*.35,delay,.002);tone(dest,'sine',base*5.4,base*5.4,length*.3,level*.16,delay,.002);}
    // 빗방울 조각 한 번: 직전과 다른 조각, 음높이 ±6%·음량 ±15% 변화. 조각은 컨텍스트마다 한 번만 버퍼로 만든다.
    var rainBuf=Object.create(null),rainLast=Object.create(null),rainSeed=0x1f3d5b79;
    function rainHit(d,l,name,c){
      var bank=root.HapilRainHit;if(!bank||!ctx)return;var b=rainBuf[name];
      if(!b){var dec=bank.decode(name);if(!dec)return;b=rainBuf[name]={dec:dec,buf:ctx.createBuffer(1,dec.samples.length,dec.rate)};b.buf.getChannelData(0).set(dec.samples);}
      rainSeed^=rainSeed<<13;rainSeed^=rainSeed>>>17;rainSeed^=rainSeed<<5;var r=(rainSeed>>>0)/4294967296;
      var n=b.dec.count,k=Math.floor(r*n),prev=rainLast[name];if(k===prev)k=(k+1)%n;rainLast[name]=k;
      rainSeed^=rainSeed<<13;rainSeed^=rainSeed>>>17;rainSeed^=rainSeed<<5;var r2=(rainSeed>>>0)/4294967296;
      var at=ctx.currentTime,src=ctx.createBufferSource(),g=ctx.createGain(),len=b.dec.len/b.dec.rate;
      src.buffer=b.buf;src.playbackRate.value=.94+r2*.12;g.gain.value=l*(.85+((rainSeed>>>8)&255)/255*.3)*((c&&c.power)||1);
      src.connect(g);g.connect(d);
      var done=false,entry={source:src,dest:d,finish:rainDone};
      function rainDone(){if(done)return;done=true;var i=active.indexOf(entry);if(i>=0)active.splice(i,1);voices=Math.max(0,voices-1);disconnect(src);disconnect(g);if(d!==master&&!active.some(function(v){return v.dest===d;}))disconnect(d);}
      voices++;active.push(entry);src.onended=rainDone;
      try{src.start(at,k*b.dec.len/b.dec.rate,len/src.playbackRate.value+.01);}catch(e){rainDone();throw e;}
    }
    // 원음 신호에 딸린 덧소리. 여기 없는 이름은 조각만 울린다.
    var CLIP_VOICE={
      kill:function(d){clips(d,'kill',chained());},
      hurt:function(d){clips(d,'hurt');},
      bombBell:function(d,l){clips(d,'bombBell');[.3,.44,.56,.66].forEach(function(at,i){clockTick(d,l*.5,1+i*.06,at);});}, // 종이 울린 뒤 앞서 달려가는 째깍
      laserFire:function(d,l,c){clips(d,'laserFire',1,Math.min(2,((c.count||1)-1)*.4));},
      // 보스가 터져 나갈 때 먹 불꽃 하나마다 장구 채편을 한 번씩, 한 음씩 높여 친다(타닥닥 몰아치는 북). 마지막 큰 불꽃은 두 가죽을 함께 친다.
      bossBurst:function(d,l){clips(d,'bossBurst');var now=clock();rollStep=now-rollAt<400?Math.min(6,rollStep+1):0;rollAt=now;janggu(d,'deok',l*1.2,Math.pow(2,rollStep/12));},
      // 시간폭탄: 보스 먹 불꽃 조각을 짧고 높게 틀어 작은 터짐으로 쓰고, 째깍 하나를 잇는다. 합성음보다 목소리도 적게 쓴다.
      tbBoom:function(d,l){clips(d,'tbBoom',1.2);clockTick(d,l*.5,.9,.06);},
      bossBloom:function(d,l){clips(d,'bossBloom');janggu(d,'kung',l*.8);janggu(d,'deok',l*.9);}
    };
    var jitter=0;function vary(){jitter=(jitter+1)%5;return 1+(jitter-2)*.035;}

    var VOICE={
      // 스치기·아이템은 작고 부드럽게: 귀를 찌르는 고음을 빼고 음높이만 조금씩 바꾼다.
      graze:function(d,l,c){var v=vary(),more=Math.min(3,c.count||1);tone(d,'sine',1500*v,2100*v,.045,l*(.8+more*.1));},
      // 줍기: 가야금 한 음. 잇달아 주우면 지금 배경음 음계를 한 칸씩 올라간다.
      item:function(d,l){if(!root.HapilJanggu){var v=vary();tone(d,'sine',1050*v,1400*v,.05,l);return;}pickUp(d,l);},
      bomb:function(d,l){noise(d,'lowpass',5200,140,.7,.8,l);tone(d,'sine',150,36,.8,l);tone(d,'triangle',660,220,.3,l*.3);},
      bossHit:function(d,l){noise(d,'bandpass',1900*vary(),1400,2.2,.035,l);},
      bossHitLow:function(d,l){var v=vary();noise(d,'bandpass',2600*v,2000,3,.035,l);tone(d,'triangle',1100*v,1040,.03,l*.3);},
      kill:function(d,l){noise(d,'lowpass',3800,240,.7,.24,l);tone(d,'sine',190*vary(),48,.26,l*.9);noise(d,'highpass',5200,7000,.5,.07,l*.3);},
      // 피격: 낮고 둔탁하게(사용자 11-15 "맞았을때 랑 탄없앨때 … 비슷해서 헷갈림"). 높은 쓸림을 빼고 몸통을 치는 쿵 + 거친 떨림.
      hurt:function(d,l){tone(d,'sine',150,40,.42,l);tone(d,'square',96,58,.16,l*.32);tone(d,'sawtooth',233,110,.22,l*.22,.02);noise(d,'lowpass',700,90,1.2,.3,l*.9);},
      charge:function(d,l){noise(d,'bandpass',300,2400,5,.38,l,0,.2);tone(d,'sine',150,420,.36,l*.4,0,.18);},
      // 메인보스 컷인: 짧은 상승 바람 뒤 낮은 타격·금속 잔향. 예약음도 기존 정지/음소거 경로로 정리한다.
      bossCutin:function(d,l){
        noise(d,'bandpass',260,2800,3,.36,l*.55,0,.2);
        tone(d,'sawtooth',82,164,.34,l*.22,0,.18);
        tone(d,'triangle',160,62,.45,l*.6,.30,.004);
        bell(d,294,.60,l*.40,.30);
      },
      laserWarn:function(d,l,c){var more=Math.min(2,(c.count||1)/3);tone(d,'sawtooth',220,660,.5,l*.32,0,.3);tone(d,'sine',440,1320,.5,l*(.6+more*.15),0,.3);tone(d,'square',1320,1320,.05,l*.3,.5);},
      laserFire:function(d,l,c){var more=Math.min(1.4,1+(c.count||1)*.06);noise(d,'lowpass',6500,300,1.2,.6,l*.8*more);tone(d,'sawtooth',98,60,.7,l*.5);tone(d,'sawtooth',99.4,61,.7,l*.4);tone(d,'sine',1900,380,.22,l*.4);},
      skillMemory:function(d,l){[523,659,784].forEach(function(f,i){tone(d,'triangle',f,f,.14,l*.8,i*.045);tone(d,'sine',f*2,f*2,.1,l*.3,i*.045);});},
      skillDelay:function(d,l){tone(d,'sine',620,310,.3,l,0,.05);tone(d,'sine',930,465,.3,l*.4,0,.05);noise(d,'bandpass',900,300,6,.3,l*.5,0,.1);},
      skillCounter:function(d,l){bell(d,1320,.34,l);tone(d,'square',2640,1980,.05,l*.25);noise(d,'highpass',6000,8000,.5,.05,l*.5);},
      skillEgo:function(d,l){[196,294,392,587].forEach(function(f,i){tone(d,'sawtooth',f*.5,f,.6,l*.28,i*.03,.25);tone(d,'sine',f,f*1.5,.7,l*.5,i*.03,.3);});noise(d,'highpass',2500,9000,.6,.6,l*.3,0,.4);},
      // 탄 지우기(패턴 깨기): 맑고 높게, 먹이 흩어지듯 위로 쓸리는 소리와 올라가는 종소리. 낮은 쿵은 피격에만.
      phaseBreak:function(d,l){noise(d,'highpass',2400,9500,.5,.7,l*.55);[1047,1319,1568,2093,2637].forEach(function(f,i){tone(d,'sine',f,f,.6,l*.22,i*.05,.003);tone(d,'triangle',f*2,f*2,.25,l*.06,i*.05,.003);});noise(d,'bandpass',6000,3000,3,.5,l*.25,.05);},
      summon:function(d,l){tone(d,'sawtooth',82,164,.5,l*.5,0,.2);noise(d,'bandpass',500,1600,4,.5,l*.6,0,.25);bell(d,392,.5,l*.5,.15);},
      seal:function(d,l){bell(d,587,.8,l);bell(d,880,.7,l*.6,.09);},
      awakening:function(d,l){[147,220,294,440,587,880].forEach(function(f,i){tone(d,'sine',f,f,1.4,l*.4,i*.07,.2);});noise(d,'highpass',1500,10000,.5,1.3,l*.35,0,.8);tone(d,'sine',60,60,1.2,l*.7,0,.1);},
      warning:function(d,l){for(var i=0;i<3;i++){tone(d,'square',233,233,.2,l*.35,i*.36,.01);tone(d,'sawtooth',116.5,110,.26,l*.6,i*.36,.01);}noise(d,'lowpass',400,120,1,1.1,l*.4,0,.3);},
      win:function(d,l){noise(d,'lowpass',8000,120,.6,1.3,l*.9);tone(d,'sine',110,30,1.2,l);[392,494,587,784,988].forEach(function(f,i){bell(d,f,1.1,l*.3,.35+i*.11);});},
      lose:function(d,l){[392,349,294,196].forEach(function(f,i){tone(d,'triangle',f,f*.97,.5,l*.5,i*.2,.02);});tone(d,'sine',98,49,1.2,l*.6,.1,.05);},
      heartbeat:function(d,l){tone(d,'triangle',150,90,.14,l);tone(d,'sine',70,42,.14,l*.7);tone(d,'triangle',132,80,.16,l*.8,.19);tone(d,'sine',62,38,.16,l*.55,.19);}, // 휴대폰 스피커는 저역을 못 내므로 삼각파 배음을 겹친다
      
      // 초읽기: 날카로운 전자음 대신 시계의 째깍(높은 틱)·깍(낮은 톡). 마지막 3초는 한 박자 더 단단하게.
      countdown:function(d,l){clockTick(d,l,1);},
      countdownLast:function(d,l){clockTick(d,l*1.15,1);tone(d,'sine',1175,1175,.1,l*.5,.02);},
      // 8박 장단의 박(레이백 특수 페이즈): 나무 박 소리. 센박은 한 음 낮고 길게.
      groove:function(d,l){tone(d,'triangle',520,360,.07,l,0,.004);noise(d,'bandpass',1800,900,3,.05,l*.3,0,.01);},
      grooveAccent:function(d,l){tone(d,'triangle',330,200,.14,l,0,.004);tone(d,'sine',165,110,.16,l*.6,0,.004);noise(d,'bandpass',1400,700,3,.06,l*.3,0,.01);},
      clockTick:function(d,l){clockTick(d,l,1);clockTick(d,l*.8,.78,.5);},
      // 시공간 왜곡·둔화장: 째깍 간격이 점점 벌어지고 음이 내려앉는다(태엽 풀림).
      clockSlow:function(d,l){[0,.09,.22,.42,.7].forEach(function(at,i){clockTick(d,l*(1-i*.12),1-i*.1,at);});tone(d,'sine',330,110,.9,l*.5,0,.05);noise(d,'lowpass',900,200,1,.7,l*.12,0,.1);},
      // 서하의 시간 기술: 맑은 종 한 번과 앞서 달려가는 째깍 셋.
      // 솟는 먹물: 바닥이 부풀 때 낮은 북 두드림 둘(쿵-둥). 피격음(낮은 쿵+떨림)보다 짧고 부드럽게, 쓸림 없음.
      inkSwell:function(d,l){tone(d,'sine',96,58,.2,l,0,.01);tone(d,'triangle',150,96,.12,l*.45,0,.01);tone(d,'sine',84,52,.22,l*.8,.17,.01);noise(d,'lowpass',420,140,1,.18,l*.35,0,.02);},
      // 빗장이 걸릴 때: 짧은 쇠 부딪힘(비조화 배음)과 묵직한 몸통.
      gateClang:function(d,l){bell(d,233,.42,l*.7);tone(d,'square',466,440,.05,l*.25);tone(d,'sine',1287,1287,.25,l*.22,0,.002);noise(d,'bandpass',3200,2200,4,.06,l*.6,0,.002);tone(d,'triangle',110,80,.18,l*.5);},
      // 빗장이 풀릴 때: 쇠가 미끄러지는 짧은 쓸림 뒤 가벼운 걸쇠 소리.
      boltRelease:function(d,l){noise(d,'bandpass',900,2600,6,.12,l*.6,0,.03);tone(d,'triangle',880,980,.04,l*.4,.12,.002);noise(d,'highpass',4000,5000,1,.03,l*.3,.12,.002);},
      // 환도가 세 번 울린다(46장 코어 회복 → 56장 세쌍둥이의 기록에서 같은 세 박자).
      hwandoThree:function(d,l){[0,.42,.84].forEach(function(at,i){bell(d,i===2?659:587,1.1-i*.1,l*(i===2?1:.8),at);tone(d,'sine',1760,1760,.5,l*.12,at+.01,.002);});},
      // 스펠 첫 획: 붓이 한지를 쓸고 지나가는 짧은 쓸림.
      brushStroke:function(d,l){noise(d,'bandpass',1500,500,1.6,.26,l,0,.04);noise(d,'highpass',5000,3000,.7,.12,l*.35,0,.01);},
      rainHitMemory:function(d,l,c){rainHit(d,l,'memory',c);},
      rainHitSeoha:function(d,l,c){rainHit(d,l,'seoha',c);},
      sparkFire:function(d,l){var v=vary();noise(d,'bandpass',3200*v,2400*v,4,.04,l,0,.002);noise(d,'bandpass',2200*v,1600,5,.03,l*.6,.035,.002);tone(d,'square',740*v,520*v,.03,l*.18);},
      sparkHit:function(d,l){var v=vary();noise(d,'bandpass',2600*v,1500,3,.05,l,0,.001);noise(d,'bandpass',3400*v,2000,4,.025,l*.5,.04,.001);tone(d,'triangle',300*v,180,.06,l*.4);},
      tbStick:function(d,l){clockTick(d,l,1.1);},
      tbBoom:function(d,l){noise(d,'lowpass',2400,180,.8,.22,l);tone(d,'sine',170,60,.24,l*.8);bell(d,1046,.25,l*.25,.02);clockTick(d,l*.5,.9,.06);},
      noteKung:function(d,l){janggu(d,'kung',l);},
      noteDeok:function(d,l){janggu(d,'deok',l);},
      noteDung:function(d,l){janggu(d,'kung',l);janggu(d,'deok',l*.93);}, // 양손: 두 가죽을 함께
      notePluck0:function(d,l){string(d,l,0);},notePluck1:function(d,l){string(d,l,1);},notePluck2:function(d,l){string(d,l,2);},notePluck3:function(d,l){string(d,l,3);},notePluck4:function(d,l){string(d,l,4);},
      clockChime:function(d,l){bell(d,880,.9,l*.55,0);[.12,.24,.36].forEach(function(at,i){clockTick(d,l*.8,1+i*.06,at);});}
    };
    // 목숨·필살기 얻음: 가야금 다섯 음을 빠르게 올리고 옥타브 위에서 맺는다.
    VOICE.extend=function(d,l){if(!root.HapilJanggu){VOICE.seal(d,l);return;}for(var i=0;i<6;i++)pluck(d,l*(i===5?1:.7),i,i*.075);};
    // 원음을 못 받았을 때 대신 울릴 합성음.
    VOICE.crush=VOICE.kill;VOICE.fallen=VOICE.hurt;VOICE.bossBurst=VOICE.kill;VOICE.bossBloom=function(d,l){VOICE.bomb(d,l);VOICE.crush(d,l*.6);};VOICE.bossDown=function(d,l){VOICE.bomb(d,l);bell(d,147,1.6,l*.6);};
    VOICE.bombBell=function(d,l){VOICE.bomb(d,l*.8);VOICE.clockChime(d,l*.6);};VOICE.weaponThrow=VOICE.cannon=VOICE.laserFire;
    VOICE.uiTap=function(d,l){tone(d,'triangle',520,360,.05,l,0,.002);};VOICE.uiPage=VOICE.brushStroke;VOICE.uiStamp=VOICE.seal;
    var pickAt=-1e9,pickStep=0;
    function pickUp(d,l){var now=clock();pickStep=now-pickAt<450?Math.min(9,pickStep+1):0;pickAt=now;pluck(d,l*.9,pickStep,0,.22);}
    // 가야금 한 음(지금 음계의 i 번째, 다섯을 넘으면 한 옥타브 위). hold 를 주면 그만큼만 울리고 거둔다.
    function pluck(d,l,i,delay,hold){
      var m=strings[i%5]+12*Math.floor(i/5),base=m<68?64:70,name='string'+base,b=jangguBuf[name],bank=root.HapilJanggu,rate=Math.pow(2,(m-base)/12);
      if(!bank){var f=440*Math.pow(2,(m-69)/12);tone(d,'triangle',f,f,Math.min(hold||.6,.6),l*.5,delay,.003);return;} // 가야금 원음을 못 받았으면 합성음으로
      if(!b){var dec=bank.decode(name);b=jangguBuf[name]=ctx.createBuffer(1,dec.samples.length,dec.rate);b.getChannelData(0).set(dec.samples);}
      var s=ctx.createBufferSource(),g=ctx.createGain(),at=ctx.currentTime+(delay||0),length=Math.min(hold||9,b.length/b.sampleRate/rate);s.buffer=b;s.playbackRate.value=rate;
      g.gain.setValueAtTime(l,at);if(hold){g.gain.setValueAtTime(l,at+length*.3);g.gain.exponentialRampToValueAtTime(.0001,at+length);}
      s.connect(g);g.connect(d);finish(s,at,length,[g],d);
    }
    // 채색·만개의 가락(가야금 원음). step 은 엔진의 색(0~9)이나 꽃잎 수
    VOICE.hueGraze=function(d,l,c){pluck(d,l*(.8+Math.min(3,c.count||1)*.1),Math.max(0,Math.min(9,c.step||0)),0,.34);};
    VOICE.huePetal=function(d,l,c){var k=(c.step||0)%16;pluck(d,l,k<9?k:16-k,0,.2);};
    VOICE.hueUp=function(d,l,c){var b=Math.max(0,Math.min(3,(c.step||1)-1));[0,2,4].forEach(function(n,i){pluck(d,l*(.8+i*.12),b+n,i*.07,.6);});janggu(d,'deok',l*1.1,1+b*.06);};
    VOICE.hueReady=function(d,l){[0,1,2,3,4,5,7,9].forEach(function(n,i){pluck(d,l*(.62+i*.06),n,i*.055,i===7?1.6:.5);});bell(d,1174.7,1.4,l*.26,.42);janggu(d,'deok',l*.9);};
    VOICE.hueBloom=function(d,l){janggu(d,'kung',l*.9);janggu(d,'deok',l*1.05);[9,7,5,4,2,4,5,7,9].forEach(function(n,i){pluck(d,l*(.42+(i>4?.07*(i-4):.04*(4-i))),n,.03+i*.045,i===8?1.8:.45);});noise(d,'bandpass',500,3200,.7,.5,l*.34,0,.09);bell(d,587.3,1.6,l*.3,.05);};
    VOICE.inkStroke=function(d,l,c){var b=Math.max(0,Math.min(6,(c.step||1)-1));noise(d,'bandpass',900,2600,.8,.2,l*.4,0,.03);pluck(d,l*.8,b,.02,.5);pluck(d,l,b+2,.1,.9);janggu(d,'deok',l*.7);};
    VOICE.inkGlyph=function(d,l){janggu(d,'kung',l*.8);[0,2,4,5,7,9].forEach(function(n,i){pluck(d,l*(.6+i*.07),n,i*.075,i===5?1.7:.55);});bell(d,587.3,1.3,l*.24,.42);janggu(d,'deok',l*.9,1.05);};
    VOICE.hueShield=function(d,l){bell(d,880,.9,l*.6);noise(d,'highpass',2400,5200,.8,.22,l*.3,0,.004);[9,7,9].forEach(function(n,i){pluck(d,l*.5,n,i*.05,.4);});};
    VOICE.hueDown=function(d,l){[3,1,0].forEach(function(n,i){pluck(d,l*(.8-i*.15),n,i*.09,.5);});};
    VOICE.hueEnd=function(d,l){[7,5,4,2].forEach(function(n,i){pluck(d,l*(.8-i*.12),n,i*.1,.7);});};
    // 장구·가야금 원음 은행(src/janggu-bank-v43.js). 버퍼는 이름마다 한 번만 만든다.
    var jangguBuf=Object.create(null);
    function janggu(d,name,l,rate){
      var bank=root.HapilJanggu,b=jangguBuf[name];if(!bank)return;rate=rate||1;
      if(!b){var dec=bank.decode(name);b=jangguBuf[name]=ctx.createBuffer(1,dec.samples.length,dec.rate);b.getChannelData(0).set(dec.samples);}
      var s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=l;s.connect(g);g.connect(d);finish(s,ctx.currentTime,b.length/b.sampleRate/rate,[g],d);
    }
    // 가야금 한 음 + 받쳐 주는 여린 쿵. 음은 지금 배경음의 음계에서 고른다(반음으로 부딪치지 않게).
    var strings=STRINGS.boss;
    function string(d,l,i){var m=strings[i],base=m<68?64:70;janggu(d,'string'+base,l,Math.pow(2,(m-base)/12));janggu(d,'kung',l*.45);}
    /* 장단(src/arcade-band-v43.js): 배경음 위에 얹는 북·가야금. 효과음 자리(MAX_VOICES)와 제한기를 거치지 않는 곁길이라 효과음을 밀어내거나 누르지 않는다. */
    var band=null;
    function stroke(name,level,delay,pitch){
      if(suspended||background||pageAway||!root.HapilJanggu||!(level>0)||!ensure()||ctx.state!=='running')return false;
      if(!band||band.context!==ctx){band=ctx.createGain();band.gain.value=1;band.connect(ctx.destination);}
      var rate=pitch||1,held=0;
      if(name==='string'){var m=strings[pitch%5]+12*Math.floor(pitch/5),base=m<68?64:70;name='string'+base;rate=Math.pow(2,(m-base)/12);held=.5;}
      var b=jangguBuf[name];if(!b){var dec=root.HapilJanggu.decode(name);b=jangguBuf[name]=ctx.createBuffer(1,dec.samples.length,dec.rate);b.getChannelData(0).set(dec.samples);}
      var s=ctx.createBufferSource(),g=ctx.createGain(),at=ctx.currentTime+(delay||0),length=b.length/b.sampleRate/rate;if(held)length=Math.min(length,held);
      s.buffer=b;s.playbackRate.value=rate;g.gain.setValueAtTime(level,at);if(held){g.gain.setValueAtTime(level,at+length*.4);g.gain.exponentialRampToValueAtTime(.0001,at+length);}
      s.connect(g);g.connect(band);finish(s,at,length,[g],band);
      return true;
    }
    function clockTick(d,l,pitch,delay){delay=delay||0;noise(d,'bandpass',2600*pitch,1800*pitch,5,.022,l*.8,delay,.001);tone(d,'sine',1900*pitch,1500*pitch,.035,l*.6,delay,.001);if(pitch===1&&!delay||pitch>1)noise(d,'bandpass',900,600,3,.03,l*.35,delay,.001);}
    function play(cue){
      var spec=CUES[cue.name],voice=VOICE[cue.name];if(!spec||!voice||!enabled||suspended||background||pageAway||volume===0||!ctx||ctx.state!=='running')return false;
      var now=clock();if(now-(last[cue.name]===undefined?-1e9:last[cue.name])<spec.gap){skipped++;return false;}
      if(voices>=MAX_VOICES&&spec.rank<4){skipped++;return false;}
      last[cue.name]=now;
      try{if(sheet&&CLIPS[cue.name]){var own=CLIP_VOICE[cue.name];if(own)own(out(cue.pan),spec.level,cue);else clips(out(cue.pan),cue.name);}else voice(out(cue.pan),spec.level,cue);played++;return true;}catch(e){if(root.__AUDIO_DEBUG)console.error(e);return false;}
    }
    function observe(world,events){
      var cues=collect(state,world,events);if(!enabled||!ctx)return cues;
      for(var i=0;i<cues.length;i++)play(cues[i]);return cues;
    }
    return {
      unlock:unlock,observe:observe,play:function(name,panValue,step){return play({name:name,pan:panValue||0,step:step});},
      tune:function(track){strings=STRINGS[track]||STRINGS.boss;},stroke:stroke,
      setEnabled:function(on){enabled=!!on;applyLevel();if(!enabled)stopVoices();},
      setVolume:function(value){var n=Number(value);if(isFinite(n))volume=Math.max(0,Math.min(1,n));applyLevel();if(volume===0)stopVoices();},
      suspend:function(on){suspended=!!on;applyLevel();if(suspended)stopVoices();},
      reset:function(){state=newState();last=Object.create(null);stopVoices();},
      dispose:function(){listen(false);stopVoices();if(ctx&&ctx.close){try{var p=ctx.close();if(p&&p.catch)p.catch(function(){});}catch(e){}}ctx=null;master=null;band=null;noiseBuffer=null;last=Object.create(null);},
      stats:function(){return {available:!!Ctor&&!failed,running:!!ctx&&ctx.state==='running',enabled:enabled,suspended:suspended,volume:volume,voices:voices,played:played,skipped:skipped,cues:Object.keys(CUES).length,clips:!!sheet};}
    };
  }
  var api={revision:37,CUES:CUES,CLIPS:CLIPS,newState:newState,collect:collect,create:create};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HapilAudio=api;
})(typeof window!=='undefined'?window:globalThis);
