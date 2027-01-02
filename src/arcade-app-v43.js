/* 합일 v43 · 원큐 여정(ARCADE 탄막) — 화면·입력·소리·저장.
 * 시뮬레이션은 arcade-v43.js가 맡고, 여기서는 그 상태를 읽어 그리기만 한다.
 * 글은 스테이지 이름 한 줄과 패턴 이름 한 줄만 띄운다(메뉴 버튼 글은 예외).
 * 저장: localStorage 'hapil-arcade-save-v43' = Progress 객체(JSON). 읽을 때 Progress.sanitize, 스테이지를 깰 때마다 Progress.record.
 * 그림: 스테이지에 들어설 때 그 스테이지 그림만 받고(loadStage) 지난 스테이지 그림은 버린다(releaseStage). 그림이 없으면 색·도형으로 그린다. */
(function(global){
  'use strict';
  var Mobile=global.HapilMobile||null; // 모바일 출시 도우미(오류·플레이 기록, 중간 저장, 기기 진단). 없어도 게임은 돈다.
  var Arcade=global.HapilArcade,Progress=Arcade.Progress,W=Arcade.WIDTH,H=Arcade.HEIGHT,TAU=Math.PI*2;
  var Phase2=global.HapilPhase2Native||null,V44R=global.HapilBossRenderV44||null,VioletCut=global.HapilVioletDashV44||null,SwampHands=global.HapilSwampHandsV44||null,ChaserPursuit=global.HapilChaserPursuitV44||null;
  var $=function(id){return document.getElementById(id);};
  var canvas=$('arcade-canvas'),ctx=canvas.getContext('2d',{alpha:false}); // 불투명 판: 휴대폰 합성기가 캔버스 층을 뒤 배경과 섞지 않아도 된다(모바일 최적화 11-21). 매 프레임 배경이 판 전체를 칠한다
  var HeroVisibility=global.HapilHeroVisibility||null,heroOpacity=1;
  var Cues=global.HapilCues||null; // 보스 행동과 회피를 잇는 연출: 뿌리 축·접시·빗장·몹 쏘기 예고·한지 비움(src/arcade-cues-v43.js)
  var GlyphInk=global.HapilInkGlyph||null,glyphView={part:0,scale:1,lite:false}; // 붓길 편대 그림(src/ink-glyph-v43.js)
  var Hue=global.HapilInkHue||null; // 채색·만개 그림(src/ink-hue-v43.js)
  var Scroll=global.HapilScroll||null; // 한 폭의 그림·화첩(src/arcade-scroll-v43.js)
  var Living=global.HapilLivingInk||null; // 몸을 휘고 먹을 흘리는 GPU 층(src/arcade-living-ink-v43.js)
  var Finale=global.HapilFinale||null; // 보스의 마지막 순간(src/ink-finale-v43.js)
  var Pop=global.HapilPop||null; // 잡몹이 터지는 순간(src/ink-pop-v43.js)
  var Impact=global.HapilImpact||null,kickAt={x:0,y:0}; // 손맛(src/arcade-impact-v43.js): 순간 멈춤·느린 화면·밀림·다가가기·진동
  var Brush=global.HapilInkBrush||null; // 붓 도구(src/ink-brush-v43.js): 예고·판정 도형을 붓 자국으로 칠한다
  var Rhythm=global.HapilLaserRhythm||null; // 리듬 레이저: 음표 줄·내려오는 음표머리·장단 점·북과 가야금 소리(src/arcade-laser-rhythm-v43.js)
  var Spirit=global.HapilSpirit||null; // 동방식 표시층: 수집선·보스 위치 표식·봉인 보너스·받은 값(src/arcade-spirit-v43.js)
  if(Spirit&&Spirit.useSound)Spirit.useSound(play); // 잭팟 하트가 영웅에게 들어올 때마다 줍는 소리(함수 선언이라 여기서 이미 쓸 수 있다)
  var SAVE_KEY='hapil-arcade-save-v43',BEST_KEY='hapil-arcade-best-v43',BESTS_KEY='hapil-arcade-bests-v43',SETTINGS_KEY='hapil-arcade-settings-v43',QUALITY_KEY='hapil-arcade-quality-v43'; // QUALITY_KEY: 'auto-lite'·'auto-scale'(이 기기에서 스스로 낮춘 화질) 또는 'user'(가벼운 화면을 직접 고름)
  // 탄 색 여섯 가지(시뮬레이션의 색 번호 0·2·4·5·6·8). 속은 단색, 테두리는 밝게.
  var COLORS={0:'#ff3b4e',2:'#a45cff',4:'#2fd0ff',5:'#3fdc82',6:'#ffd23e',8:'#e9e9ff'};
  // Field heights are measured in logical game pixels on both desktop and mobile.
  var BOSS_HEIGHT={violet:136,balrog:248,mask:136,lucifer:148,asmodeus:132,pride:142,controller:142,
    goblin:128,insomnia:148,arbelia:132,siren:148,chief:148,executor:148,rian:132,cultist:148};
  var ITEM_DRAW=17,TALL_ACTOR=144,MID_HEIGHT=108;
  var PROP_GLOW={'sword-violet':2,cleaver:5,'sword-balrog':0,obelisk:2,spire:4,'twin-blade':8,crescent:4,tissue:6,money:6,heel:0,feather:8,hexagram:6,gear:4};
  var ART_DIR='media/arcade-v43/';
  var SERIF='"Noto Serif KR","Nanum Myeongjo","Apple SD Gothic Neo",serif',SANS='system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var SLOW_FRAME_MS=21,VERY_SLOW_FRAME_MS=28,STALL_FRAME_MS=250,IDLE_REDRAW_S=.1,MAX_PARTICLES=320,FINGER_LIFT=64,TOAST_SECONDS=2.9,TOAST_IN=.27,TOAST_OUT=.45,TOAST_READ=1.5;
  var SHAPE_RICE=3,SHAPE_BUBBLE=4,SHAPE_PROP=Arcade.SHAPE_PROP;
  var I18n=global.HapilI18n||{t:function(k){return k;},apply:function(){}},T=I18n.t;
  // Only translate at the point of display. Spell records and stage IDs use their canonical keys.
  function localText(source,params){
    if(I18n.text)return I18n.text(source,params);
    return params?String(source).replace(/\{(\w+)\}/g,function(key,k){return params[k]===undefined?key:params[k];}):source;
  }
  function stockLevels(s){return localText('공격 Lv.{a} · 필살 Lv.{b}',{a:s.power||1,b:s.bombLevel||1});}
  function sealBonus(clean,down,value){return clean?localText(down?'봉인 확정 +{n}':'봉인 +{n}',{n:value}):localText('봉인 놓침');}
  // 난이도 설명은 실제 규칙(목숨·폭탄)에서 만든다. 예전 고정 문구(목숨 7·3·1)가 11-14 규칙(9·5·3, 스테이지마다 회복)과 달랐다.
  var NOTES={gentle:'noteGentle',normal:'noteNormal',hell:'noteHell',handicap:'noteHandicap'};

  var images={},loading={},failed={},tries={},raws={},want={},manifest=null,orbs=[],shotSprite=null,redShotSprite=null,homingSprite=null,circleSprite=null,wrathCircleSprite=null,itemSprites=[],background=null,backgroundStage=-1,loadedStage=-1;
  var scale=1,lite=false,frameMs=16,framesSeen=0,seenMs=0,offsetX=0,offsetY=0,scaleCap=2,qualityMemo='',pendingElapsed=0,idleDirty=true,idleAt=-1;
  var state=null,mode='title',difficulty='normal',accumulator=0,lastStamp=0,visual=0,lastRun=null;
  var particles=[],spellDim=0,flash=0,hurtFlash=0,hurtBeat=0,hurtDark=0,hurtRing=null,blow=null,phaseCut=null,VERMILION='#a8382a',shake=0,shock=null,banner=0,bannerTick=0,BANNER_TICKS=80,SPELL_BANNER_TICKS=42,bannerSpell=false,bannerTitle='',bannerSub='',toast=null;
  var keys={},finger={active:false,id:null,x:0,y:0,relative:false,targetX:0,targetY:0},focusHeld=false,focusPointer=null,focusLatched=false,bombQueued=false,bloomQueued=false;
  var settings={music:true,sfx:true,hitSound:true,musicVolume:1,sfxVolume:1,screenShake:true,haptics:true,inkRedShots:true,lowQuality:false,abilityMemory:7,abilitySeoha:3,abilitySeohaB:7,abilityV:4,keyFocus:'Shift',keyBomb:'KeyX',handicapSpeed:1}; // 능력조절(사용자 11-20): 영웅별 0(끔)~7단계
  var fx=null,music=null,best=0,bests={},lastSpell=null,drill=null,DRILL_KEY='hapil-arcade-v43-drill',lastItemSound=0,progress=Progress.fresh(),saveOk=true;
  var themeOverride=null,turbo=0,rushStage=false,oneCreditEligible=false;
  var Story=global.HapilArcadeStory||null,BossIntros=global.HapilArcadeBossIntros||null,story=null,storyQuiet=false,storySeen={},pauseReturn='playing',rulesReturn='title',storyArrivalActor='';
  var STORY_SEEN_KEY='hapil-arcade-boss-seen-v4',STORY_IMPACT_MS=1800;
  /* 챕터(정본 제1부~제8부, src/arcade-chapters-v43.js): 기록 화면·재도전·전환 카드. 진행 저장은 본 키 + 예비 키 두 곳에 쓰고 읽을 때 합친다(사용자 11-20 "저장 불러오기 꼭 잘되게"). */
  var Chapters=global.HapilArcadeChapters||null,chapterLog=Chapters?Chapters.freshLog():null,chapterCard=null,chapterReturn=null,lastSaveAt=0,BACKUP_KEY='hapil-arcade-save-v43-bak';
  /* 성장나무(src/arcade-grove-v43.js, 사용자 11-25): 점수 → 양분 → 시공간 열매. 장착 개수를 createRun({fruits}) 로 넘긴다(왜곡 7% + 7%×n, 헬 포함). DEV 모드 점수는 양분이 되지 않는다 */
  var Grove=global.HapilArcadeGrove||null,grove=Grove?Grove.load():null,groveView=null;
  var Heroes=global.HapilArcadeHeroes||null,heroPicker=null,selectedHero='memory',journeyHero='memory',HERO_KEY='hapil-arcade-hero-v43',JOURNEY_HERO_KEY='hapil-arcade-journey-hero-v43';
  function heroId(id){return Heroes?Heroes.get(id).id:id==='seoha'||id==='seoha-b'?id:'memory';}
  function isSeoha(id){return id==='seoha'||id==='seoha-b';}
  try{selectedHero=heroId(global.localStorage.getItem(HERO_KEY));journeyHero=heroId(global.localStorage.getItem(JOURNEY_HERO_KEY));}catch(e){}
  try{var seen=JSON.parse(global.localStorage.getItem(STORY_SEEN_KEY)||'{}');if(seen&&typeof seen==='object'&&!Array.isArray(seen))storySeen=seen;}catch(e){}
  // 개발자 모드(사용자 11-15): 게임 속도 2배 + 체력 무한. 지금은 시작 화면에 대놓고 보인다. 숨기려면 DEV_VISIBLE=false 한 줄만 바꾼다.
  var DEV_VISIBLE=true,DEV_SPEED=2,DEV_KEY='hapil-arcade-dev-v43',devMode=false;
  // 출시판 정리(11-17 조언): 개발자 모드·기기 진단은 평소 숨기고 주소에 ?dev=1을 붙여 열면 이 기기에 기억한다(?dev=0으로 다시 숨김).
  var devUnlocked=false;
  try{var dq=/[?&]dev=([01])\b/.exec(global.location&&global.location.search||'');if(dq)global.localStorage.setItem('hapil-arcade-dev-unlock-v43',dq[1]);devUnlocked=DEV_VISIBLE&&global.localStorage.getItem('hapil-arcade-dev-unlock-v43')==='1';}catch(e){devUnlocked=false;}
  try{devMode=devUnlocked&&global.localStorage.getItem(DEV_KEY)==='1';}catch(e){devMode=false;}
  var nav=global.navigator||{},tabletTouch=nav.maxTouchPoints>1&&(/iPad|Android/i.test(nav.userAgent||'')||nav.platform==='MacIntel');
  var compact=!!(Mobile&&Mobile.isNative&&Mobile.isNative())||tabletTouch||!!(global.matchMedia&&global.matchMedia('(pointer:coarse)').matches)||global.innerWidth<520;

  function finite(v,fallback){return v===v&&v!==Infinity&&v!==-Infinity?v:fallback;}
  function offscreen(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;}
  function fixedSeed(difficulty,stage){return hash('hapil-v43#'+difficulty+'#'+(stage|0))||1;} // 같은 난이도·같은 시작 스테이지는 늘 같은 탄막(사용자 11-20 무작위성 줄이기)
  function hash01(k){var v=Math.sin(k*12.9898)*43758.5453;return v-Math.floor(v);} // 0~1, 같은 자리는 늘 같은 값
  function hash(text){var n=2166136261;text=String(text);for(var i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619);}return n>>>0;}

  /* ── 색: 스테이지 색조와 HUD 색은 theme.tint에서 계산한다 ── */
  function hexRgb(hex){var m=/^#([0-9a-f]{6})$/i.exec(String(hex||''));if(!m)return null;var n=parseInt(m[1],16);return [n>>16&255,n>>8&255,n&255];}
  function rgbHsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,h=0,s=0,d=max-min;
    if(d>0){s=d/(1-Math.abs(2*l-1));h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return [h,s,l];}
  function hslHex(h,s,l){var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2,r=0,g=0,b=0;h=((h%360)+360)%360;
    if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
    return '#'+[r,g,b].map(function(v){return ('0'+Math.round(Math.max(0,Math.min(1,v+m))*255).toString(16)).slice(-2);}).join('');}
  function themeOf(index){
    var g=Arcade.STAGES[index]||Arcade.STAGES[0],t=(themeOverride&&themeOverride.stage===index?themeOverride:g.theme)||{};
    return {bg:typeof t.bg==='string'?t.bg:'',tint:typeof t.tint==='string'?t.tint:'',fx:typeof t.fx==='string'?t.fx:'none'};
  }
  // 색조: 아주 어두운 값(임시 #000000 따위)은 스테이지 번호로 고른 색으로 바꾼다.
  function tintOf(index){
    var rgb=hexRgb(themeOf(index).tint);
    if(rgb&&rgb[0]+rgb[1]+rgb[2]>30)return themeOf(index).tint;
    return hslHex((index*137.5+(Arcade.STAGES[index]?Arcade.STAGES[index].part:1)*40)%360,.42,.42);
  }
  // HUD 색(옛 STAGE_COLOR): 색조의 색상을 밝게 끌어올린다. 회색 색조는 옅은 보라빛 흰색.
  function hudColorOf(index){var hsl=rgbHsl(hexRgb(tintOf(index)));return hsl[1]<.08?'#e6e0ff':hslHex(hsl[0],Math.max(.55,hsl[1]),.74);}
  var STAGE_COLOR=Arcade.STAGES.map(function(g,i){return hudColorOf(i);});
  function themeColor(s){return themeOverride&&themeOverride.stage===s.stageIndex?hudColorOf(s.stageIndex):STAGE_COLOR[s.stageIndex]||'#e6e0ff';}
  var phaseMemo={};
  function livePhase(s){var g=Arcade.SEGMENTS[s.seg];if(!g||g.kind!=='card')return null;var key=s.difficulty+'|'+g.stage+'|'+g.actor+'|'+(g.mid?1:0),list=phaseMemo[key];
    if(!list){list=phaseMemo[key]=(Arcade.plannedSegments?Arcade.plannedSegments(s.difficulty):Arcade.SEGMENTS.map(function(x,i){return i;})).filter(function(i){var x=Arcade.SEGMENTS[i];return x.kind==='card'&&x.stage===g.stage&&x.actor===g.actor&&!!x.mid===!!g.mid;});}
    var no=list.indexOf(s.seg);return no<0?null:{no:no+1,count:list.length};}
  // 새 모습 그림의 키(사용자 11-20): 사몽각성 교주는 교주보다 훨씬 크게, 악몽 군집체는 여럿이 뭉친 덩어리라 넓고 크게(그림만, 판정 그대로)
  var FORM_TALL={cultist_awake:206,chief_swarm:204};
  var FORM_CUTIN={cultist_awake:'media/arcade-v43-cutin/cultist-awake.webp',chief_swarm:'media/arcade-v43-cutin/chief-swarm.webp'}; // 다른 모습 보스의 등장 컷인 한 장
  function tallOf(key,mid){
    if(mid)return MID_HEIGHT;
    var mob=Arcade.MOBS[key];
    if(mob)return mob.elite?Math.round(mob.r*3.75):Math.round(mob.r*4.25);
    var base=Arcade.FORM_BASE&&Arcade.FORM_BASE[key];
    return FORM_TALL[key]||BOSS_HEIGHT[base||key]||TALL_ACTOR;
  }
  /* 본보스 그림만 키운다(판정은 그대로). 마지막 보스는 더 크게, 몸이 가늘어 화면에서 차지하는 먹이 다른 보스의 절반인 사람 모습 보스는 조금 더(1-2 14차 심사 구도). 값은 첫 칸의 먹 넓이를 재어 정했다 */
  var SLIM={asmodeus:1.66,pride:1.3,rian:1.3,p8_chip:1.24,p2_greed:1.22,p1_staff:1.2,goblin_alt31:1.2,p2_leviathan:1.18,p2_mammon:1.18,controller:1.18,goblin:1.16,p8_brainwashed_elder:1.16,p5_cult:1.16,p2_wrath:1.14,arbelia:1.14,p2_demons:1.14,p7_shadow:1.12,p2_core:1.1}; // 사람 모습은 1-1 15차 심사(구도 "사람 보스를 1.25~1.4배로") 뒤 한 번 더 키웠다
  function presence(s,key,mid){if(!Ink)return 1;if(mid)return MID_PRESENCE;return BOSS_PRESENCE*loom*(s.stageIndex===Arcade.STAGES.length-1?LAST_PRESENCE*lowSlim(s.boss):(SLIM[key]||1)*nearer(s.boss));}
  // 온몸이 다 보이는 마지막 보스는 문양과 함께 내려와 있는 동안 영웅을 덮었다(1-2 17차 심사 구도·UX). 내려온 만큼만 작아졌다가 올라가면 제 크기로 돌아온다. 자리와 판정은 그대로다
  function lowSlim(b){return b&&b.y>190?1-.1*Math.min(1,(b.y-190)/130):1;}
  /* 내려올수록 가까워진다(1-2 20차 심사 구도·연출: 다가오는데 작아져 위협이 꺾였다). 발은 heroLift 가 영웅 위로 들어 올린다 */
  function nearer(b){return b&&b.y>150?1+.1*Math.min(1,(b.y-150)/120):1;}
  /* 다가서는 보스(1-1 15차 심사 구도 "보스전이 내내 한 장면이다"): 고유 공격·큰 공격을 펼치는 동안과 마지막 저항에는 카메라가 당긴 듯 몸이 커졌다가, 끝나면 제 크기로 물러난다. 판과 판정은 움직이지 않는다 */
  var loom=1,loomSeen=0,LOOM=1.15,LOOM_LAST=1.1,LOOM_ENTER=1.3,LOOM_ROAR=1.46,ROAR_LEAD=20;
  /* 등장의 크기(1-2 16차 심사 연출·구도 "컷인의 거구가 판에 내려서면 작아지고, 대사 2초 내내 같은 그림이다"): 대사 동안 크게 서 있다가 기세를 터뜨리는 순간 한 번 더 부풀고, 첫 공격으로 넘어가며 제 크기로 돌아온다. 판정은 그대로다 */
  function loomEnter(s){var e=s.bossEntrance;if(s.stage!=='intro'||s.boss.mid||!e||e.segment!==s.seg||!e.readyTick)return 0;if(s.tick-e.enteredTick<4)loom=LOOM_ENTER;return e.readyTick-s.tick>ROAR_LEAD?LOOM_ENTER:LOOM_ROAR;}
  function loomStep(s){
    var dt=Math.max(0,Math.min(.05,visual-loomSeen)),q=s.v44&&s.v44.sig,big=!!(q&&q.phase==='run')||!!(Phase2&&Phase2.active&&Phase2.active(s)),enter=loomEnter(s),to=enter?enter:s.stage!=='card'||s.boss.mid?1:big?LOOM:s.cardDown&&Arcade.finalPhase(s)?LOOM_LAST:1;loomSeen=visual;
    loom+=(to-loom)*Math.min(1,dt*(enter===LOOM_ROAR?11:to>loom?3.2:1.8));if(Math.abs(loom-1)<.002&&to===1)loom=1;
  }
  function fieldHeight(key,nominal){
    var art=manifest&&manifest[key+'.webp'];
    return nominal*(art&&art.fieldScale||1);
  }
  function rankScale(key,r,tall){ // 붓길 편대의 몸은 앞뒤 간격(GAP×반지름) 안에 들어오게 그린다: 몸이 넓거나 큰 몹이 이웃과 한 덩어리 털뭉치로 겹쳐 보였다(12-31 2차 심사)
    var art=manifest&&manifest[key+'.webp'],c=art&&art.cell,wide=c&&c[1]?Math.max(1,c[0]/c[1]):1,G=global.HapilGlyph;return Math.max(.66,Math.min(1,(G?G.GAP:3.5)*r/(tall*wide*.9)));}
  /* 동작 그림: manifest의 <키>.webp 항목에 motions:['side','attack',…]가 있으면 <키>@side.webp 같은 스트립이 따로 있다. */
  function motionsOf(key){var e=manifest&&manifest[key+'.webp'];return e&&Array.isArray(e.motions)?e.motions:[];}
  function propLong(prop){return Arcade.propRenderSpan(prop);}
  function propGlow(prop){var g=prop.glow!==undefined?prop.glow:PROP_GLOW[prop.key];return g===undefined?Arcade.PALETTE[hash(prop.key)%Arcade.PALETTE.length]:g;}

  /* ── 그림 받기 ── */
  var OPEN_FLOORS={25:1,26:1,29:1,40:1}; // 닫힌 문처럼 읽히던 바닥 넷은 길을 이은 사본을 쓴다(tools/open-floor-lanes-v43.py)
  function fileOf(key){if(key.indexOf('bg-open-')===0)return 'media/arcade-v43-ink/floors/bg-'+key.slice(8)+'.webp';return key==='bg-p8-r2'?'media/arcade-v43-ink/bg-p8-r2.webp':key==='gunner'?'media/gunner.webp':key==='hero-seoha'?'media/arcade-v43-heroes/seoha-player.webp':key==='hero-seoha-b'?'media/arcade-v43-heroes/seoha-player-v2.webp':ART_DIR+key+(key.indexOf('bg-')===0?'.jpg':'.webp');}
  // 목록(manifest.json)에 없는 그림은 받지 않는다(404 없이 색·도형으로 넘어간다). 목록을 못 읽었으면 일단 받아 본다.
  function listed(key){if(key==='bg-p8-r2'||key.indexOf('bg-open-')===0||key==='gunner'||key==='hero-seoha'||key==='hero-seoha-b'||!manifest)return true;return !!manifest[fileOf(key).slice(ART_DIR.length)];}
  function loadImage(key){
    if(!key||images[key]||loading[key]||failed[key])return;
    if(!listed(key)){failed[key]=true;return;}
    loading[key]=true;want[key]=true;
    var early=warm[key],img=early||new Image();delete warm[key]; // 미리 받아 둔 그림(warmStage)이 있으면 그것을 쓴다
    img.onload=function(){raws[key]=img;inked(img,function(){delete loading[key];delete raws[key];if(loadedStage>=0&&!Object.keys(loading).length)warmStage(loadedStage+1);if(!want[key])return;images[key]=img;if(key.indexOf('bg-')===0&&held<0)backgroundStage=-1;},rankOf(key));};
    img.onerror=function(){tries[key]=(tries[key]||0)+1; // 통신이 잠깐 끊긴 것이면 1.2·2.4·4.8초 뒤에 다시 받는다(12-26). 그래도 안 되면 다음 스테이지에 들어갈 때 한 번 더
      if(tries[key]<4&&typeof setTimeout==='function'){setTimeout(function(){img.src=fileOf(key);},600*Math.pow(2,tries[key]));return;}
      delete loading[key];failed[key]=true;};
    if(!early)img.src=fileOf(key);else if(img.complete)(img.naturalWidth?img.onload:img.onerror)(); // 아직 받는 중이면 위 onload 가 받은 뒤 불린다
  }
  /* 모바일 최적화(12-22): 받은 그림은 먹 화풍 굽기(HapilInk.prepare, 워커)까지 끝난 뒤에 쓴다. 처음 그리는 프레임이 멈추지 않는다. */
  function inked(img,fn,rank){if(Ink&&Ink.prepare)Ink.prepare(img,rank).then(fn,fn);else fn();}
  // 굽는 차례: 배경과 보스가 먼저, 그다음 몹, 동작 그림. 무기 그림은 뒤
  function rankOf(key){if(key.indexOf('@')>0)return 3;if(key.indexOf('bg-')===0)return 1;var g=Arcade.STAGES[loadedStage];
    for(var i=g?g.first:0;g&&i<Arcade.SEGMENTS.length&&Arcade.SEGMENTS[i].stage===loadedStage;i++)if(Arcade.SEGMENTS[i].kind==='card'&&segKey(Arcade.SEGMENTS[i])===key)return 1;
    return want[key]&&g&&(skinsOf(loadedStage)||g.cast||[]).indexOf(key)>=0?2:5;}
  // 보스가 이미 나왔는데 굽는 차례가 아직이면 받은 그림을 바로 쓴다(처음 한 번 그 자리에서 굽는다). 얼룩으로 서 있는 것보다 낫다
  function useRaw(key){var img=raws[key];if(img&&!images[key]&&want[key])images[key]=img;}
  /* 미리 받기: 다음에 쓸 스테이지 그림을 먼저 받아 둔다(가벼운 화면에서는 브라우저 캐시에만, 그 밖에는 그림 객체와 먹 굽기까지).
   * 시작 화면에서는 첫 스테이지를, 플레이 중에는 지금 스테이지 그림을 다 받은 뒤 다음 스테이지를 받는다. */
  var warmed={},warm={};
  function warmStage(index){
    if(!manifest||warmed[index]||!Arcade.STAGES[index])return;warmed[index]=true;
    // 가벼운 화면이 아니면 받은 그림을 들고 있다가 먹 굽기까지 미리 해 둔다(다음 스테이지 들어갈 때 멈춤 없음). 가벼운 화면은 예전처럼 캐시에만 받는다.
    for(var k in warm)if(stageKeys(index).indexOf(k)<0)delete warm[k];
    stageKeys(index).forEach(function(key){if(images[key]||loading[key]||failed[key]||warm[key]||!listed(key))return;var im=new Image();im.decoding='async';if(!lite&&Ink&&Ink.prepare){warm[key]=im;im.onload=function(){if(warm[key]===im)Ink.prepare(im,8);};}im.src=fileOf(key);});
  }
  /* 스테이지에 필요한 그림: 배경 · 그 스테이지 SEGMENTS의 인물 · cast의 몹 · 기념물. 기물은 처음 화면에 나올 때 받는다. */
  /* 장면마다 m0 지역표의 몹 그림을 입힌다(src/arcade-skins-v43.js). 시뮬의 몹 종류는 그대로고 그림만 바뀐다. */
  var skins=global.ArcadeSkins||{},sceneMobSkins=skins.scenes||{},frontMobSkins=skins.front||{};
  function skinsOf(index){
    var stage=Arcade.STAGES[index];
    if(!stage)return null;
    var front=frontMobSkins[stage.scene],list=front&&front.length?front:sceneMobSkins[stage.scene];
    return list&&list.length?list:null;
  }
  function skinOf(index,kind){
    var list=skinsOf(index);if(!list)return kind;
    var g=Arcade.STAGES[index],at=(g.cast||[]).indexOf(kind);if(at<0){at=0;for(var i=0;i<kind.length;i++)at+=kind.charCodeAt(i);}
    var key=list[at%list.length];return images[key]?key:(images[kind]?kind:key);
  }
  function facesRight(key){var e=manifest&&manifest[key+'.webp'];return !!e&&e.facing==='right';}
  /* 같은 인물이 이어 나오면 다른 모습 그림(엔진 BOSS_FORMS). artAt: 이 스테이지에서 그릴 그림 키, bossKey: 지금 보스의 그림 키. */
  function artAt(actor,index){return Arcade.bossArtOf?Arcade.bossArtOf(actor,index):actor;}
  function bossKey(s){var b=s.boss,g=Arcade.SEGMENTS[s.seg];if(g&&g.kind==='card'&&g.actor===b.actor&&Arcade.segArt)return Arcade.segArt(g);return artAt(b.actor,g&&g.kind==='card'&&g.actor===b.actor?g.stage:s.stageIndex);}
  /* 이 카드에서 인물이 불리는 이름·그릴 그림(합친 스테이지는 페이즈마다, 장면에 따라 달리 불리는 인물은 장면마다 — 엔진 segArt·actorName) */
  function segName(seg){var who=Arcade.ACTORS[seg.actor];return seg.title||(Arcade.actorName?Arcade.actorName(seg.actor,seg.stage):who?who.name:seg.actor);}
  // 레이저·이펙트 시트의 주인: 합쳐진 보스는 지금 모습(초천사 → 루시퍼)의 시트를 쓴다
  function sheetOwner(art,actor){return (Arcade.FORM_BASE&&Arcade.FORM_BASE[art])||(Arcade.ACTORS[art]?art:actor);}
  function sheetWho(s){return s&&s.boss?sheetOwner(bossKey(s),s.boss.actor):'';}
  function segKey(seg){return Arcade.segArt?Arcade.segArt(seg):seg.actor;}
  function stageKeys(index){
    var g=Arcade.STAGES[index];if(!g)return [];
    var list=[],add=function(k){if(k&&list.indexOf(k)<0)list.push(k);};
    var bg=themeOf(index).bg,lp=loopOf(index);if(lp)add(lp);else if(bg)add('bg-'+bg); // 드라이브 세로 맵(위아래가 이어지게 만든 그림)이 있으면 그것만 받는다
    for(var i=g.first;i<Arcade.SEGMENTS.length&&Arcade.SEGMENTS[i].stage===index;i++){var seg=Arcade.SEGMENTS[i];if(seg.kind==='card')add(segKey(seg));}
    var skin=skinsOf(index);(skin||g.cast||[]).forEach(add); // m0 지역표 몹이 있으면 그것만 받는다
    // 동작 그림(옆 걷기·공격 등)은 목록에 있을 때만 같이 받는다.
    list.slice().forEach(function(k){motionsOf(k).forEach(function(m){add(k+'@'+m);});});
    if(g.reward&&g.reward.key)add('reward-'+g.reward.key);
    return list;
  }
  /* 스테이지 그림은 그 스테이지에 들어설 때 한 번만 받는다. 이미 받은 그림은 다시 받지 않는다. */
  function loadStage(index){
    if(index===loadedStage||!Arcade.STAGES[index])return;
    if(loadedStage>=0)releaseStage(loadedStage,index);
    loadedStage=index;Object.keys(tries).forEach(function(key){delete tries[key];if(!images[key]&&!loading[key])delete failed[key];});if(Ink&&Ink.settle)Ink.settle();stageKeys(index).forEach(function(key){want[key]=true;if(loading[key]&&raws[key]&&Ink&&Ink.prepare)Ink.prepare(raws[key],rankOf(key));loadImage(key);});
    if(Phase2&&Arcade.STAGES[index])Phase2.preload(index+1,String(Arcade.STAGES[index].scene));
    // 잡몹 구간에 나오는 무기 그림은 바로, 이 스테이지 보스가 던지는 무기 그림은 조금 뒤에 미리 받아 둔다(처음 던질 때 그림 없이 나오지 않게).
    (WAVE_PROPS[index]||[]).forEach(requestProp);
    if(global.HapilBossCut)global.HapilBossCut.load(index); // 보스 등장 컷인의 초상
    if(global.HapilInkHazards)global.HapilInkHazards.stoneReady(); // 떨어지는 블록의 돌 겉면도 첫 조각이 나오기 전에 받아 둔다
    if(typeof setTimeout==='function')setTimeout(function(){if(loadedStage===index)bossPropsOf(index).forEach(requestProp);},1500);
  }
  // 스테이지(0부터)마다 잡몹 구간에 나오거나, 보스가 쓰지만 보스 박자 표(describe)에는 없는 기물. 빠진 것이 없는지 tests/arcade-v43-ink-kits.test.cjs 가 엔진을 돌려 맞춰 본다.
  var WAVE_PROPS={2:['demon-hand'],4:['skull'],7:['p1_syringe'],8:['p1_syringe'],9:['p1_syringe','feather'],11:['tissue'],15:['money'],17:['p2_flame'],23:['p3_lance'],25:['p3_lance'],27:['sword-violet'],35:['skull'],38:['gear'],49:['p8_shield']};
  var V44_PROPS={1:['sword-violet'],2:['demon-hand'],4:['skull'],10:['hexagram'],20:['p3_casing'],31:['p5_ring']}; // 기준 보스 일곱의 대응이 찍는 그림(정의 파일에 props 가 없는 스테이지)
  function bossPropsOf(index){
    var R=global.HapilArcadeBossRhythm,out=[],g=Arcade.STAGES[index];if(!R||!R.describe||!g)return out;
    for(var i=g.first;i<Arcade.SEGMENTS.length&&Arcade.SEGMENTS[i].stage===index;i++){var seg=Arcade.SEGMENTS[i],d=seg.kind==='card'&&R.describe(seg.actor,Arcade);if(d)d.propKeys.forEach(function(k){if(out.indexOf(k)<0)out.push(k);});}
    var sig=global.HapilBossSigsV44&&global.HapilBossSigsV44.DEFS[index];(sig&&sig.props||V44_PROPS[index]||[]).concat(sig&&sig.actors||[]).forEach(function(k){if(out.indexOf(k)<0)out.push(k);}); // 고유 대응이 찍는 무기 그림(props)과 보스의 다른 모습(actors)
    return out;
  }
  /* 그림 목록보다 먼저 시작한 스테이지(느린 통신에서 3초를 기다리다 누른 경우): 목록이 오면 제 그림을 다시 부른다. 전에는 그 스테이지 내내 예비 배경이 깔려 있었다(12-31) */
  function lateList(){
    if(!manifest||loadedStage<0)return;sheets={};
    stageKeys(loadedStage).forEach(function(key){delete failed[key];want[key]=true;loadImage(key);});backgroundStage=-1;
  }
  /* 지난 스테이지의 그림과 배경 캔버스를 버린다. 다음 스테이지에서도 쓰는 그림은 남긴다. */
  function releaseStage(index,next){
    var keep=next>=0?stageKeys(next):[];
    stageKeys(index).forEach(function(key){if(keep.indexOf(key)<0){delete images[key];delete raws[key];delete sheets[key];delete want[key];}});
    if(!(next>=0&&holdScene(index))){held=-1;retireBackground();backgroundStage=-1;}
    if(next<0)loadedStage=-1;
  }
  /* 움직이는 그림: manifest 항목에 frames·cell·fps가 있으면 가로로 칸이 이어진 시트다. 없으면 한 장.
   * 결과는 키마다 한 번 만들어 두고 다시 쓴다(프레임마다 객체를 만들지 않는다). */
  var sheets={};
  function sheetOf(key,img){
    var hit=sheets[key];if(hit&&hit.img===img)return hit;
    var e=manifest&&manifest[fileOf(key).slice(ART_DIR.length)],frames=e&&Math.floor(Number(e.frames)),cw=e&&e.cell&&Number(e.cell[0]),ch=e&&e.cell&&Number(e.cell[1]),fps=e&&Number(e.fps);
    var info={img:img,frames:1,cw:img.width,ch:img.height,fps:0,poseFit:e&&e.poseFit};
    if(frames>1&&cw>0&&ch>0&&cw*frames<=img.width+frames&&ch<=img.height+1){info.frames=frames;info.cw=cw;info.ch=ch;info.fps=fps>0&&fps<=60?fps:8;}
    sheets[key]=info;return info;
  }
  // 칸 하나만 잘라 그린다(9인자 drawImage). phase로 시작 칸을 어긋나게 한다. still이면 첫 칸.
  var deathProg=-1;
  function drawCell(key,img,phase,still,x,y,w,h,sheet){
    var sh=sheet||sheetOf(key,img),f=0;
    if(sh.frames>1&&!still)f=((Math.floor(visual*sh.fps)+(phase|0))%sh.frames+sh.frames)%sh.frames;
    if(sh.frames>1&&deathProg>=0&&/@death$/.test(key))f=Math.min(sh.frames-1,Math.floor(deathProg*sh.frames)); // 쓰러짐 시트는 돌지 않고 한 번 끝까지 재생(쓰러짐 진행도 따라)
    ctx.drawImage(img,f*sh.cw,0,sh.cw,sh.ch,x,y,w,h);
  }
  function cellRatio(key,img){var sh=sheetOf(key,img);return sh.cw/Math.max(1,sh.ch);}
  function requestProp(key){if(!images[key]&&!loading[key]&&!failed[key]){want[key]=true;loadImage(key);}}

  /* ── 탄 그림 ── */
  /* 구슬탄 한 장: 옅은 빛무리 → 단색 속 → 밝은 테두리. 색 6 × 모양을 미리 그려 두고 찍기만 한다. */
  // 흰빛에 가까운 탄은 흰 테두리·센 빛무리면 겹칠 때 하얀 덩어리로 번진다(7전문가 심사 11-14). 짙은 테두리, 옅은 빛무리로 낱알을 지킨다.
  var HeroFx=global.HapilHeroFx||null; // 기억사수 성장형 공격·필살기·시계 그림(src/hero-memory-v43.js)
  var Ink=global.HapilInk&&global.HapilInk.on&&global.HapilInk.sprite?global.HapilInk:null; // 수묵화풍(기본, ?ink=0 이면 꺼짐): 탄 그림을 붓 자국으로 굽는다
  if(Ink)SANS=SERIF; // 수묵 화면에서는 잔글씨도 명조로 쓴다(글꼴은 hero-memory-v43.js 가 싣는다)
  if(Ink)Ink.mobArt=(function(){var L=[],put=function(k){if(L.indexOf(k)<0)L.push(k);};Arcade.STAGES.forEach(function(g,i){(skinsOf(i)||g.cast||[]).concat(g.cast||[]).forEach(function(k){if(Arcade.MOBS[k]||/^m0_/.test(k))put(k);});});return L;})(); // 잡몹 그림의 이름표: 이 그림들은 농담을 고르게 펴서 굽는다
  var PALE_RIM='#41506e';
  function paleOf(color){var n=parseInt(String(color).slice(1,7),16);if(n!==n)return false;return ((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)>200;}
  function paleRimOf(color){return paleOf(color)?PALE_RIM:'#ffffff';}
  function haloOf(color,strong){return paleOf(color)?'33':strong;}
  function buildOrb(radius,color,tint){
    if(Ink)return Ink.sprite('orb',radius,color,scale,tint);
    var reach=radius*(lite?1.2:1.9),c=offscreen(reach*2*scale,reach*2*scale),g=c.getContext('2d'),m=reach*scale,r=radius*scale,grad;
    if(!lite){grad=g.createRadialGradient(m,m,r*.8,m,m,reach*scale);var hc=tint&&tint!==color?mix(color,tint,.55):color;grad.addColorStop(0,hc+haloOf(color,'77'));grad.addColorStop(1,hc+'00');g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);}
    // 몸통: 가운데 흰 심 → 밝은 색 → 제 색 → 가장자리 짙은 색(보석처럼 깊이가 생긴다, 사용자 요청 11-14 동방식 탄 미감)
    var body=g.createRadialGradient(m-r*.18,m-r*.18,0,m,m,r),light=mix(color,'#ffffff',.55),deep=mix(tint&&tint!==color?mix(color,tint,.6):color,'#000000',.3);
    body.addColorStop(0,'#ffffff');body.addColorStop(.28,light);body.addColorStop(.62,color);if(tint&&tint!==color)body.addColorStop(.84,mix(color,tint,.45));body.addColorStop(1,deep); // 바깥 띠는 보스 고유 색으로 물든다(사용자 11-14 23:33)
    g.fillStyle=body;g.beginPath();g.arc(m,m,r,0,TAU);g.fill();
    g.strokeStyle='#ffffff';g.lineWidth=Math.max(1,r*.2);g.beginPath();g.arc(m,m,r-g.lineWidth/2,0,TAU);g.stroke();
    if(paleOf(color)){g.strokeStyle=paleRimOf(color);g.lineWidth=Math.max(1,r*.24);g.beginPath();g.arc(m,m,r+g.lineWidth/2,0,TAU);g.stroke();}else if(r>=2*scale){g.strokeStyle=OUTER_RIM;g.lineWidth=Math.max(1,r*.1);g.beginPath();g.arc(m,m,r+g.lineWidth/2,0,TAU);g.stroke();} // 색 탄도 바깥에 짙은 테 한 줄: 겹쳐도 낱알로 읽힌다(심사 6.36) // 흰 탄만 바깥에 짙은 테
    if(r>=4*scale){g.globalAlpha=.75;g.fillStyle='#ffffff';g.beginPath();g.ellipse(m-r*.34,m-r*.38,r*.24,r*.14,-.7,0,TAU);g.fill();g.globalAlpha=1;} // 작은 하이라이트
    return {image:c,half:reach};
  }
  /* 두 색을 섞는다(#rrggbb). */
  function mix(a,b,t){var pa=parseInt(a.slice(1,7),16),pb=parseInt(b.slice(1,7),16),out='#';for(var k=16;k>=0;k-=8){var x=Math.round(((pa>>k)&255)*(1-t)+((pb>>k)&255)*t);out+=('0'+x.toString(16)).slice(-2);}return out;}
  /* 스테이지마다 중간 구슬탄(크기 1)에 입히는 겉모양. 판정 원은 그대로이고 그림만 바뀐다. 동방식 탄막처럼 종류마다 실루엣이 달라 패턴이 서로 다르게 읽힌다. */
  var STAGE_BULLET_SKINS=['','star','scale','dagger','talisman'],skinSprites={};dotOrbs={};
  /* 수묵 탄 한 벌: SHOT_SHADE = 탄 색 번호 → 먹 넷(0 송연 1 청묵 2 갈묵 3 녹묵), *_FIT = 판정 크기별(작은 알·중간·큰 알…) 그림 배율, RIM = 한지 테 두께 */
  var Bullets=Ink&&global.HapilInkBullets||null,inkDrops={},SHOT_SHADE={0:2,2:0,4:1,5:3,6:2,8:0},DROP_FIT=[1.15,1.08,1.02,1,.98],SHAPE_FIT=[.91,.8,.66],DRAWN_FIT=[1.15,1.05,.9],SMALL_FIT=[1,.94,.82],RIM=1.35,RIM_GLOW=1.5,RIM_ROOM=RIM+RIM_GLOW+.6,BAKE={willReadFrequently:true};
  function skinVariant(s){var i=s.stageIndex|0;return STAGE_BULLET_SKINS[(i+Math.floor(i/5))%STAGE_BULLET_SKINS.length];} // 이웃 스테이지끼리 겹치지 않게 돌린다
  var STAR_U=1.4; // 별꼴은 뾰족한 끝이 판정보다 훨씬 커 보여 과밀해 보였다: 그림만 줄인다(노멀 31 실플레이 심사 11-19)
  function buildSkin(kind,radius,color,tint){
    var compactShape=kind==='nib'||kind==='hook'||kind==='split'||kind==='facet';
    var u=radius*(compactShape?1.35:kind==='star'?STAR_U:1.9),reach=u*1.5+(Bullets?RIM_ROOM:0),c=offscreen(reach*2*scale,reach*2*scale),g=c.getContext('2d',BAKE),m=reach*scale;
    g.translate(m,m);g.scale(scale,scale);
    var glow=g.createRadialGradient(0,0,radius*.6,0,0,reach);var hs=tint&&tint!==color?mix(color,tint,.55):color;glow.addColorStop(0,hs+haloOf(color,Ink?'24':'66')); // 수묵: 도형 탄 번짐이 겹겹이 쌓여 탁해지지 않게 옅게(PR 118 심사)glow.addColorStop(1,hs+'00');if(!lite){g.fillStyle=glow;g.fillRect(-reach,-reach,reach*2,reach*2);}
    var body=g.createLinearGradient(-u,-u,u,u);body.addColorStop(0,mix(color,'#ffffff',.6));body.addColorStop(.5,color);body.addColorStop(1,mix(tint&&tint!==color?mix(color,tint,.6):color,'#000000',.35));
    g.fillStyle=body;g.strokeStyle=Bullets?mix(color,'#000000',.6):paleRimOf(color);g.lineWidth=1.4;g.lineJoin='round';g.beginPath();
    if(kind==='nib'){
      g.moveTo(u*1.3,0);g.lineTo(-u*.6,-u*.68);g.lineTo(-u*.32,0);g.lineTo(-u*.6,u*.68);g.closePath();
    }else if(kind==='hook'){
      g.moveTo(u*.98,-u*.65);g.quadraticCurveTo(u*.75,u*.55,-u*.45,u*.75);
      g.quadraticCurveTo(-u*1.12,u*.7,-u,-u*.16);g.quadraticCurveTo(-u*.48,u*.28,u*.98,-u*.65);g.closePath();
    }else if(kind==='split'){
      g.moveTo(u*.98,0);g.quadraticCurveTo(u*.65,-u*1.24,-u*.95,-u*.65);g.lineTo(-u*.42,0);
      g.lineTo(-u*.95,u*.65);g.quadraticCurveTo(u*.65,u*1.24,u*.98,0);g.closePath();
    }else if(kind==='facet'){
      g.moveTo(u,0);g.lineTo(0,-u*.8);g.lineTo(-u,0);g.lineTo(0,u*.8);g.closePath();
    }else if(kind==='star'){for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?u*.45:u;g[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();}
    else if(kind==='scale'){g.moveTo(u,0);g.quadraticCurveTo(0,-u*.85,-u*.8,-u*.35);g.lineTo(-u*.55,0);g.lineTo(-u*.8,u*.35);g.quadraticCurveTo(0,u*.85,u,0);g.closePath();} // 비늘(화살촉): +x가 진행 방향
    else if(kind==='dagger'){g.moveTo(u*1.15,0);g.lineTo(u*.1,-u*.34);g.lineTo(-u*.5,-u*.2);g.lineTo(-u*.95,-u*.14);g.lineTo(-u*.95,u*.14);g.lineTo(-u*.5,u*.2);g.lineTo(u*.1,u*.34);g.closePath();} // 쿠나이꼴: 날개(가드)를 두지 않는다 — 가드가 있으면 아래로 향할 때 십자가로 읽힌다(적 십자가 금지, 11-18 심사)
    else{g.rect(-u*.95,-u*.55,u*1.9,u*1.1);} // 부적: 진행 방향으로 누운 종이
    g.fill();g.stroke();
    if(kind==='split'){
      g.strokeStyle=paleOf(color)?'#ffffff':'#251e24';g.lineWidth=Math.max(.8,radius*.22);
      g.beginPath();g.moveTo(-u*.55,0);g.lineTo(u*.5,0);g.stroke();
    }
    if(kind==='talisman'){g.strokeStyle=mix(color,'#000000',.55);g.lineWidth=1;g.beginPath();g.arc(0,0,u*.3,0,TAU);g.moveTo(-u*.7,0);g.lineTo(-u*.3,0);g.moveTo(u*.3,0);g.lineTo(u*.7,0);g.stroke();} // 붓으로 그은 문양
    if(!Bullets){g.fillStyle='#ffffff';g.beginPath();g.arc(kind==='dagger'?u*.2:0,0,radius*.42,0,TAU);g.fill();} // 흰 심(수묵 한 벌에서는 물기 하이라이트가 대신한다)
    return {image:c,half:reach};
  }
  /* 보스 고유 탄 문양(사용자 11-19). 엔진 BOSS_SHOTS가 인물마다 하나를 정하고, 보스가 나와 있는 동안 그 보스의 구슬탄(크기 0~2)을 이 모양으로 그린다.
     판정 원은 그대로(그림만). +x가 진행 방향. 십자가로 읽히는 가로대·가드는 두지 않는다. SHOT_SPIN은 돌며 날고, SHOT_UPRIGHT는 늘 바로 선다. */
  var SHOT_SPIN={swirl:-.022,clock:.03,gear:.06,web:.035,coin:.07,scythe:.22},SHOT_UPRIGHT={eye:1,skull:1,mask:1,bell:1,hourglass:1,rose:1,lips:1,crown:1};
  function shotPath(g,k,u){
    var i,a;
    if(k==='fist'){g.moveTo(-u*.95,-u*.32);g.lineTo(-u*.45,-u*.42);g.quadraticCurveTo(-u*.35,-u*.75,u*.25,-u*.72);g.quadraticCurveTo(u*.95,-u*.7,u*.95,0);g.quadraticCurveTo(u*.95,u*.7,u*.25,u*.72);g.quadraticCurveTo(-u*.35,u*.75,-u*.45,u*.42);g.lineTo(-u*.95,u*.32);g.closePath();}
    else if(k==='clock'||k==='coin'){g.arc(0,0,u*.86,0,TAU);}
    else if(k==='sword'){g.moveTo(u*1.35,0);g.lineTo(u*.85,-u*.2);g.lineTo(-u*.35,-u*.2);g.lineTo(-u*.35,-u*.1);g.lineTo(-u*.95,-u*.1);g.lineTo(-u*.95,u*.1);g.lineTo(-u*.35,u*.1);g.lineTo(-u*.35,u*.2);g.lineTo(u*.85,u*.2);g.closePath();}
    else if(k==='missile'){g.moveTo(u*1.25,0);g.quadraticCurveTo(u*.95,-u*.32,u*.45,-u*.32);g.lineTo(-u*.45,-u*.32);g.lineTo(-u*1.0,-u*.78);g.lineTo(-u*.82,-u*.3);g.lineTo(-u*.9,0);g.lineTo(-u*.82,u*.3);g.lineTo(-u*1.0,u*.78);g.lineTo(-u*.45,u*.32);g.lineTo(u*.45,u*.32);g.quadraticCurveTo(u*.95,u*.32,u*1.25,0);g.closePath();}
    else if(k==='web'){if(Bullets){for(i=0;i<6;i++){a=i/6*TAU+.26;var mid=a+TAU/12,to=a+TAU/6;if(!i)g.moveTo(Math.cos(a)*u,Math.sin(a)*u);g.quadraticCurveTo(Math.cos(mid)*u*.66,Math.sin(mid)*u*.66,Math.cos(to)*u,Math.sin(to)*u);}g.closePath();}else g.arc(0,0,u*.28,0,TAU);} // 수묵: 거미줄 사이를 먹으로 채워 '검은 것 = 위험'을 지킨다(줄만 있으면 한지 테가 이겨 흰 눈꽃으로 읽혔다)
    else if(k==='gear'){for(i=0;i<16;i++){a=i/16*TAU;var r=i%2?u*.66:u*.95;g.lineTo(Math.cos(a-.1)*r,Math.sin(a-.1)*r);g.lineTo(Math.cos(a+.1)*r,Math.sin(a+.1)*r);}g.closePath();}
    else if(k==='eye'){g.moveTo(-u*1.1,0);g.quadraticCurveTo(0,-u*.95,u*1.1,0);g.quadraticCurveTo(0,u*.95,-u*1.1,0);g.closePath();}
    else if(k==='flame'||k==='blaze'){g.moveTo(u*.9,0);g.bezierCurveTo(u*.9,-u*.8,-u*.2,-u*.6,-u*1.3,-u*.3);g.quadraticCurveTo(-u*.55,-u*.05,-u*1.15,u*.4);g.bezierCurveTo(-u*.2,u*.7,u*.9,u*.75,u*.9,0);g.closePath();}
    else if(k==='horn'){g.moveTo(u*1.25,-u*.3);g.quadraticCurveTo(u*.2,-u*.2,-u*.8,-u*.62);g.lineTo(-u*.9,u*.42);g.quadraticCurveTo(u*.15,u*.38,u*1.25,-u*.3);g.closePath();}
    else if(k==='feather'){g.moveTo(u*1.3,0);g.quadraticCurveTo(u*.4,-u*.62,-u*.7,-u*.34);g.lineTo(-u*.55,-u*.08);g.lineTo(-u*1.15,0);g.lineTo(-u*.55,u*.08);g.lineTo(-u*.7,u*.34);g.quadraticCurveTo(u*.4,u*.62,u*1.3,0);g.closePath();}
    else if(k==='lips'){g.moveTo(-u*1.1,0);g.quadraticCurveTo(-u*.55,-u*.75,-u*.12,-u*.38);g.quadraticCurveTo(0,-u*.5,u*.12,-u*.38);g.quadraticCurveTo(u*.55,-u*.75,u*1.1,0);g.quadraticCurveTo(0,u*.95,-u*1.1,0);g.closePath();}
    else if(k==='chain'){g.ellipse(u*.42,0,u*.66,u*.42,0,0,TAU);g.moveTo(-u*.24+u*.66,0);g.ellipse(-u*.42,0,u*.66,u*.42,0,0,TAU);}
    else if(k==='key'){g.arc(-u*.62,0,u*.42,0,TAU);g.moveTo(-u*.25,-u*.13);g.lineTo(u*1.2,-u*.13);g.lineTo(u*1.2,u*.48);g.lineTo(u*.95,u*.48);g.lineTo(u*.95,u*.13);g.lineTo(u*.7,u*.13);g.lineTo(u*.7,u*.38);g.lineTo(u*.48,u*.38);g.lineTo(u*.48,u*.13);g.lineTo(-u*.25,u*.13);g.closePath();}
    else if(k==='rose'){for(i=0;i<5;i++){a=-Math.PI/2+i/5*TAU;g.moveTo(Math.cos(a)*u*.42+u*.5,Math.sin(a)*u*.42);g.arc(Math.cos(a)*u*.42,Math.sin(a)*u*.42,u*.5,0,TAU);}}
    else if(k==='bell'){g.moveTo(0,-u*1.0);g.quadraticCurveTo(u*.62,-u*.95,u*.62,-u*.1);g.quadraticCurveTo(u*.66,u*.5,u*1.0,u*.66);g.lineTo(-u*1.0,u*.66);g.quadraticCurveTo(-u*.66,u*.5,-u*.62,-u*.1);g.quadraticCurveTo(-u*.62,-u*.95,0,-u*1.0);g.closePath();}
    else if(k==='hourglass'){g.moveTo(-u*.72,-u*1.0);g.lineTo(u*.72,-u*1.0);g.lineTo(u*.72,-u*.82);g.lineTo(u*.12,0);g.lineTo(u*.72,u*.82);g.lineTo(u*.72,u*1.0);g.lineTo(-u*.72,u*1.0);g.lineTo(-u*.72,u*.82);g.lineTo(-u*.12,0);g.lineTo(-u*.72,-u*.82);g.closePath();}
    else if(k==='needle'){g.moveTo(u*1.45,0);g.lineTo(-u*.95,-u*.16);g.quadraticCurveTo(-u*1.15,0,-u*.95,u*.16);g.closePath();}
    else if(k==='leaf'){g.moveTo(u*1.25,0);g.quadraticCurveTo(u*.2,-u*.85,-u*.9,-u*.05);g.lineTo(-u*1.25,0);g.lineTo(-u*.9,u*.05);g.quadraticCurveTo(u*.2,u*.85,u*1.25,0);g.closePath();}
    else if(k==='moon'){g.arc(0,0,u*.9,-Math.PI*.62,Math.PI*.62);g.arc(-u*.55,0,u*.78,Math.PI*.42,-Math.PI*.42,true);g.closePath();}
    else if(k==='skull'){g.moveTo(-u*.5,u*.55);g.quadraticCurveTo(-u*.9,u*.2,-u*.85,-u*.25);g.quadraticCurveTo(-u*.75,-u*.98,0,-u*.98);g.quadraticCurveTo(u*.75,-u*.98,u*.85,-u*.25);g.quadraticCurveTo(u*.9,u*.2,u*.5,u*.55);g.lineTo(u*.45,u*.9);g.lineTo(-u*.45,u*.9);g.closePath();}
    else if(k==='fang'){g.moveTo(u*1.25,u*.05);g.quadraticCurveTo(u*.25,-u*.55,-u*.85,-u*.5);g.quadraticCurveTo(-u*1.0,0,-u*.85,u*.32);g.quadraticCurveTo(u*.1,u*.12,u*1.25,u*.05);g.closePath();}
    else if(k==='drop'){g.moveTo(-u*1.3,0);g.quadraticCurveTo(-u*.2,-u*.72,u*.35,-u*.62);g.arc(u*.35,0,u*.62,-Math.PI/2,Math.PI/2);g.quadraticCurveTo(-u*.2,u*.72,-u*1.3,0);g.closePath();}
    else if(k==='mask'){g.moveTo(0,-u*1.0);g.bezierCurveTo(u*.95,-u*1.0,u*.95,u*.35,0,u*1.0);g.bezierCurveTo(-u*.95,u*.35,-u*.95,-u*1.0,0,-u*1.0);g.closePath();}
    else if(k==='bolt'){g.moveTo(u*1.4,0);g.lineTo(u*.05,-u*.72);g.lineTo(u*.05,-u*.2);g.lineTo(-u*.65,-u*.78);g.lineTo(-u*1.3,-u*.15);g.lineTo(-u*.5,-u*.15);g.lineTo(-u*.5,u*.45);g.lineTo(u*.2,u*.12);g.lineTo(u*.25,u*.62);g.closePath();}
    else if(k==='scythe'){g.moveTo(u*1.0,-u*.15);g.quadraticCurveTo(u*.45,-u*1.1,-u*.75,-u*.75);g.quadraticCurveTo(u*.15,-u*.62,u*.62,-u*.02);g.lineTo(u*.18,u*.95);g.lineTo(u*.02,u*.88);g.lineTo(u*.5,-u*.05);g.closePath();}
    else if(k==='fly'){g.ellipse(-u*.1,0,u*.62,u*.3,0,0,TAU);g.moveTo(u*.78,0);g.arc(u*.62,0,u*.24,0,TAU);}
    else if(k==='crown'){g.moveTo(-u*.95,u*.65);g.lineTo(-u*.95,-u*.6);g.lineTo(-u*.45,-u*.05);g.lineTo(0,-u*.85);g.lineTo(u*.45,-u*.05);g.lineTo(u*.95,-u*.6);g.lineTo(u*.95,u*.65);g.closePath();}
    else if(k==='pennon'){
      g.moveTo(1.25*u,0);g.lineTo(.54*u,-.32*u);g.lineTo(.49*u,-.1*u);g.lineTo(.12*u,-.1*u);
      g.quadraticCurveTo(-.42*u,-.66*u,-1.13*u,-.68*u);g.lineTo(-.84*u,-.35*u);g.lineTo(-1.22*u,-.18*u);
      g.quadraticCurveTo(-.58*u,-.28*u,-.18*u,.05*u);g.lineTo(-.98*u,.1*u);g.lineTo(-.98*u,.23*u);
      g.lineTo(.49*u,.12*u);g.lineTo(.54*u,.32*u);g.closePath();
    }
    else if(k==='thorn'){g.moveTo(u*1.35,0);g.lineTo(u*.1,-u*.22);g.lineTo(-u*.35,-u*.7);g.lineTo(-u*.3,-u*.2);g.lineTo(-u*1.05,-u*.12);g.lineTo(-u*1.05,u*.12);g.lineTo(-u*.3,u*.2);g.lineTo(-u*.35,u*.7);g.lineTo(u*.1,u*.22);g.closePath();}
    else g.arc(0,0,u*.8,0,TAU);
  }
  function shotDetail(g,k,u,color){
    var ink=mix(color,'#000000',.62),pale=mix(color,'#ffffff',.78),i,a;
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=Math.max(.9,u*.1);
    if(k==='fist'){g.beginPath();for(i=-1;i<=1;i++){g.moveTo(u*.95,i*u*.24);g.lineTo(u*.45,i*u*.24);}g.moveTo(-u*.2,u*.05);g.quadraticCurveTo(u*.3,u*.55,u*.62,u*.45);g.stroke();}
    else if(k==='clock'){g.beginPath();for(i=0;i<12;i++){a=i/12*TAU;g.moveTo(Math.cos(a)*u*.62,Math.sin(a)*u*.62);g.lineTo(Math.cos(a)*u*.76,Math.sin(a)*u*.76);}g.stroke();g.lineWidth=Math.max(1,u*.14);g.beginPath();g.moveTo(0,0);g.lineTo(0,-u*.48);g.moveTo(0,0);g.lineTo(u*.58,u*.18);g.stroke();}
    else if(k==='coin'){g.fillRect(-u*.28,-u*.28,u*.56,u*.56);g.beginPath();g.arc(0,0,u*.66,0,TAU);g.lineWidth=Math.max(.8,u*.06);g.stroke();}
    else if(k==='sword'){g.beginPath();g.moveTo(u*1.1,0);g.lineTo(-u*.3,0);g.stroke();g.beginPath();g.arc(-u*1.0,0,u*.14,0,TAU);g.fill();}
    else if(k==='missile'){g.beginPath();g.moveTo(u*.5,-u*.3);g.lineTo(u*.5,u*.3);g.stroke();g.fillStyle=pale;g.beginPath();g.moveTo(-u*.9,-u*.16);g.lineTo(-u*1.45,0);g.lineTo(-u*.9,u*.16);g.closePath();g.fill();}
    else if(k==='web'){g.strokeStyle=Bullets?'#fffaf0':pale;g.lineWidth=Math.max(.9,u*(Bullets?.075:.1));g.beginPath();for(i=0;i<6;i++){a=i/6*TAU+.26;g.moveTo(0,0);g.lineTo(Math.cos(a)*u*1.05,Math.sin(a)*u*1.05);}for(var ring=1;ring<=3;ring++){var rr=u*.33*ring;for(i=0;i<=6;i++){a=i/6*TAU+.26;var sag=i%1?1:.86;g[i?'lineTo':'moveTo'](Math.cos(a)*rr*sag,Math.sin(a)*rr*sag);}}g.stroke();}
    else if(k==='gear'){g.beginPath();g.arc(0,0,u*.3,0,TAU);g.fill();}
    else if(k==='eye'){g.beginPath();g.arc(0,0,u*.42,0,TAU);g.fill();g.fillStyle=pale;g.beginPath();g.ellipse(0,0,u*.1,u*.34,0,0,TAU);g.fill();}
    else if(k==='flame'){g.fillStyle=pale;g.beginPath();g.moveTo(u*.55,0);g.bezierCurveTo(u*.55,-u*.4,-u*.1,-u*.3,-u*.6,-u*.1);g.quadraticCurveTo(-u*.1,u*.35,u*.55,0);g.fill();}
    else if(k==='horn'){g.beginPath();for(i=0;i<3;i++){var x=u*(-.45+i*.4);g.moveTo(x,-u*(.45-i*.1));g.lineTo(x+u*.08,u*(.38-i*.03));}g.stroke();}
    else if(k==='feather'){g.beginPath();g.moveTo(u*1.2,0);g.lineTo(-u*1.1,0);for(i=0;i<3;i++){g.moveTo(u*(.6-i*.45),0);g.lineTo(u*(.3-i*.45),-u*.3);}g.stroke();}
    else if(k==='lips'){g.beginPath();g.moveTo(-u*.95,0);g.quadraticCurveTo(0,u*.18,u*.95,0);g.stroke();}
    else if(k==='key'){g.beginPath();g.arc(-u*.62,0,u*.17,0,TAU);g.fill();}
    else if(k==='rose'){g.beginPath();for(i=0;i<=24;i++){a=i/24*TAU*1.6;var r2=u*.06+u*.32*i/24;g[i?'lineTo':'moveTo'](Math.cos(a)*r2,Math.sin(a)*r2);}g.stroke();}
    else if(k==='bell'){g.beginPath();g.arc(0,u*.82,u*.2,0,TAU);g.fill();g.beginPath();g.moveTo(-u*.6,u*.3);g.lineTo(u*.6,u*.3);g.stroke();}
    else if(k==='hourglass'){g.fillStyle=pale;g.beginPath();g.moveTo(-u*.4,u*.82);g.lineTo(u*.4,u*.82);g.lineTo(0,u*.25);g.closePath();g.fill();}
    else if(k==='needle'){g.beginPath();g.ellipse(-u*.72,0,u*.14,u*.05,0,0,TAU);g.fill();}
    else if(k==='leaf'){g.beginPath();g.moveTo(u*1.1,0);g.lineTo(-u*1.2,0);for(i=0;i<3;i++){var lx=u*(.5-i*.45);g.moveTo(lx,0);g.lineTo(lx-u*.3,-u*.35);g.moveTo(lx,0);g.lineTo(lx-u*.3,u*.35);}g.stroke();}
    else if(k==='skull'){g.beginPath();g.arc(-u*.34,-u*.12,u*.22,0,TAU);g.arc(u*.34,-u*.12,u*.22,0,TAU);g.fill();g.beginPath();g.moveTo(0,u*.2);g.lineTo(-u*.1,u*.38);g.lineTo(u*.1,u*.38);g.closePath();g.fill();g.beginPath();for(i=-1;i<=1;i++){g.moveTo(i*u*.2,u*.62);g.lineTo(i*u*.2,u*.9);}g.stroke();}
    else if(k==='mask'){g.beginPath();g.ellipse(-u*.3,-u*.2,u*.2,u*.09,-.25,0,TAU);g.ellipse(u*.3,-u*.2,u*.2,u*.09,.25,0,TAU);g.fill();g.beginPath();g.moveTo(-u*.38,u*.28);g.quadraticCurveTo(0,u*.62,u*.38,u*.28);g.stroke();}
    else if(k==='fly'){g.fillStyle=pale;g.globalAlpha=.75;g.beginPath();g.ellipse(-u*.2,-u*.55,u*.5,u*.24,-.35,0,TAU);g.ellipse(-u*.2,u*.55,u*.5,u*.24,.35,0,TAU);g.fill();g.globalAlpha=1;g.beginPath();for(i=0;i<3;i++){g.moveTo(-u*(.5-i*.25),-u*.28);g.lineTo(-u*(.5-i*.25),u*.28);}g.stroke();}
    else if(k==='crown'){g.beginPath();g.moveTo(-u*.95,u*.35);g.lineTo(u*.95,u*.35);g.stroke();g.fillStyle=pale;[[-.95,-.6],[0,-.85],[.95,-.6]].forEach(function(p){g.beginPath();g.arc(p[0]*u,p[1]*u,u*.16,0,TAU);g.fill();});}
    else if(k==='pennon'){g.strokeStyle=pale;g.beginPath();g.moveTo(.49*u,0);g.lineTo(1.02*u,0);g.stroke();}
    else if(k==='chain'||k==='scythe'||k==='moon'||k==='drop'||k==='bolt'||k==='thorn'||k==='fang'){g.fillStyle=pale;g.globalAlpha=.8;g.beginPath();g.ellipse(k==='drop'?u*.42:u*.2,-u*.12,u*.18,u*.08,-.4,0,TAU);g.fill();g.globalAlpha=1;}
  }
  function buildShot(kind,radius,color,tint){
    var u=radius*(radius>9?1.3:radius>5?1.6:1.75),reach=u*1.6+(Bullets?RIM_ROOM:0),c=offscreen(reach*2*scale,reach*2*scale),g=c.getContext('2d',BAKE),m=reach*scale; // 큰 구슬은 덜 키운다: 그림이 판정보다 너무 커 보이지 않게(심사 11-19)
    g.translate(m,m);g.scale(scale,scale);
    var hs=tint&&tint!==color?mix(color,tint,.55):color,glow=g.createRadialGradient(0,0,radius*.6,0,0,reach);glow.addColorStop(0,hs+haloOf(color,Ink?'24':'5a'));glow.addColorStop(1,hs+'00');if(!lite&&!Bullets){g.fillStyle=glow;g.fillRect(-reach,-reach,reach*2,reach*2);}
    var body=g.createLinearGradient(-u,-u,u,u);body.addColorStop(0,mix(color,'#ffffff',.6));body.addColorStop(.5,color);body.addColorStop(1,mix(tint&&tint!==color?mix(color,tint,.6):color,'#000000',.35));
    g.lineJoin='round';
    if(kind==='chain'){g.strokeStyle=mix(color,'#000000',.6);g.lineWidth=u*.4;g.beginPath();g.ellipse(u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();g.beginPath();g.ellipse(-u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();g.strokeStyle=Bullets?mix(color,'#000000',.6):paleRimOf(color);g.lineWidth=u*.3;g.beginPath();g.ellipse(u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();g.beginPath();g.ellipse(-u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();
      g.strokeStyle=body;g.lineWidth=u*.22;g.beginPath();g.ellipse(-u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();g.beginPath();g.ellipse(u*.42,0,u*.6,u*.36,0,0,TAU);g.stroke();}
    else{g.beginPath();shotPath(g,kind,u);if(!Bullets){g.strokeStyle=paleRimOf(color);g.lineWidth=3.2;g.stroke();}g.fillStyle=body;g.fill(kind==='moon'?'evenodd':'nonzero');g.strokeStyle=mix(color,'#000000',.6);g.lineWidth=1.3;g.stroke();} // 바깥 흰 테 + 먹선 테: 종이색 배경에서도 모양이 읽힌다(심사 11-19)
    shotDetail(g,kind,u,color);
    return {image:c,half:reach};
  }
  var shotKept={at:-1,shot:''}; // 쓰러진 보스가 남긴 탄은 끝까지 그 보스의 탄이다: 격파 순간 모두 물방울로 바뀌었다(1-2 18차 심사 연출)
  function bossShot(s){var b=s.boss;if(!Arcade.bossShotOf||s.stage==='wave')return '';if(s.stage==='bossClear'||b&&b.leaving&&s.stage==='card')return shotKept.at===s.stageIndex?shotKept.shot:'';if(!b||!b.present||b.leaving)return '';
    var st=Arcade.STAGES[s.stageIndex];shotKept.at=s.stageIndex;return shotKept.shot=Arcade.bossShotOf(b.actor,bossKey(s),st&&st.scene);}
  /* ── 닷츠 CX-0195QA r1(12-07): 수묵 탄·붓 광선·영웅 뒷모습·명중/폭발 시트. 그림만 바꾸고 판정·수치는 그대로. 시트가 아직 안 왔으면 예전 그림으로 그린다 ── */
  var DOTS_DIR='media/arcade-v43-ink/',dots={},DOTS_FILES={shots:'shot-art',bullets:'bullets-ink-sheet',beam:'beam-ink-tile',beamHead:'beam-ink-head',warnEdge:'warn-ink-edge',hit:'fx-hit-ink',mobBurst:'fx-mob-burst-ink',bossBurst:'fx-boss-burst-ink',cloud:'hero-cloud-sheet',gunner:'hero-memory-sheet','hero-seoha':'hero-seoha-sheet','hero-seoha-b':'hero-seoha-b-sheet'},DOTS_AGE={gunner:'20270113','hero-seoha':'20270113','hero-seoha-b':'20270113'}; // 그림이 바뀐 시트는 주소에 날짜를 달아 옛 사본을 피한다
  var DOTS_ROW={leaf:0,moon:1,star:2,facet:3,scale:3,chain:4,clock:5,gear:6,feather:7,dagger:8,sword:8,needle:8,nib:8,skull:9};
  var DOTS_FX={hit:[6,96,14],mobBurst:[8,128,26],bossBurst:[12,256,54]},inkFx=[];
  var fgWhole={},Wings=Ink&&global.HapilInkWings||null,wingAt=0,wingRect=null,wingsOn=false; // PC 양옆의 옆벽(ink-wings-v43.js)
  var DOT_ORB=[[10,5.0],[11,2.7],[12,1.76]],dotOrbs={},fgArt={},fgK=.94,fgPanel=1,fgNear=[1,1];
  /* 한지빛 후광(5차 심사: 회색·먹 탄이 어두운 적·회녹 배경에 묻힌다): 적 탄 그림 둘레에 한지색 번짐을 한 겹 깔아 어떤 바탕에서도 윤곽이 선다. 판정·크기는 그대로(그림 칸 안에서만). */
  function inkHalo(sp,deepen){if(!Ink||!sp||!sp.image||sp.halo||lite)return sp;try{var w=sp.image.width,h=sp.image.height,c=offscreen(w,h),g=c.getContext('2d');if(Ink.raw)Ink.raw(1);g.shadowColor='rgba(252,246,230,.95)';g.shadowBlur=2.6*scale;g.drawImage(sp.image,0,0);g.drawImage(sp.image,0,0);g.shadowBlur=0;g.shadowColor='transparent';g.drawImage(sp.image,0,0);if(deepen){g.globalCompositeOperation='multiply';g.drawImage(sp.image,0,0);g.globalCompositeOperation='source-over';}if(Ink.raw)Ink.raw(-1);sp.image=c;sp.halo=true;}catch(e){}return sp;}
  function dotOrb(size,color){if(!Ink||!dots.bullets||size>2)return null;var k=size+':'+(color|0)%4,o=dotOrbs[k];if(o)return o;var d=DOT_ORB[size],r=Arcade.SIZE_RADIUS[size]*(state?state.sizeScale:compact?1.25:1)*(SMALL_GROW[size]||1),half=r*d[1]*1.08,c=offscreen(half*2*scale,half*2*scale),g=c.getContext('2d');
    if(Ink.raw)Ink.raw(1);g.drawImage(dots.bullets,(4+(color|0)%4)*64,d[0]*64,64,64,0,0,half*2*scale,half*2*scale);if(Ink.raw)Ink.raw(-1);return dotOrbs[k]=inkHalo({image:c,half:half});}
  /* 중경 안개(6차 심사 환경 7.1: 가운데 통로가 평평하고 깊이가 좌우 띠 한 겹뿐): 한지빛 안개 두 겹이 배경보다 빠르게, 서로 다른 속도로 흘러 배경과 근경 사이에 층을 만든다. 밝은 안개뿐이라 탄·장판 대비를 낮추지 않고, 보스 장판 동안에는 걷힌다. */
  var mistTex={},mistK=0;
  function mistTexture(tone){if(mistTex[tone])return mistTex[tone];var c=offscreen(256,512),g=c.getContext('2d'),seed=7,rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647;},i;
    for(i=0;i<18;i++){var rx=40+rnd()*50,x=rx+rnd()*(256-rx*2),y=rnd()*512,a=.1+rnd()*.16,k;for(k=-1;k<=1;k++){var cy=(y+k*512)/.55,gr=g.createRadialGradient(x,cy,2,x,cy,rx);gr.addColorStop(0,'rgba('+tone+','+a+')');gr.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=gr;g.save();g.scale(1,.55);g.fillRect(x-rx,cy-rx,rx*2,rx*2);g.restore();}} // 세로로 눌린 안개 덩이: 위아래는 이어지고(±512 복제) 좌우는 칸 안에 둬 이음새가 없다
    return mistTex[tone]=c;}
  /* 안개 두 겹(채색 중에는 네 겹)을 판 전체에 늘여 찍으면 화면 네 장을 칠하는 값이었다(12-31 렉). 원래 흐린 그림이라 작은 판에 모아 섞고 한 번만 얹는다 */
  var MIST_K=.5,MIST_EVERY=2,mistLayer=null,mistDye=0,mistTick=0,mistFor=-1,mistTurn=0; // 흐린 그림이라 두 프레임에 한 번만 다시 섞는다(빛 판과 같은 크기)
  function mistTiles(g,s,dye,y0,y1){
    var pass,share,L,off,h=640,w=W+80,t,sx,y;
    for(pass=0;pass<2;pass++){share=pass?dye:1-dye;if(share<.02)continue;t=mistTexture(pass?Hue.mistColor(s,Arcade.STAGES):'252,248,238'); // 채색이 짙으면 안개도 그 부의 옅은 색을 띤다
      for(L=0;L<2;L++){off=(mistTick*(L?1.05:.62))%h;g.globalAlpha=(L?.1:.15)*mistK*share;sx=-40+Math.sin(mistTick*.004+L*2)*18;g.save();g.translate(L?sx+w:sx,off);g.scale((L?-w:w)/256,h/512);g.fillStyle=t.tile||(t.tile=g.createPattern(t,'repeat-y'));g.fillRect(0,(y0-off)*512/h,256,(y1-y0)*512/h);g.restore();}}
  }
  function drawMidMist(s){if(!Ink||lite||!Ink.raw)return;mistK+=((s.stage==='card'?0:1)-mistK)*.03;if(s.stage==='card'||mistK<.02){if(partLight){ctx.save();Ink.raw(1);ctx.globalCompositeOperation='source-over';layLight(ctx,SHAKE_PAD);Ink.raw(-1);ctx.restore();}return;} /* 보스전에는 안개를 걷는다: 보스 구름·장판이 주인공이고, 장판 대비 검사(9스테이지 점 318,414)가 배경 밝기 5 차이로도 갈린다 */var dye=Hue&&s.hue?Hue.mist(s,mode==='playing'?Math.min(.05,drawnFor||0):0):0,P=SHAKE_PAD;mistDye=dye;
    if(!mistLayer)mistLayer=offscreen(Math.ceil((W+P*2)*MIST_K),Math.ceil((H+P*2)*MIST_K));var g=mistLayer.getContext('2d'),fresh=mistFor!==s.stageIndex||!(mistTurn++%MIST_EVERY);Ink.raw(1);
    if(!fresh){if(partLight){lastLight.at=visual;partLight=null;}}else{mistFor=s.stageIndex;mistTick=s.tick;
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='copy';g.globalAlpha=0;g.fillStyle='#000000';g.fillRect(0,0,mistLayer.width,mistLayer.height);g.globalCompositeOperation='source-over';g.setTransform(MIST_K,0,0,MIST_K,P*MIST_K,P*MIST_K);layLight(g,P);
    mistTiles(g,s,dye,-P,H+P);}
    ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(mistLayer,-P,-P,mistLayer.width/MIST_K,mistLayer.height/MIST_K);
    Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;}
  /* 스테이지마다 서는 근경(12-31 2차 심사: 한 부의 아홉 스테이지가 같은 벽이고, 눈 덮인 숲에 촛대 달린 실내 벽이 섰다). 그려 둔 열여섯 폭을 그 스테이지의 장소에 맞춰 짝짓는다.
     숫자 = 부 그림, l·r = 왼쪽·오른쪽 폭. 제 쪽이 아니면 좌우를 뒤집어 쓴다. 순서는 STAGES 와 같다 */
  var FG_STAGE=('1l1r 1r1l 1l4r 6l1r 1l6r 6l6r 1r6r 2l2r 2r2l 6r2r '+'2l2r 2l2l 2r2r 2l2r 2r2l 2l5r 4r1r 6l2r 6r6l 3l3r '+'3r3l 6r3r 3l3l 3r3r 3l3r 5l3r '+'8r4r 6l4r 4l4r '+
    '3l5r 5l5r 5r5r 2l5r 5l5l 3r5r 5l1r 6l5r 5r6r 5l6l '+'6l6r 6r6r 6l3r '+'7l7r 2l7r 7r7r 7l7l '+'8l8r 6l8r 7l8r 8r8r 8l8l 8l8r').split(' ');
  /* 근경의 안쪽 끝을 물에 풀어 준다: 원화가 세로로 곧게 잘려 있어 벽 옆에 자로 그은 줄이 섰다(12-31). 그림마다 한 번만 한다 */
  function feather(im,right){
    var lit=false;try{var w=im.width,h=im.height,c=offscreen(w,h),g=c.getContext('2d'),m=mist(h,w,false,w+(right?7:3),.6);if(Ink.raw){Ink.raw(1);lit=true;}g.drawImage(im,0,0);g.globalCompositeOperation='destination-in';
      if(right){g.translate(w,0);g.rotate(Math.PI/2);}else{g.rotate(Math.PI/2);g.scale(1,-1);}g.drawImage(m,0,0,h,w);return c;}catch(e){return im;}finally{if(lit)Ink.raw(-1);}
  }
  function loadForeground(key){if(!Ink||lite||typeof Image==='undefined'||!key)return;for(var k=0;k<2;k++){var id=key.substr(k*2,2);if(!fgArt[id])(function(id){fgArt[id]=1;try{var im=new Image();im.onload=function(){fgArt[id]=feather(im,id.charAt(1)==='r');fgWhole[id]=im;};im.src=DOTS_DIR+'fg-ch'+id.charAt(0)+'-'+(id.charAt(1)==='l'?'left':'right')+'.webp';}catch(e){}})(id);}}
  /* 닷츠 r2 근경(부마다 좌우 한 쌍, 160×640 세로 이음): 양옆 가장자리에서 배경보다 느리게 흐른다. 가운데 통로와 판정은 건드리지 않는다. */
  /* 부마다 다른 빛(ink-light-v43). 보스가 서면 구석이 어두워지고, 큰 장판이 깔리면 물러선다 */
  /* 부마다 다른 빛(ink-light-v43.js). 양옆 먹 그늘(drawEdgeShade)도 같은 작은 판에 섞고, 잡몹 구간에서는 안개 판에 실어 보내 화면을 덮는 덧칠을 늘리지 않는다 */
  var NIGHT={4:1,26:.7,27:.8,28:.9,35:.85,38:.8,45:1},LIGHT_AS={30:7,31:1,51:9}; // 밤인 스테이지: 되살아난 밤, 4부의 세 밤, 망각의 묘지, 세이렌의 달밤 바다, 옥상 · LIGHT_AS: 바깥인데 높은 창살 빛이 들던 두 곳(31 모래 길, 32 숲)
  var lastLight={image:null,alpha:0,at:-1},partLight=null,partLightOpt={edge:function(g,w,h,k){sideShade(g,w,h,Math.min(1,k*Math.min(.42,edgeK)));}};
  /* 여정의 깊이(0~1): 부의 첫 스테이지는 환하고, 끝으로 갈수록 가장자리가 잠긴다. 부의 마지막 보스는 가장 깊고, 마지막 부는 처음부터 어둡다 */
  var DEPTH=(function(){var n={},at={};Arcade.STAGES.forEach(function(g){n[g.part]=(n[g.part]||0)+1;});return Arcade.STAGES.map(function(g){var k=at[g.part]=(at[g.part]||0)+1,u=n[g.part]>1?(k-1)/(n[g.part]-1):1;return +(k===n[g.part]?1:Math.min(.8,(g.part>7?.34:.04*g.part)+.42*u)).toFixed(2);});})();
  function drawPartLight(s){var L=global.HapilInkLight,g=Arcade.STAGES[s.stageIndex],o=partLightOpt;partLight=null;if(!L||!Ink||!Ink.raw||lite||!g)return;edgeStep(s);
    o.night=NIGHT[s.stageIndex]||0;o.deep=DEPTH[s.stageIndex]||0;o.part=o.night?4:LIGHT_AS[s.stageIndex]||g.part;o.flip=!!(s.stageIndex&1);o.spot=(s.stageIndex>>1)+g.part;o.near=landNear;o.now=visual;o.boss=!!(s.boss&&s.boss.present&&!s.boss.mid);o.calm=!!(Phase2&&Phase2.active&&Phase2.active(s));o.raw=Ink.raw;partLight=L.mixed(o);}
  function layLight(g,pad){if(!partLight)return;lastLight.image=partLight.image;lastLight.alpha=partLight.alpha;lastLight.at=visual;lastLight.pad=pad;g.globalAlpha=partLight.alpha;HapilInkLight.lay(g,partLight.image,pad,false);partLight=null;}
  function drawForeground(s){var g=Arcade.STAGES[s.stageIndex],part=g?g.part:0;if(!Ink||lite||!part)return;var key=FG_STAGE[s.stageIndex]||part+'l'+part+'r';loadForeground(key);if(s.stage!=='wave')loadForeground(FG_STAGE[s.stageIndex+1]);
    var card=s.stage==='card'||s.stage==='intro',px=s.player.x,want; // 보스 고유 장판이 깔리면 근경은 물러선다(브라우저 검사: 짙은 근경 위에서 장판 대비 20 미만이던 점 318,414)
    fgK+=((card?.72:.94)-fgK)*.04;fgPanel+=((Phase2&&Phase2.active&&Phase2.active(s)?.42:1)-fgPanel)*.07;ctx.save(); // 큰 공격 동안에는 옅게만 물러선다(한 순간에 벽이 사라지면 화면이 끊겨 보였다)
    if(Ink.raw)Ink.raw(1);
    for(var sd=0;sd<2;sd++){want=Math.max(0,Math.min(1,((sd?W-px:px)-34)/56));fgNear[sd]+=(.74+.26*want*want*(3-2*want)-fgNear[sd])*.12;} // 영웅이 그 가장자리로 들어가면 벽은 조금만 옅어지고, 영웅 둘레에만 운무가 낀다(nearFog). 벽 전체가 화면 높이만큼 바래던 것을 고쳤다(1-2 19차 심사 공간)
    fgTiles(s,key,-SHAKE_PAD,H+SHAKE_PAD);
    if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;}
  /* 벽의 짜임(12-31 4차 심사 공간: 같은 간격으로 되풀이되고 좌우가 늘 같은 무게다). 자리 번호로 고른 값이라 스테이지마다 다르고, 판 안과 여백이 같다.
     네 가지 틀: 양쪽 다 성긴 곳, 왼쪽이 무거운 곳, 오른쪽이 무거운 곳, 엇갈려 서는 곳. 빈 자리에서는 길이 옆으로 트인다 */
  var WALL_LAY=[[.34,.34],[.04,.56],[.56,.04],[.2,.2]];
  function wallRoll(a,b,c){var q=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-Math.floor(q);}
  /* 트인 쪽(1-1: 한 스테이지를 이어서 보면 80초 내내 양옆이 똑같이 막힌 복도였다): 구간이 바뀔 때마다 한쪽 벽이 운무에 묻혀 트인다. 좌우가 번갈아 비고, 양쪽 다 선 구간과 섞인다.
     산수화의 구름 띠처럼 한지빛이 벽을 덮고 안쪽 끝은 뭉게뭉게 풀린다. 그림만이며 탄이 지나는 가운데는 건드리지 않는다. */
  var bank=[0,0],bankArt=null; // bankArt = {st, far, cv, steps}: 이 스테이지의 운무 한 폭. 한 프레임에 한 걸음씩 칠해 두고 다 되면 쓴다
  // 첫 구간은 스테이지 셋 중 하나가 양쪽 벽, 나머지는 한쪽이 트인 채로 연다. 그 뒤 잡몹 구간은 트인 쪽이 번갈아 바뀌고, 중간보스 때는 양쪽 벽이 돌아와 무대를 조인다
  function openSide(st,k,kind){var q=st%3;if(kind!=='wave'||!k&&!q)return 0;return (k+(q?q-1:st&1))%2+1;}
  function bankStep(s,dt){
    var st=Arcade.STAGES[s.stageIndex],seg=Arcade.SEGMENTS[s.seg],home=!!st&&!!seg&&seg.stage===s.stageIndex&&!landBoss&&!(Phase2&&Phase2.active&&Phase2.active(s)),m=home?openSide(s.stageIndex,s.seg-st.first,seg.kind):0,i,w,far=landArt[s.stageIndex]&&landArt[s.stageIndex].far||null;
    if(!Ink||!Ink.raw||lite)return;if(!bankArt||bankArt.st!==s.stageIndex||far&&!bankArt.far&&bank[0]+bank[1]<.02){if(bankArt)dropCanvas(bankArt.cv);bankArt=bankPaint(s.stageIndex,far);bank[0]=bank[1]=0;} // 먼 풍경이 늦게 오면 운무가 걷혀 있을 때 다시 칠한다
    if(bankArt.steps.length){Ink.raw(1);bankArt.steps.shift()();Ink.raw(-1);return;}
    if(!far&&landArt[s.stageIndex]===1&&(bankArt.wait+=dt)<8)return; // 먼 풍경이 오는 중이면 잠깐 기다린다
    for(i=0;i<2;i++){w=m===i+1?1:0;bank[i]+=Math.max(-dt*.45,Math.min(dt*.45,w-bank[i]));}
  }
  var BANK_H=900; // 화면(약 780)보다 길다: 한 화면에 같은 표지가 두 번 서지 않는다
  function bankPaint(st,far){ // 168×900(위아래로 이어진다): 한지빛 운무. 그 속에 먼 풍경을 비추면 정면으로 선 탑과 창이 영웅 옆 바닥에 한 번 더 깔렸다(1-2 17차 심사 공간): 먼 풍경은 판 위쪽 한 장뿐이다
    var tint=Hue&&Hue.mistColor?Hue.mistColor({stageIndex:st},Arcade.STAGES).split(','):[250,244,230],tone=[250,244,230].map(function(v,i){return Math.round(v*.7+tint[i]*.3);}).join(','),c=offscreen(336,BANK_H*2),g=c.getContext('2d'),steps=[],seed=23+st*7,n;
    function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    function puff(n,lo,hi){return function(){for(var i=0;i<n;i++){var rx=20+rnd()*36,x=16+92*Math.pow(rnd(),.8),y=lo+rnd()*(hi-lo),a=.16+rnd()*.3,k;if(x+rx>166)rx=166-x;
      for(k=-1;k<=1;k++){var cy=y+k*BANK_H;if(cy+rx<0||cy-rx>BANK_H)continue;cy/=.62;var q=g.createRadialGradient(x-rx*.1,cy-rx*.18,rx*.1,x,cy,rx);q.addColorStop(0,'rgba('+tone+','+a+')');q.addColorStop(.62,'rgba('+tone+','+a*.8+')');q.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=q;g.save();g.scale(1,.62);g.fillRect(x-rx,cy-rx,rx*2,rx*2);g.restore();}}};}
    steps.push(function(){g.scale(2,2);var l=g.createLinearGradient(0,0,168,0);l.addColorStop(0,'rgba('+tone+',.9)');l.addColorStop(.3,'rgba('+tone+',.74)');l.addColorStop(.62,'rgba('+tone+',.2)');l.addColorStop(.86,'rgba('+tone+',0)');g.fillStyle=l;g.fillRect(0,0,168,BANK_H);});
    for(n=0;n<17;n++)steps.push(puff(4,0,BANK_H));
    return {st:st,far:far,cv:c,steps:steps,wait:0};
  }
  function bankLay(s,sd,y0,y1){
    var a=bank[sd];if(a<.02||!bankArt||bankArt.steps.length)return;a=.44*a*a*(3-2*a)*(1-.5*(NIGHT[s.stageIndex]||0)); // 벽이 운무에 다 지워지지 않고 뒤에 비친다(1-2 14차 심사 공간: 한쪽이 텅 비었다)
    var off=(wayWall*.62+sd*430+s.stageIndex*137)%BANK_H;if(!bankArt.tile)bankArt.tile=ctx.createPattern(bankArt.cv,'repeat-y');if(!bankArt.tile)return;
    // 조각을 이어 붙이면 겹친 반 줄이 흰 가로선으로 섰다(1-1 6차 심사 네 분야). 되풀이 무늬로 한 번에 칠한다
    ctx.save();ctx.globalAlpha=a;ctx.translate(sd?W+SHAKE_PAD:-SHAKE_PAD,off);ctx.scale(sd?-.5:.5,.5);ctx.fillStyle=bankArt.tile;ctx.fillRect(0,(y0-off)*2,336,(y1-y0)*2);ctx.restore();
    ctx.globalAlpha=1;
  }
  /* 빛이 드는 쪽: 부마다 정한 빛(ink-light-v43 의 LIT)에서 읽는다. -1 왼쪽, 1 오른쪽, 0 한가운데(뒤나 아래에서 번지는 빛). 보스의 테두리 빛과 벽 그림자가 같은 값을 쓴다 */
  var LIGHT_FROM=[0,-1,0,0,1,-1,0,1,0,0];
  function lightSide(st){var g=Arcade.STAGES[st],k=LIGHT_FROM[NIGHT[st]?4:LIGHT_AS[st]||g&&g.part||0]||0;return st&1?-k:k;}
  /* 벽의 옷과 그림자(1-2 23차 심사 공간 "바닥의 큰 그림자에 주인이 없다", "바깥 기둥이 안쪽 벽과 다른 그림처럼 겹친다"): 벽은 그 스테이지의 그늘 색을 입고, 빛이 드는 쪽 벽은 제 모양 그대로 길 위에 그림자를 눕힌다.
     벽과 함께 흐르므로 누구의 그림자인지 바로 보인다. 길 한가운데로 갈수록 스러진다. 스테이지마다 한 번만 굽는다 */
  var wallDress={st:-1},CAST_W=250,CAST_H=430;
  function dressedWall(id,st,im){
    if(wallDress.st!==st){for(var k in wallDress)if(wallDress[k]&&wallDress[k].art){dropCanvas(wallDress[k].art);dropCanvas(wallDress[k].cast);dropCanvas(wallDress[k].foot);}wallDress={st:st};}
    var d=wallDress[id];if(d&&d.im===im)return d;var tone=(Hue&&Hue.shadeColor?Hue.shadeColor({stageIndex:st},Arcade.STAGES):'40,34,42'),t=tone.split(',').map(Number),w=im.width,h=im.height,right=id.charAt(1)==='r',c=offscreen(w,h),g=c.getContext('2d'),q,o,i;
    g.drawImage(im,0,0);g.globalCompositeOperation='color';g.globalAlpha=.5;g.fillStyle='rgb('+t.map(function(v){return Math.min(255,Math.round(v*1.5+30));}).join(',')+')';g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';g.globalAlpha=1;g.drawImage(im,0,0);
    function layWall(long,deep,soft){ // 벽 그림(84×336)을 길 쪽으로 눕힌다. 왼쪽 벽 기준으로 굽고 오른쪽은 뒤집어 쓴다
      o=offscreen(CAST_W,CAST_H);var z=o.getContext('2d');if('filter' in z)z.filter='blur('+soft+'px)';z.save();z.transform(long,long*.34,0,1,0,0);if(right){z.translate(84,0);z.scale(-1,1);}for(i=0;i<2;i++)z.drawImage(im,0,0,84,336);z.restore();z.filter='none';
      z.globalCompositeOperation='source-in';q=z.createLinearGradient(0,0,84*long,0);q.addColorStop(0,'rgba('+tone+','+deep+')');q.addColorStop(.42,'rgba('+tone+','+deep*.78+')');q.addColorStop(1,'rgba('+tone+',0)');z.fillStyle=q;z.fillRect(0,0,CAST_W,CAST_H);return o;}
    return wallDress[id]={im:im,art:c,cast:layWall(2.7,.5,1.4),foot:layWall(1.34,.4,2.4)};
  }
  function fgTiles(s,key,y0,y1){
    var w=84,h=336,st=s.stageIndex,lay=WALL_LAY[(st*7+(st>>2))%4],q=openK*openK*(3-2*openK);
    for(var sd=0;sd<2;sd++){
      var thin=1-.3*bank[sd],gap=h*(.86+.3*wallRoll(st,sd,1)),shift=wayWall+gap*(sd?.47:0)+st*61,n,n0=Math.floor((y0-shift)/gap)-1,n1=Math.ceil((y1-shift)/gap)+1,from=lightSide(st),lit=from===(sd?1:-1); // n = 자리 번호
      for(var pass=0;pass<2;pass++)for(n=pass?n0:n0-1;n<=n1;n++){ // 그림자를 모두 눕힌 뒤 벽을 세운다
        var skip=wallRoll(st,n,sd+2)<lay[sd]&&wallRoll(st,n-1,sd+2)>=lay[sd],k=.84+.3*wallRoll(st,n,sd+5),y=shift+n*gap+(wallRoll(st,n,sd+8)-.5)*46;if(y+(pass?h:CAST_H)*k<y0||y>y1)continue;
        if(skip&&pass){ // 벽이 빈 자리에는 그곳의 물건이 옅게 선다(tools/build-landmarks-v43.py 아래 칸). 양쪽이 같은 물건을 세우지 않고, 보스 뒤의 풍경이 서면 물러난다: 같은 물건이 한 화면에 둘이면 복사한 티가 났다(1-1)
          var set=landArt[st],thing=set&&set.set&&landK<.3&&set.set[(st+(sd?2:n&1))%3],tk=.86+.4*wallRoll(st,n,sd+20),tx=12+26*wallRoll(st,n,sd+23)-q*26;if(thing){
          ctx.globalAlpha=(.72-.22*q)*(1-landK)*fgPanel*fgNear[sd]*thin;ctx.save();ctx.translate(sd?W-tx:tx,y+h*k*.5);if(sd)ctx.scale(-1,1);ctx.drawImage(thing,-58*tk,-100*tk,160*tk,200*tk);ctx.restore();continue;}} // 먼 풍경이 서 있으면 물건 대신 물러선 벽이 옅게 이어진다
        var own=wallRoll(st,n,sd+11)<.68?sd:1-sd,id=key.substr(own*2,2),im=fgArt[id],turn=id.charAt(1)!==(sd?'r':'l');if(!im||!im.width)continue;
        var out=14+q*20+6*wallRoll(st,n,sd+14)+(skip?30:0),ww=w*k,dress=dressedWall(id,st,im);im=dress.art; // 빈 자리의 벽은 비치는 유령이 아니라 한 걸음 물러선 벽이다
        if(!pass){ctx.globalAlpha=(lit?1:.8)*fgPanel*thin;ctx.save();ctx.translate(sd?W+out:-out,y);ctx.scale(sd?-k:k,k);ctx.drawImage(lit?dress.cast:dress.foot,0,0);ctx.restore();continue;}
        ctx.globalAlpha=fgK*fgPanel*fgNear[sd]*thin;
        if(turn){ctx.save();ctx.translate(sd?W+out:ww-out,0);ctx.scale(-1,1);ctx.drawImage(im,0,y,ww,h*k);ctx.restore();}else ctx.drawImage(im,sd?W-ww+out:-out,y,ww,h*k);
        if(Wings&&Wings.LAMPS&&Wings.LAMPS[id])lampsOf(Wings.LAMPS[id],sd?W-ww+out:-out,y,ww,h*k,turn,ctx.globalAlpha,n*3+sd);
      }
      bankLay(s,sd,y0,y1);nearFog(s,sd,y0,y1);
    }
    ctx.globalAlpha=1;}
  /* 벽에 걸린 등롱과 촛대가 빛을 낸다(1-2 19차 심사 조명·공간: 그려 둔 등이 꺼져 있었다). 불씨 하나, 둘레의 달무리, 그 아래 바닥에 떨어진 빛. 저마다 다른 박자로 숨 쉰다 */
  var lampArt=null;
  function lampsOf(L,x,y,w,h,turn,a,seed){
    if(!lampArt)lampArt=Wings.lamp(128);var i,q,u,v,k,r;
    for(i=0;i<L.length;i++){q=L[i];u=x+(turn?1-q[0]:q[0])*w;v=y+q[1]*h;k=q[2]*(.86+.1*Math.sin(visual*2.3+seed*1.7+i*2.1)+.04*Math.sin(visual*7.1+seed+i));r=58*q[2]+14;
      ctx.globalAlpha=Math.min(1,a*k);ctx.drawImage(lampArt,u-r,v-r,r*2,r*2);ctx.globalAlpha=a*k*.55;ctx.drawImage(lampArt,u+(x<W/2?30:-30)-r*1.8,v+r*.5,r*3.6,r*1.7);}
    ctx.globalAlpha=a;
  }
  /* 판 끝으로 들어간 영웅의 둘레에만 끼는 운무: 벽은 그대로 서 있고 영웅과 탄이 지나는 자리만 밝아진다 */
  var fogBlob=null;
  function nearFog(s,sd,y0,y1){
    var k=(1-fgNear[sd])/.26,p=s.player,rx=78,ry=128,g,q;if(k<.04||p.y+ry<y0||p.y-ry>y1)return;
    if(!fogBlob){fogBlob=offscreen(96,96);g=fogBlob.getContext('2d');q=g.createRadialGradient(48,48,0,48,48,48);[[0,.66],[.4,.58],[.72,.24],[1,0]].forEach(function(e){q.addColorStop(e[0],'rgba(244,237,222,'+e[1]+')');});g.fillStyle=q;g.fillRect(0,0,96,96);}
    ctx.globalAlpha=Math.min(1,k)*(1-.55*(NIGHT[s.stageIndex]||0));ctx.drawImage(fogBlob,(sd?W-8:8)-rx,p.y-10-ry,rx*2,ry*2);ctx.globalAlpha=1;
  }
  function loadDots(){if(!Ink||typeof Image==='undefined')return;if(Hue)Hue.start();if(Brush)Brush.load();if(GlyphInk)GlyphInk.load();Object.keys(DOTS_FILES).forEach(function(k){try{var im=new Image(),left=3,src=DOTS_DIR+DOTS_FILES[k]+'.webp'+(DOTS_AGE[k]?'?v='+DOTS_AGE[k]:'');im.onerror=function(){if(left-->0)setTimeout(function(){im.src=src;},2000);};im.onload=function(){dots[k]=im;if(k==='bullets'||k==='shots'){skinSprites={};dotOrbs={};}};im.src=src;}catch(e){}});}
  function dotsBullet(row,radius,kind,color){
    var compactShape=kind==='nib'||kind==='hook'||kind==='split'||kind==='facet',u=radius*(compactShape?1.35:kind==='star'?STAR_U:1.9),half=u*1.75,c=offscreen(half*2*scale,half*2*scale),g=c.getContext('2d',BAKE);
    g.translate(half*scale,half*scale);if(!(SHOT_UPRIGHT[kind]||SHOT_SPIN[kind]||kind==='star'))g.rotate(Math.PI/2); // 시트는 위쪽(−Y)이 앞, 게임 그림은 +X 가 앞
    if(Ink.raw)Ink.raw(1);if(Bullets)g.drawImage(dots.bullets,256,row*64,64,51,-half*scale,-half*scale,half*2*scale,half*2*scale*51/64); // 칸 아래 13줄은 몸에서 떨어진 꼬리 얼룩이라 자른다
    else g.drawImage(dots.bullets,(4+(color|0)%4)*64,row*64,64,64,-half*scale,-half*scale,half*2*scale,half*2*scale);if(Ink.raw)Ink.raw(-1); // 4~7칸 = 진한 먹("가장 검은 것 = 위험")
    return {image:c,half:half};
  }
  /* 문양 탄(12-25): 납작한 도형 대신 먹 원화 한 칸을 판정에 맞춘 크기(u)로 옮긴다. 그림판이 아직 안 왔으면 예전 도형으로 그린다. */
  function artBullet(at,kind,radius,shade){
    var A=Bullets.ART,u=radius*(kind==='talisman'?1.5:radius>9?1.3:radius>5?1.6:1.75),reach=u*1.6+RIM_ROOM,c=offscreen(reach*2*scale,reach*2*scale),w=c.width,g=c.getContext('2d',BAKE),n=A.cell*u/A.unit*scale;
    // 두 배로 한 번 놓고 꼭 반으로 줄인다: 한 번에 줄이면 브라우저가 반으로 줄여 둔 그림을 다시 늘려 써서 가운데 크기만 흐려졌다(12-25 3차 심사)
    var big=offscreen(w*2,w*2),b=big.getContext('2d');b.imageSmoothingQuality='high';g.imageSmoothingQuality='low';
    if(Ink.raw)Ink.raw(1);b.drawImage(dots.shots,at%A.cols*A.cell,Math.floor(at/A.cols)*A.cell,A.cell,A.cell,w-n,w-n,n*2,n*2);g.drawImage(big,0,0,w,w);if(Ink.raw)Ink.raw(-1);
    try{var d=g.getImageData(0,0,w,w);Bullets.wash(d.data,shade);Bullets.rim(d.data,w,w,RIM*scale,RIM_GLOW*scale);g.putImageData(d,0,0);}catch(e){} // 픽셀을 못 읽으면(파일로 연 판) 테 없이 쓴다
    return {image:c,half:w/2/scale};
  }
  /* 수묵 탄 한 벌(12-24, src/ink-bullets-v43.js). 구슬·쌀알·문양 탄을 같은 먹, 같은 한지 테로 굽는다. 판정은 그대로이고, 그림 크기는 판정보다 지나치게 커 보이던 문양 탄만 줄였다.
     픽셀을 못 읽으면(파일로 열었을 때의 시트) 테 없이 그 그림을 쓴다. */
  function inkBake(sp,shade,lift){
    if(!sp||!sp.image)return sp;
    try{var c=sp.image,w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h),out=offscreen(w,h);Bullets.tone(d.data,w,h,shade,lift);Bullets.rim(d.data,w,h,RIM*scale,RIM_GLOW*scale);out.getContext('2d').putImageData(d,0,0);sp.image=out;sp.halo=true;}catch(e){}
    return sp;
  }
  function inkDrop(size,color,form){ // 구슬·쌀알·큰 방울. form = 먹점 네 가지(쌀알과 큰 방울은 한 가지)
    if(size===SHAPE_RICE||size===SHAPE_BUBBLE)form=0;var shade=SHOT_SHADE[color]|0,kin=state?Math.max(0,((Arcade.STAGES[state.stageIndex]||{}).part|0)-1):0,key=size+':'+shade+':'+(form|0)+':'+kin,sp=inkDrops[key];if(sp!==undefined)return sp;
    try{var r=Arcade.SIZE_RADIUS[size]*(state?state.sizeScale:compact?1.25:1)*(SMALL_GROW[size]||1)*DROP_FIT[size],long=size===SHAPE_RICE?r*2.5:r,dab=size!==SHAPE_RICE&&size!==SHAPE_BUBBLE,half=long*(dab?Bullets.REACH:1.1)+RIM_ROOM,n=Math.ceil(half*2*scale),c=offscreen(n,n),g=c.getContext('2d'),d=g.createImageData(n,n),seed=size*31+shade*7+3;
      if(size===SHAPE_RICE)Bullets.rice(d.data,n,n,r*scale,long*scale,shade);else if(size===SHAPE_BUBBLE)Bullets.bubble(d.data,n,n,r*scale,shade,seed);else Bullets.pearl(d.data,n,n,r*scale,size===2?1:size?.45:0,shade,seed,form|0,kin);
      Bullets.rim(d.data,n,n,RIM*scale,RIM_GLOW*scale);g.putImageData(d,0,0);sp={image:c,half:n/2/scale,turn:dab,body:dab?r*1.5+RIM_ROOM:0};}catch(e){sp=null;}
    return inkDrops[key]=sp;
  }
  // 탄 한 알의 그림. skin 은 문양 이름(없으면 구슬). null 이면 부르는 쪽이 예전 구슬(orbs)을 쓴다
  function shotSpriteOf(skin,size,color,form){return skin?skinOfBullet(skin,color,size):Bullets&&DROP_FIT[size]?inkDrop(size,color,form):dotOrb(size,color);}
  /* 넓은 한지 테(기억 난사가 깔린 동안): 동그란 받침 대신 그 탄의 모양을 그대로 넓힌 여백 */
  function wideRim(sp){
    if(sp.wide!==undefined)return sp.wide;
    try{var pad=Math.ceil(4*scale),w=sp.image.width+pad*2,c=offscreen(w,w),g=c.getContext('2d',BAKE),d;if(Ink.raw)Ink.raw(1);g.drawImage(sp.image,pad,pad);if(Ink.raw)Ink.raw(-1);d=g.getImageData(0,0,w,w);Bullets.rim(d.data,w,w,.55*scale,1.25*scale,true);var out=offscreen(w,w);out.getContext('2d').putImageData(d,0,0);sp.wide={image:out,half:sp.half+pad/scale};}catch(e){sp.wide=null;}
    return sp.wide;
  }
  function addInkFx(k,x,y,size,rot){if(dots[k]&&inkFx.length<40)inkFx.push({k:k,x:x,y:y,size:size,rot:rot||0,age:0});}
  function drawInkFx(){
    if(!inkFx.length)return;ctx.save();if(Ink&&Ink.raw)Ink.raw(1);ctx.globalCompositeOperation='source-over';
    for(var i=inkFx.length-1;i>=0;i--){var f=inkFx[i],d=DOTS_FX[f.k],fr=Math.floor(f.age/d[2]*d[0]);f.age++;if(fr>=d[0]||!dots[f.k]){inkFx.splice(i,1);continue;}
      ctx.globalAlpha=.92;ctx.save();ctx.translate(f.x,f.y);if(f.rot)ctx.rotate(f.rot);ctx.drawImage(dots[f.k],fr*d[1],0,d[1],d[1],-f.size/2,-f.size/2,f.size,f.size);ctx.restore();}
    if(Ink&&Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  /* 영웅의 몸짓(12-31): 필살기의 박자와 마지막 한 획, 보스를 베는 순간, 맞은 순간에 몸이 함께 움직인다. 허리(판정점 12px 아래)를 축으로 기울고 눌리며, 판정점은 제자리다 */
  var cutAt=-9;
  /* 벤 뒤의 몸짓(1-2 21차 심사 연출 "격파 뒤 영웅이 가만히 있다"): 보스가 쓰러지면 한 박 멈췄다가 훌쩍 뛰어 한 바퀴 돌고 내려앉는다. 탄이 없는 사이에만 돌고 판정점은 그대로다 */
  var TURN_AT=.98,TURN_LONG=.86,leapt=0,aloft=-9;
  function flourish(since,o,seoha){
    var u=(since-TURN_AT)/TURN_LONG,c,l;if(!(u>0&&u<1)||!state||state.stage!=='bossClear'||state.boss&&state.boss.mid)return 0;aloft=visual;
    // 22차 심사 VFX "종이를 돌리는 것처럼 납작해진다": 몸을 옆으로 납작하게 돌리지 않고, 웅크렸다가 몸을 늘이며 솟구치고 먹을 튀기며 내려앉는다
    if(u<.2){l=u/.2;l=l*(2-l);o.dy=8*l;o.sy=1-.24*l;o.sx=1+.16*l;leapt=0;return 1;} // 웅크린다
    if(u<.74){l=(u-.2)/.54;c=Math.sin(Math.PI*l);o.dy=-46*c+8*(1-l)*(1-l)*(1-l);o.sy=1+.2*Math.cos(Math.PI*l)*(l<.5?1:.6);o.sx=1-.1*Math.cos(Math.PI*l)*(l<.5?1:.6);o.rot=(seoha?.2:-.2)*Math.sin(TAU*l);o.lean=l<.22||l>.8?0:(seoha?1:-1)*(l<.52?1:-1);o.arc=.03+.14*l;if(leapt<1&&l>.02){leapt=1;addInkFx('hit',state.player.x,state.player.y+24,54,Math.PI/2);}return 1;} // 솟구친다: 딛고 간 자리에 먹이 튄다
    l=(u-.74)/.26;if(leapt<2){leapt=2;addInkFx('hit',state.player.x-15,state.player.y+27,58,Math.PI);addInkFx('hit',state.player.x+15,state.player.y+27,58,0);}c=(1-l)*(1-l);o.dy=9*c;o.sy=1-.26*c*Math.cos(l*5);o.sx=1+.2*c*Math.cos(l*5);return 1; // 내려앉으며 눌렸다 편다
  }
  function heroPose(key){
    if(!HeroFx||!HeroFx.poseAt||!state)return null;var seoha=key!=='gunner',since=visual-cutAt,q=since<.7?{u:since-.02,kick:9,n:0}:HeroFx.poseBeat(state,visual),o=q?HeroFx.poseAt(seoha,q.u,q.kick,q.n):HeroFx.poseAt(seoha,null,9,0),turn=q?0:flourish(since,o,seoha),push=hurtBeat>0&&hurtRing?hurtPush():0;
    if(push){o.rot+=hurtRing.dx*push*.045;o.sy*=1-.012*push;o.lean=hurtRing.dx<-.3?-1:hurtRing.dx>.3?1:0;}
    return o.rot||o.dx||o.dy||o.arm||o.sx!==1||o.sy!==1?o:null;
  }
  function posed(o,x,y,k,go){ctx.save();ctx.translate(x+o.dx*k,y+12+o.dy*k);ctx.rotate(o.rot*k);ctx.scale(1+(o.sx-1)*k,1+(o.sy-1)*k);ctx.translate(-x,-y-12);go();ctx.restore();}
  /* 판 끝에 붙은 영웅은 몸과 구름만 안쪽으로 조금 기댄다(1-2 19차 심사 구도: 휴대폰에서 영웅이 화면 끝에 반쯤 잘렸다). 판정점은 제자리다 */
  function inward(x){return x<26?(26-x)*.5:x>W-26?(W-26-x)*.5:0;}
  /* 서하의 칼 든 팔(1-2 23차 심사 연출·VFX: 큰 획이 지나가는데 영웅은 서 있는 그림 그대로였다): 선 그림에서 팔과 칼만 떼어 어깨를 축으로 휘두른다. 새 그림이 아니라 있는 그림을 나눈 것이다 */
  var SWORD_ARM={'hero-seoha':{at:[151,98],cut:[147,98,157,96,161,108,160,119,164,127,169,134,170,147,174,160,172,168,166,166,160,152,156,144,154,133,152,127,148,118,145,108]},'hero-seoha-b':{at:[155,101],cut:[150,100,160,99,165,108,164,116,167,126,171,134,172,144,176,156,179,166,176,170,171,166,163,150,159,140,157,132,157,124,153,116,147,110]}},armKits={};
  function armKit(key){
    if(armKits[key]!==undefined)return armKits[key];var spec=SWORD_ARM[key],img=dots[key];if(!spec||!img||!Bullets)return armKits[key]=null;
    try{var u=img.naturalHeight||img.height,f=u/256,kit={at:spec.at};['body','arm'].forEach(function(part){
      var c=offscreen(u,u),g=c.getContext('2d',BAKE),r=offscreen(u,u),d,i;if(Ink.raw)Ink.raw(1);g.drawImage(img,0,0,u,u,0,0,u,u);
      g.globalCompositeOperation=part==='arm'?'destination-in':'destination-out';g.fillStyle='#000';g.beginPath();for(i=0;i<spec.cut.length;i+=2)g[i?'lineTo':'moveTo'](spec.cut[i]*f,spec.cut[i+1]*f);g.closePath();g.fill();if(Ink.raw)Ink.raw(-1);
      d=g.getImageData(0,0,u,u);Bullets.rim(d.data,u,u,1.9*u/128,3.2*u/128,true);r.getContext('2d').putImageData(d,0,0);kit[part]=c;kit[part+'Rim']=r;});armKits[key]=kit;
    }catch(e){armKits[key]=null;}
    return armKits[key];
  }
  function drawSwing(kit,o,x,y,z){ // 팔은 망토 아래에서 나온다: 팔 먼저, 몸 나중. 칼이 지나간 자리에는 흰 테를 두른 먹 획이 초승달로 남는다(밝은 섬광에서도 밤에도 보인다)
    var f=z/256,ax=x-z/2+kit.at[0]*f,ay=y-z/2+kit.at[1]*f,rest=1.3,far=72*f*1.2,a=rest+o.arm,seen=ctx.globalAlpha;
    if(o.arc>0&&o.arc<.2){var q=1-o.arc/.2,from=a+Math.min(3.4,(rest+1.05-a))*q;ctx.globalAlpha=seen*Math.min(1,q*1.5);ctx.fillStyle='#fffaf0';crescent(ax,ay,far+4.5,far*.48,a-.04,from+.05);ctx.fillStyle='#16130f';crescent(ax,ay,far+2,far*.6,a,from);ctx.fillStyle='#fffaf0';crescent(ax,ay,far-3,far*.8,a+.05,from-.25);ctx.globalAlpha=seen;}
    ctx.save();ctx.translate(ax,ay);ctx.rotate(o.arm);ctx.scale(1.2,1.2);ctx.translate(-ax,-ay);ctx.drawImage(kit.armRim,x-z/2,y-z/2,z,z);ctx.drawImage(kit.arm,x-z/2,y-z/2,z,z);ctx.restore();
    ctx.drawImage(kit.bodyRim,x-z/2,y-z/2,z,z);ctx.drawImage(kit.body,x-z/2,y-z/2,z,z);
  }
  function crescent(cx,cy,far,near,a,b){var n=14,i,t,v,r;if(!(b>a))return;ctx.beginPath();for(i=0;i<=n;i++){t=i/n;v=a+(b-a)*t;ctx[i?'lineTo':'moveTo'](cx+Math.cos(v)*far,cy+Math.sin(v)*far);}for(i=n;i>=0;i--){t=i/n;v=a+(b-a)*t;r=near+(far-near)*t*t;ctx.lineTo(cx+Math.cos(v)*r,cy+Math.sin(v)*r);}ctx.closePath();ctx.fill();}
  function drawHeroSheet(key,x,y,p){var img=dots[key];if(!img)return false;x+=inward(x);var o=heroPose(key),fr=o&&o.lean?(o.lean<0?4:6)+(Math.floor(visual*7)%2):p&&p.side>0?(p.dir<0?4:6)+(Math.floor(visual*7)%2):Math.floor(visual*5)%4,z=104,rimmed=heroRim(key),u=img.naturalHeight||img.height; // 칸(높이와 같은 정사각)의 한가운데 = 판정점
    var kit=o&&Math.abs(o.arm)>.12?armKit(key):null;if(kit){if(Ink&&Ink.raw)Ink.raw(1);posed(o,x,y,1,function(){drawSwing(kit,o,x,y,z);});if(Ink&&Ink.raw)Ink.raw(-1);return true;}
    if(o){if(Ink&&Ink.raw)Ink.raw(1);var seen=ctx.globalAlpha;
      if(o.arc>0&&o.arc<.2&&rimmed)for(var g=2;g>0;g--){ctx.globalAlpha=seen*(.42-.14*g)*(1-o.arc/.2);posed(o,x,y,1-.42*g,function(){ctx.drawImage(rimmed,fr*u,0,u,u,x-z/2,y-z/2,z,z);ctx.drawImage(img,fr*u,0,u,u,x-z/2,y-z/2,z,z);});} // 휘두른 자리에 남는 잔상 두 겹
      ctx.globalAlpha=seen;posed(o,x,y,1,function(){if(rimmed)ctx.drawImage(rimmed,fr*u,0,u,u,x-z/2,y-z/2,z,z);ctx.drawImage(img,fr*u,0,u,u,x-z/2,y-z/2,z,z);});if(Ink&&Ink.raw)Ink.raw(-1);return true;}
    if(Ink&&Ink.raw)Ink.raw(1);if(rimmed)ctx.drawImage(rimmed,fr*u,0,u,u,x-z/2,y-z/2,z,z);ctx.drawImage(img,fr*u,0,u,u,x-z/2,y-z/2,z,z);if(Ink&&Ink.raw)Ink.raw(-1);return true;}
  function heroGhost(key,x,y,p){var g=heroRim(key),z=104;if(!g)return;x+=inward(x);var fr=p&&p.side>0?(p.dir<0?4:6)+(Math.floor(visual*7)%2):Math.floor(visual*5)%4;if(Ink&&Ink.raw)Ink.raw(1);ctx.drawImage(g,fr*g.height,0,g.height,g.height,x-z/2,y-z/2,z,z);if(Ink&&Ink.raw)Ink.raw(-1);}
  function heroHalo(key,x,y,p){var seen=ctx.globalAlpha,i;ctx.globalAlpha=.5*heroOpacity;for(i=0;i<6;i++)heroGhost(key,x+Math.cos(i*TAU/6)*3.2,y+Math.sin(i*TAU/6)*3.2,p);ctx.globalAlpha=seen;}
  function drawHeroCloud(x,y){var img=dots.cloud;if(!img)return false;x+=inward(x);var fr=Math.floor(visual*6)%6;if(Ink&&Ink.raw)Ink.raw(1);ctx.drawImage(img,fr*128,0,128,64,x-41,y+3,82,41);if(Ink&&Ink.raw)Ink.raw(-1);return true;}
  function skinOfBullet(kind,color,size){
    var key=Bullets?kind+':'+size+':'+(SHOT_SHADE[color]|0):kind+':'+size+':'+color+orbTint;
    if(!skinSprites[key]){
      var radius=Arcade.SIZE_RADIUS[size]*(state?state.sizeScale:compact?1.25:1)*(SMALL_GROW[size]||1),small=kind==='nib'||kind==='hook'||kind==='split'||kind==='facet';
      var dotsRow=Ink&&dots.bullets?DOTS_ROW[kind]:undefined,drawn=dotsRow===undefined&&Arcade.SHOT_KINDS&&Arcade.SHOT_KINDS.indexOf(kind)>=0;
      var art=Bullets&&dots.shots?Bullets.ART.order.indexOf(kind):-1;
      if(art>=0)return skinSprites[key]=artBullet(art,kind,radius*(small||kind==='talisman'?SMALL_FIT:DRAWN_FIT)[size],SHOT_SHADE[color]|0);
      if(Bullets)radius*=(small||kind==='star'?SMALL_FIT:drawn?DRAWN_FIT:SHAPE_FIT)[size]; // 큰 문양일수록 덜 키운다
      skinSprites[key]=dotsRow!==undefined?dotsBullet(dotsRow,radius,kind,color):drawn?buildShot(kind,radius,COLORS[color],orbTint):buildSkin(kind,radius,COLORS[color],orbTint);
      if(Ink&&Ink.rough&&dotsRow===undefined)Ink.rough(skinSprites[key]);
      if(Bullets)inkBake(skinSprites[key],SHOT_SHADE[color]|0,dotsRow===undefined?.6:.5);
      else inkHalo(skinSprites[key],dotsRow===undefined||dotsRow===5); // 닷츠 먹 탄은 이미 짙다: 코드로 그린 탄과 회색 모래시계(5행)만 심지를 곱해 짙게
    }
    return skinSprites[key];
  }
  // A moving nib can re-aim, a hooked blade can turn, and a notched seed opens into child shots.
  function bulletSkin(s,i,stageSkin){
    var size=s.bsize[i];
    if(size>2)return '';
    if(s.bat[i]){
      var mode=s.bmode[i];
      if(mode===Arcade.MODE_REAIM)return 'nib';
      if(mode===Arcade.MODE_TURN)return 'hook';
      if(mode===Arcade.MODE_SPLIT||mode===Arcade.MODE_BRANCH)return 'split';
    }
    if(s.bformation[i]===1)return 'facet';
    var shot=bossShot(s);if(shot)return shot; // 보스가 나와 있으면 그 보스의 고유 탄 문양 위주로
    return size===1&&s.stage!=='wave'?stageSkin:''; // 잡몹의 탄은 구슬(안 겨눔)과 물방울(겨눔)뿐이다: 문양 탄은 보스가 나왔다는 뜻으로 남긴다(12-25 심사, 45스테이지 잡몹이 온통 육각 비늘이었다)
  }
  function drawOrientedBullet(s,i,sprite,kind,grow){
    var stop=(kind==='clock'||kind==='gear')&&s.cardDown?Math.min(s.bage[i],s.tick-s.cardDown):0; // 마지막 공격(체력 소진 뒤): 시계·톱니 탄의 바늘이 멎는다(연출 제안서 11-20 56장)
    var a=kind==='star'?s.bage[i]*.08:SHOT_SPIN[kind]?(s.bage[i]-stop)*SHOT_SPIN[kind]+i:SHOT_UPRIGHT[kind]?0:finite(s.ba[i],0);
    var co=Math.cos(a),sn=Math.sin(a),half=sprite.half*grow;
    ctx.setTransform(scale*co,scale*sn,-scale*sn,scale*co,(s.bx[i]+offsetX)*scale,(s.by[i]+offsetY)*scale);
    ctx.drawImage(sprite.image,-half,-half,half*2,half*2);
    ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);
  }
  // 쌀알탄: 오른쪽(진행 방향)으로 길쭉한 알. 그릴 때 탄의 각도로 돌린다.
  function buildRice(radius,color){
    if(Ink)return Ink.sprite('rice',radius,color,scale);
    var longHalf=radius*2.6,reach=longHalf+3,c=offscreen(reach*2*scale,reach*2*scale),g=c.getContext('2d'),m=reach*scale;
    g.translate(m,m);g.scale(scale,scale);
    g.fillStyle='#ffffff';g.beginPath();g.ellipse(0,0,longHalf,radius,0,0,TAU);g.fill();
    var body=g.createLinearGradient(0,-radius,0,radius);body.addColorStop(0,mix(color,'#000000',.3));body.addColorStop(.5,mix(color,'#ffffff',.35));body.addColorStop(1,mix(color,'#000000',.3));
    g.fillStyle=body;g.beginPath();g.ellipse(0,0,longHalf-1.3,radius-1.1,0,0,TAU);g.fill(); // 가운데가 밝은 원통형 몸통
    g.fillStyle='#ffffff';g.globalAlpha=.9;g.beginPath();g.ellipse(longHalf*.12,0,longHalf*.5,Math.max(.6,radius*.28),0,0,TAU);g.fill();g.globalAlpha=1; // 흰 심줄
    return {image:c,half:reach};
  }
  // 거품: 속이 비치는 큰 방울
  function buildBubble(radius,color){
    if(Ink)return Ink.sprite('bubble',radius,color,scale);
    var reach=radius*1.2,c=offscreen(reach*2*scale,reach*2*scale),g=c.getContext('2d'),m=reach*scale,r=radius*scale;
    g.fillStyle=color+'66';g.beginPath();g.arc(m,m,r,0,TAU);g.fill();
    g.strokeStyle='#ffffff';g.lineWidth=Math.max(1.5,r*.12);g.beginPath();g.arc(m,m,r-g.lineWidth/2,0,TAU);g.stroke();
    g.fillStyle=color;g.beginPath();g.arc(m,m,r*.3,0,TAU);g.fill();
    return {image:c,half:reach};
  }
  /* 보스 고유 색(ACTORS c1)으로 탄의 빛무리·바깥 띠를 물들인다. 보스가 바뀔 때만 탄 그림을 다시 만든다. 판정 크기는 그대로. */
  var orbTint='';
  function bossTint(s){var b=s&&s.boss,a=b&&b.present&&Arcade.ACTORS[b.actor];return a?COLORS[a.c1]||'':'';}
  var SMALL_GROW={0:1.15,3:1.15}; // 사용자 11-19 "너무작은 탄환은 크기 조금만 키워주고": 가장 작은 구슬탄·쌀알탄 그림만 15% 크게(판정은 그대로라 더 어려워지지 않는다)
  function buildOrbs(){
    var grow=state?state.sizeScale:compact?1.25:1;
    orbs=[];Arcade.SIZE_RADIUS.forEach(function(radius,size){if(size===SHAPE_PROP)return;orbs[size]={};Arcade.PALETTE.forEach(function(index){var color=COLORS[index],r=radius*grow;r*=SMALL_GROW[size]||1;orbs[size][index]=size===SHAPE_RICE?buildRice(r,color):size===SHAPE_BUBBLE?buildBubble(r,color):buildOrb(r,color,orbTint);});});
  }
  function buildShotSprite(color){
    var c=offscreen(8*scale,26*scale),g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,c.height);
    grad.addColorStop(0,'#ffffff');grad.addColorStop(.35,color);grad.addColorStop(1,color+'00');
    g.fillStyle=grad;g.beginPath();g.ellipse(c.width/2,c.height/2,c.width*.32,c.height/2,0,0,TAU);g.fill();
    return c;
  }
  function buildSprites(){
    var grow=state?state.sizeScale:compact?1.25:1;
    buildOrbs();
    shotSprite=buildShotSprite('#fa800a');
    if(Ink&&Ink.raw)Ink.raw(1);
    redShotSprite=buildShotSprite(VERMILION);
    if(Ink&&Ink.raw)Ink.raw(-1);
    homingSprite=buildOrb(3,'#fa800a'); // 아군 샷은 주황: 적 탄 6색(빨강·보라·하늘·초록·노랑·흰색) 어느 것과도 헷갈리지 않는다(심사 3차)
    // 아이템: 점수(푸른 마름모)와 폭탄 조각(초록 마름모)
    // 아이템은 하트다: 점수는 장밋빛 하트, 폭탄 게이지는 금빛 하트. 흰 테두리는 적 탄의 문법이라 하트는 금빛 테두리로, 크기는 탄보다 작게(심사 6차).
    itemSprites=[['#c9406e','#f7b6cc','#f2c46d'],['#e0a52c','#fff0c0','#8a5a12']].map(function(c){var d=offscreen(ITEM_DRAW*scale,ITEM_DRAW*scale),q=d.getContext('2d');q.scale(scale,scale);q.translate(ITEM_DRAW/2,ITEM_DRAW/2);
      var u=ITEM_DRAW/26,g=q.createRadialGradient(0,0,2*u,0,0,13*u);g.addColorStop(0,c[1]);g.addColorStop(1,'rgba(255,255,255,0)');q.globalAlpha=.35;q.fillStyle=g;q.fillRect(-13*u,-13*u,26*u,26*u);q.globalAlpha=1;
      q.beginPath();q.moveTo(0,8*u);q.bezierCurveTo(-11*u,0,-9*u,-9*u,-4*u,-8*u);q.bezierCurveTo(-1.5*u,-8*u,0,-6*u,0,-4.5*u);q.bezierCurveTo(0,-6*u,1.5*u,-8*u,4*u,-8*u);q.bezierCurveTo(9*u,-9*u,11*u,0,0,8*u);q.closePath();
      q.fillStyle=c[0];q.fill();q.lineWidth=1.6*u;q.strokeStyle=c[2];q.lineJoin='round';q.stroke();
      q.fillStyle=c[1];q.globalAlpha=.9;q.beginPath();q.ellipse(-3.6*u,-4.6*u,1.9*u,1.2*u,-.6,0,Math.PI*2);q.fill();return d;});
    // 보스 뒤 마법진: 동심원 셋 + 눈금 + 육각별
    function bossWheel(bold){
    var c=offscreen(220*scale,220*scale),g=c.getContext('2d');g.scale(scale,scale);g.translate(110,110);g.strokeStyle='#ffffff';g.lineWidth=1.6*bold;
    [104,92,60].forEach(function(r){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();});
    g.lineWidth=bold;for(var i=0;i<36;i++){var a=TAU*i/36;g.beginPath();g.moveTo(Math.cos(a)*92,Math.sin(a)*92);g.lineTo(Math.cos(a)*(i%3?98:104),Math.sin(a)*(i%3?98:104));g.stroke();}
    for(var k=0;k<2;k++){g.beginPath();for(var j=0;j<3;j++){var b=TAU*j/3+k*Math.PI/3-Math.PI/2;g[j?'lineTo':'moveTo'](Math.cos(b)*92,Math.sin(b)*92);}g.closePath();g.stroke();}
    return c;
    }
    circleSprite=bossWheel(1);wrathCircleSprite=bossWheel(1.28);
    fxSprite=null;skinSprites={};dotOrbs={};inkDrops={};propRims={};runeRings={};
  }

  /* ── 배경: 탄보다 어둡고 흐리게. 원화가 있으면 줄여 흐리게 + 색조 + 어둡게, 없으면 색조로 만든 무늬 배경. 위아래로 이어지게 그린다. ── */
  /* 드라이브 세로 맵: tools/build-vmaps-v43.py가 워터마크를 지우고 위아래가 이어지게 만든 bg-loop-<장면>.jpg. 제 비율 그대로 이어 붙여 흘린다. */
  function loopOf(index){var g=Arcade.STAGES[index],k=g&&'bg-loop-'+g.scene;if(Ink&&g&&String(g.scene)==='59')return 'bg-p8-r2'; // 닷츠 r2 검은장미 성채 = 성채로 다가가는 51스테이지. 12-24: 8부 여섯 스테이지가 모두 이 한 장이던 것을 장면마다 제 원화로 돌렸다(채색 수묵 굽기로 1부 숲과 색·모양이 갈린다)
    if(Ink&&g&&OPEN_FLOORS[g.scene])return 'bg-open-'+g.scene;
    return k&&manifest&&manifest[k+'.jpg']&&manifest[k+'.jpg'].loop?k:'';}
  var backgroundTall=H+160;
  /* 플레이 칸 밖(모바일 위아래, PC 좌우)에 이 스테이지 그림을 흐리고 어둡게 깐다. */
  var bleedKey='',bleedUrl='',bleedArt=null;
  function setBleed(index){ // 새 그림은 다 읽힌 뒤에 바꿔 단다: 읽는 동안 여백이 빈 종이색으로 번쩍였다(12-25)
    var el=global.document&&global.document.getElementById('arcade-bleed');if(!el)return;
    var k=loopOf(index)||('bg-'+themeOf(index).bg),im=Ink&&Ink.wash&&images[k]&&images[k].complete?images[k]:null,key=k+(im?'#w':'');if(key===bleedKey)return;bleedKey=key;
    if(im){bleedArt=im;seamDirty=true;} // 새 그림이 아직이면 여백도 앞 스테이지 그림 그대로다 → 이음매도 앞 것을 두고 쓴다(잠깐 판 끝이 자로 자른 듯 드러나던 것)
    if(im){try{var wc=Ink.wash(im);
      // 12-22 모바일: toDataURL(JPEG 인코딩)이 스테이지마다 그리기 중에 멈춤을 냈다 → 가능하면 toBlob 으로 뒤에서 인코딩
      if(wc&&wc.toBlob&&global.URL&&URL.createObjectURL){wc.toBlob(function(b){if(bleedKey!==key||!b)return;var u=URL.createObjectURL(b),pre=typeof Image==='undefined'?null:new Image(),show=function(){if(bleedKey!==key){URL.revokeObjectURL(u);return;}el.style.backgroundImage='url("'+u+'")';if(bleedUrl)URL.revokeObjectURL(bleedUrl);bleedUrl=u;};if(!pre){show();return;}pre.onload=pre.onerror=show;pre.src=u;},'image/jpeg',.8);if(el.classList&&el.classList.add)el.classList.add('washed');return;}
      if(wc&&wc.toDataURL){el.style.backgroundImage='url("'+wc.toDataURL('image/jpeg',.8)+'")';if(el.classList&&el.classList.add)el.classList.add('washed');return;}}catch(e){}} // 12-06 심사(환경·구도: PC 양옆이 흐린 얼룩 벽지): 여백에도 판과 같은 붓선 그림을 잇는다
    if(Ink)return; // 먹그림이 아직 안 구워졌으면 앞 스테이지 먹그림(처음이면 CSS 의 수묵 그림)을 그대로 둔다: 원색 원화가 여백에 번쩍 비치던 것
    if(el.classList&&el.classList.remove)el.classList.remove('washed');el.style.backgroundImage=k&&k!=='bg-'?'url("'+fileOf(k)+'")':'none';
  }
  /* 무대 바꾸기(12-31 3차 심사 다섯 명: 새 스테이지 이름이 뜰 때 바닥은 빈 종이인데 위아래 띠와 PC 양옆에는 앞 스테이지가 남아 가로로 뚝 끊겼다).
     새 바닥·여백·옆벽이 다 준비될 때까지 앞 무대를 통째로 두고(늦어도 HOLD_MOST 초), 준비되면 판 안의 배경 겹 전체와 여백을 같은 0.8초에 함께 걷는다. 그림만 다룬다. */
  var HOLD_MOST=3,SCENE_FADE=1.1,held=-1,heldUntil=0,sceneGhost=null,ghostFade=0,oldSeams=[],bleedNext=null,bleedGhost=null;
  function bgKeyOf(index){return loopOf(index)||('bg-'+themeOf(index).bg);}
  function holdScene(from){
    if(held>=0)return true;if(!Ink||lite||!background||backgroundStage!==from||mode!=='playing'&&mode!=='chapter')return false;
    held=from;heldUntil=visual+HOLD_MOST;return true;
  }
  function prepareBleed(index){ // 여백에 달 그림을 미리 굽고 읽어 둔다. 달 준비가 되면 true
    var k=bgKeyOf(index),im=images[k],key=k+'#w',next,wc;if(!Ink||!Ink.wash||bleedKey===key)return true;if(bleedNext&&bleedNext.key===key)return bleedNext.ready;
    next=bleedNext={key:key,art:im,url:'',ready:false};
    try{wc=Ink.wash(im);if(wc&&wc.toBlob&&global.URL&&URL.createObjectURL&&typeof Image!=='undefined')wc.toBlob(function(b){if(!b||bleedNext!==next){next.ready=true;return;}var u=URL.createObjectURL(b),pre=new Image();pre.onload=pre.onerror=function(){next.url=u;next.ready=true;};pre.src=u;},'image/jpeg',.8);else next.ready=true;}catch(e){next.ready=true;}
    return next.ready;
  }
  function sceneReady(index){
    var k=bgKeyOf(index),g=Arcade.STAGES[index],key,i,ok=true;if(failed[k])return true;if(!images[k]||!images[k].complete||!prepareBleed(index))return false;
    if(g){key=FG_STAGE[index]||g.part+'l'+g.part+'r';loadForeground(key);for(i=0;i<2;i++)if(!(fgArt[key.substr(i*2,2)]||{}).width)ok=false;}
    return ok;
  }
  /* 여백(DOM)의 앞 그림을 한 겹 얹어 두고 그 겹만 걷는다. 투명도만 바뀌므로 휴대폰에서도 다시 칠하지 않는다 */
  function commitBleed(){
    var n=bleedNext,el=global.document&&global.document.getElementById('arcade-bleed'),old=bleedUrl,g,cs,cv,c2;bleedNext=null;if(!n||!n.url||!el)return;
    try{cs=global.getComputedStyle(el);if(el.parentNode&&/url/.test(cs.backgroundImage)){g=global.document.createElement('div');g.setAttribute('aria-hidden','true');
      g.style.cssText='position:fixed;inset:-24px;z-index:-1;pointer-events:none;opacity:1;will-change:opacity';var under=global.document.createElement('div');under.style.cssText='position:absolute;inset:0';g.appendChild(under);['backgroundImage','backgroundSize','backgroundPosition','backgroundRepeat','backgroundColor','filter'].forEach(function(q){under.style[q]=cs[q];});
      cv=global.document.getElementById('arcade-hue-margin');if(cv&&cv.width&&+global.getComputedStyle(cv).opacity>0){c2=global.document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;c2.getContext('2d').drawImage(cv,0,0);c2.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:'+global.getComputedStyle(cv).opacity;(cv.parentNode===el?under:g).appendChild(c2);}
      dropBleedGhost();el.parentNode.insertBefore(g,el.nextSibling);bleedGhost={el:g,dye:c2,url:old};}
      else if(old)URL.revokeObjectURL(old);}catch(e){}
    bleedKey=n.key;bleedArt=n.art;bleedUrl=n.url;seamDirty=true;el.style.backgroundImage='url("'+n.url+'")';if(el.classList&&el.classList.add)el.classList.add('washed');
  }
  function dropBleedGhost(){var g=bleedGhost;bleedGhost=null;if(!g)return;if(g.el.parentNode)g.el.parentNode.removeChild(g.el);if(g.dye)g.dye.width=g.dye.height=0;if(g.url)URL.revokeObjectURL(g.url);}
  function scenery(s){wayStep(s);loadLand(s.stageIndex);if(s.stage!=='wave')loadLand(s.stageIndex+1);drawBackground(s);dressSlab(s);layLand(s);drawPartLight(s);drawEdgeShade(s);drawMidMist(s);layLand(s,true);drawStride(s);drawForeground(s);drawSeams(true);drawWings(s);if(aroundOn)aroundScene(s);}
  /* 휴대폰의 판 위아래 여백(12-31 4차 심사 네 분야: 여백은 따로 흐린 그림이라 판과 만나는 자리에 늘 곧은 가로줄이 섰다).
     이제 여백에도 판과 같은 배경·빛·안개·근경·꽃을 같은 빠르기로 이어 그린다. 그림은 화면 끝에서 한지로 옅어지고, 적과 탄은 판 끝 EDGE 안에서 먹이 마르듯 스민다. 판정은 그대로다.
     판 전체를 덮는 어둠·빛·인주는 aroundOver 에 적어 두었다가 여백에도 똑같이 얹는다. */
  var EDGE_TOP=24,EDGE_LOW=14,aroundOn=false,aroundAt=0,aroundKey='',aroundPads=[],aroundOver=[],attackMark=0,overMark=0,edgePads=[],edgeTurn=0,edgeKept=false;
  function placeAround(){
    if(aroundOn&&canvas.style&&canvas.style.transform)return; // 타격으로 판이 다가가 있는 동안 재면 여백이 그만큼 어긋난 자리에 놓인다
    var r,vw,vh,key,i,old=aroundOn;aroundOn=false;if(!Ink||!Ink.raw||!compact||!canvas.getBoundingClientRect||!global.document.body)return;
    r=canvas.getBoundingClientRect();vw=global.innerWidth;vh=global.innerHeight;aroundOn=r.width>0&&r.left<8&&vw-r.right<8&&(r.top>=8||vh-r.bottom>=8);
    if(aroundOn!==old){seamDirty=true;moodKey='?';if(!aroundOn)aroundPads.forEach(function(p){p.el.style.display='none';});}
    if(!aroundOn)return;screenBox={x:(vw/2-r.left)*W/r.width,y:(vh/2-r.top)*H/r.height,rx:vw*.56*W/r.width,ry:vh*.56*H/r.height};
    key=[r.left,r.top,r.width,r.height,vw,vh,canvas.width].join();if(key===aroundKey)return;aroundKey=key;var k=canvas.width/r.width,bleed=$('arcade-bleed');
    for(i=0;i<2;i++){
      var p=aroundPads[i]||(aroundPads[i]={el:global.document.createElement('canvas')}),top=i?Math.floor(r.bottom)-PAD_TUCK:0,high=(i?vh:Math.ceil(r.top)+PAD_TUCK)-top,gap=i?vh-r.bottom:r.top;
      if(!p.g){p.el.id=i?'arcade-below':'arcade-above';p.el.setAttribute('aria-hidden','true');p.g=p.el.getContext('2d');var mood=$('arcade-mood')||bleed;if(mood&&mood.parentNode)mood.parentNode.insertBefore(p.el,mood.nextSibling);}
      p.live=gap>=8;p.el.style.cssText='position:fixed;left:0;top:'+top+'px;width:'+vw+'px;height:'+high+'px;z-index:-1;pointer-events:none;display:'+(p.live?'block':'none');if(!p.live)continue;
      p.el.width=Math.ceil(vw*k);p.el.height=Math.ceil(high*k);p.el.style.width=p.el.width/k+'px';p.el.style.height=p.el.height/k+'px';p.e=(r.left)*k;p.f=(r.top-top)*k;p.y0=-p.f/scale;p.y1=(p.el.height-p.f)/scale;p.x0=-p.e/scale;p.x1=(p.el.width-p.e)/scale; // 판 좌표로 이 여백이 맡은 자리
      if(i)p.y0=H-PAD_TUCK*W/r.width-1;else p.y1=PAD_TUCK*W/r.width+1;
      dropCanvas(p.ghost);p.ghost=null;
    }
  }
  /* 타격으로 판이 다가갈 때 위아래 여백도 같은 점을 향해 같은 만큼 다가간다(1-1 6차 심사 네 분야: 판만 커져서 격파 획과 먹살이 판 끝에서 어긋났다) */
  var padZoom='';
  function padsFollow(){
    var v=aroundOn&&canvas.style&&canvas.style.transform||'',o,i,p,k;if(v===padZoom)return;padZoom=v;o=(canvas.style.transformOrigin||'50% 50%').split(' ').map(parseFloat);
    for(i=0;i<2;i++){p=aroundPads[i];if(!p||!p.el)continue;k=p.el.width/(parseFloat(p.el.style.width)||1)||1;if(v&&p.live)p.el.style.transformOrigin=((p.e+o[0]/100*canvas.width)/k).toFixed(1)+'px '+((p.f+o[1]/100*canvas.height)/k).toFixed(1)+'px';p.el.style.transform=p.live?v:'';}
  }
  function eachPad(go,list){ // 여백 하나씩 판 좌표로 맞춰 ctx 를 바꿔 끼우고 그린다
    var i,p,keep=ctx,f=rowFrom,t=rowTo;list=list||aroundPads;for(i=0;i<2;i++){p=list[i];if(!p||!p.live)continue;ctx=p.g;rowFrom=p.y0-SHAKE_PAD;rowTo=p.y1+SHAKE_PAD;Ink.raw(1);ctx.save();
      try{ctx.setTransform(scale,0,0,scale,p.e+offsetX*scale,p.f+offsetY*scale);go(p,i);}finally{ctx.restore();Ink.raw(-1);ctx=keep;rowFrom=f;rowTo=t;}}
  }
  // 판을 덮는 빛과 어둠이 움직이는 동안에는 띠를 묵히지 않는다: 한 프레임 늦은 색이 판 끝에 가로줄로 번갈아 섰다(1-1)
  function coverMoves(s){var e=s.bossEntrance,t=e&&e.readyTick&&!lite?s.tick-e.readyTick+ROAR_LEAD:-1;return t>-2&&t<ROAR||stand>.02||moodHush>0||stormPaperNow>.02||climaxNow>0||spellDim>0||flash>0||hurtBeat>0||hurtFlash>0||shake>0||!!blow||!!jolt||!!(s.v44&&s.v44.darkAlpha>.02)||cutShade(s)>0||beamsOut(s)||roadsOut(s)||sigsOut(s)||!!footNow(s);}
  function aroundScene(s){
    var g=Arcade.STAGES[s.stageIndex],key=FG_STAGE[s.stageIndex]||g&&g.part+'l'+g.part+'r',a=oldBackground?oldFade*oldFade*(3-2*oldFade):0;
    edgeReady();edgeKept=!!(edgeTurn++&1)&&held<0&&!sceneGhost&&!coverMoves(s)&&!(Finale&&Finale.on())&&!edgePads.some(function(p){return p.live&&!p.made;}); // 끝자락 띠는 두 프레임에 한 번: 밑의 배경과 같은 그림이라 티가 나지 않는다
    function paint(p,i){
      var y0=p.y0-SHAKE_PAD,h=p.y1-p.y0+SHAKE_PAD*2;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      if(!(Hue&&s.hue&&Hue.groundOn(ctx,hueSeen)))rollBackground(background,backgroundTall);
      if(a>0){ctx.globalAlpha=a;rollBackground(oldBackground,oldTall);}
      if(veilNow>0&&washStrips['238,230,2120.62']){Ink.raw(1);ctx.globalAlpha=veilNow;ctx.drawImage(washStrips['238,230,2120.62'],0,0,W,8,-SHAKE_PAD,y0,W+SHAKE_PAD*2,h);Ink.raw(-1);}
      if(!i)layLand(s); // 가벼운 그림에서도 먼 풍경은 이어진다: 판 안에만 서면 탑과 지붕이 판 위 끝에서 잘렸다(1-1)
      if(lite){ctx.globalAlpha=1;return;}
      if(lastLight.image&&lastLight.at===visual){ctx.globalAlpha=lastLight.alpha;HapilInkLight.lay(ctx,lastLight.image,lastLight.pad,true);} // 빛은 여백까지 한 장으로 굽는다: 거울처럼 접으면 빛줄기가 꺾인다(1-1)
      if(s.stage!=='card'&&mistK>=.02)mistTiles(ctx,s,mistDye,y0,y0+h);
      if(!i)layLand(s,true);drawStride(s);
      if(g)fgTiles(s,key,y0,y0+h);
    }
    eachPad(paint);if(!edgeKept)eachPad(paint,edgePads);
  }
  function aroundGhost(take){ // 무대가 바뀌는 동안 앞 무대의 여백도 같은 빠르기로 걷힌다
    aroundPads.concat(edgePads).forEach(function(p){if(!p.live)return;if(take){dropCanvas(p.ghost);p.ghost=offscreen(p.el.width,p.el.height);Ink.raw(1);p.ghost.getContext('2d').drawImage(p.el,0,0);Ink.raw(-1);}
      else if(p.ghost&&sceneGhost){Ink.raw(1);p.g.save();p.g.setTransform(1,0,0,1,0,0);p.g.globalAlpha=1;wipeGhost(p.ghost,p.f);p.g.drawImage(p.ghost,0,0);p.g.restore();Ink.raw(-1);var keep=ctx;ctx=p.g;ctx.save();ctx.setTransform(scale,0,0,scale,p.e,p.f);wipeCloud();ctx.restore();ctx=keep;}else if(p.ghost){dropCanvas(p.ghost);p.ghost=null;}});
  }
  function cover(fill,alpha){if(aroundOn)aroundOver.push([fill,alpha===undefined?1:alpha,null]);} // 판 전체를 덮은 색. 판 좌표의 그라데이션을 그대로 쓴다
  /* 판 끝에서 적과 탄이 스며드는 자리: 판의 두 끝에 놓일 배경만 얇은 띠에 따로 그려 두었다가(aroundScene), 적과 탄을 다 그린 뒤 결 있는 붓 자국으로 얹는다.
     그려 둔 판을 떠 오면 브라우저가 그 자리에서 판 전체를 먼저 칠하느라 프레임의 절반을 썼다(12-31 렉). 판에서 되읽지 않는다 */
  function edgeReady(){
    for(var i=0;i<2;i++){var p=edgePads[i]||(edgePads[i]={edge:true}),h=Math.round((i?EDGE_LOW:EDGE_TOP)*scale),w=canvas.width,g,l;p.live=!!(aroundPads[i]&&aroundPads[i].live);if(!p.live)continue;
      if(!p.el||p.el.width!==w||p.el.height!==h){dropCanvas(p.el);dropCanvas(p.mask);dropCanvas(p.mix);dropCanvas(p.ghost);p.ghost=null;p.made=false;p.el=offscreen(w,h);p.mix=offscreen(w,h);p.g=p.el.getContext('2d');p.mask=offscreen(w,h);g=p.mask.getContext('2d');Ink.raw(1);
        g.drawImage(mist(W,i?EDGE_LOW:EDGE_TOP,!!i,i*31+7,.62),0,0,w,h);l=g.createLinearGradient(0,i?h:0,0,i?0:h);l.addColorStop(0,'rgba(0,0,0,1)');l.addColorStop(.22,'rgba(0,0,0,.8)');l.addColorStop(.75,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,w,h);Ink.raw(-1);}
      p.e=0;p.f=i?h-canvas.height:0;p.x0=0;p.x1=W;p.y0=i?H-EDGE_LOW:0;p.y1=i?H:EDGE_TOP;p.on=true;}
  }
  function layOver(a,b,y0,h){for(var j=a,o;j<b;j++){o=aroundOver[j];ctx.globalAlpha=o[1];if(o[2]){o[2](ctx,y0,h);continue;}ctx.fillStyle=o[0];ctx.fillRect(-SHAKE_PAD*2,y0,W+SHAKE_PAD*4,h);}ctx.globalAlpha=1;}
  function edgeLay(s){ // 밑그림(p.el)은 두 프레임에 한 번, 그 위를 넘나드는 것들은 매 프레임 새 장(p.mix)에
    if(!aroundOn)return;eachPad(function(p,i){
      if(!p.on||i&&footOn)return;var y0=i?H-EDGE_LOW-SHAKE_PAD:-SHAKE_PAD,h=(i?EDGE_LOW:EDGE_TOP)+SHAKE_PAD*2,base=ctx;
      if(!edgeKept){p.made=true;layOver(0,attackMark,y0,h);
        if(!i&&footOn){Ink.raw(-1);try{Phase2.paint(ctx,s);}finally{Ink.raw(1);}} // 위 끝자락 띠 밑으로 큰 그림 공격이 사라지지 않게 띠에도 그린다
        layOver(attackMark,overMark,y0,h);if(!i&&Finale&&Finale.on())Finale.beyond(ctx);} // 판을 덮은 빛과 어둠, 그리고 마르며 옅어지는 불꽃을 끝자락에도 입힌다: 띠를 얹은 뒤 다시 그리면 비치는 먹이 두 번 겹쳐 가로줄이 선다
      ctx=p.mix.getContext('2d');ctx.save();
      try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.drawImage(p.el,0,0);ctx.globalCompositeOperation='source-over';ctx.setTransform(scale,0,0,scale,p.e+offsetX*scale,p.f+offsetY*scale);
        crossEdge(s,p,i);layOver(overMark,aroundOver.length,y0,h);
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.drawImage(p.mask,0,0);}finally{ctx.restore();ctx=base;}},edgePads);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';Ink.raw(1);edgePads.forEach(function(p,i){if(p.live&&p.on&&!(i&&footOn))ctx.drawImage(p.mix,0,i?canvas.height-p.mix.height:0);p.on=false;});Ink.raw(-1);ctx.restore();
  }
  /* 큰 그림 공격이 판 위아래 끝에서 자로 자른 듯 끝나지 않게(12-31 · 1-1): 판 끝에 닿은 그림을 물에 비친 듯 접어 여백으로 잇는다. 끝줄만 늘여 끌면 윤곽이 거기서 끊겨 판 끝에 일직선이 섰다(1-1 10차 심사 세 분야).
     맞는 먹은 붓털마다 다른 길이에서 말라 끊고, 붉은 예고의 물은 고르게 옅어지며 스러진다. 위쪽은 체력 줄 앞에서 걷힌다. 판 밖이라 판정은 없다 */
  var FOOT_ROWS=2,FOOT_IN=1,TAIL_MAX=[46,96],footOn=0,tailPads=[null,null],tailMasks={},wetPad=null;
  function footNow(s){if(Phase2&&Phase2.around)Phase2.around(beamRoom(0)>0,beamRoom(1)>0);var now=aroundOn&&Phase2&&Phase2.inspect&&mode!=='title'&&aroundPads[1]&&aroundPads[1].live&&Phase2.active(s)&&Phase2.inspect(s);return now?now.phase==='telegraph'?1:2:0;} // 1: 예고 · 2: 맞는 먹
  function tailMask(w,h,low,kind){
    var key=(low?'b':'t')+kind,m=tailMasks[key],g,x,k,run,wide,l,at,slow;if(m&&m.width===w&&m.height===h)return m;dropCanvas(m);m=tailMasks[key]=offscreen(w,h);g=m.getContext('2d');if(!low){g.translate(0,h);g.scale(1,-1);}
    for(x=0,k=0;x<w;x+=wide,k++){
      wide=kind===1?Math.max(1,Math.round(scale)):Math.max(1,Math.round(scale*(.5+1.1*hash01(k*7.3))));at=x/w*9;slow=at-Math.floor(at);slow=slow*slow*(3-2*slow);slow=hash01(Math.floor(at)*3.7+1)*(1-slow)+hash01(Math.floor(at)*3.7+4.7)*slow;
      run=kind===1?h*(.5+.5*slow):h*(.2+.34*slow+.46*Math.pow(hash01(k*1.9+5),1.6));l=g.createLinearGradient(0,0,0,run);l.addColorStop(0,'rgba(0,0,0,1)');
      if(kind===1){l.addColorStop(.25,'rgba(0,0,0,.66)');l.addColorStop(.6,'rgba(0,0,0,.2)');}else l.addColorStop(.5,'rgba(0,0,0,'+(.62+.25*hash01(k*5.1))+')');
      l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(x,0,wide,run);}
    return m;
  }
  /* 접어 이을 자리: 판 끝줄에 실제로 닿은 먹과 물에서 멀어질수록 조금씩 넓어지는 쐐기. 끝에 닿지 않은 얼룩까지 비치면 아래에 딴 얼룩이 떠 보인다 */
  var GATE_W=90,GATE_H=12,gateRow=null,gatePad=null;
  function tailGate(s,i,len){
    var r,g,k,d,x,keep=ctx;if(!gateRow){gateRow=offscreen(GATE_W,1);gatePad=offscreen(GATE_W,GATE_H);}
    r=gateRow.getContext('2d');r.setTransform(1,0,0,1,0,0);r.globalAlpha=1;r.globalCompositeOperation='source-over';r.clearRect(0,0,GATE_W,1);r.save();r.setTransform(GATE_W/W,0,0,1/FOOT_ROWS,0,i?-(H-FOOT_IN-FOOT_ROWS)/FOOT_ROWS:-FOOT_IN/FOOT_ROWS);
    ctx=r;Ink.raw(-1);try{Phase2.paint(r,s);}finally{ctx=keep;Ink.raw(1);r.restore();}for(k=0;k<3;k++)r.drawImage(gateRow,0,0); // 옅은 예고도 또렷한 자리로
    g=gatePad.getContext('2d');g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,GATE_W,GATE_H);
    for(k=0;k<GATE_H;k++){d=(i?k+.5:GATE_H-k-.5)/GATE_H*len*.9*GATE_W/W;for(x=-d;x<=d+.01;x+=Math.max(1,d/3))g.drawImage(gateRow,0,0,GATE_W,1,x,k,GATE_W,1);}
    return gatePad;
  }
  var redPads=[],redKeep=-1; // 필살의 종이 위에 다시 긋는 붉은 예고의 꼬리(판 끝에서 붉은 물이 일자로 끊겼다, 1-2)
  function attackTail(s,i,main){
    var len=Math.min(TAIL_MAX[i],beamRoom(i)+SHAKE_PAD),w=canvas.width,h=Math.round(len*scale),pad=tailPads[i],keep=ctx,only=Phase2.pieces&&Phase2.pieces(s)?'floor':undefined,g;if(!footOn||h<8)return; // 조각으로 나뉜 공격(pieces)은 붉은 물만 끌고 조각은 아래에서 제 모양 그대로 잇는다: 끌면 먼지까지 줄무늬가 됐다
    if(!pad||pad.width!==w||pad.height!==h){dropCanvas(pad);pad=tailPads[i]=offscreen(w,h);}
    g=pad.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
    var wet=footOn===1||!!only;
    function fold(to,part){to.save();to.setTransform(scale,0,0,-scale,0,i?(H-FOOT_IN)*scale:h+FOOT_IN*scale);ctx=to;Ink.raw(-1);try{Phase2.paint(to,s,part);}finally{ctx=keep;Ink.raw(1);to.restore();}}
    if(!only){fold(g,wet?'over':undefined);g.globalCompositeOperation='destination-in';g.drawImage(tailMask(w,h,i,2),0,0);} // 먹은 붓털마다 다른 길이에서 말라 끊긴다
    if(wet){ // 붉은 물은 제 얼룩과 테두리 그대로 옅어진다. 먹 밑에 깐다
      if(!wetPad||wetPad.width!==w||wetPad.height!==h){dropCanvas(wetPad);wetPad=offscreen(w,h);}var to=wetPad.getContext('2d');to.setTransform(1,0,0,1,0,0);to.globalAlpha=1;to.globalCompositeOperation='source-over';to.clearRect(0,0,w,h);fold(to,'floor');
      to.globalCompositeOperation='destination-in';to.drawImage(tailMask(w,h,i,1),0,0);g.globalCompositeOperation='destination-over';g.drawImage(wetPad,0,0);}
    var gate=tailGate(s,i,len);g.globalCompositeOperation='destination-in';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(gate,0,0,GATE_W,GATE_H,0,0,w,h);
    if(wet&&!main&&redKeep===s.tick){var red=redPads[i];if(!red||red.width!==w||red.height!==h){dropCanvas(red);red=redPads[i]=offscreen(w,h);}red.tick=s.tick;red.len=len;red=red.getContext('2d');red.globalCompositeOperation='copy';red.drawImage(wetPad,0,0);red.globalCompositeOperation='destination-in';red.imageSmoothingEnabled=true;red.drawImage(gate,0,0,GATE_W,GATE_H,0,0,w,h);}
    if(!main&&(i?offsetY>0:offsetY<0)){ctx.save();ctx.beginPath();if(i)ctx.rect(0,H-offsetY-1,W,offsetY+1);else ctx.rect(0,0,W,1-offsetY);ctx.clip();Ink.raw(-1);try{Phase2.paint(ctx,s);}finally{Ink.raw(1);ctx.restore();}} // 판이 흔들려 밀려난 끝줄
    ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';if(main){ctx.beginPath();if(i)ctx.rect(0,H,W,len);else ctx.rect(0,-len,W,len);ctx.clip();} /* 판 위에 바로 얹을 때는 끝줄을 겹치지 않는다: 비치는 먹이 두 번 얹혀 검은 가로줄이 섰다 */ctx.drawImage(pad,0,i?H-FOOT_IN:-len,W,len+FOOT_IN);ctx.restore(); // 판 밑으로 조금 들어가게, 끄는 줄도 한 칸 안쪽에서: 맨 끝줄은 반 칸 비어 흰 줄이 섰다. 더 안쪽이면 끝줄과 어긋나 일직선이 선다
    if(only){var inn=main?0:FOOT_ROWS,far=i?len:Math.max(len,beamRoom(0)+SHAKE_PAD);ctx.save();ctx.beginPath();if(i)ctx.rect(0,H-inn,W,len+inn);else ctx.rect(0,-far,W,far+inn);ctx.clip(); /* 위쪽 조각은 화면 끝까지 잇는다: 물자국 길이에서 끊으면 벽과 추의 줄이 허공에서 일자로 잘렸다(1-2 13차 심사 구도) */ /* 판의 맨 끝줄은 반 칸 비칠 수 있다: 조각도 판 밑으로 두 칸 들여야 붉은 물이 가는 줄로 새지 않는다 */Ink.raw(-1);try{Phase2.paint(ctx,s,'over');}finally{Ink.raw(1);ctx.restore();}}
  }
  /* 솟은 바위만은 판 끝에서 스며들지 않는다: 스민 자리를 다시 덮어 여백의 바위 뿌리와 한 덩어리로 잇는다 */
  function rockFoot(s){
    var F=s.floor,hz=aroundOn&&F&&hazardBrush(),i,N,C,on=false,heap=false;if(!hz||!hz.rockRoot)return;N=F.hill.length;C=W/N;for(i=0;i<N;i++){if(F.hill[i]>3)on=true;if(F.grid[i])heap=true;}landFoot(hz,F,H-EDGE_LOW-4);if(!on&&!heap)return;
    if(on)rockEdge(hz,s);if(!heap)return;
    ctx.save();ctx.beginPath();for(i=0;i<N;i++)if(F.grid[i])ctx.rect(i*C-5,H-EDGE_LOW-4,C+10,EDGE_LOW+SHAKE_PAD+4);ctx.clip();
    layStones(F,hz);hz.footing(ctx,Brush,{hill:[],grid:F.grid},footingOf(s));ctx.restore();
  }
  /* 판 끝에서 스민 만큼만 바위와 안개를 다시 얹는다: 아래로 갈수록 짙어지는 한 장이라 덮은 자리의 위·옆 금이 보이지 않는다. 바위 모양이나 안개빛이 바뀔 때만 굽는다 */
  var edgePad=null,edgePadKey='',EDGE_ROOM=18;
  function rockEdge(hz,s){
    var F=s.floor,N=F.hill.length,C=W/N,o=footingOf(s),i,key=scale+'|'+o.tone+'|',w=canvas.width,h=Math.round(EDGE_ROOM*scale),g,l;for(i=0;i<N;i++)key+=(F.hill[i]*2|0)+',';
    if(!edgePad||edgePad.width!==w||edgePad.height!==h){dropCanvas(edgePad);edgePad=offscreen(w,h);edgePadKey='';}
    if(edgePadKey!==key){edgePadKey=key;g=edgePad.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
      g.setTransform(scale,0,0,scale,0,-(H-EDGE_ROOM)*scale);g.save();g.beginPath();for(i=0;i<N;i++)if(F.hill[i]>3)g.rect(i*C-3,H-EDGE_ROOM,C+6,EDGE_ROOM);g.clip();hz.hill(g,Brush,F,{cell:C,cols:N,scale:scale,tone:(o&&o.tone)||footingFor.tone});g.restore();hz.footing(g,Brush,{hill:F.hill},o);
      g.setTransform(1,0,0,1,0,0);l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(.5,'rgba(0,0,0,.9)');l.addColorStop(.62,'rgba(0,0,0,1)');l.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-in';g.fillStyle=l;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';}
    ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';if(Ink.raw)Ink.raw(1);ctx.drawImage(edgePad,0,H-EDGE_ROOM,W,EDGE_ROOM);if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  /* 솟은 바위의 뿌리: 판 끝 줄에서 바위를 거울처럼 이어 여백 쪽으로 스미게 한다. 안개만으로는 판 끝 높이에 가로줄이 남았다(1-1 9차 준비). 바위 모양이 바뀔 때만 다시 굽는다 */
  var rootPad=null,rootKey='',ROOT_H=30;
  function rockRoot(hz,F){
    var N=F.hill.length,C=W/N,i,key=scale+'|',on=false,w=canvas.width,h=Math.round(ROOT_H*scale),g,l;for(i=0;i<N;i++){key+=(F.hill[i]*2|0)+',';if(F.hill[i]>3)on=true;}if(!on||!Ink)return;
    if(!rootPad||rootPad.width!==w||rootPad.height!==h){dropCanvas(rootPad);rootPad=offscreen(w,h);rootKey='';}
    if(rootKey!==key){rootKey=key;g=rootPad.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.save();g.beginPath();for(i=0;i<N;i++)if(F.hill[i]>3)g.rect((i*C-3)*scale,0,(C+6)*scale,h);g.clip();
      g.setTransform(scale,0,0,-scale,0,H*scale);hz.hill(g,Brush,F,{cell:C,cols:N,scale:scale,tone:footingFor.tone});g.restore();l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(0,0,0,1)');l.addColorStop(.35,'rgba(0,0,0,.6)');l.addColorStop(1,'rgba(0,0,0,0)');g.globalCompositeOperation='destination-in';g.fillStyle=l;g.fillRect(0,0,w,h);}
    ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(rootPad,0,H,W,ROOT_H);ctx.restore();
  }
  /* 착지 자리 윤곽이 바닥에 닿을 때: 판 끝에서 스민 밑변을 다시 긋고 여백까지 잇는다(1-1 8차 심사: 윤곽의 아래가 잘려 열려 보였다) */
  var landMark=null;
  function landFoot(hz,F,y){if(!landMark||!landMark.low||!F.pieces.length)return;ctx.save();ctx.beginPath();ctx.rect(0,y,W,60);ctx.clip();hz.landing(ctx,Brush,landMark,Arcade.FLOOR_CELL,landMark.near);ctx.restore();}
  function layStones(F,hz){var C=Arcade.FLOOR_CELL,N=Arcade.FLOOR_COLS,heap=[],c,r,at=function(cc,rr){return cc>=0&&cc<N&&rr>=0&&rr<6&&F.grid[rr*N+cc];};
    for(r=0;r<6;r++)for(c=0;c<N;c++)if(F.grid[r*N+c])heap.push([c*C,H-(r+1)*C,at(c-1,r)||c===0,at(c+1,r)||c===N-1,at(c,r+1),r===0&&!aroundOn||at(c,r-1)]);hz.stones(ctx,Brush,heap,C,{scale:scale,width:W,bottom:aroundOn?H+99:H});return heap;} // 휴대폰에서는 아래로 여백이 이어진다: 맨 아랫줄에도 윤곽을 두른다
  var footingFor={};
  function footingOf(s){footingFor.cell=W/s.floor.hill.length;footingFor.cols=s.floor.hill.length;var t=Hue&&s.hue?Hue.mistColor(s,Arcade.STAGES):'240,231,211',k=.26*(NIGHT[s.stageIndex]||0)+.12*(DEPTH[s.stageIndex]||0),d=(Hue&&s.hue&&Hue.shadeColor?Hue.shadeColor(s,Arcade.STAGES):'70,64,70').split(',');footingFor.tone=t.split(',').map(function(v,i){return Math.round(v*(1-k)+(d[i]*.55+(+d[0]+ +d[1]+ +d[2])/3*.45)*k);}).join();return footingFor;} // 안개빛은 늘 그곳의 빛이다: 쪽빛 밤에 크림색 띠가 떠 보였다(1-2 20차 준비)
  var PAD_TUCK=14; // 여백 그림이 판 밑으로 들어가 있는 만큼(px): 타격 때 판이 다가가거나 흔들려도 틈이 보이지 않는다
  var PAD_EASE=[[0,0],[.12,.01],[.25,.06],[.4,.2],[.55,.42],[.72,.7],[.88,.92],[1,1]]; // 판 끝에서 기울기 없이 시작한다: 곧은 기울기가 판 끝에서 꺾이면 단이 없어도 가로줄로 보였다(1-2 25차 심사 네 분야)
  var PAD_PAPER=.46; // 화면 끝에서 한지로 옅어지는 만큼: 위쪽 체력 막대와 아래 단추가 그림 위에서도 읽힌다
  /* 체력 줄 뒤를 지나는 큰 물체(1-2 17차 심사 구도·UX·연출): 신호등·소용돌이·네모 조각이 새까만 채로 막대 끝과 쉼 단추를 덮었다. 그런 것이 걸쳐 있는 동안만 위 여백에 안개 한 겹을 물체 앞에 둔다. 판 안으로 들어오면 제 짙기다 */
  var roofK=0,roofSeen=0;
  function roofBusy(s){
    var i,L=(s.weapons||[]).concat(s.cannons||[]);if(mode!=='playing'||s.stage!=='card')return false; // 보스전에만: 잡몹 구간에는 가릴 막대가 없고, 짙은 하늘에 밝은 띠만 남는다
    if(s.floor)for(i=0;i<s.floor.pieces.length;i++)if(s.floor.pieces[i].y<Arcade.FLOOR_CELL)return true;
    for(i=0;i<L.length;i++)if(L[i].y<52)return true;if(s.stage==='card')for(i=0;i<s.mobs.length;i++)if(s.mobs[i].y<34)return true;
    for(i=0;i<s.n;i++)if(s.bsize[i]===SHAPE_PROP&&!(s.bexit&&s.bexit[i])&&s.by[i]<propLong(Arcade.PROPS[s.bcolor[i]])*s.sizeScale*.5)return true;
    for(i=0;s.risers&&i<s.risers.length;i++)if(!s.risers[i].fade&&s.risers[i].y-s.risers[i].size*.6<0&&s.risers[i].y>-80)return true;return false;
  }
  function roofMist(s,tone,top){
    var dt=Math.max(0,Math.min(.1,visual-roofSeen)),g;roofSeen=visual;roofK+=((roofBusy(s)?1:0)-roofK)*Math.min(1,dt*9);if(roofK<.03)return;
    g=ctx.createLinearGradient(0,4,0,top);g.addColorStop(0,'rgba('+tone+',0)');g.addColorStop(.5,'rgba('+tone+',.3)');g.addColorStop(1,'rgba('+tone+',.44)');
    ctx.globalAlpha=roofK;ctx.fillStyle=g;ctx.fillRect(-SHAKE_PAD*2,top-SHAKE_PAD,W+SHAKE_PAD*4,4-top+SHAKE_PAD);ctx.globalAlpha=1;
  }
  function finishAround(s){
    if(!aroundOn){aroundOver.length=attackMark=overMark=0;return;}
    var tone=Hue&&s.hue&&Hue.mist(s,0)>.6?Hue.mistColor(s,Arcade.STAGES):'240,231,211';
    eachPad(function(p,i){
      var y0=p.y0-SHAKE_PAD,h=p.y1-p.y0+SHAKE_PAD*2,g;
      ctx.save();ctx.globalAlpha=1;ctx.setTransform(scale,0,0,scale,p.e,p.f);g=ctx.createLinearGradient(0,i?H:0,0,i?p.y1:p.y0);PAD_EASE.forEach(function(e){g.addColorStop(e[0],'rgba('+tone+','+(PAD_PAPER*e[1]).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(p.x0,p.y0,p.x1-p.x0,p.y1-p.y0);ctx.restore(); // 한지빛이 먼저, 판을 덮은 어둠과 빛이 그 위에: 등장 컷에서 화면 위아래 끝만 허옇게 남지 않는다
      layOver(0,attackMark,y0,h);attackTail(s,i);layOver(attackMark,overMark,y0,h);crossEdge(s,p,i);if(!i){ctx.save();ctx.globalAlpha=1;ctx.setTransform(scale,0,0,scale,p.e,p.f);roofMist(s,tone,p.y0);ctx.restore();}layOver(overMark,aroundOver.length,y0,h); // 판에서 탄 밑에 깔린 빛은 여백에서도 탄 밑에, 탄 위를 덮은 어둠은 위에: 판 끝에서 탄의 진하기가 갈리지 않는다. 큰 그림 공격의 꼬리도 판에서와 같은 차례(attackMark)에 놓는다: 필살의 종이빛이 꼬리만 덮어 판 끝에 일직선이 섰다
      ctx.globalAlpha=1;ctx.setTransform(scale,0,0,scale,p.e,p.f);
      if(i&&s.floor&&mode!=='title'){var hz=hazardBrush();if(hz&&hz.rockRoot){rockRoot(hz,s.floor);hz.footing(ctx,Brush,s.floor,footingOf(s));landFoot(hz,s.floor,H);}}
      if(i&&s.player.y>H-52&&mode!=='title')drawPlayer(s); // 맨 아래까지 내려온 영웅의 발과 구름이 잘리지 않는다
      if(Ink.grain)Ink.grain(ctx,W,H,!!i);
    });
    aroundOver.length=attackMark=overMark=0;if(Ink.rim)Ink.rim(0); // 판 가장자리의 먹 번짐은 걷는다: 이제 판에는 가장자리가 없다
  }
  /* PC 양옆: 판 안의 벽과 같은 그림을 밖으로 이어 세운다. 왼쪽 벽에는 오른쪽 그림을, 오른쪽 벽에는 왼쪽 그림을 써서 거울에 비친 듯하지 않게 한다 */
  // 가벼운 그림에서도 세운다. 다만 흐르지 않고 가만히 서 있다(구운 그림을 얹어 두기만 하므로 값이 들지 않는다). 전에는 흐린 맵 그림으로 돌아갔다(1-1 공개판 확인)
  function drawWings(s){
    if(!Wings)return;var g=Arcade.STAGES[s.stageIndex],key,l,r,was=wingsOn;if(hudOut!=='side'||!g||!canvas.getBoundingClientRect){if(was){wingsOn=false;Wings.hide();moodKey='?';}return;}
    if(!wingRect||(wingAt++%30)===0&&!(canvas.style&&canvas.style.transform)){wingRect=canvas.getBoundingClientRect();} /* 판이 흔들리거나 다가간 순간에 재면 자리가 1~2픽셀 달라져 옆벽을 전투 중에 통째로 다시 구웠다(1-1) */key=FG_STAGE[s.stageIndex]||g.part+'l'+g.part+'r';l=key.substr(2,2);r=key.substr(0,2);
    wingsOn=Wings.frame({rect:wingRect,k:wingRect.width/W,arts:[fgWhole[l],fgWhole[r]],dense:[l.charAt(1),r.charAt(1)],lamps:[Wings.LAMPS[l],Wings.LAMPS[r]],key:s.stageIndex+key,seed:s.stageIndex,stage:s.stageIndex,land:landArt[s.stageIndex]&&landArt[s.stageIndex].set||null,vista:landArt[s.stageIndex]&&landArt[s.stageIndex].vista||null,dyes:Hue&&Hue.PARTS[Hue.lookOf(g)].c||null,tick:lite?0:wayWall/.42,ghost:sceneGhost?ghostAlpha():0,mood:wingMood(s),night:STAND_NIGHT[g.part]});if(was!==wingsOn){moodKey='?';shadeFrame(0,0);}
  }
  /* PC 판의 좌우 끝(1-2 19차 심사 구도·공간: 곧은 검은 띠 둘이 판을 상자로 가뒀다): 손으로 찢은 한지의 결. 들쭉날쭉한 끝으로 판 밖의 짙은 종이가 파고들고, 찢긴 자리에 흰 섬유가 일어난다. 스테이지의 밤 색이 바뀔 때만 다시 굽는다 */
  var DECKLE=14,deckle=null;
  function drawDeckle(s){
    if(!wingsOn||!Ink||!Ink.raw||!Wings||!Wings.edge)return;var g=Arcade.STAGES[s.stageIndex],tone=Wings.edge(STAND_NIGHT[g&&g.part]),i;
    if(!deckle||deckle.key!==tone+scale){if(deckle)deckle.art.forEach(dropCanvas);Ink.raw(1);deckle={key:tone+scale,art:[0,1].map(function(k){return Wings.deckle(DECKLE,H,scale,tone,!!k);})};Ink.raw(-1);}
    ctx.save();ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';Ink.raw(1);for(i=0;i<2;i++)ctx.drawImage(deckle.art[i],i?W-DECKLE:0,0,DECKLE,H);Ink.raw(-1);ctx.restore();
  }
  function wingMood(s){var b=s.boss;return s.stage!=='card'||!b||b.down?0:b.mid?.3:s.cardDown&&Arcade.finalPhase(s)?1:Math.min(.9,.6+.14*scar.q);} // 판 밖의 어둠: 잡몹 0, 중간보스, 보스, 마지막 공격 차례로 짙어진다
  function dyeMargin(s){if(Hue&&Ink&&bleedArt)Hue.margin(s.hue?Ink.wash(bleedArt):null,s,s.hue?Hue.partOf(s,Arcade.STAGES):0,visual);}
  function drawScenery(s){
    if(held>=0&&background){
      var real=s.stageIndex,go=sceneReady(real)||visual>heldUntil;s.stageIndex=held;try{scenery(s);if(!go&&!aroundOn)dyeMargin(s);}finally{s.stageIndex=real;}
      if(!go)return;
      dropCanvas(sceneGhost);sceneGhost=offscreen(canvas.width,canvas.height);if(Ink.raw)Ink.raw(1);sceneGhost.getContext('2d').drawImage(canvas,0,0);if(Ink.raw)Ink.raw(-1);ghostFade=1;oldSeams=seams;if(aroundOn)aroundGhost(true);
      held=-1;commitBleed();dropCanvas(oldBackground);oldBackground=null;dropCanvas(background);background=null;backgroundStage=-1;
    }
    held=-1;scenery(s);if(aroundOn)aroundGhost(false);else dyeMargin(s);
    if(sceneGhost){ctx.save();ctx.setTransform(1,0,0,1,0,0);if(Ink.raw)Ink.raw(1);ctx.globalAlpha=1;wipeGhost(sceneGhost,0);ctx.drawImage(sceneGhost,0,0);if(Ink.raw)Ink.raw(-1);ctx.restore();wipeCloud();
      ghostFade-=Math.min(.05,drawnFor||0)/SCENE_FADE;if(bleedGhost)bleedGhost.el.style.opacity=ghostAlpha();if(ghostFade<=0){dropCanvas(sceneGhost);sceneGhost=null;oldSeams=[];dropBleedGhost();}}
  }
  /* 무대가 바뀌는 경계(1-2 23차 심사 공간 "두 장소가 통째로 겹쳐 비친다"): 위에서 내려오는 구름 띠의 위는 새 장소, 아래는 떠나온 장소다. 앞 무대의 그림(ghost)을 위에서부터 물 자국 모양으로 지워 내려간다 */
  var WIPE=150,wipeMask=null;
  function wipeAt(){var t=aroundOn&&aroundPads[0]&&aroundPads[0].live?aroundPads[0].y0:0,b=aroundOn&&aroundPads[1]&&aroundPads[1].live?aroundPads[1].y1:H,u=1-ghostFade;u=u*u*(3-2*u);return t-20+(b-t+WIPE+40)*u;}
  function wipeGhost(c,f){ // f: 이 그림판에서 판 좌표 0 이 놓인 자리(화소)
    var g=c.getContext('2d'),y=wipeAt()*scale+f,h=WIPE*scale;if(!wipeMask)wipeMask=mist(W,WIPE,false,41,.5);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.fillStyle='#000';if(y-h>-2)g.fillRect(0,-2,c.width,y-h+3);g.drawImage(wipeMask,0,y-h,c.width,h);
  }
  function wipeCloud(){if(!Ink||!Ink.footCloud||ghostFade<=0)return;var y=wipeAt()-WIPE*.5,a=Math.min(1,ghostFade*6)*Math.min(1,(1-ghostFade)*8),i;for(i=0;i<4;i++)Ink.footCloud(ctx,W*(.04+.31*i),y+(i&1?16:-12),170,visual*1.3+i*2.3,a*.85);}
  function ghostAlpha(){return Math.max(0,ghostFade*ghostFade*(3-2*ghostFade));}
  /* 판 둘레 이음매(12-24, 휴대폰·태블릿): 전투 그림이 여백의 종이로 번지며 스며든다. 예전에는 판 끝이 자로 자른 듯 끊겼다.
     캔버스에 CSS 마스크를 걸면 매 프레임 합성이 한 벌 늘고 판을 투명하게 만들어야 한다(모바일 최적화 11-21) → 여백(#arcade-bleed)에 깔린 바로 그 자리의 그림을 띠로 미리 구워 판 끝에 얹는다.
     영웅이 갈 수 있는 자리(위 40, 아래 14, 양옆 8)는 가리지 않는다. */
  var SEAM=16,SEAM_SIDE=8,SEAM_DEEP=58,seams=[],deepSeams=[],seamDirty=true,seamPart=-1;
  function huePart(){return Hue&&Hue.ready()&&state&&state.hue?Hue.partOf(state,Arcade.STAGES):-1;}
  /* 판 끝에서 안으로 스미는 물 자국(1.5칸마다 한 점, 늘려 쓴다): 느린 물결로 깊이를, 잔결로 가장자리를 흩뜨린다. 맨 끝은 늘 다 덮어 가로줄이 남지 않는다 */
  function mist(w,h,flip,seed,base){
    var mw=Math.ceil(w/1.5),mh=Math.ceil(h/1.5),c=offscreen(mw,mh),g=c.getContext('2d'),im=g.createImageData(mw,mh),D=im.data,x,y,v,u,f,a;
    function r(i,j){var q=Math.sin(i*127.1+j*311.7+seed*.37)*43758.5453;return q-Math.floor(q);}
    function n(px,py){var i=Math.floor(px),j=Math.floor(py),s=px-i,t=py-j;s=s*s*(3-2*s);t=t*t*(3-2*t);return (r(i,j)*(1-s)+r(i+1,j)*s)*(1-t)+(r(i,j+1)*(1-s)+r(i+1,j+1)*s)*t;}
    for(y=0;y<mh;y++)for(x=0;x<mw;x++){v=(flip?mh-1-y:y)/mh;u=x/mw*w;f=(base||.4)+.62*n(u*.021,v*.7)+.34*(n(u*.062,v*2.2+9)-.5)+.2*(n(u*.19,v*7+31)-.5)+.09*(n(u*.7,v*26+57)-.5);a=Math.max(0,Math.min(1,(f-v)/.4));a=a*a*(3-2*a)*Math.min(1,(1-v)*5);D[(y*mw+x)*4+3]=a*245;}
    g.putImageData(im,0,0);return c;
  }
  function buildSeams(){
    seamDirty=false;seamPart=huePart();seams=[];deepSeams=[];screenBox=null;if(aroundOn||!Ink||!Ink.wash||!compact||!bleedArt||!canvas.getBoundingClientRect)return;
    var r=canvas.getBoundingClientRect(),vw=global.innerWidth,vh=global.innerHeight,wc=Ink.wash(bleedArt),paper=!lite&&Ink.sheet&&Ink.sheet(),fibre=paper&&Ink.sheet(true);if(!wc||!(wc.width>0)||!(r.width>0)||!(vh>0))return;
    screenBox={x:(vw/2-r.left)*W/r.width,y:(vh/2-r.top)*H/r.height,rx:vw*.56*W/r.width,ry:vh*.56*H/r.height};
    // 여백 그림의 자리(arcade.html): inset -24px, 세로 화면은 center/cover, 가로 화면은 높이에 맞춰 옆으로 이어 붙인다
    var land=vw>=vh,k=W/r.width,fit=(land?(vh+48)/wc.height:Math.max((vw+48)/wc.width,(vh+48)/wc.height))*k,iw=wc.width*fit,ih=wc.height*fit,ix=(vw/2-r.left)*k-iw/2,iy=(vh/2-r.top)*k-ih/2;
    var tone=land?'sepia(.16) contrast(.36) brightness(1.34) blur('+(1.5*k*scale).toFixed(1)+'px)':'sepia(.12) brightness(.86) blur('+(1.2*k*scale).toFixed(1)+'px)';
    if(Ink.raw)Ink.raw(1);
    // 마지막 값 deep: 배경 바로 위(몹·탄 아래)에 까는 넓고 갈라진 자락. 얇은 띠만으로는 판 끝이 가로줄로 보였다(12-24 1차 심사)
    try{[[r.top,0,0,W,SEAM,0,1],[vh-r.bottom,0,H-SEAM,W,SEAM,0,-1],[r.left,0,0,SEAM_SIDE,H,1,0],[vw-r.right,W-SEAM_SIDE,0,SEAM_SIDE,H,-1,0],[r.top,0,0,W,SEAM_DEEP,0,1,1],[vh-r.bottom,0,H-SEAM_DEEP,W,SEAM_DEEP,0,-1,1]].forEach(function(e){
      if(e[0]<8)return; // 여백이 없으면 스며들 종이도 없다
      var x=e[1],y=e[2],w=e[3],h=e[4],deep=e[7],c=offscreen(w*scale,h*scale),g=c.getContext('2d'),filter='filter' in g,t,fade=g.createLinearGradient(e[5]<0?w:0,e[6]<0?h:0,e[5]>0?w:0,e[6]>0?h:0);
      g.scale(scale,scale);if(filter)g.filter=tone;
      for(t=land?Math.floor((x-ix)/iw):0;ix+t*iw<x+w;t++){g.drawImage(wc,ix+t*iw-x,iy-y,iw,ih);if(!land)break;}
      if(filter)g.filter='none';else if(!land){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(0,0,w,h);}
      var plain=null,n=null,nf=null;if(!deep){plain=offscreen(c.width,c.height);plain.getContext('2d').drawImage(c,0,0);}
      if(paper){ // 프레임 끝에 한지 결이 곱해진다(ink-v43 finish) → 그만큼 미리 나눠 두어야 여백과 같은 색이 된다
        var sx=paper.width/W,sy=paper.height/H,undo=function(im){var u=offscreen(c.width,c.height),q=u.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,u.width,u.height);q.globalCompositeOperation='difference';q.drawImage(im,x*sx,y*sy,w*sx,h*sy,0,0,u.width,u.height);return u;};
        n=undo(paper);if(!deep&&fibre)nf=undo(fibre);
        g.globalCompositeOperation='color-dodge';g.drawImage(n,0,0,w,h);}
      [[0,1],[.12,.97],[.35,.74],[.6,.34],[.82,.08],[1,0]].forEach(function(p){fade.addColorStop(p[0],'rgba(0,0,0,'+p[1]+')');});
      if(deep){ // 물이 스민 듯 자리마다 깊이가 다른 자락. 세로 조각으로 오린 자락은 선명한 화면에서 바코드처럼 줄이 졌다(12-31)
        var m=mist(w,h,e[6]<0,y);
        g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,w,h);deepSeams.push([c,x,y,w,h,Hue&&Hue.ready()&&state&&state.hue?Hue.tintSeam(c,x,w,h,Hue.partOf(state,Arcade.STAGES)):null]);return;}
      [c,plain,n,nf].forEach(function(l){if(!l)return;var f=l.getContext('2d');f.setTransform(scale,0,0,scale,0,0);f.globalCompositeOperation='destination-in';f.fillStyle=fade;f.fillRect(0,0,w,h);});seams.push([c,x,y,w,h,plain,n,nf,Hue&&Hue.ready()&&state&&state.hue?Hue.tintSeam(c,x,w,h,Hue.partOf(state,Arcade.STAGES)):null,plain&&Hue&&Hue.ready()&&state&&state.hue?Hue.tintSeam(plain,x,w,h,Hue.partOf(state,Arcade.STAGES)):null]);});
    }catch(e){seams=[];deepSeams=[];}finally{if(Ink.raw)Ink.raw(-1);}
  }
  /* deep 배경 바로 위의 넓은 자락. part 는 판 전체를 빛·어둠·인주로 덮은 순간에 맨 끝에 얹어 한지 결만큼 되돌리는 띠: 6 = 가장자리 번짐까지, 7 = 번짐을 걷은 순간(Ink.rim)의 결만.
     덮는 색은 drawMood 가 결을 나누지 않은 그림(5)에 섞어 얹는다. 그래서 판 끝의 색이 여백과 똑같아져 가로줄이 남지 않는다 */
  function drawSeams(deep,part,alpha){
    if(aroundOn)return;if(seamDirty||seamPart!==huePart())buildSeams();var L=deep===true?deepSeams:seams,k=part||0;if(!L.length)return;
    ctx.save();Ink.raw(1);ctx.globalAlpha=alpha===undefined?1:alpha;ctx.globalCompositeOperation=k>5?'color-dodge':'source-over';for(var i=0;i<L.length;i++)if(L[i][k])ctx.drawImage(L[i][k],L[i][1],L[i][2],L[i][3],L[i][4]);
    var dye=!k&&Hue&&state?Hue.strength(state):0;if(dye>0){ctx.globalAlpha*=dye;for(i=0;i<L.length;i++){var dyed=L[i][deep===true?5:8];if(dyed)ctx.drawImage(dyed,L[i][1],L[i][2],L[i][3],L[i][4]);}} // 채색: 판 끝 자락도 같은 색을 띤다
    if(!k&&deep!==true&&sceneGhost&&oldSeams.length&&oldSeams!==seams){ctx.globalAlpha=ghostAlpha();for(i=0;i<oldSeams.length;i++){ctx.drawImage(oldSeams[i][0],oldSeams[i][1],oldSeams[i][2],oldSeams[i][3],oldSeams[i][4]);}} // 무대를 바꾸는 동안 앞 여백 자락도 같은 빠르기로 걷힌다
    Ink.raw(-1);ctx.restore();
  }
  /* 판 밖 여백도 같은 순간에 반응한다(12-25 심사: 판 안만 번쩍이고 둘레는 가만히 있어 창문 속 그림 같았다).
     여백 그림(#arcade-bleed) 위에 얹은 빈 판(#arcade-mood)의 색과 진하기만 바꾸고, 휴대폰에서 판 끝에 스민 여백 그림(seams)에도 같은 색을 같은 만큼 얹어 이어지게 한다.
     밝아지는 것은 보스를 때리고 쓰러뜨린 순간, 어두워지는 것은 맞은 순간이다. 맞은 순간의 어둠은 영웅 둘레가 비어 있으므로 여백도 같은 중심에서 같은 거리만큼 비운다. */
  var MOOD_LIGHT='#f2e9d6',MOOD_DARK='#121014',HURT_RED='178,52,40',HURT_SHADE='18,16,20',HUSH='#1e1a18',CUT_INK='#14100f',moodKey='',moodSeams=[],moodHush=0; // moodHush: 필살기를 부르는 동안 판을 한 겹 누르는 만큼(HeroFx.hush) 여백도 누른다
  var SPOT_IN=46,SPOT_OUT=330,SPOT=[[0,0],[.3,.3],[1,.68]]; // 영웅에서 거리(판 px)와 어둠의 진하기. 판 안(drawHurtBeat)과 여백이 함께 쓴다
  var SPELL_IN=640*.22,SPELL_OUT=640*.85,SPELL_STOPS=[[0,0],[.55,.2],[1,.68]],SPELL_SHADE='24,20,16'; // 스펠을 부를 때 보스 둘레만 남기고 조이는 먹. 판 안과 여백이 함께 쓴다
  function pool(g,x,y,r0,r1,rgb,stops,v){var q=g.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(function(e){q.addColorStop(e[0],'rgba('+rgb+','+(+(e[1]*v).toFixed(4))+')');});return q;}
  function poolCss(p,r0,r1,rgb,stops,v){var f=global.innerWidth*.56/screenBox.rx;return 'radial-gradient(circle '+(r1*f).toFixed(1)+'px at '+(global.innerWidth/2+(p.x-screenBox.x)*f).toFixed(1)+'px '+(global.innerHeight/2+(p.y-screenBox.y)*f).toFixed(1)+'px,'+stops.map(function(e){return 'rgba('+rgb+','+(e[1]*v).toFixed(3)+') '+((r0+(r1-r0)*e[0])/r1*100).toFixed(1)+'%';}).join(',')+')';}
  function spotShade(g,x,y){return pool(g,x,y,SPOT_IN,SPOT_OUT,HURT_SHADE,SPOT,1);}
  /* PC 의 액자와 둘레 그림자. 판이 빛으로 비는 순간에는 그림자도 걷히고, 맞은 순간에는 인주색이 액자 밖까지 번진다(12-25 심사: 판만 밝아지고 둘레는 검게 남아 창문 속 그림 같았다) */
  function shadeFrame(light,red){var rim=canvas.parentNode&&canvas.parentNode.style||canvas.style;rim.boxShadow=hudOut!=='side'?'':wingsOn?'0 0 38px 3px rgba(20,16,18,'+(.5*(1-light)).toFixed(2)+')'+(red>0?',0 0 120px 34px rgba('+HURT_RED+','+(.72*red).toFixed(2)+')':''):'0 0 0 1px rgba(214,180,120,.55),0 0 0 5px rgba(10,8,16,.92),0 0 0 6px rgba(214,180,120,.3)'+(red>0?',0 0 120px 34px rgba('+HURT_RED+','+(.72*red).toFixed(2)+')':'')+',0 0 60px 20px rgba(0,0,0,'+(.8*(1-light)).toFixed(2)+')';}
  /* 등장 컷이 판을 누르는 만큼 여백도 누른다(12-31 3차 심사: 판만 어두워지고 위아래 띠는 밝게 남아 상자처럼 보였다) */
  function cutShade(s){var C=global.HapilBossCut,i=C&&s&&mode==='playing'&&Arcade.entrancePhase?Arcade.entrancePhase(s):null,mid=i&&!!Arcade.SEGMENTS[s.seg].mid,u;if(!i)return 0;if(i.phase==='cutin')return C.shade(i.t,mid);u=arrival(s);return u<1?.5*Math.pow(1-u,1.5):0;}
  /* 본보스가 들어서는 모습(1-2 17차 심사 VFX·연출: 머리가 판 위로 나간 채 잘려 내려왔고, 컷인 뒤 밝은 판에 빈 구름만 떴고, 보스마다 똑같았다): 처음부터 판 안 제자리에서 컷인의 어둠 속 검은 실루엣으로 서고, 구름이 비키며 머리부터 드러난다.
     비키는 길은 다섯이다. 0 구름이 발치로 가라앉는다, 1 옆에서 걸어 들어온다, 2 먹 안개가 좌우로 갈라진다, 3 먼 데서 점으로 나타나 다가온다, 4 하늘에서 내리꽂혀 구름을 터뜨린다.
     스테이지 차례로 돌려 잇닿은 보스가 같은 모습으로 나오지 않는다(1-3 29차 심사 연출: 등장 순서가 보스마다 같다) */
  var ENTRY=[2,4,0,3,1],LAND=.36,landedAt=-1,entry={x:1,y:1,dy:0,near:1};
  function entryOf(s){return ENTRY[(s.stageIndex|0)%5];}
  function entryPose(u,way,tall){
    var o=entry,k;o.x=o.y=o.near=1;o.dy=0;if(!(u<1))return o;
    if(way===3){k=1-Math.pow(1-u,2.2);o.near=o.x=o.y=.3+.7*k;o.dy=-tall*.16*(1-k);}
    else if(way===4){if(u<LAND){k=u/LAND;o.dy=-tall*1.25*(1-k*k);o.y=1.1;o.x=.94;}else{k=(u-LAND)/(1-LAND);var q=Math.exp(-k*4.2)*Math.cos(k*9);o.y=1-.2*q;o.x=1+.15*q;o.dy=tall*.07*q;}}
    return o;
  }
  var ARRIVE=52;
  function arrival(s){var e=s.bossEntrance;return s.stage!=='intro'||s.boss.mid||!e||e.segment!==s.seg||e.enteredTick===null||e.enteredTick===undefined?1:Math.max(0,Math.min(1,(s.tick-e.enteredTick)/ARRIVE));}
  function arrivalVeil(x,y,tall,u,way){
    if(!(u<1)||!Ink||!Ink.footCloud)return;var e=1-Math.pow(1-u,2.4),a=Math.min(1,(1-u)*1.7);
    if(way===2){Ink.footCloud(ctx,x-tall*(.16+.72*e),y-tall*.42,tall*.9,visual,a);Ink.footCloud(ctx,x+tall*(.16+.72*e),y-tall*.42,tall*.9,visual+3,a);}
    else if(way===3)Ink.footCloud(ctx,x,y-tall*.1*(1-e),tall*(.5+.62*e),visual,a);
    else if(way===4){if(u>=LAND){var g=1-Math.pow(1-(u-LAND)/(1-LAND),2.6),f=(1-g)*.95;Ink.footCloud(ctx,x-tall*(.1+.78*g),y+tall*(.06-.1*g),tall*(.7+.3*g),visual,f);Ink.footCloud(ctx,x+tall*(.1+.78*g),y+tall*(.06-.1*g),tall*(.7+.3*g),visual+3,f);}}
    else Ink.footCloud(ctx,x,y-tall*(.72-.72*e),tall*1.08,visual,a);
  }
  function drawMood(light,dark,red,washed,spell){
    var hush=!light&&!dark&&moodHush>0,cast=!light&&!dark&&!hush&&spell&&spell.v>0&&compact&&screenBox?spell:null,up=!hush&&!cast&&light>=dark,v=Math.round(Math.min(1,Math.max(light,dark,hush?moodHush:0,cast?cast.v:0))*32)/32,r=Math.round(Math.max(0,Math.min(1,red))*16)/16,spot=cast||(!up&&!hush&&v&&compact&&screenBox&&state?state.player:null),
      key=v||r?(hush?'h':cast?'s':up?'l':'d')+v+'r'+r+(spot?'@'+Math.round(spot.x)+','+Math.round(spot.y):''):'',color=hush?HUSH:up?MOOD_LIGHT:MOOD_DARK,el,i,q,f,art,c,g;
    if(key!==moodKey){moodKey=key;if(!compact)shadeFrame(up?v:0,r);el=$('arcade-mood');if(el&&el.style){el.style.opacity=key?1:0;if(key){
      art=r&&compact?['radial-gradient('+(global.innerWidth*.56).toFixed(1)+'px '+(global.innerHeight*.56).toFixed(1)+'px at '+global.innerWidth/2+'px '+global.innerHeight/2+'px,'+RED_EDGE.map(function(e){return 'rgba('+HURT_RED+','+(e[1]*r).toFixed(3)+') '+e[0]*100+'%';}).join(',')+')']:[];
      if(spot)art.push(cast?poolCss(cast,SPELL_IN,SPELL_OUT,SPELL_SHADE,SPELL_STOPS,v):poolCss(spot,SPOT_IN,SPOT_OUT,HURT_SHADE,SPOT,v));
      el.style.backgroundColor=spot?'transparent':color+('0'+Math.round(v*(up||hush?1:HURT_DARK)*255).toString(16)).slice(-2);el.style.backgroundImage=art.length?art.join(','):'none';}}}
    if(!washed||!seams.length)return;
    // 휴대폰에서 판 끝에 스민 여백 그림(seams)에도 같은 색을 섞어 얹는다. 먼저 섞고 한 번에 얹어야 옅어지는 자리에 어두운 줄이 남지 않는다
    var dye=Hue&&state?Hue.strength(state):0;ctx.save();Ink.raw(1);ctx.globalAlpha=1;
    for(i=0;i<seams.length;i++){q=seams[i];if(!q[5])continue;c=moodSeams[i];if(!c||c.width!==q[5].width||c.height!==q[5].height)c=moodSeams[i]=offscreen(q[5].width,q[5].height);g=c.getContext('2d');
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(q[5],0,0);
      if(q[9]&&dye>0){g.globalCompositeOperation='source-atop';g.globalAlpha=dye;g.drawImage(q[9],0,0);} // 채색된 여백과 같은 색(12-31 3차 심사: 필살기 순간마다 판 끝 띠만 색이 빠져 일직선으로 끊겼다)
      if(v){g.globalCompositeOperation='source-atop';g.globalAlpha=v;g.setTransform(c.width/q[3],0,0,c.height/q[4],-q[1]*c.width/q[3],-q[2]*c.height/q[4]);g.fillStyle=cast?pool(g,cast.x,cast.y,SPELL_IN,SPELL_OUT,SPELL_SHADE,SPELL_STOPS,1):spot?spotShade(g,spot.x,spot.y):color;g.fillRect(q[1],q[2],q[3],q[4]);}
      ctx.drawImage(c,q[1],q[2],q[3],q[4]);}
    Ink.raw(-1);ctx.restore();
  }
  /* 맞은 순간의 인주색 테두리(사용자 11-16 카드 선택 "인주색 그대로 두기"). PC 는 판의 네 변을, 휴대폰은 화면 전체의 둘레를 따라 물든다: 판 안과 여백에 같은 타원을 그려 판 끝에서 끊기지 않는다 */
  var RED_EDGE=[[0,0],[.74,0],[.86,.12],[.95,.46],[1,.74]],screenBox=null;
  function drawRedEdge(a){
    var b=compact&&screenBox||{x:W/2,y:H/2,rx:W*.56,ry:H*.56},g;ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.rx,b.ry);g=ctx.createRadialGradient(0,0,0,0,0,1);
    RED_EDGE.forEach(function(e){g.addColorStop(e[0],'rgba('+HURT_RED+','+e[1]*a+')');});ctx.fillStyle=g;ctx.fillRect(-4,-4,8,8);ctx.restore();
  }
  /* 배경 넘기기(12-24): 스테이지가 바뀌거나 그림이 뒤늦게 오면 뚝 끊기지 않고 앞 배경이 먹이 마르듯 0.8초에 걸쳐 걷힌다. 그림만. */
  var oldBackground=null,oldTall=0,oldFade=0;
  function dropCanvas(c){if(c)c.width=c.height=0;}
  function retireBackground(){
    if(!background)return;
    if(Ink&&!lite&&(mode==='playing'||mode==='chapter')){dropCanvas(oldBackground);oldBackground=background;oldTall=backgroundTall;oldFade=1;}else dropCanvas(background);
    background=null;
  }
  // 그림이 오기 전의 빈 한지: 스테이지 색조가 양옆에 옅게 스민다(예전에는 원·줄 무늬가 떴다)
  function paperBackground(index){
    var c=offscreen(W/2,(H+160)/2),g=c.getContext('2d'),k=hexRgb(tintOf(index)),m=Math.max(k[0],k[1],k[2],1),t=k.map(function(v,i){return Math.round([150,142,126][i]*(.55+.45*v/m));}),w=c.width,h=c.height;
    if(Ink.raw)Ink.raw(1);g.fillStyle='rgb(236,227,208)';g.fillRect(0,0,w,h);
    for(var side=0;side<2;side++){var gr=g.createLinearGradient(side?w:0,0,side?w*.56:w*.44,0);gr.addColorStop(0,'rgba('+t+',.85)');gr.addColorStop(.5,'rgba('+t+',.3)');gr.addColorStop(1,'rgba('+t+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}
    if(Ink.raw)Ink.raw(-1);return c;
  }
  /* 흐린 바닥은 먹을 한 번 더 올린다(1-2 19차 심사 공간·조명: 바닥의 길과 돌이 안개처럼 옅어 가운데가 빈 종이로 보였다). 가운데 길의 진하고 옅은 차이를 재서 모자란 만큼만, 스테이지를 열 때 한 번 */
  var DEEP_WANT=34;
  function deepenFloor(c){
    try{var q=document.createElement('canvas'),g,d,i,n=0,a=0,b=0,v,k,bins=new Uint32Array(256);q.width=60;q.height=180;g=q.getContext('2d',{willReadFrequently:true});g.drawImage(c,c.width*.22,0,c.width*.56,c.height,0,0,60,180);d=g.getImageData(0,0,60,180).data;
      for(i=0;i<d.length;i+=4){v=(d[i]*2+d[i+1]*5+d[i+2])/8;a+=v;b+=v*v;bins[v|0]++;n++;}a/=n;v=Math.sqrt(Math.max(0,b/n-a*a));k=Math.max(0,Math.min(1,(DEEP_WANT-v)/12));if(k<.06)return;
      for(i=255,a=0;i>0&&a<n*.25;i--)a+=bins[i];a=i/255; // 종이(밝은 쪽 네 점 중 하나)의 밝기는 그대로 두고 먹만 짙어지게 마지막에 되올린다
      var y=c.getContext('2d'),o=offscreen(c.width,c.height),x=o.getContext('2d'),soft='filter' in y;if(!soft)k*=.5;x.drawImage(c,0,0);x.globalCompositeOperation='multiply';x.globalAlpha=k;x.drawImage(c,0,0);
      y.save();y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='copy';if(soft)y.filter='brightness('+(1/(1-k+k*a)).toFixed(3)+')';y.drawImage(o,0,0);y.filter='none';y.restore();dropCanvas(o);
    }catch(e){}
  }
  function buildBackground(index){
    setBleed(index);
    var lk=loopOf(index),limg=lk&&images[lk];
    if(limg&&Ink){ // 채색 수묵으로 구운 그림을 화면 화소에 1:1 로 맞춘다(두 배 화면에서 흐리지 않게). 맨 아래 두 줄은 윗줄을 이어 붙여 이음매를 감춘다
      retireBackground();
      var iw=Math.round(W*scale),ih=Math.max(240,Math.round(iw*limg.height/limg.width)),ic=offscreen(iw,ih+2),ig=ic.getContext('2d');ig.imageSmoothingQuality='high';
      ig.drawImage(limg,0,0,iw,ih);ig.drawImage(ic,0,0,iw,2,0,ih,iw,2);
      deepenFloor(ic);background=ic;backgroundTall=ih/scale;backgroundStage=index;return;
    }
    if(Ink&&!(images['bg-'+themeOf(index).bg])){retireBackground();background=paperBackground(index);backgroundTall=H+160;backgroundStage=index;return;}
    if(limg){
      if(background){background.width=background.height=0;background=null;}
      var lt=Math.max(120,Math.round(W*limg.height/limg.width)),lc=offscreen(W,lt),lg=lc.getContext('2d');
      lg.drawImage(limg,0,0,W,lt);
      if(!MONO){lg.globalCompositeOperation='color';lg.globalAlpha=.22;lg.fillStyle=tintOf(index);lg.fillRect(0,0,W,lt);} // 테마 색을 옅게만 입힌다(원화 색을 살린다)
      lg.globalCompositeOperation='source-over';lg.globalAlpha=1;lg.fillStyle='rgba(5,5,14,.56)';lg.fillRect(0,0,W,lt); // 탄이 읽히도록 어둡게 누른다
      background=lc;backgroundTall=lt;backgroundStage=index;return;
    }
    backgroundTall=H+160;
    if(background){background.width=background.height=0;background=null;}
    var tall=H+160,c=offscreen(W,tall),g=c.getContext('2d'),tint=tintOf(index),rgb=hexRgb(tint),img=images['bg-'+themeOf(index).bg],i;
    if(img){
      g.filter='blur(1.5px)';g.drawImage(img,0,0,W,tall);g.filter='none';
      // 원화 위에 색조를 입힌다(색상만 바꾸고 밝기는 그대로).
      if(!MONO){g.globalCompositeOperation='color';g.globalAlpha=.42;g.fillStyle=tint;g.fillRect(0,0,W,tall);}
      g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='rgba(5,5,14,.68)';g.fillRect(0,0,W,tall);
    }else{
      var top=g.createLinearGradient(0,0,0,tall);
      top.addColorStop(0,'rgb('+Math.round(rgb[0]*.2)+','+Math.round(rgb[1]*.2)+','+Math.round(rgb[2]*.2)+')');
      top.addColorStop(.5,'rgb('+Math.round(rgb[0]*.1+4)+','+Math.round(rgb[1]*.1+4)+','+Math.round(rgb[2]*.1+10)+')');
      top.addColorStop(1,'rgb('+Math.round(rgb[0]*.2)+','+Math.round(rgb[1]*.2)+','+Math.round(rgb[2]*.2)+')');
      g.fillStyle=top;g.fillRect(0,0,W,tall);
      // 스테이지마다 다른 무늬(같은 부 안에서도 달라 보이게). 위아래 끝이 이어지도록 tall만큼 위아래로 한 벌 더 그린다.
      var seed=hash(themeOf(index).bg+'#'+index),motif=seed%5,rnd=function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      g.strokeStyle=hslHex(rgbHsl(rgb)[0],.35,.5);g.fillStyle=g.strokeStyle;g.globalAlpha=.16;g.lineWidth=1.2;
      for(var copy=-1;copy<=1;copy++){
        var save=seed;
        if(motif===0)for(i=0;i<14;i++){var x=rnd()*W,y=rnd()*tall+copy*tall,r=20+rnd()*70;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();}
        else if(motif===1)for(i=0;i<9;i++){var px=rnd()*W,pw=10+rnd()*40;g.globalAlpha=.08;g.fillRect(px,0,pw,tall);g.globalAlpha=.16;}
        else if(motif===2)for(i=0;i<22;i++){var yy=rnd()*tall+copy*tall;g.beginPath();g.moveTo(0,yy);g.lineTo(W,yy+(rnd()-.5)*80);g.stroke();}
        else if(motif===3)for(i=0;i<60;i++){g.fillRect(rnd()*W,rnd()*tall+copy*tall,1.6,1.6);}
        else for(i=0;i<10;i++){var cx=rnd()*W,cy=rnd()*tall+copy*tall,s=14+rnd()*36;g.beginPath();g.moveTo(cx,cy-s);g.lineTo(cx+s,cy);g.lineTo(cx,cy+s);g.lineTo(cx-s,cy);g.closePath();g.stroke();}
        seed=save;
      }
      g.globalAlpha=1;
    }
    var v=g.createRadialGradient(W/2,tall/2,160,W/2,tall/2,480);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=v;g.fillRect(0,0,W,tall);
    if(img){ // 옛 배경(위아래가 이어지지 않는 그림): 아래 띠를 위쪽에 서서히 섞어 붙이고 그만큼 줄여 이음매를 없앤다
      var B=Math.round(tall*.22),band=offscreen(W,B),bg2=band.getContext('2d');bg2.drawImage(c,0,tall-B,W,B,0,0,W,B);
      var fade=bg2.createLinearGradient(0,0,0,B);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');bg2.globalCompositeOperation='destination-in';bg2.fillStyle=fade;bg2.fillRect(0,0,W,B);
      var c2=offscreen(W,tall-B),g2=c2.getContext('2d');g2.drawImage(c,0,0);g2.drawImage(band,0,0);c.width=c.height=0;c=c2;backgroundTall=tall-B;
    }
    background=c;backgroundStage=index;
  }
  /* 12-06 심사(연출·환경: 1→52 스테이지 고조감 없음, 보스전에도 배경이 그대로): 양옆 가장자리에 먹 그늘을 드리운다. 부(챕터)가 깊어질수록, 보스 카드 중에는 더 짙게.
     가운데 통로는 건드리지 않아 탄 가독성은 그대로다. */
  var LAST_PRESENCE=1.13,BOSS_PRESENCE=1.24,MID_PRESENCE=1.26,BOSS_CROWN=38,edgeShade=null,edgeK=0;
  function edgeStep(s){var st=Arcade.STAGES[s.stageIndex],part=st&&st.part||1,want=.02+.014*(part-1)+(s.stage==='card'&&s.boss&&s.boss.present&&!s.boss.mid?.12:0);edgeK+=(want-edgeK)*.04;}
  function sideShade(g,w,h,a){
    if(a<.01)return;
    if(!edgeShade){edgeShade=offscreen(W,8);var q=edgeShade.getContext('2d'),gr=q.createLinearGradient(0,0,W,0);gr.addColorStop(0,'rgba(34,26,22,1)');gr.addColorStop(.3,'rgba(34,26,22,0)');gr.addColorStop(.7,'rgba(34,26,22,0)');gr.addColorStop(1,'rgba(34,26,22,1)');if(Ink.raw)Ink.raw(1);q.fillStyle=gr;q.fillRect(0,0,W,8);if(Ink.raw)Ink.raw(-1);}
    var side=Math.ceil(W*.3),to=w*.3;g.globalAlpha=a;g.drawImage(edgeShade,0,0,side,8,0,0,to,h);g.drawImage(edgeShade,W-side,0,side,8,w-to,0,to,h); // the middle 40% of the gradient is clear: draw only the two sides
  }
  function drawEdgeShade(s){
    if(!Ink||partLight)return;edgeStep(s);if(edgeK<.01||aroundOn)return;var o=offsetX||offsetY?SHAKE_PAD:0;ctx.save();ctx.translate(-o,-o);sideShade(ctx,W+o*2,H+o*2,Math.min(.42,edgeK));ctx.restore(); // 보스 장판 동안은 가장자리 음영을 바로 물린다: 음영 세기가 그린 프레임 수에 따라 달라져(틱이 같아도) 장판 가장자리 대비가 20 아래로 떨어지곤 했다(브라우저 검사 점 318,414 간헐 실패의 진짜 원인)
  }
  var drawnFor=0; // 이번 그리기가 맡은 시간(초). draw 가 적어 둔다
  function drawBackground(s){
    if(backgroundStage!==s.stageIndex||!background)buildBackground(s.stageIndex);
    // 아래로 흐르는 배경: 같은 그림을 위아래로 이어 붙여 끝없이 내린다.
    if(Ink){if(!(Hue&&s.hue&&Hue.ground(ctx,s,hueView())))rollBackground(background,backgroundTall);}
    else{var tall=backgroundTall,y=way%tall;for(var yy=y-tall;yy<H;yy+=tall)ctx.drawImage(background,0,Math.floor(yy),W,tall+1);} // 위아래가 이어진 그림을 겹치지 않게 이어 붙인다(1px 겹쳐 틈을 막음)
    if(oldBackground){var a=oldFade*oldFade*(3-2*oldFade);ctx.globalAlpha=a;rollBackground(oldBackground,oldTall);ctx.globalAlpha=1;oldFade-=Math.min(.05,drawnFor||0)/.8;if(oldFade<=0){dropCanvas(oldBackground);oldBackground=null;}}
    // 보스 장판(어두운 판)이 깔리는 동안은 배경의 농묵을 한지빛으로 걷는다: 장판과 배경이 겹쳐 판정 자리가 묻히지 않게. 틱 기준이라 화면 빠르기와 무관하다
    veilNow=panelVeil(s);if(veilNow>0){if(Ink.raw)Ink.raw(1);fieldWash(veilNow,'238,230,212',.62,true);if(Ink.raw)Ink.raw(-1);}
  }
  /* 보스전의 장소(12-31 4차 심사 공간: 보스가 나와도 장소가 바뀌지 않는다). 보스가 다가오면 바닥과 벽이 한 번 빠르게 밀려 내려가 '그곳'에 닿고,
     멈춘 자리 뒤로 그 스테이지의 큰 먹 풍경(tools/build-landmarks-v43.py)이 안개를 걷고 선다. 벽은 밖으로 물러서 터가 열린다.
     마지막 페이즈에는 풍경이 한 걸음 다가오고 그곳의 물감이 짙어진다. 판정과 탄은 건드리지 않는다. */
  var RUSH=2.1,STRIDE=1.7,strideT=9,strideSeg=-1,strideAt=-1,journey=0,landArt={},landK=0,landNear=0,landRush=9,landBoss=false,way=0,wayWall=0,waySeen=0,wayTick=0,openK=0;
  function atPlace(s){var g=Arcade.SEGMENTS[s.seg];return !g||g.stage!==s.stageIndex?landBoss:g.kind==='card'&&!g.mid;}
  function wayStep(s){
    var dv=Math.max(0,Math.min(.05,visual-waySeen)),dt=Math.max(0,Math.min(6,s.tick-wayTick)),was=landBoss,rush,ease=Math.min(1,dv*2.2);waySeen=visual;wayTick=s.tick;landBoss=atPlace(s);
    if(landBoss&&!was)landRush=0;landRush+=dv;var t=Math.min(1,landRush/RUSH);rush=landBoss?Math.sin(Math.PI*Math.sqrt(t)):0;strideStep(s,dv);if(!landBoss&&strideT<STRIDE)rush=Math.sin(Math.PI*Math.sqrt(strideT/STRIDE))*.7;
    wayPace+=((landBoss?.3:1)-wayPace)*Math.min(1,dv*1.6);way+=dv*20*(wayPace+rush*8);wayWall+=dt*.5*(Math.max(.34,wayPace)+rush*5);bankStep(s,Math.min(.1,dt/60));
    var on=landBoss?landRush>RUSH*.3?1:LAND_ROAD[1]:s.boss&&s.boss.present&&s.boss.mid&&s.stage==='card'?LAND_MID:roadLand(s);landK+=(on-landK)*Math.min(1,dv*(on>landK?1.5:3));openK+=((landBoss?1:0)-openK)*ease*.6;
    landNear+=((landBoss&&hueSeg.last?1:0)-landNear)*Math.min(1,dv*.9);if(!landBoss&&landK<.01){landK=0;landNear=0;}
  }
  /* 길을 나아간다(1-2 24차 심사 공간·연출 "정원에서 보스 앞까지 나아갔다는 느낌이 없다: 2분 내내 같은 산 셋, 같은 나무다"). 구간이 바뀔 때마다 한 번 성큼 내딛는다:
     바닥과 벽이 빠르게 밀려 내려가고, 그곳의 물건 둘이 문처럼 두 옆을 스쳐 지나가고, 먼 풍경이 한 걸음 다가와 그 자리에 머문다. journey 는 첫 구간 0, 보스 앞 1 */
  function strideStep(s,dv){
    var S=Arcade.SEGMENTS,g=S[s.seg],st=Arcade.STAGES[s.stageIndex],n,to;
    if(strideSeg!==s.seg){if(g&&strideAt===s.stageIndex&&g.stage===s.stageIndex&&(g.kind==='wave'||g.mid)&&s.seg>strideSeg&&!calmMotion)strideT=0;strideSeg=s.seg;}
    strideT+=dv;if(!st||!g||g.stage!==s.stageIndex)return;
    for(n=st.first;n<S.length&&S[n].stage===s.stageIndex&&(S[n].kind==='wave'||S[n].mid);)n++;to=landBoss?1:Math.pow(Math.min(1,(s.seg-st.first)/Math.max(1,n-st.first)),.7);
    if(strideAt!==s.stageIndex){strideAt=s.stageIndex;strideT=9;journey=to;}journey+=(to-journey)*Math.min(1,dv*1.5);
  }
  // 스쳐 지나가는 두 물건: 멀리서 작게 나타나 커지면서 판 밖으로 비켜난다. 먹의 그림자라 공격으로 읽히지 않게 테를 두르지 않는다
  function drawStride(s){
    var art=landArt[s.stageIndex],boss=landBoss&&landRush<RUSH,t=boss?landRush/RUSH:strideT/STRIDE,sd,im,k,y,a;if(!art||!art.set||lite||calmMotion||t>=1)return;if(Ink.raw)Ink.raw(1);
    for(sd=0;sd<2;sd++){im=art.set[(s.stageIndex+s.seg+sd*(1+s.seg%2))%3];if(!im)continue;var q=Math.max(0,Math.min(1,(t-sd*.1)/.9));q=q*q*(1.6-.6*q);k=1+2.1*q;y=40+560*q;a=Math.min(1,q*7)*Math.min(1,(1-q)*3.4);
      var in_=66-80*k;ctx.save();ctx.translate(sd?W-in_:in_,y);ctx.scale(sd?-k:k,k);/* 안쪽 끝은 판 가장자리 66을 넘지 않는다: 커진 그림자가 가운데까지 들어와 탄 자리를 덮었다(1-2 27차 심사 네 명) */for(var n=0;n<2;n++){ctx.globalAlpha=(n?.55:1)*a*fgPanel;ctx.drawImage(im,-80,-120,160,200);}ctx.restore();} // 두 번 포개야 길가의 옅은 물건보다 가까운 것으로 읽힌다
    ctx.globalAlpha=1;if(Ink.raw)Ink.raw(-1);
  }
  /* 잡몹 구간에도 가는 곳이 보인다(1-1 15차 심사 공간 "잡몹 구간에는 장소가 없다: 한쪽은 바래고 가운데는 비었다"): 그 스테이지의 먼 풍경이 첫 구간부터 안개 속에 서 있고, 구간을 넘길수록 가까워져 보스 앞에서 다 걷힌다 */
  function roadLand(s){
    var st=Arcade.STAGES[s.stageIndex],S=Arcade.SEGMENTS,g=S[s.seg],n;if(!st||!g||g.stage!==s.stageIndex||g.kind!=='wave'&&!g.mid)return LAND_MID; // 컷인과 보상 사이에도 먼 산은 서 있다: 그 몇 초 동안 바닥이 화면 꼭대기까지 차올라 길이 벽으로 뒤집혔다(1-2 23차 심사 공간)
    
    for(n=s.seg;n<S.length&&S[n].stage===g.stage&&(S[n].kind==='wave'||S[n].mid);)n++;return LAND_ROAD[0]+(LAND_ROAD[1]-LAND_ROAD[0])*(s.seg-st.first)/Math.max(1,n-1-st.first);
  }
  var wayPace=1,LAND_ROAD=[.68,.84],LAND_MID=.62; // 중간보스 뒤에는 같은 풍경이 안개에 잠긴 채 어렴풋이 비친다(보스전에서야 걷힌다). 아무것도 없어 허전했다(1-1 7차 심사)
  function loadLand(index){ // 물감은 받을 때 한 번 입힌다: 위는 그곳의 색, 아래는 먹. 한 장에서 먼 풍경(480×400)과 물건 세 칸(160×200)을 떼어 둔다
    if(!Ink||!Ink.raw||lite||landArt[index]||typeof Image==='undefined'||!Arcade.STAGES[index])return;for(var k in landArt)if(+k!==index&&+k!==index+1&&+k!==index-1)delete landArt[k];landArt[index]=1;
    var im=new Image();im.onload=function(){
      var P=Hue&&Hue.PARTS[Hue.lookOf(Arcade.STAGES[index])],set=[],i;
      var big=Math.max(1,im.width/480);function cut(x,y,w,h,dye){var c=offscreen(Math.round(w*big),Math.round(h*big)),g=c.getContext('2d'),q;g.scale(big,big);g.drawImage(im,x*big,y*big,w*big,h*big,0,0,w,h);if(P){g.globalCompositeOperation='source-atop';q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,P.b);q.addColorStop(1,P.c[1]);g.globalAlpha=dye;g.fillStyle=q;g.fillRect(0,0,w,h);}return c;}
      try{Ink.raw(1);var vista=compact?null:cut(0,0,480,400,.3),line=cut(0,0,480,400,.46),far=cut(0,0,480,400,.4),sky=offscreen(2,400),g=sky.getContext('2d'),q=g.createLinearGradient(0,0,0,400);
        [[0,.97,.5],[.26,.96,.3],[.5,.95,.1],[.68,.8,0],[.84,.34,0],[.97,0,0]].forEach(function(o){var d=P?parseInt(P.b.slice(1),16):0,k=P?o[2]:0;q.addColorStop(o[0],'rgba('+[240,233,217].map(function(v,i){var b=d>>(16-i*8)&255;return Math.round(v*(1-k)+(b*.72+v*.1)*k);}).join(',')+','+o[1]+')');}); /* 하늘 위쪽은 그 부의 색으로 깊어진다: 어디나 같은 누런 종이빛이라 위 삼분의 일이 뿌옇게 떴다(1-2 23차 심사 조명 17·28·52·12스테이지) */g.fillStyle=q;g.fillRect(0,0,2,400); // 풍경 뒤의 안개 낀 하늘: 바닥의 무늬를 덮어야 먼 곳으로 읽힌다. 풍경과 따로 들고 있어야 풍경이 작게 멀리 설 수 있다
        [far,line].forEach(function(c){var e=c.getContext('2d'),m=e.createLinearGradient(0,0,480,0);[[0,0],[.06,.05],[.13,.3],[.21,.72],[.29,1]].forEach(function(o){m.addColorStop(o[0],'rgba(0,0,0,'+o[1]+')');m.addColorStop(1-o[0],'rgba(0,0,0,'+o[1]+')');});e.globalCompositeOperation='destination-in';e.globalAlpha=1;e.fillStyle=m;e.fillRect(0,0,480,400);m=e.createLinearGradient(0,0,0,400);[[0,1],[.54,1],[.63,.82],[.71,.46],[.78,.14],[.84,0]].forEach(function(o){m.addColorStop(o[0],'rgba(0,0,0,'+o[1]+')');});e.fillStyle=m;e.fillRect(0,0,480,400);}); /* 밑동은 안개 속으로: 먼 건물의 밑이 직선으로 끊겨 허공에 떠 보였다(1-2 26차 심사 공간) */ // 멀리 작게 설 때(LAND_FAR) 양옆 끝이 판 안에 들어온다: 산이 세로로 반듯하게 잘려 보였다(1-2 25차 심사 미술·공간·UX)
        for(i=0;i<3;i++){var one=cut(i*160,400,160,200,.3),o=one.getContext('2d'),z,pr;o.globalCompositeOperation='destination-over';o.globalAlpha=1; // 발밑에 고인 먹 그늘: 땅에 닿지 않고 떠 보였다(1-1 7차 심사)
          var puff=global.HapilInkFx;if(puff&&puff.ready()){ // 발치는 먹 안개에 잠긴다: 납작한 그늘은 아래가 일직선으로 끊겨 가로 얼룩으로 보였다(1-1)
            var fog=offscreen(160,200),fo=fog.getContext('2d');[[46,172,64,.42,0],[112,174,70,.4,2.1],[80,180,60,.36,4.3]].forEach(function(f){puff.put(fo,'smoke',f[0],f[1],f[2],{mid:true,wide:1.5,rot:f[4]*.12,flip:f[4]>2,alpha:f[3]});});
            o.save();o.globalCompositeOperation='destination-out';q=o.createLinearGradient(0,118,0,186);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.55,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,1)');o.fillStyle=q;o.fillRect(0,118,160,82);o.restore(); // 밑동은 산수화처럼 운무 속으로 스러진다: 땅을 대신한 가로 붓줄이 허공의 얼룩으로 보였다(1-2 14차 심사 공간)
            fo.globalCompositeOperation='destination-in';fo.translate(80,172);fo.scale(78,27);q=fo.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.5,'rgba(0,0,0,.8)');q.addColorStop(1,'rgba(0,0,0,0)');fo.fillStyle=q;fo.fillRect(-2,-8,4,10);o.drawImage(fog,0,0);dropCanvas(fog);}
          else for(z=0;z<4;z++){pr=[[80,178,70,20,.2],[62,180,50,16,.18],[104,180,46,16,.18],[80,184,76,14,.12]][z];o.save();o.translate(pr[0],pr[1]);o.scale(pr[2],pr[3]);q=o.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(38,33,36,'+pr[4]+')');q.addColorStop(.62,'rgba(38,33,36,'+pr[4]*.72+')');q.addColorStop(1,'rgba(38,33,36,0)');o.fillStyle=q;o.fillRect(-1,-1,2,2);o.restore();}
          set.push(one);}
      }finally{Ink.raw(-1);}
      if(landArt[index]===1)landArt[index]={sky:sky,far:far,line:line,vista:vista,set:set,rub:Brush&&Brush.rubbing?Brush.rubbing(im,P?P.l:null):null};};im.src=DOTS_DIR+'land/'+(index<9?'0':'')+(index+1)+'.webp?v=20270204';
  }
  var SLAB_DYE=[null,'20,58,36','96,34,26','14,50,104','32,40,104','84,54,30','76,24,94','12,54,108','56,20,98']; // 넓은 먹에 스미는 부의 깊은 색(STAND_NIGHT 와 같은 색을 더 맑게)
  var warmFor=-1;
  function dressSlab(s){if(!Brush||!Brush.dress||!Brush.ready())return;
    if(Brush.setWarm&&warmFor!==s.stageIndex){warmFor=s.stageIndex;var P=Hue&&Hue.PARTS&&Hue.PARTS[Hue.lookOf(Arcade.STAGES[s.stageIndex])],v=P?parseInt(P.l.slice(1),16):0;Brush.setWarm(P?((v>>16)-(v&255)-16)/44:0);} // 살구빛·금빛 길에서는 붉은 예고를 더 짙게
    var q=landArt[s.stageIndex];if(q&&q.far)Brush.dress(s.stageIndex,q.rub,SLAB_DYE[(Arcade.STAGES[s.stageIndex]||{}).part],s.stageIndex);else if(!q)Brush.dress(null,null);} // 넓은 먹 공격 속에 그곳의 풍경이 탁본으로 비친다
  /* line: 빛과 안개를 얹은 뒤 먼 풍경의 먹만 한 번 더 얇게 긋는다. 52스테이지의 무너진 아치와 연꽃처럼 밝은 빛 밑에서 풍경이 다 지워져 아무것도 없는 곳으로 보였다(1-2 21차 심사 공간) */
  var LAND_FAR=.76,LAND_CLOSE=1.26; // 첫 구간의 먼 모습과 보스 앞의 가까운 모습
  var LINE_AT={51:.62,4:.5},LINE_ROAD=.4,LINE_BOSS=.24;
  function layLand(s,line){
    var q=landArt[s.stageIndex],im=q&&(line?q.line:q.far);if(landK<=0||!im||line&&lite)return;
    var a=landK*landK*(3-2*landK),near=landNear*landNear*(3-2*landNear),z=LAND_FAR+(LAND_CLOSE-LAND_FAR)*journey+.14*near+.06*Math.min(3,scar.q)+.012*Math.sin(visual*.21),w=W*z,h=300*z,foot=118+30*(z-.74)-(1-a)*46,deep=line?(LINE_AT[s.stageIndex]||LINE_ROAD)*(1-openK)+(LINE_AT[s.stageIndex]?LINE_BOSS*1.6:LINE_BOSS)*openK:landBoss?1:1.3,k=Math.min(1,a*(.94+.06*landNear)*(.55+.45*fgPanel)*deep),big=Math.max(1,z); // 잡몹 길에서도 하늘은 다 덮는다: 먼 산 너머로 바닥의 판석이 비쳤다(1-2 21차 심사 공간). foot = 풍경의 발치가 서는 줄: 다가와도 거의 그 자리라 그림이 커지는 것이 아니라 가까워지는 것으로 읽힌다
    if(Ink.raw)Ink.raw(1);ctx.globalAlpha=k;if(!line&&q.sky)ctx.drawImage(q.sky,-SHAKE_PAD,foot+30*(big-z)-196*big,W+SHAKE_PAD*2,300*big);ctx.drawImage(im,(W-w)/2,foot-196*z,w,h);ctx.globalAlpha=1;if(Ink.raw)Ink.raw(-1);
  }
  var hueSeen={roll:null};
  /* 이야기의 색 바닥값(0~5): 잡몹 구간이 넘어갈수록, 보스의 페이즈가 넘어갈수록 짙어지고, 이 스테이지의 마지막 보스를 쓰러뜨리면 그 부의 색이 판을 다 덮는다 */
  var hueSeg={seg:-1,floor:0,last:false};
  function hueFloor(s){
    if(!s.entranceAll)return 0;
    if(s.stage==='bossClear'&&s.bossClear&&(s.bossClear.stageCommitted||s.spellOnly))return 5;
    if(hueSeg.seg!==s.seg){
      var S=Arcade.SEGMENTS,g=S[s.seg],n=S[Arcade.nextSegmentIndex(s)],at=s.seg,first;hueSeg.seg=s.seg;hueSeg.last=false;if(!g)return hueSeg.floor=0;
      while(at>0&&S[at-1].stage===g.stage)at--;first=at;
      if(g.kind==='card'&&!g.mid){hueSeg.last=!n||n.stage!==g.stage||n.kind!=='card'||n.actor!==g.actor;hueSeg.floor=hueSeg.last?3:2;}
      else hueSeg.floor=g.kind==='card'?1:Math.min(1,s.seg-first);
    }
    return hueSeg.floor;
  }
  function hueView(){hueSeen.background=background;hueSeen.tall=backgroundTall;hueSeen.part=Hue.partOf(state,Arcade.STAGES);hueSeen.now=visual;hueSeen.off=way;hueSeen.roll=rollBackground;hueSeen.bank=bank;hueSeen.lite=lite;hueSeen.idle=mode==='playing';hueSeen.floor=hueFloor(state);hueSeen.last=hueSeg.last&&(!!state.cardDown||state.boss.present&&state.boss.hp<state.boss.maxHp*.3);hueSeen.nextLv=state.hue?state.hue.lv:0;hueSeen.nextPart=Arcade.STAGES[state.stageIndex+1]?Hue.partOf({stageIndex:state.stageIndex+1},Arcade.STAGES):-1;return hueSeen;}
  // 화면 화소에 맞춰 내린다(두 배 화면은 반 칸씩): 그림이 다시 흐려지지 않고, 이음매가 벌어지지 않는다
  var SHAKE_PAD=12; // 판이 흔들려 밀릴 수 있는 거리(px). 배경은 이만큼 판 밖까지 그려 둔다: 밀린 쪽 끝에 빈 띠가 7px 드러났다(12-25)
  var rowFrom=-SHAKE_PAD,rowTo=H+SHAKE_PAD; // 지금 칠하는 줄의 범위(판 좌표). 판 위아래로 이어 그릴 때만 바뀐다(aroundScene)
  function rollBackground(img,tall){
    var k=scale,step=Math.round(tall*k),off=Math.floor((way%tall)*k),exact=img.width===Math.round(W*k),high=exact?img.height/k:tall+1,e=offsetX?Math.abs(offsetX)+1:0,r0=rowFrom,r1=rowTo;
    for(var yy=off-step*Math.ceil((off-r0*k)/step);yy<r1*k;yy+=step){if(yy+step<r0*k)continue;ctx.drawImage(img,0,yy/k,W,high);
      if(e)ctx.drawImage(img,offsetX>0?0:img.width-2,0,2,img.height,offsetX>0?-e:W,yy/k,e,high);} // 옆으로 밀린 틈은 그림의 끝줄을 늘여 메운다
  }
  function panelVeil(s){
    if(!Ink||!Phase2||!Phase2.inspect||!Phase2.active||!Phase2.active(s))return 0;
    var p=Phase2.inspect(s);if(!p||!p.timing)return .62;
    var t=p.phase==='telegraph'?p.local/Math.max(1,p.timing[0]*.6):p.phase==='active'?1:1-p.local/Math.max(1,p.timing[2]||30);return .62*Math.max(0,Math.min(1,t));
  }

  /* ── 날씨: 고정 크기 풀(Float32Array). 프레임마다 객체를 만들지 않는다. 탄보다 어둡고 작게, 탄 뒤에 그린다. ── */
  var FX_POOL=compact?56:96,FX_LITE_POOL=40;
  var fxX=new Float32Array(FX_POOL),fxY=new Float32Array(FX_POOL),fxVX=new Float32Array(FX_POOL),fxVY=new Float32Array(FX_POOL),fxS=new Float32Array(FX_POOL),fxP=new Float32Array(FX_POOL),fxL=new Float32Array(FX_POOL);
  var fxKind='none',fxCount=0,fxStage=-1,fxSprite=null,fxSpriteKind='',fxColor='#ffffff';
  /* n 풀에서 쓰는 비율 · shape 그리는 법 · size/vx/vy 범위 · wob 좌우 흔들림 · life 수명(초, 있으면 다시 태어난다) */
  var WEATHER={
    spores:{n:.5,color:'#b9d9a0',shape:'dot',size:[1,2.2],vx:[-6,6],vy:[-16,-6],wob:10,alpha:.3},
    embers:{n:.5,color:'#e08a4a',shape:'dot',size:[1,2],vx:[-8,8],vy:[-44,-18],wob:16,alpha:.34},
    ash:{n:.6,color:'#a29d9a',shape:'dot',size:[1,2.4],vx:[-12,4],vy:[14,30],wob:12,alpha:.28},
    rain:{n:1,color:'#8fb2d0',shape:'streak',size:[9,16],vx:[-70,-50],vy:[440,560],wob:0,alpha:.2},
    snow:{n:.8,color:'#dfe7f5',shape:'dot',size:[1.2,2.8],vx:[-8,8],vy:[22,46],wob:18,alpha:.32},
    mist:{n:.1,color:'#c4cad8',shape:'blob',size:[70,130],vx:[6,16],vy:[-3,3],wob:0,alpha:.1},
    dust:{n:.6,color:'#c4b08a',shape:'dot',size:[.8,1.6],vx:[6,18],vy:[-3,3],wob:6,alpha:.28},
    petals:{n:.35,color:'#d99ab4',shape:'leaf',size:[2.6,4.2],vx:[10,26],vy:[26,48],wob:20,alpha:.34,spin:2},
    sparks:{n:.3,color:'#e8cf8a',shape:'streak',size:[4,9],vx:[-120,120],vy:[-120,120],wob:0,alpha:.36,life:[.25,.7]},
    static:{n:.6,color:'#c8d0e8',shape:'dash',size:[3,14],vx:[0,0],vy:[0,0],wob:0,alpha:.16,life:[.04,.16]},
    bubbles:{n:.3,color:'#94cfe6',shape:'ring',size:[2,5],vx:[-4,4],vy:[-36,-16],wob:8,alpha:.26},
    leaves:{n:.3,color:'#8f9c58',shape:'leaf',size:[3.4,6],vx:[-24,30],vy:[30,56],wob:26,alpha:.32,spin:1.4},
    sand:{n:.9,color:'#cdb07a',shape:'streak',size:[3,7],vx:[160,260],vy:[8,24],wob:0,alpha:.22},
    paper:{n:.22,color:'#ddd6c4',shape:'rect',size:[3.4,6],vx:[-16,16],vy:[18,36],wob:22,alpha:.28,spin:1.8},
    motes:{n:.35,color:'',shape:'glow',size:[4,8],vx:[-6,6],vy:[-8,4],wob:8,alpha:.4},
    drip:{n:.3,color:'#7a3a48',shape:'drop',size:[4,9],vx:[0,0],vy:[20,60],wob:0,alpha:.34}
  };
  function between(r){return r[0]+Math.random()*(r[1]-r[0]);}
  function spawnFx(k,i,anywhere){
    fxS[i]=between(k.size);fxVX[i]=between(k.vx);fxVY[i]=between(k.vy);fxP[i]=Math.random()*TAU;fxL[i]=k.life?between(k.life):0;
    fxX[i]=Math.random()*W;
    if(anywhere||k.life)fxY[i]=Math.random()*H;
    else if(fxVY[i]>=0)fxY[i]=-12-Math.random()*20;else fxY[i]=H+12+Math.random()*20;
    if(!anywhere&&!k.life&&Math.abs(fxVX[i])>Math.abs(fxVY[i])){fxX[i]=fxVX[i]>0?-12:W+12;fxY[i]=Math.random()*H;} // 옆으로 흐르는 것은 옆에서
  }
  function initFx(kind,index){
    fxKind=WEATHER[kind]?kind:'none';fxStage=index;
    var k=WEATHER[fxKind],pool=lite?Math.min(FX_LITE_POOL,FX_POOL):FX_POOL;
    fxCount=k?Math.max(1,Math.round(pool*k.n)):0;
    fxColor=k?(k.color||hudColorOf(index)):'#ffffff';
    for(var i=0;i<fxCount;i++)spawnFx(k,i,true);
    if(k&&(k.shape==='blob'||k.shape==='glow')&&fxSpriteKind!==fxKind+fxColor){
      // 흐린 덩어리 한 장을 미리 그려 두고 찍기만 한다(종류가 바뀔 때만 다시 그린다).
      var c=offscreen(64,64),g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
      grad.addColorStop(0,fxColor);grad.addColorStop(1,fxColor+'00');g.fillStyle=grad;g.fillRect(0,0,64,64);fxSprite=c;fxSpriteKind=fxKind+fxColor;
    }
  }
  function updateFx(dt){
    var k=WEATHER[fxKind];if(!k)return;
    for(var i=0;i<fxCount;i++){
      if(k.life){fxL[i]-=dt;if(fxL[i]<=0){spawnFx(k,i,true);continue;}}
      if(k.shape==='drop')fxVY[i]=Math.min(420,fxVY[i]+260*dt);
      fxX[i]+=(fxVX[i]+(k.wob?Math.sin(fxP[i]+visual*1.7)*k.wob:0))*dt;fxY[i]+=fxVY[i]*dt;
      var m=k.shape==='blob'?fxS[i]:16;
      if(fxY[i]>H+m||fxY[i]<-m-30||fxX[i]>W+m||fxX[i]<-m){if(k.life)spawnFx(k,i,true);else spawnFx(k,i,false);if(k.shape==='blob'){fxX[i]=-fxS[i];fxY[i]=Math.random()*H;}}
    }
  }
  function drawFx(){
    var k=WEATHER[fxKind];if(!k||!fxCount)return;
    var i,sh=k.shape,len,vx,vy;
    ctx.save();ctx.globalAlpha=k.alpha;ctx.fillStyle=fxColor;ctx.strokeStyle=fxColor;ctx.lineCap='round';
    if(sh==='dot'){ctx.beginPath();for(i=0;i<fxCount;i++){var dr=fxS[i]*.62;ctx.moveTo(fxX[i]+dr*Math.cos(fxP[i]),fxY[i]+dr*Math.sin(fxP[i]));ctx.ellipse(fxX[i],fxY[i],dr,dr*.66,fxP[i],0,TAU);}ctx.fill();} // 먹 티끌. 네모난 점은 선명한 화면에서 깨진 화소로 보였다(12-31)
    else if(sh==='streak'||sh==='drop'){
      ctx.lineWidth=sh==='drop'?1.6:1;ctx.beginPath();
      for(i=0;i<fxCount;i++){vx=fxVX[i];vy=fxVY[i];len=Math.sqrt(vx*vx+vy*vy)||1;
        if(k.life)ctx.globalAlpha=k.alpha;
        ctx.moveTo(fxX[i],fxY[i]);ctx.lineTo(fxX[i]-vx/len*fxS[i],fxY[i]-vy/len*fxS[i]);}
      ctx.stroke();
    }
    else if(sh==='dash'){ctx.beginPath();for(i=0;i<fxCount;i++)ctx.rect(fxX[i],fxY[i],fxS[i],1);ctx.fill();
      if(Math.random()<.04){ctx.globalAlpha=k.alpha*.5;ctx.fillRect(0,Math.random()*H,W,1+Math.random()*3);}}
    else if(sh==='ring'){ctx.lineWidth=1;ctx.beginPath();for(i=0;i<fxCount;i++){ctx.moveTo(fxX[i]+fxS[i],fxY[i]);ctx.arc(fxX[i],fxY[i],fxS[i],0,TAU);}ctx.stroke();}
    else if(sh==='blob'||sh==='glow'){
      if(fxSprite)for(i=0;i<fxCount;i++){var r=fxS[i];if(sh==='glow')ctx.globalAlpha=k.alpha*(.55+.45*Math.sin(fxP[i]+visual*2.3));ctx.drawImage(fxSprite,fxX[i]-r,fxY[i]-r,r*2,r*2);}
    }
    else if(sh==='leaf'||sh==='rect'){
      for(i=0;i<fxCount;i++){var turn=fxP[i]+visual*k.spin,c=Math.cos(turn),s=Math.sin(turn),z=fxS[i];
        ctx.setTransform(scale*c,scale*s,-scale*s,scale*c,(fxX[i]+offsetX)*scale,(fxY[i]+offsetY)*scale);
        if(sh==='rect')ctx.fillRect(-z,-z*.7,z*2,z*1.4);else{ctx.beginPath();ctx.ellipse(0,0,z,z*.45,0,0,TAU);ctx.fill();}}
      ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);
    }
    ctx.restore();
  }

  function fit(){var page=typeof document!=='undefined'&&document.documentElement;if(page&&page.classList&&page.classList.toggle)page.classList.toggle('graded',!!Ink&&!lite); // 마지막 색 손질(arcade-ui-hand-v43.css): 간단한 그래픽에서는 끈다
   bloomBox=null;
    var stage=$('arcade-stage'),room=stage.getBoundingClientRect(),k=Math.min(room.width/W,room.height/H);
    // 화면에 실제로 놓이는 크기만큼 그린다: PC(배율 1)에서는 360×640 을 1.5배로 늘려 보여 글자와 먹선이 뿌옜다. 반 단계로 끊어 창 크기를 바꾸는 동안 다시 굽지 않는다
    var dpr=Math.min(2,Math.ceil((global.devicePixelRatio||1)*Math.max(1,finite(k,1))*2-.15)/2),next=lite?1:Math.max(1,Math.min(scaleCap,dpr));idleDirty=true;
    if(next!==scale||!orbs.length||canvas.width!==W*next){scale=next;canvas.width=W*scale;canvas.height=H*scale;buildSprites();}
    canvas.style.width=Math.floor(W*k)+'px';canvas.style.height=Math.floor(H*k)+'px';fieldRect=null;seamDirty=true;
    placeHud();
  }
  var hudOut='',hudText={},hudBombBadge=true; // 12-16 사용자 "전투화면에 집중하게 나머지요소는 최소화": 닷츠 v6 최소 HUD(보스 체력 줄·목숨·필살)
  function placeHud(){
    var hi=$('arcade-hud-high'),lo=$('arcade-hud-low'),stage=$('arcade-stage');if(!hi||!lo||!canvas.getBoundingClientRect)return;
    var r=canvas.getBoundingClientRect(),vw=global.innerWidth||r.width,side=Math.min(r.left,vw-r.right);
    var pads=[$('arcade-focus'),$('arcade-bomb')],flower=$('arcade-bloom'),pause=$('arcade-pause-button'),i;hueBtn='';
    var inset=global.getComputedStyle?global.getComputedStyle(stage):null,safeTop=inset?parseFloat(inset.paddingTop)||0:0,safeBottom=inset?parseFloat(inset.paddingBottom)||0:0;
    var coarse=global.matchMedia&&global.matchMedia('(pointer:coarse)').matches;
    hudOut=compact?'mobile':side>=170?'side':'inline';hudBombBadge=compact||coarse||hudOut==='inline';
    if(stage.classList)stage.classList.toggle('compact-combat',compact);
    var px=function(n){return Math.round(n)+'px';};
    // PC 는 목숨·폭탄과 멈춤 단추를 판 밖 여백에 둔다: 판 안에 있으면 오른쪽 위로 들어오는 몹과 탄이 숫자를 덮었다(12-24 1차 심사)
    var out=hudOut==='side',top=compact?Math.max(safeTop+4,r.top-48):r.top+6,left=out?r.left-60:r.left+7,right=vw-r.right+8;
    var spare=hudBombBadge?73:112,bw=Math.max(66,Math.min(out?240:195,r.width-60-(out?20:spare)));
    var bx=out?(r.left+r.right-bw)/2:Math.max(left+48,(r.left+r.right-bw)/2);
    if(!out)bx=Math.max(left+48,Math.min(bx,r.right-spare-bw));
    hi.style.cssText='left:'+px(bx)+';top:'+px(top+7)+';width:'+px(bw);if(hi.setAttribute)hi.setAttribute('data-at',hudOut); // 막대 밑 한지 빛(css)이 이 표를 본다
    lo.style.cssText=(out?'left:'+px(r.right+18):'right:'+px(right))+';top:'+px(out?r.top+r.height*SIDE_HUD:top+7); // PC 의 목숨·폭탄은 영웅이 사는 높이에 선다: 위 구석에 두면 눈이 판을 벗어나 한참 올라갔다(1-2 16차 심사 구도·UX)
   if(lo.setAttribute)lo.setAttribute('data-at',hudOut);
    if(pause)pause.style.cssText='position:fixed;top:'+px(top)+';left:'+px(left);
    if(Hue&&Hue.keepClear)Hue.keepClear((top+20-r.top)*H/Math.max(1,r.height),out?0:22*H/Math.max(1,r.height));
    if(compact){
      // Retain the original large bottom touch targets and safe-area placement.
      var controlInset=side>=115?side-104:side+10;
      for(i=0;i<2;i++)if(pads[i])pads[i].style.cssText='position:fixed;bottom:'+px(safeBottom+(global.innerHeight-r.bottom>66?12:5))+';'+(i?'right:':'left:')+px(controlInset);
      bloomLeft=vw-controlInset-(global.innerWidth<350?88:102)-88+9;if(flower)flower.style.cssText='position:fixed;bottom:'+px(safeBottom+(global.innerHeight-r.bottom>66?12:5)+4)+';right:'+px(controlInset+(global.innerWidth<350?88:102)); // 잘못 누르지 않게 필살과 손가락 반 마디쯤 띄운다(28차 심사 UX). 필살 바로 왼쪽, 같은 줄: 그 위에 떠 있을 때는 영웅이 다니는 자리에서 탄과 솟는 그림을 가렸다(1-2 23차 심사 UX)
    }else{
      for(i=0;i<2;i++)if(pads[i])pads[i].style.cssText=(hudBombBadge?'':'visibility:hidden');
      if(flower)flower.style.cssText=(hudBombBadge?'':'visibility:hidden');
    }
    tipPlace(r,vw,safeBottom+(global.innerHeight-r.bottom>66?12:5));shadeFrame(0,0);moodKey='';
    hudText={};if(state&&mode==='playing')domHud(state);else hi.hidden=lo.hidden=true;
  }
  var hudAt={},HUD_LITE_MS=120; // Light graphics: the HUD text changes with every score tick, and each change rebuilds it and measures it. Phones that need light graphics take at most about 8 changes a second.
  function setHud(el,key,html){if(hudText[key]!==html){if(lite&&hudText[key]!==undefined){var hn=Date.now();if(hn-(hudAt[key]||0)<HUD_LITE_MS)return;hudAt[key]=hn;}hudText[key]=html;el.innerHTML=html;
    var over=el.querySelectorAll?el.querySelectorAll('.name:not(.wrap2),.spell'):[];for(var oi=0;oi<over.length;oi++)if(over[oi].scrollWidth>over[oi].clientWidth+1)over[oi].classList.add('wrap2');}} // 글자 수 어림으로 한 줄에 넣었는데 실제로 넘치면(영어 'Han Rian and Baek Ion' 이 … 로 잘렸다) 두 줄로 바꾼다
  var badgeKey='';
  function bombBadge(s){ // 폭탄 버튼 모서리에 남은 개수: 누르는 자리에서 바로 읽힌다(모바일 HUD 글씨가 작아 안 보인다는 지적, 사용자 11-21)
    var key=T('bomb')+s.bombs+'/'+(Arcade.bombCap?Arcade.bombCap(s):0);if(key===badgeKey)return;badgeKey=key;
    var btn=$('arcade-bomb');if(!btn||!btn.querySelector||!document.createElement)return;var el=btn.querySelector('.bcnt');if(!el){el=document.createElement('b');el.className='bcnt';el.setAttribute('aria-hidden','true');btn.appendChild(el);}
    el.textContent=String(s.bombs);if(btn.classList)btn.classList.toggle('empty',s.bombs<=0);if(btn.setAttribute)btn.setAttribute('aria-label',T('bomb')+' '+s.bombs);
  }
  /* 채색 게이지는 필살 획 왼쪽 끝에 맺힌 꽃 한 송이다(PC 의 꽃과 같다). 색이 찰수록 아래부터 물들고, 다 차면 그 꽃이 필살 위로 올라가 '만개' 단추로 핀다.
     필살 단추는 늘 필살이다(12-31 4차 심사: 한 단추가 두 가지 일을 해서 급할 때 엉뚱한 것이 나갔다). PC 는 만개 글쇠가 따로 있다 */
  var hueBtn='';
  function bloomKey(){var k=['KeyC','KeyV','KeyZ'],i;for(i=0;i<3;i++)if(k[i]!==settings.keyBomb&&k[i]!==settings.keyFocus)return k[i];return k[0];}
  function hueFace(k){return (k%4/3*100).toFixed(2)+'% '+(k>3?100:0)+'%';} // 꽃 시트(bloom.webp, 4×2)에서 그 부의 꽃 자리
  function hueButton(s){
    var btn=$('arcade-bomb');if(!btn||!btn.style||!btn.classList||!btn.querySelector)return;var h=s.hue,on=!!(h&&h.until&&s.tick<h.until),ready=!!(h&&h.ready),
      fill=!h?0:on?Math.ceil(24*(h.until-s.tick)/Math.max(1,h.until-h.from)):Math.floor(h.v/100*24),key=[!!h,on,ready,fill,h?Hue?Hue.partOf(s,Arcade.STAGES):0:'',I18n.lang,s.bombs>0].join();if(key===hueBtn)return;hueBtn=key;
    var bud=btn.querySelector('.hue-bud'),flower=$('arcade-bloom'),tint=h&&Hue?Hue.PARTS[Hue.partOf(s,Arcade.STAGES)]:null;
    if(!bud&&h&&document.createElement){bud=document.createElement('span');bud.className='hue-bud';bud.setAttribute('aria-hidden','true');bud.innerHTML='<i></i><i></i>';btn.appendChild(bud);}
    btn.classList.toggle('hue-ready',ready);btn.classList.toggle('hue-on',on);btn.classList.toggle('hue-none',!h);
    [btn,flower].forEach(function(q){if(!q||!q.style||!q.style.setProperty)return;q.style.setProperty('--hue-fill',(fill/24*100).toFixed(1)+'%');if(tint){q.style.setProperty('--hue-ink',tint.b);q.style.setProperty('--hue-face',hueFace(tint.k));}});
    if(flower&&flower.classList){flower.hidden=!ready;if(ready){var word=localText('만개'),lab=flower.querySelector&&flower.querySelector('.pad-label');if(lab&&lab.textContent!==word)lab.textContent=word;flower.setAttribute('aria-label',word);}}
    btn.setAttribute('aria-label',T('bomb')+' '+s.bombs);
  }
  /* 처음 겪는 순간에만 한 줄씩 알려 준다: 처음 스칠 때, 처음 가득 찼을 때(단추를 스스로 두 번 누를 때까지), 처음 만개했을 때 */
  var HUE_KEY='hapil-arcade-v43-hue',hueKnown=null,hueTip=null;
  function hueLearn(){if(!hueKnown){hueKnown={g:0,r:0,b:0,f:0,a:0};try{var o=JSON.parse(global.localStorage.getItem(HUE_KEY)||'null');if(o)['g','r','b','f','a'].forEach(function(k){hueKnown[k]=Math.max(0,Math.min(9,o[k]|0));});}catch(e){}}return hueKnown;}
  /* 만개 꽃봉오리가 판 좌표로 어디 있는가: 글자를 다 쓴 꽃잎이 여기로 날아간다. 글자를 완성한 때에만 한 번 잰다 */
  function budSpot(){
    var bud=hudOut==='mobile'?document.querySelector('#arcade-bomb .hue-bud'):document.querySelector('.hud-hue'),q=bud&&bud.getBoundingClientRect&&bud.getBoundingClientRect(),r=canvas.getBoundingClientRect();
    if(!q||!q.width||!r.width)return {x:W-60,y:H+20};return {x:Math.max(-20,Math.min(W+20,(q.left+q.width/2-r.left)*W/r.width)),y:Math.max(0,Math.min(H+30,(q.top+q.height/2-r.top)*H/r.height))};
  }
  function hueMark(k){hueLearn()[k]++;try{global.localStorage.setItem(HUE_KEY,JSON.stringify(hueKnown));}catch(e){}}
  function hueTeach(e,s){
    var k=hueLearn();if(devMode||drill)return;
    if(e==='hueBloom'){if(!s.hue.auto)hueMark('r');if(k.b<2){hueTip={text:'탄막 속으로! 가까운 탄이 꽃잎이 됩니다',more:'큰 공격은 피하세요',t:3.4};}else{hueTip=null;tipShow('');}}
    else if(e==='hueReady'){if(k.r<2)hueTip={text:'색이 가득 찼습니다. 만개를 누르세요',t:3.2,ready:true};}
    else if(e==='autoBomb'){if(k.a<2&&!(compact&&s.hue.ready))hueTip={text:'필살 1개가 대신 막았습니다',t:3,now:true,late:.5};} // 저절로 터진 필살이 무엇이었는지 처음 두 번만(28차 심사 UX). 만개 단추가 서 있으면 쪽지가 단추를 덮으므로 띄우지 않고, 반 초 안에 못 띄운 것은 버린다: 다음 스테이지 첫 장면에 지난 이야기가 떴다(29차 심사)
    else if(e==='graze'&&k.g<2&&!hueTip&&s.hue.v>4&&s.hue.v<60&&!s.hue.told){s.hue.told=true;hueTip={text:'탄을 스칠수록 세상에 색이 돌아옵니다',t:2.8};hueMark('g');}
  }
  /* 안내 글은 판 밖에 쓴다(12-31 2차 심사: 판 아래를 덮어 피할 자리를 가렸다). 휴대폰은 두 단추 사이, PC 는 목숨 표시 아래. 판 밖에 자리가 없는 중간 크기 화면에서만 판 맨 아래 */
  var SIDE_HUD=.7;
  function tipBox(){var el=$('arcade-tip');if(!el&&document.createElement&&document.body&&document.body.appendChild){el=document.createElement('p');el.id='arcade-tip';if(el.setAttribute)el.setAttribute('aria-live','polite');document.body.appendChild(el);}return el;}
  function tipShow(text){var el=tipBox();if(!el||!el.classList)return;if(!text){el.classList.toggle('on',false);return;}if(el.textContent!==text)el.textContent=text;el.classList.toggle('on',true);}
  var tipRoom=0,tipLeft=0;
  var bloomLeft=0;
  function tipNarrow(on){var el=tipBox();if(!el||!el.style||hudOut!=='mobile'||!(tipRoom>0))return;var tight=on&&bloomLeft>0;el.style.width=Math.round(tight?Math.max(72,bloomLeft-tipLeft-2):Math.max(112,tipRoom))+'px';if(el.setAttribute)el.setAttribute('data-tight',tight?'1':'0');} // 만개 단추가 필살 왼쪽에 서 있는 동안 글은 그 왼쪽 칸만 쓴다
  function tipPlace(r,vw,bottom){
    var el=tipBox();if(!el||!el.style)return;var px=function(n){return Math.round(n)+'px';},f=$('arcade-focus'),b=$('arcade-bomb'),fr=f&&f.getBoundingClientRect&&f.getBoundingClientRect(),br=b&&b.getBoundingClientRect&&b.getBoundingClientRect(),l=fr&&fr.width?fr.right:r.left+112,q=br&&br.width?br.left:r.right-100;tipRoom=q-l-4;tipLeft=l+2;
    if(el.setAttribute)el.setAttribute('data-at',hudOut);
    el.style.cssText=hudOut==='side'?'left:'+px(r.right+18)+';top:'+px(r.top+r.height*SIDE_HUD+58)+';max-width:'+px(Math.min(292,vw-r.right-36)):hudOut==='mobile'?'left:'+px(l+2)+';width:'+px(Math.max(120,q-l-4))+';bottom:'+px(bottom+6):'left:'+px(r.left+20)+';width:'+px(r.width-40)+';top:'+px(r.bottom-44);
  }
  // 솟는 그림이 안내 글 자리(판 아래 가운데)를 지나는 동안에는 글이 물러났다가 돌아온다: 검은 장미 위에 먹 글씨가 겹쳐 둘 다 읽히지 않았다. 그동안 시간도 세지 않는다.
  function tipDuck(s){
    var R=s.risers||[],on=false,el=tipBox(),i,r;if(hudOut==='mobile')for(i=0;i<R.length;i++){r=R[i];if(r.age>=Arcade.RISER_WARN&&!r.fade&&r.y+r.size*1.7>H-6&&r.y-r.size<H+70&&Math.abs(r.x-W/2)<r.size*.8+70){on=true;break;}}
    if(el&&el.classList)el.classList.toggle('duck',on);return on;
  }
  /* 초능력이 무엇인지 한 번도 눌러 보지 않은 사람에게만 첫 잡몹 구간에서 한 줄(1-2 18차 심사 UX "초능력 단추가 무엇을 하는지 아무 데도 없다"). 스스로 눌러 보면 다시 나오지 않는다 */
  var focusSeen=0;
  function focusTeach(s){var k=hueLearn();if(devMode||drill)return;if(s.player.focus){if(focusSeen<30&&++focusSeen===30&&k.f<2){hueMark('f');hueMark('f');}return;}
    if(!focusSeen&&!hueTip&&k.f<2&&s.stage==='wave'&&s.stageTick>260){focusSeen=1;hueMark('f');hueTip={text:'초능력을 누르는 동안 느리고 정밀하게',t:3.4};}}
  function pressing(s){return !!(s.v44&&s.v44.sig||s.floor&&s.floor.pieces.length||s.weapons&&s.weapons.length||s.lasers.length||s.risers&&s.risers.some(function(r){return !r.fade;})||s.cardDown||banner>0);} // 지금 피할 것이 있는가: 성장을 알리는 글은 이것이 다 지나간 뒤에 뜬다
  function tipBusy(s){return s.stage==='card'&&!!(s.cardDown||s.cardEnding||Phase2&&Phase2.active&&Phase2.active(s)||s.v44&&s.v44.sig);} // 큰 공격을 읽어야 하는 동안에는 글을 띄우지 않는다(1-2 19차 심사 UX: 안내문이 마지막 공격 한가운데 떴다)
  function drawHueTip(s,dt){
    focusTeach(s);if(hueTip&&hueTip.now&&(hueTip.said?compact&&s.hue.ready:(hueTip.late-=dt)<0)){if(hueTip.said)tipShow('');hueTip=null;}
    if(hueTip&&tipBusy(s)){if(hueTip.more&&!hueTip.said){hueTip=null;return;}if(!hueTip.said)return;hueTip.t=Math.min(hueTip.t,.3);}
    if(!hueTip)return;if(hueTip.now&&hueTip.said&&s.stage!=='wave'&&s.stage!=='card')hueTip.t=Math.min(hueTip.t,.1); // 쓰러뜨린 순간 위에는 남기지 않는다
    if(hueTip.ready&&!s.hue.ready){hueTip=null;tipShow('');return;}if(!hueTip.said&&!hueTip.ready&&!hueTip.more&&(s.stage!=='wave'&&!(hueTip.now&&s.stage==='card')||HeroFx&&HeroFx.cutting&&HeroFx.cutting(visual)))return;if(tipDuck(s))return;hueTip.t-=dt; // 스침 안내는 잡몹 구간에서만: 보스 얼굴과 필살 이름을 덮지 않고 다음 구간까지 기다린다(12-31 심사)
    if(hueTip.t<=0){hueTip=null;tipShow('');return;}
    if(!hueTip.said){hueTip.said=true;if(hueTip.more)hueMark('b');if(hueTip.now)hueMark('a');tipNarrow(hueTip.ready);tipShow(localText(hueTip.text)+(hueTip.ready&&!compact?' ['+keyLabel(bloomKey())+']':'')+(hueTip.more?'\n'+localText(hueTip.more):''));}
  }
  /* 맞은 순간 목숨 표시가 한 번 크게 뛰고, 휴대폰에서도 찢은 종이가 뒤에 잠깐 깔린다(arcade-ui-hand-v43.css 의 [data-beat]): 가장자리가 인주색으로 물들어 같은 색 하트가 묻혔다(12-25 심사).
     같은 동작을 잇달아 다시 틀려면 이름이 달라야 해서 a·b 를 번갈아 쓴다. */
  var lifeTurn=0;
  function lifeBeat(){var el=$('arcade-hud-low');lifeTurn^=1;if(el&&el.setAttribute)el.setAttribute('data-beat',lifeTurn?'a':'b');}
  // 휴대폰은 체력 줄이 판 밖 띠에 있어 흐려질 까닭이 없다: 까닭 없이 회색이 되면 안 맞는 줄 안다(심사 12-31).
  // 보스 체력 줄은 판 맨 위에 얹혀 있다. 그 밑으로 탄이 지나는 동안은 옅어져 탄을 가리지 않는다(12-26). 다시 진해지는 것은 조금 늦춰 깜빡이지 않게 한다.
  var hudUnder=0,hudDark=0,hudDarkAs=1,hudDarkOn=0,bloomBox=null,bloomWait=0,bloomUnder=0;
  /* 만개 꽃은 판 오른쪽 아래에 피어 그 밑의 탄을 가렸다(1-1 8차 심사). 탄이나 영웅이 밑을 지나는 동안만 옅어진다. 자리는 꽃이 다 올라온 뒤(0.5초) 한 번만 잰다 */
  function bloomClear(s){
    var f=$('arcade-bloom'),ready=!!(compact&&s.hue&&s.hue.ready),i,was=bloomUnder>0,a,b,k;if(!f||!f.setAttribute||!f.getBoundingClientRect)return;
    if(!ready){bloomBox=null;bloomWait=30;if(was){bloomUnder=0;f.setAttribute('data-under','0');}return;}
    if(!bloomBox){if(bloomWait-->0)return;a=canvas.getBoundingClientRect();b=f.getBoundingClientRect();if(!(a.width>0&&b.width>0))return;k=W/a.width;bloomBox=[(b.left-a.left)*k,(b.top-a.top)*k,(b.right-a.left)*k,(b.bottom-a.top)*k];}
    if(was)bloomUnder--;b=bloomBox;if(s.player.x>b[0]-14&&s.player.y>b[1]-14)bloomUnder=18;
    else for(i=0;i<s.n;i++)if(s.bx[i]>b[0]&&s.bx[i]<b[2]&&s.by[i]>b[1]&&s.by[i]<b[3]){bloomUnder=18;break;}
    if(bloomUnder>0!==was)f.setAttribute('data-under',bloomUnder>0?'1':'0');
  }
  // 보스전 내내 체력 줄 밑에 얇은 종이 띠를 깔고(PC 도 같다: 28차 심사 조명 "PC 체력 줄이 붉은 공격에 묻힌다") 마지막 공격에는 찢은 한지로 바꾼다. 검은 공격이 지나갈 때만 깔면 같은 막대가 장면마다 다른 물건처럼 보였다(1-2 26차 심사 UX)
  function hudPaper(s){
    var hi=$('arcade-hud-high'),dark;if(!hi||hi.hidden)return;dark=s.cardDown&&s.stage==='card'&&Arcade.finalPhase(s)?2:1;
    if(dark){hudDark=24;hudDarkAs=dark;}else if(hudDark>0)hudDark--;dark=hudDark>0?hudDarkAs:0;if(dark!==hudDarkOn){hudDarkOn=dark;hi.setAttribute('data-dark',String(dark));} // 1 얇은 종이 띠, 2 마지막 공격의 찢은 한지: 같은 종이면 아무 때나 마지막 공격처럼 보였다(1-2 13차 심사 연출)
  }
  function hudClear(s){
    var hi=$('arcade-hud-high'),i,was=hudUnder>0;if(!hi||!hi.setAttribute||hi.hidden)return;
    if(hudUnder>0)hudUnder--;
    if(hudOut!=='mobile')for(i=0;i<s.n;i++)if(s.by[i]<44&&s.by[i]>-6&&s.bx[i]>78&&s.bx[i]<W-78){hudUnder=18;break;}
    if(hudUnder>0!==was)hi.setAttribute('data-under',hudUnder>0?'1':'0');
  }
  /* PC·태블릿: 필살 옆의 꽃 한 송이가 아래부터 물들고, 다 차면 누를 키를 보여 준다 */
  function hueGauge(s){
    var hue=s.hue;if(!hue||!Hue||hudBombBadge)return '';
    var hOn=!!(hue.until&&s.tick<hue.until),hFill=hOn?Math.ceil(24*(hue.until-s.tick)/Math.max(1,hue.until-hue.from)):Math.floor(hue.v/100*24),hTint=Hue.PARTS[Hue.partOf(s,Arcade.STAGES)];
    return '<span class="hud-hue'+(hue.ready?' ready':hOn?' on':'')+'" style="--hue-fill:'+(hFill/24*100).toFixed(1)+'%;--hue-ink:'+hTint.b+';--hue-face:'+hueFace(hTint.k)+'" aria-hidden="true"><i></i><i></i>'+(hue.ready?'<b>'+esc(localText('만개'))+' <kbd>'+esc(keyLabel(bloomKey()))+'</kbd></b>':'')+'</span>';
  }
  /* 필살기의 피해는 마지막 한 획이 꽂히는 순간 한꺼번에 떨어져 보인다(12-31 4차 심사: 큰 필살인데 막대가 조금씩 줄기만 했다). 막대 그림만 늦추고 체력은 그대로다. 잘려 나간 만큼은 인주빛으로 0.45초 남는다 */
  var barHeld=null,barDrop=null;
  function barCut(s,hp,no){
    var q=HeroFx&&HeroFx.poseBeat&&!s.cardDown?HeroFx.poseBeat(s,visual):null,wait=q&&q.u<0,key=s.seg+':'+no,shown=hp,a;
    if(wait){if(!barHeld||barHeld.key!==key)barHeld={key:key,hp:hp};shown=Math.max(hp,Math.round(barHeld.hp-(barHeld.hp-hp)*.25));}
    else if(barHeld){if(barHeld.key===key&&barHeld.hp-hp>=2)barDrop={at:visual,from:Math.round(barHeld.hp-(barHeld.hp-hp)*.25),to:hp};barHeld=null;}
    var html='<i style="width:'+shown+'%"></i>';if(barDrop){a=1-(visual-barDrop.at-.18)/.27;if(!(a>0)||barDrop.from<=hp)barDrop=null;else html+='<b style="left:'+hp+'%;width:'+(barDrop.from-hp)+'%;opacity:'+Math.min(1,Math.ceil(a*8)/8)+'"></b>';}
    return html;
  }
  var keysAt=null;function keysHere(){if(keysAt===null){try{keysAt=!!global.matchMedia('(pointer:fine)').matches;}catch(e){keysAt=false;}}return keysAt;} // 글쇠가 있는 기기에서만 필살 옆에 누를 글쇠를 적는다(1-1 10차 심사 UX)
  function domHud(s){
    var hi=$('arcade-hud-high'),lo=$('arcade-hud-low');if(!hi||!lo)return;
    if(mode!=='playing'){hi.hidden=lo.hidden=true;tipShow('');if(hueTip)hueTip.said=false;if(lo.removeAttribute)lo.removeAttribute('data-beat');return;} // 숨겼다 다시 보이면 지난 동작이 또 틀어진다
    var b=s.boss,card=s.stage==='card'&&b.present&&!b.leaving,down=card&&!!(s.cardDown||s.cardEnding);
    hi.hidden=!card;lo.hidden=false;
    if(card){
      /* 체력이 다해도 맡은 공격이 끝날 때까지 보스는 버틴다. 막대의 마지막 HOLD_BAR 칸이 그 버티기라, 0에서 멈춰 있다가 다음 단계에서 갑자기 다시 차는 일이 없다(심사 12-31). 28은 잰 값이다: 노멀에서 버티기가 페이즈의 3할쯤이라 막대가 처음부터 끝까지 비슷한 빠르기로 준다.
         '마지막 공격' 글은 진짜 마지막 단계에만 쓰고, 남은 단계는 막대 옆 먹점으로 보인다. */
      var HOLD_BAR=28,HOLD_STUB=3,hp=Math.round(down?Math.max(HOLD_STUB,HOLD_BAR*Arcade.holdLeft(s)):HOLD_BAR+(100-HOLD_BAR)*Math.max(0,Math.min(1,finite(b.hp/b.maxHp,0))));
      var turn=Arcade.livePhaseOf(s,s.seg),dots='',di;if(turn&&turn.count>1&&!b.mid)for(di=1;di<=turn.count;di++)dots+='<i class="'+(di<turn.no?'gone':di===turn.no?'now':'')+'"></i>';
      var title=esc(localText('보스 체력')),warning=dots?'<span class="hud-phases" role="img" aria-label="'+turn.no+' / '+turn.count+'">'+dots+'</span>':'';if(down&&Arcade.finalPhase(s))warning+='<span class="hud-last">'+esc(localText('마지막 공격'))+'</span>';
      setHud(hi,'hi','<div class="hud-boss-meter" role="progressbar"'+(down?' data-held="1"':'')+' aria-label="'+title+'" title="'+title+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+hp+'">'+barCut(s,hp,turn&&turn.no)+'</div>'+warning);
    }else setHud(hi,'hi','');
    var lives=Math.max(0,s.player.hp|0),bombs=Math.max(0,s.bombs|0),lifeLabel=esc(T('lifeLabel')+' '+lives);
    var bombLabel=esc(T('bombLabel')+' '+bombs);
    var bomb=hudBombBadge?'':'<span class="hud-bomb'+(bombs?'':' empty')+'" role="img" aria-label="'+bombLabel+'" title="'+bombLabel+' ['+esc(keyLabel(settings.keyBomb))+']"><span aria-hidden="true">'+esc(T('bombLabel'))+' <em>'+bombs+'</em>'+(keysHere()?' <kbd>'+esc(keyLabel(settings.keyBomb))+'</kbd>':'')+'</span></span>';
    var power=keysHere()&&!hudBombBadge?'<span class="hud-focus'+(s.player.focus?' on':'')+'" aria-hidden="true">'+esc(T('focus'))+' <kbd>'+esc(keyLabel(settings.keyFocus))+'</kbd></span>':''; // 휴대폰에는 단추가 있는데 PC 에는 초능력을 알리는 것이 없었다(1-1 11차 심사 UX)
    setHud(lo,'lo','<span class="hud-life" role="img" aria-label="'+lifeLabel+'" title="'+lifeLabel+'"><span aria-hidden="true"><b>♥</b> '+lives+'</span></span>'+bomb+power+hueGauge(s));hudFit(lo);
  }
  /* PC 의 글이 판 밖 여백보다 길면 초능력 낱말부터 접는다(1-1 12차 준비: 만개 글쇠가 화면 끝에서 잘렸다). 글이 바뀐 때에만 잰다 */
  var hudFitted='';function hudFit(lo){var k=hudOut+hudText.lo;if(k===hudFitted||hudOut!=='side'||!lo.classList)return;hudFitted=k;var over=function(){return lo.offsetLeft+lo.offsetWidth>(global.innerWidth||1e9)-6;};lo.classList.toggle('tight',false);lo.classList.toggle('tiny',false);if(over()){lo.classList.toggle('tight',true);if(over())lo.classList.toggle('tiny',true);}} // 먼저 글자를 줄이고, 그래도 길 때만 초능력을 접는다
  var portraitKey='',portraitUrl='';
  function bossPortrait(actor,color){ // 오른쪽 패널의 보스 초상: 보스·그림 로드 상태가 바뀔 때만 한 번 굽는다(심사 6.60: 패널 가운데가 비었다)
    var key=actor+'|'+(images[actor]?1:0);if(key===portraitKey)return portraitUrl;portraitKey=key;portraitUrl='';
    if(!images[actor]||!document.createElement)return '';
    // 넉넉한 밑그림(600×480)에 먼저 그려 실제 그림 범위를 잰다: 큰 몸(늑대·슬라임·돔 로봇)은 칸 밖이 잘렸고, 첫 칸이 옆날인 동전(16스테이지 중간보스)은 막대로만 보였다(12-05 검수).
    var big=document.createElement('canvas');big.width=600;big.height=480;var saved=ctx,box=null,phases=[0,1,2,3,4,5,6,7],pi,used=0,frameCount=Math.max(1,sheetOf(actor,images[actor]).frames|0);
    try{
      ctx=big.getContext('2d');
      for(pi=0;pi<phases.length;pi++){
        ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,600,480);ctx.setTransform(2,0,0,2,150,120);ctx.globalAlpha=1;ctx.filter='none';
        drawArt(actor,75,74,false,color,phases[pi],null,1,null,Math.min(tallOf(actor),TALL_ACTOR));
        var d=ctx.getImageData(0,0,600,480).data,x0=600,y0=480,x1=-1,y1=-1,px,py,rows=[],gap=0;
        for(py=0;py<480;py+=2){rows[py>>1]=0;for(px=0;px<600;px+=2)if(d[(py*600+px)*4+3]>5){rows[py>>1]=1;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;}}
        // 발밑 그림자 아래로 떨어져 있는 조각(시트 칸 아래쪽에 묻어 온 문양 끝)은 뺀다: 몸 절반 아래에서 빈 줄이 6px 넘게 이어지면 거기서 끊는다
        for(py=y0+((y1-y0)>>1);py<=y1;py+=2){if(rows[py>>1])gap=0;else if(++gap>=3){y1=py-6;break;}}
        if(x1>=0&&gap>=3){x0=600;x1=-1;for(py=y0;py<=y1;py+=2)for(px=0;px<600;px+=2)if(d[(py*600+px)*4+3]>5){if(px<x0)x0=px;if(px>x1)x1=px;}}
        if(x1<0)continue;var bw=x1-x0+2,bh=y1-y0+2;
        if(!box||bw>box.w*1.5){box={x:x0,y:y0,w:bw,h:bh,phase:phases[pi],cut:gap>=3};}
        used=phases[pi];if((!pi&&bw>=bh*.75)||pi+1>=frameCount)break; // 첫 칸이 가늘 때(옆날 동전 등)만 시트의 다른 칸들을 돌아보고, 첫 칸보다 1.5배 넘게 넓은 칸이 있을 때만 그 칸을 쓴다(걷는 사람 칸으로 바뀌지 않게)
      }
      if(box&&box.phase!==used){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,600,480);ctx.setTransform(2,0,0,2,150,120);drawArt(actor,75,74,false,color,box.phase,null,1,null,Math.min(tallOf(actor),TALL_ACTOR));}
      // 초상 칸 높이는 그림 비율을 따른다(선 사람은 300×400, 넓은 몸은 300×240). 늘 그림 범위를 칸에 맞춰 키우거나 줄여 보스마다 크기가 고르게 보이게 한다(심사: 전신을 넣자 작아졌다).
      var ch=!box?240:box.h>box.w*1.15?400:box.h>box.w*.85?320:240;
      var c=document.createElement('canvas');c.width=300;c.height=ch;var pc=c.getContext('2d');
      if(!box)pc.drawImage(big,150,120,300,240,0,0,300,240);
      else{var k=Math.min(1.5,284/box.w,(ch-12)/box.h),dw=box.w*k,dh=box.h*k;pc.imageSmoothingQuality='high';pc.drawImage(big,box.x,box.y,box.w,box.h,(300-dw)/2,Math.max(4,ch-4-dh),dw,dh);}
      portraitUrl=c.toDataURL('image/png');
    }catch(e){portraitUrl='';}
    ctx=saved;return portraitUrl;
  }
  function spellFit(name){return Math.max(12,Math.min(20,Math.floor(150/Math.max(1,String(name).length+1))));} // 패널 폭(124px)에 한 줄로
  function esc(v){return String(v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  // 느린 기기에서는 먼저 해상도를, 그래도 느리면 빛무리와 날씨 입자 수를 내린다.
  var TUNED_KEY='hapil-arcade-v43-tuned',TUNED='20261231';
  var LIVING_KEY='hapil-arcade-v43-living';if(Living)try{if(global.localStorage.getItem(LIVING_KEY)==='off'&&global.localStorage.getItem(TUNED_KEY)===TUNED)Living.off();}catch(e){}
  function adaptQuality(elapsedMs){
    if(elapsedMs>STALL_FRAME_MS)return; // 멈춤(가려진 창·탭 전환·그림 굽기)은 느린 기기가 아니다: 평균에 넣지 않는다
    frameMs+=(Math.min(80,elapsedMs)-frameMs)*.05;framesSeen++;seenMs+=elapsedMs;
    if((framesSeen<150&&(framesSeen<45||seenMs<2500))||mode!=='playing'||turbo)return; // 느린 폰은 150칸 채우는 데 10초 넘게 걸려 그동안 끊겼다(11-25 측정): 45칸·2.5초면 판단
    if(frameMs>SLOW_FRAME_MS&&Living&&Living.alive()){Living.off();if(compact&&qualityMemo!=='user')try{global.localStorage.setItem(LIVING_KEY,'off');}catch(e){}framesSeen=0;seenMs=0;frameMs=16;return;} // 느리면 흐르는 먹부터 끈다: 예전 화면으로 돌아갈 뿐 해상도와 붓결은 그대로다
    if(frameMs>VERY_SLOW_FRAME_MS&&!lite){lite=true;if(Ink&&Ink.setLite)Ink.setLite(true);framesSeen=0;seenMs=0;frameMs=16;rememberQuality('auto-lite');fit();buildSprites();if(state)initFx(themeOf(state.stageIndex).fx,state.stageIndex);}
    else if(frameMs>SLOW_FRAME_MS&&scale>1){scale=1;canvas.width=W;canvas.height=H;buildSprites();framesSeen=0;seenMs=0;frameMs=16;rememberQuality('auto-scale');}
  }
  /* 저사양 휴대폰(개도국 무료 광고판 목표, 12-11): 휴대폰에서 스스로 낮춘 화질은 다음 실행에도 처음부터 쓴다. 가벼운 화면을 직접 고른 사람('user')은 건드리지 않는다. */
  function writeQualityMemo(v){qualityMemo=v;try{global.localStorage.setItem(QUALITY_KEY,v);}catch(e){}}
  function rememberQuality(kind){
    if(!compact||qualityMemo==='user')return;
    if(kind==='auto-scale'){scaleCap=1;if(qualityMemo==='auto-lite')return;}
    else{settings.lowQuality=true;syncSettings();syncStoryFx();} // 설정 화면에도 켜진 것으로 보여 직접 끌 수 있게
    writeQualityMemo(kind);
  }
  // 시작할 때: 메모리 2GB 이하 기기(navigator.deviceMemory)나 지난번에 스스로 낮춘 기기는 처음부터 가벼운 화면. 느려지기를 기다리는 동안 끊기지 않게.
  function bootQuality(){
    var q='';try{q=global.localStorage.getItem(QUALITY_KEY)||'';}catch(e){}
    qualityMemo=q==='auto-lite'||q==='auto-scale'||q==='user'?q:'';
    // 그리기 비용을 크게 줄인 판(12-31): 예전 판이 스스로 낮춰 적어 둔 화질은 한 번 지우고 다시 잰다. 직접 고른 사람('user')은 그대로 둔다
    try{if(global.localStorage.getItem(TUNED_KEY)!==TUNED){global.localStorage.setItem(TUNED_KEY,TUNED);if(qualityMemo==='auto-lite'||qualityMemo==='auto-scale'){if(qualityMemo==='auto-lite'){settings.lowQuality=lite=false;global.localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));}writeQualityMemo('');}global.localStorage.removeItem(LIVING_KEY);}}catch(e){}
    if(settings.lowQuality||qualityMemo==='user')return;
    var mem=Number((global.navigator||{}).deviceMemory);
    if(qualityMemo==='auto-lite'||(mem>0&&mem<=2)){settings.lowQuality=lite=true;if(qualityMemo!=='auto-lite')writeQualityMemo('auto-lite');}
    else if(qualityMemo==='auto-scale')scaleCap=1;
  }

  /* ── 저장 ── */
  function loadProgress(){
    var raw=null;
    try{var text=global.localStorage.getItem(SAVE_KEY);raw=text?JSON.parse(text):null;}catch(e){raw=null;}
    try{progress=Progress.sanitize(raw);}catch(e){progress=Progress.fresh();}
    // 예비 저장(본 저장과 같은 순간에 쓴다)과 합친다: 본 키가 깨졌거나 지워졌거나 예전 값이면 예비 쪽 기록을 되살린다. 합치기는 깬 스테이지·별·점수를 잃지 않는 방향으로만.
    var bak=null;try{bak=JSON.parse(global.localStorage.getItem(BACKUP_KEY)||'null');}catch(e){bak=null;}
    var mainCount=progress.cleared.length;
    if(bak&&typeof bak==='object'&&!Array.isArray(bak)){try{progress=mergeProgress(progress,Progress.sanitize(bak.progress));}catch(e){}lastSaveAt=finite(Number(bak.at),0)||0;}
    var chosen=raw&&raw.difficulty;
    if(!Object.prototype.hasOwnProperty.call(Arcade.DIFFICULTY,chosen))chosen=bak&&bak.progress&&bak.progress.difficulty;
    if(Object.prototype.hasOwnProperty.call(Arcade.DIFFICULTY,chosen))progress.difficulty=chosen;
    else{
      // A first-stage checkpoint can predate the first saved stage clear.
      var checkpoint=Mobile&&Mobile.checkpoint&&Mobile.checkpoint(Progress.resume(progress));
      progress.difficulty=checkpoint?checkpoint.difficulty:compact?'gentle':'normal';
    }
    if(Chapters){var lg=null;try{lg=JSON.parse(global.localStorage.getItem(Chapters.LOG_KEY)||'null');}catch(e){lg=null;}chapterLog=Chapters.cleanLog(lg,Arcade.STAGES);if(bak&&bak.chapters)chapterLog=Chapters.mergeLog(chapterLog,bak.chapters,Arcade.STAGES);}
    if(progress.cleared.length>mainCount||(raw===null&&progress.cleared.length))saveProgress(); // 되살린 기록을 본 키에도 다시 쓴다
    try{best=Math.max(0,finite(Number(global.localStorage.getItem(BEST_KEY)),0))||0;}catch(e){best=0;}
    bests={};try{var bv=JSON.parse(global.localStorage.getItem(BESTS_KEY)||'{}');if(bv&&typeof bv==='object'&&!Array.isArray(bv))['gentle','normal','hell','handicap'].forEach(function(d){var e=bv[d];if(e&&typeof e==='object')bests[d]={one:Math.max(0,finite(Number(e.one),0))|0,practice:Math.max(0,finite(Number(e.practice),0))|0};});}catch(e){bests={};}
  }
  /* 저장: 본 키에 쓰고 곧바로 다시 읽어 같은지 확인, 예비 키에도 같은 내용과 챕터 기록·시각을 쓴다. 둘 중 하나라도 남으면 다음 실행에서 되살린다. */
  function saveProgress(){
    var text=JSON.stringify(progress),ok=false,now=Date.now();
    try{global.localStorage.setItem(SAVE_KEY,text);ok=global.localStorage.getItem(SAVE_KEY)===text;}catch(e){ok=false;}
    try{if(Chapters&&chapterLog)global.localStorage.setItem(Chapters.LOG_KEY,JSON.stringify(chapterLog));}catch(e){}
    try{global.localStorage.setItem(BACKUP_KEY,JSON.stringify({v:1,at:now,progress:progress,chapters:chapterLog}));ok=ok||!!global.localStorage.getItem(BACKUP_KEY);}catch(e){}
    saveOk=ok;if(ok)lastSaveAt=now;return ok;
  }
  /* 두 진행 기록 합치기: b 에서 깬 스테이지를 앞에서부터 a 에 기록(더 좋은 별·점수가 남는다). Progress.record 가 순서·잠김을 다시 검사한다. */
  function mergeProgress(a,b){
    var r=Progress.sanitize(a);if(!b)return r;b=Progress.sanitize(b);
    b.cleared.forEach(function(c){r=Progress.record(r,{stage:c,stars:b.stars[c]||1,score:b.best[c]||0},null);});
    return r;
  }
  /* ── 저장·불러오기 화면(src/arcade-save-v43.js) ── 싸우는 중이면 지금 구간의 첫머리까지 적고 나서 저장값을 뜬다. */
  var Save=global.HapilSave||null,saveView=null,saveReturn='title',LOADED_KEY='hapil-arcade-loaded';
  function currentSave(){if(state){bankSap(state);saveExpedition(state,true);}saveProgress();
    var memory={};memory[SAVE_KEY]=JSON.stringify(progress);if(best>0)memory[BEST_KEY]=String(best);if(Object.keys(bests).length)memory[BESTS_KEY]=JSON.stringify(bests);
    if(Chapters&&chapterLog)memory[Chapters.LOG_KEY]=JSON.stringify(chapterLog);if(Grove&&grove)memory[Grove.KEY]=JSON.stringify(grove);
    return Save.capture(Save.storage(),Date.now(),memory);}
  function loadSave(bundle){
    if(!Save.apply(Save.storage(),bundle,Date.now()))return false;
    state=null; // 나가면서 지금 판을 다시 적어 불러온 기록을 덮지 않게
    try{global.sessionStorage.setItem(LOADED_KEY,'1');}catch(e){}
    global.location.reload();return true;
  }
  function openSave(){
    if(!Save)return;saveReturn=mode==='paused'||mode==='chapters'?mode:'title';
    if(!saveView)saveView=Save.mount(document,$('arcade-save-body'),{T:T,text:localText,lang:function(){return I18n.lang||'ko';},Arcade:Arcade,now:currentSave,canSave:function(){return saveOk;},load:loadSave,code:exportCode,
      paused:function(){return !!state;},decode:function(t){return Save.clean(Chapters&&Chapters.decode(t));},
      merge:function(t){var v=importCode(t);return v?localText('불러왔습니다 · 새로 더한 스테이지 {added} · 깬 스테이지 모두 {total}',{added:v.added,total:v.total}):null;}});
    saveView.open();setMode('save');
  }
  function closeSave(){if(saveView&&saveView.back())return;if(saveReturn==='paused'&&state)setMode('paused');else if(saveReturn==='chapters')openChapters();else{refreshTitle();setMode('title');}}
  // 불러온 뒤 첫 화면: '이어하기' 바로 아래 스테이지 이름 자리에 잠깐 알린다
  function noteLoaded(){
    var e=$('continue-note'),on=false;try{on=global.sessionStorage.getItem(LOADED_KEY)==='1';global.sessionStorage.removeItem(LOADED_KEY);}catch(x){}
    if(!e||!on)return;e.textContent=localText('기록을 불러왔습니다.');e.hidden=false;setTimeout(function(){if(mode==='title')refreshTitle();},5000);
  }
  /* 기록 코드: 세이브 한 벌을 한 줄로(파일을 못 쓰는 곳에서). importCode 는 12-26 전에 만든 코드(진행 기록만 있음)를 지금 기록과 합친다. */
  function exportCode(){return Chapters&&Save?Chapters.encode(currentSave()):'';}
  function importCode(text){
    var v=Chapters&&Chapters.decode(text);if(!v||!v.progress)return null;
    var before=progress.cleared.length;progress=mergeProgress(progress,v.progress);if(Chapters)chapterLog=Chapters.mergeLog(chapterLog,v.chapters,Arcade.STAGES);
    var vb=finite(Number(v.best),0);if(vb>best){best=Math.floor(vb);try{global.localStorage.setItem(BEST_KEY,String(best));}catch(e){}}
    if(v.bests&&typeof v.bests==='object'){['gentle','normal','hell','handicap'].forEach(function(d){var e=v.bests[d];if(!e||typeof e!=='object')return;var m=bests[d]||(bests[d]={one:0,practice:0});['one','practice'].forEach(function(k){var x=Math.max(0,finite(Number(e[k]),0))|0;if(x>m[k])m[k]=x;});});try{global.localStorage.setItem(BESTS_KEY,JSON.stringify(bests));}catch(e){}}
    if(Grove&&v.grove){grove=Grove.merge(grove,v.grove);Grove.save(grove);}
    saveProgress();return {added:progress.cleared.length-before,total:progress.cleared.length};
  }
  /* 방금 맞은 스펠(외부 심사 11-20 "결과 화면에 '방금 맞은 스펠 다시 연습' … 같은 예고부터 바로 반복"): 이름 붙은 패턴에서 맞거나·자동 필살이 터지거나·봉인을 놓친 마지막 패턴 */
  function noteSpell(s){var seg=Arcade.SEGMENTS[s.seg];if((s.stage==='card'||s.stage==='lost'||s.cardEnding)&&seg&&seg.kind==='card'&&seg.spell)lastSpell={seg:s.seg,stage:seg.stage,name:seg.name,hero:s.hero};}
  /* 이번 판 점수를 양분으로(남은 점수는 다음에 이어 센다). 스테이지를 깰 때·판이 끝날 때·타이틀로 나갈 때 */
  var partySprites={},partyModule=global.HapilArcadeParty;
  var expeditionRules=global.PartyExpedition;
  var campaign=expeditionRules&&expeditionRules.open('campaign');
  function activeExpedition(){
    if(!campaign||!global.HapilPartyStop||!global.HapilPartyLoadout||!global.HapilPartyLoadout())return null;
    var run=campaign.read();
    return run&&(run.status==='battle'||run.status==='rest')&&run.difficulty===difficulty&&!devMode?run:null;
  }
  function expeditionStage(run){return run.status==='rest'?run.stage+1:run.stage;}
  function expeditionConfig(config,run){
    return config&&run?Object.assign({},config,{effects:expeditionRules.effects(run,config.companions)}):config;
  }
  function carryPilot(s,target,segment){
    var next=target!==s.stageIndex,partChange=next&&Arcade.STAGES[target]&&Arcade.STAGES[target].part!==Arcade.STAGES[s.stageIndex].part;
    var carry={stage:target,seg:segment,chapter:lastRun&&lastRun.chapter||0,lives:partChange&&s.rules.partHeal<0?s.player.maxHp:s.player.hp,
      stock:s.bombs,hue:s.hue?Math.round(s.hue.v):0,exp:s.exp,expRemainder:s.expRemainder,fills:s.fills,union:!!s.union,score:s.score,
      graze:s.graze,hits:s.hits,bombsUsed:s.bombsUsed,captures:s.captures,spellNumber:s.spellNumber,pieces:s.pieces,
      gauge:s.gauge,banked:s.groveRun.banked,sap:s.groveRun.sap,party:partyModule.checkpoint(s),mark:Object.assign({},s.mark)};
    // The engine resets its clock when reopening a saved segment.
    carry.mark.tick=next?0:s.mark.tick-s.tick;
    return carry;
  }
  function restorePilot(s,carry){
    if(!carry||carry.stage!==s.stageIndex)return;
    if(Number.isFinite(carry.lives))s.player.hp=Math.max(1,Math.min(s.player.maxHp,carry.lives));
    if(Number.isFinite(carry.stock))s.bombs=Math.max(0,Math.min(Arcade.bombCap(s),carry.stock));
    ['score','graze','hits','bombsUsed','captures','spellNumber','pieces','gauge'].forEach(function(key){
      if(Number.isFinite(carry[key]))s[key]=Math.max(0,carry[key]);
    });
    if(carry.mark)Object.keys(s.mark).concat('graze').forEach(function(key){if(Number.isFinite(carry.mark[key]))s.mark[key]=carry.mark[key];});
    s.party.hits=s.hits;s.party.grazes=s.graze;
    partyModule.restore(s,carry.party);
    s.groveRun.banked=carry.banked||0;s.groveRun.sap=carry.sap||0;
  }
  function saveExpedition(s,force){
    if(!s||!s.expeditionId||s.stage==='lost'||s.stage==='won'||s.expeditionRest)return;
    var stage=Arcade.STAGES[s.stageIndex],seg=s.started?s.seg:stage.first;
    if(s.stage==='bossClear'&&s.bossClear)seg=s.bossClear.nextSegment;
    if(!Arcade.SEGMENTS[seg]||Arcade.SEGMENTS[seg].stage!==s.stageIndex)return;
    if(!force&&s.expeditionSavedSeg===seg)return;
    s.expeditionSavedSeg=seg;
    campaign.checkpoint(s.expeditionId,s.stageIndex+1,carryPilot(s,s.stageIndex,seg));
  }
  function settleExpedition(s,result){
    if(!s.expeditionId)return;
    var next=result.stage+1,end=next>s.lastStage,skipped=devMode||rushStage;
    if(skipped){campaign.lose(s.expeditionId,next);s.expeditionId=null;return;}
    var carry=end?null:carryPilot(s,next,Arcade.STAGES[next].first);
    var run=campaign.clear(s.expeditionId,result.stage+1,carry,s.party.allies.map(function(a){return a.kind;}));
    s.expeditionRest=!!run&&run.id===s.expeditionId&&run.status==='rest';
  }
  function arrive(s,fromPart){
    loadStage(s.stageIndex);
    if(fromPart&&fromPart!==Arcade.STAGES[s.stageIndex].part)openChapterCard(fromPart,Arcade.STAGES[s.stageIndex].part,null);
  }
  function openPartyRest(s){
    var run=campaign.read(),stop=global.HapilPartyStop;
    if(!run||run.status!=='rest'||run.id!==s.expeditionId||run.stage!==s.stageIndex)return false;
    s.expeditionRest=true;accumulator=0;lastStamp=0;setMode('partyRest');
    var stage=run.stage,next=Arcade.STAGES[stage];
    var spell=Arcade.SEGMENTS.find(function(g){return g.stage===stage&&g.kind==='card'&&g.spell&&!g.mid;});
    function stillHere(){
      if(state!==s||mode!=='partyRest'||s.expeditionId!==run.id)return false;
      var latest=campaign.read();return !!latest&&latest.id===run.id&&latest.stage===stage&&latest.status==='rest';
    }
    function visitWorkshop(pane){
      if(!stillHere()||!global.HapilPartyOpenWorkshop)return;
      stop.hide();
      global.HapilPartyOpenWorkshop(function(){if(stillHere())openPartyRest(s);},pane);
    }
    var formation=global.HapilPartyLoadout();
    stop.open({stage:stage,nextStage:stage+1,nextName:localText(next.name),
      run:run,companions:formation?formation.companions:[],reelStatus:global.HapilPartyReelStatus(),
      summary:'♥ '+s.player.hp+' / '+s.player.maxHp+' · '+T('bomb')+' ×'+s.bombs,
      forecast:spell?localText(segName(spell))+' · '+localText(spell.name):'',lang:I18n.lang,offers:run.offers,selected:run.selected,picks:run.picks,
      onSelect:function(id){
        if(!stillHere())return false;
        var selected=campaign.select(run.id,stage,id);return !!selected&&selected.id===run.id&&selected.stage===stage&&selected.selected===id;
      },
      onWorkshop:function(){visitWorkshop();},
      onSupply:function(){visitWorkshop('supply');},
      onRedraft:function(){
        if(!stillHere()||!expeditionRules.redraftsLeft(campaign.read()))return false;
        var fresh=campaign.redraft(run.id,stage,s.party.allies.map(function(ally){return ally.kind;}));
        return !!fresh&&fresh.id===run.id&&fresh.stage===stage&&fresh.status==='rest'&&!expeditionRules.redraftsLeft(fresh)&&openPartyRest(s);
      },
      onLaunch:function(id){
        if(!stillHere())return false;
        var nextRun=campaign.choose(run.id,stage,id);
        if(!nextRun||nextRun.id!==run.id||nextRun.stage!==stage+1||nextRun.status!=='battle')return false;
        var config=global.HapilPartyEnterStage(stage+1,{resume:true});
        partyModule.refit(s,expeditionConfig(config,nextRun));s.party.auto=!!global.HapilPartyPilotAuto();
        s.expeditionRest=false;stop.close();saveExpedition(s,true);accumulator=0;lastStamp=0;setMode('playing');
        arrive(s,Arcade.STAGES[stage-1].part);
      }});
    return true;
  }
  function preparePartySprites(){
    if(!partyModule)return;
    ['archon','archonGravity','archonNeural','drone','angel','archer'].forEach(function(kind){
      if(partySprites[kind])return;
      var image=new Image();partySprites[kind]=image;image.src='media/arcade-v43-party/'+kind+'.webp?v=20261129-ink-expedition';
    });
  }
  function discardSupersededSortie(){
    var dialog=$('arcade-party-dialog');
    state=null;
    if(dialog&&dialog.open)dialog.close();
    loadProgress();goTitle();
  }
  global.addEventListener('storage',function(e){
    if(!state||!state.expeditionId||e.key!==expeditionRules.keys.campaign)return;
    var latest=campaign.read();
    if(!latest||latest.id!==state.expeditionId){discardSupersededSortie();return;}
    if(mode==='partyRest'&&(latest.status!=='rest'||latest.stage!==state.stageIndex))discardSupersededSortie();
    else if(!state.expeditionRest&&latest.status!=='battle'&&mode!=='result')discardSupersededSortie();
  });
  global.HapilPartyIsActive=function(){return !!(state&&state.party&&(mode==='playing'||mode==='paused'));};
  global.addEventListener('hapil-party-auto',function(e){if(state&&state.party)state.party.auto=e.detail===true;if(mode==='title'&&progress)refreshTitle();});
  global.addEventListener('hapil-party-preferences',function(){if(mode==='title'&&progress)refreshTitle();});
  function bankSap(s){if(!Grove||!grove||!s||!s.groveRun||devMode)return 0;var got=Grove.earn(grove,s.groveRun,s.score);if(got)Grove.save(grove);return got;}
  function recordResult(result){
    if(!result||state.bossOnly||state.spellOnly)return;
    if(state.expeditionId){
      var run=campaign.read();
      if(!run||run.id!==state.expeditionId||run.stage!==result.stage+1||run.status!=='battle')return;
    }
    if(state.party&&!devMode&&!rushStage&&global.HapilPartyCampaignCleared){
      global.HapilPartyCampaignCleared(result.stage+1,state.mode||state.difficulty,state.expeditionId);
    }
    progress=Progress.record(progress,result,state.mode||state.difficulty);if(Chapters)chapterLog=Chapters.noteClear(chapterLog,Arcade.STAGES,progress,result.stage,state.mode||state.difficulty);saveProgress();
  }
  function recordBestScore(s){
    if(s&&s.party)return;
    if(s&&s.score>best){best=s.score;try{global.localStorage.setItem(BEST_KEY,String(best));}catch(e){}}
    // 난이도별 원코인·연습 최고점(외부 심사 11-20 "난이도별 원코인·연습 최고점을 분리하면 봉인과 점수 경쟁도 살아납니다"). 보스 체험·스펠 연습은 넣지 않는다(한 패턴 점수라 견줄 수 없다)
    if(!s||s.bossOnly||s.spellOnly||devMode)return;var dk=s.mode||s.difficulty,d=bests[dk]||(bests[dk]={one:0,practice:0}),k=oneCreditEligible?'one':'practice';
    if(s.score>d[k]){d[k]=s.score;try{global.localStorage.setItem(BESTS_KEY,JSON.stringify(bests));}catch(e){}}
  }
  function bestOf(d,k){var e=bests[d];return e?e[k]|0:0;}

  function play(name,x,step){if(fx&&settings.sfx&&settings.sfxVolume>0)fx.play(name,x===undefined?0:Math.max(-1,Math.min(1,(finite(x,W/2)/W-.5)*1.4)),step);}
  /* 채색·만개의 소리와 손맛 */
  function hueSound(e,s){
    var h=s.hue,x=s.player.x;
    if(e==='huePetal'){play('huePetal',x,h.chain>>1);return;}
    if(e==='huePetalHit'){if(settings.hitSound&&s.tick%6===0)play('rainHitSeoha',x);return;}
    play(e,x,h.lv);
    if(e==='hueBloom'){flash=Math.max(flash,.3);bump('bloom',s.player.x,s.player.y,0,1);}
    else if(e==='hueShield')bump('petalGuard',s.player.x,s.player.y,0,1);
  }
  /* 손맛 한 번: 시간 붙잡기·화면 밀림·다가가기·진동. 무게는 src/arcade-impact-v43.js 의 표가 정한다. x,y 는 그 자리, dx,dy 는 밀리는 쪽.
     리듬 레이저 구간에서는 박이 어긋나지 않게 시간을 붙잡지 않는다. */
  var calmMotion=!!(global.matchMedia&&global.matchMedia('(prefers-reduced-motion:reduce)').matches);
  function bump(name,x,y,dx,dy){
    if(!Impact||turbo||rushStage)return;var s=state;
    shake=Math.max(shake,Impact.hit(name,{x:finite(x,W/2)/W,y:finite(y,H/2)/H,dx:dx,dy:dy,light:!!(s&&s.special&&s.special.kind==='laser'),calm:calmMotion||!settings.screenShake}));
    if(settings.sfx&&settings.sfxVolume>0&&global.HapilMusic&&global.HapilMusic.dip){var dp=Impact.TIERS[name]&&Impact.TIERS[name].dip;if(dp)global.HapilMusic.dip(dp[0],dp[1],dp[2]);} // 큰 순간에는 음악이 한 걸음 물러난다
    Impact.buzz(name,settings.haptics,global.performance?global.performance.now():Date.now());
  }
  function clearCombatPresentation(){
    particles.length=drifts.length=flashes.length=casts.length=emblems.length=0;
    flash=hurtFlash=hurtBeat=hurtDark=shake=banner=0;shock=hurtRing=fall=blow=phaseCut=jolt=null;bombQueued=bloomQueued=false;heroOpacity=1;
    if(HeroFx)HeroFx.reset();if(Finale)Finale.stop();if(Pop)Pop.reset();mobSeen.length=0;if(fx&&fx.reset)fx.reset();
  }
  function addParticle(x,y,vx,vy,life,color,size){if(particles.length<MAX_PARTICLES)particles.push({x:x,y:y,vx:vx,vy:vy,life:life,max:life,color:color,size:size});}
  var BANNER_Y=60;
  /* 보스 페이즈 표시(사용자 11-17): 'PHASE 3 / 6'과 그 페이즈의 수학 도형 이름. */
  // 화면에 적는 페이즈 번호는 오른쪽 위 'n / N 페이즈'(livePhase: 이번 난이도에서 실제로 치르는 카드)와 같은 값을 쓴다(11-25 실플레이 검수: 띠에는 'PHASE 1 / 8', 오른쪽 위에는 '1 / 5'로 어긋났다)
  function shownPhase(s){return (s.entranceAll&&livePhase(s))||(Arcade.phaseOf&&Arcade.phaseOf(s.seg))||null;}
  function phaseLabel(s,withNo){
    var pi=shownPhase(s),kind=Arcade.phaseKind&&Arcade.phaseKind(Arcade.SEGMENTS[s.seg],s.seg),named=s.bossEntrance&&s.bossEntrance.segment===s.seg,out=named?'':localText(s.boss.name); // 방금 컷인이 크게 부른 이름은 첫 띠에서 되풀이하지 않는다
    if(pi&&pi.count>1&&s.entranceAll){if(withNo)out+=(out?' · ':'')+localText('PHASE {n}/{total}',{n:pi.no,total:pi.count});if(kind)out+=(out?' · ':'')+localText(kind.name);}
    return out||localText(s.boss.name);
  }
  function showBanner(title,sub,spell){banner=1;bannerTitle=title;bannerSub=sub;bannerTick=state?state.tick:0;bannerSpell=!!spell;bannerStage=false;}
  var bannerStage=false; // 스테이지의 문턱: 이름을 큰 붓 한 획 위에 쓴다(drawStageStroke)
  /* 비어 있는 별이 무엇을 바라는지(1-1 7차 심사): 별은 깨면 하나, 안 맞으면 하나, 필살을 안 쓰면 하나다. 모자란 까닭만 실제로 센 수로 '피격 2', '필살 1'처럼 적는다('피격 0'은 안 맞았다는 기록으로 읽혔다, 1-1 11차 심사). 낱말은 이미 모든 언어에 있는 것을 쓴다 */
  function starNeeds(r){ // 빈 별 옆에 그 별의 이름만 적는다: '피격 8', '피격 0 (1)', '피격 0' 모두 이번 판의 기록으로 읽혔다(1-2 17·20·21차 심사 UX)
    var out=[];if(!r)return out;if(r.hits>0)out.push(localText('무피격'));if(r.bombs>0)out.push(localText('무필살'));return out;
  }
  function showToast(result){
    var g=Arcade.STAGES[result.stage];if(!g)return;
    // 기념물 그림은 이 스테이지 그림과 함께 이미 받아 두었다(곧 releaseStage가 목록에서 지워도 여기서 쥐고 있다).
    toast={t:TOAST_SECONDS,name:g.name,stars:Math.max(1,Math.min(3,result.stars|0)),img:g.reward?images['reward-'+g.reward.key]||null:null,key:g.reward?'reward-'+g.reward.key:'',color:themeColor(state),tally:Spirit?Spirit.tally(result):'',needs:starNeeds(result)};
  }
  var musicDucked=false,RHYTHM_DUCK=.45;
  var lateWood=null;
  function noteBar(s){if(!Rhythm||!s.special||s.special.kind!=='laser')return false;for(var i=0;i<s.lasers.length;i++)if(Rhythm.isNote(s.lasers[i]))return true;return !!Rhythm.INFO[Arcade.laserMotif(s,Math.floor(s.beat.n/8))];} // 이 마디 무늬가 장구 무늬이거나 앞 마디 음표가 아직 남아 있다
  function notesOnly(s){var any=false;for(var i=0;i<s.lasers.length;i++){var l=s.lasers[i];if(l.age!==l.warn)continue;if(l.role!=='note')return false;any=true;}return any;}
  /* 맞은 쪽(단위 벡터): 지워진 탄 가운데 영웅에게 가장 가까운 것이 맞힌 탄이다. 겹쳐서 방향이 없으면 보스에서 영웅 쪽, 보스도 없으면 위에서 아래 */
  function blowFrom(s){
    var p=s.player,b=s.boss,near=3600,x=0,y=0,i,dx,dy,d;
    for(i=0;i<s.cancelled.length;i+=3){dx=p.x-s.cancelled[i];dy=p.y-s.cancelled[i+1];d=dx*dx+dy*dy;if(d<near&&d>9){near=d;x=dx;y=dy;}}
    if(!x&&!y&&b&&b.present){x=p.x-b.x;y=p.y-b.y;}d=Math.sqrt(x*x+y*y);return d>.5?[x/d,y/d]:[0,1];
  }
  /* 2~9스테이지의 큰 공격이 꽂히는 틱: 무게만큼 판이 울리고 그 물건의 소리가 난다. 내가 때리거나 맞은 것이 아니라서 시간은 붙잡지 않는다 */
  var SLAM_SOUND={tower:'crush',keep:'crush',grave:'crush',pillar:'crush',vial:'crush',hill:'bossBurst',smoke:'bossBurst',fire:'cannon',ring:'gateClang',line:'brushStroke',drip0:'inkSwell',drip1:'inkSwell',pulse:'inkSwell',pulse2:'inkSwell',storm:'cannon',
    wave:'bossBurst',heap:'crush',serpent:'inkSwell',pan:'gateClang',coin:'gateClang',ice:'crush',chip:'seal',blast:'cannon',wall:'gateClang',seal:'seal',lamp:'crush',orb:'bossBurst',wolf:'weaponThrow',bell:'clockChime',strand:'brushStroke'}; // 11스테이지부터의 큰 공격
  function slams(list){for(var i=0,heard={};i<list.length;i++){var h=list[i],name=SLAM_SOUND[h.piece]||'weaponThrow';if(h.thud){shake=Math.max(shake,h.thud>1?6:3.5);if(inkFlows()&&h.y>0)Living.splash(h.x,Math.min(H-8,h.y),24,.7,320,h.x*.1);}if(!heard[name]){heard[name]=1;play(name,h.x);}}} // 여럿이 한꺼번에 박혀도 소리는 한 번
  /* 등장 컷인의 박자: 획이 그어질 때 붓 소리, 이름이 찍히는 틱에 울림과 흔들림 */
  function introBeats(s){
    if(!s.entranceAll||s.stageTick!==2&&s.stageTick!==11)return;var info=Arcade.entrancePhase?Arcade.entrancePhase(s):null;if(!info||info.phase!=='cutin')return;
    var mid=!!Arcade.SEGMENTS[s.seg].mid;if(s.stageTick===2){play('brushStroke',W/2);return;}
    play(mid?'inkSwell':'bossCutin',W/2);shake=Math.max(shake,mid?3:7);
  }
  function consume(){
    introBeats(state);
    var s=state,i,k,hurtNow=s.events.indexOf('hurt')>=0,hurtFrom=hurtNow?blowFrom(s):null;
    // 피격으로 지워진 탄은 영웅에서 바깥으로 튀며 인주색으로 사라진다(탄 지우기의 먹 흩어짐과 다르게, 사용자 11-15 "비슷해서 헷갈림").
    for(i=0;i<s.cancelled.length;i+=3){if(hurtNow){var hx=s.cancelled[i]-s.player.x,hy=s.cancelled[i+1]-s.player.y,hd=Math.max(1,Math.sqrt(hx*hx+hy*hy));if(hd<170)addParticle(s.cancelled[i],s.cancelled[i+1],hx/hd*4.6,hy/hd*4.6,9+(i%5),VERMILION,3);}
      else addParticle(s.cancelled[i],s.cancelled[i+1],0,-.5,22+(i%9),COLORS[s.cancelled[i+2]]||'#ffffff',5);}
    s.cancelled.length=0;
    for(i=0;i<s.drifted.length;i+=5)drifts.push({x:s.drifted[i],y:s.drifted[i+1],c:COLORS[s.drifted[i+2]]||'#ffffff',vx:Math.cos(s.drifted[i+3])*s.drifted[i+4],vy:Math.sin(s.drifted[i+3])*s.drifted[i+4],age:0});
    s.drifted.length=0;if(drifts.length>DRIFT_DRAW)drifts.splice(0,drifts.length-DRIFT_DRAW);
    var popX=s.pops.length?s.pops[s.pops.length-3]:s.player.x,popBig=false;
    var landed=Phase2&&Phase2.landed?Phase2.landed(s):null;if(landed)slams(landed);
    for(i=0;i<s.pops.length;i+=3){var big=s.pops[i+2];if(big)popBig=true;var inked=popMob(s,s.pops[i],s.pops[i+1],!!big);if(!inked)addInkFx('mobBurst',s.pops[i],s.pops[i+1],big?112:72,(s.pops[i]*.37)%6.28);for(k=0;!inked&&k<(big?14:6);k++){var a=TAU*k/(big?14:6);addParticle(s.pops[i],s.pops[i+1],Math.cos(a)*(big?3.4:2.2),Math.sin(a)*(big?3.4:2.2),big?26:16,k%2?'#ffffff':themeColor(s),big?7:4);}if(big){shake=Math.max(shake,6);bump('bigMob',s.pops[i],s.pops[i+1]);}}
    if(s.fwBursts&&s.fwBursts.length){for(i=0;i<s.fwBursts.length;i+=4){var fx0=s.fwBursts[i],fy0=s.fwBursts[i+1],fc=COLORS[s.fwBursts[i+2]]||'#e9e9ff',second=s.fwBursts[i+3]<2,nn=second?8:20; /* 불꽃놀이 터짐(사용자 11-20): 꽃씨 자리에서 불티가 둥글게 번지고 가운데가 잠깐 밝다 */
      for(k=0;k<nn;k++){var fa=TAU*k/nn,fv=second?1.6:2.8;addParticle(fx0,fy0,Math.cos(fa)*fv,Math.sin(fa)*fv,second?14:24,k%3?fc:'#fff6e0',second?1.6:2.4);}addParticle(fx0,fy0,0,0,10,'#fff6e0',second?5:9);}s.fwBursts.length=0;}
    s.pops.length=0;if(Spirit)Spirit.consume(s);if(Hue&&s.hue)Hue.tick(s);
    var playedV44=false;
    for(i=0;i<s.events.length;i++){
      var e=s.events[i];if(Spirit)Spirit.onEvent(e,s,Arcade);if(Scroll&&!drill){Scroll.onEvent(e,s);if(e==='stageClear'&&keepsScroll(s))Scroll.record().kept=Scroll.keep(scrollStore(),Scroll.record(),s.score);}if(Hue&&s.hue){if(e.indexOf('hue')===0){Hue.onEvent(e,s);hueSound(e,s);}hueTeach(e,s);}if(Cues)Cues.onEvent(e,s,Arcade,play);
      if(V44R&&e.indexOf('v44')===0){var cue=e==='v44VioletCut'?'laserFire':e==='v44SwampWarn'?'inkSwell':e==='v44SwampRise'||e==='v44ChaserLock'?'gateClang':e==='v44ChaserFirst'?'charge':e==='v44ChaserCut'?'laserFire':V44R.sound(e);if(cue&&!playedV44&&((e!=='v44Echo'&&e!=='v44EchoLock')||(!s.cardEnding&&s.v44&&s.v44.seg===s.seg&&s.v44.echo&&s.v44.echo.age>0))){play(cue,s.player.x);playedV44=true;}}
      else if(e==='graze'){if(s.hue)play('hueGraze',s.player.x,Math.floor(s.hue.v/100*9));else play('graze',s.player.x);addParticle(s.player.x,s.player.y,(Math.random()-.5)*5,(Math.random()-.5)*5,12,'#ffffff',2);}
      else if(e==='bossHit'||e==='bossHitLow'){if(s.tick-(inkFx.lastHit||-99)>=15&&!(Phase2&&Phase2.active&&Phase2.active(s))){ // 보스 고유 장판(2차 패턴)이 깔린 동안은 명중 튐을 쉬어 장판 가독성을 지킨다(브라우저 검사: 튐 위의 장판 대비 20 미만)
        inkFx.lastHit=s.tick;addInkFx('hit',s.boss.x+(Math.random()-.5)*56,s.boss.y+30+Math.random()*20,28,-Math.PI/4+(Math.random()-.5)*.5);}if(settings.hitSound)play(isSeoha(s.hero)?'rainHitSeoha':'rainHitMemory',s.boss.x);} // 적중음: 빗방울 조각(서하는 낮고 늘어지게, 기억사수는 짧고 또렷하게)
      else if(e==='mobHit'){if(settings.hitSound)play(isSeoha(s.hero)?'rainHitSeoha':'rainHitMemory',s.player.x);}
      else if(e==='kill')play(popBig?'crush':'kill',popX); // 터진 그 자리에서, 큰 몹은 무겁게
      else if(e==='orbBreak')play('item',s.player.x);
      else if(e==='stroke'){play('inkStroke',W/2,s.glyph&&s.glyph.run||1);} // 붓길 편대를 한 마리도 놓치지 않았다: 획이 물들며 두 음이 오른다
      else if(e==='glyph'){play('inkGlyph',W/2);glyphView.goal=budSpot();}
      else if(e==='pieceBreak'){play('crush',s.player.x);shake=Math.max(shake,4);bump('piece',s.player.x,s.player.y);}
      else if(e==='special'&&s.special){var spi=Arcade.SP_INFO[s.special.kind];if(spi){var rl0=s.special.kind==='laser'&&Rhythm&&Arcade.laserMotif?Rhythm.INFO[Arcade.laserMotif(s,0)]:null;if((s.cardDown||s.cardEnding)&&Arcade.finalPhase(s)){play('warning',W/2);}else if(rl0)showBanner(localText('빛줄기 장단 · {name}',{name:localText(rl0.name)}),rl0.why,false);else showBanner(spi.name,spi.sub,false);play('warning',W/2);}} // 리듬 무늬로 여는 레이저 구간은 무늬 이름과 읽는 법을 알린다
      else if(e==='grooveBeat'||e==='grooveAccent'){var wood=e==='grooveAccent'?'grooveAccent':'groove';if(noteBar(s))lateWood={cue:wood,run:s,wait:s.special.lay-1,at:s.tick-s.beat.tick};else play(wood,W/2);if(e==='grooveAccent')shake=Math.max(shake,1.5);} // 소리는 박에, 실제 공격은 레이백만큼 뒤에. 장구가 치는 마디에서는 나무 소리도 레이백만큼 늦춰 장구와 함께 친다(두 번 치는 것처럼 들리지 않게)
      else if(e==='centerGuard'){play('laserWarn',W/2);}
      else if(e==='riserBreak'){play('crush',s.player.x);shake=Math.max(shake,5);bump('piece',s.player.x,s.player.y);}
      else if(e==='item'){if(visual-lastItemSound>.06){lastItemSound=visual;play('item',s.player.x);}}
      else if(e==='hurt'){noteSpell(s);lifeBeat();play(s.player.hp<=0?'fallen':'hurt',s.player.x);hurtFlash=1;hurtBeat=1;hurtTop=visual+HURT_BEAT+.3;hurtRing={x:s.player.x,y:s.player.y,r:8,turn:(s.player.x*.37+s.player.y*.11)%TAU,dx:hurtFrom[0],dy:hurtFrom[1]};shake=16;bump(s.player.hp<=0?'fallen':'hurt',s.player.x,s.player.y,hurtFrom[0],hurtFrom[1]);}
      else if(e==='bomb'){bombInk(s);play(isSeoha(s.hero)?'bombBell':'bomb',s.player.x);flash=.55;shock=HeroFx?null:{x:s.player.x,y:s.player.y,r:10};shake=10;if(HeroFx){HeroFx.onEvent(e,s,visual);shake=Math.max(shake,HeroFx.shake());}bump('bomb',s.player.x,s.player.y,0,-1);} // 필살기 단계 연출이 충격파 고리를 대신한다(감싸는 원 금지)
      else if(HeroFx&&e==='bombPulse'){HeroFx.onEvent(e,s,visual);if(inkFlows()&&s.boss&&s.boss.present)Living.splash(s.boss.x,s.boss.y+20,24,-1.3,520,visual*3);play('bossHit',s.player.x);play(isSeoha(s.hero)?'clockChime':'laserFire',s.player.x);if(s.pulseInfo&&s.pulseInfo.union)play('laserFire',s.player.x);shake=Math.max(shake,3,HeroFx.shake());if(!s.bombPulse)bump('finish',s.boss&&s.boss.present?s.boss.x:W/2,s.boss&&s.boss.present?s.boss.y:H*.4,isSeoha(s.hero)?-.61:0,isSeoha(s.hero)?.79:-1),strikeHome(s);} // 마지막 피해 박자 = 전장을 가르는 한 획. 멈춤은 부를 때가 아니라 이 순간에 크게 준다
      else if(e==='unionAwakening'){loadImage('hero-seoha-b');syncAbility();if(HeroFx)HeroFx.onEvent(e,s,visual);play('clockChime',s.player.x);play('seal',s.player.x);}
      else if(HeroFx&&e==='focusSkill'){HeroFx.onEvent(e,s,visual);play('seal',s.player.x);}
      else if(HeroFx&&(e==='powerUp'||e==='bombLevelUp'||e==='distort')){HeroFx.onEvent(e,s,visual);if(e==='distort')play('clockSlow');else play('seal');}
      else if(e==='card'){spellDim=1;inkBloom(s);play(/시간|시계|초침|째깍|태엽/.test(Arcade.SEGMENTS[s.seg].name||'')?'clockTick':'charge',s.boss.x);showBanner(Arcade.SEGMENTS[s.seg].name,s.boss.name,true);if(s.entranceAll)bannerSub=phaseLabel(s,true);}
      else if(e==='formShift'){beginFormShift(s);wantFx(sheetWho(s));}
      else if(e==='plain'){var ppi=shownPhase(s);if(ppi&&ppi.count>1&&s.entranceAll)showBanner(localText('PHASE {n}/{total}',{n:ppi.no,total:ppi.count}),phaseLabel(s,false),false);}
      else if(e==='wave'){var g=Arcade.STAGES[s.stageIndex];if(g.first===s.seg&&bannerAhead===s.stageIndex)bannerAhead=-1;else if(g.first===s.seg){bannerAhead=-1;showBanner(g.name,localText('제{n}부 · STAGE {stage}',{n:g.part,stage:s.stageIndex+1}));bannerStage=true;play('seal');}}
      else if(e==='stageClear'){
        var r=s.results[s.results.length-1],live=s.expeditionId&&campaign.read();
        if(s.expeditionId&&(!live||live.id!==s.expeditionId||live.stage!==r.stage+1||live.status!=='battle')){discardSupersededSortie();return;}
        recordResult(r);bankSap(s);settleExpedition(s,r);showToast(r);rushStage=false;
      }
      else if(e==='map'){
        if(s.expeditionRest&&openPartyRest(s))continue;
        if(s.expeditionRest){discardSupersededSortie();return;}
        if(s.party&&!s.expeditionId&&global.HapilPartyEnterStage)partyModule.refit(s,global.HapilPartyEnterStage(s.stageIndex+1));
        arrive(s,s.results.length?Arcade.STAGES[s.results[s.results.length-1].stage].part:0);
      }
      else if(e==='entrance'){if(storyArrivalActor!==s.boss.actor)play('warning');storyArrivalActor='';wantFx(sheetWho(s));showBanner(s.boss.name,s.boss.mid?'중간보스':'보스');} // 본보스 컷인은 enter() 전, 중간보스는 기존 입장만.
      else if(e==='bossClear'){if(!finaleReady())addInkFx('bossBurst',s.boss.x,s.boss.y,330,0);clearCombatPresentation();if(Mobile&&Mobile.commitBossClear)Mobile.commitBossClear(s);
        // 마지막 승리는 2초 연출 중 나가도 최고점이 남아야 한다. 계속되는 여정은 기존 finish() 시점에 기록한다.
        if(s.bossClear&&s.bossClear.nextSegment===Arcade.SEGMENTS.length)recordBestScore(s);
      } // 다음 bossDown 이벤트가 쓰러짐 연출을 새로 시작한다.
      else if(e==='bossDown'){
        var dn=s.boss.down,aim=null;
        if(dn){
          var card=Arcade.SEGMENTS[dn.seg],art=card?segKey(card):dn.actor;
          fall={src:dn.actor,actor:art,height:fieldHeight(art,tallOf(art,card?card.mid:s.boss.mid))*presence(s,art,card?card.mid:s.boss.mid),
            x:dn.x,y:dn.y,tick:dn.tick,dir:dn.x>W/2?1:-1,burst:-1,keep:{}};
          ['','@death','@hit'].forEach(function(m){
            var im=images[art+m]||(bossArt.art===art&&bossArt.keep[art+m]);
            if(im)fall.keep[art+m]=im;
          });
          cutAt=visual;fall.finale=finaleReady()&&Finale.start({x:dn.x,y:dn.y,tall:fall.height,dir:fall.dir,from:isSeoha(s.hero)||s.union?null:{x:s.player.x,y:s.player.y-26},hero:{x:s.player.x,y:s.player.y-12},seed:fall.actor.length+fall.actor.charCodeAt(fall.actor.length-1),mid:!!(card&&card.mid),calm:calmMotion||!settings.screenShake,make:remainsOf(s,fall.actor).make,piece:remainsOf(s,fall.actor).put,relic:relicOf(s)});
          flash=fall.finale?0:Ink?.18:.8;shake=16;play(card&&card.mid?'bossBurst':'bossDown',dn.x);aim=fall.finale&&Finale.aim();bump(card&&card.mid?'midBoss':'boss',dn.x,dn.y,aim?aim.x:0,aim?aim.y:-1); // 획이 지나간 쪽으로 밀린다
        }
      }
      else if(e==='lastPeak'){standPunch=1.6;joltBoss(0,1,20,(s.tick>>4)%2?.1:-.1,.9,.16);flash=Math.max(flash,.34);if(!calmMotion)shake=Math.max(shake,11);} // 마지막 물결의 마지막 겹: 싸움에서 가장 큰 한 번
      else if(e==='lastWave'){play('inkSwell',s.boss.x);standPunch=1;standStep++;joltBoss(0,1,10,(s.tick>>4)%2?.06:-.06,.5,.1);if(!calmMotion)shake=Math.max(shake,5);} // 쓰러지기 전 마지막 먹물결
      else if(e==='break'){play('phaseBreak',s.boss.x);flash=.6;shock={x:s.boss.x,y:s.boss.y,r:10,ink:true};shake=3;if(s.boss.present&&!s.boss.leaving)breakPhase(s.boss);bump('phase',s.boss.x,s.boss.y,0,-1);}
      else if(e==='extend')play('extend',s.player.x);
      else if(e==='capture'||e==='bombGain')play('seal');
      else if(e==='autoBomb'||e==='captureMiss')noteSpell(s);
      else if(e==='bombEmpty')play('uiTap'); // 남은 필살기가 없다: 눌린 것은 알 수 있게 톡 소리만
      else if(e==='waveClear'){play('phaseBreak');flash=.3;}
      else if(e==='win'){play('win');flash=1;finish();}
      else if(e==='lose'){noteSpell(s);if(offerRevive(s)){s.events.length=0;return;}play('lose');finish();} // 광고가 있는 판: 먼저 '이 자리에서 부활'을 묻는다(12-22)
      else if(e==='revive'){play('seal',s.player.x);flash=Ink?.25:.6;shock={x:s.player.x,y:s.player.y,r:10,ink:true};}
      else if(e==='countdown'||e==='countdownLast')play(e);
      else if(e==='laserWarn')play('laserWarn',s.boss.x);
      else if(e==='riserWarn'){if(!s.special)play('inkSwell',s.risers&&s.risers.length?s.risers[s.risers.length-1].x:W/2);} // 아래에서 솟는 소재 예고음(특수 페이즈 중에는 박 소리와 겹치지 않게 뺀다)
      else if(e==='laserFire'){if(Rhythm&&notesOnly(s))shake=Math.max(shake,1.8);else{play('laserFire',s.boss.x);shake=Math.max(shake,5);}} // 리듬 음표는 박마다 켜지므로 큰 발사음·흔들림 대신 북·가야금 소리(Rhythm.sounds)
      else if(e==='pop')play('skillCounter',s.boss.x);
      else if(e==='sparkHit'){if(settings.hitSound)play(isSeoha(s.hero)?'rainHitSeoha':'rainHitMemory',s.player.x);}
      else if(e==='sparkFire'||e==='tbStick'||e==='tbBoom'){play(e,s.player.x);if(e==='tbBoom')shake=Math.max(shake,1.5);} // 영웅 공격 손맛 소리(src/hero-memory-v43.js 그림과 짝)
      else if(e==='bossSpit'){play('summon',s.boss.x);shake=Math.max(shake,2);}
      else if(e==='broodSummon'||e==='weaponWarn')play('summon',s.boss.x); // 그림 페이즈 졸개 부르기·큰 무기 꺼내기(11-20)
      else if(e==='broodGather')play('inkSwell',s.brood?s.brood.gx:W/2);
      else if(e==='cannonWarn')play('charge',s.boss.x); // 먹 포탄이 겨누는 1초: 소리 예고가 빠져 있었다
      else if(e==='cannonFire'||e==='weaponThrow'){play(e==='cannonFire'?'cannon':'weaponThrow',s.boss.x);shake=Math.max(shake,e==='cannonFire'?5:3);}
      else if(e==='firework')play('skillCounter',s.boss.x);
    }
    updateBossCast(s);
    s.events.length=0;if(lateWood&&(lateWood.run!==s||!s.special||!s.beat))lateWood=null;if(lateWood&&s.tick-s.beat.tick-lateWood.at>=lateWood.wait){play(lateWood.cue,W/2);lateWood=null;}if(Rhythm)Rhythm.sounds(s,play);if(Cues)Cues.frame(s,Arcade,play);
    if(s.inked&&s.inked.length){play('phaseBreak',W/2);for(i=0;i<s.inked.length;i+=4)inks.push({x:s.inked[i],y:s.inked[i+1],c:COLORS[s.inked[i+2]]||'#ffffff',k:s.inked[i+3],age:-((i>>2)%7)*2});s.inked.length=0;if(inks.length>INK_DRAW)inks.splice(0,inks.length-INK_DRAW);} // 이벤트(격파 연출 정리) 뒤에 읽어 지워지지 않게
  }

  // 그림이 없으면(아직 받는 중이거나 없는 그림) 색 도형으로 대신 그린다.
  /* 잡몹 윤곽빛: 그림 모양 그대로 옅은 금빛으로 칠한 판(한 번 만들어 둔다). 몸 뒤에 사방으로 조금씩 밀어 그리면 얇은 테두리가 된다(심사 6차: 회색 몹이 어두운 맵에 묻힘). */
  var rims=typeof WeakMap==='function'?new WeakMap():null;
  function rimOf(img){
    if(!rims)return null;var d=rims.get(img);if(d!==undefined)return d;
    try{d=offscreen(img.width,img.height);var q=d.getContext('2d');q.drawImage(img,0,0);q.globalCompositeOperation='source-in';if(Ink&&Ink.mono&&Ink.raw){Ink.raw(1);q.fillStyle='#f6efde';q.fillRect(0,0,d.width,d.height);Ink.raw(-1);}else{q.fillStyle='#ffe2b0';q.fillRect(0,0,d.width,d.height);}}catch(e){d=null;} // 먹 화면에서는 종이색 테(예전에는 색 바꾸기를 거쳐 짙은 먹 테가 되어 몹끼리 한 덩어리로 붙었다)
    rims.set(img,d);return d;
  }
  /* 잡몹도 그 부의 물감을 입는다(21차 심사 미술: 잡몹과 네모 조각과 붓 획이 모두 같은 회색이라 한 덩어리로 보였다). 떨어지는 조각은 흑백 돌로 남고 몹만 먹 위에 담채가 앉는다. 시트마다 한 번 굽는다 */
  var wears=typeof WeakMap==='function'?new WeakMap():null,mobWear=null;
  var MOB_AMBER={45:1,46:1}; // 46·47스테이지는 바닥도 몹도 보랏빛이라 묻혔다(1-2 28차 심사 조명). 등불의 호박빛을 입는다
  function wornBy(s){if(!s||lite||!Hue||!s.hue||!Ink||!Ink.mono||!Ink.raw||!Hue.ready()||!Hue.coat)return null;var k=Math.max(.6,Hue.strength(s)),dusk=MOB_AMBER[s.stageIndex],w=dusk?{deep:'#a8701c',pale:'#f4dfae'}:Hue.coat(s,Arcade.STAGES);return w?{k:k>.94?1:k,deep:w.deep,pale:w.pale}:null;} // 첫 구간부터 어느 정도는 입고 나온다. 안전한 자리의 비취색과 그 스테이지의 땅 빛은 피한다(Hue.coat)
  function fade0(hex,a){var v=parseInt(hex.slice(1),16);return 'rgba('+(v>>16)+','+((v>>8)&255)+','+(v&255)+','+a+')';}
  function wornArt(img,sheet,w){
    if(!wears)return null;var d=wears.get(img);if(d&&d.tone===w.deep)return d.cv;
    var cv=offscreen(img.width,img.height),q=cv.getContext('2d'),g,i;Ink.raw(1);
    var cw=sheet&&sheet.cw||img.width,ch=sheet&&sheet.ch||img.height,cx,cy,r,a;
    try{q.drawImage(img,0,0);q.globalCompositeOperation='color';q.globalAlpha=.3;q.fillStyle=w.deep;q.fillRect(0,0,cv.width,cv.height); // 몸은 먹으로 남고 물감은 한 점만 번진다(1-2 27차 심사 미술: 온몸을 한 색으로 칠해 장난감 같다)
      for(cy=0;cy<img.height-2;cy+=ch)for(cx=0;cx<img.width-2;cx+=cw)[[.44,.4,.3,1],[.62,.66,.2,.7]].forEach(function(b){a=cx+cw*b[0];i=cy+ch*b[1];r=ch*b[2];q.save();q.beginPath();q.rect(cx,cy,cw,ch);q.clip();
        q.globalCompositeOperation='color';q.globalAlpha=b[3];g=q.createRadialGradient(a,i,r*.1,a,i,r);g.addColorStop(0,w.deep);g.addColorStop(.6,fade0(w.deep,.72));g.addColorStop(1,fade0(w.deep,0));q.fillStyle=g;q.fillRect(cx,cy,cw,ch);
        q.globalCompositeOperation='soft-light';q.globalAlpha=b[3]*.8;g=q.createRadialGradient(a,i,r*.1,a,i,r);g.addColorStop(0,w.pale);g.addColorStop(.7,fade0(w.pale,.5));g.addColorStop(1,fade0(w.pale,0));q.fillStyle=g;q.fillRect(cx,cy,cw,ch);q.restore();});
      q.globalCompositeOperation='destination-in';q.globalAlpha=1;q.drawImage(img,0,0);}catch(e){cv=null;}
    Ink.raw(-1);wears.set(img,{tone:w.deep,cv:cv});return cv;
  }
  function drawArt(key,x,y,flashOn,fallbackColor,phase,motion,face,sizeKey,fit){
    var tall=fit||tallOf(sizeKey||key);
    if(motion&&images[key+'@'+motion])key=key+'@'+motion;
    var flip=face<0&&facesRight(key); // 옆모습 그림은 오른쪽을 본다. 왼쪽으로 갈 때만 뒤집는다.
    var img=images[key];
    if(!img){
      if(Ink&&Brush&&Brush.ready()){Brush.disc(ctx,x,y,tall*.3,{alpha:.42,seed:hash(key)%5,spin:visual*.25});return;} // 그림이 아직이면 먹 얼룩으로 뭉쳐 있다가 그림이 오면 모습을 갖춘다
      if(Ink){var ph=ctx.createRadialGradient(x,y,0,x,y,tall*.36);ph.addColorStop(0,'rgba(214,214,220,.5)');ph.addColorStop(.55,'rgba(214,214,220,.26)');ph.addColorStop(1,'rgba(214,214,220,0)');ctx.save();ctx.fillStyle=ph;ctx.fillRect(x-tall*.36,y-tall*.36,tall*.72,tall*.72);ctx.restore();return;} // 수묵: 그림을 받기 전에는 마름모 도형 대신 옅은 먹 안개
      ctx.save();ctx.globalAlpha*=flashOn?.9:.6;ctx.strokeStyle=fallbackColor||'#ffffff';ctx.fillStyle='rgba(10,8,20,.7)';ctx.lineWidth=2;
      var r=tall*.32;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.8,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.8,y);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();return;
    }
    // 화면 높이는 칸 높이 기준(시트 전체 너비가 아니라 칸 비율).
    var sheet=sheetOf(key,img),pose=sheet.poseFit;
    var height=tall*(pose?pose[0]:1),w=height*sheet.cw/sheet.ch;
    if(flip){ctx.save();ctx.translate(x,0);ctx.scale(-1,1);x=0;}
    if(pose){x+=tall*pose[1];y+=tall*pose[2];}
    var left=x-w/2,top=y-height/2,rim=sizeKey&&rimOf(img);
    if(rim){var keepA=ctx.globalAlpha,o=1.6;ctx.globalAlpha=keepA*.7;drawCell(key,rim,phase,false,left-o,top,w,height,sheet);drawCell(key,rim,phase,false,left+o,top,w,height,sheet);drawCell(key,rim,phase,false,left,top-o,w,height,sheet);drawCell(key,rim,phase,false,left,top+o,w,height,sheet);ctx.globalAlpha=keepA;}
    var worn=sizeKey&&mobWear?wornArt(img,sheet,mobWear):null;
    if(!worn||mobWear.k<1)drawCell(key,img,phase,false,left,top,w,height,sheet);
    if(worn){var wa=ctx.globalAlpha;ctx.globalAlpha=wa*mobWear.k;drawCell(key,worn,phase,false,left,top,w,height,sheet);ctx.globalAlpha=wa;}
    if(Ink&&Ink.mono){if(flashOn&&rim){var ga=ctx.globalAlpha;ctx.globalAlpha=ga*.62;drawCell(key,rim,phase,false,left,top,w,height,sheet);ctx.globalAlpha=ga;}} // 먹 화면: 더하기 합성이 곱하기로 바뀌어 맞을수록 더 검어졌다 → 종이색으로 번쩍인다
    else if(flashOn){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45;drawCell(key,img,phase,false,left,top,w,height,sheet);ctx.restore();}
    else if(sizeKey){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.24;drawCell(key,img,phase,false,left,top,w,height,sheet);ctx.restore();} // 잡몹은 원화가 어두워 한 번 더 옅게 덧그린다.
    if(flip)ctx.restore();
  }
  /* 움직임으로 동작을 고른다(시뮬은 건드리지 않는다). 방금 쏜 몹은 공격, 옆으로 가는 몹은 옆 걷기(스트립은 오른쪽을 본다), 그 밖에는 아래로 걷기. */
  var poses=typeof WeakMap==='function'?new WeakMap():null,bossPose={x:0,n:0,until:0,start:0,dir:0,actor:''};
  function poseOf(s,m){
    if(!poses)return null;var p=poses.get(m);
    if(!p){p={x:m.x,y:m.y,shots:m.shots|0,until:-1,dir:0,side:0};poses.set(m,p);}
    if((m.shots|0)>p.shots){p.shots=m.shots|0;p.until=s.tick+26;}
    var dx=m.x-p.x,dy=m.y-p.y;p.x=m.x;p.y=m.y;
    if(Math.abs(dx)>Math.abs(dy)*1.15&&Math.abs(dx)>.35){p.side=8;p.dir=dx<0?-1:1;}else if(p.side>0)p.side--;
    return p;
  }
  // Decorative strips (media/arcade-v43-fx/index.json) accompany visible cast beats.
  // Keep only the incoming/current form's art. The full-field signature has its own renderer and collision.
  var FX_DIR='media/arcade-v43-fx/',fxByBoss={},fxImages={},fxPending={},fxWanted='',casts=[];
  var CAST_GAP=150,castBeat=null; // 2.5 seconds between accents; sparse attacks keep their own spacing.
  /* 보스 레이저·문양 시트(드라이브 Bnn 레이저문양시트, tools/build-laser-sheets-v43.py): 켜진 레이저의 질감 띠, 스펠 시작 때 보스 뒤에 1초 비추는 문양, 섬광.
     계속 도는 고리·문양은 넣지 않는다(사용자 결정 11-14). 판정은 그대로(엔진 선분), 그림은 장식이다. */
  var LASER_DIR='media/arcade-v43-laser/',laserByBoss={},laserImages={},laserPending={},emblems=[];
  function loadLaserList(){
    if(!global.fetch)return;
    global.fetch(LASER_DIR+'index.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(d&&d.sheets)Object.keys(d.sheets).forEach(function(a){laserByBoss[a]=d.sheets[a];});
      if(fxWanted)wantLaser(fxWanted);
    },function(){});
  }
  function wantLaser(actor){
    var e=laserByBoss[actor],k;for(k in laserImages)if(!e||k!==e.file)delete laserImages[k];
    if(!e||laserImages[e.file]||laserPending[e.file])return;laserPending[e.file]=1;
    var im=new Image();im.onload=function(){inked(im,function(){laserPending[e.file]=0;if(laserByBoss[fxWanted]===e)laserImages[e.file]=im;});};im.onerror=function(){laserPending[e.file]=0;};im.src=LASER_DIR+e.file;
  }
  function laserSheet(s){var e=s&&s.boss&&laserByBoss[sheetWho(s)];return e&&laserImages[e.file]?{e:e,img:laserImages[e.file]}:null;}
  function loadFxList(){
    if(!global.fetch)return;
    global.fetch(FX_DIR+'index.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(d&&Array.isArray(d.effects))d.effects.forEach(function(e){(e.bosses||[]).forEach(function(b){fxByBoss[b]=e;});});
      if(fxWanted)wantFx(fxWanted);
    },function(){});
  }
  function wantFx(actor){
    fxWanted=actor;wantLaser(actor);
    var e=fxByBoss[actor],k;for(k in fxImages)if(!e||k!==e.file)delete fxImages[k];
    if(!e||fxImages[e.file]||fxPending[e.file])return;fxPending[e.file]=1;
    var im=new Image();im.onload=function(){inked(im,function(){fxPending[e.file]=0;if(fxByBoss[fxWanted]===e)fxImages[e.file]=im;});};im.onerror=function(){fxPending[e.file]=0;};im.src=FX_DIR+e.file;
  }
  // 초반 보스(1~6장)의 스펠 선언: 탄 난이도는 그대로 두고 눈에 닿지 않는 장식 입자만 나선으로 흩뿌려 화려하게 보인다(사용자 11-18 "초반보스도 화려하게, 난이도는 조절").
  var bloom=null;
  function inkBloom(s){var b=s.boss;if(!b.present||s.stageIndex>5)return;bloom={x:b.x,y:b.y,t:visual};}
  // 먹방울이 나선으로 번져 나갔다 옅어진다(source-over 담묵, 탄·불티와 달리 어둡고 느리다). 정식 시트가 오기 전 임시 코드 연출.
  function drawBloom(s){
    if(!bloom)return;var age=visual-bloom.t;if(age>1.4||!Ink){bloom=null;return;}
    if(Ink.raw)Ink.raw(1);ctx.save();ctx.globalCompositeOperation='source-over';var k,u=age/1.4,BF=global.HapilInkFx;
    if(BF&&BF.ready()){for(k=0;k<9;k++){var ba=k*2.399963+.4,bd=(14+age*(56+(k%4)*24)),bs=(58+(k%3)*22)*(.55+age*.8);BF.put(ctx,k%4===3?'splat':'smoke',bloom.x+Math.cos(ba)*bd,bloom.y+Math.sin(ba)*bd*.8,k%4===3?bs*.5:bs,{mid:true,rot:ba+age*(k%2?.7:-.7),flip:!!(k&1),alpha:.62*(1-u)*(1-u*.4)});}ctx.restore();if(Ink.raw)Ink.raw(-1);return;} // 먹 구름 원화가 있으면 그것으로 번진다
    for(k=0;k<20;k++){var a=k*2.399963+.4,d=(18+age*(70+(k%5)*20)),r=(7+(k%4)*3.5)*(.6+age*.9);ctx.globalAlpha=.34*(1-u)*(1-u*.4);ctx.fillStyle='rgb(26,22,18)';ctx.beginPath();ctx.arc(bloom.x+Math.cos(a)*d,bloom.y+Math.sin(a)*d*.85,r,0,TAU);ctx.fill();ctx.globalAlpha*=.5;ctx.beginPath();ctx.arc(bloom.x+Math.cos(a)*d*.7,bloom.y+Math.sin(a)*d*.6,r*.6,0,TAU);ctx.fill();}
    ctx.restore();if(Ink.raw)Ink.raw(-1);
  }
  // Detect a new shot near its emitter. Splinters, damage to the boss and shots
  // that just left the screen are not attack cues. Only scan on a candidate beat.
  function bossDischarged(s){
    var b=s.boss;
    for(var i=s.n-1;i>=0;i--){
      if(s.bage[i]<=1&&!s.bfragment[i]&&!s.bexit[i]&&Math.abs(s.bx[i]-b.x)<=82&&Math.abs(s.by[i]-b.y)<=80)return true;
    }
    return false;
  }
  function updateBossCast(s){
    var b=s.boss,seg=Arcade.SEGMENTS[s.seg];
    if(!castBeat||castBeat.run!==s||castBeat.seg!==s.seg){
      casts.length=emblems.length=0;
      castBeat={run:s,seg:s.seg,shots:s.enemyShotsBorn,last:-Infinity,count:0};
      if(seg&&seg.kind==='card')wantFx(sheetOwner(segKey(seg),seg.actor));
      else if(fxWanted)wantFx('');
    }
    var beat=castBeat,fired=s.enemyShotsBorn>beat.shots;beat.shots=s.enemyShotsBorn;
    if(s.stage!=='card'||!b.present||b.leaving||b.hp<=0||s.cardEnding||s.formHold>s.tick||s.special||
      (Phase2&&((Phase2.active&&Phase2.active(s))||(Phase2.holding&&Phase2.holding(s))))){
      casts.length=emblems.length=0;
      return;
    }
    if(!seg||seg.actor!==b.actor||s.tick-beat.last<CAST_GAP)return;
    var figure=s.events.indexOf('figure')>=0;
    var entry=fxByBoss[fxWanted],ready=entry&&fxImages[entry.file];
    if(!figure&&beat.count&&!ready)return;
    var warned=s.events.indexOf('laserWarn')>=0||s.events.indexOf('weaponWarn')>=0;
    if(!figure&&!warned&&!(fired&&!s.mobs.length&&bossDischarged(s)))return;
    // If the intro was skipped during download, wait for the next real attack after decoding.
    if(entry&&!ready&&fxPending[entry.file])return;
    castFx(s,!!seg.spell&&!beat.count);
    beat.last=s.tick;beat.count++;
  }
  function castFx(s,big){
    var b=s.boss,e=fxByBoss[fxWanted],sig=Arcade.SIGNATURES&&Arcade.SIGNATURES[b.actor];
    casts.length=0;
    casts.push({actor:b.actor,seg:s.seg,tick:s.tick,x:b.x,y:b.y,e:e&&fxImages[e.file]?e:null,big:big,color:COLORS[sig?sig.color:0]||'#ffffff'});
    var ls=big&&laserSheet(s);if(ls){emblems.length=0;emblems.push({actor:b.actor,seg:s.seg,tick:s.tick,x:b.x,y:b.y,img:ls.img,e:ls.e});}
  }
  // 스펠 시작: 보스 뒤에 그 보스의 문양이 1초 떠올랐다 걷히고, 섬광이 한 번 터진다.
  var EMBLEM_TIME=1,BURST_TIME=.32;
  function currentBossCast(s,c){
    return s.stage==='card'&&s.boss.present&&!s.boss.leaving&&s.seg===c.seg&&s.boss.actor===c.actor;
  }
  function castEnvelope(age,duration){
    var v=Math.min(1,Math.max(0,age/.09),Math.max(0,(duration-age)/.2));
    return v*v*(3-2*v);
  }
  function drawEmblems(s){
    drawBloom(s);
    if(!emblems.length)return;
    var m=emblems[0],b=s.boss,age=(s.tick-m.tick)/60;
    if(!currentBossCast(s,m)||age>=EMBLEM_TIME){emblems.length=0;return;}
    var k=age/EMBLEM_TIME,size=(compact?184:218)*(.94+.10*k);
    var a=castEnvelope(age,EMBLEM_TIME)*(1-.75*crowd),r=m.e.emblem,q=m.e.burst;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.62*a;
    ctx.drawImage(m.img,r[0],r[1],r[2],r[3],b.x-size/2,b.y-size/2,size,size);
    if(age<BURST_TIME){
      var kb=age/BURST_TIME,bs=size*(.38+kb*.46);
      ctx.globalAlpha=.42*a*(1-kb);ctx.drawImage(m.img,q[0],q[1],q[2],q[3],b.x-bs/2,b.y-bs/2,bs,bs);
    }
    ctx.restore();
  }
  // Brief source effects follow the actual volley. Feather tips, teeth and stitches are decorative and sit under the bullets.
  function drawCardCast(s){
    var c=s.skillCast;
    if(!c||s.stage!=='card'||c.seg!==s.seg||s.tick<c.start||s.tick>=c.until)return;
    var age=s.tick-c.start,t=age/(c.until-c.start),i,side;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    if(c.kind==='wings'){
      // White quills share their roots with the feather bullets that actually spawned on each wing.
      for(i=0;i<c.xs.length;i++){
        var x=c.xs[i],y=c.ys[i],wing=x<c.x?-1:1;
        var span=13+Math.abs(x-c.x)*.2,tipX=x+wing*span*(.25+.5*t),tipY=y+span*(1-t*.5);
        ctx.moveTo(x-wing*4,y-3);ctx.quadraticCurveTo(x+wing*2,y+span*.65,tipX,tipY);
        ctx.quadraticCurveTo(x+wing*6,y+3,x,y);ctx.closePath();
      }
      if(Ink)Ink.raw(1);
      ctx.fillStyle='#f5ead0';ctx.globalAlpha=.72*(1-t);ctx.fill();
      if(Ink)Ink.raw(-1);
      for(i=1;i<c.xs.length;i++){
        if((c.xs[i-1]-c.x)*(c.xs[i]-c.x)>0){ctx.moveTo(c.xs[i-1],c.ys[i-1]);ctx.lineTo(c.xs[i],c.ys[i]);}
      }
    }else if(c.kind==='stomach'){
      ctx.translate(c.x,c.y);ctx.rotate(c.angle);
      var spit=s.tick>=c.release;
      var pull=spit?0:1-age/(c.release-c.start);
      var burst=spit?(s.tick-c.release)/(c.until-c.release):0;
      var jaw=spit?11+18*burst:9+(c.radius-9)*pull,wide=spit?7+22*burst:9+21*pull;
      // Two toothed lips close on the incoming shot cluster, then spring open toward its locked target.
      for(side=-1;side<=1;side+=2){
        ctx.moveTo(-jaw*.8,side*wide*.35);
        ctx.quadraticCurveTo(-jaw*.25,side*wide*1.3,jaw*.6,side*wide*.86);
        ctx.lineTo(jaw*(spit?1.9:.85),side*wide*.48);
        for(i=0;i<3;i++){
          var tooth=(i-1)*jaw*.32;
          ctx.moveTo(tooth-jaw*.12,side*wide*.9);ctx.lineTo(tooth,side*wide*.55);ctx.lineTo(tooth+jaw*.12,side*wide*.9);
        }
      }
      if(spit){
        for(i=-1;i<=1;i++){
          ctx.moveTo(jaw+3,i*4);ctx.lineTo(jaw+14+burst*16,i*(7+4*burst));
        }
      }
    }else if(c.kind==='seam'){
      // Each alternating row pulls a short thread through the point where its own diagonal begins.
      side=c.slope>0?1:-1;
      for(i=0;i<c.xs.length;i++){
        var y0=c.y+15+t*10,x0=c.xs[i]+c.slope*(y0-c.y);
        ctx.moveTo(x0-side*9,y0-4);
        ctx.quadraticCurveTo(x0-side*6,y0+5,x0,y0+3);
        ctx.lineTo(x0+side*9,y0+12);
        ctx.moveTo(x0+side*3,y0+8);ctx.lineTo(x0-side*2,y0+12);
      }
    }
    var fading=c.kind==='stomach'?Math.min(1,(c.until-s.tick)/10):1-t;
    ctx.globalAlpha=.88*fading;
    if(Ink)Ink.raw(1);
    ctx.strokeStyle='#332b30';ctx.lineWidth=3.4;ctx.stroke();
    ctx.strokeStyle=c.kind==='wings'?'#fff3d9':c.kind==='stomach'?'#d1ae7f':'#e2d4bf';
    ctx.lineWidth=1.7;ctx.stroke();
    if(Ink)Ink.raw(-1);
    ctx.restore();
  }
  // The simulation fixes this cast's source and aim before releasing it. Keep the guide away from the HUD.
  function drawPatternCue(s){
    var c=s.patternCue;
    if(!c||s.stage!=='card'||c.seg!==s.seg||s.tick<c.start||s.tick>=c.until)return;
    var progress=(s.tick-c.start)/(c.until-c.start);
    var length=43+15*progress;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    if(c.kind==='goldrain'){
      // Mark each shaft at both ends of the field without painting over the intervening bullets.
      for(var i=0;i<c.xs.length;i++){
        var x=c.xs[i],top=c.y+8,tip=top+length;
        ctx.moveTo(x,top);ctx.lineTo(x,tip);ctx.moveTo(x-3,tip-5);ctx.lineTo(x,tip);ctx.lineTo(x+3,tip-5);
        ctx.moveTo(x-4,H-13);ctx.lineTo(x,H-7);ctx.lineTo(x+4,H-13);
      }
    }else{
      ctx.translate(c.x,c.y);ctx.rotate(c.angle);
      if(c.kind==='fibfan'){
        if(c.open){
          for(var side=-1;side<=1;side+=2){
            var a=side*c.gapAngle;
            ctx.moveTo(7*Math.cos(a),7*Math.sin(a));ctx.lineTo(length*Math.cos(a),length*Math.sin(a));
          }
        }else{
          ctx.moveTo(7,0);ctx.lineTo(length,0);ctx.moveTo(length-6,-3);ctx.lineTo(length,0);ctx.lineTo(length-6,3);
        }
      }else if(c.kind==='spiro'){
        var sweep=c.endAngle-c.angle;
        ctx.moveTo(7,0);ctx.lineTo(length,0);ctx.arc(0,0,length,0,sweep,sweep<0);
        // A tangential arrowhead shows which end of the stroke the sweep will reach.
        ctx.rotate(sweep);var dir=sweep<0?-1:1;
        ctx.moveTo(length-3,-6*dir);ctx.lineTo(length,0);ctx.lineTo(length+3,-6*dir);
      }else if(c.kind==='ripple'){
        var gap=c.gapAngle,r=length*.68;
        ctx.arc(0,0,r,gap,TAU-gap);
        for(var edge=-1;edge<=1;edge+=2){
          var angle=edge*gap;
          ctx.moveTo(r*Math.cos(angle),r*Math.sin(angle));ctx.lineTo((r+6)*Math.cos(angle),(r+6)*Math.sin(angle));
        }
      }
    }
    ctx.globalAlpha=.78+.18*progress;ctx.strokeStyle='#22202c';ctx.lineWidth=3.8;ctx.stroke();
    ctx.strokeStyle='#c9406e';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  function drawSkillFx(s){
    bossDraw.castAlpha=0;var wrapped=0;
    for(var i=casts.length-1;i>=0;i--){
      var c=casts[i],age=(s.tick-c.tick)/60,e=c.e,duration=e?e.frames/e.fps:.42;
      if(!currentBossCast(s,c)||age<0||age>=duration){casts.splice(i,1);continue;}
      var envelope=castEnvelope(age,duration)*(1-.38*crowd);
      if(!e){
        // A short pair of strokes marks the release even if the illustration is unavailable.
        var travel=age/duration;
        ctx.save();ctx.globalAlpha=envelope*.52;ctx.lineCap='round';ctx.strokeStyle=c.color;
        ctx.lineWidth=2.8*(1-travel)+.8;ctx.beginPath();
        for(var side=-1;side<=1;side+=2){
          var ox=c.x+side*(14+travel*20),oy=c.y+24+travel*12;
          ctx.moveTo(ox-side*6,oy+4);ctx.quadraticCurveTo(ox,oy+3,ox+side*8,oy-7);
        }
        ctx.stroke();ctx.restore();continue;
      }
      var img=fxImages[e.file];if(!img)continue;
      var progress=age/duration,frameTime=age*e.fps,frame=Math.min(e.frames-1,Math.floor(frameTime));
      var cw=e.cell[0],ch=e.cell[1],span=compact?150:174;
      var sc=span*(s.boss.mid?.86:1)*(c.big?1.08:1)/Math.max(cw,ch);
      var ax=c.x,ay=c.y;
      if(e.placement==='caster'){
        // A dome or brand stays on the actor. Align the cell's middle while respecting its authored pivot.
        ax=s.boss.x;ay=s.boss.y+(e.pivot[1]-ch*.5)*sc;
      }else if(e.placement==='release'){
        // Released crests leave the muzzle and keep moving even if the boss changes direction.
        ay+=18+(1-(1-progress)*(1-progress))*46;
      }else{
        // Impacts stay planted near the caster's feet, including on Balrog's larger silhouette.
        ay+=Math.min(128,Math.max(34,tallOf(bossKey(s),s.boss.mid)*.49));
      }
      var x=ax-e.pivot[0]*sc,y=ay-e.pivot[1]*sc,w=cw*sc,h=ch*sc;
      var distance=s.player?Math.hypot(s.player.x-(x+w/2),s.player.y-(y+h/2)):Infinity;
      var nearby=Math.max(0,Math.min(1,(span*.65-distance)/(span*.45)));
      var dim=e.blend==='lighter'&&paleOf(themeColor(s))?SKILL_FX_BRIGHT:1;
      var opacity=.84*envelope*dim*(1-.42*nearby);
      bossDraw.castAlpha=opacity;if(e.placement!=='release')wrapped=Math.max(wrapped,opacity);
      ctx.save();ctx.globalCompositeOperation=e.blend==='lighter'?'lighter':'source-over';
      // Two eight-cell sheets have a hard silhouette change between the fourth and fifth drawings.
      var mix=!lite&&frame===e.softCutAfter?Math.max(0,(frameTime-frame-.5)*2):0;
      ctx.globalAlpha=opacity*(1-mix);
      ctx.drawImage(img,frame*cw,0,cw,ch,x,y,w,h);
      if(mix>0){ctx.globalAlpha=opacity*mix;ctx.drawImage(img,(frame+1)*cw,0,cw,ch,x,y,w,h);}
      ctx.restore();
    }
    if(wrapped>.06)drawBossAbove(s,Math.min(1,1.35*wrapped)); // 몸은 그림만큼이 아니라 온전히 앞에 선다: .65 로 얹으니 공격할 때마다 몸이 잿빛으로 바랬다(1-2 19차 심사 미술)
    // 몸을 감싸거나 발치에서 솟는 그림(얼음, 돔)은 보스 뒤에서 솟는다: 얼굴과 몸을 가리지 않는다
  }
  /* 보스 피격·쓰러짐. manifest에 @hit·@death 스트립이 있으면 그 그림을, 없으면 같은 그림을 코드로 젖히고 무너뜨린다. */
  var recoil={start:-99,actor:''},fall=null,FALL_TICKS=72,FALL_HOLD=.6;
  /* 명중 불꽃: 맞은 자리에서 흰·테마색 작은 조각이 위로 튄다(아래에서 쏘므로). */
  /* 명중 섬광: 주인공 탄이 몹에 맞은 자리에 흰 심·주황 테의 작은 별빛이 2~3틱 번쩍인다(심사 6차: 타격감). */
  var flashes=[];
  function impactFlash(x,y){if(flashes.length<24)flashes.push({x:x+(Math.random()-.5)*8,y:y,t:0});}
  function drawFlashes(){if(!flashes.length)return;if(Ink&&HeroFx&&global.HapilInkFx&&global.HapilInkFx.ready()){flashes.length=0;return;}/* 수묵: 맞은 자리는 먹 튐 그림(hero-memory drawHits)이 그린다. 열십자 섬광은 쓰지 않는다 */ctx.save();ctx.globalCompositeOperation='lighter';
    for(var i=flashes.length-1;i>=0;i--){var f=flashes[i],k=1-f.t/4,r=5+f.t*3;ctx.globalAlpha=.9*k;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(f.x,f.y,2.6*k+1,0,TAU);ctx.fill();
      ctx.strokeStyle='#ffb04a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(f.x-r,f.y);ctx.lineTo(f.x+r,f.y);ctx.moveTo(f.x,f.y-r);ctx.lineTo(f.x,f.y+r);ctx.stroke();
      if(!Ink){ctx.beginPath();ctx.arc(f.x,f.y,r*.7,0,TAU);ctx.stroke();}if(++f.t>3)flashes.splice(i,1);} // 수묵: 감싸는 원은 그리지 않는다(사용자 11-15)
    ctx.restore();}
  function hitSpark(x,y,color,n){for(var q=0;q<n;q++){var a=-Math.PI/2+(Math.random()-.5)*2.2,v=1.6+Math.random()*2.2;addParticle(x+(Math.random()-.5)*10,y,Math.cos(a)*v,Math.sin(a)*v,9+(q%3)*3,q%2?'#ffffff':color,2.5);}}
  var hitShow={actor:'',start:-999},HIT_SHOW_GAP=66;
  function recoilOf(s,b){ // 연사로 매 틱 맞으므로 18틱에 한 번만 크게 젖힌다(아래에서 쏘니 위·옆으로 젖혀진다)
    if(recoil.actor!==b.actor){recoil.actor=b.actor;recoil.start=-99;}
    if(s.tick-b.hitTick<2&&s.tick-recoil.start>=18){recoil.start=s.tick;hitSpark(b.x,b.y+30,themeColor(s),7);}
    var k=(s.tick-recoil.start)/14;if(k<0||k>=1)return null;
    var e=Math.sin(k*Math.PI)*(1-k*.4),side=(recoil.start>>1)%2?1:-1;
    return {dy:-7*e,tilt:.1*e*side,sx:1+.05*e,sy:1-.08*e};
  }
  /* 한지에 번진 먹 얼룩 한 장(보스 사망용): 고르지 않은 담묵 덩이 여럿이 겹친 부드러운 번짐. 둘레는 선 없이 옅어진다 */
  var stainSprite=null;
  function buildStain(seed){var S=128,d=offscreen(S*1.45,S),q=d.getContext('2d'),sd=seed,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},i,j;
    if(Ink)Ink.raw(1);q.translate(S*.725,S*.43);q.scale(1.45*.74,.74); // 줄여 그린다: 덩이가 판 끝에 닿아 오른쪽과 아래가 자로 자른 듯 끊겼다(1-3)
    for(i=0;i<6;i++){var a=rn()*TAU,dd=rn()*S*.16,r=S*(.12+rn()*.13),x=Math.cos(a)*dd,y=Math.sin(a)*dd*.8+(i>3?S*.12:0),pts=[];
      for(j=0;j<22;j++){var t=TAU*j/22;pts.push(r*(.72+.28*Math.sin(t*3+i)+.12*Math.sin(t*7+i*2)+.16*(rn()-.5)));}
      var g=q.createRadialGradient(x,y,0,x,y,r*1.15);g.addColorStop(0,'rgba(58,48,40,.16)');g.addColorStop(.7,'rgba(52,43,36,.24)');g.addColorStop(.9,'rgba(40,33,28,.42)');g.addColorStop(1,'rgba(40,33,28,0)'); // 물자국: 속은 옅고 가장자리에 먹이 고인다
      q.fillStyle=g;q.beginPath();for(j=0;j<22;j++){var tt=TAU*j/22;q[j?'lineTo':'moveTo'](x+Math.cos(tt)*pts[j],y+Math.sin(tt)*pts[j]);}q.closePath();q.fill();}
    for(i=0;i<3;i++){var dx=(rn()-.5)*S*.4,len=S*(.14+rn()*.18);q.strokeStyle='rgba(44,36,30,.28)';q.lineCap='round';q.lineWidth=2+rn()*3;q.beginPath();q.moveTo(dx,S*.08);q.quadraticCurveTo(dx+(rn()-.5)*6,S*.08+len*.6,dx+(rn()-.5)*4,S*.08+len);q.stroke();} // 아래로 흘러내린 먹 줄기
    if(Ink)Ink.raw(-1);return d;}
  function needStains(){if(!stainSprite)stainSprite=[buildStain(7),buildStain(41),buildStain(93)];}
  /* 수묵화풍 보스 사망(사용자 11-16 "보스 사망연출도 수묵화풍으로"): 몸이 먹빛으로 짙어지고(먹이 배어든다), 아래부터 번진 먹 가장자리로 지워지며
     구름과 한지 속으로 스민다. 그 자리에는 먹 번짐이 한지에 퍼졌다가 옅어지고, 몸에서 떨어진 먹 조각이 바람에 흩어진다. 십자가·감싸는 원·인주색은 쓰지 않는다. */
  function inkFall(s,k){
    var tall=fall.height,x=fall.x,y=fall.y,sd=((x*31+y*17)|0)>>>0,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},i,a,r,j;
    var sm=function(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);},bloom=sm(0,.55,k),fade=Math.pow(1-sm(.35,1,k),1.2);
    // 1) 한지에 퍼지는 먹 번짐: 고르지 않은 둘레의 담묵 덩이 셋이 몸 뒤에서 번져 나갔다가 옅어진다(고리 아님, 채운 번짐)
    needStains();
    var sa=sm(.12,.5,k)*Math.pow(1-sm(.55,1,k),1.1),ss=(fall.actor.length*7)%3;
    for(j=0;j<2;j++){var sp=stainSprite[(ss+j)%3],cx=x+(rn()-.5)*tall*.3,cy=y+tall*(.2+.1*rn()),R=tall*(.42+.2*j+.35*bloom)*(.85+.25*rn()),rot=(rn()-.5)*.5;
      ctx.save();ctx.globalAlpha=Math.min(1,(1-.25*j)*sa*1.1);ctx.translate(cx,cy);ctx.rotate(rot);ctx.drawImage(sp,-R*1.45/2*1.0,-R*.45,R*1.45,R);ctx.restore();} // 가로로 넓고 아래로 처진 번짐, 보스마다 다른 얼룩
    ctx.globalAlpha=1;
    if(images[fall.actor+'@death']){ // 드라이브에서 받은 쓰러짐 시트가 있으면 먹 녹임 대신 그 그림을 한 번 재생(그림이 스스로 재로 스러진다)
      deathProg=k;try{drawArt(fall.actor,x,y,false,themeColor(s),0,'death',fall.dir,null,fall.height);}finally{deathProg=-1;}
      if(Ink.footCloud&&k<.95){ctx.save();ctx.globalAlpha=1-sm(.35,.95,k);Ink.footCloud(ctx,x,y+tall*.12,tall*(1+.25*k),visual);ctx.restore();ctx.globalAlpha=1;}
      return true;}
    // 2) 몸: 따로 그린 판에서 먹빛으로 물들이고, 아래부터 위로 녹여 지운다. 몸 곳곳에도 먹이 번져 구멍이 난다.
    var main=meltBegin(x,y,tall);if(!main)return false;
    var slump=sm(0,.6,k);ctx.save();ctx.translate(x+Math.sin(s.tick*.9)*3*(1-slump),y+tall*.12*slump);ctx.rotate(fall.dir*.18*slump);ctx.scale(1+.06*slump,1-.12*slump);
    drawArt(fall.actor,0,0,false,themeColor(s),0,images[fall.actor+'@death']?'death':'',fall.dir,null,fall.height);ctx.restore();
    Ink.raw(1);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.88*sm(0,.3,k);ctx.fillStyle='rgba(28,24,22,1)';ctx.fillRect(0,0,meltBox.w,meltBox.h);ctx.restore();Ink.raw(-1); // 먹이 배어든다
    var up=sm(.2,.9,k);Ink.melt(ctx,x,y+tall*.15-tall*1.35*up,tall,visual); // 아래부터 스며 사라진다
    ctx.save();ctx.globalCompositeOperation='destination-out';var holes=sm(.3,1,k);
    for(j=0;j<14;j++){var hx=x+(rn()-.5)*tall*.9,hy=y+(rn()-.55)*tall*.9,hr=tall*(.03+.12*rn())*holes*(1+rn()),hg;if(hr<.5)continue;hg=ctx.createRadialGradient(hx,hy,0,hx,hy,hr);hg.addColorStop(0,'rgba(0,0,0,1)');hg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=hg;ctx.fillRect(hx-hr,hy-hr,hr*2,hr*2);}
    ctx.restore();var l=ctx;ctx=main;
    laySplit(meltLayer,boxOf(),null,1);
    // 3) 흩어지는 먹 조각: 몸에서 떨어진 붓 자국이 위·옆으로 바람에 날리며 옅어진다
    Ink.raw(1);ctx.save();ctx.lineCap='round';for(j=0;j<26;j++){var t0=rn()*.45,f=(k-t0)/(1-t0);if(f<=0)continue;var px=x+(rn()-.5)*tall*.7,py=y+(rn()-.3)*tall*.7,dx=(rn()-.35)*tall*.9,dy=-(.3+rn())*tall*.6,qx=px+dx*f+Math.sin(f*5+j)*6,qy=py+dy*f,len=(3+rn()*7)*(1-f*.5),ang=Math.atan2(dy,dx);
      ctx.globalAlpha=Math.max(0,(1-f))*.75;ctx.strokeStyle=j%4?'#2a2522':'#5a524b';ctx.lineWidth=Math.max(.6,(1.2+rn()*2.4)*(1-f));ctx.beginPath();ctx.moveTo(qx-Math.cos(ang)*len,qy-Math.sin(ang)*len);ctx.quadraticCurveTo(qx,qy+2,qx+Math.cos(ang)*len*.4,qy+Math.sin(ang)*len*.4);ctx.stroke();}
    ctx.restore();Ink.raw(-1);ctx.globalAlpha=1;
    // 4) 발치 구름도 함께 흩어진다
    if(Ink.footCloud&&k<.95){ctx.save();ctx.globalAlpha=1-sm(.35,.95,k);Ink.footCloud(ctx,x,y+tall*.12*slump,tall*(1+.25*k),visual);ctx.restore();ctx.globalAlpha=1;}
    return true;
  }
  /* 맞은 자리의 먹 튐(12-24): 곧은 선 열한 개 대신 영웅 뒤에서 바깥으로 터지는 붓 튐. 감싸는 고리가 아니라 가운데에서 뻗고, 영웅은 그 위에 그려 어디 있는지 놓치지 않는다.
     인주는 바깥에 옅게, 가운데는 먹으로 눌러 피가 아니라 도장밥이 튄 자국으로 읽히게 한다. 그림을 아직 못 받았으면 피격 테두리(draw)가 예전 획을 그린다. */
  function splashReady(){var K=global.HapilInkFx;return !!(K&&K.ready());}
  function hurtSplash(r){
    if(!r||!splashReady())return;var K=global.HapilInkFx,t=Math.min(1,(r.r-8)/82),out=1-Math.pow(1-t,2.6),size=44+92*out,fade=1-t*t*t;
    if(Ink&&Ink.raw)Ink.raw(1);ctx.save();ctx.globalAlpha=1;
    K.put(ctx,'burst',r.x,r.y,size,{tone:VERMILION,rot:r.turn,alpha:.62*fade});
    K.put(ctx,'burst',r.x,r.y,size*.52,{rot:r.turn+2.2,flip:true,alpha:.6*fade});
    ctx.restore();ctx.globalAlpha=1;if(Ink&&Ink.raw)Ink.raw(-1);
  }
  /* 맞은 순간의 한 박자(12-25): 멈춤 표(Impact)가 시간을 세운 동안 둘레가 먹빛으로 조여들고, 맞은 쪽 반대편으로 인주 붓 다발이 터져 나가며 영웅이 밀려난다. 어디서 맞았는지가 한눈에 들어오고, 시간이 다시 흐르기 전에 걷혀 탄을 가리지 않는다.
     영웅은 이 동안 옅어지지 않고 맨 위에 온전히 서고, 판정점은 밀려나지 않은 제자리에 그린다. 그림이 아직 없으면 예전 표시(hurtSplash·테두리)만 남는다. */
  var HURT_BEAT=.34,HURT_HOLD=.13,HURT_DARK=.68,hurtShade=null;
  function drawHurtBeat(s,dt){
    var K=global.HapilInkFx,p=s.player,age=(1-hurtBeat)*HURT_BEAT,k=age<HURT_HOLD?1:Math.max(0,1-(age-HURT_HOLD)/(HURT_BEAT-HURT_HOLD)),left=Math.max(0,hurtBeat-Math.min(.05,dt)/HURT_BEAT);
    if(!Ink||!Ink.raw||!K||!K.finishReady||!K.finishReady()){hurtBeat=left;return;}hurtDark=left>0?k:0;
    var grow=1-Math.pow(1-Math.min(1,age/.09),3),r=hurtRing,turn=r?r.turn:.6,dx=r?r.dx:0,dy=r?r.dy:0,lean=Math.atan2(dy,dx)+Math.PI/2,dry=Math.max(0,(age-.07)/.2);
    ctx.save();ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);ctx.globalAlpha=1;Ink.raw(1);
    // 어둠은 작은 판(88×152)에 그려 늘린다: 영웅 둘레는 비우고, 여백이 있는 휴대폰에서는 위아래 끝으로 갈수록 한지에 스며 옅어진다
    var c=hurtShade||(hurtShade=offscreen(88,152)),q=c.getContext('2d');
    q.setTransform(.2,0,0,.2,8,12);q.globalCompositeOperation='source-over';q.clearRect(-40,-60,W+80,H+120);q.fillStyle=spotShade(q,p.x,p.y);q.fillRect(-40,-60,W+80,H+120);
    ctx.globalAlpha=k;ctx.drawImage(c,-40,-60,W+80,H+120);ctx.globalAlpha=1;cover(spotShade(ctx,p.x,p.y),k);
    var spray=function(g){K.splash(g,p.x+dx*4,p.y-4+dy*4,150+84*grow,{tone:VERMILION,rot:lean,alpha:.96*k,dry:dry}); // 탄이 뚫고 나간 쪽으로 길게
      K.bloom(g,p.x-dx*5,p.y-4-dy*5,92+54*grow,{tone:VERMILION,rot:turn,alpha:.9*k,dry:dry});};
    spray(ctx);if(aroundOn&&p.y>H-190)aroundOver.push([null,1,function(g){spray(g);}]); // 판 아래 여백까지 튄다: 판 끝에서 일자로 잘렸다(1-1 9차 심사)
    Ink.raw(-1);drawPlayer(s);drawHitbox(s);ctx.restore();ctx.globalAlpha=1;hurtBeat=left;
  }
  // 맞고 밀려난 거리(판 px). 그림만 밀리고 판정점과 탄 계산은 제자리다
  function hurtPush(){var age=(1-hurtBeat)*HURT_BEAT,v=1-age/.26;return hurtBeat>0&&hurtRing&&v>0?8*v*v*Math.min(1,age/.03+.4):0;}
  /* 필살기 마지막 한 방이 꽂힌 순간(12-25 심사 "맞힌 느낌이 없다"): 판이 과녁에서부터 한지 빛으로 번쩍 비고, 보스는 먹 그림자가 되어 밀려난다.
     밝아지는 것은 내가 때린 순간이다(맞은 순간은 어두워진다). 화면 흔들림을 껐으면 번쩍이지 않고 몸만 짙어진다. */
  var BLOW_HOLD=.1,BLOW_FADE=.34;
  function strikeHome(s){var b=s.boss,p=s.player,on=b&&b.present,x=on?b.x:W/2,y=on?b.y:H*.36,dx=x-p.x,dy=y-p.y,d=Math.max(1,Math.sqrt(dx*dx+dy*dy));if(Ink&&finaleReady())blow={t:0,x:x,y:y,dx:dx/d,dy:dy/d,quiet:calmMotion||!settings.screenShake};if(on)joltBoss(dx/d,dy/d,17,(dx<0?-1:1)*.13,.62);}
  /* 한 페이즈가 깨지는 순간(1-1 7차 심사: 페이즈가 바뀌어도 아무 일이 없었다): 필살의 절정과 같은 종이와 먹선 한 컷에 보스가 먹 그림자로 굳고, 등 뒤로 큰 먹이 터져 바닥에 얼룩으로 남는다. 탄과 하트는 이 위에 그대로 보인다 */
  function breakPhase(b){
    if(!Ink||lite||calmMotion||!settings.screenShake||!finaleReady())return;phaseCut={x:b.x,y:b.y,t:0,turn:hash01(b.x*.13+b.y*.07+visual)*TAU};flash=.25;shock=null;shake=9;joltBoss(0,-1,17,(b.x<W/2?1:-1)*.2,1.25);
    if(inkFlows()){Living.splash(b.x,b.y+10,62,2.6,1100,visual*5);Living.splash(b.x-46,b.y+46,26,1.7,620,visual*3+1);Living.splash(b.x+52,b.y+30,30,1.7,620,visual*3+2);}
  }
  /* 페이즈가 깨진 자리는 바로 지워지지 않는다(1-2 19차 심사 VFX "단계 깨짐이 0.2초 만에 평상시로 돌아간다"): 번쩍임이 걷힌 뒤에도 터진 먹이 바닥에 스며 1.5초쯤 마르며 옅어진다.
     몹과 탄 아래, 바닥에만 깔린다 */
  var PHASE_STAIN=1.7;
  function phaseStain(c){
    var K=global.HapilInkFx,u=Math.min(1,c.t/PHASE_STAIN),a=Math.min(1,c.t/.08)*Math.pow(1-u,1.1),z=1+.12*(1-Math.pow(1-u,3));if(!K||!K.finishReady||!K.finishReady()||!(a>.01))return;
    function lay(g){K.bloom(g,c.x,c.y+8,430*z,{rot:c.turn,dry:.15+.75*u,alpha:.62*a});K.clump(g,c.x+10,c.y+30,330*z,{rot:c.turn+2.3,flip:true,dry:.1+.8*u,alpha:.56*a});}
    ctx.save();if(Ink.raw)Ink.raw(1);lay(ctx);if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;if(aroundOn&&c.y<260)aroundOver.push([null,1,function(g){if(Ink.raw)Ink.raw(1);lay(g);if(Ink.raw)Ink.raw(-1);}]);
  }
  function burstPhase(g,c){var K=global.HapilInkFx,u=c.t,grow=1-Math.pow(1-Math.min(1,u/.16),3),dry=Math.max(0,(u-.12)/.22),out=1-Math.max(0,(u-.2)/(CLIMAX_HOLD+CLIMAX_FADE-.2));if(!K||!(out>.01))return;g.save();g.globalAlpha=1;
    var lit=1-Math.max(0,Math.min(1,(u-CLIMAX_HOLD)/.12)); // 탁본 한 컷 동안은 종이빛, 판이 걷히면 먹으로 바뀌어 바닥의 얼룩으로 이어진다
    K.bloom(g,c.x,c.y,210+230*grow+60*u,{rot:c.turn,dry:dry,alpha:out*(1-lit)});K.bloom(g,c.x,c.y,150+150*grow,{rot:c.turn+1.9,flip:true,dry:dry,alpha:out*(1-lit)});
    if(lit>0){K.bloom(g,c.x,c.y,210+230*grow+60*u,{rot:c.turn,tone:RUB[0],alpha:out*lit*.7});K.bloom(g,c.x,c.y,150+150*grow,{rot:c.turn+1.9,flip:true,tone:RUB[1],alpha:out*lit});}g.restore();}
  var RUB=['#b9ae9c','#f2e8d4']; // 탁본: 먹 바탕에 종이빛으로 뜬 그림
  function blowLevel(){return blow?blow.t<BLOW_HOLD?1:Math.pow(Math.max(0,1-(blow.t-BLOW_HOLD)/BLOW_FADE),1.5):0;}
  function drawBlow(elapsed){
    if(jolt){if(mode==='playing')jolt.t+=Math.min(.05,elapsed);if(jolt.t>=jolt.life)jolt=null;}
    if(phaseCut){if(mode==='playing')phaseCut.t+=Math.min(.05,elapsed);if(phaseCut.t>PHASE_STAIN)phaseCut=null;}
    if(!blow)return;var k=blowLevel(),g;if(mode==='playing')blow.t+=Math.min(.05,elapsed);if(blow.t>BLOW_HOLD+BLOW_FADE)blow=null;if(!blow||blow.quiet||!(k>.01))return;
    Ink.raw(1);ctx.save();ctx.globalAlpha=k;g=ctx.createRadialGradient(blow.x,blow.y,10,blow.x,blow.y,H*.8);g.addColorStop(0,'rgba(242,233,214,.94)');g.addColorStop(.3,'rgba(242,233,214,.74)');g.addColorStop(1,'rgba(242,233,214,.4)');ctx.fillStyle=g;ctx.fillRect(-24,-24,W+48,H+48);ctx.restore();Ink.raw(-1);cover(g,k);
  }
  /* 보스 몸이 받는 충격(1-1 11차 심사 "필살을 맞아도, 단계가 깨져도 보스가 꿈쩍하지 않는다"): 한 번에 밀리며 젖혀졌다가 반대로 조금 넘어갔다 제자리로 온다.
     그림만 움직이고 판정점은 제자리다. rise 는 밀리는 대신 몸을 부풀려 일어서는 몸짓(마지막 공격의 박자마다) */
  var jolt=null;
  function joltBoss(dx,dy,amp,tilt,life,rise){if(!Ink||lite||calmMotion||jolt&&jolt.amp*(1-jolt.t/jolt.life)>amp)return;jolt={t:0,dx:dx,dy:dy,amp:amp,tilt:tilt,life:life,rise:rise||0};}
  function joltNow(){if(!jolt)return null;var v=jolt.t/jolt.life,e=v>=1?0:v<.1?Math.sin(v/.1*Math.PI/2):Math.exp(-3.2*(v-.1))*Math.cos((v-.1)*5.2)*(1-v*.35),hum=jolt.rise||v>.3?0:Math.sin(jolt.t*150)*1.6;
    return {x:jolt.dx*(jolt.amp*e+hum),y:jolt.dy*(jolt.amp*e+hum),tilt:jolt.tilt*e,sx:1+(jolt.rise?jolt.rise*.7:.05)*e,sy:1+(jolt.rise||-.07)*e};}
  function inkBody(){var a=Math.min(1,blowLevel()*1.3)*.88;if(!(a>.02))return;Ink.raw(1);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=a;ctx.fillStyle='#17130f';ctx.fillRect(0,0,meltBox.w,meltBox.h);ctx.restore();Ink.raw(-1);} // 보스를 따로 그린 층 위에서만 부른다
  /* 보스의 마지막 순간(12-25, src/ink-finale-v43.js): 멈춘 한 장 → 먹 불꽃 넷 → 큰 먹 불꽃. 여기서는 몸 그림만 맡는다. */
  function finaleReady(){return !!(Finale&&Ink&&Ink.melt&&global.HapilInkFx&&global.HapilInkFx.finishReady()&&!turbo&&!rushStage);}
  function boxOf(){var T=ctx.getTransform();return {x:(meltBox.x-T.e)/T.a,y:(meltBox.y-T.f)/T.d,w:meltBox.w,h:meltBox.h,z:T.a};} // 층의 자리를 판 좌표로
  // 층 그림을 제자리에 놓는다. cut 이 있으면 붓 획의 양쪽으로 나눠 저마다 옮기고 돌린다(Finale.cut)
  function laySplit(im,b,cut,alpha){
    ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='source-over';
    if(!cut)ctx.drawImage(im,0,0,b.w,b.h,b.x,b.y,b.w/b.z,b.h/b.z);
    else for(var side=-1;side<2;side+=2){
      var p=side<0?cut.a:cut.b,ux=cut.ux*900,uy=cut.uy*900,nx=-uy*side,ny=ux*side;
      ctx.save();ctx.translate(cut.cx+p.x,cut.cy+p.y);ctx.rotate(p.turn);ctx.beginPath();ctx.moveTo(-ux,-uy);ctx.lineTo(ux,uy);ctx.lineTo(ux+nx,uy+ny);ctx.lineTo(nx-ux,ny-uy);ctx.closePath();ctx.clip();
      ctx.drawImage(im,0,0,b.w,b.h,b.x-cut.cx,b.y-cut.cy,b.w/b.z,b.h/b.z);ctx.restore();}
    ctx.restore();ctx.globalAlpha=1;
  }
  /* 멈춘 한 장에 세울 먹 그림자: 몸을 먹으로 채우고 한지 테를 둘러 한 번만 굽는다. 구름에 녹이지 않은 온몸이고, 반투명한 옷자락과 빛무리는 알파를 세워 또렷한 윤곽으로 만든다.
     그림에서 가장 밝은 12% 는 목판에 새긴 자국처럼 한지 빛으로 남겨, 넓은 몸도 먹 덩어리가 아니라 그 보스로 읽히게 한다. */
  function bakeShade(s){
    var main=meltBegin(fall.x,fall.y,fall.height);if(!main)return null;
    deathProg=0;try{drawArt(fall.actor,fall.x,fall.y,false,themeColor(s),0,images[fall.actor+'@death']?'death':'',fall.dir,null,fall.height);}finally{deathProg=-1;}
    ctx=main;var b=boxOf(),r=Math.max(1.5,1.5*b.z),im=offscreen(b.w,b.h),g=im.getContext('2d'),d,p,i;
    Ink.raw(1);try{
      g.drawImage(meltLayer,0,0,b.w,b.h,0,0,b.w,b.h);
      try{
        d=g.getImageData(0,0,b.w,b.h);p=d.data;var bins=new Uint32Array(256),solid=0,top=255,left,lum,cut;
        for(i=0;i<p.length;i+=4){if(p[i+3]<70){p[i+3]=0;continue;}p[i+3]=p[i+3]>150?255:(p[i+3]-70)*3.2;bins[p[i]*77+p[i+1]*151+p[i+2]*28>>8]++;solid++;}
        for(left=solid*.12;top>40&&left>0;top--)left-=bins[top];
        for(i=0;i<p.length;i+=4){if(!p[i+3])continue;lum=p[i]*77+p[i+1]*151+p[i+2]*28>>8;cut=lum<=top?0:Math.min(.8,(lum-top)/26);p[i]=23+cut*214;p[i+1]=19+cut*204;p[i+2]=15+cut*181;}
        g.putImageData(d,0,0);
      }catch(e){}
      var pale=offscreen(b.w,b.h),dark=offscreen(b.w,b.h),q=pale.getContext('2d');dark.getContext('2d').drawImage(im,0,0);
      q.drawImage(im,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fbf6e8';q.fillRect(0,0,b.w,b.h);
      g.clearRect(0,0,b.w,b.h);for(i=0;i<12;i++)g.drawImage(pale,Math.cos(TAU*i/12)*r,Math.sin(TAU*i/12)*r);g.drawImage(dark,0,0);dropCanvas(pale);dropCanvas(dark);
    }finally{Ink.raw(-1);}
    b.im=im;return b;
  }
  function drawFinaleStill(s){
    if(!fall||!fall.finale||!Finale.stillOn())return;
    var lent=lendFall();try{if(fall.shade===undefined)fall.shade=bakeShade(s);}finally{returnFall(lent);}
    ctx.save();ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);
    if(Finale.still(ctx,W,H,'#f2e9d6',function(a){if(fall.shade)laySplit(fall.shade.im,fall.shade,Finale.cut(),a);})){drawPlayer(s);drawHitbox(s);}
    ctx.restore();ctx.globalAlpha=1;
  }
  /* 벤 몸: 멈춘 한 장에 세운 먹 그림자가 끝까지 두 쪽으로 남는다(원래 색 그림으로 되돌아오면 벤 일이 없던 일이 된다). 작은 불꽃이 터진 자리마다 뜯겨 나가고, 큰 불꽃 뒤에서 사라진다. 바닥에는 먹 얼룩이 잠깐 남는다 */
  function drawFinaleBody(){
    var tall=fall.height,wet=Finale.stain(),a=Finale.body(),sh=fall.shade,i,b;
    if(wet>0){needStains();ctx.save();i=tall*(.62+.3*wet);ctx.globalAlpha=.7*wet;ctx.drawImage(stainSprite[(fall.actor.length*7)%3],fall.x-i*.95,fall.y+tall*.36-i*.45,i*1.9,i*1.02);var SK=global.HapilInkFx;if(SK&&SK.bloom){Ink.raw(1);ctx.translate(fall.x,fall.y+tall*.34);ctx.scale(1,.46);ctx.globalAlpha=1;SK.bloom(ctx,0,0,i*2.3,{rot:fall.actor.length*1.3,dry:.75,alpha:.34*wet});Ink.raw(-1);}ctx.restore();ctx.globalAlpha=1;}
    if(!sh||!sh.im)return;
    for(i=0;fall.bites&&i<fall.bites.length;i++)if(visual>=fall.bites[i].at){b=fall.bites.splice(i--,1)[0];biteShade(sh,b);}
    if(!(a>0))return;var q=Finale.gather(),gy=fall.y+tall*.12;
    ctx.save();if(q<1){ctx.translate(fall.x,gy);ctx.scale(q,q);ctx.translate(-fall.x,-gy);}laySplit(sh.im,sh,Finale.cut(),a);ctx.restore();
  }
  function biteShade(sh,b){ // 불꽃이 터진 자리를 붓 다발 모양으로 지운다. 두 쪽이 옮겨 앉은 만큼 되돌려 찍는다
    var K=global.HapilInkFx,cut=Finale.cut(),g=sh.im.getContext('2d');if(!cut||!K.clump)return;
    g.save();g.setTransform(sh.z,0,0,sh.z,-sh.x*sh.z,-sh.y*sh.z);g.globalAlpha=1;g.globalCompositeOperation='destination-out';
    [cut.a,cut.b].forEach(function(p,i){K.clump(g,b.x-p.x,b.y-p.y,b.size*.58,{rot:b.step*2.1+i});});g.restore();
  }
  // 쓰러지는 동안 쓸 그림은 다음 구간이 치웠어도 잠깐 빌려 온다
  function lendFall(){var lent=[],key;for(key in fall.keep)if(!images[key]){images[key]=fall.keep[key];lent.push(key);}return lent;}
  function returnFall(lent){for(var i=0;i<lent.length;i++)delete images[lent[i]];}
  function drawFall(s){
    if(!fall)return;var k=fall.finale?Finale.fall():(s.tick-fall.tick)/FALL_TICKS;if(k<0||k>=1){if(fall.shade)dropCanvas(fall.shade.im);fall=null;return;}
    if(fall.finale){drawFinaleBody();return;}
    var step=Math.floor(k*7);if(step!==fall.burst&&step<6){fall.burst=step;var ox=fall.x+((step*53)%60-30),oy=fall.y+((step*37)%50-25);if(!Ink)for(var q=0;q<12;q++){var a=TAU*q/12;addParticle(ox,oy,Math.cos(a)*3.2,Math.sin(a)*3.2,24,q%2?'#ffffff':themeColor(s),6);}shake=Math.max(shake,7);play('bossBurst',ox);} // 몸 곳곳이 연달아 터진다
    var lent=lendFall();
    try{if(Ink&&Ink.melt&&inkFall(s,k))return;
    ctx.save();ctx.globalAlpha=k<.7?1:1-(k-.7)/.3;
    if(images[fall.actor+'@death']){deathProg=k;try{drawArt(fall.actor,fall.x,fall.y+10*k,false,themeColor(s),0,'death',fall.dir,null,fall.height);}finally{deathProg=-1;}}
    else{ctx.translate(fall.x,fall.y+22*k*k);ctx.rotate(fall.dir*.55*Math.min(1,k*1.5));ctx.scale(1+.1*k,1-.4*k*k);drawArt(fall.actor,0,0,k<.45&&((s.tick>>2)&1)===1,themeColor(s),0,'',fall.dir,null,fall.height);} // 젖혀지며 무릎 꿇듯 주저앉고 사라진다
    ctx.restore();ctx.globalAlpha=1;
    }finally{returnFall(lent);}
  }
  /* 격파 때 튀는 그 보스의 것: 고유 탄과 같은 원화(톱니·열쇠·깃·이빨…)를 테 없이 구워 조각으로 쓴다. 재질도 여기서 정한다(ink-finale 의 burst) */
  var MAKE_OF={leaf:'wet',rose:'wet',thorn:'wet',web:'wet',fang:'wet',eye:'wet',lips:'wet',fist:'wet',horn:'wet',scale:'wet',fly:'wet',blaze:'soft',flame:'soft',feather:'soft',moon:'soft',talisman:'soft',mask:'soft',pennon:'soft',star:'soft',scythe:'soft'},remains={key:'',make:'hard',put:null};
  function remainsOf(s,actor){
    var st=Arcade.STAGES[s.stageIndex],kind=Arcade.bossShotOf?Arcade.bossShotOf(actor,actor,st&&st.scene):'',key=kind+'@'+scale;if(remains.key===key)return remains;
    var at=Bullets?Bullets.ART.order.indexOf(kind):-1,im=dots.shots,cv=null;
    if(at>=0&&im)try{var A=Bullets.ART,n=Math.ceil(46*scale),big=offscreen(n*2,n*2),b=big.getContext('2d'),g,d;cv=offscreen(n,n);g=cv.getContext('2d');b.imageSmoothingQuality='high';Ink.raw(1);b.drawImage(im,at%A.cols*A.cell,Math.floor(at/A.cols)*A.cell,A.cell,A.cell,0,0,n*2,n*2);g.drawImage(big,0,0,n,n);Ink.raw(-1);d=g.getImageData(0,0,n,n);Bullets.wash(d.data,0);g.putImageData(d,0,0);dropCanvas(big);}catch(e){}
    dropCanvas(remains.cv);remains={key:im?key:'',make:MAKE_OF[kind]||'hard',cv:cv,put:cv?function(c,x,y,size,rot,alpha){if(!(alpha>.01))return true;var a=c.globalAlpha;c.save();Ink.raw(1);c.translate(x,y);c.rotate(rot);c.globalAlpha=a*alpha;c.drawImage(cv,-size/2,-size/2,size,size);Ink.raw(-1);c.restore();return true;}:null};
    return remains;
  }
  /* 보스가 다루던 물건의 먹 그림자: 몸이 터질 때 불꽃 뒤에서 사방으로 튕겨 나간다(1-2 19차 심사 VFX "격파 중간의 먹 터짐이 어느 보스나 같은 틀이다"). 마지막 공격에서 몸 뒤에 서 있던 바로 그 소재다 */
  function relicOf(s){
    if(!RiserArt||!RiserArt.kinds)return null;var A=standKinds(s);
    return function(c,i,x,y,size,rot,alpha){RiserArt.put(c,i%3===2?A.side:A.main,x,y,size,{rot:rot,flip:i%2>0,alpha:alpha,tone:'#1b1615'});};
  }
  /* 룬 결계(11-14 요청): 보스 둘레를 감싸는 보라색 고대문자 고리 셋. 문자는 이 게임만의 지어낸 글꼴이다 —
     줄기·가지·고리·가로획·갈고리를 정해진 씨앗으로 조합해 고리마다 다른 문장이 된다. 반지름은 마법진(104) 바깥.
     고리마다 도는 방향·빠르기가 다르고, 숨 쉬듯 커졌다 작아진다. 장식이라 맞지 않는다. */
  // 심사(룬 1차): 고리가 너무 크고 셋이 똑같이 밝아 한 덩어리로 뭉친다, 보라 탄과 섞인다 → 반지름을 줄이고, 안쪽 고리가 주인공(굵고 밝게)·바깥은 가늘고 흐리게, 글자는 적고 크게,
  // 보라에 그 장면 테마색을 조금 섞어 장면과 어울리게 한다. 탄보다 먼저(아래에) 그려지고 알파를 낮게 둬 탄 윤곽을 덮지 않는다.
  /* 한자문(사용자 11-15 "안에는 한자 적어놓고 죽음질병뭐 저주 이런거 적들 특성에 맞게", "한자문으로 만들어서 넣어 단순 한자 한글자 반복하지말고"): 보스마다 지은 여덟 글자 주문.
     뜻 풀이는 /mnt/project-files 보고(arcade-v43/hanja-rings). 장식 고리와 판정 고리(drawRunes) 둘 다 이 문장을 고리 따라 이어 쓴다. */
  var RUNE_VERSES={p1_tree:'根噬血土 枝結死果',violet:'八足織網 不愛之心',p1_horn:'泥中有面 角下無魂',p1_chaser:'血跡不絶 鎖斷追魂',p1_comrade:'屍積成丘 故友爲魔',p1_gate:'七柱守門 鞭痕不滅',balrog:'業火焚天 墜者無歸',mask:'笑面藏血 病室無聲',p1_staff:'針入骨髓 藥化爲毒',p1_seraph:'熾天封印 存憶盡滅',lucifer:'傲極必墮 毒城無明',p2_demons:'七十二魔 所羅門印',p2_belphegor:'怠惰腐骨 光陰虛擲',p2_leviathan:'嫉妒如蛇 毒入心肝',p2_beelzebub:'貪食無厭 腹裏藏蠅',asmodeus:'色慾纏絲 紅唇蝕骨',p2_greed:'金如刀刃 貪者自割',p2_mammon:'財奪人位 雪葬童心',p2_wrath:'怒火燎原 辱積成災',pride:'欲立天上 驕者先崩',p2_chairman:'鐵足踐人 權驅萬機',p2_core:'收苦爲算 複製魂紋',p3_legion:'鋼鐵千軍 轟炸無止',p3_rampart:'以憐行暴 救而囚之',p3_defense:'守門拒人 首憶封閉',controller:'系統否決 人性廢棄',p3_body:'肉換爲機 命假選擇',p3_gate:'憶門輪迴 歸路已斷',goblin:'笛驅群狼 刃鳴不和',p4_knight:'墮天騎士 劍路已定',insomnia:'夜不成眠 傀儡懸絲',p5_cult:'噬時之蛇 首令汚染',p5_archon:'收穫生魂 黑沙流轉',p5_common:'奪人光陰 衆門相連',p5_upper:'十二守門 閉層之令',p5_grand:'令令相疊 寸隙難求',p5_furnace:'爐吞可能 命線不息',p5_neuron:'強植其文 腦爲奴門',p5_keeper:'埋夢於忘 時計碎裂',p5_rings:'六環鎖命 沙柱崩儀',arbelia:'窗外午後 未寄之書',siren:'歌收時光 命運已算',p6_demons:'城外魔潮 雙印俱破',chief:'夢魘之首 城陷一夜',p6_nightmare_captain:'黑旗一揮 夢陣交火',p7_car:'青燈濕路 前照奪命',p7_shadow:'墜者無聲 黑影隨身',p7_alarm:'警鳴不止 防火門閉',executor:'因果固定 終始相循',p8_chip:'萬夢一網 神經相縛',p8_collective:'衆我爲一 末日之戰',p8_brainwashed_elder:'忘憶從令 赤絲縛魂',cultist:'停時曲空 初志已忘',p8_ion:'秩序之壁 萬法歸一',rian:'叛者二人 全死之門'};
  var RUNE_FONT='"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang","Songti SC","SimSun","Noto Sans CJK KR",serif';
  function verseOf(actor){return (RUNE_VERSES[actor]||'生者必滅 會者定離').replace(/\s+/g,'');}
  // 고리 띠에 문장을 이어 쓴다: 글자는 고리 바깥을 머리로 세우고, 한 문장이 끝날 때마다 작은 고리 쉼표.
  function writeVerse(g,radius,band,actor,color){
    var text=verseOf(actor),size=band*.74,step=(size*1.08)/radius,unit=text.length+1,n=Math.max(1,Math.round(TAU/step/unit))*unit,seq=[],k;size=Math.min(size*1.12,TAU*radius/n/1.08); // 구절이 꼭 맞게 한 바퀴 돈다: 이음매에서 글자가 되풀이되지 않게(1-1 12차 심사)
    for(k=0;seq.length<n;k++){seq.push(text.charAt(k%(text.length+1))||'');}
    g.fillStyle=color;g.font='bold '+size.toFixed(1)+'px '+RUNE_FONT;g.textAlign='center';g.textBaseline='middle';
    for(k=0;k<n;k++){var a=TAU*k/n;g.save();g.rotate(a);g.translate(0,-radius);
      if(seq[k])g.fillText(seq[k],0,1);else{g.lineWidth=1.2;g.strokeStyle=color;g.beginPath();g.arc(0,0,size*.18,0,TAU);g.stroke();}
      g.restore();}
  }
  var RUNE_RADII=[114,134,153],RUNE_SPIN=[0.32,-0.21,0.13],RUNE_BAND=[16,12,9],RUNE_ALPHA=[1,0.62,0.38],runeRings={};
  function runeGlyph(g,h,seed){
    var r=function(){seed=(seed*16807)%2147483647;return seed/2147483647;},u=h/2;
    g.beginPath();g.moveTo(0,-u);g.lineTo(0,u); // 줄기
    var parts=1+Math.floor(r()*3);
    for(var k=0;k<parts;k++){var q=Math.floor(r()*5),y=(r()-.5)*h*.7,side=r()<.5?-1:1;
      if(q===0){g.moveTo(0,y);g.lineTo(side*u*.75,y-side*u*.45);}
      else if(q===1){g.moveTo(side*u*.55+u*.22,y);g.arc(side*u*.55,y,u*.22,0,Math.PI*2);}
      else if(q===2){g.moveTo(-u*.55,y);g.lineTo(u*.55,y);}
      else if(q===3){g.moveTo(0,-u);g.quadraticCurveTo(side*u*.9,-u*.6,side*u*.5,-u*.05);}
      else {g.moveTo(side*u*.6,-u*.6);g.lineTo(side*u*.6,u*.6);g.moveTo(0,y);g.lineTo(side*u*.6,y);}}
    g.stroke();
  }
  function buildRuneRing(radius,band,seed,ink,actor){
    var pad=band+6,m=radius+pad,c=offscreen(m*2*scale,m*2*scale),g=c.getContext('2d');g.scale(scale,scale);g.translate(m,m);
    g.lineCap='round';g.lineJoin='round';g.shadowColor=mix(ink,'#000000',.35);g.shadowBlur=5;
    g.strokeStyle=ink;g.lineWidth=(band>12?1.5:1)*(actor==='p2_wrath'?1.22:1);[-band/2,band/2].forEach(function(o){g.beginPath();g.arc(0,0,radius+o,0,TAU);g.stroke();});
    var n=Math.floor(TAU*radius/(band*1.15)),h=band*.66,light=mix(ink,'#ffffff',.55);g.strokeStyle=light;g.lineWidth=band>12?1.8:1.05;
    if(actor){g.shadowBlur=0;writeVerse(g,radius,band,actor,light);}
    else for(var i=0;i<n;i++){var a=TAU*i/n;g.save();g.rotate(a);g.translate(0,-radius);
      if(i%7===3){g.beginPath();g.arc(0,0,h*.3,0,TAU);g.stroke();g.beginPath();g.arc(0,0,h*.08,0,TAU);g.fillStyle=light;g.fill();} // 문장 사이 쉼표 고리
      else runeGlyph(g,h,seed*977+i*131+7);
      g.restore();}
    return c;
  }
  // 결계 안(바깥 고리 반지름 안)에 있는 적 탄 수. 8프레임마다 센다. 많을수록 고리가 물러나 탄 윤곽을 양보한다(룬 2차 심사).
  var duckMemo={tick:-99,v:1};
  function runeDuck(s,bx,by,R){
    if(s.tick-duckMemo.tick<8)return duckMemo.v;
    var n=0,R2=R*R;for(var i=0;i<s.n;i++){var dx=s.bx[i]-bx,dy=s.by[i]-by;if(dx*dx+dy*dy<R2)n++;}
    duckMemo.tick=s.tick;duckMemo.v=Math.max(.72,1-n/180);return duckMemo.v;
  }
  /* 곱해서 얹던 먹 그림을 '그냥 얹기'로 바꾸는 사본: 한지빛을 미리 곱해 둔다. 바탕이 한지일 때 같은 색이고, 휴대폰이 화면을 되읽지 않는다(12-31 렉) */
  function overInk(c){
    if(!Ink||!c||c.over)return c&&c.over||c;var o=offscreen(c.width,c.height),g=o.getContext('2d');if(Ink.raw)Ink.raw(1);
    g.drawImage(c,0,0);g.globalCompositeOperation='multiply';g.fillStyle='#f2e9d6';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);if(Ink.raw)Ink.raw(-1);o.over=o;return c.over=o;
  }
  /* 마지막 페이즈의 고조(src/ink-crack-v43.js): 체력이 줄수록 보스 뒤의 한지가 갈라지고, 버티기가 끝날 때 금이 끝까지 벌어진다. 큰 장판이 깔린 동안은 옅게 물러선다 */
  var Crack=global.HapilInkCrack||null,crackDim=1,crackBeat=0;
  function standRise(s){return Math.min(1,(1-Arcade.holdLeft(s))/.88);} // 마지막 마디가 쓰러지기 전에 넉넉히 보이게: 막대가 거의 빈 채 남는 끝자락을 넷째 마디에 넣는다
  function crackLevel(s){var b=s.boss;if(!b||!b.present||b.mid||b.leaving||s.stage!=='card'||!Arcade.finalPhase(s))return 0;
    var q=s.cardDown?4*standRise(s):0;return s.cardDown?.5+.125*Math.min(4,Math.floor(q)+Math.min(1,(q-Math.floor(q))*7)):.5*clampTo(Math.max(0,1-finite(b.hp/b.maxHp,1)/.7),1);}
  function drawCrack(s,elapsed){
    if(!Crack||!Ink||lite)return;var v=crackLevel(s),b=s.boss,dt=mode==='playing'?Math.min(.05,elapsed):0,part;
    Crack.step(v,b?finite(b.x,W/2):W/2,b?finite(b.y,150):150,s.stageIndex+1,dt,Ink);part=v>0?Math.floor(v*4):0;if(part>crackBeat&&!calmMotion)shake=Math.max(shake,3);crackBeat=part; // 금이 크게 번질 때마다 종이가 한 번 떤다
    crackDim+=((Phase2&&Phase2.active&&Phase2.active(s)||s.v44&&s.v44.sig?.5:1)-crackDim)*.08;Crack.draw(ctx,.86*Math.max(crackDim,.72*stand));
  }
  /* 마지막 공격(1-1 9차 심사: 가장 팽팽해야 할 버티기가 여느 때와 같은 판이었다). 탄을 더하지 않고 빛으로 몰아간다:
     보스가 쏟아 낸 먹이 둘레를 누르고, 깨진 금 사이로 빛줄기가 새어 나온다. 버티는 힘이 줄수록 빛이 길고 굵어져 곧 터질 듯하다가 격파로 이어진다.
     보스와 탄 아래에만 깔리고, 영웅이 서는 아래쪽은 옅게 두어 탄이 그대로 읽힌다. 판정·수치는 모른다 */
  /* 네 마디로 조여 온다(1-1 10차 심사 "5초 내내 금과 빛의 길이가 같다"): 버티는 힘이 넷 중 하나씩 줄 때마다 금이 한 번에 벌어지고 빛살이 늘며 둘레가 한 겹 더 어두워진다.
     빛살은 영웅의 획과 같은 붓 자국을 한지빛으로 구운 것이라 끝이 찢겨 있다. 마디마다 한 장만 굽고 프레임마다 두 번 얹는다 */
  var stand=0,standStep=0,standPunch=0,standQ=0,standKey='',standBeat=-1,fans=[],fansFor='',FAN_R=330,FAN_K=1.7,FAN=[[7,.56,.6],[10,.72,.72],[13,.88,.84],[17,1,.98]],STAND_NIGHT=[null,'20,38,26','54,22,18','12,30,58','18,22,52','38,27,20','48,16,28','12,30,60','32,14,52'];
  /* 빛살의 생김새는 보스의 광선 결(HapilInkBands)을 따른다(1-2 14차 심사 연출·VFX: 등장과 마지막 공격의 빛살이 어느 보스나 같았다): 나무는 뒤틀린 덩굴, 날개는 깃, 불은 혀, 회로는 꺾인 줄, 시계는 바늘 */
  var FAN_LOOK={braid:'vine',feather:'plume',flame:'flame',wave:'curl',ripple:'curl',eye:'curl',crack:'crack',coins:'shard',bricks:'shard',gear:'flame',chain:'hand',clock:'hand',circuit:'wire',road:'wire'};
  function fanLook(s){var B=global.HapilInkBands,t=B&&B.THEMES[sheetWho(s)];return t&&FAN_LOOK[t[0]]||'ray';}
  function fanRay(g,look,a,len,w,seed){
    var P=[],n=look==='crack'||look==='wire'?9:look==='shard'?34:22,i,t,x,y,side=hash01(seed*3)<.5?-1:1,ph=hash01(seed)*TAU,off=0,L=[],R=[],half,c=Math.cos(a),e=Math.sin(a);
    for(i=0;i<=n;i++){t=i/n;x=16+(len-16)*t;
      y=look==='vine'?len*.055*Math.sin(ph+t*7.5)*(.35+t)+len*.02*Math.sin(ph*2+t*19):look==='flame'?len*.07*Math.sin(ph+t*5.2)*t*(1+t):look==='plume'?side*len*.24*t*t:look==='curl'?side*len*.3*Math.pow(t,2.6):0;
      if(look==='crack')y=off=i&&i<n?off*.5+(hash01(seed*7+i*3)-.5)*len*.17:off*.5;if(look==='wire'){if(i%3===1)off+=(hash01(seed*5+i)<.5?-1:1)*len*.055;y=off;}
      half=look==='shard'?w*1.5*Math.pow(1-t,.55)*(.5+.5*hash01(seed*29+(i>>2)))*(.86+.28*hash01(seed*31+i)):look==='hand'?(t<.72?w*.34:t<.8?w*(.34+(t-.72)*13):w*1.38*(1-t)/.2):look==='wire'?w*.36:look==='crack'?w*.8*(1-t*.9):look==='plume'?w*1.5*Math.sin(Math.PI*Math.min(1,.1+t*.9)):look==='flame'?w*1.5*Math.pow(1-t,.8):look==='curl'?w*1.15*(1-t*.86):w*(1-t*.92);
      P.push([c*x-e*y,e*x+c*y,half*(.82+.36*hash01(seed*11+i))]);}
    g.fillStyle=g.strokeStyle='#fffaf0';g.beginPath();
    for(i=0;i<=n;i++){var p=P[Math.max(0,i-1)],q=P[Math.min(n,i+1)],nx=p[1]-q[1],ny=q[0]-p[0],d=Math.hypot(nx,ny)||1;nx*=P[i][2]/d;ny*=P[i][2]/d;L.push([P[i][0]+nx,P[i][1]+ny]);R.push([P[i][0]-nx,P[i][1]-ny]);}
    var hairy=look!=='shard'&&look!=='wire';for(i=0;i<=n;i++)g[i?'lineTo':'moveTo'](L[i][0],L[i][1]);for(i=n;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();g.globalAlpha=hairy?.2:1;g.fill();g.globalAlpha=1;
    /* 마른 붓 자국(1-2 17차 심사 VFX·조명: 오려 붙인 흰 띠로 보였다): 획의 길을 따라 가늘게 토막 난 빈 결을 낸다 */
    if(hairy)for(var h=0,hn=20;h<hn;h++){var v=(h+.8*hash01(seed*37+h))/hn*2-1,far=Math.round(n*(.55+.45*Math.pow(1-Math.abs(v),.6))*(.72+.28*hash01(seed*41+h))),near=Math.round(n*.16*hash01(seed*43+h)),tw=(.55+w*.13*hash01(seed*47+h)),row=[],hx,hy;if(far-near<3)continue; // 붓털 한 가닥: 가운데가 굵고 두 끝이 뾰족하다. 가장자리 털일수록 짧다
      g.globalAlpha=.34+.6*hash01(seed*53+h);g.beginPath();for(i=near;i<=far;i++){t=tw*Math.sin(Math.PI*Math.min(1,.12+.88*(i-near)/(far-near)));hx=(L[i][0]-P[i][0])/(P[i][2]||1);hy=(L[i][1]-P[i][1])/(P[i][2]||1);x=P[i][0]+(L[i][0]-P[i][0])*v;y=P[i][1]+(L[i][1]-P[i][1])*v;g[i>near?'lineTo':'moveTo'](x+hx*t,y+hy*t);row.push(x-hx*t,y-hy*t);}
      for(i=row.length-2;i>=0;i-=2)g.lineTo(row[i],row[i+1]);g.closePath();g.fill();}g.globalAlpha=1;
    if(look==='vine'||look==='plume'||look==='crack')for(i=3;i<n-1;i+=look==='crack'?2:3){var up=(i+seed|0)%2?1:-1,at=a+up*(look==='plume'?.5:.85),k=len*(look==='vine'?.045:look==='plume'?.13:.15)*(.6+.7*hash01(seed+i*5)),bw=P[i][2]*.55;g.beginPath();g.moveTo(P[i][0]+e*bw,P[i][1]-c*bw);g.lineTo(P[i][0]+Math.cos(at)*k,P[i][1]+Math.sin(at)*k);g.lineTo(P[i][0]-e*bw,P[i][1]+c*bw);g.closePath();g.fill();} // 가시, 깃가지, 곁금
    if(look==='curl'){g.lineWidth=w*.5;g.lineCap='round';g.beginPath();var z=P[n],r0=len*.075,ca=a+side*1.05;g.moveTo(z[0],z[1]);for(i=1;i<=16;i++){t=i/16;ca+=side*.34;r0*=.93;z=[z[0]+Math.cos(ca)*r0*.5,z[1]+Math.sin(ca)*r0*.5];g.lineTo(z[0],z[1]);}g.stroke();} // 끝이 말린 물결
    if(look==='wire')for(i=2;i<=n;i+=3){g.beginPath();g.arc(P[i][0],P[i][1],w*(i===n?1:.75),0,TAU);g.fill();}
    if(look==='shard'){g.save();g.globalCompositeOperation='destination-out';g.strokeStyle='#000';g.lineCap='butt';for(i=0;i<3;i++){t=.3+.2*i+.1*hash01(seed*13+i);g.lineWidth=2.2+2.6*i*hash01(seed*17+i);g.beginPath();x=16+(len-16)*t;y=w*3;off=(hash01(seed*19+i)<.5?-1:1)*w*(2.2+2.4*hash01(seed*23+i));g.moveTo(c*(x-off)+e*y,e*(x-off)-c*y);g.lineTo(c*(x+off)-e*y,e*(x+off)+c*y);g.stroke();}g.restore();} // 부서진 돌 조각
  }
  /* 마른 붓 한 획의 빛살: 굵기와 길이가 다른 붓털 수십 가닥이 모여 한 줄기가 된다. 한 장의 띠를 늘이면 가장자리에 톱니가 서고 오려 붙인 종이로 보였다(1-2 27차 심사 VFX·연출) */
  function hairRay(g,a,r,half,seed){
    var n=Math.max(12,Math.round(half*520)),i,u,t,r0,r1,w,c,e,k;g.fillStyle='#fff6e2';
    for(i=0;i<n;i++){u=(i+.9*hash01(seed*3+i*7))/n*2-1;k=1-Math.abs(u);t=a+half*u;r0=FAN_R*(.07+.16*hash01(seed+i*5)*(1.4-k));r1=r*(.5+.5*Math.pow(k,.7))*(.62+.38*hash01(seed*5+i*11));w=(.7+2.1*hash01(seed*7+i*3))*(.5+.5*k);c=Math.cos(t);e=Math.sin(t);
      g.globalAlpha=.3+.6*hash01(seed*11+i*13);g.beginPath();g.moveTo(c*r0,e*r0);g.lineTo(c*(r0+r1)*.5-e*w,e*(r0+r1)*.5+c*w);g.lineTo(c*r1,e*r1);g.lineTo(c*(r0+r1)*.5+e*w,e*(r0+r1)*.5-c*w);g.closePath();g.fill();}
    g.globalAlpha=1;
  }
  function standFan(n,id,look){
    look=look||'ray';if(fansFor!==id+look){fans.forEach(dropCanvas);fans=[];fansFor=id+look;}if(fans[n])return fans[n];if(n>1&&fans[n-2]){dropCanvas(fans[n-2]);fans[n-2]=null;} // 다시 안 쓰는 앞 마디의 그림은 내려놓는다(또렷하게 굽는 만큼 메모리를 아낀다)
    var K=global.HapilInkFx,c,g,q,i,a,r,w,o=FAN[n];if(!K||!K.finish||!K.finishReady())return null;c=offscreen(FAN_R*2*FAN_K,FAN_R*2*FAN_K);g=c.getContext('2d');g.setTransform(FAN_K,0,0,FAN_K,FAN_R*FAN_K,FAN_R*FAN_K);
    for(i=0;i<o[0];i++){a=TAU*(i+.7*hash01(i*3+n*17+id*5))/o[0];r=FAN_R*o[1]*(.6+.4*hash01(i*7+n*11+2));w=(.5+1.05*hash01(i*5+n*3+1))*o[2];if(look!=='ray'&&(look==='shard'?i%3===0:i%3!==2)){if(Ink.raw)Ink.raw(1);fanRay(g,look,a,r*(look==='plume'||look==='curl'?.9:1),7*w,i*7+n*31+id*3+1);if(Ink.raw)Ink.raw(-1);continue;}if(Ink.raw)Ink.raw(1);hairRay(g,a,r,.034*w*(1+.5*n/3),i*19+n*7+id);if(Ink.raw)Ink.raw(-1);}
    if(Ink.raw)Ink.raw(1);
    g.globalCompositeOperation='destination-in';q=g.createRadialGradient(0,0,0,0,0,FAN_R);[[0,1],[.28,.94],[.5,.62],[.78,.26],[1,0]].forEach(function(e){q.addColorStop(e[0],'rgba(0,0,0,'+e[1]+')');});g.fillStyle=q;g.fillRect(-FAN_R,-FAN_R,FAN_R*2,FAN_R*2);if(Ink.raw)Ink.raw(-1);
    var haze=offscreen(Math.round(c.width/10),Math.round(c.height/10)),hz=haze.getContext('2d'); // 빛살 둘레로 번지는 빛: 작게 줄였다 늘린 같은 그림(1-2 18차 심사 조명 "빛살이 오려 붙인 종이 같다")
    if(Ink.raw)Ink.raw(1);hz.imageSmoothingQuality='high';hz.drawImage(c,0,0,haze.width,haze.height);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-over';g.imageSmoothingQuality='high';g.globalAlpha=.62;g.drawImage(haze,0,0,c.width,c.height);g.globalAlpha=1;if(Ink.raw)Ink.raw(-1);dropCanvas(haze);
    return fans[n]=c;
  }
  /* 쓰러지기 직전의 숨(1-2 13차 심사 연출·UX "결정타 앞에서 식는다"): 마지막 탄이 빠져나가는 동안에도 빛살이 계속 자라고, 끝나기 반 초 전부터 보스 한가운데가 하얗게 달아오르며 둘레가 더 깊어진다. 그대로 격파에서 터진다.
     빛을 한 점으로 거두어들이면 멈춘 그림에서는 꺼진 것으로 읽힌다(1-2 14차 촬영). 남은 틱은 막대가 줄어드는 빠르기로 어림하는데(엔진의 holdStep: 한 틱에 1/남은 틱만큼 준다) 열 틱쯤 낡을 수 있어, 한 틱에 정해진 만큼만 오르내린다 */
  var standPull=0,standWas=null,STAND_PULL=42;
  function standPace(s,on){
    var v=Arcade.holdLeft(s),w=standWas,r,left=999,n;if(!on||!s.cardEnding||s.cardEnding.stays){standWas=null;standPull=0;return;}
    if(!w||w.seg!==s.seg||s.tick<w.tick){standWas={seg:s.seg,tick:s.tick,v:v,left:999};return;}
    if(s.tick<=w.tick)return;n=s.tick-w.tick;r=w.v>0?v/w.v:0;left=w.left=r<1?n/(1-r):999;w.tick=s.tick;w.v=v;
    r=Math.max(0,Math.min(1,(STAND_PULL+12-left)/STAND_PULL))-standPull;standPull+=Math.max(-n/STAND_PULL,Math.min(n/STAND_PULL,r));
  }
  /* 세 박(1-2 22차 심사 연출 "마지막 2~3초가 처음부터 끝까지 같은 세기다"): 첫 박은 어둠과 그림자만 조여 오고, 둘째 박에 빛살이 터져 나오고, 셋째 박에는 빛살이 판 끝까지 뻗고 보스가 떨며 금이 간다. 베기 직전 3분의 1초에만 그 빛이 보스에게 빨려 든다(1-2 23차 심사 연출: 셋째 박 내내 거두어들이니 가장 셀 때 식어 보였다) */
  var standHush=0;
  function standInhale(c,x,y,k,t){ // 사방에서 보스에게로 빨려 드는 붓 가닥: 바깥이 뾰족하고 안이 굵다. 보스 둘레에만 그려 탄과 영웅 자리에는 오지 않는다
    var i,a,u,r0,r1,w,co,si,m,bend;c.save();c.fillStyle='#fff6e2';
    for(i=0;i<46;i++){a=TAU*(i+.6*hash01(i*3.1))/46;u=(t*(1.1+.6*hash01(i*5.3))+hash01(i*7.7))%1;u*=u;r0=84+(1-u)*(70+80*hash01(i*2.3));r1=r0+(50+80*hash01(i*9.1))*(1-.55*u);w=(1.1+2.6*hash01(i*4.7))*(.6+.6*u);co=Math.cos(a);si=Math.sin(a);m=(r0+r1)/2;bend=7*(hash01(i*8.3)-.5)+5;
      c.globalAlpha=k*Math.min(1,u*8,(1-u)*6)*(.4+.5*hash01(i*6.1));c.beginPath();c.moveTo(x+co*r0-si*w*.35,y+si*r0+co*w*.35);c.quadraticCurveTo(x+co*m-si*(bend+w),y+si*m+co*(bend+w),x+co*r1,y+si*r1);c.quadraticCurveTo(x+co*m-si*(bend-w),y+si*m+co*(bend-w),x+co*r0+si*w*.35,y+si*r0-co*w*.35);c.fill();}
    c.restore();
  }
  function standRays(c,x,y,k,t,id,look){ // 빛살은 버티는 힘이 줄수록 한 방향으로만 길어지고 밝아져 쓰러지기 직전이 가장 크다. 보스가 쏟을 때는 조금 더 튈 뿐 처음으로 돌아가지 않는다(1-2 16차 심사 연출 "빛살이 커졌다 줄기를 되풀이한다", 둘째 박에 이미 다 펼쳐져 셋째 박이 갈 데가 없었다 → 짧게 나서 끝까지 자란다(24차))
    for(var j=1,n=Math.max(0,standBeat),f,z;j>=0;j--){f=standFan(Math.max(0,n-j),id,look);if(!f)return;z=(j?.86:1)*(.14+.6*standQ+.6*standQ*standQ*standQ+.5*standLate)*(1+.05*standQ*Math.sin(t*(j?11:12.6))+.16*standPunch+.16*standPull)*(1-.6*standHush)*(standMid?.6:1); /* 화면 너비를 일찍 다 채우면 더 자라도 같은 그림으로 보인다(1-2 26차 심사 연출·VFX): 처음 두 마디는 몸 둘레에만 머문다 */
      c.save();c.globalAlpha=Math.min(1,((j?.1:.16)+(j?.24:.4)*standQ+(j?.28:.52)*Math.max(Math.min(1,standPunch),standPull))*k*Math.max(.16,Math.min(1,(standQ-.26)/.1)));c.translate(x,y);c.rotate((j?-t*.09:t*.13)+(j?-.2:.2)*standStep+(j?-.5:.5)*standHush);c.scale(z,z);c.drawImage(f,-FAN_R,-FAN_R,FAN_R*2,FAN_R*2);c.restore();}
  }
  /* 보스의 기세(1-1 10차 심사 연출 "보스 등장이 중간보스보다 약하다"): 대사가 끝나고 첫 공격으로 넘어가는 박자에 보스가 먹을 터뜨린다. 대사 내내 고요하던 판이 한 번에 깨어난다.
     보스 뒤에만 깔리는 그림이며 판정과 시간은 그대로다 */
  var ROAR=64,roarSeen='';
  function drawArrival(s){
    var e=s.bossEntrance,b=s.boss,K=global.HapilInkFx,from,u,o,x,y,g,tone,key;if(!Ink||lite||!e||e.segment!==s.seg||!e.readyTick||!b||!b.present||b.mid||b.leaving||s.cardDown||!K||!K.finishReady||!K.finishReady())return;
    from=s.tick-(e.readyTick-ROAR_LEAD);if(from<0||from>=ROAR)return;key=s.seg+':'+e.readyTick;if(roarSeen!==key){roarSeen=key;if(!calmMotion&&mode==='playing')shake=Math.max(shake,15);}
    u=from/ROAR;o=1-Math.pow(1-u,3);x=finite(b.x,W/2);y=finite(b.y,150);tone=STAND_NIGHT[(Arcade.STAGES[s.stageIndex]||{}).part]||'27,23,48';
    ctx.save();if(Ink.raw)Ink.raw(1);g=ctx.createRadialGradient(x,y,60,x,y,620);[[0,0],[.2,.3],[.5,.42],[1,.6]].forEach(function(q){g.addColorStop(q[0],'rgba('+tone+','+(q[1]*Math.pow(1-u,1.4)).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);cover(g);
    function burst(c){c.save();K.bloom(c,x,y-6,300+520*o,{rot:.5+.05*o,dry:Math.max(0,u*1.7-.25),alpha:.9*(1-u)});K.clump(c,x,y-4,230+250*o,{rot:2.1,flip:true,dry:Math.max(0,u*1.5-.15),alpha:.85*(1-u)});c.restore();} // 등장은 먹이 터지는 그림, 빛살은 마지막 공격에만(1-1 15차 심사 연출: 처음과 끝이 같은 빛살이었다)
    burst(ctx);if(aroundOn)aroundOver.push([null,1,burst]);if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  /* 보스마다 다른 마지막 공격(1-2 18차 심사 연출·VFX·조명 "어느 보스나 같은 회색 막과 같은 빛살이다"): 그 보스가 뱉던 소재가 몸 뒤에서 거대한 그림자로 일어서고, 마디마다 그 스테이지의 소재가
     판의 두 옆에서 하나씩 더 솟아 조여 온다. 어둠은 두 옆으로 몰아 보스와 영웅 사이의 길은 밝게 남긴다. 그림자일 뿐 판정은 없고, 붉은 테도 한지 테도 두르지 않아 공격으로 읽히지 않는다 */
  var standArt={key:'',main:'',side:'',grow:0};
  function standKinds(s){
    if(standArt.key===s.stageIndex+s.boss.actor)return standArt;var all=RiserArt.kinds(),plan=Arcade.motifPlan(s.stageIndex).filter(function(k){return all.indexOf(k)>=0;}),main=Arcade.spitMotif(s);if(all.indexOf(main)<0)main=plan[0]||'sword';
    standArt={key:s.stageIndex+s.boss.actor,main:main,side:plan.filter(function(k){return k!==main;})[s.stageIndex%2]||plan[0]||main,grow:0};RiserArt.want(standArt.main);RiserArt.want(standArt.side);return standArt;
  }
  function standShadow(c,s,x,y,k,t,tone,part){ // part 0: 몸 뒤의 큰 그림자, 1: 두 옆
    var A=standKinds(s),col='rgb('+tone+')',n,i,side,rise,low=Math.max(0,Math.min(1,(y-190)/120)),size=(92+standArt.grow*21+9*standPunch+26*standPull+22*standLate)*(1-.3*low);
    if(!part){RiserArt.put(c,A.main,x+Math.sin(t*.9)*3,y-8,size,{rot:Math.sin(t*.7)*.05+(A.main==='gear'||A.main==='hexagram'?t*.16:0),alpha:Math.min(.94,.44+.1*standArt.grow+.2*standPunch)*k*(1-.5*low),tone:col});return;}
    for(i=0;i<=standSteps();i++){side=i%2?1:-1;n=i>>1;rise=Math.max(0,Math.min(1,standArt.grow-i+1));rise=1-Math.pow(1-rise,3);if(rise<=0)continue;
      RiserArt.put(c,A.side,side<0?-26+34*rise:W+26-34*rise,178+n*168+(side>0?74:0)+(1-rise)*60+Math.sin(t*1.1+i*2)*4,(64+9*n)*(.8+.2*rise),{rot:side*(-.34+.05*Math.sin(t*.8+i)),flip:side>0,alpha:Math.min(1,.74+.24*standPunch)*rise*k,tone:col});}
  }
  function standSteps(){return Math.max(-1,Math.min(3,standBeat));}
  /* 중간보스의 마지막 공격(1-2 26차 심사 연출 "가장 세야 할 대목이 그 판에서 가장 조용하다"): 쏟아 둔 탄이 내려가기를 기다리는 동안 본보스의 어둠과 빛살을 작게 얹고 몸을 떤다. 금과 그림자는 본보스에게만 준다 */
  var standMid=false;
  function midStand(s){var b=s.boss;return !!(b&&b.mid&&b.present&&!b.leaving&&s.cardDown&&s.stage==='card'&&Ink&&!lite);}
  /* 막대가 바닥난 뒤에도 마지막 탄이 내려갈 때까지 이 초쯤 더 버틴다. 그동안 그림이 멈춰 있었다(29차 심사 연출·VFX: 34스테이지) → standLate 가 그 시간을 따라 오르며 빛살과 그림자, 박동을 한 번 더 키운다 */
  var standThrob=0,standTick=0,standLate=0;
  function drawLastStand(s,elapsed){
    var b=s.boss,lone=midStand(s),on=!!s.cardDown&&(crackLevel(s)>0||lone),dt=mode==='playing'?Math.min(.05,elapsed):0,g,t=visual,k,x,y,key=on?String(s.seg):'',beat,tone;
    if(on&&standKey!==key){standKey=key;standBeat=-1;standLate=0;}else if(!on)standKey='';
    if(on)standMid=lone;stand+=((on?1:0)-stand)*Math.min(1,dt*(on?4:6));standPunch=Math.max(0,standPunch-dt*2);
    standPace(s,on);
    if(on){standQ=lone?Math.min(1,.2+1.7*standRise(s)):standRise(s); /* 중간보스는 막대가 반쯤 남았을 때 쓰러지므로 그만큼 일찍 자란다 */beat=standQ<.3?0:standQ<.7?2:3;standHush=Math.max(0,Math.min(1,(standPull-.66)/.3));standHush*=standHush*(3-2*standHush);standLate=Math.max(0,Math.min(1,standLate+(standQ>.9?dt/1.9:-dt*2)));if(beat>standBeat){standBeat=beat;standPunch=1;joltBoss(0,-1,5+2*beat,(beat%2?1:-1)*.06,.75,.1+.02*beat);if(!calmMotion&&mode==='playing')shake=Math.max(shake,5+beat);}
      /* 마디 사이에도 심장이 뛴다(28차 심사 연출 "첫 마디가 터진 뒤 쓰러지기 전까지 그림이 그대로다"): 버틸 힘이 줄수록 박동이 빨라지고, 한 번 뛸 때마다 빛살과 몸이 조금씩 더 크게 들썩인다 */
      standThrob-=dt;if(standThrob<=0&&!lone&&standQ>.06&&standHush<.05&&mode==='playing'){standThrob=.66-.44*standQ-.06*standLate;standPunch=Math.max(standPunch,.26+.5*standQ+.24*standLate);joltBoss(0,-1,2+4*standQ+3*standLate,(standTick++%2?1:-1)*(.02+.03*standQ+.02*standLate),.45,.07);if(!calmMotion)shake=Math.max(shake,1.5+3*standQ+2*standLate);}}
    if(!Ink||lite||!b||stand<.02)return;k=stand*(.55+.45*crackDim);x=finite(b.x,W/2);y=finite(b.y,150);tone=STAND_NIGHT[(Arcade.STAGES[s.stageIndex]||{}).part]||'27,23,48';
    ctx.save();if(Ink.raw)Ink.raw(1);
    standArt.grow+=(Math.max(0,standBeat)+1-standArt.grow)*Math.min(1,dt*5);
    g=ctx.createRadialGradient(x,y,40,x,y,640);[[0,0],[.12,.03],[.26,.26],[.4,.2],[.58,.06],[.8,.1],[1,.3]].forEach(function(e){g.addColorStop(e[0],'rgba('+tone+','+((e[1]*(.85+.7*standQ+.3*standLate+.12*standPunch+.5*standPull)+standHush*(e[0]<.2?0:.3*Math.min(1,(e[0]-.2)/.3)))*k).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);cover(g); // 그 부의 가장 깊은 색으로 어두워진다: 어느 스테이지나 같은 회색 막이었다
    g=ctx.createLinearGradient(0,0,W,0);var deep=(.42+.36*standQ+.06*standPunch+.1*standPull+.12*standHush)*k;[[0,1],[.1,.72],[.24,.22],[.36,0],[.64,0],[.76,.22],[.9,.72],[1,1]].forEach(function(e){g.addColorStop(e[0],'rgba('+tone+','+(e[1]*deep).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(0,-40,W,H+80);cover(g); // 어둠은 두 옆에서 조여 온다
    if(RiserArt&&RiserArt.kinds&&!standMid){standShadow(ctx,s,x,y,k,t,tone,0);standShadow(ctx,s,x,y,k,t,tone,1);if(aroundOn&&y-200<EDGE_TOP)aroundOver.push([null,1,function(c){standShadow(c,s,x,y,k,t,tone,0);}]);}
    var look=fanLook(s);standRays(ctx,x,y,k,t,s.stageIndex,look);if(aroundOn&&y-FAN_R*1.3<EDGE_TOP)aroundOver.push([null,1,function(c){standRays(c,x,y,k,t,s.stageIndex,look);}]); // 판 위로 뻗은 빛은 여백에도 이어진다
    if(standHush>.03&&on)standInhale(ctx,x,y,standHush*k,t);
    if(on&&Math.max(standPull,standHush)>.02){var core=34+52*standHush+40*standPull,hot=Math.min(1,Math.max(standPull,standHush*.9)*1.2)*(.88+.12*Math.sin(t*46));ctx.globalAlpha=hot;ctx.drawImage(paperLight(),x-core*1.5,y-core*1.5,core*3,core*3);}
    if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  /* 깨진 단계는 흔적을 남긴다(1-2 23차 심사 연출 "단계가 깨져도 달라지는 것이 없다"): 등 뒤의 고리가 한 조각씩 떨어져 나가 벌어진 채 돌고, 보스에게서 먼 하늘이 한 겹 더 저문다.
     n 은 깨진 단계 수, q 는 그 수를 1초쯤에 걸쳐 따라가는 값 */
  var scar={stage:-1,n:0,q:0};
  function scarStep(s,dt){
    var b=s.boss,on=!!Ink&&!lite&&s.stage==='card'&&b&&b.present&&!b.mid&&!b.leaving,turn=on&&Arcade.livePhaseOf?Arcade.livePhaseOf(s,s.seg):null,n=turn?Math.max(0,turn.no-1)*(turn.count===2?2:1):0; // 단계가 둘뿐인 보스는 한 번 깨질 때 두 걸음 저문다: 마지막 단계의 무대가 첫 단계와 같아 보였다(29차 심사 연출 22스테이지)
    if(scar.stage!==s.stageIndex){scar.stage=s.stageIndex;scar.q=n;}scar.n=n;scar.q+=(n-scar.q)*Math.min(1,dt*2.4);if(scar.q<.01)scar.q=0;
  }
  /* 보스의 무대(1-2 24차 심사 연출·조명 "단계가 올라가도 무대가 달라지지 않는다", "보스전이 잡몹 구간보다 흐리고 평평하다"): 보스가 서면 두 옆과 위아래가 그곳의 깊은 색에 잠기고
     보스와 영웅 사이만 밝게 남는다. 단계가 깨질 때마다 어둠이 한 겹 더 조이고, 두 옆에서 먹구름이 한 무더기씩 더 피어올라 되돌아가지 않는다. 마지막 단계의 끝이 '마지막 공격'의 어둠이다.
     가운데 길(.34~.66)에는 얹지 않으므로 탄과 예고의 짙기는 그대로다 */
  /* 보스 앞의 고요(1-2 27차 심사 연출 "중간보스 앞 4초가 그냥 빈 길이다"): 마지막 무리가 걷히면 그곳의 그늘이 사방에서 조여 온다. 컷인이 그 어둠을 넘겨받는다 */
  var lullK=0;
  function lullAhead(s){ // 이 구간이 다 나왔고 다음이 보스인가
    var S=Arcade.SEGMENTS,g=S[s.seg],n=s.seg+1;if(!g||g.kind!=='wave'||s.stage!=='wave'||!(s.waveLinger>0))return false;
    while(n<S.length&&Arcade.offRoute&&Arcade.offRoute(n))n++;return !!S[n]&&S[n].stage===g.stage&&S[n].kind==='card';
  }
  function drawLull(s,dt){
    var on=lullAhead(s),e,tone,g,k;lullK=on?Math.min(1,lullK+dt/1.5):Math.max(0,lullK-dt/.3);if(!(lullK>.02)||!Hue||!Hue.shadeColor||!Ink||!Ink.raw)return;
    e=lullK*lullK*(3-2*lullK);tone=Hue.shadeColor(s,Arcade.STAGES).split(',').map(function(c){return Math.round(c*.42);}).join(',');k=(1-.45*(NIGHT[s.stageIndex]||0))*e;Ink.raw(1);ctx.globalAlpha=1;
    g=ctx.createLinearGradient(0,0,W,0);[[0,.62],[.2,.3],[.4,.1],[.6,.1],[.8,.3],[1,.62]].forEach(function(v){g.addColorStop(v[0],'rgba('+tone+','+(v[1]*k).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-24,-24,W+48,H+48);cover(g);
    g=ctx.createLinearGradient(0,-24,0,H+24);[[0,.6],[.16,.42],[.42,.06],[.72,0],[1,.4]].forEach(function(v){g.addColorStop(v[0],'rgba('+tone+','+(v[1]*k).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-24,-24,W+48,H+48);cover(g);
    Ink.raw(-1);ctx.globalAlpha=1;
  }
  function drawDusk(s){
    var b=s.boss,q=Math.min(3,scar.q),on=openK*openK*(3-2*openK),tone,g,k,top;if(!b||!b.present||b.mid||!Hue||!Hue.shadeColor||lite||!Ink||!Ink.raw||!(on>.02))return;
    tone=Hue.shadeColor(s,Arcade.STAGES).split(',').map(Number);var mid=(tone[0]+tone[1]+tone[2])/3;tone=tone.map(function(c){return Math.round(Math.max(0,mid+(c-mid)*1.6)*(.66-.08*q));}).join(','); // 깊어질수록 잿빛이 아니라 그곳의 색이 짙어진다
    k=on*(.28+.19*q);top=on*(.18+.16*q);Ink.raw(1);ctx.globalAlpha=1;
    g=ctx.createLinearGradient(0,0,W,0);SIDE_DUSK.forEach(function(e){g.addColorStop(e[0],'rgba('+tone+','+(e[1]*k).toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-24,-24,W+48,H+48);cover(g);
    g=ctx.createLinearGradient(0,-24,0,H+24);[[0,top],[.13,top*.62],[.3,0],[.8,0],[1,top*1.1]].forEach(function(e){g.addColorStop(e[0],'rgba('+tone+','+e[1].toFixed(3)+')');});ctx.fillStyle=g;ctx.fillRect(-24,-24,W+48,H+48);cover(g);
    if(q>.02){duskClouds(ctx,q*on,tone);if(aroundOn)aroundOver.push([null,1,function(c){duskClouds(c,q*on,tone);}]);}
    Ink.raw(-1);ctx.globalAlpha=1;
  }
  var SIDE_DUSK=[[0,1],[.1,.74],[.22,.3],[.34,0],[.66,0],[.78,.3],[.9,.74],[1,1]];
  // 깨진 단계마다 두 옆에서 피어오르는 먹구름: 첫 번째는 아래, 두 번째는 가운데, 세 번째는 위에 자리 잡고 천천히 숨 쉰다
  function duskClouds(c,q,tone){
    var puff=global.HapilInkFx,n,sd,p,y,x,w;if(!puff||!puff.ready||!puff.ready())return;
    for(n=0;n<3;n++){p=Math.max(0,Math.min(1,q-n));if(p<=0)break;p=p*p*(3-2*p);for(sd=0;sd<2;sd++){y=[H*.74,H*.47,H*.2][n]+(sd?34:-18)+(1-p)*90+Math.sin(visual*.5+n*2+sd)*5;x=(sd?W+18:-18)+(sd?-1:1)*(p*22+Math.sin(visual*.37+n+sd*2)*4);w=104+14*n;
      puff.put(c,'smoke',x,y,w,{mid:true,wide:1.15,rot:(sd?-1:1)*(.5+.2*n)+Math.sin(visual*.2+n)*.06,flip:!!sd,alpha:.62*p});puff.put(c,'smoke',x+(sd?14:-14),y+46,w*.8,{mid:true,wide:1.3,rot:(sd?1:-1)*.3,flip:!sd,alpha:.5*p});}}
  }
  // 고리 한 겹: 떨어져 나간 조각의 자리는 비우고, 조각은 제 자리에서 밀려나 기운 채 옅게 남는다
  function drawBrokenRing(img,half,k){
    var n=Math.min(4,Math.ceil(scar.q-.01)),i,a,w,p,keep=ctx.globalAlpha,R=half*1.2;
    if(n<1){ctx.drawImage(img,-half,-half,half*2,half*2);return;}
    function gapAt(i){return (i*2.399+k*1.7+.5)%TAU;}function gapWide(i){return .72+.3*hash01(i*7+k*3+1);}
    // 금 간 자리: 곧은 부채꼴로 자르면 글자가 자로 잘린 듯 끊긴다(1-2 27차 준비). 조각과 남은 고리가 같은 들쭉날쭉한 금을 나눠 갖는다
    function shard(i,from,to,fs,ts){var q,rr,aa;ctx.beginPath();ctx.moveTo(0,0);for(q=0;q<=7;q++){rr=R*(.44+.08*q);aa=from+(hash01(i*31+fs*13+q*5+k)-.5)*.17;ctx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr);}ctx.arc(0,0,R,aa,to);for(q=7;q>=0;q--){rr=R*(.44+.08*q);aa=to+(hash01(i*31+ts*13+q*5+k)-.5)*.17;ctx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr);}ctx.closePath();ctx.clip();}
    ctx.save();
    for(i=0;i<n;i++){a=gapAt(i);w=gapWide(i);shard(i,a+w/2,a-w/2+TAU,1,0);}
    ctx.drawImage(img,-half,-half,half*2,half*2);ctx.restore();
    for(i=0;i<n;i++){a=gapAt(i);w=gapWide(i);p=Math.max(0,Math.min(1,scar.q-i));p=1-Math.pow(1-p,2);ctx.save();ctx.globalAlpha=keep*(1-.45*p);ctx.translate(Math.cos(a)*half*.24*p,Math.sin(a)*half*.24*p);
      ctx.translate(Math.cos(a)*half*.8,Math.sin(a)*half*.8);ctx.rotate((i%2?-.3:.26)*p);ctx.translate(-Math.cos(a)*half*.8,-Math.sin(a)*half*.8);
      shard(i,a-w/2,a+w/2,0,1);ctx.drawImage(img,-half,-half,half*2,half*2);ctx.restore();}
  }
  var ringPass=false;
  function drawRuneBarrier(s,bx,by,size){
    if(s.figures.some(function(f){return f.kind==='runes';}))return; // 한자문 고리 공격이 뜬 동안 장식 고리는 비킨다(같은 고리가 커져 공격이 된다)
    var ink=mix('#a776ff',themeColor(s).slice(0,7),.4),actor=s.boss.actor,key=ink+actor+(compact?'c':''),rings=runeRings[key];
    if(!rings){runeRings={};rings=runeRings[key]=RUNE_RADII.map(function(r,k){return k<(compact?2:3)?overInk(buildRuneRing(r,RUNE_BAND[k],k+1,ink,actor)):null;});} // 지금 보스의 고리만 쥔다(예전에는 만난 보스마다 3~5MB 씩 끝까지 쌓였다)
    var count=lite?1:compact?2:3,k0=size/190*(compact?.9:1); // 모바일은 바깥 고리를 빼고 조금 작게: 화면 위 1/3을 덮지 않게
    var card=s.stage==='card',duck=(card?runeDuck(s,bx,by,RUNE_RADII[count-1]*k0):1)*(Cues?Cues.decorFade(s):1),alpha=(card?(compact?.6:.5):.12)*duck;
    if(aroundOn&&!ringPass&&by-RUNE_RADII[count-1]*k0*1.1<EDGE_TOP)aroundOver.push([null,1,function(){ringPass=true;Ink.raw(-1);try{drawRuneBarrier(s,bx,by,size);}finally{Ink.raw(1);ringPass=false;}}]); // 판 위로 넘어간 고리도 여백에 이어진다(1-1: 위쪽 호가 안개에 잘려 동그라미가 열려 보였다)
    var room=Math.min(bx,W-bx,by+60); // 보스에서 플레이필드 가장자리(양옆·위)까지의 거리
    ctx.save();if(!Ink)ctx.globalCompositeOperation='lighter';
    for(var k=0;k<count;k++){var img=rings[k],half=img.width/scale/2,breathe=1+.05*Math.sin(visual*1.25+k*2.1),r=RUNE_RADII[k]*k0*breathe;
      var edge=Math.max(0,Math.min(1,(room+30-r*.55)/(r*.45))); // 가장자리에 잘리는 고리는 잘린 만큼 흐리게
      if(edge<=0)continue;
      ctx.save();ctx.translate(bx,by);ctx.rotate(visual*RUNE_SPIN[k]+k);ctx.scale(k0*breathe,k0*breathe);
      ctx.globalAlpha=alpha*RUNE_ALPHA[k]*edge*(.82+.18*Math.sin(visual*1.25+k*2.1));drawBrokenRing(img,half,k);ctx.restore();}
    ctx.restore();ctx.globalAlpha=1;
  }
  /* 보스 몸 녹이기(사용자 11-16 "보스가 구름에 반짤린 그낌이아니라 녹아든 느낌이 들도록"): 보스만 보스 둘레 작은 판에 따로 그리고,
     Ink.melt 로 아랫몸을 번진 먹 가장자리 모양으로 지운 뒤 화면에 얹는다. 그 위에 발치 구름과 옅은 앞 구름이 덮어 몸이 구름 속으로 스민다. */
  var meltLayer=null,meltBox=null;
  function meltBegin(x,y,tall){
    bossDraw.layerOk=false;bossDraw.live=null; // the layer is about to hold something else
    if(!(Ink&&Ink.melt)||!ctx.getTransform)return null;var T=ctx.getTransform();if(T.b||T.c)return null;
    var x0=Math.floor(T.a*(x-tall*1.7)+T.e),y0=Math.floor(T.d*(y-tall*1.05)+T.f),w=Math.ceil(T.a*tall*3.4),h=Math.ceil(T.d*tall*1.9);
    // Phones: keep only the part of the box that is on the canvas (the box is 3.4 bodies wide, mostly off screen) and clear only that part.
    var cx=Math.max(0,x0),cy=Math.max(0,y0);var cv=ctx.canvas||canvas;w=Math.min(x0+w,cv.width)-cx;h=Math.min(y0+h,cv.height)-cy;x0=cx;y0=cy;if(!(w>0&&h>0))return null;
    if(!meltLayer)meltLayer=document.createElement('canvas');if(meltLayer.width<w||meltLayer.height<h){meltLayer.width=Math.max(w,meltLayer.width);meltLayer.height=Math.max(h,meltLayer.height);}
    var l=meltLayer.getContext('2d');l.setTransform(1,0,0,1,0,0);l.globalAlpha=1;l.globalCompositeOperation='source-over';l.filter='none';l.clearRect(0,0,w,h);l.setTransform(T.a,0,0,T.d,T.e-x0,T.f-y0);
    meltBox={x:x0,y:y0,w:w,h:h};var keep=ctx;ctx=l;return keep;
  }
  /* 바닥에 흐르는 먹: 보스의 옷자락에서 풀려 나오고, 영웅과 보스가 지나가면 밀리고, 몹이 터지면 튄다. 예고와 탄보다 아래에 옅게 깐다. */
  function inkFlows(){return !!Living&&!lite&&!calmMotion;}
  /* 필살기: 영웅의 인주가 물에 풀린다. 서하는 시곗바늘처럼 한 번 쓸고, 기억사수는 위로 솟구친다. */
  function bombInk(s){
    if(!inkFlows())return;var p=s.player,seo=isSeoha(s.hero),i,a,c,d;
    if(seo)for(i=0;i<17;i++){a=-3.5+i*.18;c=Math.cos(a);d=Math.sin(a);var far=46+i*5.6; // 서하: 시곗바늘이 쓸고 간 한 획. 영웅을 고리로 두르지 않고, 위로 갈수록 멀어지며 풀린다
      Living.drop(p.x+c*far,p.y-20+d*far,8.5+i*.5,-1.15,{fx:-d*(240+i*24)+c*70,fy:c*(240+i*24)+d*70});if(i%4===1)Living.drop(p.x+c*130,p.y-120+d*130,60,0,{fx:-d*420,fy:c*420});}
    else for(i=0;i<9;i++){a=i*TAU/9;c=Math.cos(a);d=Math.sin(a);
      Living.drop(p.x+c*26,p.y-26+d*14,11,-1,{fx:c*170,fy:-760-90*(i%3)});if(i<4)Living.drop(p.x+(i-1.5)*60,p.y-90,50,0,{fx:0,fy:-520});}
  }
  var inkBefore={hx:0,hy:0,bx:0,by:0,who:'',stage:-1};
  function flowInk(s,elapsed){
    if(!inkFlows())return;var q=inkBefore,p=s.player,b=s.boss,dt=Math.min(.05,elapsed),here=b.present&&!b.leaving&&b.y>-20,f=1/Math.max(.008,dt),vx,vy,tall,calm,i,a;
    if(q.stage!==s.stageIndex){Living.dryUp();q.stage=s.stageIndex;q.hx=p.x;q.hy=p.y;}
    if(mode==='playing'&&dt>0){
      vx=(p.x-q.hx)*f;vy=(p.y-q.hy)*f;if(vx*vx+vy*vy>400)Living.drop(p.x,p.y+6,22,0,{fx:clampTo(vx*.35,160),fy:clampTo(vy*.35,160)});
      if(here){tall=bossDraw.height||200;calm=s.swampHands&&s.swampHands.phase==='warn'||Phase2&&Phase2.active(s)?.5:1; // 큰 예고가 깔린 동안은 먹을 옅게 푼다
        if(q.who!==b.actor){q.who=b.actor;q.bx=b.x;q.by=b.y;}
        vx=clampTo((b.x-q.bx)*f,260);vy=clampTo((b.y-q.by)*f,200);
        for(i=0;i<5;i++){a=visual*(1.1+i*.31)+i*2.1;Living.drop(b.x+(i-2)*tall*.1+Math.sin(a)*tall*.05,b.y+tall*(.22+.05*Math.cos(a*1.3)),tall*.034,dt*(b.mid?13:20)*calm,{fx:vx*.62+(i-2)*22+Math.sin(a*2.3)*120,fy:vy*.62+34+Math.cos(a*1.6)*70});}
        q.bx=b.x;q.by=b.y;}else q.who='';
      q.hx=p.x;q.hy=p.y;Living.flow(dt);
    }
    if(Ink&&Ink.raw)Ink.raw(1);ctx.globalAlpha=.76;Living.pour(ctx,.86);ctx.globalAlpha=1;if(Ink&&Ink.raw)Ink.raw(-1);
  }
  function clampTo(v,m){return v>m?m:v<-m?-m:v||0;}
  /* 몸 층을 GPU 로 한 번 휜다. 가벼운 화면(lite)과 움직임 줄이기에서는 쓰지 않고, 못 쓰면 예전 그림이 그대로 나온다. */
  function liveBody(x,y,tall){
    var s=state,b=s&&s.boss;if(!Living||!b||lite||calmMotion)return null;
    var struck=recoil.actor===b.actor&&recoil.start===s.tick&&liveHit!==s.tick;if(struck)liveHit=s.tick;var T=ctx.getTransform();
    return Living.body(meltLayer,meltBox,{who:b.actor,x:x,y:y,tall:tall,scale:T.a,dx:T.e,dy:T.f,time:visual,seed:hash(b.actor)%628/100,since:bossPose.actor===b.actor&&bossPose.until>=0?s.tick-bossPose.start:-1,rage:b.mid?0:Math.min(1,((Arcade.SEGMENTS[s.seg]||{}).formNo|0)/3),hit:struck,hitX:0,hitY:.12});
  }
  var liveHit=-1;
  /* 어깨빛(1-2 16차 심사 구도·조명·미술: 짙은 배경과 제 공격 앞에서 보스 윤곽이 묻힌다): 몸의 그림자를 절반 크기로 떠 종이빛으로 물들이고, 몸 밑에서 위쪽으로만 조금 비어져 나오게 세 번 놓는다.
     위에서 드는 빛처럼 머리와 어깨에만 얇게 선다. 밝은 바탕에서는 저절로 보이지 않고, 몸을 두르는 고리가 아니다 */
  var BODY_RIM=[[0,-1.5],[1.5,-.7]],rimShade=null,rimOk=false,rimSide=-1,rimTone='255,250,236';
  function bakeRim(src){
    rimOk=false;if(!Ink||!Ink.raw||lite||!meltBox||!src)return;var w=Math.ceil(meltBox.w/2),h=Math.ceil(meltBox.h/2),g;
    if(!rimShade||rimShade.width<w||rimShade.height<h){var ow=rimShade?rimShade.width:0,oh=rimShade?rimShade.height:0;dropCanvas(rimShade);rimShade=offscreen(Math.max(w,ow),Math.max(h,oh));}
    g=rimShade.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(src,0,0,meltBox.w,meltBox.h,0,0,w,h);Ink.raw(1);g.globalCompositeOperation='source-in';g.fillStyle='rgb('+rimTone+')';g.fillRect(0,0,w,h);Ink.raw(-1);rimOk=true;
  }
  function bossRim(alpha){ // 화면 좌표에서(setTransform 1) 부른다
    if(!rimOk||!(alpha>.02))return;var w=Math.ceil(meltBox.w/2),h=Math.ceil(meltBox.h/2);ctx.globalAlpha=alpha;for(var i=0;i<BODY_RIM.length;i++)ctx.drawImage(rimShade,0,0,w,h,meltBox.x+BODY_RIM[i][0]*rimSide*scale,meltBox.y+BODY_RIM[i][1]*scale,meltBox.w,meltBox.h);
  }
  /* 그곳의 빛을 입은 몸(1-2 21차 심사 조명 "어느 스테이지에서나 보스와 몹이 같은 잿빛 먹이다"): 빛이 드는 쪽 어깨에는 그 부의 옅은 빛을, 그늘진 아랫몸에는 깊은 색을 먹 위에 얇게 물들인다. 몸 층 안에서만 칠하니 둘레로 새지 않는다 */
  function bodyLight(l,x,y,tall){
    var s=state,g,side,tone,deep,k=1-.72*(bossDraw.pale||0);if(!s||lite||!Hue||!s.hue||!Hue.ready()||!Ink.raw)return;tone=Hue.mistColor(s,Arcade.STAGES);deep=Hue.shadeColor(s,Arcade.STAGES).split(',').map(function(v){return Math.round(v*.34);}).join(',');side=s.stageIndex&1?1:-1; // 그늘 색을 그대로 얹으면 먹이 그 색만큼 떠올라 몸이 잿빛이 됐다(1-2 23차 심사 조명): 삼분의 일로 눌러 얹는다
    l.save();Ink.raw(1);l.globalCompositeOperation='source-atop';l.globalAlpha=1;
    g=l.createRadialGradient(x+side*tall*.42,y-tall*.56,0,x+side*tall*.42,y-tall*.56,tall*.86);g.addColorStop(0,'rgba('+tone+','+(.12*k).toFixed(3)+')');g.addColorStop(.4,'rgba('+tone+','+(.03*k).toFixed(3)+')');g.addColorStop(1,'rgba('+tone+',0)');l.fillStyle=g;l.fillRect(x-tall*1.7,y-tall*1.05,tall*3.4,tall*1.9);
    g=l.createLinearGradient(x+side*tall*.3,y-tall*.2,x-side*tall*.34,y+tall*.4);g.addColorStop(0,'rgba('+deep+',0)');g.addColorStop(1,'rgba('+deep+','+(.2+.16*k).toFixed(3)+')');l.fillStyle=g;l.fillRect(x-tall*1.7,y-tall*1.05,tall*3.4,tall*1.9);
    Ink.raw(-1);l.restore();
  }
  /* 모서리의 빛(1-2 22차 심사 조명 "보스가 그 장소의 빛을 받지 않아 오려 붙인 느낌이 난다"): 시트의 흰 테는 어느 무대에서나 똑같이 몸을 둘렀다.
     빛이 드는 쪽 모서리에는 그곳의 빛을 얇게 걸고, 반대쪽 모서리는 그곳의 그늘에 잠기게 한다. 몸의 그림자를 절반 크기로 떠 조금 비껴 지운 초승달 두 장이다 */
  var EDGE=[[1.9,.74],[1.9,.6]],edgeCanvas=null;
  function edgeLight(l){
    var s=state,i,g,w,h,d,tone,seen;rimSide=s&&(lightSide(s.stageIndex)||(s.stageIndex&1?1:-1));rimTone='255,250,236';if(!s||lite||!meltBox||!Hue||!s.hue||!Hue.ready()||!Ink.raw)return;
    var L=global.HapilInkLight,lp=L&&L.PARTS[NIGHT[s.stageIndex]?4:LIGHT_AS[s.stageIndex]||(Arcade.STAGES[s.stageIndex]||{}).part];rimTone=Hue.glintColor(s,Arcade.STAGES,lp&&lp.lit);
    w=Math.ceil(meltBox.w/2);h=Math.ceil(meltBox.h/2);if(!edgeCanvas||edgeCanvas.width<w||edgeCanvas.height<h){var ow=edgeCanvas?edgeCanvas.width:0,oh=edgeCanvas?edgeCanvas.height:0;dropCanvas(edgeCanvas);edgeCanvas=offscreen(Math.max(w,ow),Math.max(h,oh));}
    g=edgeCanvas.getContext('2d');l.save();l.setTransform(1,0,0,1,0,0);Ink.raw(1);
    for(i=0;i<2;i++){d=EDGE[i][0]*scale*.5*(i?-1:1);tone=i?Hue.shadeColor(s,Arcade.STAGES):rimTone;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
      g.globalCompositeOperation='copy';g.drawImage(l.canvas,0,0,meltBox.w,meltBox.h,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle='rgb('+tone+')';g.fillRect(0,0,w,h);
      g.globalCompositeOperation='destination-out';g.drawImage(l.canvas,0,0,meltBox.w,meltBox.h,-rimSide*d,d*.8,w,h);
      l.globalCompositeOperation='source-atop';l.globalAlpha=EDGE[i][1];l.drawImage(edgeCanvas,0,0,w,h,0,0,meltBox.w,meltBox.h);}
    Ink.raw(-1);l.restore();
  }
  function meltEnd(main,x,y,tall,alpha){
    var l=ctx;ctx=main;bodyLight(l,x,y,tall);edgeLight(l);Ink.melt(l,x,y,tall,visual);
    /* 위에서 내려오는 동안 머리가 판 윗변에서 칼로 자른 듯 끊겼다(1-1 6차 심사). 윗변에 걸친 몸은 안개에서 풀려 나오듯 스며 있다가 다 내려오면 또렷해진다 */
    var peep=meltBox.y<=0&&Ink&&!lite?Math.min(1,(tall*.5-y)/24):0;if(peep>0){var pz=main.getTransform().d,pg=l.createLinearGradient(0,0,0,58*pz);pg.addColorStop(0,'rgba(0,0,0,'+peep+')');pg.addColorStop(.35,'rgba(0,0,0,'+(.72*peep)+')');pg.addColorStop(1,'rgba(0,0,0,0)');l.save();l.setTransform(1,0,0,1,0,0);l.globalAlpha=1;l.globalCompositeOperation='destination-out';l.fillStyle=pg;l.fillRect(0,0,meltBox.w,58*pz);l.restore();}
    var live=bossDraw.live=liveBody(x,y,tall);
    bakeRim(live||meltLayer);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';bossRim(.85*alpha);ctx.globalAlpha=alpha;ctx.drawImage(live||meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);ctx.restore();
  }
  /* 패턴 중에는 탄을 그린 뒤 보스를 반투명으로 한 번 더 얹어, 보스 몸 위에서 나온 탄 덩어리 속에서도 보스 윤곽이 읽히게 한다. */
  var bossDraw={pale:0,on:false,castAlpha:0,layerOk:false,live:null};
  function drawBossOver(s){
    var b=s.boss;if(!bossDraw.on||!b.present||b.leaving||s.stage!=='card'||(V44R&&V44R.inFront(s))){bossDraw.on=false;return;}
    // 종이빛 안개(drawBossClear)가 몸까지 덮은 만큼 몸을 되살린다: 안개가 천천히 걷히는 동안 몸만 옅게 얹어 공격할 때마다 보스가 잿빛으로 바랬다(1-2 19차 심사 미술 '먹 농도가 자세마다 다름')
    // The body was already drawn underneath. Ease just this second pass so the cast stays visible below the bullets.
    var over=V44R&&V44R.covered?V44R.covered(s):0,echo=Math.max(.55-.34*bossDraw.castAlpha,.8*over,Math.min(.98,2.4*bossClear))*(V44R?V44R.bossAlpha(s):1)*(HeroFx&&HeroFx.strikeLevel?1-.9*HeroFx.strikeLevel():1); // 필살기 마지막 한 획이 꽂힌 순간에는 물러난다: 획이 몸 위로 지나가야 맞은 것으로 읽힌다
    // The melted body from the first pass is still in the layer, so lay it again at the echo strength instead of drawing and melting it twice (light graphics since 12-11, every phone since 12-31).
    var live=bossDraw.live; // 휜 몸도 방금 그린 것을 그대로 다시 얹는다
    if(bossDraw.layerOk&&meltBox){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';if(over>.1)bossRim(.8*echo*over);ctx.globalAlpha=echo;ctx.drawImage(live||meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);ctx.restore();ctx.globalAlpha=1;bossDraw.on=false;return;}
    var tall=bossDraw.height,main=meltBegin(bossDraw.x,bossDraw.y,tall);
    ctx.save();ctx.globalAlpha=main?1:echo;ctx.translate(bossDraw.x,bossDraw.y);if(bossDraw.tilt)ctx.rotate(bossDraw.tilt);ctx.scale(bossDraw.sx,bossDraw.sy);
    drawArt(bossKey(s),0,0,false,themeColor(s),bossDraw.phase,bossDraw.motion,bossDraw.face,null,tall);ctx.restore();
    if(main&&blow)inkBody();if(main)meltEnd(main,bossDraw.x,bossDraw.y,tall,echo);ctx.globalAlpha=1;bossDraw.on=false; // 먹구름에 녹은 아랫몸은 탄 위로도 녹은 채 비친다(곧게 자르지 않는다)
  }
  /* 유혹의 장막(색욕 보스, 11-14): 화면 양옆에 드리운 분홍 비단. 그림일 뿐 맞지 않는다(엔진의 충돌에 없다). 탄보다 먼저(아래에) 옅게 그린다. */
  function drawVeil(s){
    if(s.veilTick===undefined||s.tick-s.veilTick>2)return;
    // 심사(색욕 1차): 장막이 붉은 커튼 배경에 묻힌다 → 더 짙게, 가장자리에 흰빛 분홍 선을 그어 '천의 끝'이 읽히게. 그래도 탄보다 아래, 맞지 않는다.
    ctx.save();
    for(var side=0;side<2;side++)for(var k=0;k<3;k++){var w=58-k*14,x0=side?W-w:0,g=ctx.createLinearGradient(side?W:0,0,side?W-w-24:w+24,0),edge=[];
      g.addColorStop(0,'rgba(255,120,190,'+(.34-k*.08)+')');g.addColorStop(1,'rgba(255,120,190,0)');ctx.fillStyle=g;ctx.globalCompositeOperation='lighter';
      ctx.beginPath();ctx.moveTo(side?W:0,0);for(var y=0;y<=H;y+=24){var sw=Math.sin(visual*(.9+k*.3)+k+side*2)*10*Math.sin(y*.012+visual),xx=side?x0-sw:x0+w+sw;edge.push(xx,y);ctx.lineTo(xx,y);}ctx.lineTo(side?W:0,H);ctx.closePath();ctx.fill();
      if(k===0){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.55;ctx.strokeStyle='#ffd6ea';ctx.lineWidth=1.4;ctx.beginPath();for(var e=0;e<edge.length;e+=2)ctx[e?'lineTo':'moveTo'](edge[e],edge[e+1]);ctx.stroke();ctx.globalAlpha=1;}}
    ctx.restore();
  }
  /* 환영 분신: 엔진이 세운 분신 자리(s.clones)에 보스 그림을 반투명으로 겹쳐 그린다. 뒤에 분홍 빛무리를 깔아 '가짜지만 서 있는' 것이 읽히게 한다(심사 색욕 1차).
     분신 자체는 맞지 않고, 분신이 쏘는 탄만 맞는다. */
  function drawIllusions(s){
    if(!s.clones||s.clonesTick===undefined||s.tick-s.clonesTick>2||!s.boss.present)return;
    var art=bossKey(s),height=fieldHeight(art,tallOf(art,s.boss.mid));
    for(var k=0;k<s.clones.length;k++){var c=s.clones[k],cx=finite(c.x,W/2),cy=finite(c.y,120)+Math.sin(visual*2.2+k)*4,flick=.5+.12*Math.sin(visual*6+k*2),gl=ctx.createRadialGradient(cx,cy,6,cx,cy,70);
      gl.addColorStop(0,'rgba(255,110,200,.42)');gl.addColorStop(1,'rgba(255,110,200,0)');ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=gl;ctx.fillRect(cx-70,cy-70,140,140);ctx.restore();
      ctx.save();ctx.globalAlpha=flick;ctx.translate(cx+Math.sin(visual*9+k)*1.5,cy);ctx.scale(.82,.82);drawArt(art,0,0,false,'#c070ff',0,'',k?-1:1,null,height);ctx.restore();}
    ctx.globalAlpha=1;
  }
  function deepShade(bx,fy,tall){var dk=ctx.createRadialGradient(bx,fy,tall*.12,bx,fy,tall*.78);dk.addColorStop(0,'rgba(22,16,20,.42)');dk.addColorStop(.6,'rgba(22,16,20,.2)');dk.addColorStop(1,'rgba(22,16,20,0)');ctx.fillStyle=dk;ctx.fillRect(bx-tall,fy-tall,tall*2,tall*2);}
  var backlightSprites={};
  function backlightSprite(tc,bright){var key=tc+(bright?'!':''),c=backlightSprites[key];if(c)return c;
    c=backlightSprites[key]=offscreen(128,128);var g=c.getContext('2d'),gr=g.createRadialGradient(64,64,64*8/118,64,64,64);gr.addColorStop(0,tc+(bright?BACKLIGHT_BRIGHT:'66'));gr.addColorStop(.6,tc+(bright?'0c':'22'));gr.addColorStop(1,tc+'00');g.fillStyle=gr;g.fillRect(0,0,128,128);return c;}
  var BACKLIGHT_BRIGHT='26'; // 금빛·흰빛 테마는 역광이 가산되면 보스 뒤가 하얗게 탄다(심사: 탐욕 보스 금빛 과노출)
  var BOSS_BEAM_POSE=96; // 레이저·문양을 부르는 공격 자세 길이(틱)
  var BOSS_BEAM_HOLD=240,BOSS_POSE_FADE=2; // 빛줄기 동안 자세를 붙드는 최대 길이, 동작이 바뀔 때 겹쳐 녹이는 틱(1-2 13차 심사: 다섯 틱은 두 사람이 겹쳐 서 보였다)
  function beamsLive(s){var i;for(i=0;i<s.lasers.length;i++){var l=s.lasers[i];if(l.age<l.warn+(l.active||0))return true;}for(i=0;i<s.figures.length;i++){var f=s.figures[i];if(f.age<(f.warn||0)+(f.active||0))return true;}return false;}
  var bossArt={actor:'',keep:{}}; // 지금 보스 그림을 쥐어 둔다: 마지막 패턴이 깨진 그 틱에 다음 스테이지로 넘어가며 그림을 놓아도 쓰러짐은 이 그림으로 그린다
  /* 큰 공격 앞의 몸짓(12-26 심사: 보스가 가만히 선 채 바닥에서만 일이 벌어져 '저 보스가 친다'가 안 읽혔다).
     한 방 앞 CALL_RISE 틱 동안 몸을 일으키고, 꽂히는 틱에 내리누른다. 그림만 움직인다(맞는 자리는 그대로). */
  var CALL_RISE=40;
  function bossCall(s){
    var c=!calmMotion&&Phase2&&Phase2.cue&&s.stage==='card'?Phase2.cue(s):null;if(!c)return null;
    var g=c.gone,rise=Math.max(0,1-c.wait/CALL_RISE),again=Math.min(1,g/18),up=rise*rise*(3-2*rise)*again,
      drop=g<26?Math.exp(-g/6)*Math.cos(g*.32):0,lift=g<3?(1-g/3):0; // 내리치는 데 세 틱
    return {on:rise>0||g<24,rise:rise,gone:g,dy:-12*up+(g<26?15*drop*(1-lift)-12*lift:0),sx:1-.03*up+.05*drop*(1-lift)-.03*lift,sy:1+.055*up-.06*drop*(1-lift)+.055*lift};
  }
  /* 고유 공격의 몸짓(1-1 12차 심사): 예고 동안 칠 자리 반대쪽으로 몸을 젖혀 일으키고, 맞는 틱에 그쪽으로 꽂아 누른다. 그림만 움직인다 */
  /* 공격 그림에서 [무기를 치켜든 칸, 내리친 칸]. 시트마다 차례가 다른데 한 식으로 골라, 칼을 든 보스들은 예고 동안 이미 내리친 자세로 서 있었다(1-2 23차 심사 VFX "몸이 제 공격을 치지 않는다"). 적지 않은 보스는 가운데 칸을 쓴다 */
  var STRIKE_CELL={violet:[0,1],mask:[0,2],p1_staff:[0,1],p1_horn:[0,1],p1_chaser:[0,1],p1_comrade:[0,1],p1_gate:[2,3],balrog:[0,1],lucifer:[0,1],p2_demons:[0,1],p2_belphegor:[0,1],p2_core:[0,2],p2_wrath:[1,2],pride:[0,1],p4_knight:[0,1],insomnia:[0,2],p5_cult:[0,1],siren:[1,3],asmodeus:[1,3],controller:[0,3],p8_brainwashed_elder:[0,1],rian:[2,3]};
  function sigCall(s){
    var S=global.HapilBossSigsV44,c=!calmMotion&&!lite&&S&&S.cue&&s.stage==='card'&&!s.cardEnding&&s.v44?S.cue(s.v44.sig):null;if(!c)return null;
    var g=c.gone,rise=Math.max(0,1-c.wait/CALL_RISE),again=Math.min(1,g/14),up=rise*rise*(3-2*rise)*again,swing=Math.max(0,1-c.wait/3),hit=Math.max(swing,g<24?Math.exp(-g/6)*Math.cos(g*.3):0),
      at=function(x){return x==null?0:Math.max(-1,Math.min(1,(x-s.boss.x)/120));},side=at(c.x),old=at(c.lx),t=c.since,wave,hold=c.live&&t>6?Math.min(1,(t-6)/14)*(1-rise):0,free=!c.live&&c.rest<34?Math.sin(Math.PI*c.rest/34)*(1-rise):0;up*=1-swing;
    wave=hold?Math.sin((t-6)*.2):0; // 내리친 먹이 서 있는 동안 몸으로 밀어붙이며 숨을 몰아쉬고, 걷히면 반대로 몸을 거둔다(1-2 26차 심사 연출·VFX "공격은 움직이는데 보스는 서 있는 그림 같다"). 예전에는 맞는 틱 셋 뒤에야 꽂혔다: 이제 맞는 틱에 이미 꽂혀 있다
    return {on:rise>0||g<22||hold>0,rise:rise,gone:g,swing:swing>0,press:hold>0?t:0,dx:side*(19*hit-11*up)+old*(hold*(6+3*wave)-7*free),dy:-19*up+33*hit+hold*(9+5*wave)-13*free,tilt:side*(.15*hit-.1*up)+old*(hold*(.05+.02*wave)-.06*free),
      sx:1-.05*up+.1*hit+hold*(.03+.022*wave)-.03*free,sy:1+.085*up-.085*hit-hold*(.03+.022*wave)+.045*free}; // 몸짓이 작아 그림만 떨어지고 보스는 서 있는 듯했다(1-2 23차 심사 VFX 24·50·19·43·14스테이지)
  }
  /* 대사를 하는 몸(1-3, 28차 심사 연출 "대사 동안 보스가 멈춰 있다"): 말하는 동안 몸이 말에 맞춰 들썩이고, 첫 대사를 다 말한 박자에 무기를 치켜들었다가 한 번 내리찍는다. 그림만 움직인다 */
  var speechHit='';
  function speechCall(s){
    var en=s.bossEntrance;if(calmMotion||lite||!en||en.segment!==s.seg||s.stage!=='intro'||!en.readyTick||en.enteredTick==null||s.boss.leaving||(Arcade.SEGMENTS[s.seg]||{}).mid)return null;
    var n=entranceLinesOf(s).length,skip=en.speechAdvance||0,age=s.tick-en.enteredTick+skip,whole=en.readyTick-en.enteredTick+skip,shut=Math.max(SPEECH_OPEN+30,whole-ROAR_LEAD);if(!n||age<SPEECH_OPEN||age>shut-14)return null;
    var g=age-(SPEECH_OPEN+((n>1?whole*.5:shut)-SPEECH_OPEN)*.45),r=g<0?Math.max(0,1+g/26):0,up=r*r*(3-2*r),hit=g>=0&&g<30?Math.exp(-g/6.5)*Math.cos(g*.3):0,talk=g<-26?Math.sin((age-SPEECH_OPEN)*.42)*Math.min(1,(age-SPEECH_OPEN)/10):0,key=s.seg+':'+en.enteredTick;
    if(g>=0&&g<8&&speechHit!==key){speechHit=key;if(settings.screenShake)shake=Math.max(shake,4);}
    return {on:r>0||g>=0&&g<24,rise:r,gone:g<0?99:g,swing:g>=0&&g<3,press:0,dx:0,dy:2.2*talk-15*up+21*hit,tilt:.008*talk,sx:1-.04*up+.07*hit,sy:1+.012*talk+.07*up-.07*hit};
  }
  // 몸 가운데에서 머리 끝까지(키의 몇 배): 공격·피격 자세는 선 자세보다 높이 솟는 보스가 있어, 가장 높은 자세에 맞춘다(1-1: 9스테이지 보스의 머리가 판 위 끝에서 잘렸다). 자세가 바뀔 때 몸이 오르내리지 않게 보스마다 한 값이다
  function crownOf(ak){
    for(var k=.5,i=0,im,f;i<2;i++){im=images[ak+(i?'@hit':'@attack')];f=im&&sheetOf(ak+(i?'@hit':'@attack'),im).poseFit;if(f)k=Math.max(k,f[0]/2-f[2]);}
    return Math.min(.6,k*.88);
  }
  /* 영웅 머리 위까지 달려든 보스는 그림만 조금 떠 있다(1-2 18차 심사 네 분야: 52스테이지에서 보스의 몸이 영웅을 통째로 덮었다). 발끝이 맞는 자리에 닿은 것처럼 보이고, 자리와 판정은 그대로다 */
  function heroLift(s,tall){var b=s.boss,p=s.player,side,over;if(s.stage!=='card'||!p)return 0;side=Math.max(0,1-Math.max(0,Math.abs(b.x-p.x)-46)/70);over=b.y+tall*.46-(p.y-56);return Math.max(0,Math.min(tall*.42,over))*side*side*(3-2*side);}
  /* 필살을 맞고도 선 보스의 기세(1-2 20차 심사 연출: 자동 필살 뒤 여섯 칸이 빈 판이었다): 마지막 한 획이 걷히는 박자에 몸을 부풀리며 먹을 터뜨리고 공격 자세를 잡는다. 그림만이다 */
  var FURY_AT=112,FURY=52,furySeen=-1;
  function furyAt(s){var o=s.lastBomb,b=s.boss,k;if(!o||!b||!b.present||b.leaving||s.stage!=='card'||s.cardDown||s.cardEnding)return -1;k=(s.tick-o.tick-FURY_AT)/FURY;return k>=0&&k<1?k:-1;}
  /* 맞은 몸(1-2 23차 심사 연출·VFX "필살을 맞고 0.4초 만에 멀쩡한 자세로 돌아온다", "체력 1%에서도 평소 자세로 서 있다"): 마지막 한 획이 꽂히면 뒤로 밀려나 꺾인 채 버티다 천천히 몸을 세운다.
     마지막 저항의 끝에서는 꺾인 자세로 떨며 버틴다. 그림만이고 판정 자리는 그대로다. {k 밀린 만큼, shiver 떨림} */
  var REEL=1.05,reel={bomb:-1,t0:-9,side:1};
  function reelNow(s){
    if(calmMotion||lite||!Ink||mode!=='playing'||s.stage!=='card'||s.boss.leaving)return null;var h=HeroFx&&HeroFx.strikeAt&&HeroFx.strikeAt(),o=s.lastBomb,u,k=0,w;
    if(h&&h.u>=0&&o&&reel.bomb!==o.tick){reel.bomb=o.tick;reel.t0=visual-h.u;reel.side=o.tick&1?1:-1;}
    u=(visual-reel.t0)/REEL;if(u>=0&&u<1)k=u<.07?u/.07:u<.55?1-.12*(u-.07):Math.pow(1-(u-.55)/.45,1.6)*.94;
    w=s.cardDown&&stand>.3?Math.max(0,Math.min(1,(standQ-.62)/.22)):0;return k>.01||w>.01?{k:k,shiver:w,side:reel.side}:null;
  }
  function drawFury(s,bx,by,tall,k){
    var K=global.HapilInkFx,o=1-Math.pow(1-k,3);if(!Ink||!Ink.raw||lite||!K||!K.finishReady||!K.finishReady())return;
    if(furySeen!==s.lastBomb.tick){furySeen=s.lastBomb.tick;bossPose.start=s.tick;bossPose.beam=false;bossPose.until=s.tick+56;if(!calmMotion&&mode==='playing')shake=Math.max(shake,6);play('inkSwell',bx);}
    ctx.save();Ink.raw(1);K.clump(ctx,bx,by,tall*(.95+.75*o),{rot:s.lastBomb.tick%7,dry:Math.max(0,k*1.5-.2),alpha:.8*(1-k)});K.splash(ctx,bx,by-tall*.1,tall*(1+.9*o),{rot:s.lastBomb.tick%5+1,flip:true,dry:Math.max(0,k*1.5-.1),alpha:.6*(1-k)});Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  function drawBoss(s){
    bossDraw.on=false;
    var b=s.boss;if(!b.present||b.y<-50&&!(s.stage==='intro'&&!b.mid))return;
    var ak=bossKey(s);if(mode==='playing'&&!calmMotion)loomStep(s);useRaw(ak);if(bossArt.actor!==b.actor||bossArt.art!==ak){bossArt={actor:b.actor,art:ak,keep:{}};}['','@death','@hit'].forEach(function(m){var im=images[ak+m];if(im)bossArt.keep[ak+m]=im;});
    var tall=fieldHeight(ak,tallOf(ak,b.mid))*presence(s,ak,b.mid)*(1+.11*Math.sin(Math.PI*Math.sqrt(Math.max(0,furyAt(s))))); // 12-06 심사(연출·구도: 보스가 폭의 1/4~1/3 이라 위압감이 없다) 본보스 그림만 키운다. 판정은 그대로
    if(b.leaving&&fall&&fall.src===b.actor)return; // 쓰러진 보스는 날아가지 않고 drawFall이 그 자리에서 무너뜨린다
    var bob=Math.sin(visual*2.2)*4,size=(b.mid?Ink?146:168:190)+Math.sin(visual*1.3)*10,bx=finite(b.x,W/2),by=finite(b.y,120)+bob-heroLift(s,tall),jv=b.leaving?null:joltNow(),come=arrival(s),way=entryOf(s),ent=entryPose(come,way,tall);if(jv){bx+=jv.x;by+=jv.y;}
    if(s.stage==='intro'&&!b.mid&&!b.leaving)by=Math.max(by,tall*crownOf(ak)+BOSS_CROWN);if(come<1&&way===1)bx+=(hash(b.actor)>>3&1?1:-1)*tall*.5*Math.pow(1-come,2.2);
    if(come<1&&Ink&&Ink.raw){ctx.save();Ink.raw(1);ctx.globalAlpha=cutShade(s);ctx.fillStyle='#14100f';ctx.fillRect(-40,-40,W+80,H+80);Ink.raw(-1);ctx.restore();cover('#14100f',cutShade(s));} // 컷인의 어둠이 걷히는 동안 그 앞에 선다
    // 먹 화면의 적 탄은 검으니 밝은 보스를 누를 까닭이 없다(1-2: 네온 시절의 어둡히기가 남아 종이빛 날개와 갑옷이 잿빛 그림자가 되어 있었다)
    // 역광(backlight): 보스 뒤에 테마색 빛을 깔아 자기 탄 고리 속에서도 몸 윤곽이 뜨게 한다(심사 9차)
    var tc=themeColor(s),bright=paleOf(tc)&&!(Ink&&Ink.mono),glowR=size*.62,rage=furyAt(s);bossAir(s);if(rage>=0)drawFury(s,bx,by,tall,rage);
    if(Ink&&Ink.mono&&Ink.raw){var pr=tall*.62;ctx.save();ctx.globalAlpha=.86;Ink.raw(1);ctx.drawImage(paperLight(),bx-pr,by-pr*.96,pr*2,pr*1.92);Ink.raw(-1);ctx.restore();} // 먹 화면의 역광은 종이빛이다(12-31 심사 "보스가 배경과 같은 중간 회색"): 예전에는 색 바꾸기를 거쳐 보스 뒤가 오히려 잿빛으로 눌렸다
    else if(lite||Ink){ctx.save();if(!Ink)ctx.globalCompositeOperation='lighter';ctx.drawImage(overInk(backlightSprite(tc,bright)),bx-glowR,by-glowR,glowR*2,glowR*2);ctx.restore();} // Light graphics: the same glow, drawn from a picture made once instead of a fresh gradient every frame
    else{var bl=ctx.createRadialGradient(bx,by,8,bx,by,glowR);bl.addColorStop(0,tc+(bright?BACKLIGHT_BRIGHT:'66'));bl.addColorStop(.6,tc+(bright?'0c':'22'));bl.addColorStop(1,themeColor(s)+'00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=bl;ctx.fillRect(bx-glowR,by-glowR,glowR*2,glowR*2);ctx.restore();}
    // 문양 레이저가 켜지면 원래 마법진·룬 결계는 물러난다: 같은 자리에 원이 서너 겹 쌓이면 무엇이 닿는 선인지 안 읽힌다(심사 11-14)
    var sigilOn=false;for(var si=0;si<s.figures.length;si++)if(s.figures[si].sigil&&s.figures[si].age>=s.figures[si].warn*.5){sigilOn=true;break;}
    if(!sigilOn)drawRuneBarrier(s,bx,by,size); // 마법진 바깥을 감싸는 룬 결계
    // 마법진: 방금 쐈으면(bossPose.until) 한 번 크게 밝아지며 부푼다 → 발사 순간이 읽힌다
    var fired=bossPose.actor===b.actor&&s.tick<bossPose.until?Math.min(1,(bossPose.until-s.tick)/56):0,pulse=1+.1*fired;
    ctx.save();ctx.translate(bx,by);ctx.rotate(visual*.5);ctx.scale(pulse,pulse);ctx.globalAlpha=((s.stage==='card'?.45:.2)+.4*fired)*(sigilOn?.22:1)*(Cues?Cues.decorFade(s):1);if(!Ink)ctx.globalCompositeOperation='lighter';
    ctx.drawImage(overInk(b.actor==='p2_wrath'?wrathCircleSprite:circleSprite),-size/2,-size/2,size,size);ctx.restore();
    if(Ink&&Ink.raw&&!lite&&!b.leaving){bossDraw.pale=paleness(ak,images[ak]);bossPool(bx,by-tall*.04,tall,bossDraw.pale*come);}
    var tr=s.wrathTraverse;if(tr&&!tr.done&&tr.seg===s.seg&&b.actor==='p2_wrath'&&Arcade.WRATH_WAYPOINTS){
      var dst=Arcade.WRATH_WAYPOINTS[tr.index];if(dst){var ang=Math.atan2(dst[1]-by,dst[0]-bx),ex=dst[0],ey=dst[1];
        // Native Ink keeps this exact warning token vermilion (mono 2). A paper under-stroke
        // separates the cue from the rune wheel without bypassing Ink in any palette.
        if(hazardBrush())Hazards.path(ctx,Brush,bx,by,ex,ey,{width:3.4,tip:15,alpha:tr.active?.45:.95});else{
        ctx.save();ctx.globalAlpha=tr.active?.4:.9;ctx.lineJoin='round';
        function cueStroke(){ctx.strokeStyle='#f2e9d6';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#c2362a';ctx.lineWidth=2;ctx.stroke();}
        ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(ex,ey);cueStroke();
        ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(ex-10*Math.cos(ang-.55),ey-10*Math.sin(ang-.55));ctx.lineTo(ex,ey);ctx.lineTo(ex-10*Math.cos(ang+.55),ey-10*Math.sin(ang+.55));cueStroke();ctx.restore();}}
    }
    var bp=bossPose;if(bp.actor!==b.actor){bp.actor=b.actor;bp.x=bx;bp.n=s.n;bp.until=-1;bp.start=0;bp.side=0;bp.born=s.enemyShotsBorn|0;bp.nl=s.lasers.length;bp.nf=s.figures.length;bp.acc=0;bp.at=s.tick;bp.beam=false;bp.m='';bp.pm='';bp.mt=-99;}if(s.tick<bp.start){bp.until=-1;bp.start=0;} // 같은 보스로 다시 시작하면 시계가 되돌아간다
    var bdx=bx-bp.x;bp.x=bx;if(Math.abs(bdx)>.3){bp.side=10;bp.dir=bdx<0?-1:1;}else if(bp.side>0)bp.side--;
    var fresh=Math.max(0,(s.enemyShotsBorn|0)-(bp.born|0))+(s.lasers.length>(bp.nl|0)?6:0)+(s.figures.length>(bp.nf|0)?6:0),gap=Math.max(0,Math.min(30,s.tick-(bp.at|0)));
    bp.acc=s.stage==='card'?(bp.acc||0)*Math.pow(.9,gap)+fresh:0;bp.born=s.enemyShotsBorn|0;bp.nl=s.lasers.length;bp.nf=s.figures.length;bp.at=s.tick;
    var beam=s.lasers.length>(bp.nl0|0)||s.figures.length>(bp.nf0|0);bp.nl0=s.lasers.length;bp.nf0=s.figures.length;
    var en=s.bossEntrance;if(en&&en.segment===s.seg&&en.readyTick&&s.stage==='intro'&&s.tick>=en.readyTick-ROAR_LEAD-12&&s.tick<en.readyTick&&bp.until<s.tick){bp.start=s.tick;bp.beam=false;bp.until=s.tick+56;} // 대사가 끝나는 박자에 몸짓이 나오고 그대로 첫 공격으로 이어진다(12-31 심사 연출)
    // 깃발을 치켜드는 예비 동작은 분대 사격의 실제 지휘 신호에서 시작한다.
    var captainCommand=b.actor==='p6_nightmare_captain'&&b.commandSeg===s.seg&&b.commandTick>0;
    var captainOrder=captainCommand&&b.commandTick>bp.start&&s.tick-b.commandTick<56;
    var captainFiring=captainCommand&&b.commandFireTick>=b.commandTick&&s.tick-b.commandFireTick<20;
    if(s.stage==='card'&&s.jabCue&&s.jabCue.from>=bp.until&&!captainOrder){bp.start=s.jabCue.from;bp.beam=false;bp.until=bp.start+56;bp.acc=0;bp.n=s.n;} // 가벼운 공격은 예고와 함께 공격 자세를 시작한다
    if(s.stage==='card'&&(captainOrder||(s.n-bp.n>=6||bp.acc>=6)&&!(s.tick<bp.until&&s.tick>=bp.start))){bp.start=captainOrder?b.commandTick:s.tick;bp.beam=beam&&!captainOrder;bp.until=bp.start+(bp.beam?BOSS_BEAM_POSE:56);bp.acc=0;}bp.n=s.n; // 공격 동작: 탄을 한꺼번에 뿌린 순간, 짧은 틈에 6발 넘게 이어 쏜 순간(줄줄이 쏘는 패턴), 레이저·문양을 새로 부른 순간. 동작이 도는 동안 다시 쏴도 처음부터 다시 시작하지 않는다(11-25 실플레이 검수: 아스모데우스처럼 이어 쏘는 보스는 공격 자세가 카드 시간의 11%만 나왔다)
    if(bp.beam&&s.tick<bp.until&&s.tick-bp.start<BOSS_BEAM_HOLD&&images[ak+'@attack']&&beamsLive(s)){var hs=sheetOf(ak+'@attack',images[ak+'@attack']),htail=Math.ceil((hs.frames-1-Math.floor((hs.frames-1)*.6))*60/hs.fps)+1;if(bp.until-s.tick<=htail)bp.until=s.tick+htail;} // 빛줄기가 서 있는 동안은 팔 뻗은 칸을 붙든 채 거두지 않는다(11-25 재심사·사용자 '개선적용': 레이저가 끝나기 전에 자세가 풀림). 리듬 레이저처럼 길게 이어지면 4초에서 거둔다
    var bm=(s.tick<bp.until||captainFiring)&&images[ak+'@attack']?'attack':bp.side>0?'side':'',bphase=0;
    if(bm==='attack'){var ash=sheetOf(ak+'@attack',images[ak+'@attack']);if(ash.frames>1){var el=Math.max(0,s.tick-bp.start),dur=bp.until-bp.start,af=Math.min(ash.frames-1,Math.floor(el*ash.fps/60));if(dur>56){var peak=Math.floor((ash.frames-1)*.6),tail=(ash.frames-1-peak)*60/ash.fps,left=bp.until-s.tick;af=left<=tail?Math.min(ash.frames-1,peak+1+Math.floor((tail-left)*ash.fps/60)):Math.min(peak,af);} /* 레이저·문양을 부를 때는 팔을 뻗은 칸에서 멈춰 빛줄기가 서는 동안 붙잡고, 끝에 남은 칸으로 거둔다(11-25 심사: 0.5초 만에 대기로 돌아감) */bphase=af-Math.floor(visual*ash.fps);}} // 공격 칸은 쏜 순간 첫 칸부터 끝 칸까지 한 번 재생한다(11-25 실플레이 검수: 전역 시계로 칸을 골라 아무 칸에서나 시작·되감겨 팔 뻗는 칸이 잘 안 보였다, 아스모데우스)
    if(bm==='attack'&&captainCommand&&(bp.start===b.commandTick||captainFiring)&&ash.frames===4){
      // 들어 올린 창은 명령이 전달될 때까지 고정하고, 실제 일제 사격 때 찌르고 거둔다.
      var releaseAge=s.tick-b.commandFireTick,reach=b.commandFireTick>=b.commandTick;
      var cell=reach?(releaseAge<60/ash.fps?2:3):Math.min(1,Math.floor((s.tick-b.commandTick)*ash.fps/60));
      bphase=cell-Math.floor(visual*ash.fps);
    }
    var call=bossCall(s)||sigCall(s)||speechCall(s);if(call&&call.on&&images[ak+'@attack']&&!captainFiring){ // 큰 공격: 팔을 들어 올려 기다렸다가 꽂히는 틱에 내리친다. 잇달아 치는 공격은 한 대마다 다시 치켜든다(29차 심사 VFX: 7스테이지에서 바위 셋이 솟는 동안 내려친 자세 하나로 굳어 있었다)
      var csh=sheetOf(ak+'@attack',images[ak+'@attack']),own=STRIKE_CELL[b.actor]||[Math.max(0,Math.ceil((csh.frames-1)*.6)-1),Math.ceil((csh.frames-1)*.6)];ash=csh;bm='attack';
      bphase=(call.swing?own[1]:call.gone>=10&&call.rise>.35?own[0]:call.gone<24?Math.min(csh.frames-1,own[1]+Math.floor(Math.max(0,call.gone-9)*csh.fps/60)):call.press?Math.min(csh.frames-1,own[1]+(call.press%52<26?1:0)):call.rise<.25?Math.min(own[0],0):own[0])-Math.floor(visual*csh.fps);bp.start=s.tick-60;bp.until=s.tick;}
    var limp=reelNow(s);if(limp&&(limp.k>.2||limp.shiver>.3))call=null; // 꺾인 동안에는 팔을 들지 않는다
    if(call){by+=call.dy;bx+=call.dx||0;}
    if(limp){by-=12*limp.k;bx+=limp.side*(b.mid?12:18)*limp.k+limp.shiver*(2.1*Math.sin(visual*57)+1.1*Math.sin(visual*91));by+=limp.shiver*1.4*Math.sin(visual*71);}
    if(s.stage==='card'&&!b.leaving){var crown=tall*crownOf(ak)*(call?call.sy:1)+BOSS_CROWN;if(by<crown)by=crown;} // 머리 끝이 판 위쪽 안개에 묻히지 않게(12-26 최종 심사: 36스테이지). 그림만 내려온다
    var since=s.tick-bp.start,punch=bm==='attack'&&since>=0&&since<16?1+.07*(1-since/16):1; // 공격 순간 몸이 한 번 커졌다 돌아온다. 탄에 가려도 윤곽으로 읽힌다.
    if(limp)by-=(b.mid?5:14)*limp.k; // 밀려난 몫은 머리 자리 셈 뒤에 더한다: 위쪽에 선 보스도 눈에 보이게 튕긴다
    if(s.stage==='card'&&!b.leaving&&!b.mid){var room=tall*.37,pinch=Math.max(0,room-bx)-Math.max(0,bx-(W-room));bx+=Math.max(-18,Math.min(18,pinch*.6));} // 지팡이와 옷자락이 화면 끝에 붙지 않게 그림만 안으로 조금 들어온다(1-2 25차 심사 구도)
    var rc=recoilOf(s,b),hitPh=0;if(images[ak+'@hit']&&(bm!=='attack'||limp&&(limp.k>.12||limp.shiver>.3))){ // 피격 그림(닷츠 CX-0190BM): 쏘는 중이 아닐 때만, 1.1초에 한 번 처음 칸부터 끝 칸까지 한 번(영웅이 늘 쏘므로 매번 틀면 보스가 내내 움찔거린다)
      if(hitShow.actor!==ak){hitShow.actor=ak;hitShow.start=-999;}
      if(rc&&recoil.start-hitShow.start>=HIT_SHOW_GAP)hitShow.start=recoil.start;
      var hsh=sheetOf(ak+'@hit',images[ak+'@hit']),hel=s.tick-hitShow.start,hlen=Math.ceil(hsh.frames*60/Math.max(1,hsh.fps));
      if(limp&&(limp.k>.12||limp.shiver>.3)){bm='hit';hitPh=Math.min(hsh.frames-1,hsh.frames>>1)-Math.floor(visual*hsh.fps);}
      else if(hel>=0&&hel<hlen){bm='hit';hitPh=Math.min(hsh.frames-1,Math.floor(hel*hsh.fps/60))-Math.floor(visual*hsh.fps);}}
    bossDraw.on=true;bossDraw.x=bx;bossDraw.y=by+(rc?rc.dy:0);var callX=call?call.sx:1,callY=call?call.sy:1,lean=(rc?rc.tilt:0)+(call&&call.tilt||0);if(jv){lean+=jv.tilt;callX*=jv.sx;callY*=jv.sy;}if(limp)lean+=limp.side*.2*limp.k+limp.shiver*.022*Math.sin(visual*49);bossDraw.tilt=lean;bossDraw.sx=punch*callX*(rc?rc.sx:1);bossDraw.sy=punch*callY*(rc?rc.sy:1);bossDraw.motion=bm;bossDraw.face=bp.dir||(bx>W/2?-1:1);
    bossDraw.height=tall;var fy=by+(rc?rc.dy:0)+ent.dy,dkLite=lite&&!b.mid&&((Arcade.SEGMENTS[s.seg]||{}).formNo|0)>=2;if(dkLite)deepShade(bx,fy,tall);var main=meltBegin(bx,fy,tall);
    if(!dkLite&&!b.mid&&((Arcade.SEGMENTS[s.seg]||{}).formNo|0)>=2)deepShade(bx,fy,tall); // 깊어진 모습 뒤의 짙은 먹 기운
    ctx.save();ctx.translate(bx,fy);if(lean)ctx.rotate(lean);ctx.scale(punch*callX*(rc?rc.sx:1)*ent.x,punch*callY*(rc?rc.sy:1)*ent.y);if(!calmMotion&&!lite){var calmK=bm==='attack'||call&&call.on?.35:1;ctx.transform(1,0,calmK*(.026*Math.sin(visual*1.35)+.011*Math.sin(visual*3.1+1)),1+calmK*.011*Math.sin(visual*1.9),0,0);} /* 가만히 선 동안에도 윗몸과 옷자락이 바람을 받아 비스듬히 흔들리고 숨을 쉰다(1-2 28차 심사 VFX "보스 몸 움직임") */var fno=(Arcade.SEGMENTS[s.seg]||{}).formNo|0,deep=!lite&&!b.mid&&fno>=2&&'filter' in ctx;if(deep)ctx.filter=Ink&&Ink.mono?'contrast(1.3) brightness(.92)':'brightness(.7) contrast(1.2)';else if(bright&&s.stage==='card'){if(lite)ctx.globalAlpha*=LITE_ART_DIM;else if('filter' in ctx)ctx.filter=BRIGHT_ART_DIM;} // 세 번째 모습부터는 먹을 한 단계 짙게: 같은 인물의 다음 모습이 '더 깊어졌다'로 읽힌다(심사 11-20) // 금빛·흰빛 보스 그림은 스펠 중 한 단계 어둡게: 그 위 탄이 묻힌다(심사 6.44)
    var curPh=bm==='attack'?bphase:bm==='hit'?hitPh:0,curFps=bm==='attack'?ash.fps:bm==='hit'?hsh.fps:0;if(bm!==bp.m){bp.pm=bp.m||'';bp.pcell=bp.cell|0;bp.pfps=bp.fps||0;bp.pph=bp.ph|0;bp.mt=s.tick;bp.m=bm;}bp.ph=curPh;bp.fps=curFps;bp.cell=curFps?curPh+Math.floor(visual*curFps):0;bossDraw.phase=curPh; // cell = 지금 보이는 칸 번호(전역 시계와 무관)
    if(!main&&V44R)ctx.globalAlpha*=V44R.bossAlpha(s);
    if(come<1){ctx.globalAlpha*=Math.min(1,come*4);if(!lite&&'filter' in ctx)ctx.filter='brightness('+(.06+.94*Math.pow(Math.max(0,(come-.3)/.7),1.6)).toFixed(2)+')';} // 어둠 속 실루엣이 먼저, 속 그림은 그다음
    drawArt(ak,0,0,s.tick-b.hitTick<3,themeColor(s),curPh,bm,bp.dir||(bx>W/2?-1:1),null,tall);
    var xf=s.tick-(bp.mt|0);if(xf>=0&&xf<BOSS_POSE_FADE&&bp.pm!==bm&&bp.pm!=='hit'&&bm!=='hit'){var ka=ctx.globalAlpha;ctx.globalAlpha=ka*.32*(1-xf/BOSS_POSE_FADE);drawArt(ak,0,0,false,themeColor(s),bp.pfps?bp.pcell-Math.floor(visual*bp.pfps):bp.pph,bp.pm,bp.dir||(bx>W/2?-1:1),null,tall);ctx.globalAlpha=ka;} // 12-07 같은 공격 두 번 재생 검수: 겹쳐 녹는 앞 그림은 마지막에 보이던 칸 그대로 둔다(전역 시계가 넘어가면 공격 첫 칸이 한 번 번쩍였다) // 대기↔공격 칸이 바뀔 때 앞 그림을 0.08초 동안 옅게 덮어 실루엣이 한 번에 튀지 않게(11-25 재심사)
    ctx.filter='none';ctx.restore();
    if(main){if(blow)inkBody();meltEnd(main,bx,fy,tall,V44R?V44R.bossAlpha(s):1);bossDraw.layerOk=true;} // 아랫몸은 번진 먹 가장자리로 지워져 구름 속으로 스민다(사용자 11-16)
    var wet=bossDraw.live&&Living.wet();if(wet){if(Ink.raw)Ink.raw(1);ctx.globalAlpha=.9;Living.veil(ctx,bx,fy+tall*.12,tall*2.6,tall*.9);ctx.globalAlpha=1;if(Ink.raw)Ink.raw(-1);}
    if(Ink&&Ink.footCloud)Ink.footCloud(ctx,bx,fy,tall*ent.near,visual,(wet?.34:.74)*(way===4&&come<LAND?0:1)); // 발치의 먹구름: 걷는 동작의 어색함을 가린다(사용자 11-15)
    if(Ink&&Ink.footVeil&&!(way===4&&come<LAND)){ctx.save();ctx.translate(bx,fy);ctx.scale(ent.near,ent.near);ctx.translate(-bx,-fy);Ink.footVeil(ctx,bx,fy,tall,visual,wet?.4:.7,hash(b.actor));ctx.restore();} // 몸 앞을 지나는 옅은 구름 한 겹: 구름 윗선이 곧은 띠로 남지 않게
    arrivalVeil(bx,by+(rc?rc.dy:0),tall,come,way);if(way===4&&come>=LAND&&come<1&&landedAt!==s.bossEntrance.enteredTick){landedAt=s.bossEntrance.enteredTick;if(mode==='playing'){shake=Math.max(shake,calmMotion||!settings.screenShake?0:6);play('crush',bx);}}
    if(s.stage==='card'&&!(Ink&&Ink.mono)){ctx.globalAlpha=.22;ctx.drawImage(shadeSprite(),bx-74,by-74,148,148);ctx.globalAlpha=1;} // 패턴 중에는 몸을 조금 어둡게 눌러 몸 위의 같은 색 탄이 읽히게 한다
  }
  /* 몹 뒤에 까는 부드러운 빛(테두리 없는 원). 어두운 배경에서 어두운 몹의 윤곽이 뜨게 한다. */
  var haloImage=null;
  function haloSprite(){
    if(haloImage)return haloImage;
    var d=offscreen(128,128),q=d.getContext('2d'),g=q.createRadialGradient(64,64,4,64,64,64);
    g.addColorStop(0,'rgba(214,226,255,.95)');g.addColorStop(.55,'rgba(170,190,240,.38)');g.addColorStop(1,'rgba(150,170,230,0)');q.fillStyle=g;q.fillRect(0,0,128,128);haloImage=d;return d;
  }
  /* 가장자리가 흐린 어둠(발밑 그림자, 보스 몸 위 탄 받침) */
  var shadeImage=null;
  var paperLightImage=null;
  /* 보스를 둘러싼 공기의 빛깔(1-1 12차 심사 조명): 발치 구름과 뒤의 종이빛이 그 부의 안개색·그늘색을 띤다. 색이 다 빠진 먹 화면에서는 예전 먹빛 그대로 */
  var airKey='',airDeep=1;
  function bossAir(s){
    var L=global.HapilInkLight,on=Ink&&Ink.mistTone&&Hue&&s.hue&&L,deep=on&&Hue.mist(s,0)>.5?1:.72,key=on?Hue.mistColor(s,Arcade.STAGES):'';if(key===airKey&&deep===airDeep)return;airKey=key;airDeep=deep;paperLightImage=null;
    if(Ink&&Ink.mistTone){if(on)Ink.mistTone(Hue.shadeColor(s,Arcade.STAGES),Hue.mistColor(s,Arcade.STAGES),deep);else Ink.mistTone(null);}
  }
  /* 밝은 몸의 보스 뒤에는 먹을 깐다(1-2 19차 심사 미술·조명: 17·38·43·46스테이지 보스가 흰 후광에 묻혀 윤곽이 사라졌다). 몸의 밝기는 그림이 올 때 한 번만 잰다 */
  var paleOfBoss={},poolImage=null;
  function paleness(key,im){
    var e=paleOfBoss[key];if(e&&e.im===im)return e.v;if(!im||!(im.naturalWidth||im.width))return 0;var v=0;
    try{var c=document.createElement('canvas'),g,d,i,n=0,a=0,f=sheetOf(key,im),h=f&&f.ch||im.naturalHeight||im.height,w=Math.min(im.naturalWidth||im.width,f&&f.cw||h);c.width=c.height=48;g=c.getContext('2d',{willReadFrequently:true});if(Ink&&Ink.raw)Ink.raw(1);g.drawImage(im,0,0,w,h,0,0,48,48);if(Ink&&Ink.raw)Ink.raw(-1);d=g.getImageData(0,0,48,48).data;
      for(i=0;i<d.length;i+=4)if(d[i+3]>150){a+=(d[i]*2+d[i+1]*5+d[i+2])/8;n++;}v=n>40?Math.max(0,Math.min(1,(a/n-88)/46)):0;}catch(e1){}
    paleOfBoss[key]={im:im,v:v};return v;
  }
  function bossPool(x,y,tall,k){
    if(k<.08)return;if(!poolImage){poolImage=offscreen(160,160);var q=poolImage.getContext('2d'),g=q.createRadialGradient(80,80,6,80,80,80);Ink.raw(1);[[0,.8],[.36,.66],[.66,.28],[1,0]].forEach(function(e){g.addColorStop(e[0],'rgba(30,26,32,'+e[1]+')');});q.fillStyle=g;q.fillRect(0,0,160,160);Ink.raw(-1);}
    var puff=global.HapilInkFx,w=tall*.98,h=tall*1.12;ctx.save();Ink.raw(1);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.72*k;ctx.drawImage(poolImage,x-w*.5,y-h*.52,w,h);
    if(puff&&puff.ready&&puff.ready()){ctx.globalAlpha=1;puff.put(ctx,'smoke',x-tall*.2,y-tall*.12,tall*.5,{mid:true,wide:1.1,rot:.3+Math.sin(visual*.3)*.05,alpha:.4*k});puff.put(ctx,'smoke',x+tall*.22,y+tall*.06,tall*.46,{mid:true,wide:1.1,rot:-.4+Math.sin(visual*.26+2)*.05,flip:true,alpha:.36*k});}
    Ink.raw(-1);ctx.restore();
  }
  function paperLight(){ // 가운데가 밝고 테 없이 스러지는 종이빛 한 장. 바깥으로 갈수록 그 부의 안개색
    if(paperLightImage)return paperLightImage;var d=offscreen(128,128),q=d.getContext('2d'),g;if(Ink&&Ink.raw)Ink.raw(1);
    var air=airKey?airKey.split(',').map(Number):null,tone=function(base,k){return base.map(function(v,i){return Math.round(air?v+(air[i]-v)*k*airDeep:v);}).join();};
    g=q.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba('+tone([252,247,234],.12)+',1)');g.addColorStop(.42,'rgba('+tone([251,245,231],.34)+',.9)');g.addColorStop(.75,'rgba('+tone([249,242,226],.62)+',.36)');g.addColorStop(1,'rgba('+tone([248,241,225],.8)+',0)');q.fillStyle=g;q.fillRect(0,0,128,128);if(Ink&&Ink.raw)Ink.raw(-1);return paperLightImage=d;
  }
  function shadeSprite(){
    if(shadeImage)return shadeImage;
    var d=offscreen(96,96),q=d.getContext('2d'),g=q.createRadialGradient(48,48,2,48,48,48);
    g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.6,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,96,96);shadeImage=d;return d;
  }
  // 몹 뒤의 한지빛 여백(12-24 1차 심사: 37스테이지에서 몹이 짙은 담쟁이 벽에 묻혔다). 벽에 가까울수록 짙게 깔아 몸 윤곽을 띄운다. 고리나 테가 아니라 안개다.
  var mobMistImage=null,mobMistKey='',MOB_WALL=96;
  function mobMist(s){ // 빛깔은 그곳의 안개를 반쯤 닮는다: 쪽빛 밤에도 늘 같은 흰 구름이 몹마다 달려 도장처럼 보였다(1-2 19차 심사 조명·공간)
    var t=Hue&&s&&s.hue?Hue.mistColor(s,Arcade.STAGES):'';if(mobMistImage&&mobMistKey===t)return mobMistImage;
    var d=mobMistImage||offscreen(96,96),q=d.getContext('2d'),g,c='246,239,222';mobMistKey=t;if(t){t=t.split(',');c=[246,239,222].map(function(v,i){return Math.round(v*.45+t[i]*.55);}).join();}
    q.clearRect(0,0,96,96);if(Ink.raw)Ink.raw(1);
    g=q.createRadialGradient(48,48,4,48,48,48);g.addColorStop(0,'rgba('+c+',.96)');g.addColorStop(.45,'rgba('+c+',.74)');g.addColorStop(1,'rgba('+c+',0)');q.fillStyle=g;q.fillRect(0,0,96,96);if(Ink.raw)Ink.raw(-1);
    return mobMistImage=d;
  }
  /* 잡몹이 터질 때: 방금 화면에 그린 그 몸을 먹 그림자로 번쩍였다가 붓 획으로 터뜨린다. mobSeen 은 지난 프레임에 그린 몹들.
     깨진 큰 탄도 같은 목록(s.pops)으로 오는데, 그때는 가까운 몹이 살아 있으므로 몸 없이 터지는 획만 그린다. */
  var mobSeen=[],mobInks=typeof WeakMap==='function'?new WeakMap():null;
  function mobInkOf(img){
    if(!mobInks)return null;var d=mobInks.get(img);if(d!==undefined)return d;
    try{d=offscreen(img.width,img.height);var q=d.getContext('2d');q.drawImage(img,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#1d1a20';q.fillRect(0,0,d.width,d.height);}catch(e){d=null;}
    mobInks.set(img,d);return d;
  }
  function popMob(s,x,y,big){
    if(inkFlows())Living.splash(x,y,big?32:21,big?2.4:1.7,big?460:330,x*.13+y*.07);
    if(!Pop||!Ink)return false;var best=null,near=1600,k,q,d;
    for(k=0;k<mobSeen.length;k++){q=mobSeen[k];d=(q.x-x)*(q.x-x)+(q.y-y)*(q.y-y);if(d<near&&s.mobs.indexOf(q.m)<0){near=d;best=q;}}
    return Pop.add(x,y,best?Math.max(best.tall,mobWide(best)*.82):36,big,best&&function(c,grow){drawMobShade(best,grow);});
  }
  function mobWide(q){var key=q.mo&&images[q.art+'@'+q.mo]?q.art+'@'+q.mo:q.art,img=images[key],sheet=img&&sheetOf(key,img);return sheet?q.tall*(sheet.poseFit?sheet.poseFit[0]:1)*sheet.cw/sheet.ch:q.tall;}
  function drawMobShade(q,grow){
    var key=q.mo&&images[q.art+'@'+q.mo]?q.art+'@'+q.mo:q.art,img=images[key],shade=img&&mobInkOf(img);if(!shade)return;
    var sheet=sheetOf(key,img),fit=sheet.poseFit,h=q.tall*(fit?fit[0]:1),w=h*sheet.cw/sheet.ch;
    ctx.translate(q.x,q.y);ctx.scale(q.mir||q.face<0&&facesRight(key)?-grow:grow,grow);
    drawCell(key,shade,q.phase,false,(fit?q.tall*fit[1]:0)-w/2,(fit?q.tall*fit[2]:0)-h/2,w,h,sheet);
  }
  var mobTurn=0,MOB_VARY=[[1.02,0],[.86,.1],[1.1,-.05],[.92,-.12],[1.13,.04],[.84,.07],[1.05,-.09],[.89,.13]];
  // 이웃과 몸이 포개지는 몹은 벌어질 때까지 조금 작게 그린다(1-1 6차 심사: 줄지어 내려오는 거북이 한 기둥으로 뭉쳤다). 맞는 크기보다는 작아지지 않는다
  function mobFit(s,m,tl){
    var k,o,d=1e9,dx,dy;for(k=0;k<s.mobs.length;k++){o=s.mobs[k];if(o===m)continue;dx=o.x-m.x;dy=(o.y-m.y)*1.15;d=Math.min(d,dx*dx+dy*dy);}
    return Math.min(1,Math.max(.64,m.r*2.1/tl,Math.sqrt(d)/(tl*.96)));
  }
  function drawMobs(s,top){ // 판 끝의 띠와 여백에는(crossing 1: 위, 2: 아래) 그 끝에 걸친 몸만 한 번 더(1-1)
    if(top===undefined)mobSeen.length=0;
    var tint=Arcade.PALETTE[s.stageIndex%Arcade.PALETTE.length],color=themeColor(s),worn=wornBy(s);
    var order=[],k;for(k=0;k<s.mobs.length;k++)order.push(k);order.sort(function(a,b){return s.mobs[a].y-s.mobs[b].y||a-b;}); // 아래쪽 몹이 위에 그려져야 줄지어 내려올 때 한 덩어리로 안 보인다
    for(k=0;k<order.length;k++){
      var i=order[k],m=s.mobs[i];
      if(m.x!==m.x||m.y!==m.y||top!==undefined&&(crossing===2?m.y<top-60:m.y>top+60))continue;
      var art=skinOf(s.stageIndex,m.kind),tl=fieldHeight(art,tallOf(m.kind));if(top!==undefined&&(crossing===2?m.y+tl*.6<top:m.y-tl*.6>top))continue;if(m.sq!==undefined)tl*=.92*rankScale(art,m.r,tl); // 붓길 편대의 몸이 넓은 몹은 이웃과 한 덩어리로 겹쳐 보여 조금 작게
      var under=hudOut!=='mobile'&&((m.y<56&&m.x<200)||(m.y<96&&m.x<64)||(m.y>H-116&&(m.x<96||m.x>W-112))),dim=(under?.5:1)*(aroundOn&&m.y<0?Math.max(0,1+m.y/TOP_ROOM):aroundOn&&m.y>H?Math.max(0,1-(m.y-H)/TOP_ROOM):1)*(aroundOn&&(m.x<62||m.x>W-66)?Math.max(0,Math.min(1,(m.y-tl*.5+28)/24)):1); // 폰은 체력 줄과 단추가 판 밖에 있어 구석의 몹도 그대로 보인다. 다만 위 여백에서 멈춤 단추와 목숨 뒤로 머리가 잘려 나오던 몹은 그 아래로 내려온 뒤에 또렷해진다(29차 심사 구도·UX)
      if(!images[art]){
        var glow=orbs[2][tint],reach=m.r*1.5;
        ctx.globalAlpha=.3*dim;ctx.drawImage(glow.image,m.x-reach,m.y-reach,reach*2,reach*2);
      }else{
        var halo=tl*.58;
        ctx.globalAlpha=dim;ctx.drawImage(shadeSprite(),m.x-tl*.42,m.y+tl*.34,tl*.84,tl*.26);
        if(Ink&&Ink.mono){var wall=Math.max(0,1-Math.min(m.x,W-m.x)/MOB_WALL),mw=tl*.78,mh=tl*.62;ctx.globalAlpha=(.22+.66*Math.min(1,wall*1.6))*dim;ctx.drawImage(mobMist(s),m.x-mw,m.y-mh,mw*2,mh*2);}
        else{ctx.globalAlpha=.26*dim;ctx.drawImage(haloSprite(),m.x-halo,m.y-halo,halo*2,halo*2);}
      }
      ctx.globalAlpha=dim;
      var po=poseOf(s,m);
      if(po&&po.hit!==m.hitTick&&s.tick-m.hitTick<2){po.hit=m.hitTick;hitSpark(m.x,m.y+tl*.25,color,4);impactFlash(m.x,m.y+tl*.3);}
      var mo=po&&s.tick<po.until&&images[art+'@attack']?'attack':po&&po.side>0?'side':'',tq=Cues?Cues.mobTilt(s,m):0;if(m.sq!==undefined)tq+=Math.max(-1,Math.min(1,finite(m.vx,0)*.7))*.2+Math.sin(visual*5+i*1.9)*.045; // 붓길을 따라 나는 몹은 가는 쪽으로 몸을 기울인다
      var y=m.y+Math.sin(visual*4+i)*2,mir=false;
      /* 같은 몹이 줄지어 날 때 도장을 찍은 듯 똑같아 보였다: 태어난 차례로 크기·기울기·좌우를 조금씩 달리한다(판정은 그대로) */
      if(po&&m.sq!==undefined){if(po.v===undefined)po.v=mobTurn++%8;tl*=MOB_VARY[po.v][0];tq+=MOB_VARY[po.v][1];mir=!!(po.v&1)&&!facesRight(art)&&!mo;}
      if(po){if(top===undefined){var fit=mobFit(s,m,tl);po.fit=po.fit===undefined?fit:po.fit+(fit-po.fit)*.1;}tl*=po.fit||1;}
      if(tq||mir){ctx.save();ctx.translate(m.x,m.y);ctx.rotate(tq);if(mir)ctx.scale(-1,1);ctx.translate(-m.x,-m.y);}
      var turned=(po&&po.dir)||(m.x>W/2?-1:1),beat=Math.floor(finite(m.baseX,0)/9)+(m.elite?3:0)+(po&&po.v||0); // 줄지어 나는 몹의 발걸음도 태어난 차례로 어긋난다
      var lit=s.tick-m.hitTick<3;if(po&&Ink&&Ink.mono){if(lit&&!(s.tick-po.lit<9))po.lit=s.tick;lit=s.tick-po.lit<2;y-=2.4*Math.max(0,1-(s.tick-po.lit)/7||0);} // 연사를 맞는 내내 하얗게 바래 있던 몹(12-31 심사): 번쩍임은 두 틱, 아홉 틱에 한 번. 대신 맞을 때마다 살짝 뒤로 밀린다
      mobWear=worn;drawArt(art,m.x,y,lit,color,beat,mo,turned,m.kind,tl);mobWear=null;if(top===undefined)mobSeen.push({m:m,x:m.x,y:y,art:art,tall:tl,mo:mo,face:turned,phase:beat,mir:mir});
      if(tq||mir)ctx.restore();
      if(Ink&&Ink.footCloud&&images[art])Ink.footCloud(ctx,m.x,y+tl*.06,tl*.62,visual+i*1.7,.5); // 발치만 살짝 스민다(예전에는 몸의 아래 절반을 덮어 먹 덩어리로 보였다)
      ctx.globalAlpha=1;
    }
  }
  /* 아래쪽 압박(사용자 11-15): 쌓인 블록·떨어지는 조각·솟은 지형·올라올 몹 예고. 판정은 엔진(Arcade.floorTop·조각 칸)과 같은 칸이다.
     심사 1차(5.97): 네온 원색 블록이 화풍과 따로 논다 → 장면 색으로 물든 돌 블록. 닿으면 아픈 떨어지는 조각만 따뜻한 경고 테가 맥동하고, 쌓인 블록은 무채색 돌.
     화면 높이 빛기둥 대신 떨어질 자리에 점선 윤곽만. 지형은 장면 색 바위에 밝은 능선, 솟을 때 흙먼지. */
  var MONO=!!(Ink&&Ink.mono); // 먹 농담 화면: 배경에 테마 색을 입히지 않는다(붉은 테마 스테이지 배경이 분홍으로 물들던 것)
  var WARN_RED=!!(Ink&&Ink.mono===2); // 먹 화면에서는 모든 광선 예고선을 인주색으로(사용자 11-15 "경고는 인주색")
  var FLOOR_HOT='#ff5a3c'; // 경고색은 영웅 탄(주황)과 다른 붉은 쪽(심사 2차)
  // 깨진 조각의 점수는 탄 위에 따로 그린다(심사: 탄에 가려 '150'만 보였다).
  function drawPieceScores(s){var F=s.floor;if(!F||!F.bursts||!F.bursts.length)return;var C=Arcade.FLOOR_CELL,PAPER='#f2e9d6',INKC=Ink?'#1e1a18':'#ffffff',k,bb,bf;ctx.save();
    for(k=0;k<F.bursts.length;k++){var pb=F.bursts[k],mx=0,my=0,j,v;for(j=0;j<pb.cells.length;j++){mx+=(pb.col+pb.cells[j][0]+.5)*C;my+=pb.y-(pb.cells[j][1]+.5)*C;}mx/=pb.cells.length;my/=pb.cells.length; // 깨진 조각(사용자 11-16 "깜빡이다가 그림들처럼 폭발하고 사라지도록"): 탄 위에 그려 탄막 속에서도 읽히게
      var PK=Ink&&hazardBrush()&&global.HapilInkFx,pu=pb.age/28;if(PK&&PK.finishReady&&PK.finishReady()){ // 칸마다 둥근 먹 덩이 네 개가 남아 잿빛 공으로 보였다(1-2 14차 심사 미술): 조각 하나가 붓 다발 하나로 터져 마른다
        if(pu<1)PK.clump(ctx,mx,my,C*(2+.5*pb.cells.length)*(.5+.5*(1-Math.pow(1-Math.min(1,pu*2.6),3))),{rot:(pb.col*7+pb.cells.length)%6,flip:!!(pb.col&1),dry:Math.max(0,(pu-.18)/.55),alpha:.92*(1-Math.max(0,(pu-.55)/.45))});}
      else if(pb.age<12){var e5=pb.age<3?0:(pb.age-3)/9,sw=1+.16*Math.min(1,pb.age/3);ctx.globalAlpha=hazardBrush()?1:.82*(1-e5*e5);ctx.fillStyle=INKC;
        for(j=0;j<pb.cells.length;j++){var ox=(pb.col+pb.cells[j][0]+.5)*C,oy=pb.y-(pb.cells[j][1]+.5)*C,sd=(pb.col*7+j*13+pb.cells.length)%11;if(hazardBrush()){Brush.disc(ctx,ox,oy,C*.62*sw*(1-.86*e5*e5),{seed:sd,spin:sd*.7+e5,alpha:1});continue;}ctx.beginPath();for(v=0;v<9;v++){var va=v/9*TAU+sd*.3,vr=C*.5*sw*(.82+.3*(((sd+v*5)%7)/6))*(1+.25*e5);if(v)ctx.lineTo(ox+Math.cos(va)*vr,oy+Math.sin(va)*vr);else ctx.moveTo(ox+Math.cos(va)*vr,oy+Math.sin(va)*vr);}ctx.closePath();ctx.fill();}} // 조각 모양 그대로 초묵 덩이로 부풀었다가(가장자리는 번진 먹처럼 고르지 않게) 마른다
      ctx.globalAlpha=1;drawInkBurst({x:mx,y:my,size:C*(.85+.15*pb.cells.length)},Math.min(1,pb.age/(Arcade.BURST_TICKS||40)),pb.col*5+pb.cells.length);} // 솟는 그림이 사라질 때와 같은 먹폭발(조각 크기에 맞춤)

    for(k=0;k<F.bursts.length;k++){bb=F.bursts[k];bf=bb.age/(Arcade.BURST_TICKS||36);
      if(bf<.85){var tx3=(bb.col+1)*C,ty3=Math.max(112,bb.y-C-bb.age*.4);if(s.boss&&s.stage==='card'&&Math.abs(tx3-s.boss.x)<100&&ty3<s.boss.y+120)tx3=s.boss.x+(tx3<s.boss.x?-110:110);tx3=Math.max(24,Math.min(W-24,tx3));var ts=bb.age<6?1+.25*(1-bb.age/6):1;ctx.globalAlpha=bf<.6?1:1-(bf-.6)/.25;ctx.font='bold '+(17*ts).toFixed(1)+'px '+RUNE_FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle=PAPER;ctx.strokeText('+'+(Arcade.PIECE_SCORE||150),tx3,ty3);ctx.fillStyle=INKC;ctx.fillText('+'+(Arcade.PIECE_SCORE||150),tx3,ty3);}}
    ctx.restore();ctx.globalAlpha=1;}
  /* 떨어지는 테트리스 조각의 먹 덩이(11-18 심사 "회색 네모가 디지털 느낌"): 칸 이음매 없는 한 덩어리를 먹으로 칠한다.
     번짐(가장자리에 먹이 고이고 속은 옅은 담묵, 탄이 비친다) + 마른 붓 테(굵기가 출렁이고 이가 빠짐) + 속의 갈필 흰 결. 모양마다 한 번 구워 둔다. 판정은 그대로 칸이다. */
  var pieceArt={};
  function pieceSprite(cells,C,color){
    var hz=hazardBrush(),key=(hz?hz.stoneReady()?'돌':'붓':'')+color+':'+C+':'+scale+':'+cells.map(function(c){return c[0]+','+c[1];}).join(';'),hit=pieceArt[key];if(hit)return hit;
    var mx=0,my=0,i,j,pad=6;for(i=0;i<cells.length;i++){mx=Math.max(mx,cells[i][0]);my=Math.max(my,cells[i][1]);}
    var w=(mx+1)*C+pad*2,h=(my+1)*C+pad*2,cv=offscreen(w*scale,h*scale),q=cv.getContext('2d');q.scale(scale,scale);
    var has=function(x,y){for(var z=0;z<cells.length;z++)if(cells[z][0]===x&&cells[z][1]===y)return true;return false;};
    var sd=0;for(i=0;i<key.length;i++)sd=(sd*31+key.charCodeAt(i))>>>0;sd=sd||7;var rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;};
    var X=function(cx){return pad+cx*C;},Y=function(cy){return pad+(my-cy)*C;}; // 칸 (cx,cy)의 왼쪽 위(위쪽이 큰 cy)
    if(hz){hz.block(q,Brush,cells.map(function(u){return [X(u[0]),Y(u[1]),has(u[0]-1,u[1]),has(u[0]+1,u[1]),has(u[0],u[1]+1),has(u[0],u[1]-1)];}),C);return pieceArt[key]={image:cv,pad:pad,w:w,h:h,my:my};}
    if(Ink&&Ink.raw)Ink.raw(1);
    try{
      // 1) 담묵 몸: 칸을 겹쳐 칠해 이음매가 없다. 아래쪽이 조금 짙다
      var g=q.createLinearGradient(0,pad,0,h-pad);g.addColorStop(0,'rgba(30,26,24,.22)');g.addColorStop(1,'rgba(30,26,24,.36)');q.fillStyle=g;
      for(i=0;i<cells.length;i++)q.fillRect(X(cells[i][0])-.5,Y(cells[i][1])-.5,C+1,C+1);
      // 2) 속의 갈필 흰 결: 가로로 스친 마른 붓 자국(한지가 비친다)
      q.save();q.globalCompositeOperation='destination-out';
      for(i=0;i<cells.length;i++)for(j=0;j<3;j++){var bx=X(cells[i][0]),by=Y(cells[i][1]);q.globalAlpha=.25+rn()*.35;q.fillRect(bx+2+rn()*C*.3,by+4+rn()*(C-8),C*(.35+rn()*.5),.8+rn()*1.4);}
      q.restore();
      // 3) 바깥 테: 먹이 고인 마른 붓 획. 바깥 변마다 굵기가 출렁이는 띠를 채우고, 군데군데 이가 빠진다
      q.fillStyle=color;
      var edge=function(x0,y0,x1,y1,nx,ny){var n=7,k,L=[],R=[];for(k=0;k<=n;k++){var u=k/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,th=2.2+rn()*2.6,inw=.6+rn()*1.6;L.push([x+nx*th*.45,y+ny*th*.45]);R.push([x-nx*inw,y-ny*inw]);}
        q.globalAlpha=.66+rn()*.2;q.beginPath();q.moveTo(L[0][0],L[0][1]);for(k=1;k<L.length;k++)q.lineTo(L[k][0],L[k][1]);for(k=R.length-1;k>=0;k--)q.lineTo(R[k][0],R[k][1]);q.closePath();q.fill();};
      for(i=0;i<cells.length;i++){var cx=cells[i][0],cy=cells[i][1],x0=X(cx),y0=Y(cy);
        if(!has(cx,cy+1))edge(x0-1,y0+1,x0+C+1,y0+1,0,-1);if(!has(cx,cy-1))edge(x0-1,y0+C-1,x0+C+1,y0+C-1,0,1);
        if(!has(cx-1,cy))edge(x0+1,y0-1,x0+1,y0+C+1,-1,0);if(!has(cx+1,cy))edge(x0+C-1,y0-1,x0+C-1,y0+C+1,1,0);}
      q.save();q.globalCompositeOperation='destination-out';q.globalAlpha=1; // 마른 붓의 이 빠짐: 테 위 작은 흰 틈
      for(i=0;i<cells.length*3;i++){var c0=cells[(rn()*cells.length)|0],ex=X(c0[0])+rn()*C,ey=Y(c0[1])+(rn()<.5?0:C)+(rn()-.5)*3;q.fillRect(ex,ey-1,1.5+rn()*4,1.2+rn()*1.2);}
      q.restore();
      // 4) 모서리 먹 맺힘: 붓을 대고 뗀 자리
      for(i=0;i<cells.length;i++){var ax=cells[i][0],ay=cells[i][1],corn=[[0,0,-1,1],[C,0,1,1],[0,C,-1,-1],[C,C,1,-1]];
        for(j=0;j<4;j++){var o=corn[j];if(has(ax+o[2],ay)||has(ax,ay+o[3]))continue;q.globalAlpha=.55+rn()*.3;q.beginPath();q.arc(X(ax)+o[0],Y(ay)+o[1],1.8+rn()*1.6,0,TAU);q.fill();}}
    }finally{if(Ink&&Ink.raw)Ink.raw(-1);}
    return pieceArt[key]={image:cv,pad:pad,w:w,h:h,my:my};
  }
  function drawPieceSprite(q,C,color,alpha){var sp=pieceSprite(q.cells,C,color),x=q.col*C-sp.pad,y=q.y-(sp.my+1)*C-sp.pad;ctx.globalAlpha=alpha*(state?bossDuck(state,x+sp.w/2,y+sp.h/2)*hudVeil(y+sp.pad):1); /* 보스 몸 위를 지날 땐 옅게(심사 공간·환경) */ctx.drawImage(sp.image,x,y,sp.w,sp.h);}
  function drawFloor(s){
    var F=s.floor;if(!F)return;var C=Arcade.FLOOR_CELL,N=Arcade.FLOOR_COLS,c,r,k,v,hill=false,theme=themeColor(s);
    var stone=mix('#3a3546',theme,.28),stoneEdge=mix('#8d8799',theme,.3),live=mix(mix(theme,'#3a3546',.35),'#000000',.15),pulse=.6+.4*Math.sin(visual*12),HOT=Ink?(Ink.mono===1?'#26221f':'#c2362a'):FLOOR_HOT,PAPER='#f2e9d6';
    var PIECE=Ink&&Ink.mono?'#1e1a18':HOT; // 테트리스 조각과 착지 예고는 먹으로(사용자 11-15 "테트리스는 흑백"), 솟는 몹·가로줄 경고는 인주색 그대로
    if(Ink){stone='#4c463f';stoneEdge=PAPER;live=PIECE;} // 수묵: 먹 바위, 한지색 테, 인주색 경고(이 함수는 HapilInk.raw 안에서 돌아 색이 그대로 찍힌다)
    ctx.save();
    for(c=0;c<N;c++)if(F.hill[c]>.5){hill=true;break;}
    var hz=hazardBrush();if(hill&&hz){if(hz.crest)hz.crest(ctx,Brush,F,{cell:C,cols:N});hz.hill(ctx,Brush,F,{cell:C,cols:N,scale:scale,tone:footingOf(s).tone});hill=false;if(mode==='playing')for(c=0;c<N;c++)if(F.goal[c]>F.hill[c]+1&&Math.random()<.25)addParticle((c+Math.random())*C,H-F.hill[c],(Math.random()-.5)*1.2,-.6-Math.random()*1.2,22,stoneEdge,2.2);}
    if(hill){ // 지형: 기둥 높이를 곡선으로 잇고, 장면 색 바위에 밝은 능선
      ctx.beginPath();ctx.moveTo(-4,H+4);ctx.lineTo(-4,H-F.hill[0]);
      for(c=0;c<N;c++){var jag=F.hill[c]>4?((c*37)%7-3)*1.6:0,x=(c+.5)*C,y=H-F.hill[c]+jag,nx=(c+1.5)*C,ny=H-F.hill[Math.min(N-1,c+1)];ctx.lineTo(x-6,y+Math.abs(jag)*.5);ctx.quadraticCurveTo(x,y-2,(x+nx)/2,(y+ny)/2);} // 바위 윤곽이 매끈한 돔이 되지 않게 기둥마다 조금씩 깬다
      ctx.lineTo(W+4,H-F.hill[N-1]);ctx.lineTo(W+4,H+4);ctx.closePath();
      var g=ctx.createLinearGradient(0,H-110,0,H);if(Ink){g.addColorStop(0,'#1e1a18');g.addColorStop(.45,'#3d3832');g.addColorStop(1,'#6a625a');}else{g.addColorStop(0,mix('#3a3346',theme,.5));g.addColorStop(.35,mix('#201b2a',theme,.4));g.addColorStop(1,'#07050c');}ctx.globalAlpha=.97;ctx.fillStyle=g;ctx.fill();
      ctx.save();ctx.clip();ctx.globalAlpha=.35;ctx.strokeStyle='#07060b';ctx.lineWidth=1;for(k=0;k<22;k++){var hx=(k*53)%W,hy=H-6-(k*29)%96;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+10,hy+4);ctx.lineTo(hx+18,hy+2);ctx.stroke();}ctx.restore(); // 바위 결·균열
      if(!Ink){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3;ctx.strokeStyle=theme;ctx.lineWidth=9;ctx.stroke();ctx.globalCompositeOperation='source-over';}
      ctx.globalAlpha=1;ctx.strokeStyle=Ink?PAPER:mix(theme,'#ffffff',.72);ctx.lineWidth=Ink?2:3;ctx.stroke(); // 밟을 수 있는 능선이 보이게 밝은 테
      if(mode==='playing')for(c=0;c<N;c++)if(F.goal[c]>F.hill[c]+1&&Math.random()<.25)addParticle((c+Math.random())*C,H-F.hill[c],(Math.random()-.5)*1.2,-.6-Math.random()*1.2,22,stoneEdge,2.2); // 솟는 동안 흙먼지
    }
    // 쌓인 돌: 칸 사이 틈 없이 한 덩어리로 칠하고, 바깥 윤곽에만 테를 두른다(심사 4차: 칸마다 틈이 있는 UI 타일 같음)
    var cellAt=function(cc,rr){return cc>=0&&cc<N&&rr>=0&&rr<6&&F.grid[rr*N+cc];};
    if(hz){var heap=layStones(F,hz);if(aroundOn&&hz.footing)hz.footing(ctx,Brush,F,footingOf(s));}
    else{
    for(r=0;r<6;r++)for(c=0;c<N;c++){if(!F.grid[r*N+c])continue;var bx=c*C,by=H-(r+1)*C,vary=((r*7+c*3)%3-1)*.1,gr=ctx.createLinearGradient(0,by,0,by+C);
      gr.addColorStop(0,mix(stone,vary>0?'#ffffff':'#000000',Math.abs(vary)));gr.addColorStop(1,mix(stone,'#06050a',.55));ctx.globalAlpha=.97;ctx.fillStyle=gr;ctx.fillRect(bx,by,C,C);
      ctx.globalAlpha=.3;ctx.strokeStyle='#07060b';ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,C-1,C-1); // 옅은 이음매
      if((r*5+c*11)%4===0){ctx.globalAlpha=.4;ctx.beginPath();ctx.moveTo(bx+8,by+6);ctx.lineTo(bx+14,by+15);ctx.lineTo(bx+11,by+C-6);ctx.stroke();}}
    if(Ink){ // 수묵: 덩어리 가장자리에 먹 고임(짙은 굵은 테, 조금씩 흔들림), 안쪽에 비백 점
      ctx.globalAlpha=.8;ctx.strokeStyle='#141110';ctx.lineWidth=5;ctx.lineJoin='round';ctx.beginPath();
      for(r=0;r<6;r++)for(c=0;c<N;c++){if(!F.grid[r*N+c])continue;var px=c*C,py=H-(r+1)*C,j1=((c*13+r*7)%5-2)*.5,j2=((c*5+r*11)%5-2)*.5;
        if(!cellAt(c-1,r)){ctx.moveTo(px+2.5+j1,py);ctx.lineTo(px+2.5+j2,py+C);}if(!cellAt(c+1,r)){ctx.moveTo(px+C-2.5+j2,py);ctx.lineTo(px+C-2.5+j1,py+C);}if(!cellAt(c,r+1)){ctx.moveTo(px,py+2.5+j1);ctx.lineTo(px+C,py+2.5+j2);}}
      ctx.stroke();ctx.fillStyle=PAPER;
      for(r=0;r<6;r++)for(c=0;c<N;c++){if(!F.grid[r*N+c])continue;for(k=0;k<3;k++){ctx.globalAlpha=.16+.1*((c+r+k)%3);ctx.fillRect(c*C+6+((c*17+r*29+k*11)%(C-12)),H-(r+1)*C+7+((c*23+r*5+k*19)%(C-13)),2.2-k*.5,1.2);}}
    }
    ctx.globalAlpha=Ink?.55:.9;ctx.strokeStyle=stoneEdge;ctx.lineWidth=Ink?1:1.5;ctx.beginPath();
    for(r=0;r<6;r++)for(c=0;c<N;c++){if(!F.grid[r*N+c])continue;var ex0=c*C,ey0=H-(r+1)*C;if(!cellAt(c-1,r)){ctx.moveTo(ex0+.75,ey0);ctx.lineTo(ex0+.75,ey0+C);}if(!cellAt(c+1,r)){ctx.moveTo(ex0+C-.75,ey0);ctx.lineTo(ex0+C-.75,ey0+C);}}
    ctx.stroke();
    ctx.globalAlpha=.85;ctx.fillStyle=Ink?PAPER:mix(theme,'#ffffff',.5);for(c=0;c<N;c++){for(r=5;r>=0&&!F.grid[r*N+c];r--);if(r>=0)ctx.fillRect(c*C,H-(r+1)*C,C,2);} // 쌓인 더미의 새 바닥선
    }
    var next=null;landMark=null;for(k=0;k<F.pieces.length;k++)if(!next||F.pieces[k].y-F.pieces[k].land*C>next.y-next.land*C)next=F.pieces[k];
    for(k=0;k<F.pieces.length;k++){var q=F.pieces[k],j;
      if(q===next&&hz){landMark=q.cells.map(function(u){var has=function(dx,dy){return q.cells.some(function(z){return z[0]===u[0]+dx&&z[1]===u[1]+dy;});};return [(q.col+u[0])*C,H-(q.land+u[1]+1)*C,has(-1,0),has(1,0),has(0,1),has(0,-1)];});landMark.near=1-(H-q.land*C-q.y)/300;landMark.low=q.land+Math.min.apply(null,q.cells.map(function(u){return u[1];}))<1;hz.landing(ctx,Brush,landMark,C,landMark.near);}
      else if(q===next){ctx.globalAlpha=Ink?.9:.75;ctx.strokeStyle=PIECE;ctx.lineWidth=Ink?2.6:1.5;ctx.setLineDash([4,3]);ctx.beginPath(); // 가장 먼저 닿을 조각의 착지 자리만, 조각 외곽선 하나로
        for(j=0;j<q.cells.length;j++){var gx=(q.col+q.cells[j][0])*C,gy=H-(q.land+q.cells[j][1]+1)*C,cx0=q.cells[j][0],cy0=q.cells[j][1],has=function(dx,dy){for(var z=0;z<q.cells.length;z++)if(q.cells[z][0]===cx0+dx&&q.cells[z][1]===cy0+dy)return true;return false;};
          if(!has(0,1)){ctx.moveTo(gx+2,gy+2);ctx.lineTo(gx+C-2,gy+2);}if(!has(0,-1)){ctx.moveTo(gx+2,gy+C-2);ctx.lineTo(gx+C-2,gy+C-2);}if(!has(-1,0)){ctx.moveTo(gx+2,gy+2);ctx.lineTo(gx+2,gy+C-2);}if(!has(1,0)){ctx.moveTo(gx+C-2,gy+2);ctx.lineTo(gx+C-2,gy+C-2);}}
        ctx.stroke();ctx.setLineDash([]);}
      var own=function(dx,dy,cx1,cy1){for(var z=0;z<q.cells.length;z++)if(q.cells[z][0]===cx1+dx&&q.cells[z][1]===cy1+dy)return true;return false;};
      if(Ink){drawPieceSprite(q,C,PIECE,1);continue;} // 수묵: 구운 먹 덩이 한 장(칸 이음매·네온 윤곽 없음)
            for(j=0;j<q.cells.length;j++){var tx2=(q.col+q.cells[j][0])*C,ty2=q.y-(q.cells[j][1]+1)*C;ctx.globalAlpha=Ink?.26:.42;ctx.fillStyle=live;ctx.fillRect(tx2,ty2,C,C);} // 속은 반투명: 탄이 비쳐 보이게
      ctx.globalAlpha=1;ctx.strokeStyle=PIECE===HOT?mix(HOT,'#ffd0c4',.3*pulse):PIECE;ctx.lineWidth=PIECE===HOT?2:2.6;ctx.beginPath();
      for(j=0;j<q.cells.length;j++){var ox=(q.col+q.cells[j][0])*C,oy=q.y-(q.cells[j][1]+1)*C,a0=q.cells[j][0],b0=q.cells[j][1];
        if(!own(0,1,a0,b0)){ctx.moveTo(ox,oy+1);ctx.lineTo(ox+C,oy+1);}if(!own(0,-1,a0,b0)){ctx.moveTo(ox,oy+C-1);ctx.lineTo(ox+C,oy+C-1);}if(!own(-1,0,a0,b0)){ctx.moveTo(ox+1,oy);ctx.lineTo(ox+1,oy+C);}if(!own(1,0,a0,b0)){ctx.moveTo(ox+C-1,oy);ctx.lineTo(ox+C-1,oy+C);}}
      ctx.shadowColor=PIECE;ctx.shadowBlur=lite?0:8+6*pulse;ctx.stroke();ctx.shadowBlur=0;} // 바깥 윤곽 한 줄만 밝게, 둘레로 부드럽게 번지는 빛
    // 깨지는 조각(사용자 11-16): 맞으면 금 없이 한지빛으로 깜빡이고, 다 깨지면 솟는 먹 그림처럼 먹폭발로 터져 사라진다("깨지는 검은선표시말고 그냥 깜빡이다가 그림들처럼 폭발하고 사라지도록").
    for(k=0;k<F.pieces.length;k++){var bq=F.pieces[k],dmg=bq.maxHp?1-Math.max(0,bq.hp)/bq.maxHp:0,since=s.tick-(bq.hitTick===undefined?-99:bq.hitTick),blink=since<10?(since>>1)%2===0:dmg>.55&&((s.tick>>2)%(dmg>.8?2:4)===0);
      if(Ink){ctx.save();if(blink&&since<10)ctx.translate((since&1)?1.4:-1.4,0); // 수묵: 깎인 만큼 먹 덩이를 한 번 더 겹쳐 짙게, 맞으면 먹빛으로 떨며 깜빡(네모 칸 채움 없이)
        if(dmg>0)drawPieceSprite(bq,C,PIECE,dmg<.34?.3:dmg<.67?.55:.8);if(blink)drawPieceSprite(bq,C,PIECE,since<10?.75:.45);ctx.restore();continue;}
      for(j=0;j<bq.cells.length;j++){var qx=(bq.col+bq.cells[j][0])*C,qy=bq.y-(bq.cells[j][1]+1)*C;ctx.fillStyle=Ink?'#1e1a18':'#ffffff';
        if(dmg>0){ctx.globalAlpha=dmg<.34?.14:dmg<.67?.3:.46;ctx.fillRect(qx+1,qy+1,C-2,C-2);} // 깎인 만큼 속이 세 단계로 먹에 찬다(선 없이 면으로만, 칸 이음매까지 메워 한 덩어리로)
        if(blink){ctx.globalAlpha=since<10?.55:.32;ctx.fillRect(qx+2,qy+2,C-4,C-4);}}} // 맞은 직후 다섯 번 먹빛으로 깜빡(한지빛은 바탕에 묻혔다), 반 넘게 깎이면 스스로 깜빡이며 곧 깨질 것을 알린다. 윤곽은 늘 그대로
    ctx.globalAlpha=1;
    if(F.bursts)for(k=0;k<F.bursts.length;k++){var bb=F.bursts[k],mx0=0,my0=0;for(j=0;j<bb.cells.length;j++){mx0+=(bb.col+bb.cells[j][0]+.5)*C;my0+=bb.y-(bb.cells[j][1]+.5)*C;}
      mx0/=bb.cells.length;my0/=bb.cells.length;if(bb.age<8){var gx=C*(1.3+.36*bb.cells.length),gy=(1.2+.3*bb.cells.length)/(1.3+.36*bb.cells.length),pg0;ctx.save();ctx.translate(mx0,my0);ctx.scale(1,gy);pg0=ctx.createRadialGradient(0,0,gx*.12,0,0,gx);pg0.addColorStop(0,'rgba(242,233,214,.85)');pg0.addColorStop(.5,'rgba(242,233,214,.5)');pg0.addColorStop(1,'rgba(242,233,214,0)');ctx.globalAlpha=1-bb.age/8;ctx.fillStyle=pg0;ctx.fillRect(-gx,-gx,gx*2,gx*2);ctx.restore();}} /* 터지는 자리 뒤(탄 아래)를 한지 여백으로 걷어 탄막과 떼어 놓는다. 먹 덩이와 폭발은 drawPieceScores 에서 탄 위에 */
    ctx.globalAlpha=1;
    for(k=0;k<F.warns.length;k++){if(hz){hz.mobWarn(ctx,Brush,F.warns[k]);continue;}var w=F.warns[k],a=Math.min(1,w.age/8)*(.8+.2*Math.sin(w.age*.5)); // 아래에서 올라올 몹: 바닥 가장자리에 빛과 위쪽 화살
      var gl=ctx.createRadialGradient(w.x,H,0,w.x,H,40);gl.addColorStop(0,HOT);gl.addColorStop(.5,'rgba(255,90,60,.35)');gl.addColorStop(1,'rgba(255,90,60,0)');ctx.globalCompositeOperation=Ink?'source-over':'lighter';ctx.globalAlpha=.95*a;ctx.fillStyle=gl;ctx.beginPath();ctx.arc(w.x,H,40,Math.PI,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';
      for(var ch=0;ch<3;ch++){var cy=H-26-ch*15-(w.age%16)*.9,ca=a;ctx.globalAlpha=ca;ctx.strokeStyle='#2a0806';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(w.x-13,cy+8);ctx.lineTo(w.x,cy-4);ctx.lineTo(w.x+13,cy+8);ctx.stroke();ctx.strokeStyle=HOT;ctx.lineWidth=3;ctx.stroke();}}
    var deep=hz&&heap&&heap.length?12:30,fog=ctx.createLinearGradient(0,H-deep,0,H);fog.addColorStop(0,Ink?'rgba(242,233,214,0)':'rgba(0,0,0,0)');fog.addColorStop(1,Ink?'rgba(242,233,214,.9)':mix(theme,'#05040a',.7));ctx.globalAlpha=.75;ctx.fillStyle=fog;if(!aroundOn)ctx.fillRect(0,H-deep,W,deep); // 바닥 요소 밑동을 장면 안개에 묻는다(접지감). 쌓인 돌은 떨어지는 돌만큼 짙게 남도록 밑단만
    ctx.restore();
  }
  // 아래에서 솟는 수묵 소재(사용자 11-15): 예고는 인주색 화살, 그림은 먹(곱하기 합성)으로. 그림은 종류마다 한 번 구워 둔다.
  var riserArt={},RISER_FUME={candle:[1,-.95],cauldron:[.8,-.7],vial:[.3,-1],hourglass:[.3,.45],skull:[.4,.35],chalice:[.8,-.9]},RISER_THIN={syringe:.45,heel:.85,tomb:.7,sword:.3,spear:.3,bamboo:.5,chain:.35,key:.45,hexagram:.8,scythe:.75,vial:.6,tower:.55,rose:.6,candle:.75,chalice:.7}; // 솟을 자리 띠 폭(그림 폭을 따른다)
  var RiserArt=Ink&&global.HapilInkRisers||null,riserStage=-1; // 원화(src/ink-risers-v43.js). 없는 소재와 아직 못 받은 소재는 아래 코드 그림을 쓴다
  function riserSprite(r){var pic=RiserArt&&RiserArt.sprite(r.kind,r.size);if(pic)return pic;if(RiserArt)RiserArt.want(r.kind);
    var hz=r.kind==='glyph'&&hazardBrush(),key=(hz?'인장':r.kind)+':'+r.emblem+':'+r.size+':'+scale,hit=riserArt[key];if(hit)return hit;if(hz&&(hit=hz.emblem(Brush,Arcade.GLYPHS[r.emblem],r.size,scale)))return riserArt[key]=hit;var M=global.InkMotifs;if(!M||!M[r.kind])return null;
    var half=r.size*1.5,c=offscreen(half*2*scale,half*2*scale),q=c.getContext('2d');q.scale(scale,scale);q.translate(half,half);
    if(Ink&&Ink.raw)Ink.raw(1);try{M[r.kind](q,r.size,r.kind==='glyph'?Arcade.GLYPHS[r.emblem]:null);}finally{if(Ink&&Ink.raw)Ink.raw(-1);}
    if(M.seeThrough)try{var pd=q.getImageData(0,0,c.width,c.height);M.seeThrough(pd.data);q.putImageData(pd,0,0);}catch(e){} // 흰빛·한지로 칠한 면은 바탕이 비치게(사용자 11-16)
    return riserArt[key]={image:c,half:half};}
  /* 보스 몸 위를 지나는 솟는 그림·바위 파편은 옅게(11-18 심사 "바위 파편이 보스를 가림"): 보스 중심 70px 안은 35%, 150px에서 원래대로. 판정은 그대로 */
  var gloomFor=-1;
  function gloomTint(s){ // 대피 자리 밖의 어둠은 그 부의 빛깔을 눌러 쓴다: 잿빛 판 대신 그곳의 저녁이 된다
    if(!V44R.tint||gloomFor===s.stageIndex)return;gloomFor=s.stageIndex;if(!Hue||!Hue.mistColor||!s.hue){V44R.tint(null);return;}
    var c=Hue.mistColor(s,Arcade.STAGES).split(','),m=(+c[0]+ +c[1]+ +c[2])/3;V44R.tint(c.map(function(v,i){return Math.max(14,Math.min(86,Math.round([34,29,36][i]+(v-m)*1.15+6)));}).join(','));
  }
  var bossFront=0;
  function bossForward(s){ // 떨어지거나 솟은 큰 그림이 몸에 걸친 동안 보스가 그 앞에 선다(1-2 16차 심사 네 분야: 톱니와 신호등이 보스를 덮어 누가 주인공인지 사라졌다)
    var R=s.risers,i,r,k=0;if(R&&s.stage==='card')for(i=0;i<R.length;i++){r=R[i];if(r.age>=Arcade.RISER_WARN&&!r.broken&&r.dir!=='spit')k=Math.max(k,(1-bossDuck(s,r.x,r.y,r.size*.6))/.84*(r.fade?1-r.fade/Arcade.RISER_FADE:1));}
    bossFront+=(k-bossFront)*(k>bossFront?.35:.16);if(bossFront>.05)drawBossAbove(s,bossFront);
  }
  function bossDuck(s,x,y,pad){var b=s.boss;if(!b||!b.present)return 1;var d=Math.hypot(x-b.x,y-b.y)-(pad||0);if(d>=150)return 1;var p=s.player,near=Math.max(0,Math.min(1,(170-Math.hypot(x-p.x,y-p.y))/60)),v=d<=70?.16:.16+.84*(d-70)/80;return v+(1-v)*near*.8;} // 영웅 곁에서는 맞을 수 있으니 다시 짙어진다
  /* 체력 막대가 놓인 띠를 지나는 큰 그림은 그 동안만 옅어진다(1-2 19차 심사 구도·UX: 떨어지는 조각과 솟는 그림이 보스 체력 막대를 덮었다). 영웅은 그 높이까지 오르지 않는다 */
  function hudVeil(top){var room=beamRoom(0);if(!compact||room<20)return 1;return 1-.64*Math.max(0,Math.min(1,(76-room-top)/46));}
  /* 솟거나 떨어지는 그림이 지나갈 붉은 길도 휴대폰 여백까지 잇는다(그림만) */
  function roadRoom(){return aroundOn?[beamRoom(0)+12,beamRoom(1)+12]:null;}
  function sigsOut(s){return aroundOn&&!!V44R&&!!V44R.spills&&!!s.v44&&V44R.spills(s,roadRoom());} // 보스 고유 공격이 판 위아래 밖으로 이어지는가
  function roadsOut(s){if(!aroundOn||!s.risers||!hazardBrush())return false;return s.risers.some(function(r){return !r.fade&&!r.held&&(!r.dir||r.dir==='up'||r.dir==='down');});}
  function roadsBeyond(s){
    if(!roadsOut(s))return;aroundOver.push([null,1,function(){var hz=hazardBrush();s.risers.forEach(function(r){if(r.fade||r.held||r.dir&&r.dir!=='up'&&r.dir!=='down')return;
      var o={font:RUNE_FONT,scale:scale,warn:Arcade.RISER_WARN,wide:r.size*(RiserArt&&RiserArt.width(r.kind)||RISER_THIN[r.kind]||.9),box:RiserArt&&RiserArt.box(r.kind),room:roadRoom(),duck:bossDuck(s,r.x,r.y)*(1-.68*glyphHush(s,Arcade.RISER_WARN-r.age))};if(r.age<Arcade.RISER_WARN)hz.riserWarn(ctx,Brush,r,o);else{delete o.duck;hz.riserRoad(ctx,Brush,r,o);}});}]);
  }
  var riserLook=0;
  function drawRisers(s,under,side){if(RiserArt&&riserStage!==s.stageIndex){riserStage=s.stageIndex;riserArt={};var sigDef=global.HapilBossSigsV44&&global.HapilBossSigsV44.DEFS[s.stageIndex];RiserArt.keep(Arcade.motifPlan(s.stageIndex).concat('throw-'+Arcade.stageWeapon(s.stageIndex),sigDef&&sigDef.risers||[]));if(s.stageIndex===2&&Hazards)Hazards.hands();}
    var R=s.risers;if(!R||!R.length)return;ctx.save();
    for(var k=0;k<R.length;k++){var r=R[k],HOT=Ink?'#c2362a':FLOOR_HOT,INKC='#1e1a18',PAPERC='#f2e9d6',thin=RiserArt&&RiserArt.width(r.kind)||RISER_THIN[r.kind]||.9,wide=r.size*thin,hz=hazardBrush();if(side&&(r.age<Arcade.RISER_WARN||r.fade||(side===1?r.y-r.size>EDGE_TOP:r.y+r.size<H-EDGE_LOW)))continue; // 판 끝에 걸친 그림만 한 번 더(1: 위, 2: 아래)
      if(hz&&r.age<Arcade.RISER_WARN){hz.riserWarn(ctx,Brush,r,{font:RUNE_FONT,scale:scale,warn:Arcade.RISER_WARN,wide:wide,room:roadRoom(),box:RiserArt&&RiserArt.box(r.kind),art:riserSprite(r),duck:(r.dir==='spit'?1:bossDuck(s,r.x,r.y))*(1-.55*laterOf(s,Arcade.RISER_WARN-r.age))*(1-.68*glyphHush(s,Arcade.RISER_WARN-r.age)),over:!under});continue;}
      if(hz&&under&&!r.fade&&!r.held)hz.riserRoad(ctx,Brush,r,{wide:wide,room:roadRoom(),box:RiserArt&&RiserArt.box(r.kind)});
      if(r.age<Arcade.RISER_WARN&&r.dir==='spit'){if(under)continue; /* 보스가 뱉을 그림: 보스 입에서 날아갈 방향으로 먹 점선과 화살촉, 그림이 작게 맺힌다 */
        var sa=Math.min(1,r.age/8),ux=r.vx/(Math.hypot(r.vx,r.vy)||1),uy=r.vy/(Math.hypot(r.vx,r.vy)||1),len=60+r.age*2.2;ctx.save();ctx.globalAlpha=.8*sa;ctx.strokeStyle=INKC;ctx.lineWidth=2.2;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x+ux*len,r.y+uy*len);ctx.stroke();ctx.setLineDash([]);
        ctx.fillStyle=HOT;ctx.beginPath();ctx.moveTo(r.x+ux*(len+12),r.y+uy*(len+12));ctx.lineTo(r.x+ux*len-uy*7,r.y+uy*len+ux*7);ctx.lineTo(r.x+ux*len+uy*7,r.y+uy*len-ux*7);ctx.closePath();ctx.fill();
        var sart=riserSprite(r);if(sart){var sc=.25+.55*r.age/Arcade.RISER_WARN;ctx.globalAlpha=.55+.4*sa;ctx.globalCompositeOperation=Ink?'multiply':'source-over';ctx.drawImage(sart.image,r.x-sart.half*sc,r.y-sart.half*sc,sart.half*2*sc,sart.half*2*sc);}
        ctx.restore();continue;}
      if(r.age<Arcade.RISER_WARN){if(under)continue;var a=Math.min(1,r.age/8)*(.8+.2*Math.sin(r.age*.5)); // 솟을 자리: 솟을 폭만큼의 인주 띠, 한지 바탕에 먹 테를 두른 화살, 머물 높이까지 잇는 점선
        var rdir=r.dir||'up',wc=rdir==='left'||rdir==='right'?r.y:r.x,wa=rdir==='down'?H+100-r.ay:rdir==='left'?H-r.ax:rdir==='right'?r.ax-W+H:r.apex+70;ctx.save();if(rdir==='down')ctx.transform(1,0,0,-1,0,H+100);else if(rdir==='up')ctx.translate(0,-70);else if(rdir==='left')ctx.transform(0,1,-1,0,H,0);else if(rdir==='right')ctx.transform(0,1,1,0,W-H,0);
        ctx.globalAlpha=.85*a;ctx.fillStyle=HOT;ctx.fillRect(wc-wide,H-5,wide*2,5);
        ctx.globalAlpha=.8*a;ctx.strokeStyle=HOT;ctx.lineWidth=2.4;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(wc,H-70);ctx.lineTo(wc,wa);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(wc-12,wa);ctx.lineTo(wc+12,wa);ctx.stroke();ctx.beginPath();ctx.arc(wc,wa,5,0,TAU);ctx.stroke();
        for(var ch=0;ch<3;ch++){var cy=H-26-ch*15-(r.age%16)*.9;ctx.globalAlpha=a;ctx.lineJoin='round';ctx.strokeStyle=PAPERC;ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(wc-13,cy+8);ctx.lineTo(wc,cy-4);ctx.lineTo(wc+13,cy+8);ctx.stroke();ctx.strokeStyle=INKC;ctx.lineWidth=6.5;ctx.stroke();ctx.strokeStyle=HOT;ctx.lineWidth=3.6;ctx.stroke();}
        ctx.restore();continue;}
      var art=riserSprite(r);if(!art)continue;var f=r.fade?r.fade/Arcade.RISER_FADE:0,bob=Math.sin(visual*2.2+k)*2,rising=!r.fade&&(r.dir||'up')==='up'&&r.y>r.apex+2,sq=r.held>0&&r.held<10?1-.08*Math.sin(r.held/10*Math.PI):1;
      if(r.fade){if(under){if(r.broken)drawRiserShards(r,art,f,k,bossDuck(s,r.x,r.y));else drawInkBurst(r,f,k);}if(r.broken)continue;} // 깨진 조각과 먹 폭발은 탄 아래 층에(12-25 심사: 탑 조각이 탄을 가리고, 같은 먹빛에 흰 테라 탄처럼 보였다)
      if(under&&rising&&hz){for(var sk=-1;sk<=1;sk++)Brush.dab(ctx,r.x+sk*wide*.4,r.y+r.size*.4,r.x+sk*wide*.5,r.y+r.size*.4+Math.min(150,H-r.y)*(sk?.72:1),wide*(sk?.42:.6),{alpha:sk?.26:.34,under:0,seed:k*3+sk+4});} // 솟는 동안 아래로 끌리다 가늘게 빠지는 붓 꼬리 세 갈래(네모난 띠는 바코드처럼 보였다)
      else if(under&&rising){var tg=ctx.createLinearGradient(0,r.y,0,H);tg.addColorStop(0,'rgba(30,26,24,.42)');tg.addColorStop(1,'rgba(30,26,24,0)');ctx.fillStyle=tg; // 솟는 동안 아래로 끌리는 갈필 먹 자국(세 갈래)
        for(var st=-1;st<=1;st++)ctx.fillRect(r.x+st*r.size*.13-r.size*.04,r.y+r.size*.3,r.size*.08,(H-r.y)*(st?.7:1));}
      if(!under&&r.held===1&&!r.splashed){r.splashed=true;for(var d=0;d<11;d++)addParticle(r.x+(Math.random()-.5)*r.size*1.2,r.y+r.size*.8,(Math.random()-.5)*3.6,-.6-Math.random()*2.4,30,INKC,2.6+Math.random()*3.4);} // 다 솟은 순간 먹물이 튄다
      var mv=r.kind,painted=!!art.rim,spin=mv==='whirl'?-visual*2.6:mv==='gear'?visual*(painted?.7:1.5):0,swing=mv==='web'?Math.sin(visual*1.4+k)*.045:mv==='mirror'||mv==='key'?Math.sin(visual*1.9+k)*.04:mv==='bell'?Math.sin(visual*3.2+k)*.09:mv==='chain'?Math.sin(visual*2.1+k)*.07:mv==='scythe'?Math.sin(visual*1.7+k)*.05:0,swayX=mv==='cloud'?Math.sin(visual*1.1+k)*5:mv==='wave'?Math.sin(visual*2+k)*3:0,flick=mv==='flame'?1+(painted?.45:1)*(.07*Math.sin(visual*11+k)+.04*Math.sin(visual*17)):1; // 움직이는 소재: 회오리·톱니는 돌고, 구름·파도는 흐르고, 불길은 일렁이고, 종·사슬·낫은 위쪽을 축으로 흔들린다(판정 원 안에서만 움직인다)
      ctx.save();ctx.translate(r.x+swayX,r.y+bob);ctx.rotate(r.lean*(1-f)+Math.sin(visual*1.3+k*2)*.03);ctx.scale(2-sq,sq);
      if(under){ /* 한지 여백(바탕 가림)은 없앴다: 그림 둘레로 배경이 그대로 보이게(사용자 11-16 "앵간한거 다 배경처리해") */
      // 밑동의 먹 번짐: 모든 소재에 같은 표시로 '솟은 위험물'임을 알린다
      var bg=ctx.createRadialGradient(0,r.size*.98,0,0,r.size*.98,r.size*.7);bg.addColorStop(0,'rgba(30,26,24,.5)');bg.addColorStop(1,'rgba(30,26,24,0)');ctx.globalAlpha=1-f;ctx.fillStyle=bg;ctx.save();ctx.scale(1,.32);ctx.beginPath();ctx.arc(0,r.size*.98/.32,r.size*.7,0,TAU);ctx.fill();ctx.restore();ctx.restore();continue;}
      var rdm=r.maxHp?1-Math.max(0,r.hp)/r.maxHp:0,rsn=s.tick-(r.hitTick===undefined?-99:r.hitTick),rbl=!f&&(rsn<10?(rsn>>1)%2===0:rdm>.55&&((s.tick>>2)%(rdm>.8?2:4)===0)); /* 탄에 맞으면 테트리스 조각처럼 깜빡인다(사용자 11-16) */
      var duck=bossDuck(s,r.x,r.y,r.size*.6)*hudVeil(r.y-r.size*.9);ctx.globalAlpha=(f?Math.max(0,.45-f*.9):1)*duck;if(rbl)ctx.translate((rsn&1?1.6:-1.6),0);ctx.globalCompositeOperation=Ink?'multiply':'source-over';if(!f&&RISER_FUME[mv]&&s.tick%9===k%9&&r.fumeTick!==s.tick){r.fumeTick=s.tick;var fu=RISER_FUME[mv];addParticle(r.x+(Math.random()-.5)*r.size*fu[0],r.y+r.size*fu[1],(Math.random()-.5)*.5,-.5-Math.random()*.7,34,INKC,1.4+Math.random()*1.8);} // 촛불 그을음·가마솥 김·약병 기포·모래: 먹 점이 피어오른다(그리기만)
      var blink=mv==='eye'&&!painted?Math.max(0,1-Math.abs(((visual*.55+k*.37)%1)-.5)*14):0,flap=mv==='wing'?1+.05*Math.sin(visual*4.2+k):mv==='book'?1+.03*Math.sin(visual*3+k):1;
      if(r.look===undefined)r.look=riserLook++;ctx.save();if(!spin){var lk=r.look*.618%1;ctx.rotate((lk-.5)*.13);ctx.scale(r.look&1&&mv!=='glyph'&&mv!=='clock'&&mv!=='seal'?-(.95+.1*lk):.95+.1*lk,.95+.1*lk);} /* 나란히 솟은 같은 그림이 복사본으로 보이지 않게 하나 걸러 뒤집고 크기·기울기를 조금씩 달리한다(28차 심사 VFX) */if(spin){if(painted&&mv==='whirl'){ctx.scale(1,.72);ctx.rotate(spin);ctx.scale(1,1/.72);}else ctx.rotate(spin);}if(blink)ctx.scale(1,1-.82*blink);if(flap!==1){ctx.translate(-r.size*.62,0);ctx.scale(flap,2-flap);ctx.translate(r.size*.62,0);}if(swing){ctx.translate(0,-r.size*.85);ctx.rotate(swing);ctx.translate(0,r.size*.85);}if(flick!==1){ctx.translate(0,r.size*.9);ctx.scale(2-flick,flick);ctx.translate(0,-r.size*.9);}if(painted){ctx.globalCompositeOperation='source-over';var ba=ctx.globalAlpha;ctx.globalAlpha=ba*(f?.3:.7);ctx.drawImage(art.rim,-art.half,-art.half,art.half*2,art.half*2);ctx.globalAlpha=ba;ctx.globalCompositeOperation='multiply';} /* 바깥 윤곽만 따라가는 가는 한지 테. 그림 안과 둘레로는 배경이 그대로 비친다 */ctx.drawImage(art.image,-art.half,-art.half,art.half*2,art.half*2);if(rbl){ctx.globalAlpha=.85*duck;ctx.drawImage(art.image,-art.half,-art.half,art.half*2,art.half*2);} /* 맞으면 먹이 한 번 더 짙게 번쩍(바래지 않게, 재심사 연출·조명) */ctx.restore();ctx.globalCompositeOperation='source-over';
      if(!f&&hz&&duck<.62){} // 보스 몸에 걸쳐 옅어진 그림에는 낙관도 찍지 않는다: 그림은 사라졌는데 붉은 글자만 떠 있었다(1-2 18차 심사)
      else if(!f&&hz&&H-20-r.y<-r.size*.8){} // 아직 판 밑에 잠긴 그림
      else if(!f&&hz)hz.seal(ctx,Math.min(r.size*.62,thin*r.size+14),Math.min(r.size*.86,H-20-r.y),{font:RUNE_FONT,scale:scale,alpha:(.86+.14*Math.sin(visual*5+k))*duck});
      else if(!f){var sx=Math.min(r.size*.62,thin*r.size+16),sy=r.size*.86,pl=.75+.25*Math.sin(visual*6+k);ctx.globalAlpha=.75+.25*pl;ctx.fillStyle=PAPERC;ctx.fillRect(sx-14.5,sy-14.5,29,29);ctx.fillStyle=INKC;ctx.fillRect(sx-12.5,sy-12.5,25,25);ctx.fillStyle=HOT;ctx.fillRect(sx-10.5,sy-10.5,21,21);ctx.fillStyle=PAPERC;ctx.fillRect(sx-5.2,sy-5.2,10.4,3.2);ctx.fillRect(sx-5.2,sy+2,10.4,3.2);} // 판정이 켜진 동안만 찍히는 인주 낙관(경고 표시). 사라질 때는 꺼진다
      ctx.restore();}
    ctx.restore();}
  /* 깨진 그림(사용자 11-16 "그림도 테트리스처럼 공격으로 폭파시킬수 있게"): 구운 그림이 금 간 대로 뾰족한 조각으로 갈라져 바깥으로 튀고 돌며 떨어진다. 먹폭발은 그 뒤에 함께 핀다.
     네모로 자르면 회색 색종이처럼, 테만 두르면 유리 조각처럼 보였다(12-24 1차 심사, 4스테이지 탑) → 모서리를 흩뜨린 그물로 가르고, 담묵으로 채운 몸 위에 그림을 얹고, 금은 몸 위에만 긋는다.
     처음 깨질 때 조각을 한 장에 구워 두고 그 뒤로는 돌려 붙이기만 한다. */
  var SHARD_GRID=6,shardMeshes=[],shardKept=[];
  function shardMesh(n){ // 조각마다 [x,y] 꼭짓점들(그림 너비 비율). 이웃한 조각이 모서리를 함께 쓴다
    if(shardMeshes[n])return shardMeshes[n];
    var G=SHARD_GRID,sd=n*7919+13,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},P=[],out=[],i,j,q;
    for(j=0;j<=G;j++)for(i=0;i<=G;i++)P.push([(i+(i&&i<G?(rn()-.5)*.8:0))/G,(j+(j&&j<G?(rn()-.5)*.8:0))/G]);
    for(j=0;j<G;j++)for(i=0;i<G;i++){q=[P[j*(G+1)+i],P[j*(G+1)+i+1],P[(j+1)*(G+1)+i+1],P[(j+1)*(G+1)+i]];
      if(rn()<.5)out.push(q);else if(rn()<.5)out.push([q[0],q[1],q[2]],[q[0],q[2],q[3]]);else out.push([q[0],q[1],q[3]],[q[1],q[2],q[3]]);}
    // 모서리를 뜯긴 듯 우둘투둘하게: 곧은 변이면 잘라 낸 유리 조각처럼 보인다. 흩뜨림은 자리로만 정해져 맞닿은 두 조각이 같은 결을 나눠 갖는다
    function bump(x,y){var v=Math.sin(x*917.3+y*431.7+n*5.1)*43758.5453;return v-Math.floor(v)-.5;}
    return shardMeshes[n]=out.map(function(p){var r=[],a,b,k,t,x,y,d;
      for(i=0;i<p.length;i++){a=p[i];b=p[(i+1)%p.length];d=Math.hypot(b[0]-a[0],b[1]-a[1]);r.push(a);for(k=1;k<6;k++){t=k/6;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t;r.push([x+bump(x,y)*d*.2,y+bump(y,x)*d*.2]);}}
      return r;});
  }
  function shardSheet(art,n){
    if(art.shards)return art.shards;
    var D=art.half*2,k=art.image.width/D,mesh=shardMesh(n),cells=[],x=0,y=0,row=0,PAD=3,i,j;
    for(i=0;i<mesh.length;i++){var p=mesh[i],x0=1,y0=1,x1=0,y1=0,mx=0,my=0;for(j=0;j<p.length;j++){x0=Math.min(x0,p[j][0]);x1=Math.max(x1,p[j][0]);y0=Math.min(y0,p[j][1]);y1=Math.max(y1,p[j][1]);mx+=p[j][0]/p.length;my+=p[j][1]/p.length;}
      var w=Math.ceil((x1-x0)*D*k)+PAD*2,h=Math.ceil((y1-y0)*D*k)+PAD*2;if(x+w>1024){x=0;y+=row;row=0;}cells.push({p:p,mx:mx,my:my,x0:x0,y0:y0,sx:x,sy:y,w:w,h:h,dw:w/k,dh:h/k,ox:(mx-x0)*D+PAD/k,oy:(my-y0)*D+PAD/k,full:0});x+=w;row=Math.max(row,h);}
    var c=offscreen(1024,y+row),g=c.getContext('2d'),sw=Math.max(8,Math.round(art.image.width/6)),sh=Math.max(8,Math.round(art.image.height/6)),body=offscreen(sw,sh),b=body.getContext('2d',{willReadFrequently:true}),px=null;
    if(Ink&&Ink.raw)Ink.raw(1);
    try{b.drawImage(art.image,0,0,sw,sh);for(i=0;i<4;i++)b.drawImage(body,0,0); /* 겹쳐 그려 그림의 몸을 속이 찬 덩어리로 */b.globalCompositeOperation='source-in';b.fillStyle='#8d8578';b.fillRect(0,0,sw,sh);
      try{px=b.getImageData(0,0,sw,sh).data;}catch(err){}
      g.lineJoin='miter';g.miterLimit=2;
      for(i=0;i<cells.length;i++){var e=cells[i],hit=0,all=0;
        g.save();g.beginPath();g.rect(e.sx,e.sy,e.w,e.h);g.clip();g.translate(e.sx+PAD,e.sy+PAD);g.scale(k,k);g.translate(-e.x0*D,-e.y0*D);
        g.beginPath();for(j=0;j<e.p.length;j++)g[j?'lineTo':'moveTo'](e.p[j][0]*D,e.p[j][1]*D);g.closePath();
        g.save();g.clip();g.globalAlpha=.86;g.drawImage(body,0,0,D,D);g.globalAlpha=.78;g.drawImage(art.image,0,0,D,D);g.restore();
        g.globalCompositeOperation='source-atop';g.strokeStyle='#1e1a18';g.globalAlpha=.55;g.lineWidth=5;g.stroke();g.globalAlpha=.34;g.strokeStyle='#f6eeda';g.lineWidth=1.4;g.stroke();g.restore(); // 깨진 단면: 안쪽은 먹이 고이고 끝은 종이가 뜯겨 희끗하다(또렷한 흰 테는 탄의 표시라 쓰지 않는다)
        if(px)for(var u=.25;u<1;u+=.25)for(var v=.25;v<1;v+=.25){var ax=Math.min(sw-1,((e.x0*D+e.dw*u)/D*sw)|0),ay=Math.min(sh-1,((e.y0*D+e.dh*v)/D*sh)|0);all++;if(px[(ay*sw+ax)*4+3]>120)hit++;}
        e.full=px?hit/all:1;}
    }finally{if(Ink&&Ink.raw)Ink.raw(-1);}
    shardKept.push(art);if(shardKept.length>4)shardKept.shift().shards=null; // 최근에 깨진 네 가지만 들고 있는다
    return art.shards={image:c,cells:cells};
  }
  function drawRiserShards(r,art,f,k,duck){
    duck=duck===undefined?1:duck;var seed=((r.x*31+r.size*17+k*7)|0)>>>0,sd=seed,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},e=1-Math.pow(1-f,2),sheet=shardSheet(art,seed%6),D=art.half*2,show=Math.min(.85,(1-f)*2.2)*duck,i; // 옅어지는 대신 작아지며 사라진다(반쯤 비치면 유리처럼 보였다)
    ctx.save();
    for(i=0;i<sheet.cells.length;i++){var q=sheet.cells[i],ox=(q.mx-.5)*D,oy=(q.my-.5)*D,len=Math.hypot(ox,oy)||1,sp=r.size*(.5+rn()*.9),vx=ox/len*sp+(rn()-.5)*r.size*.3,vy=oy/len*sp-r.size*(.2+rn()*.4),rot=(rn()-.5)*5,cut=rn(),sc=1-f*(.45+.5*cut);
      if(cut<.06||q.full<.2)continue; /* 그림이 거의 없는 칸과 몇 조각은 먹폭발 속에 사라진다 */
      ctx.save();ctx.translate(r.x+ox+vx*e,r.y+oy+vy*e+f*f*r.size*1.3);ctx.rotate(rot*e);ctx.scale(sc,sc);ctx.globalAlpha=show;ctx.drawImage(sheet.image,q.sx,q.sy,q.w,q.h,-q.ox,-q.oy,q.dw,q.dh);ctx.restore();}
    ctx.restore();drawInkBurst(r,f,k);
  }
  /* 먹 폭발(사용자 11-16 "사라지그전에 먹폭발한변하고 사라지도록 불꽃놀이 수묵화버전마냥 화려하게"): 솟은 그림이 사라질 때 먹물이 불꽃처럼 터진다.
     옅은 먹(담묵)으로만 그려 가장 짙은 먹인 적 탄과 헷갈리지 않는다. 가운데 먹 덩이가 번지고 → 첫 꽃(붓 획 빛살 열여덟, 끝에 먹방울, 뒤로 떨어지는 먹점) → 늦게 피는 둘째 꽃(작은 먹꽃 여럿). 그리기만 하고 판정은 없다. 감싸는 원은 그리지 않는다. */
  function drawInkBurst(r,f,k){if(burstSheets(r,f,k))return;var sd=((r.x*73+r.size*11+k*37)|0)>>>0,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},S=r.size,cx=r.x,cy=r.y-S*.1,C=Ink?'#1e1a18':'#ffe2a0',P=Ink?'#fbf6ea':'#ffffff',e=1-Math.pow(1-Math.min(1,f*1.7),3),fall=f*f*S*.8,al=Math.pow(1-f,1.15),punch=f<.2?1-f/.2:0,i,j,t,q,n;
    ctx.save();ctx.lineCap='round';
    if(f<.3){var pa=1-f/.3;ctx.globalAlpha=.7*pa;var pg=ctx.createRadialGradient(cx,cy,0,cx,cy,S*(.5+.9*e));pg.addColorStop(0,P);pg.addColorStop(1,Ink?'rgba(251,246,234,0)':'rgba(255,255,255,0)');ctx.fillStyle=pg;ctx.fillRect(cx-S*1.5,cy-S*1.5,S*3,S*3);} // 터지는 순간 가운데가 한지빛으로 번쩍(밝은 쪽 대비라 짙은 탄과 겹치지 않는다)
    ctx.globalCompositeOperation=Ink?'multiply':'lighter';ctx.fillStyle=C;ctx.strokeStyle=C;
    if(f<.45){var ca=1-f/.45;ctx.globalAlpha=(.42+.25*punch)*ca;ctx.beginPath();n=18;for(i=0;i<=n;i++){t=i/n*TAU;q=S*(.18+.42*e)*(i<n?.7+.6*rn():1);if(i===n){ctx.closePath();break;}var px=cx+Math.cos(t)*q,py=cy+Math.sin(t)*q;if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}ctx.fill();} // 가운데 먹 덩이가 퍼지며 옅어진다
    n=18;for(i=0;i<n;i++){var big=i%3===0,ang=i/n*TAU+rn()*.3,L=S*(big?1.6+.7*rn():.8+.5*rn())*e,w=S*(big?.09+.04*rn():.035+.03*rn()),hx=cx+Math.cos(ang)*L,hy=cy+Math.sin(ang)*L+fall*(big?1.2:.8),tx=cx+Math.cos(ang)*L*.3,ty=cy+Math.sin(ang)*L*.3+fall*.3; // 첫 꽃: 긴 붓 획 여섯·짧은 획 열둘, 끝이 무게로 처진다
      ctx.globalAlpha=al*(big?.42+.3*punch:.28+.15*rn());ctx.lineWidth=w*(1-f*.6);ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(cx+Math.cos(ang)*L*.72,cy+Math.sin(ang)*L*.72+fall*.4,hx,hy);ctx.stroke();
      var hr=w*(.9+.5*rn())*(1-f*.4),ux=Math.cos(ang),uy=Math.sin(ang);ctx.globalAlpha=al*(big?.45:.3);ctx.beginPath();ctx.moveTo(hx+ux*hr*1.8,hy+uy*hr*1.8);ctx.quadraticCurveTo(hx-uy*hr*1.2,hy+ux*hr*1.2,hx-ux*hr,hy-uy*hr);ctx.quadraticCurveTo(hx+uy*hr*1.2,hy-ux*hr*1.2,hx+ux*hr*1.8,hy+uy*hr*1.8);ctx.fill(); // 끝의 먹방울: 물방울 꼴(둥근 탄과 헷갈리지 않게)
      for(j=1;j<=3;j++){var bk=L*(1-j*.16),dx=cx+Math.cos(ang)*bk,dy=cy+Math.sin(ang)*bk+fall*(1+j*.35);ctx.globalAlpha=al*(.28-.07*j);ctx.fillRect(dx-w*.2,dy-w*.45,w*.4,w*.9);}} // 뒤로 흘러내리는 먹점
    var B=[[.18,.55],[.3,.55],[.42,.5]];for(i=0;i<3;i++){var st0=B[i][0];if(f<st0)continue; // 둘째 꽃: 시차를 두고 크게 피는 먹꽃 셋
      var g2=Math.min(1,(f-st0)/B[i][1]),e2=1-Math.pow(1-g2,2),a2=Math.pow(1-g2,1.2)*.55,ba=rn()*TAU+i*2.1,br=S*(1.1+.5*rn()),bx=cx+Math.cos(ba)*br,by=cy+Math.sin(ba)*br*.8+fall*1.1,m=12;
      ctx.globalAlpha=a2*.8;ctx.fillRect(bx-S*.04,by-S*.04,S*.08,S*.08);
      for(j=0;j<m;j++){var sa=j/m*TAU+rn()*.4,sl=S*(.32+.2*rn())*e2;ctx.globalAlpha=a2*(.45+.4*rn());ctx.lineWidth=S*(.03+.02*rn());ctx.beginPath();ctx.moveTo(bx+Math.cos(sa)*sl*.25,by+Math.sin(sa)*sl*.25);ctx.quadraticCurveTo(bx+Math.cos(sa)*sl*.7,by+Math.sin(sa)*sl*.7,bx+Math.cos(sa)*sl,by+Math.sin(sa)*sl+sl*.35*g2);ctx.stroke();}}
    ctx.restore();}
  // 구운 먹 불꽃 시트로 터뜨린다: 먹 덩이가 번지고, 큰 꽃 하나가 피고, 늦게 작은 꽃 둘이 엇갈려 핀다. 시트를 아직 못 받았으면 false(위의 획 그림).
  function burstSheets(r,f,k){var big=dots.bossBurst,mob=dots.mobBurst;if(!Ink||!big||!mob)return false;var S=r.size,a=((((r.x*73+r.size*11+k*37)|0)>>>0)%628)/100,bx=Math.cos(a)*S,by=Math.sin(a)*S*.7,fall=f*f*S*.5;
    function put(sheet,D,u,x,y,w,rot,al){if(u<0||u>=1)return;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=al;ctx.drawImage(sheet,Math.min(D[0]-1,u*D[0]|0)*D[1],0,D[1],D[1],-w/2,-w/2,w,w);ctx.restore();}
    ctx.save();Ink.raw(1);if(f<.3){var pa=1-f/.3,pg=ctx.createRadialGradient(r.x,r.y,0,r.x,r.y,S*1.2);pg.addColorStop(0,'rgba(251,246,234,'+(.7*pa).toFixed(3)+')');pg.addColorStop(1,'rgba(251,246,234,0)');ctx.fillStyle=pg;ctx.fillRect(r.x-S*1.2,r.y-S*1.2,S*2.4,S*2.4);} // 터지는 순간 한지빛 번쩍
    ctx.globalCompositeOperation='multiply';put(mob,DOTS_FX.mobBurst,f*1.8,r.x,r.y,S*2.4,a,.7);put(big,DOTS_FX.bossBurst,f*1.2,r.x,r.y+fall,S*4.2,0,.85);
    put(big,DOTS_FX.bossBurst,(f-.22)/.78,r.x+bx,r.y+by+fall,S*2.3,.5,.7);put(big,DOTS_FX.bossBurst,(f-.38)/.62,r.x-bx*.9,r.y-by*.9+fall,S*1.9,-.6,.6);
    Ink.raw(-1);ctx.restore();return true;}
  // 영웅이 바닥 줄·떨어지는 조각과 겹칠 때 영웅 뒤에 어두운 후광을 깔아 묻히지 않게 한다(심사 4차)
  // 영웅 둘레 한지빛(배포 뒤 실플레이 심사 11-19: 흰 영웅과 판정점이 먹빛 탄 더미에 묻힌다): 탄이 가까이 몰리면 영웅 뒤 바탕을 한지빛으로 밝혀 탄·영웅 윤곽이 또렷하게. 탄보다 아래 층이라 탄은 가리지 않는다. 광선·예고보다도 아래다(12-24 1차 심사: 이 빛이 영웅 둘레의 예고를 지워 빈 길로 보였다)
  var HERO_LIGHT_R=60,HERO_LIGHT_NEAR=90,HERO_LIGHT_MIN=4,heroLightK=0;
  var heroLightArt=null;
  function drawHeroLight(s){var p=s.player,c=0,r2=HERO_LIGHT_NEAR*HERO_LIGHT_NEAR;for(var i=0;i<s.n&&c<HERO_LIGHT_MIN;i++){var dx=s.bx[i]-p.x,dy=s.by[i]-p.y;if(dx*dx+dy*dy<r2)c++;}
    heroLightK+=((c>=HERO_LIGHT_MIN?1:.4)-heroLightK)*.12; // 탄이 없을 때도 영웅 자리는 늘 조금 밝다
    if(heroLightK<.02)return;
    if(Ink&&Ink.raw)Ink.raw(1);if(!heroLightArt){heroLightArt=offscreen(96,96);var q=heroLightArt.getContext('2d'),g=q.createRadialGradient(48,48,4*48/HERO_LIGHT_R,48,48,48);g.addColorStop(0,'rgba(255,252,242,.95)');g.addColorStop(.55,'rgba(255,250,236,.7)');g.addColorStop(1,'rgba(255,250,236,0)');q.fillStyle=g;q.fillRect(0,0,96,96);} // 색 바꿈을 끈 뒤에 만들어야 한지빛이 먹빛으로 뒤집히지 않는다(12-24: 밝은 여백이 검은 얼룩으로 나오던 버그)
    ctx.save();ctx.globalAlpha=heroLightK*heroOpacity;ctx.drawImage(heroLightArt,p.x-HERO_LIGHT_R,p.y-HERO_LIGHT_R,HERO_LIGHT_R*2,HERO_LIGHT_R*2);ctx.restore();if(Ink&&Ink.raw)Ink.raw(-1);} // 밝은 속만. 두르던 점선 고리는 뺐다(사용자 11-15 "감싸는 원 모두 없애줘", 12-24)
  /* 커다란 잔해나 솟은 그림이 영웅과 겹치면 그 위에 한지빛을 깔아 영웅의 먹 실루엣이 묻히지 않게 한다(1-1 6차 심사 "큰 잔해가 영웅을 덮는다"). 탄보다는 아래다. */
  var heroClearK=0;
  function drawHeroClear(s){
    var R=s.risers||[],p=s.player,k,r,d,most=0;for(k=0;k<R.length;k++){r=R[k];if(r.age<Arcade.RISER_WARN)continue;d=Math.hypot(r.x-p.x,r.y-p.y)-r.size*.9;most=Math.max(most,Math.min(1,(34-d)/30));}
    for(k=0;k<s.n;k++)if(s.bsize[k]===SHAPE_PROP&&s.bage[k]>=Arcade.BLOOM_TICKS){d=Math.hypot(s.bx[k]-p.x,s.by[k]-p.y)-propLong(Arcade.PROPS[s.bcolor[k]])*s.sizeScale*.42;most=Math.max(most,Math.min(1,(34-d)/30));}
    heroClearK+=(most-heroClearK)*.25;if(heroClearK<.03||!heroLightArt)return;
    if(Ink&&Ink.raw)Ink.raw(1);ctx.globalAlpha=.8*heroClearK*heroOpacity;ctx.drawImage(heroLightArt,p.x-38,p.y-46,76,92);ctx.globalAlpha=1;if(Ink&&Ink.raw)Ink.raw(-1);
  }
  function drawHeroGuard(s){var F=s.floor,p=s.player,near=false,k;if(!F)return;
    for(k=0;k<s.lasers.length&&!near;k++)if(s.lasers[k].floor&&Math.abs(s.lasers[k].y-p.y)<26)near=true;
    for(k=0;k<F.pieces.length&&!near;k++)if(Math.abs(F.pieces[k].y-Arcade.FLOOR_CELL-p.y)<60)near=true;
    if(!near)return;var g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,24);g.addColorStop(0,'rgba(5,4,10,.75)');g.addColorStop(1,'rgba(5,4,10,0)');ctx.save();ctx.globalAlpha=heroOpacity*heroOpacity;ctx.fillStyle=g;ctx.fillRect(p.x-24,p.y-24,48,48);ctx.restore();}
  /* 하트는 터진 뒤에 튀어나온다(12-25 심사: 몸이 터지기도 전에 하트가 그 위에 떠 있었다). 갓 떨어진 것은 0.1초에 걸쳐 커지고, 보스에게서 나온 것은 큰 먹 불꽃을 기다린다.
     보스를 쓰러뜨린 뒤에는 판이 멎어 떨어지지 않으므로 제자리에서 둥실거린다. 그림만이고 줍는 판정은 그대로다. */
  function itemShow(s,i){
    var p=s.player,fresh=(s.ivy[i]+1.6)/.05,dx=p.x-s.ix[i],dy=p.y-s.iy[i];
    if(s.stage==='bossClear'&&fall&&fall.finale)return fresh<1?Finale.loot():1;
    return fresh<7&&s.stage!=='bossClear'&&p.y>=Arcade.AUTO_COLLECT_Y&&dx*dx+dy*dy>3600?fresh/7:1;
  }
  function drawItems(s){
    // 하트가 고동친다. 드라이브 하트 그림(heart)이 있으면 점수 아이템은 그 그림으로.
    var beat=1+Math.sin(visual*7)*.08;
    for(var i=0;i<s.itemCount;i++){var on=itemShow(s,i),z=ITEM_DRAW*beat*(s.ikind[i]?1.15:1)*(.4+.6*on),sway=Math.sin(visual*5+s.ix[i]*.13)*3,lift=s.stage==='bossClear'?Math.sin(visual*3.1+i)*4:0;if(!(on>0))continue;ctx.globalAlpha=(s.iy[i]>H-104?.45:1)*on;ctx.drawImage(itemSprites[s.ikind[i]],s.ix[i]+sway-z/2,s.iy[i]+lift-z/2,z,z);} // 하트는 좌우로 살랑이며 떨어진다: 곧게 날아오는 탄과 움직임이 다르다(그리기만, 줍는 판정은 그대로). 아래쪽 버튼·점수 자리에서는 흐리게
    ctx.globalAlpha=1;
  }
  /* 기물 둘레의 한지 테: 그림의 윤곽을 그대로 넓힌 여백이라 어두운 곳에서도 무기 모양이 읽힌다. 기물마다 한 번만 굽는다. */
  var propRims={};
  function propRim(prop,img,sh){
    var hit=propRims[prop.key];if(hit&&hit.img===img)return hit.sp;
    var sp=null;
    try{var long=propLong(prop)*(state?state.sizeScale:1),k=long/Math.max(sh.cw,sh.ch)*scale,pad=Math.ceil(5.2*scale),iw=Math.ceil(sh.cw*k),ih=Math.ceil(sh.ch*k),c=offscreen(iw+pad*2,ih+pad*2),g=c.getContext('2d',BAKE),d,out;
      if(Ink.raw)Ink.raw(1);try{g.drawImage(img,0,0,sh.cw,sh.ch,pad,pad,iw,ih);}finally{if(Ink.raw)Ink.raw(-1);}
      d=g.getImageData(0,0,c.width,c.height);Bullets.rim(d.data,c.width,c.height,1.5*scale,2.6*scale,true);out=offscreen(c.width,c.height);out.getContext('2d').putImageData(d,0,0);
      sp={image:out,w:c.width/scale,h:c.height/scale,long:long};}catch(e){sp=null;}
    propRims[prop.key]={img:img,sp:sp};return sp;
  }
  function drawProp(s,i,grow,alpha){
    var prop=Arcade.PROPS[s.bcolor[i]];if(!prop)return;
    var img=images[prop.key],x=s.bx[i],y=s.by[i];
    if(!img)requestProp(prop.key); // 기물은 처음 화면에 나타날 때 받는다
    // 분노의 귀 불꽃: 원본 그림만 회전. 로딩 실패도 구슬이나 대체 도형으로 그리지 않는다.
    if(prop.key==='p2_flame'){
      if(img){var fs=sheetOf(prop.key,img),fl=propLong(prop)*s.sizeScale*grow,fk=fl/Math.max(fs.cw,fs.ch),fw=fs.cw*fk,fh=fs.ch*fk;
        ctx.save();ctx.translate(x,y);ctx.rotate(s.bspin[i]?s.bage[i]*s.bspin[i]:s.ba[i]);ctx.globalAlpha=alpha;
        drawCell(prop.key,img,0,true,-fw*.5,-fh*.5,fw,fh);ctx.restore();}
      return;
    }
    // 육망성처럼 upright인 기물은 절대 돌리지 않는다. 도는 기물은 제자리에서 돌고, 그 밖에는 끝이 진행 방향을 본다.
    var turn=prop.upright?0:s.bspin[i]?s.bage[i]*s.bspin[i]:s.ba[i],cos=Math.cos(turn),sin=Math.sin(turn),core=orbs[0][8],glow=orbs[2][propGlow(prop)]||orbs[2][8],reach=glow.half*1.5*grow,long=propLong(prop)*s.sizeScale*grow;
    if(!Bullets){ctx.globalAlpha=alpha*.5;ctx.drawImage(glow.image,x-reach,y-reach,reach*2,reach*2);} // 수묵: 무기를 감싸는 동그란 먹 받침은 쓰지 않는다. 무기 모양을 따라가는 한지 테(propRim)가 대신한다
    ctx.setTransform(scale*cos,scale*sin,-scale*sin,scale*cos,(x+offsetX)*scale,(y+offsetY)*scale);ctx.globalAlpha=alpha;
    if(img){var sh=sheetOf(prop.key,img),k=long/Math.max(sh.cw,sh.ch),w=sh.cw*k,h=sh.ch*k,rimmed=Bullets&&propRim(prop,img,sh);
      if(rimmed){var rk=long/rimmed.long;ctx.drawImage(rimmed.image,-rimmed.w*rk/2,-rimmed.h*rk/2,rimmed.w*rk,rimmed.h*rk);}
      // 돌지 않는 기물은 지나온 쪽에 옅은 잔상 둘을 남겨 떨어지는 방향을 읽히게 한다(심사 2차 애니메이션).
      if(prop.upright&&y>long*.95){var bx=-Math.cos(s.ba[i])*long*.3,by=-Math.sin(s.ba[i])*long*.3;ctx.globalAlpha=alpha*.22;drawCell(prop.key,img,0,true,bx*2-w/2,by*2-h/2,w,h);ctx.globalAlpha=alpha*.4;drawCell(prop.key,img,0,true,bx-w/2,by-h/2,w,h);ctx.globalAlpha=alpha;}
      if(Bullets&&long>=BIG_LONG&&sh.frames<2&&Ink.picture){var big=bigWash(Ink.picture(img,h/sh.ch,ctx),img),bz=big.width/img.width;Ink.raw(1);ctx.drawImage(big,0,0,sh.cw*bz,sh.ch*bz,-w/2,-h/2,w,h);Ink.raw(-1);}
      else drawCell(prop.key,img,0,true,-w/2,-h/2,w,h);}
    else if(prop.drawn&&(!Bullets||prop.upright))drawPropArt(prop.key,ctx,long/2); // 구운 그림을 받기 전에도 같은 모양(수묵에서는 육망성만. 해골과 손은 아래 먹 방울로 기다린다)
    else if(Bullets){ // 그림을 받기 전: 회색 마름모 대신 같은 자리의 먹 방울(긴 무기는 길쭉하게)
      var drop=inkDrop(SHAPE_BUBBLE,8);if(drop){var dk=long*.2/Math.max(1,drop.half);ctx.scale(prop.upright?.7:1,prop.upright?1:.7);ctx.drawImage(drop.image,-drop.half*dk,-drop.half*dk,drop.half*2*dk,drop.half*2*dk);}
    }else{
      // 그림을 받기 전: 길쭉한 마름모 단색 도형(upright 기물은 세로로 선다).
      var a=long/2,b=Math.max(4,(prop.radius||10)*.55)*s.sizeScale*grow;ctx.fillStyle=COLORS[propGlow(prop)]||'#e9e9ff';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;ctx.beginPath();
      if(prop.upright){ctx.moveTo(0,-a);ctx.lineTo(b,0);ctx.lineTo(0,a);ctx.lineTo(-b,0);}else{ctx.moveTo(a,0);ctx.lineTo(0,b);ctx.lineTo(-a,0);ctx.lineTo(0,-b);}
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);
    // 실제로 닿는 곳은 가운데 심과 가장자리 작은 심들이다.
    if(!Bullets){ctx.globalAlpha=alpha;ctx.drawImage(core.image,x-core.half,y-core.half,core.half*2,core.half*2);} // 수묵: 가운데 구슬도 뺀다(판정점은 그림 가장자리를 따라 있다. 사용자 "그림 자체가 몸")
    // 가장자리 판정점(사용자 11-18): 무기 몸을 따라 작은 심을 옅게 보여, 어디에 맞는지 읽힌다.
    var rim=Arcade.propHitPoints&&Arcade.propHitPoints(s.bcolor[i]);
    if(rim&&SHOW_RIM_ORBS){var rs=s.sizeScale*grow,ro=orbs[0][propGlow(prop)]||core,rh=ro.half*.62;ctx.globalAlpha=alpha*.9;for(var q=0;q<rim.length;q++){var rp=rim[q];if(!rp[0]&&!rp[1])continue;ctx.drawImage(ro.image,x+(rp[0]*cos-rp[1]*sin)*rs-rh,y+(rp[0]*sin+rp[1]*cos)*rs-rh,rh*2,rh*2);}} // 사용자 11-20 "무기이미지탄들은 외곽에 탄환넣어서": 그림 가장자리를 따라 늘어선 판정점을 기물 색 구슬탄으로 또렷이(판정과 같은 자리)
    ctx.globalAlpha=1;
  }
  /* 코드로 그리는 기물: 어두운 회화풍에 맞게 뼈빛·이끼빛 단색에 어두운 테두리, 왼쪽 위에서 빛. u는 반 길이. */
  /* 코드로 그린 기물 한 장. +x가 진행 방향이 되게 돌려 그린다(손끝이 +x, 해골은 아래턱이 +x). tools/build-drawn-props-v43.cjs도 이것으로 그림 파일을 굽는다. */
  /* 보스 고유 대응(arcade-boss-sigs)이 빌려 쓰는 무기 그림: 그 보스가 던지는 무기와 같은 그림·같은 한지 테를 원하는 크기로 찍는다. 아직 못 받았으면 false. */
  /* 크게 찍는 무기 그림은 담묵이다(1-1 5차 심사: 큰 조각이 보스·탄과 같은 검정이라 한 덩어리로 보였다). 넓은 면일수록 옅게, 둘레만 짙은 먹선으로 남긴다.
     그림 하나에 한 번만 굽고, 그 그림이 버려지면 함께 버려진다. */
  var bigWashes=typeof WeakMap==='function'?new WeakMap():null,BIG_LONG=84;
  function bigWash(pic,img){
    var hit=bigWashes&&bigWashes.get(pic);if(hit!==undefined)return hit||pic;var out=null;
    try{var w=pic.width,h=pic.height;out=offscreen(w,h);var g=out.getContext('2d',BAKE);if(Ink&&Ink.raw)Ink.raw(1);try{g.drawImage(img,0,0,w,h);}finally{if(Ink&&Ink.raw)Ink.raw(-1);} // 먹으로 눌리기 전 그림에서 명암을 읽는다: 눌린 그림에는 속 무늬가 남아 있지 않다
      var im=g.getImageData(0,0,w,h),d=im.data,n=w*h,r=Math.max(1,Math.round(Math.max(w,h)/130)),A=new Uint8Array(n),B=new Uint8Array(n),Y=new Uint8Array(n),H=new Uint32Array(256),i,j,x,y,m,v,c=0,lo=0,hi=255;
      for(i=0;i<n;i++){A[i]=d[i*4+3];Y[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;if(A[i]>200){H[Y[i]]++;c++;}}
      for(v=0,m=0;v<256&&m<c*.04;v++)m+=H[lo=v];for(v=255,m=0;v>=0&&m<c*.03;v--)m+=H[hi=v];if(hi-lo<24)hi=lo+24;
      for(y=0;y<h;y++)for(x=0;x<w;x++){m=255;for(j=-r;j<=r;j++){v=x+j<0||x+j>=w?0:A[y*w+x+j];if(v<m)m=v;}B[y*w+x]=m;}
      for(y=0;y<h;y++)for(x=0;x<w;x++){i=y*w+x;if(!A[i])continue;m=255;for(j=-r;j<=r;j++){v=y+j<0||y+j>=h?0:B[(y+j)*w+x];if(v<m)m=v;}
        var L=Math.max(0,Math.min(1,(Y[i]-lo)/(hi-lo))),t=m/255,to=(.09+.1*L)*(1-t)+(.17+.71*Math.pow(L,.72))*t;to*=255;d[i*4]=to*1.02;d[i*4+1]=to*.98;d[i*4+2]=to*.93;}
      g.putImageData(im,0,0);}catch(e){out=null;}
    if(bigWashes)bigWashes.set(pic,out||0);return out||pic;
  }
  function stampProp(c,key,x,y,long,rot,alpha){
    var img=images[key];if(!img){requestProp(key);return false;}
    var prop=null,q;for(q=0;q<Arcade.PROPS.length;q++)if(Arcade.PROPS[q].key===key){prop=Arcade.PROPS[q];break;}
    var sh=sheetOf(key,img),k=long/Math.max(sh.cw,sh.ch),w=sh.cw*k,h=sh.ch*k,rimmed=prop&&Bullets&&propRim(prop,img,sh);
    c.save();c.translate(x,y);if(rot)c.rotate(rot);if(alpha!=null)c.globalAlpha*=alpha;
    if(rimmed){var rk=long/rimmed.long;c.drawImage(rimmed.image,-rimmed.w*rk/2,-rimmed.h*rk/2,rimmed.w*rk,rimmed.h*rk);}
    var pic=Ink&&Ink.picture?Ink.picture(img,h/sh.ch,c):img,zoom=pic.width/img.width;if(Bullets&&key==='p7_sedan'){pic=img;zoom=1;}else if(Bullets&&long>=BIG_LONG&&sh.frames<2)pic=bigWash(pic,img); /* 승용차는 이미 먹판화로 새긴 그림이다(tools/ink-mob-art-v43.py --prop): 담묵으로 풀면 연필 선화가 되어 보스와 따로 놀았다(29차 심사 미술) */ // 부르는 쪽은 먹 변환을 꺼 두었다. 무기 그림만 탄과 같은 먹 그림으로 바꿔 찍는다
    c.drawImage(pic,0,0,sh.cw*zoom,sh.ch*zoom,-w/2,-h/2,w,h);
    c.restore();return true;
  }
  // 보라검·추적자의 돌진 자국과 늪손. 붓으로 그릴 때는 바닥 층이라 탄과 몹이 그 위에 온다.
  function drawTrails(s,K){if(VioletCut)VioletCut.draw(ctx,s,Ink,K);if(SwampHands)SwampHands.draw(ctx,s,Ink,K);if(ChaserPursuit)ChaserPursuit.draw(ctx,s,Ink,K);}
  function drawPropArt(key,c,u){var keep=ctx;ctx=c;ctx.save();if(key!=='hexagram')ctx.rotate(key==='skull'?-Math.PI/2:Math.PI/2);if(key==='skull')drawSkull(u);else if(key==='hexagram')drawHexagram(u);else drawHand(u);ctx.restore();ctx=keep;} // 육망성은 똑바로 선 기물이라 돌리지 않는다
  // 금빛 육망성(사용자 11-16: 적이 쓰던 십자가 대신). 교단의 봉인진: 맞물린 두 삼각형에 변마다 새긴 눈금, 가운데 감긴 눈. 속은 비어 탄 너머가 보인다(심사 2차: 밝은 면이 탄보다 튀지 않게 한 단 어둡게).
  function drawHexagram(u){var R=u*.98,k,i;ctx.lineJoin='round';ctx.lineCap='round';
    if(Bullets){ // 수묵: 금빛 그림을 받기 전에는 한지 테를 두른 먹 획으로 같은 모양을 그린다
      Ink.raw(1);ctx.beginPath();for(k=0;k<6;k++){var p0=k*TAU/6-Math.PI/2,p1=p0+TAU/3;ctx.moveTo(Math.cos(p0)*R,Math.sin(p0)*R);ctx.lineTo(Math.cos(p1)*R,Math.sin(p1)*R);}
      ctx.strokeStyle='#fff3dc';ctx.lineWidth=u*.3+3;ctx.stroke();ctx.strokeStyle='#1d1a20';ctx.lineWidth=u*.24;ctx.stroke();Ink.raw(-1);return;}
    for(k=0;k<2;k++){var base=k?Math.PI/2:-Math.PI/2,P=[];for(i=0;i<3;i++){var a=base+i*TAU/3;P.push([Math.cos(a)*R,Math.sin(a)*R]);}
      ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);ctx.lineTo(P[1][0],P[1][1]);ctx.lineTo(P[2][0],P[2][1]);ctx.closePath();
      ctx.strokeStyle='#1e1206';ctx.lineWidth=u*.3;ctx.stroke();var g=ctx.createLinearGradient(0,-R,0,R);g.addColorStop(0,'#d9a83c');g.addColorStop(.55,'#a8761e');g.addColorStop(1,'#6a440c');ctx.strokeStyle=g;ctx.lineWidth=u*.17;ctx.stroke();
      ctx.strokeStyle='rgba(255,236,170,.45)';ctx.lineWidth=u*.035;ctx.stroke();
      ctx.strokeStyle='#1e1206';ctx.lineWidth=u*.05;for(i=0;i<3;i++){var A=P[i],B=P[(i+1)%3],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;[.2,.8].forEach(function(f){var x=A[0]+dx*f,y=A[1]+dy*f;ctx.beginPath();ctx.moveTo(x-nx*u*.09,y-ny*u*.09);ctx.lineTo(x+nx*u*.09,y+ny*u*.09);ctx.stroke();});}} // 변마다 새긴 눈금
    ctx.fillStyle='#1e1206';ctx.beginPath();ctx.moveTo(-u*.3,0);ctx.quadraticCurveTo(0,-u*.2,u*.3,0);ctx.quadraticCurveTo(0,u*.2,-u*.3,0);ctx.closePath();ctx.fill(); // 가운데 감긴 눈
    ctx.fillStyle='#c8962e';ctx.beginPath();ctx.arc(0,0,u*.07,0,TAU);ctx.fill();
    ctx.fillStyle='#e8c46a';for(i=0;i<6;i++){var b=-Math.PI/2+i*Math.PI/3;ctx.beginPath();ctx.arc(Math.cos(b)*R,Math.sin(b)*R,u*.07,0,TAU);ctx.fill();}
  }
  function drawSkull(u){
    ctx.lineWidth=1.4;ctx.strokeStyle='#1a1410';
    var g=ctx.createRadialGradient(-u*.3,-u*.4,u*.1,0,0,u*1.1);g.addColorStop(0,'#f4ead2');g.addColorStop(1,'#a99a7c');ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(0,-u*.12,u*.78,Math.PI*.82,Math.PI*2.18);ctx.lineTo(u*.42,u*.78);ctx.lineTo(-u*.42,u*.78);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#120c0a';
    ctx.beginPath();ctx.ellipse(-u*.3,-u*.08,u*.2,u*.24,0,0,TAU);ctx.ellipse(u*.3,-u*.08,u*.2,u*.24,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.moveTo(0,u*.18);ctx.lineTo(u*.1,u*.36);ctx.lineTo(-u*.1,u*.36);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ff4a3a';ctx.beginPath();ctx.arc(-u*.3,-u*.06,u*.06,0,TAU);ctx.arc(u*.3,-u*.06,u*.06,0,TAU);ctx.fill(); // 눈 안의 붉은 불씨
    ctx.strokeStyle='#120c0a';ctx.lineWidth=1;ctx.beginPath();for(var k=-2;k<=2;k++){ctx.moveTo(k*u*.15,u*.56);ctx.lineTo(k*u*.15,u*.78);}ctx.stroke();
  }
  function drawHand(u){
    // 손끝이 위(진행 방향)를 향한 초록 악마 손: 가는 손목, 둥근 손바닥, 벌어진 굵은 손가락 넷과 엄지, 검은 발톱
    var g=ctx.createLinearGradient(-u*.6,-u,u*.6,u);g.addColorStop(0,'#a8e88a');g.addColorStop(.55,'#4f9a3c');g.addColorStop(1,'#1f4a1c');
    ctx.fillStyle=g;ctx.strokeStyle='#0b1a09';ctx.lineWidth=1.3;ctx.lineJoin='round';
    var fingers=[[-.62,.3],[-.22,.18],[.2,.18],[.6,.3]],k; // [기울기, 손바닥에서 나오는 높이]
    for(k=0;k<4;k++){var tilt=fingers[k][0],bx=(-.42+k*.28)*u,by=-u*fingers[k][1],len=u*(k===1||k===2?.82:.68),tx=bx+Math.sin(tilt)*len,ty=by-Math.cos(tilt)*len,w=u*.15;
      ctx.beginPath();ctx.moveTo(bx-w,by+u*.1);ctx.quadraticCurveTo(bx-w+Math.sin(tilt)*len*.6,by-Math.cos(tilt)*len*.55,tx,ty);ctx.quadraticCurveTo(bx+w+Math.sin(tilt)*len*.6,by-Math.cos(tilt)*len*.45,bx+w,by+u*.1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#0b1a09';ctx.beginPath();ctx.moveTo(tx-Math.cos(tilt)*u*.07,ty+u*.05);ctx.lineTo(tx+Math.sin(tilt)*u*.2,ty-Math.cos(tilt)*u*.2);ctx.lineTo(tx+Math.cos(tilt)*u*.07,ty+u*.05);ctx.closePath();ctx.fill();ctx.fillStyle=g;}
    ctx.beginPath();ctx.moveTo(u*.42,u*.2);ctx.quadraticCurveTo(u*.95,u*.05,u*.98,-u*.32);ctx.quadraticCurveTo(u*.7,-u*.05,u*.36,-u*.02);ctx.closePath();ctx.fill();ctx.stroke(); // 엄지
    ctx.beginPath();ctx.moveTo(-u*.5,-u*.12);ctx.quadraticCurveTo(-u*.58,u*.4,-u*.24,u*.62);ctx.lineTo(-u*.2,u*1.05);ctx.lineTo(u*.2,u*1.05);ctx.lineTo(u*.24,u*.62);ctx.quadraticCurveTo(u*.58,u*.4,u*.5,-u*.12);ctx.closePath();ctx.fill();ctx.stroke(); // 손바닥·손목
    ctx.strokeStyle='rgba(11,26,9,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-u*.3,u*.1);ctx.quadraticCurveTo(0,u*.28,u*.3,u*.06);ctx.stroke(); // 손금
  }
  /* 늪 물결: 악마 손이 솟기 전에 그 자리 바닥에 초록 물결이 커지며 예고한다. */
  function drawRipples(s){
    var list=s.ripples;if(!list||!list.length)return;ctx.save();
    for(var i=0;i<list.length;i++){var r=list[i],t=r.age/Arcade.HAND_WARN,y=H-14;
      if(Ink&&Brush&&Brush.ready()){ // 솟을 자리는 다른 예고처럼 첫 순간부터 붉게, 그 위로 먹물이 차오르고 끊긴 붓 물결이 번진다
        Ink.raw(1);ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.translate(r.x,y);ctx.scale(1,.38);Brush.disc(ctx,0,0,31,{tone:'red',alpha:.42+.3*t,seed:1});Brush.disc(ctx,0,0,7+20*t,{alpha:.35+.55*t,seed:2});
        for(var w=0;w<3;w++){var wq=(t*1.5+w/3)%1;Brush.sweep(ctx,0,0,17+wq*25,1.6+5*(1-wq),w*2.1+t,w*2.1+t+2.5,{alpha:(1-wq)*.85,seed:w});}ctx.restore();Ink.raw(-1);continue;}
      // 차오르는 밝은 원판 + 퍼지는 물결 세 겹 + 깜빡이는 노란 테: 어두운 늪 위에서도 솟을 자리가 보이게(심사 5차)
      ctx.globalAlpha=.18+.3*t;ctx.fillStyle='#d8ff6a';ctx.beginPath();ctx.ellipse(r.x,y,10+18*t,4+6*t,0,0,TAU);ctx.fill();
      ctx.lineWidth=2.5;for(var k=0;k<3;k++){var q=(t*1.5+k/3)%1;ctx.globalAlpha=(1-q)*(.5+.5*t);ctx.strokeStyle=k?'#9fe07a':'#f2ff9a';ctx.beginPath();ctx.ellipse(r.x,y,10+q*30,4+q*10,0,0,TAU);ctx.stroke();}
      ctx.globalAlpha=(.5+.5*Math.sin(r.age*.5))*t;ctx.strokeStyle='#ffe066';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(r.x,y,28,10,0,0,TAU);ctx.stroke();}
    ctx.restore();
  }
  /* 보스 몸 위(반지름 64 안)의 탄은 옅게 그려 보스 얼굴·몸이 늘 읽히게 한다. 보스 자리에서 막 나온 탄이라 플레이어가 닿을 일은 드물다. */
  function nearBoss(s,x,y){ // 0 = 떨어져 있음, 1 = 보스 얼굴 한가운데. 몸 윤곽을 따라 서서히 옅어진다(12-31 2차 심사: 방금 뱉은 탄이 보스 얼굴과 상체를 통째로 덮었다). 영웅이 가까이 올라와 있으면 옅게 하지 않는다: 맞을 수 있는 탄은 늘 또렷하다
    var b=s.boss,p=s.player;if(!b.present||s.stage!=='card')return 0;var dx=(x-b.x)/62,dy=(y-b.y+16)/84,d=dx*dx+dy*dy;if(d>=1)return 0;var hx=x-p.x,hy=y-p.y;if(hx*hx+hy*hy<16900)return 0;return Math.min(1,(1-d)*1.7);
  }
  /* 잡몹 몸 위(반지름 안)의 탄도 옅게: 몹이 줄지어 쏘는 탄이 나오는 자리에 겹쳐 몹을 막대처럼 덮지 않게 한다(심사 6차, 31스테이지 기사). 몹 자리라 플레이어가 닿을 일은 드물다. */
  // 얼마나 가까운지(0 = 떨어져 있음, 1 = 몸 한가운데)를 돌려준다. 몸에 가까울수록 작고 옅어, 큰 구슬이 유리 동그라미처럼 떠 있지 않고 몹에게서 먹이 맺혀 나온다(12-25).
  // 몹 곁에서 태어난 구슬이 다 자랐는가(0 갓 맺힘 .. 1 다 자람). 나이로만 재므로 한번 또렷해진 탄은 다시 흐려지지 않는다
  function ripeness(s,i){return Math.max(0,Math.min(1,(s.bage[i]-Arcade.BLOOM_TICKS)/(Arcade.BLOOM_TICKS*2)));}
  // 덜 자란 구슬: 몹의 몸에서 배어 나온 먹 방울 하나(한지 테도 윤도 없다)
  function inkBud(x,y,r,close){if(Ink.raw)Ink.raw(1);ctx.fillStyle='#1e1a18';ctx.beginPath();ctx.arc(x,y,Math.max(1.5,r*(.62-.12*close)),0,TAU);ctx.fill();if(Ink.raw)Ink.raw(-1);}
  function nearMob(s,x,y){for(var k=0,most=0;k<s.mobs.length;k++){var m=s.mobs[k],r=(m.r||14)*1.6,dx=x-m.x,dy=y-m.y,d=dx*dx+dy*dy;if(d<r*r)most=Math.max(most,1-Math.sqrt(d)/r,.001);}return most;}
  function propDuck(s,i,grow){ // 보스 앞을 지나는 큰 기물은 옅은 먹으로 물러난다. 기물은 탄보다 훨씬 커서 가운데 점이 몸 밖에 있어도 보스를 통째로 덮는다(1-2 18차 심사 세 분야: 46스테이지 신호등, 34스테이지 톱니). 영웅 곁에서는 맞을 수 있으니 늘 또렷하다
    var b=s.boss,p=s.player,prop=Arcade.PROPS[s.bcolor[i]];if(!prop||!b.present||s.stage!=='card')return 1;
    var hx=s.bx[i]-p.x,hy=s.by[i]-p.y;if(hx*hx+hy*hy<16900)return 1;
    var long=propLong(prop)*s.sizeScale*(grow||1),born=Math.max(0,Math.min(1,(s.by[i]+long*.02)/(long*.5+16))); // 체력 막대 뒤에서는 안개에 잠겨 있다가 판 안으로 들어오며 제 짙기가 된다(1-2 23차 심사 구도 46·50·28스테이지)
    var far=Math.min(46,propLong(prop)*s.sizeScale*(grow||1)*.3),dx=(s.bx[i]-b.x)/(58+far),dy=(s.by[i]-b.y+14)/(80+far),d=Math.sqrt(dx*dx+dy*dy);
    return born*(d>=1.12?1:d<=.62?.2:.2+.8*(d-.62)/.5);
  }
  function drawBreakableMark(s,i){
    if(!Arcade.isBulletBreakable(s,i))return;var x=s.bx[i],y=s.by[i],r=7*s.sizeScale;
    ctx.save();ctx.globalAlpha=.95;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x-r*.45,y-r);ctx.lineTo(x+r*.2,y-r*.3);ctx.lineTo(x-r*.25,y+r*.1);ctx.lineTo(x+r*.45,y+r);
    ctx.strokeStyle='#29190c';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#f0c46b';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
  }
  /* 반사탄(사용자 11-19 "일반 탄과 잘 구별되게 2-3겹 원형으로 만들어서 한번 튕길때 한겹씩 없어지게"): 남은 튕김 횟수만큼 바깥에 먹 고리를 두른다.
     2번 튕기는 탄 = 몸 + 고리 2개(3겹), 튕길 때마다 바깥 고리가 하나씩 사라지고, 마지막엔 몸 하나로 밖으로 나간다. 고리는 한지 테 위 먹 선이라 일반 탄(테 하나)과 갈린다. 그리기만, 판정 그대로 */
  /* 심사 반영(7전문가 6.86 → 고침): 고리는 굵기가 변하고 끊기는 붓 선, 간격은 넓게, 바깥 고리일수록 옅게(판정보다 커 보이지 않게).
     보스 근처에서도 반사탄은 덜 흐리게, 튕긴 순간엔 벗겨진 고리가 번지며 흩어진다 */
  var ringBursts=[];
  function brushRing(x,y,rr,seed,w,ink,paper,alpha){var segs=3,k,a,span;ctx.globalAlpha=alpha;for(k=0;k<segs;k++){a=seed+k*TAU/segs;span=TAU/segs-.42;
      ctx.lineCap='round';ctx.lineWidth=w+2.2;ctx.strokeStyle=paper;ctx.beginPath();ctx.arc(x,y,rr,a,a+span);ctx.stroke();
      ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,rr,a,a+span*.55);ctx.stroke();ctx.lineWidth=w*.55;ctx.beginPath();ctx.arc(x,y,rr,a+span*.5,a+span);ctx.stroke();}}
  function mirrorInk(){return{ink:Ink?'#1e1a18':'#e8f6ff',paper:Ink?'#f2e9d6':'#0a0f1c'};}
  /* 반사탄의 겹 고리(사용자 11-19: 두세 겹 원, 튕길 때마다 한 겹씩 사라진다)를 마른 끝이 있는 붓 두 획으로 감는다. 흰 테 토막으로 끊긴 고리로 보이던 것(12-25 3차 심사).
     먹 획만 두르면 까만 탄 둘레에서 묻혔다(12-25 재심사) → 한지빛 획에 먹 테를 두른다: 밝은 바탕에서는 먹이, 어두운 바탕에서는 한지가 읽힌다. 반지름마다 한 번만 굽는다. */
  var mirrorBaked={};
  function mirrorRing(R,k){
    var key=Math.round(R*2)+':'+k+':'+scale,c=mirrorBaked[key],half=R+6,g,q,a;if(c)return c;
    c=offscreen(half*2*scale,half*2*scale);g=c.getContext('2d');g.scale(scale,scale);g.translate(half,half);if(Ink&&Ink.raw)Ink.raw(1);
    try{for(q=0;q<2;q++){a=q*Math.PI;Brush.sweep(g,0,0,R,5.6,a,a+TAU*.43,{seed:q+k});Brush.sweep(g,0,0,R,5,a+.02,a+TAU*.42,{seed:q+k+1});for(var w=0;w<2;w++)Brush.sweep(g,0,0,R,2.7,a+.08,a+TAU*.4,{tone:'paper',seed:q+k+w});}}finally{if(Ink&&Ink.raw)Ink.raw(-1);}
    return mirrorBaked[key]=c;
  }
  function mirrorR(s,size,k){return Arcade.SIZE_RADIUS[size]*(s.sizeScale||1)*(SMALL_GROW[size]||1)+5.8*k-.2;} // k 번째 고리의 반지름
  function placeRing(x,y,R,k,spin,alpha,grow){var c=mirrorRing(R,k),h=(R+6)*(grow||1);ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(spin);if(Ink&&Ink.raw)Ink.raw(1);ctx.drawImage(c,-h,-h,h*2,h*2);if(Ink&&Ink.raw)Ink.raw(-1);ctx.restore();}
  function drawMirrorRings(s,i,x,y){var n=s.bbounce[i],k,c=mirrorInk(),seed=(i*1.7+s.tick*.035)%TAU,soft=brushOn();
    ctx.save();for(k=1;k<=n;k++){var R=mirrorR(s,s.bsize[i],k);if(soft)placeRing(x,y,R,k,(k&1?1:-1)*seed+k*.9,k===1?1:.95);else brushRing(x,y,R,seed+k*.9,k===1?1.9:1.5,c.ink,c.paper,k===1?1:.62);}ctx.restore();}
  function drawRingBursts(s){var h=s.mirrorHits,i,b,c=mirrorInk();if(h&&h.length){for(i=0;i<h.length;i++){b=h[i];ringBursts.push({x:b.x,y:b.y,r:mirrorR(s,b.size,b.left+1),t:0});}h.length=0;}
    if(!ringBursts.length)return;ctx.save();for(i=ringBursts.length-1;i>=0;i--){b=ringBursts[i];b.t++;if(b.t>18){ringBursts.splice(i,1);continue;}var f=b.t/18;if(brushOn())placeRing(b.x,b.y,b.r,1,f*1.3,.9*(1-f)*(1-f),(b.r+12*f)/b.r);else brushRing(b.x,b.y,b.r+10*f,f*1.3,1.6*(1-f)+.4,c.ink,c.paper,.8*(1-f));}ctx.restore();}
  /* 그림 페이즈의 먹 포탄과 회전 큰 무기(사용자 11-20). 판정은 엔진(Arcade.cannonRadius·weaponPoints)과 같다.
     · 포탄: 졸개들이 모인 자리에 먹 덩이가 감기고 그 안에서 졸개 얼굴이 돈다. 예고 동안 겨누는 길을 인주 점선(영웅을 돕는 경고)으로, 굳힌 뒤에는 실선 화살촉으로.
     · 큰 무기: 윤곽을 따라 보스 색 구슬탄이 늘어서 함께 돈다. 속은 옅은 먹 그림자. 예고 동안 보스 아래에서 돌며 인주 점선으로 날아갈 길을 보인다. */
  var SHOW_RIM_ORBS=false; // 사용자 11-21: 외곽 판정 구슬은 그림에서 숨기고 판정만 둔다(그림 자체가 몸)
  // 뭉친 졸개 얼굴이 먹 포탄 속에서 돈다
  function cannonFace(s,c,R){var art=skinOf(s.stageIndex,c.kind),im=art&&images[art];if(!im||!im.width)return;var fw=im.height,sz=R*.66;ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,R*.86,0,TAU);ctx.clip();ctx.globalAlpha=.6;ctx.globalCompositeOperation='screen';
    for(var k=0;k<c.n;k++){var ang=c.spin+TAU*k/c.n,rr=c.n>1?R*.42:0;ctx.drawImage(im,0,0,fw,fw,c.x+Math.cos(ang)*rr-sz/2,c.y+Math.sin(ang)*rr-sz/2,sz,sz);}ctx.restore();}
  function thrownArt(w){var k='throw-'+w.shape;if(!RiserArt)return null;RiserArt.want(k);return RiserArt.sprite(k,Arcade.WEAPON_LEN*.5*(w.sc||1));}
  function drawThrown(s){
    var C=s.cannons||[],L=s.weapons||[],br=s.brood,HOT=Ink?'#c2362a':'#ff5a4e',INKC='#1e1a18',k,i;
    if(!C.length&&!L.length&&!(br&&br.state==='gather'))return;
    var hz=hazardBrush();if(hz){if(br&&br.state==='gather')hz.swirl(ctx,Brush,br.gx,br.gy,Math.min(1,br.g/Arcade.BROOD_GATHER),visual*3);
      C.forEach(function(c){hz.cannon(ctx,Brush,c,{lock:Arcade.CANNON_LOCK_SHOW,face:function(R){cannonFace(s,c,R);}});});L.forEach(function(w){hz.weapon(ctx,Brush,w,{paths:Arcade.WEAPON_PATHS[w.shape],len:Arcade.WEAPON_LEN,art:thrownArt(w)});});return;}
    ctx.save();if(Ink&&Ink.raw)Ink.raw(1); // 먹 포탄은 먹 그대로(탄 색 바꿈 없이) 그린다
    if(br&&br.state==='gather'){var g=Math.min(1,br.g/Arcade.BROOD_GATHER);ctx.globalAlpha=.25+.5*g;var gr=ctx.createRadialGradient(br.gx,br.gy,0,br.gx,br.gy,10+30*g);gr.addColorStop(0,'rgba(20,16,14,.9)');gr.addColorStop(1,'rgba(20,16,14,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(br.gx,br.gy,10+30*g,0,TAU);ctx.fill();
      ctx.strokeStyle=INKC;ctx.lineWidth=2;for(k=0;k<3;k++){ctx.globalAlpha=(.6-.15*k)*g;ctx.beginPath();ctx.arc(br.gx,br.gy,(46-12*k)*(1-g*.7),visual*3+k*2,visual*3+k*2+3.6);ctx.stroke();}} // 먹 소용돌이가 졸개를 빨아들인다
    for(i=0;i<C.length;i++){var c=C[i],warn=c.age<=c.warn,ux=Math.cos(c.a),uy=Math.sin(c.a);
      if(warn){var wa=Math.min(1,c.age/10),locked=c.age>c.warn*Arcade.CANNON_LOCK_SHOW,len=Math.hypot(W,H);ctx.globalAlpha=.75*wa;ctx.strokeStyle=HOT;ctx.lineWidth=locked?3:2;ctx.setLineDash(locked?[]:[9,7]);
        ctx.beginPath();ctx.moveTo(c.x+ux*c.r,c.y+uy*c.r);ctx.lineTo(c.x+ux*len,c.y+uy*len);ctx.stroke();ctx.setLineDash([]); // 날아갈 길
        ctx.globalAlpha=.4*wa;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(c.x+ux*c.r-uy*c.r,c.y+uy*c.r+ux*c.r);ctx.lineTo(c.x+ux*len-uy*c.r,c.y+uy*len+ux*c.r);ctx.moveTo(c.x+ux*c.r+uy*c.r,c.y+uy*c.r-ux*c.r);ctx.lineTo(c.x+ux*len+uy*c.r,c.y+uy*len-ux*c.r);ctx.stroke(); // 포탄 폭(판정 폭)
        var ah=c.r+16+((c.age*2)%24);ctx.globalAlpha=.9*wa;ctx.fillStyle=HOT;ctx.beginPath();ctx.moveTo(c.x+ux*(ah+14),c.y+uy*(ah+14));ctx.lineTo(c.x+ux*ah-uy*8,c.y+uy*ah+ux*8);ctx.lineTo(c.x+ux*ah+uy*8,c.y+uy*ah-ux*8);ctx.closePath();ctx.fill();}
      else{ctx.globalAlpha=.35;ctx.fillStyle=INKC;for(k=1;k<=4;k++){ctx.beginPath();ctx.arc(c.x-ux*k*c.r*.45,c.y-uy*k*c.r*.45,c.r*(1-k*.18),0,TAU);ctx.fill();}} // 먹 꼬리
      var grow=warn?Math.min(1,.55+.45*c.age/12):1,R=c.r*grow;ctx.globalAlpha=1;
      var bg=ctx.createRadialGradient(c.x-R*.3,c.y-R*.35,R*.1,c.x,c.y,R);bg.addColorStop(0,'#4a403a');bg.addColorStop(.55,'#1e1a18');bg.addColorStop(1,'#0c0a09');ctx.fillStyle=bg;ctx.beginPath();ctx.arc(c.x,c.y,R,0,TAU);ctx.fill();
      var art=skinOf(s.stageIndex,c.kind),im=art&&images[art];if(im&&im.width){var fw=im.height,frames=Math.max(1,Math.round(im.width/fw)),sz=R*.62;ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,R*.92,0,TAU);ctx.clip();ctx.globalAlpha=.55;ctx.globalCompositeOperation='screen';
        for(k=0;k<c.n;k++){var ang=c.spin+TAU*k/c.n,rr=c.n>1?R*.42:0;ctx.drawImage(im,0,0,fw,fw,c.x+Math.cos(ang)*rr-sz/2,c.y+Math.sin(ang)*rr-sz/2,sz,sz);}ctx.restore();} // 뭉친 졸개 얼굴이 먹 속에서 돈다
      ctx.globalAlpha=.9;ctx.strokeStyle='rgba(242,233,214,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(c.x,c.y,R-1,c.spin,c.spin+2.2);ctx.stroke();}
    if(Ink&&Ink.raw)Ink.raw(-1);
    if(Ink&&Ink.raw)Ink.raw(1); // 큰 무기 몸도 먹 그대로(색 바꿈 없이)
    for(i=0;i<L.length;i++){var w=L[i],pts=Arcade.weaponPoints(w),wwarn=w.age<=w.warn,fade=wwarn?Math.min(1,w.age/(w.warn*.6)):1,ux2=Math.cos(w.a),uy2=Math.sin(w.a);
      if(wwarn){var len2=Math.hypot(W,H);ctx.globalAlpha=.7*fade;ctx.strokeStyle=HOT;ctx.lineWidth=2;ctx.setLineDash([9,7]);ctx.beginPath();ctx.moveTo(w.x,w.y);ctx.lineTo(w.x+ux2*len2,w.y+uy2*len2);ctx.stroke();ctx.setLineDash([]);
        ctx.globalAlpha=.3*fade;ctx.beginPath();ctx.arc(w.x,w.y,Arcade.WEAPON_LEN*.5*(w.sc||1),0,TAU);ctx.stroke();} // 날아갈 길과 도는 반경
      ctx.globalAlpha=fade;ctx.strokeStyle=INKC;ctx.lineWidth=13*(w.sc||1);ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();for(k=0;k<pts.length;k+=2){if(k&&Math.hypot(pts[k]-pts[k-2],pts[k+1]-pts[k-1])>20)ctx.moveTo(pts[k],pts[k+1]);else if(!k)ctx.moveTo(pts[k],pts[k+1]);else ctx.lineTo(pts[k],pts[k+1]);}ctx.stroke(); // 무기 몸의 먹 그림자
      ctx.globalAlpha=.45*fade;ctx.strokeStyle='rgba(242,233,214,.8)';ctx.lineWidth=2*(w.sc||1);ctx.stroke();} // 사용자 11-21 "큰무기탄환이미지상으로는숨기고 판정만": 윤곽 구슬은 그리지 않고 먹 몸 한 획만 보인다(판정점은 엔진 weaponPoints 그대로)
    if(Ink&&Ink.raw)Ink.raw(-1);
    ctx.restore();}
  function drawStormHalos(s){ // 기억 난사가 깔린 동안 적 탄마다 한지빛 여백을 넓혀 붉은 레이저 위에서도 탄 모양이 떠 보이게(사용자 11-26 "보기좋게 개선해"). 동그란 받침이 아니라 그 탄의 모양 그대로다(12-24)
    var k=HeroFx&&HeroFx.stormLevel?HeroFx.stormLevel(visual):0,i,o,size;if(!(k>0))return;
    if(Ink&&Ink.raw)Ink.raw(1);ctx.save();var variant=skinVariant(s);
    if(!Bullets){ctx.fillStyle=Ink?'rgb(246,238,222)':'rgb(255,255,255)';ctx.globalAlpha=.78*k;ctx.beginPath();}
    for(i=0;i<s.n;i++){var x=s.bx[i],y=s.by[i];if(s.bage[i]<Arcade.BLOOM_TICKS||x!==x||y!==y||(s.bexit&&s.bexit[i]))continue;size=s.bsize[i];if(size===SHAPE_PROP)continue;
      if(Bullets){var skin=bulletSkin(s,i,variant),sp=shotSpriteOf(skin,size,s.bcolor[i],s.bform[i]),w=sp&&wideRim(sp);if(!w)continue;var fit=lite?1:crowded(s,i,sp.body||sp.half*.8);ctx.globalAlpha=.58*k*fit;if(skin||size===SHAPE_RICE||sp.turn)drawOrientedBullet(s,i,w,skin,fit);else ctx.drawImage(w.image,x-w.half*fit,y-w.half*fit,w.half*2*fit,w.half*2*fit);continue;} /* 몸이 이웃에 붙어 작아지면 여백도 같이 줄어든다: 여백만 제 크기로 남아 탄 둘레에 흰 덩어리가 졌다(1-2 17차 심사 미술·조명) */
      o=orbs[size]&&orbs[size][s.bcolor[i]];if(!o)continue;var r=o.half*.72+2;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);}
    if(!Bullets)ctx.fill();ctx.restore();if(Ink&&Ink.raw)Ink.raw(-1);
  }
  /* 판 아래 끝을 넘는 탄(1-1): 판에서 곧게 잘리지 않고, 넘어간 몸이 아래 여백에 이어져 옅어지며 나간다 */
  var TOP_ROOM=56; // 판 위 끝을 넘은 몹이 이만큼 올라가는 동안 옅어진다
  function sunk(room,y){return y>H?Math.max(0,1-(y-H)/Math.max(14,room)):y<0?Math.max(0,1+y/Math.max(24,room)):1;}
  var crossing=0; // 1: 판 위 끝에 걸친 것만, 2: 아래 끝에 걸친 것만 그린다
  function offEdge(y,half){return crossing===1?y-half>EDGE_TOP:y+half<H-EDGE_LOW;}
  /* 판 끝을 넘나드는 것(몹·필살·솟는 그림·탄)은 판에서와 같은 함수, 같은 차례로 끝자락 띠와 여백에 그린다(1-1 7차 심사: 띠를 얹은 뒤 다시 그리던 탄은 이웃과 가까울 때 작아지는 크기를 몰라
     판 위 끝에서 크기와 테가 갈렸고, 비치는 안개는 두 번 겹쳐 가로줄이 섰다). 띠는 그린 뒤에 결대로 지우므로 밑의 판과 똑같은 그림끼리 겹쳐 줄이 생길 수 없다 */
  function crossEdge(s,p,i){
    if(mode==='title')return;var ox=offsetX,oy=offsetY;crossing=i?2:1;
    try{
      if(!i&&s.floor)s.floor.pieces.forEach(function(q){if(q.y-Arcade.FLOOR_CELL*4<EDGE_TOP)drawPieceSprite(q,Arcade.FLOOR_CELL,'#1e1a18',1);});ctx.globalAlpha=1;
      Ink.raw(-1);try{drawMobs(s,i?H-(p.edge?EDGE_LOW:0):p.edge?EDGE_TOP:0);}finally{Ink.raw(1);} // 여백은 먹빛 바꾸기를 끈 채 그리므로 몹과 탄을 그리는 동안만 다시 켠다
      if(HeroFx&&HeroFx.beyond)HeroFx.beyond(ctx,p.e,p.f,visual);
      drawRisers(s,false,i?2:1);
      Ink.raw(-1);offsetX+=p.e/scale;offsetY+=p.f/scale;try{drawBullets(s);}finally{offsetX=ox;offsetY=oy;Ink.raw(1);}
    }finally{crossing=0;}
  }
  /* 갓 뱉은 부채나 줄 탄은 이웃과 몸이 포개져 비늘 덩어리로 보였다(1-1 6차 심사). 이웃과 가까울수록 작게 그리고, 벌어지면서 제 크기로 자란다. 판정은 그대로고, 그림은 판정보다 작아지지 않는다. */
  var CROWD_LOW=.5;
  function crowded(s,i,r){
    var d,low;weave(s);d=wNear[i];
    d=Math.sqrt(d)/(r*1.7);if(d>=1)return 1;low=Math.max(CROWD_LOW,Math.min(1,Arcade.SIZE_RADIUS[s.bsize[i]]*s.sizeScale*1.1/r));return Math.max(low,d);
  }
  var WC=12,WR=20,WS=36,wHead=new Int16Array(WC*WR),wNext=new Int16Array(0),wNear=new Float32Array(0),wCell=new Int16Array(0),wTick=-1,wCount=-1,wState=null;
  function weave(s){ // 한 틱에 한 번: 판을 칸으로 나눠 담아 탄마다 가장 가까운 이웃까지의 거리를 찾는다. 날개를 좌우로 번갈아 뿌리면 번호가 이웃해도 자리는 이웃이 아니다(34스테이지). 스쳐 가는 탄에 맞춰 커졌다 작아지지 않게 나란히 나는 탄만 센다
    if(wTick===s.tick&&wCount===s.n&&wState===s)return;wTick=s.tick;wCount=s.n;wState=s;var i,j,n=s.n,c,gx,gy,cx,cy,d,dx,dy;if(wNext.length<n){wNext=new Int16Array(n+256);wNear=new Float32Array(n+256);wCell=new Int16Array(n+256);}wHead.fill(-1);
    for(i=0;i<n;i++){wNear[i]=1e9;wCell[i]=-1;if(s.bsize[i]===SHAPE_PROP||s.bexit&&s.bexit[i]||s.bx[i]!==s.bx[i])continue;gx=Math.floor(s.bx[i]/WS)+1;gy=Math.floor(s.by[i]/WS)+1;if(gx<0||gy<0||gx>=WC||gy>=WR)continue;c=wCell[i]=gy*WC+gx;wNext[i]=wHead[c];wHead[c]=i;}
    for(i=0;i<n;i++){if(wCell[i]<0)continue;gx=wCell[i]%WC;gy=wCell[i]/WC|0;
      for(cy=Math.max(0,gy-1);cy<=gy+1&&cy<WR;cy++)for(cx=Math.max(0,gx-1);cx<=gx+1&&cx<WC;cx++)for(j=wHead[cy*WC+cx];j>=0;j=wNext[j]){if(j===i)continue;dx=s.bx[j]-s.bx[i];dy=s.by[j]-s.by[i];d=dx*dx+dy*dy;if(d<wNear[i]&&Math.cos(s.ba[j]-s.ba[i])>.7)wNear[i]=d;}}
  }
  function drawBullets(s){
    var bloom=Arcade.BLOOM_TICKS,i,o,half,size,x,y,variant=skinVariant(s),sf=s.player.focus&&Arcade.slowField?Arcade.slowField(s):null,slowR=sf?sf[0]:0,slowK=sf?sf[1]:0;
    for(i=0;i<s.n;i++)if(s.bsize[i]===SHAPE_PROP&&s.bage[i]>=bloom&&s.bx[i]===s.bx[i]&&s.by[i]===s.by[i]&&!(crossing&&offEdge(s.by[i],60))){var pd=propDuck(s,i,1);drawProp(s,i,1,pd);if(pd>.6&&Arcade.PROPS[s.bcolor[i]].key!=='p2_flame')drawBreakableMark(s,i);} // 큰 기물 먼저: 작은 탄이 그 밑에 묻히면 가장자리에서 갑자기 나온다(12-25 3차 심사)
    if(!crossing)drawHeroClear(s);
    for(i=0;i<s.n;i++){
      x=s.bx[i];y=s.by[i];if(s.bage[i]<bloom||x!==x||y!==y||crossing&&offEdge(y,34))continue;
      size=s.bsize[i];if(size===SHAPE_PROP)continue;
      o=orbs[size]&&orbs[size][s.bcolor[i]];if(!o)continue;half=o.half;var faint=nearBoss(s,x,y),ripe=ripeness(s,i),close=ripe<1?Math.min(1,nearMob(s,x,y)*1.7)*(1-ripe):0,swell=1-.5*close,grace=s.bfragment&&s.bfragment[i]&&s.bage[i]<s.bgrace[i];var gone=s.bexit&&s.bexit[i];var mir=s.bmirror&&s.bmirror[i];ctx.globalAlpha=(gone?.36:grace?.28+.2*s.bage[i]/s.bgrace[i]:faint?1-(mir?.28:.7)*faint:1-.72*close)*(y>H||aroundOn&&y<0?sunk(half,y):1); // 나가는 탄(판정 없음)은 반투명
      var skin=bulletSkin(s,i,variant),sp=shotSpriteOf(skin,size,s.bcolor[i],s.bform[i])||o;
      if(slowR&&!gone){var sdx=x-s.player.x,sdy=y-s.player.y,sd=Math.sqrt(sdx*sdx+sdy*sdy);if(sd<slowR){var sk=slowK*(1-sd/slowR)/.777,ga=ctx.globalAlpha,ca=Math.cos(s.ba[i]),sa=Math.sin(s.ba[i]),st=s.bs[i]*.05; // 저속 둔화(사용자 11-20 최대 77.7%): 느려진 탄은 뒤로 먹 잔상 두 겹을 끈다. 진할수록 많이 느려진 탄
        for(var gk=2;gk>=1;gk--){s.bx[i]=x-ca*st*gk*2;s.by[i]=y-sa*st*gk*2;ctx.globalAlpha=ga*(gk===1?.34:.17)*sk;
          if(skin||size===SHAPE_RICE||sp.turn)drawOrientedBullet(s,i,sp,skin,1);else ctx.drawImage(sp.image,s.bx[i]-sp.half,s.by[i]-sp.half,sp.half*2,sp.half*2);}
        s.bx[i]=x;s.by[i]=y;ctx.globalAlpha=ga;}}
      if(!gone&&!lite)swell*=crowded(s,i,sp.body||sp.half*.8);
      if(close>0&&Ink&&!skin&&size!==SHAPE_RICE){ctx.globalAlpha=.9;inkBud(x,y,(sp.body||sp.half)*swell,close);ctx.globalAlpha=Math.max(.01,1-1.4*close);} // 덜 자란 구슬은 먹 방울이고, 자라면서 그 둘레에 테와 윤이 돌아온다
      if(skin||size===SHAPE_RICE||sp.turn)drawOrientedBullet(s,i,sp,skin,swell);
      else if(size===SHAPE_BUBBLE&&Bullets){if(y<sp.half+8&&!gone)ctx.globalAlpha=Math.max(.3,Math.min(1,(y+4)/(sp.half+12)));drawOrientedBullet(s,i,sp,'swirl',swell);} // 소용돌이가 천천히 돈다
      else ctx.drawImage(sp.image,x-sp.half*swell,y-sp.half*swell,sp.half*2*swell,sp.half*2*swell);
      if(s.bmirror&&s.bmirror[i]&&s.bbounce[i]&&!gone)drawMirrorRings(s,i,x,y);
      ctx.globalAlpha=1;
      drawBreakableMark(s,i);
    }
    if(!crossing)drawRingBursts(s);
    // 갓 피어나는 탄: 조금 크고 옅게 시작해 제 크기로 조여 든다(이때는 닿지 않는다). 문양 탄을 두 배 넘게 키우면 보스 앞에 네모난 그림자가 겹쳐 보인다(12-24).
    for(i=0;i<s.n;i++){
      var age=s.bage[i];x=s.bx[i];y=s.by[i];if(age>=bloom||x!==x||y!==y||crossing&&offEdge(y,60))continue;
      var t=age/bloom;size=s.bsize[i];
      if(size===SHAPE_PROP){drawProp(s,i,1.5-.5*t,(.25+.6*t)*propDuck(s,i,1.5-.5*t));continue;}
      o=orbs[size]&&orbs[size][s.bcolor[i]];if(!o)continue;
      close=Math.min(1,nearMob(s,x,y)*1.7)*(1-ripeness(s,i));var grow=close?1-.5*close:Bullets||s.bformation[i]===2?1.32-.32*t:2.4-1.4*t,shape=bulletSkin(s,i,variant);
      half=o.half*grow;ctx.globalAlpha=(s.bfragment&&s.bfragment[i]?.22+.1*t:.25+.6*t)*(1-.72*close);
      var bud=shotSpriteOf(shape,size,s.bcolor[i],s.bform[i]);
      if(close&&Ink&&!shape&&size!==SHAPE_RICE)inkBud(x,y,((bud||o).body||(bud||o).half)*grow,close);
      else if(shape||size===SHAPE_RICE)drawOrientedBullet(s,i,bud||o,shape,grow);
      else if(bud){var dh=bud.half*grow;ctx.drawImage(bud.image,x-dh,y-dh,dh*2,dh*2);}else ctx.drawImage(o.image,x-half,y-half,half*2,half*2);
    }
    ctx.globalAlpha=1;
  }
  /* 광선. 예고: 가는 점선이 굵어지며 깜빡인다 → 발사: 색 빛무리 + 흰 심 → 잔광: 가늘어지며 사라진다. */
  var LASER_DRAW=760; // 화면 대각선보다 길게
  // 시작점을 지나는 온 줄을 화면(여백 24) 안으로 자른다: [x0,y0,x1,y1,길이]. 화면에 닿지 않으면 시작점에서 길이 0
  /* 판을 세로로 가로지르는 광선은 휴대폰의 위아래 여백까지 이어 긋는다(1-1: 탄과 배경은 이어지는데 붉은 예고만 판 끝에서 뚝 끊겼다). 그림만 길어지고 판정은 그대로다 */
  var beamPass=false; // 여백에 광선만 다시 긋는 중
  function beamRoom(i){var p=aroundOn&&aroundPads[i];return p&&p.live?Math.max(0,i?p.y1-H:-p.y0):0;}
  function beamsOut(s,live){if(!aroundOn||!brushOn())return false;for(var i=0,l;i<s.lasers.length;i++){l=s.lasers[i];if(!l.floor&&!(Rhythm&&l.role==='note')&&Math.abs(Math.sin(l.angle))>.03&&(live===undefined||(l.age>=l.warn)===live))return true;}return false;}
  function beamsBeyond(s,live){if(beamsOut(s,live))aroundOver.push([null,1,function(){if(!live){drawLaserWash(s);return;}beamPass=true;Ink.raw(-1);try{drawLasers(s);}finally{beamPass=false;Ink.raw(1);}}]);}
  function clipLine(x,y,a){var c=Math.cos(a),n=Math.sin(a),lo=-1e4,hi=1e4,m=24,up=m+beamRoom(0),down=m+beamRoom(1);
    if(Math.abs(c)>1e-6){var t1=(-m-x)/c,t2=(W+m-x)/c;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}else if(x<-m||x>W+m)hi=lo;
    if(Math.abs(n)>1e-6){var t3=(-up-y)/n,t4=(H+down-y)/n;lo=Math.max(lo,Math.min(t3,t4));hi=Math.min(hi,Math.max(t3,t4));}else if(y<-up||y>H+down)hi=lo;
    if(hi<lo)hi=lo;return [x+c*lo,y+n*lo,x+c*hi,y+n*hi,hi-lo];}
  // 기다리는 동안의 가벼운 공격 예고(12-22): 갈래마다 끝이 뾰족한 인주색 붓 획이 보스 발치에서 뻗는다. 한지빛 테로 영웅 탄과 가른다
  /* 가벼운 공격의 예고: 갈래마다 인주색 붓획 하나. 눌러 시작해 끝이 갈라지고, 쏘는 순간 뿌리부터 걷히며 발치에 먹이 튄다.
   *  쏘지 못하고 거둘 때는 제자리에서 옅어진다. 판정과 무관 */
  var jabInk={cue:null,base:0,end:-99,shot:false},JAB_FADE=11,JAB_SHAKE=[.9,-.5,.35,-.8,.6,-.2,.75,-.6];
  function jabStroke(b,base,off,from,to,alpha,heavy){
    var o=Arcade.jabRoot(b,base,off,1),a=base+off,c=Math.cos(a),n=Math.sin(a),k=Math.round(off*50),N=7,pts=[],len=to-from;if(len<3)return;
    function at(d,v){return [o.x+c*(from+d)-n*v,o.y+n*(from+d)+c*v];}
    function edge(i,side){var u=i/N,w=(u<.15?.3+u*4.8:1.02-(u-.15)*.9)*4.1*heavy+JAB_SHAKE[(i*3+k+(side>0?0:5))&7]*.55;pts.push(at(len*u,side*Math.max(.5,w)));}
    var i;for(i=0;i<=N;i++)edge(i,1);for(i=N;i>=0;i--)edge(i,-1);
    function line(d0,v0,d1,v1){var p=at(d0,v0),q=at(d1,v1);ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);}
    ctx.beginPath();pts.forEach(function(p,j){ctx[j?'lineTo':'moveTo'](p[0],p[1]);});ctx.closePath();
    ctx.globalAlpha=alpha*.55;ctx.strokeStyle='#f3eadb';ctx.lineWidth=2.4;ctx.stroke();
    ctx.globalAlpha=alpha*.94;ctx.fillStyle='#a92b32';ctx.fill();
    // 갈필: 획 안에 마른 붓결 두 줄, 끝은 두 가닥으로 갈라진다
    ctx.lineWidth=.8;ctx.globalAlpha=alpha*.6;ctx.beginPath();line(len*.34,-1.2*heavy,len*.9,-.4);line(len*.44,1.1*heavy,len*.82,.4);ctx.stroke();
    ctx.strokeStyle='#a92b32';ctx.lineWidth=1.1;ctx.globalAlpha=alpha*.8;ctx.beginPath();line(len*.72,-1.8,len*1.06,-2.3);line(len*.72,1.6,len*1.13,2);ctx.stroke();
  }
  function drawJabCue(s){
    var q=s.jabCue,b=s.boss,j=jabInk,i,d;if(!b||!b.present){j.cue=null;return;}
    if(q){j.cue=q;j.end=-99;j.base=Math.atan2(s.player.y-b.y-20,s.player.x-b.x);}
    else if(j.cue&&j.end<0){j.shot=s.jabAt>=j.cue.fire&&s.tick-s.jabAt<6;j.end=j.shot?s.jabAt:s.tick;if(j.shot)j.base=s.jabAngle;}
    if(!j.cue)return;
    var gone=q?0:(s.tick-j.end)/JAB_FADE;if(gone<0||gone>=1){j.cue=null;return;}
    var shot=j.shot&&!q,t=q?Math.max(0,Math.min(1,(s.tick-q.from)/Math.max(1,q.fire-q.from))):1,ease=1-(1-t)*(1-t),heavy=t>.8?1+(t-.8)*1.5:1,len=26+50*ease;
    ctx.save();if(Ink&&Ink.raw)Ink.raw(1);
    try{
      ctx.lineJoin='round';ctx.lineCap='round';
      for(i=0;i<j.cue.rays.length;i++)jabStroke(b,j.base,j.cue.rays[i],shot?len*gone:0,len+(shot?26*gone:0),Math.min(1,t*4)*(1-gone),heavy);
      if(shot){ // 발사: 갈래 뿌리마다 먹 튐
        ctx.fillStyle='#1d1a1c';ctx.globalAlpha=.75*(1-gone);ctx.beginPath();
        for(i=0;i<j.cue.rays.length;i++){var o=Arcade.jabRoot(b,j.base,j.cue.rays[i],1);
          for(d=0;d<5;d++){var a=j.base+j.cue.rays[i]+(d-2)*.62,r=5+gone*(15+d%2*8),z=(2.6-(d%3)*.6)*(1-gone*.6),x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;ctx.moveTo(x+z,y);ctx.arc(x,y,z,0,Math.PI*2);}}
        ctx.fill();
      }
    }finally{if(Ink&&Ink.raw)Ink.raw(-1);ctx.restore();}
  }
  function drawNudgeCue(s){var q=s.nudgeCue,b=s.boss;if(!q||!b||!b.present)return;var span=Math.max(1,q.fire-q.from),t=Math.max(0,Math.min(1,(s.tick-q.from)/span)),p=s.player,x0=b.x,y0=b.y+20,dx=p.x-x0,dy=p.y-y0,d=Math.hypot(dx,dy)||1,len=Math.min(d-18,60+d*.7*t);if(len<8)return;if(hazardBrush()){Hazards.path(ctx,Brush,x0,y0,x0+dx/d*len,y0+dy/d*len,{width:2,reveal:t,alpha:.4+.5*t});return;}ctx.save();ctx.globalAlpha=.25+.5*t;ctx.strokeStyle='#c9406e';ctx.lineWidth=1.5;ctx.setLineDash([6,6]);ctx.lineDashOffset=-s.tick;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+dx/d*len,y0+dy/d*len);ctx.stroke();ctx.restore();} // 이지 멈춘 영웅에게 조준탄 0.4초 전 보스→영웅 끊긴 예고선(인주색=돕는 예고)
  // 화면 덮기 틈 비춤(11-20 심사): 예고 동안 틈 양쪽 가장자리에 한지빛 붓 선이 밝아지고, 틈 안이 옅게 밝다. 켜진 동안은 은은히 남는다. 판정과 무관
  function drawCoverGap(s){var c=s.coverGap;if(!c||s.tick>c.until||s.tick<c.from)return;var warm=s.tick<c.on?(s.tick-c.from)/Math.max(1,c.on-c.from):1-.6*(s.tick-c.on)/Math.max(1,c.until-c.on),a=Math.max(0,Math.min(1,warm));
    ctx.save();ctx.globalCompositeOperation='source-over';var lo=c.lo,hi=c.hi,g;
    if(c.vert){g=ctx.createLinearGradient(lo,0,hi,0);}else{g=ctx.createLinearGradient(0,lo,0,hi);}
    g.addColorStop(0,'rgba(255,236,190,.0)');g.addColorStop(.5,'rgba(255,240,205,.55)');g.addColorStop(1,'rgba(255,236,190,.0)');ctx.globalAlpha=.55*a;ctx.fillStyle=g;
    if(c.vert)ctx.fillRect(lo,0,hi-lo,H);else ctx.fillRect(0,lo,W,hi-lo);
    if(hazardBrush()){if(Ink.raw)Ink.raw(1);ctx.globalAlpha=.9*a;[lo+1,hi-1].forEach(function(e,z){if(c.vert)Brush.seg(ctx,e,0,e,H,2.6,{under:.8,seed:z});else Brush.seg(ctx,0,e,W,e,2.6,{under:.8,seed:z});});if(Ink.raw)Ink.raw(-1);ctx.restore();return;}
    ctx.globalAlpha=.75*a;ctx.strokeStyle='#e8c77a';ctx.lineWidth=2;ctx.setLineDash([10,7]);ctx.lineDashOffset=-s.tick*.6;ctx.beginPath();
    if(c.vert){ctx.moveTo(lo+1,0);ctx.lineTo(lo+1,H);ctx.moveTo(hi-1,0);ctx.lineTo(hi-1,H);}else{ctx.moveTo(0,lo+1);ctx.lineTo(W,lo+1);ctx.moveTo(0,hi-1);ctx.lineTo(W,hi-1);}
    ctx.stroke();ctx.restore();}
  var laserCuePass=false;function drawLaserCues(s){laserCuePass=true;try{drawLasers(s);}finally{laserCuePass=false;}drawCoverGap(s);if(Rhythm&&s.special&&s.special.kind==='laser'&&s.beat){var dabs=!!(Ink&&Ink.raw);if(dabs)Ink.raw(1);Rhythm.drawBeats(ctx,s,{W:W,H:H,font:SANS,y:beatsY(),dabs:dabs});if(dabs)Ink.raw(-1);}}
  /* 장단 점 띠 높이(11-26 실플레이 검수): 휴대폰은 윗줄 HUD(보스 이름·P·마지막 공격·카드 이름·봉인)가 판 위로 넘쳐 y31 의 점 띠와 '봉인 놓침' 줄이 겹쳤다 → HUD 아래로 내린다 */
  function beatsY(){try{var r=canvas.getBoundingClientRect(),p=$('arcade-pause-button'),b=p&&!p.hidden?p.getBoundingClientRect().bottom:0;
    if(!b||!r.height)return 31;return Math.max(31,Math.min(110,(b-r.top)/r.height*H+15));}catch(e){return 31;}} // 바닥 줄·사다리·스위퍼 예고만 탄 위에 한 번 더
  /* 레이저 예고(12-24): 분홍 색판과 가운데 점선 대신 인주 붓이 쏘는 쪽에서 끝까지 내려그어진다. 붓이 끝에 닿는 순간이 발사다. 폭은 판정 폭 그대로.
     바닥에 스민 물이라 보스·산·블록·몹·탄보다 먼저 그린다(판이 어두워진 동안은 어둠 위에). (12-25 3차 심사: 세로 경계선이 탄을 가로지르고, 떨어지는 돌이 붉은 물에 잠겼다).
     맞붙어 차례로 켜지는 띠(스위퍼·사다리)는 물 자국 하나로 잇고 붓만 제 때에 자란다(같은 심사: 띠 세 장을 이어 붙인 티). */
  /* 먼저 맞을 예고 하나가 앞에 선다(1-2 22차 심사 UX "잡몹 구간에 붉은 예고가 한꺼번에 겹친다"): 가장 빨리 맞을 것보다 늦은 예고는 물러나 가장자리만 옅게 남고, 차례가 오면 제 모습이 된다. 0 = 지금 차례, 1 = 나중 */
  var soonFor=null,soonTick=-1,soonest=0;
  function laterOf(s,left){
    var i,l;if(soonFor!==s||soonTick!==s.tick){soonFor=s;soonTick=s.tick;soonest=1e9;
      for(i=0;i<s.lasers.length;i++){l=s.lasers[i];if(l.age<l.warn&&l.role!=='note')soonest=Math.min(soonest,l.warn-l.age);}
      for(i=0;s.risers&&i<s.risers.length;i++){l=s.risers[i];if(l.age<Arcade.RISER_WARN&&!l.fade)soonest=Math.min(soonest,Arcade.RISER_WARN-l.age);}}
    return Math.max(0,Math.min(1,(left-soonest-12)/16));
  }
  function glyphHush(s,left){var h=GlyphInk&&GlyphInk.hush&&s.stage==='wave'?GlyphInk.hush():0;return h?h*(left===undefined?1:Math.max(0,Math.min(1,(left-18)/14))):0;} // 곧 맞을 예고는 물러나지 않는다
  function drawLaserWash(s){
    if(!s.lasers.length||!brushOn())return;
    var sets=[],i,j,k,l,p,q,g,m,hit,cs,sn,d,e;
    for(i=0;i<s.lasers.length;i++){
      l=s.lasers[i];if(l.age>=l.warn||Rhythm&&l.role==='note')continue;
      p={x:finite(l.x,0),y:finite(l.y,0),a:finite(l.angle,0),w:l.width,t:l.age/l.warn,reach:LASER_DRAW,seed:i,d:0,e:0,later:Math.max(laterOf(s,l.warn-l.age),.9*glyphHush(s,l.warn-l.age))};if(l.full&&!l.floor){q=clipLine(p.x,p.y,p.a);p.x=q[0];p.y=q[1];p.reach=q[4];}
      p.reach=Math.min(p.reach,1000);hit=null;
      if(p.w>7)for(j=0;j<sets.length&&!hit;j++){
        g=sets[j];if(g.thin||Math.abs(g.a-p.a)>.001)continue;
        cs=Math.cos(g.a);sn=Math.sin(g.a);d=cs*(p.x-g.x)+sn*(p.y-g.y);e=cs*(p.y-g.y)-sn*(p.x-g.x);if(Math.abs(d)>40)continue;
        for(k=0;k<g.list.length;k++){m=g.list[k];if(Math.abs(Math.abs(e-m.e)-(p.w+m.w)/2)<2.5){p.d=d;p.e=e;hit=g;break;}}
      }
      if(hit)hit.list.push(p);else sets.push({x:p.x,y:p.y,a:p.a,list:[p],thin:p.w<=7});
    }
    if(!sets.length)return;
    ctx.save();ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';if(Ink.raw)Ink.raw(1);
    sets.forEach(function(g){
      var L=g.list,a=L[0],z,n=L.length,t=0,x0=1e9,x1=-1e9,late=Math.min.apply(null,L.map(function(u){return u.later;}));ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.a);ctx.globalAlpha=1-.5*late;
      if(g.thin){Brush.seg(ctx,0,0,a.reach,0,2.5,{tone:'red',broken:true,alpha:.74,under:.55,seed:a.seed});Brush.seg(ctx,0,0,Math.max(4,a.reach*a.t),0,2.5+a.w*.35*a.t,{tone:'red',alpha:.62+.38*a.t,under:.5,seed:a.seed});ctx.restore();return;}
      L.sort(function(u,v){return u.e-v.e;});a=L[0];z=L[n-1];
      L.forEach(function(u){x0=Math.min(x0,u.d);x1=Math.max(x1,u.d+u.reach);t=Math.max(t,u.t);});
      Brush.lane(ctx,x0,a.e-a.w/2,x1,z.e+z.w/2,{along:'x',t:t,seed:a.seed,wash:true,hush:.8*late});
      L.forEach(function(u,i){Brush.lane(ctx,u.d,u.e-u.w/2,u.d+u.reach,u.e+u.w/2,{along:'x',t:u.t,seed:u.seed,brushOnly:true,hush:.8*late,join:[i>0,i<n-1]});});
      ctx.restore();
    });
    if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  /* 보스마다 다른 광선 결(사용자 11-14)을 먹 획 위에 한지빛으로 새긴다. 시트 그림에서 밝은 선만 골라 한 번 굽고, 좌우로 뒤집어 이어 붙여 끝없이 흐른다.
     색 있는 광선 그림을 그대로 얹으면 먹 화면에서 회색 길바닥처럼 보였다(12-24 1차 심사: S01·S09·S13). 픽셀을 못 읽으면 null(민무늬 붓 광선). */
  var CARVE=[384,96];
  function blurBox(src,w,h,r){var out=new Float32Array(w*h),tmp=new Float32Array(w*h),d=r*2+1,x,y,k,a;
    for(y=0;y<h;y++){a=0;for(k=-r;k<=r;k++)a+=src[y*w+Math.min(w-1,Math.max(0,k))];for(x=0;x<w;x++){tmp[y*w+x]=a/d;a+=src[y*w+Math.min(w-1,x+r+1)]-src[y*w+Math.max(0,x-r)];}}
    for(x=0;x<w;x++){a=0;for(k=-r;k<=r;k++)a+=tmp[Math.min(h-1,Math.max(0,k))*w+x];for(y=0;y<h;y++){out[y*w+x]=a/d;a+=tmp[Math.min(h-1,y+r+1)*w+x]-tmp[Math.max(0,y-r)*w+x];}}
    return out;}
  /* 붓으로 그린 소재(ink-bands-v43)가 먼저다. 지금 보스의 것 한 장만 쥔다 */
  var bandTile=null,bandFor='';
  function bandOf(s){
    var B=global.HapilInkBands,who=B&&s&&s.stage==='card'?sheetWho(s):'';if(!who||!B.THEMES[who])return null;if(bandFor===who)return bandTile;
    dropCanvas(bandTile);bandFor=who;if(Ink.raw)Ink.raw(1);try{bandTile=B.bake(offscreen(1,1),who);if(bandTile)bandTile.drawn=who;}finally{if(Ink.raw)Ink.raw(-1);}return bandTile;
  }
  if(V44R&&V44R.bandWith)V44R.bandWith(function(){return state&&!lite?bandOf(state):null;});
  function carveBeam(sheet){
    var img=sheet.img,q=sheet.e.beam;if(img.inkCarve!==undefined)return img.inkCarve;img.inkCarve=null;
    try{
      var w=CARVE[0],h=CARVE[1],cut=q[2]*.03,c=offscreen(w*2,h),g=c.getContext('2d',{willReadFrequently:true}),im,p,L=new Float32Array(w*h),near,far,i,x,y,e,m;
      if(Ink.raw)Ink.raw(1);try{g.drawImage(img,q[0]+cut,q[1],q[2]-cut*2,q[3],0,0,w,h);}finally{if(Ink.raw)Ink.raw(-1);}
      im=g.getImageData(0,0,w,h);p=im.data;for(i=0;i<w*h;i++)L[i]=(p[i*4]*.35+p[i*4+1]*.45+p[i*4+2]*.2)*p[i*4+3]/65025;
      near=blurBox(L,w,h,2);far=blurBox(L,w,h,10);
      for(y=0;y<h;y++){m=Math.max(0,Math.min(1,(1-Math.abs(y/(h-1)*2-1))/.16));for(x=0;x<w;x++){i=y*w+x;e=near[i]-far[i];p[i*4]=255;p[i*4+1]=243;p[i*4+2]=220;p[i*4+3]=235*m*(e>0?1:.55)*Math.max(0,Math.min(1,(Math.abs(e)-.045)/.1));}}
      g.putImageData(im,0,0);g.save();g.translate(w*2,0);g.scale(-1,1);if(Ink.raw)Ink.raw(1);try{g.drawImage(c,0,0,w,h,0,0,w,h);}finally{if(Ink.raw)Ink.raw(-1);}g.restore();
      img.inkCarve=c;
    }catch(err){}
    return img.inkCarve;
  }
  function carved(c,len,w,flow,alpha){
    var tl=c.drawn?Math.max(260,w*c.width/c.height):Math.max(150,w*8),k=c.width/tl,at=flow%tl-tl;ctx.save();ctx.globalAlpha*=alpha;
    for(;at<len;at+=tl){var a=Math.max(0,at),b=Math.min(len,at+tl);if(b-a>.5)ctx.drawImage(c,(a-at)*k,0,(b-a)*k,c.height,a,-w/2,b-a+.4,w);}
    ctx.restore();
  }
  // 켜진 광선: 한지로 띄운 먹 획. 여섯 틱 동안 붓이 뻗고, 켜진 동안 결이 쏘는 쪽으로 흐르며, 꺼질 때 가늘어지며 마른다. 몸통 두께가 판정 폭이고 거친 붓털만 그 밖으로 나간다.
  function beamInk(l,lx,ly,angle,reach,k,un,seed,sheet){
    var over=l.age-l.warn-l.active,lit=l.age-l.warn,w=l.width*(over>0?Math.pow(k,1.5):1),len=Math.min(reach,1000),g=over>0?1:Math.min(1,(lit+1)/6),shown=len*g*(2-g),a=(over>0?.4+.6*k:1)*(.5+.5*un) /* 꺼질 때는 흐려지기보다 가늘어진다: 옅은 잿빛 띠가 보스 위에 남아 보였다(1-1) */,run=visual*300+seed*61,tile=w>6&&!l.floor&&bandOf(state)||(sheet&&w>6?carveBeam(sheet):null); // 보스마다 다른 광선은 가벼운 그림에서도 지킨다(사용자 11-14)
    if(w<1||shown<4)return;
    ctx.save();ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';if(Ink.raw)Ink.raw(1);ctx.translate(lx,ly);ctx.rotate(angle);ctx.globalAlpha=a;
    Brush.beam(ctx,-3,shown+2,w+5.5,{tone:'paper',alpha:.9,flow:run});
    Brush.beam(ctx,0,shown,w,{flow:run});
    if(tile)carved(tile,shown,w*(tile.drawn?1:.94),visual*(tile.drawn?190:340)+seed*(tile.drawn?269:47),tile.drawn?.88:.62);
    else if(!lite&&w>7)Brush.beam(ctx,0,shown,w*.96,{tone:'paper',fleck:true,alpha:.62,flow:visual*460+seed*97});
    if(lit<5)Brush.beam(ctx,0,shown,w*.5,{tone:'paper',alpha:(1-lit/5)*.75,flow:run}); // 켜지는 순간의 섬광은 한가운데 심으로만: 네모난 판을 덮으면 붓끝과 몸이 다른 그림처럼 끊겼다(12-31 2차 심사)
    var nib=g<1&&GlyphInk&&GlyphInk.nib&&GlyphInk.nib(seed);
    if(nib){var nr=Math.max(9,w*.6);ctx.save();ctx.globalAlpha=1;ctx.transform(0,1,1,0,shown,0);ctx.drawImage(nib,-nr,-nr*.8,nr*2,nr*2.6);ctx.restore();}
    else if(g<1)Brush.disc(ctx,shown,0,Math.max(10,w*.75),{seed:seed,spin:seed});else if(lit<16&&!l.full&&!l.floor)Brush.disc(ctx,0,0,Math.max(12,w*.9)*(1+lit*.02),{seed:seed+1,alpha:1-lit/16});
    if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  /* 광선이 보스 얼굴을 지우지 않게(12-24 1차 심사: S33·S52): 광선이 몸을 지나는 자리에만 방금 그린 몸을 다시 얹는다. 광선이 등 뒤에서 뻗어 나온 것처럼 보인다. 판정은 그대로다. */
  var BOSS_FRONT=.86;
  /* 큰 그림 공격은 보스의 몸 뒤에서 뻗어 나온다: 먹이 몸과 얼굴을 덮고, 원화의 잘린 윗변이 가슴께에 가로줄로 드러났다(12-31 3차 심사) */
  function drawBossAbove(s,k){ // k: 얼마나 또렷하게(없으면 온전히)
    var b=s.boss,a=(k===undefined?1:k)*(V44R?V44R.bossAlpha(s):1);if(!bossDraw.layerOk||!meltBox||!b||!b.present||!Ink||!(a>.03))return;
    if(Ink.raw&&!lite){var pr=Math.min(104,bossDraw.height*.56);ctx.save();Ink.raw(1);ctx.globalAlpha=.5*a*(1-.9*bossDraw.pale);ctx.drawImage(paperLight(),bossDraw.x-pr,bossDraw.y-pr*1.02,pr*2,pr*1.9);Ink.raw(-1);ctx.restore();bossPool(bossDraw.x,bossDraw.y-bossDraw.height*.04,bossDraw.height,.8*a*bossDraw.pale);} // 제 공격 앞에 설 때는 등 뒤에 종이빛을 한 겹 깐다: 같은 먹끼리 붙지 않는다
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';bossRim(.9*a);ctx.globalAlpha=.94*a;ctx.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);ctx.restore();ctx.globalAlpha=1;
  }
  /* 필살과 보스의 큰 그림 공격이 겹친 동안(1-1 9차 심사 다섯 분야: 먹 기둥, 큰 시계, 붉은 예고가 한꺼번에 서서 영웅도 과녁도 사라졌다): 필살 동안 영웅은 무적이라 그 공격은 피할 것이 아니다.
     공격을 먼저 그리고 한지로 한 겹 눌러 먼 그림으로 물린 뒤, 보스와 필살이 그 앞에 온전한 먹으로 선다. 무적이 풀리기 OVER_BACK 틱 전부터 다시 짙어져, 피해야 할 때는 제 짙기로 서 있다 */
  var OVER_PAPER=.5,OVER_BACK=48,OVER_TICKS=150; // OVER_TICKS: 엔진의 필살 무적(BOMB_TICKS)
  function ultOver(s){
    var b=s.lastBomb;if(!Ink||mode!=='playing'||!Phase2||!Phase2.active||!b||!(s.tick<s.player.invulnerableUntil)||s.tick-b.tick>=OVER_TICKS||!Phase2.active(s))return 0;
    return Math.min(1,(s.tick-b.tick+1)/10,(b.tick+OVER_TICKS-s.tick)/OVER_BACK);
  }
  function attackUnder(s,k,floorDone){
    if(footOn!==1)attackMark=aroundOver.length;Phase2.paint(ctx,s,floorDone?'over':undefined);
    if(Ink.raw)Ink.raw(1);if(offsetY&&(footOn=footNow(s)))attackTail(s,offsetY<0?1:0,true);fieldWash(OVER_PAPER*k,'246,238,220',1);stormEdge(s,.8*k);if(Ink.raw)Ink.raw(-1);if(floorDone&&Phase2.hush)Phase2.hush(HeroFx&&HeroFx.stormLevel?HeroFx.stormLevel(visual):0);if(floorDone&&Phase2.paint(ctx,s,'floor')&&aroundOn){redKeep=s.tick;if(offsetY&&footOn){if(Ink.raw)Ink.raw(1);attackTail(s,offsetY<0?1:0,true);if(Ink.raw)Ink.raw(-1);} /* 판이 흔들려 밀린 틈도 다시 물들인다: 종이에 덮여 붉은 물에 밝은 가로줄이 섰다 */aroundOver.push([null,1,function(g,y){var i=y>0?1:0,q=redPads[i];if(!i&&y>-SHAKE_PAD-1){Ink.raw(-1);try{Phase2.paint(g,s,'floor');}finally{Ink.raw(1);}return;} /* 판 위 끝자락 띠: 여기만 종이에 눌린 채 남아 붉은 물에 밝은 가로띠가 섰다(1-3 28차 심사 세 분야) */if(q&&q.tick===s.tick)g.drawImage(q,0,i?H-FOOT_IN:-q.len,W,q.len+FOOT_IN);}]);} /* 붉은 예고만은 종이 위에 제 짙기로 다시 긋는다: 무적이 풀린 뒤에 떨어질 자리를 필살 동안에도 읽어야 한다(1-2 21차 심사 UX·연출) */drawBossAbove(s);
  }
  /* 필살의 절정 한 컷(12-31 3차 심사: 큰 필살인데 정점이 없다). 마지막 획이 꽂히는 순간 판이 빈 종이로 뒤집히고, 보스는 먹 그림자만 남고, 먹선이 꽂힌 자리로 모인다. 0.1초 서 있다가 걷힌다.
     예고와 탄, 영웅보다 아래에만 깔려 피할 것을 가리지 않는다 */
  var CLIMAX_HOLD=.1,CLIMAX_FADE=.34,climaxShade=null,climaxNow=0;
  /* 필살의 바탕(1-1 6차 심사 다섯 분야: 단계가 높을수록 옅은 획이 잿빛으로 겹쳐 탁했다): 필살이 도는 동안 배경만 한지로 걷어 내고, 그 위에 적은 수의 획을 온전한 먹과 인주로 긋는다. 보스·몹·탄은 이 위에 그대로 선다 */
  var STORM_PAPER=.56,STORM_AUTO=.36,stormPaperNow=0; // STORM_AUTO: 맞기 직전 저절로 나간 필살은 종이를 얇게 깐다. 영웅이 여전히 탄과 큰 공격의 예고를 읽어야 한다(1-2 13차 심사 연출·UX)
  /* 둘레는 그 부의 깊은 색으로 눌러 둔다(1-2 16차 심사 조명 "필살 때 판 전체가 우윳빛으로 뜬다"): 종이가 환해지는 곳은 보스와 영웅 사이뿐이다. Ink.raw(1) 안에서 부른다 */
  function stormEdge(s,k){ctx.fillStyle=pool(ctx,W/2,H*.44,90,520,STAND_NIGHT[(Arcade.STAGES[s.stageIndex]||{}).part]||'27,23,48',[[0,0],[.3,0],[.56,.32],[.8,.66],[1,.8]],k);ctx.fillRect(-40,-40,W+80,H+80);cover(ctx.fillStyle);}
  function drawStormPaper(s){
    var want=Ink&&!lite&&mode==='playing'&&HeroFx&&HeroFx.stormLevel?HeroFx.stormLevel(visual,STORM_AUTO):0,k;stormPaperNow+=(want-stormPaperNow)*(want>stormPaperNow?.3:.14);if(stormPaperNow<.02)return;
    k=STORM_PAPER*stormPaperNow*(1-.2*(NIGHT[s.stageIndex]||0));ctx.save();if(Ink.raw)Ink.raw(1);ctx.fillStyle=pool(ctx,W/2,H*.42,60,560,'248,241,226',[[0,1],[.6,.82],[1,.5]],k);ctx.fillRect(-40,-40,W+80,H+80);cover(ctx.fillStyle);stormEdge(s,stormPaperNow);if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  function climaxOver(s){ // 부른 필살의 마지막 한 획: 그 짧은 한 컷만은 보스의 공격과 잔상까지 종이 밑으로 걷고 획과 먹 그림자만 남긴다(1-1 7차 심사: 잔해가 맞는 순간을 가렸다). 그동안 영웅은 무적이다
    var at=Ink&&!lite&&HeroFx&&HeroFx.strikes&&HeroFx.strikeAt?HeroFx.strikeAt():null;return !!at&&!at.auto&&at.u<=CLIMAX_HOLD+CLIMAX_FADE&&mode==='playing'&&s.tick<s.player.invulnerableUntil;
  }
  function drawClimax(s,ground){ // ground: 배경만 그려진 때. 맞기 직전 저절로 나간 필살의 종이는 여기서 배경만 밝힌다(보스와 큰 공격 위에 덮으면 먹이 잿빛으로 죽었다, 12-31 4차 심사)
    var at=Ink&&!lite&&HeroFx&&HeroFx.strikeAt?HeroFx.strikeAt():null,b=s.boss,k,i,seed,g,a,r0,wide,c,n,far=900;climaxNow=0;if(ground&&phaseCut)phaseStain(phaseCut);if((!at||at.u>CLIMAX_HOLD+CLIMAX_FADE)&&phaseCut)at={x:phaseCut.x,y:phaseCut.y,u:phaseCut.t,burst:phaseCut};if(!at||at.u>CLIMAX_HOLD+CLIMAX_FADE||mode!=='playing')return;
    k=at.u<CLIMAX_HOLD?1:1-(at.u-CLIMAX_HOLD)/CLIMAX_FADE;k=k*k*(3-2*k);if(at.auto)k*=ground?.5:.34;climaxNow=k*.8; /* 맞기 직전 저절로 나간 필살은 옅게만: 탄을 읽어야 하는 때이고, 잦으면 화면이 번쩍거린다 */if(!!ground!==!!at.auto)return;ctx.save();if(Ink.raw)Ink.raw(1);
    /* 세 순간의 문법을 가른다(20차 심사 VFX "필살 마무리, 단계 깨짐, 격파가 같은 문법"): 필살은 흰 종이 위의 먹, 페이즈가 깨질 때는 그 반대로 검은 탁본 한 장에 보스가 흰 몸으로 찍힌다 */
    var rub=!!at.burst;
    if(rub){g=ctx.createRadialGradient(at.x,at.y,30,at.x,at.y,620);g.addColorStop(0,'rgba(44,38,50,'+(.9*k).toFixed(3)+')');g.addColorStop(.5,'rgba(24,20,28,'+(.95*k).toFixed(3)+')');g.addColorStop(1,'rgba(14,11,18,'+(.97*k).toFixed(3)+')');}
    else{g=ctx.createRadialGradient(at.x,at.y,30,at.x,at.y,620);g.addColorStop(0,'rgba(255,252,244,'+(.97*k).toFixed(3)+')');g.addColorStop(.55,'rgba(250,244,230,'+(.9*k).toFixed(3)+')');g.addColorStop(1,'rgba(240,230,208,'+(.74*k).toFixed(3)+')');}
    ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);cover(g);
    // 모이는 먹선: 바깥이 굵고 안으로 갈수록 뾰족하다. 두 틱마다 다른 결로 떨린다
    seed=Math.floor(at.u*22)*37+11;g=ctx.createLinearGradient(0,0,0,H);[[0,0],[.12,.86],[.84,.86],[.985,0]].forEach(function(e){g.addColorStop(e[0],(rub?'rgba(236,226,206,':'rgba(22,18,22,')+(e[1]*k*(rub?.7:1)).toFixed(3)+')');});ctx.fillStyle=g;ctx.beginPath(); // 판 위아래 끝에서는 붓이 떨어진다(띠에서 뚝 끊기지 않게)
    for(i=0;i<54;i++){n=Math.sin((i*12.9898+seed)*4.1414)*43758.5453;n-=Math.floor(n);a=TAU*(i+n*.8)/54;r0=170+190*((n*7.13)%1)+70*(1-k);wide=.006+.022*((n*3.7)%1);c=Math.cos;ctx.moveTo(at.x+c(a)*r0,at.y+Math.sin(a)*r0);ctx.lineTo(at.x+c(a-wide)*far,at.y+Math.sin(a-wide)*far);ctx.lineTo(at.x+c(a+wide)*far,at.y+Math.sin(a+wide)*far);ctx.closePath();}
    ctx.fill();
    if(at.burst){burstPhase(ctx,at.burst);if(aroundOn)(function(c){aroundOver.push([null,1,function(g){Ink.raw(1);burstPhase(g,c);Ink.raw(-1);}]);})(at.burst);
      if(b&&b.present&&bossDraw.layerOk&&meltBox){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);ctx.restore();}} // 터진 먹 앞으로 보스가 선다: 몸이 먹에 묻혀 사라졌다 나타나지 않게
    if(!rub&&!ground&&b&&b.present&&bossDraw.layerOk&&meltBox){ // 보스는 먹 그림자 한 덩이로(탁본에서는 흰 먹 튐 앞에 새긴 몸 그대로 선다)
      if(!climaxShade||climaxShade.width!==meltBox.w||climaxShade.height!==meltBox.h){dropCanvas(climaxShade);climaxShade=offscreen(meltBox.w,meltBox.h);}
      g=climaxShade.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='copy';g.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,0,0,meltBox.w,meltBox.h);g.globalCompositeOperation='source-in';g.fillStyle='rgb(18,15,19)';g.fillRect(0,0,meltBox.w,meltBox.h);
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=k;ctx.drawImage(climaxShade,meltBox.x,meltBox.y);}
    if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  /* 제 공격에 몸이 묻힐 때(1-2 13차 심사 미술·구도: 깃털과 찻길 위에서 보스를 찾을 수 없다): 몸 둘레의 그림만 종이빛 안개로 눌러 윤곽을 띄운다.
     머리 위 막대 자리까지 오르지 않고, 탄은 이 위에 그대로 그려진다 */
  var bossClear=0;
  function drawBossClear(s){
    var b=s.boss,want=bossDraw.on&&b&&b.present&&!b.leaving&&Ink&&Ink.raw&&V44R&&V44R.covered?V44R.covered(s)*(V44R.dim&&V44R.dim(s)?.62:1):0;bossClear+=(want-bossClear)*(want>bossClear?.3:.12);if(bossClear<.04||!bossDraw.on)return;
    var r=Math.min(138,bossDraw.height*.76);ctx.save();Ink.raw(1);ctx.globalAlpha=.84*bossClear*(1-.8*bossDraw.pale);ctx.drawImage(paperLight(),bossDraw.x-r,bossDraw.y-r*.94,r*2,r*1.9);Ink.raw(-1);
    if(bossDraw.layerOk&&meltBox&&!V44R.inFront(s)){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=.92*bossClear*V44R.bossAlpha(s);ctx.globalCompositeOperation='source-over';ctx.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);} /* 몸은 제 공격 앞에 선다: 안개만 덮으면 몸까지 함께 바랬다(1-2 26차 심사 구도: 큰 고리와 차가 보스 얼굴을 지나간다) */ctx.restore();ctx.globalAlpha=1;
  }
  function drawBossFront(s){
    var b=s.boss,i,l,n=0,q,T=ctx.getTransform&&ctx.getTransform();if(!bossDraw.layerOk||!meltBox||!T||!b||!b.present)return;
    /* 필살기가 몸을 덮는 동안에는 몸 전체를 고르게 한 겹 더 얹는다. 광선 자리만 얹으면 몸이 검은 네모로 잘려 보였다(12-31 3차 심사 세 명). 마지막 한 획만은 몸 위로 지나간다 */
    /* 마지막 획은 몸을 지나간 뒤 몸 뒤에 남는다(1-2 25차 심사 미술·VFX·조명 28·46스테이지: 획이 마르는 내내 보스를 덮어 누가 맞았는지 보이지 않았다) */
    var cutAt=HeroFx&&HeroFx.strikeAt&&Ink?HeroFx.strikeAt():null,pass=cutAt?1-Math.max(0,Math.min(1,(cutAt.u-.2)/.2)):1;
    var storm=HeroFx&&HeroFx.stormLevel&&Ink?HeroFx.stormLevel(visual)*(1-(HeroFx.strikeLevel?HeroFx.strikeLevel()*pass:0)):0;
    /* 종이빛은 필살이 시작되자마자 깔리므로 몸도 그만큼 빨리 얹는다: 예전에는 첫 0.3초와 끝 0.4초 동안 보스가 물에 씻긴 듯 옅었다(1-2 14차 심사 세 명) */
    if(storm>0){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=.78*Math.min(1,storm*4)*(V44R?V44R.bossAlpha(s):1);ctx.globalCompositeOperation='source-over';ctx.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);ctx.restore();ctx.globalAlpha=1;}
    if(storm>.35||!s.lasers.length)return;
    ctx.save();ctx.beginPath();
    for(i=0;i<s.lasers.length;i++){l=s.lasers[i];if(l.floor||l.age<l.warn)continue;var c=Math.cos(l.angle),e=Math.sin(l.angle),dx=b.x-l.x,dy=b.y-l.y,along=dx*c+dy*e,w=l.width/2+5;
      if(Math.abs(dy*c-dx*e)>w+90||(!l.full&&along<-60))continue;q=l.full?-900:-w;
      ctx.moveTo(l.x+c*q-e*w,l.y+e*q+c*w);ctx.lineTo(l.x+c*900-e*w,l.y+e*900+c*w);ctx.lineTo(l.x+c*900+e*w,l.y+e*900-c*w);ctx.lineTo(l.x+c*q+e*w,l.y+e*q-c*w);ctx.closePath();n++;}
    if(n){ctx.clip();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=BOSS_FRONT*(V44R?V44R.bossAlpha(s):1);ctx.globalCompositeOperation='source-over';ctx.drawImage(meltLayer,0,0,meltBox.w,meltBox.h,meltBox.x,meltBox.y,meltBox.w,meltBox.h);}
    ctx.restore();ctx.globalAlpha=1;
  }
  function drawLasers(s){
    if(!s.lasers.length)return;var cues=laserCuePass;
    if(Rhythm&&!beamPass)Rhythm.draw(ctx,s,{COLORS:COLORS,W:W,H:H,fade:Arcade.BEAM_FADE,lite:lite,phase:cues?'over':'under',brush:Ink&&Brush&&Brush.ready()?Brush:null,raw:Ink&&Ink.raw}); // 리듬 음표: 켜진 몸은 탄 아래, 예고와 음표머리는 탄 위
    var sheet=s.stage==='card'?laserSheet(s):null,under=1;
    for(var u=0;u<s.figures.length;u++){var fu=s.figures[u];if(fu.sigil&&fu.age>=fu.warn){under=LASER_UNDER_SIGIL;break;}} // 큰 육망성이 켜진 동안 다른 광선은 한 발 물러선다(심사 6.13: 마법진 선과 방사 광선이 구분되지 않음). 판정은 그대로
    var brushed=brushOn();
    ctx.save();ctx.lineCap='butt';
    for(var i=0;i<s.lasers.length;i++){
      var l=s.lasers[i];if(Rhythm&&l.role==='note')continue;if(beamPass&&(l.floor||l.age<l.warn))continue;if(cues&&!((l.floor||l.role)&&l.age<l.warn))continue; // 바닥 줄·사다리·스위퍼 예고는 탄 위에 한 번 더(심사 11-19: 탄이 많으면 인주색 예고가 탄 아래 묻힘)
      var cue=!!(l.floor||l.role),color=l.floor?FLOOR_HOT:COLORS[l.color]||'#ffffff',angle=finite(l.angle,0),lx=finite(l.x,0),ly=finite(l.y,0),x2=lx+Math.cos(angle)*1000,y2=ly+Math.sin(angle)*1000;
      var reach=LASER_DRAW;if(l.full&&!l.floor){var cl=clipLine(lx,ly,angle);lx=cl[0];ly=cl[1];x2=cl[2];y2=cl[3];reach=cl[4];} // 실제 게임 광선은 화면 끝에서 끝까지 그린다(사용자 11-19: 보스에서 나가다 끊기는 선이 아니라 맵 끝~끝)
      var un=l.floor?1:under; // 아래쪽 ㅡ·= 줄(사용자 11-15)은 육망성 아래에서도 또렷하게: 위로 몰아내는 선이라 보여야 한다
      ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(x2,y2);
      if(brushed&&l.age<l.warn)continue; // 붓 화면의 예고는 drawLaserWash 가 바닥에 먼저 깔았다
      if(brushed){beamInk(l,lx,ly,angle,reach,l.age-l.warn>l.active?Math.max(0,1-(l.age-l.warn-l.active)/Arcade.BEAM_FADE):1,un,i,l.floor?null:sheet);continue;} // 보스 고유 레이저 그림(사용자 11-14: 보스마다 다른 광선)은 먹 획 위에 새긴 결로 들어간다. 아래는 붓 그림을 못 받았을 때의 길
      if(l.age<l.warn){
        var t=l.age/l.warn,blink=.5+.5*Math.sin(l.age*(.25+t*.5));
        ctx.globalCompositeOperation='source-over';var wideCue=Ink&&cue&&l.solid&&l.width>8;ctx.globalAlpha=(Ink&&cue?(l.solid?(wideCue?.06+.13*t*t:.12+.5*t*t):.55+.35*t):WARN_RED?(Ink&&dots.warnEdge?.1+.14*t:.22+.26*t):.10+.16*t)*(cues?.6:1);ctx.strokeStyle=Ink&&cue||WARN_RED||l.role?'#c9406e':color;ctx.lineWidth=Ink&&cue&&!l.solid?Math.max(2.6,l.width*(.25+.75*t)):l.role&&l.solid?l.width:l.width*(.25+.75*t);ctx.setLineDash([]);ctx.stroke();
        if(wideCue){ // 12-06 심사(색채·VFX: "납작한 분홍 사각형이 화면의 1/3~1/2 을 덮는다"): 넓은 예고 띠는 면을 옅게 풀고 양 가장자리 인주 붓선으로 폭을 알린다. 판정·시간은 그대로
          var nx=-Math.sin(angle)*l.width/2,ny=Math.cos(angle)*l.width/2;ctx.globalAlpha=(.5+.45*t)*(cues?.6:1);ctx.strokeStyle='#c9406e';ctx.lineWidth=1.6+1.6*t;
          if(dots.warnEdge){var wlen=Math.min(reach,1400),wth=5+4*t,wx;ctx.save();if(Ink.raw)Ink.raw(1);ctx.translate(lx,ly);ctx.rotate(angle);for(var sd2=-1;sd2<=1;sd2+=2)for(wx=0;wx<wlen;wx+=128)ctx.drawImage(dots.warnEdge,0,0,256,16,wx,sd2*l.width/2-wth/2,128.5,wth);if(Ink.raw)Ink.raw(-1);ctx.restore();} // 닷츠 인주 붓선(warn-ink-edge): 자로 그은 선 대신 붓 자국으로 폭을 알린다(5차 심사 '평면 색판')
          else for(var sd=-1;sd<=1;sd+=2){ctx.beginPath();ctx.moveTo(lx+nx*sd,ly+ny*sd);ctx.lineTo(x2+nx*sd,y2+ny*sd);ctx.stroke();}
          ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(x2,y2);}
        if(Ink&&!wideCue&&dots.warnEdge&&ctx.lineWidth>8){var pw=ctx.lineWidth,pth=4+3*t,px,plen=Math.min(reach,1400);ctx.save();if(Ink.raw)Ink.raw(1);ctx.globalAlpha=(.45+.45*t)*(cues?.6:1);ctx.translate(lx,ly);ctx.rotate(angle);for(var ps=-1;ps<=1;ps+=2)for(px=0;px<plen;px+=128)ctx.drawImage(dots.warnEdge,0,0,256,16,px,ps*pw/2-pth/2,128.5,pth);if(Ink.raw)Ink.raw(-1);ctx.restore();} // 보통 광선 예고 띠도 양 가장자리를 인주 붓선으로 맺는다: 색판이 아니라 '여기까지'를 그은 붓 자국
        ctx.globalAlpha=.45+.5*blink;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.setLineDash([7,6]);ctx.stroke();
      }else{
        var over=l.age-l.warn-l.active,k=over>0?Math.max(0,1-over/Arcade.BEAM_FADE):Math.min(1,(l.age-l.warn+1)/4),pulse=1+Math.sin(visual*40+i)*.06;
        ctx.setLineDash([]);ctx.globalCompositeOperation='lighter';var dim=(paleOf(color)?PALE_BEAM_DIM:BEAM_DIM)*un; // 금빛·흰빛 광선은 빛무리를 줄인다(심사 6.36: 노란 광선이 화면에서 가장 밝아 탄과 영웅을 덮음)
        if(!lite&&l.floor){ctx.globalAlpha=.2*k*dim;ctx.strokeStyle=color;ctx.lineWidth=l.width*2.3*k*pulse;ctx.stroke();}else if(!lite){var top=Math.min(ly,H*BEAM_LOW_FADE-1),fade=ctx.createLinearGradient(0,top,0,H),span=H-top,r0=Math.min(.5,BEAM_ROOT/span),r1=Math.max(r0,(H*BEAM_LOW_FADE-top)/span);fade.addColorStop(0,ly<H*BEAM_LOW_FADE?'#000000':color);fade.addColorStop(r0,color);fade.addColorStop(r1,color);fade.addColorStop(1,'#000000');ctx.globalAlpha=.3*k*dim;ctx.strokeStyle=fade;ctx.lineWidth=l.width*(l.role&&l.solid?1.15:2.3)*k*pulse;ctx.stroke();}
        var dotBeam=false;if(Ink&&dots.beam&&!l.floor&&!sheet){ // 보스 고유 레이저 시트가 있으면 그쪽이 먼저(보스마다 다른 광선, 사용자 11-14) // 닷츠 붓 광선(농묵·갈필·번짐 3종): 256×64 타일을 광선 방향으로 이어 붙인다. 판정 폭은 그대로
          var bth=l.width*(l.role&&l.solid?1.5:2.1)*k*pulse,btl=Math.max(24,bth*4),brow=i%3,bx;ctx.save();ctx.globalCompositeOperation='source-over';ctx.translate(lx,ly);ctx.rotate(angle);ctx.globalAlpha=Math.min(1,k*(.55+.45*un));if(Ink.raw)Ink.raw(1);
          var lit=l.age-l.warn,grow=over>0?1:Math.min(1,(lit+1)/7),shown=reach*grow*grow; // 켜지는 7틱 동안 붓이 뻗어 나간다(판정은 그대로 즉시: 예고가 이미 자리를 알렸다)
          for(bx=0;bx<shown;bx+=btl){var bseg=Math.min(btl,shown-bx);ctx.drawImage(dots.beam,0,brow*64+1,256*bseg/btl,62,bx,-bth/2,bseg+.5,bth);}
          ctx.globalAlpha=Math.min(1,k*(.16+.16*un));for(bx=0;bx<shown;bx+=btl*1.5){var bsg=Math.min(btl*1.5,shown-bx);ctx.drawImage(dots.beam,0,2*64+1,256*bsg/(btl*1.5),62,bx,-bth*.7,bsg+.5,bth*1.4);} // 번짐 한 겹: 몸보다 넓고 옅게, 가장자리가 종이에 스민다
          if(dots.beamHead){var hh=Math.max(26,bth*1.9);ctx.globalAlpha=Math.min(1,k);if(grow<1)ctx.drawImage(dots.beamHead,(2+(i&1))*128,0,128,64,shown-hh*1.2,-hh/2,hh*2,hh); // 뻗는 동안 붓끝
            if(lit<14&&!l.full)ctx.drawImage(dots.beamHead,(lit<6?0:1)*128,0,128,64,-hh,-hh/2,hh*2,hh);} // 쏘는 자리의 먹 튐(화면 끝에서 끝까지 긋는 광선은 뿌리가 화면 밖이라 생략)
          if(Ink.raw)Ink.raw(-1);ctx.restore();dotBeam=true;
        }else
        if(sheet&&!l.floor){ // 보스 시트의 레이저 질감을 광선 방향으로 늘여 더한다. 판정 폭은 흰 심으로 보인다.
          var bm=sheet.e.beam,th=l.width*(l.role&&l.solid?1.1:2.4)*k*pulse;ctx.save();ctx.translate(lx,ly);ctx.rotate(angle);ctx.globalAlpha=k*dim;
          if(Ink&&dots.beam){ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,k*.42*un);if(Ink.raw)Ink.raw(1);var sbl=Math.max(40,th*3),sbx;for(sbx=0;sbx<reach;sbx+=sbl){var sbs=Math.min(sbl,reach-sbx);ctx.drawImage(dots.beam,0,2*64+1,256*sbs/sbl,62,sbx,-th*.7,sbs+.5,th*1.4);}if(Ink.raw)Ink.raw(-1);ctx.restore();} // 보스 고유 시트 광선 아래 먹 번짐 한 겹: 색판처럼 뜨지 않고 종이에 스민다
          ctx.drawImage(sheet.img,bm[0],bm[1],bm[2],bm[3],0,-th/2,reach,th);ctx.restore();
        }else{ctx.globalAlpha=.9*k*un;ctx.strokeStyle=color;ctx.lineWidth=l.width*k*pulse;ctx.stroke();}
        if(l.floor){ctx.globalCompositeOperation='lighter';for(var e=0;e<2;e++){var ex=e?W-l.width*.9:l.width*.9;ctx.globalAlpha=.8*k;ctx.fillStyle=color;ctx.beginPath();ctx.arc(ex,ly,l.width*.9,0,TAU);ctx.fill();ctx.globalAlpha=k;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(ex,ly,l.width*.4,0,TAU);ctx.fill();}} // 바닥 줄은 양 끝 발사점에서 뻗는다
        if(l.role&&l.age-l.warn<6){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-(l.age-l.warn)/6)*.55;ctx.strokeStyle='#ffffff';ctx.lineWidth=l.width*1.25;ctx.stroke();} // 사다리·스위퍼가 켜지는 순간 6틱 섬광: 어느 칸이 방금 켜졌는지 읽힌다
        if(!dotBeam){        ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k*un*(paleOf(color)?PALE_CORE:BEAM_CORE);ctx.strokeStyle='#ffffff';ctx.lineWidth=l.width*(sheet?.34:.46)*k;ctx.stroke();} // 흰·금 광선은 심지도 낮춘다(심사 6.46: 금빛 광선이 여전히 가장 밝다)
      }
    }
    ctx.restore();
  }
  /* 보스 문양 레이저·외곽 지그재그. figurePhase를 판정과 공유한다. 형태는 항상 보존하고, 꺼짐은 옅게, 충전은 점차 짙게, 켜짐은 굵게 그린다. */
  // 문양 레이저는 보스 뒤 층에, 회색 쪽으로 한 단계 눌러 그린다(심사 11-14: 문양·탄·보스가 같은 색으로 겹쳐 보스가 묻힘)
  var SIGIL_MUTE='#4a4f62',SIGIL_LIVE=.85,SIGIL_EDGE='#0a0812',SIGIL_UNDER=2.4,SIGIL_UNDER_ALPHA=.68,SIGIL_TOP_FADE=190,SIGIL_NODE=8,SIGIL_INNER=1.6,SIGIL_BLOOM=3.4,LASER_UNDER_SIGIL=.35,SIGIL_COOL='#38c4ff',SIGIL_IGNITE=10,SIGIL_CORE=.8,SIGIL_HUSH=140,SIGIL_EDGE_W=60,SIGIL_HUD_Y=110,SIGIL_FLOW=.4,SIGIL_SAFE_CORE=.75,SIGIL_VIOLET='#8a5cff',SIGIL_FILL=.12,SIGIL_KNOT=.5,SIGIL_RING_GLOW=.85,SIGIL_DECOR_LIVE=.4,SIGIL_RIM_W=2.4,SIGIL_CORE_EDGE=.5;
  function sigilHue(c){var n=parseInt(c.slice(1,7),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2,h=0;if(d){h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;}var sat=d?d/(1-Math.abs(2*l-1)):0;h=(h+(h>=60&&h<180?-45:h>=180&&h<240?40:-40)+360)%360;var f=function(k){var q=(k+h/30)%12;return Math.round(255*(l-sat*Math.min(l,1-l)*Math.max(-1,Math.min(q-3,9-q,1))));};return '#'+[f(0),f(8),f(4)].map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');} // 큰 육망성은 보스 탄과 같은 빛이면 탄에 묻힌다(심사 9차 6.60: 초록·빨강 보스): 색상을 비튼다(초록→라임: 청록은 영웅 색과 겹쳤다(14차), 빨강→자홍)
  function sigilFade(c){var g=ctx.createLinearGradient(0,0,0,SIGIL_TOP_FADE);g.addColorStop(0,c+'00');g.addColorStop(.3,c+'14');g.addColorStop(1,c);return g;} // 위쪽 HUD 띠로 갈수록 투명(심지·흐르는 빛·밑테까지 모두, 심사 6.47: PC에서 심지가 HP 바까지 밝았다)
  /* 큰 육망성의 마법진 틀(7전문가 1차 5.81: 철사 도형처럼 보인다). 꼭짓점을 잇는 바깥 원과 안쪽 육각형을 감싸는 안쪽 원에 룬 고리 그림을 얹고,
     꼭짓점마다 마디를 단다. 틀은 그림일 뿐 맞지 않는다: 판정은 육망성 선뿐이라 틀은 옅게, 선보다 아래에 그린다. */
  function drawSigilFrame(f,segs,color,k,live){
    var ink=mix(color,'#ffffff',.25),key='sig'+ink,rings=runeRings[key];
    if(!rings)rings=runeRings[key]=[buildRuneRing(153,9,5,ink),buildRuneRing(114,12,6,ink)];
    var radii=[f.r,f.r/Math.sqrt(3)],base=[153,114],q;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(q=0;q<2;q++){var img=rings[q],sc=radii[q]/base[q],half=img.width/scale/2;
      ctx.save();ctx.translate(f.cx,f.cy);ctx.rotate(-f.turn*(q?1.5:.5)+q);ctx.scale(sc,sc);ctx.globalAlpha=(live?.38:.25)*k*(q?SIGIL_INNER:1)*(live?SIGIL_DECOR_LIVE:1);ctx.drawImage(img,-half,-half,half*2,half*2);ctx.restore();} // 켜지면 룬 고리는 물러난다: 판정 있는 굵은 원과 장식 호가 겹쳐 헷갈렸다(원 심사 1차 6.83)
    ctx.globalCompositeOperation='source-over';
    for(q=0;q<segs.length;q++){var x=segs[q][0],y=segs[q][1],hud=Math.max(0,Math.min(1,(y-SIGIL_HUD_Y*.5)/(SIGIL_HUD_Y*.5))); // 위쪽 HUD 띠(HP 바·스펠명)에 걸린 마디는 지운다(심사 12차)
      if(!hud)continue;
      ctx.globalAlpha=.8*k*hud;ctx.fillStyle=SIGIL_EDGE;ctx.beginPath();ctx.arc(x,y,SIGIL_NODE+2.5,0,TAU);ctx.fill();
      ctx.globalAlpha=k*hud;ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,SIGIL_NODE,0,TAU);ctx.stroke();
      if(live){ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,2,0,TAU);ctx.fill();}}
    var a0=Math.atan2(segs[0][1]-f.cy,segs[0][0]-f.cx)+Math.PI/6,ri=f.r/Math.sqrt(3); // 안쪽 육각형 꼭짓점: 바깥 꼭짓점이 화면 밖에 있어도 이 마디는 보인다
    ctx.beginPath();for(q=0;q<6;q++){var hx=f.cx+Math.cos(a0+q*Math.PI/3)*ri,hy=f.cy+Math.sin(a0+q*Math.PI/3)*ri;if(q)ctx.lineTo(hx,hy);else ctx.moveTo(hx,hy);}ctx.closePath();ctx.globalAlpha=SIGIL_FILL*k;ctx.fillStyle=color;ctx.fill();ctx.setLineDash([1,7]);ctx.lineCap='round';ctx.globalAlpha=.4*k;ctx.strokeStyle=ink;ctx.lineWidth=2.2;ctx.stroke();ctx.setLineDash([]); // 구슬 점 테두리: 장식이라 판정선(실선)·예고(긴 점선)와 구분(심사 14차) // 안쪽 육각형을 옅게 채워 잘린 별도 한 도형으로 읽히게(심사 11차)
    for(q=0;q<6;q++){var ix=f.cx+Math.cos(a0+q*Math.PI/3)*ri,iy=f.cy+Math.sin(a0+q*Math.PI/3)*ri;
      ctx.globalAlpha=.7*k;ctx.fillStyle=SIGIL_EDGE;ctx.beginPath();ctx.arc(ix,iy,SIGIL_NODE*.8+2,0,TAU);ctx.fill();
      ctx.globalAlpha=k;ctx.strokeStyle=ink;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(ix,iy,SIGIL_NODE*.8,0,TAU);ctx.stroke();}
    ctx.restore();
  }
  var sigLayer=null;
  /* 10차 심사 6.60: 바깥을 검게 덮으니 무대가 지워지고, 선은 여전히 아래 교차점이 밝고 필드 끝에서 뚝 끊겼다.
     이제 육망성만 따로 그린 판에서 빛을 뺀다: 보스에서 멀수록 선이 옅어지고(R*.5→R에서 절반), 필드 좌우 끝에서는 0으로 사라진다. 배경은 그대로 둔다. 판정과 무관. */
  function maskSigil(f){
    var R=f.r,o=ctx.createRadialGradient(f.cx,f.cy,R*.5,f.cx,f.cy,R);o.addColorStop(0,'rgba(0,0,0,1)');o.addColorStop(.18,'rgba(0,0,0,.6)');o.addColorStop(.9,'rgba(0,0,0,.45)');o.addColorStop(1,'rgba(0,0,0,'+SIGIL_RING_GLOW+')'); // 꼭짓점 원(판정)은 진하게: 사용자 18:42 "진하게 나오면서" // 아래 X 교차점(안쪽 육각형 꼭짓점, 약 .58R)부터 옅어진다
    ctx.save();ctx.setLineDash([]);ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.fillStyle=o;ctx.fillRect(0,0,W,H);
    var e=ctx.createLinearGradient(0,0,W,0),t=SIGIL_EDGE_W/W;e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(t,'rgba(0,0,0,1)');e.addColorStop(1-t,'rgba(0,0,0,1)');e.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=e;ctx.fillRect(0,0,W,H);
    var sg=Arcade.figureSegments(f);if(sg.length){var a0=Math.atan2(sg[0][1]-f.cy,sg[0][0]-f.cx)+Math.PI/6,ri=R/Math.sqrt(3);ctx.globalCompositeOperation='destination-out'; // 두 삼각형이 엇갈리는 매듭(안쪽 육각형 꼭짓점)의 번짐을 덜어 낸다: 아래 X 교차점이 보스보다 밝았다(심사 13차)
      for(var q=0;q<6;q++){var kx=f.cx+Math.cos(a0+q*Math.PI/3)*ri,ky=f.cy+Math.sin(a0+q*Math.PI/3)*ri,kg=ctx.createRadialGradient(kx,ky,0,kx,ky,46);kg.addColorStop(0,'rgba(0,0,0,'+SIGIL_KNOT+')');kg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=kg;ctx.fillRect(kx-46,ky-46,92,92);}}
    ctx.restore();
  }
  var Hazards=global.HapilInkHazards;function hazardBrush(){return Hazards&&brushOn()?Hazards:null;} // 솟는 그림·포탄·큰 무기·지형의 붓 판
  function brushOn(){return !!(Ink&&Brush&&Brush.ready());} // 붓 그림을 받았는가. 아니면 예전 선 그림으로 그린다
  /* 붓 판(12-24): 큰 육망성과 꼭짓점 고리, 가장자리 지그재그를 붓 획으로 그린다. 선분과 굵기는 엔진 판정 그대로다.
     예고는 사용자가 고른 인주색 가는 끊긴 선(11-18)이고, 그 위를 이어진 획이 끝까지 긋는 순간 켜진다. 꺼진 동안은 마른 자국만 남아 지나가도 된다는 것을 알린다. */
  function figureInk(f,segs,phase,phaseTick,seed){
    var w=f.width,ring=f.ring||0,n=segs.length-ring,over=f.age-f.warn-f.active,k=over>0?Math.max(0,1-over/Arcade.BEAM_FADE):1,big=compact?1.25:1,j,g,t,x,y;
    var cycle=Arcade.FIGURE_ON_TICKS+Arcade.FIGURE_OFF_TICKS,a0=n?Math.atan2(segs[0][1]-f.cy,segs[0][0]-f.cx):0;
    function seen(q){return Math.max(q[0],q[2])>-20&&Math.min(q[0],q[2])<W+20&&Math.max(q[1],q[3])>-20&&Math.min(q[1],q[3])<H+20;}
    ctx.save();ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;if(Ink.raw)Ink.raw(1);
    if(phase==='off'){
      for(j=0;j<n;j++)if(seen(segs[j]))Brush.seg(ctx,segs[j][0],segs[j][1],segs[j][2],segs[j][3],w*.42,{broken:true,alpha:.2,under:0,seed:seed+j});
      for(j=0;j<ring;j+=2){g=segs[n+j];if(seen(g))Brush.seg(ctx,g[0],g[1],g[2],g[3],w*.42,{alpha:.2,under:0,seed:j});}
    }else if(phase==='warn'||phase==='charge'){
      t=phase==='charge'?(phaseTick-cycle+Arcade.FIGURE_CHARGE_TICKS)/Arcade.FIGURE_CHARGE_TICKS:f.age/f.warn;
      for(j=0;j<n;j++){g=segs[j];if(!seen(g))continue;Brush.seg(ctx,g[0],g[1],g[2],g[3],1.9*big,{tone:'red',broken:true,alpha:.66,under:.5,seed:seed+j});
        Brush.seg(ctx,g[0],g[1],g[0]+(g[2]-g[0])*t,g[1]+(g[3]-g[1])*t,(2+w*.3*t)*big,{tone:'red',alpha:.55+.4*t,under:.5,seed:seed+j});}
      for(j=0;j+1<ring;j+=2){g=segs[n+j];var h=segs[n+j+1],lit=j/ring<=t;x=lit?h[2]:h[0];y=lit?h[3]:h[1];if(seen([g[0],g[1],x,y]))Brush.seg(ctx,g[0],g[1],x,y,(lit?2+w*.3*t:1.7)*big,{tone:'red',alpha:lit?.55+.4*t:.5,under:.5,seed:j});}
    }else{
      var grow=over>0?1:Math.min(1,(phaseTick+1)/5),wide=w*1.1*(.35+.65*k);
      if(ring){Brush.sweep(ctx,f.cx,f.cy,f.r,wide+3.4,a0,a0+TAU,{tone:'paper',alpha:.75*k,dry:0});Brush.sweep(ctx,f.cx,f.cy,f.r,wide,a0,a0+TAU,{alpha:k,seed:seed+1,dry:30});}
      for(j=0;j<n;j++){g=segs[j];if(!seen(g))continue;x=g[0]+(g[2]-g[0])*grow;y=g[1]+(g[3]-g[1])*grow;Brush.seg(ctx,g[0],g[1],x,y,wide,{alpha:k,under:.85,seed:seed+j,one:n<8});
        if(!lite&&over<=0){var len=Math.hypot(g[2]-g[0],g[3]-g[1])||1,ux=(g[2]-g[0])/len,uy=(g[3]-g[1])/len,at=(visual*190+j*137)%(len+90)-90,b0=Math.max(0,at),b1=Math.min(len*grow,at+90);if(b1-b0>12)Brush.seg(ctx,g[0]+ux*b0,g[1]+uy*b0,g[0]+ux*b1,g[1]+uy*b1,w*.24,{tone:'paper',under:0,alpha:.6,seed:j});}} // 획을 따라 흐르는 마른 결: 켜져 있음을 움직임으로 알린다
      for(j=0;j<n;j++){g=segs[j];if(g[0]>-9&&g[0]<W+9&&g[1]>-9&&g[1]<H+9)Brush.disc(ctx,g[0],g[1],wide*.78,{alpha:k,seed:j,spin:j});} // 획이 꺾이는 자리는 붓을 눌러 먹이 고인다
    }
    if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  /* 한자 고리의 붓 판(12-24): 띠가 둥근 관처럼 보이던 것을 평붓 한 획으로. 예고 동안 옅은 먹이 호를 따라 차오르고 다 차면 켜진다.
     글자(보스마다 다른 한문)는 짙은 획 위에 한지빛으로 뜬다. 띠 폭·틈·글자 자리는 예전과 같다. */
  function runesInk(s,f){
    var phase=Arcade.figurePhase(f,s.tick),warn=phase==='warn'||phase==='charge',cycle=Arcade.FIGURE_ON_TICKS+Arcade.FIGURE_OFF_TICKS,phaseTick=s.tick%cycle;
    var t=phase==='charge'?(phaseTick-cycle+Arcade.FIGURE_CHARGE_TICKS)/Arcade.FIGURE_CHARGE_TICKS:Math.min(1,f.age/f.warn),over=f.age-f.warn-f.active,k=over>0?Math.max(0,1-over/Arcade.BEAM_FADE):1,w=f.width;
    var g0=Arcade.RUNE_GROW||.62,grow=(f.fit||1)*(g0+(1-g0)*(f.grow===undefined?1:f.grow)),cx=finite(f.cx,W/2),cy=finite(f.cy,120),text=verseOf(s.boss.actor),i,j;
    ctx.save();ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.lineCap='butt';if(Ink.raw)Ink.raw(1);
    for(i=0;i<f.rings.length;i++){
      var q=f.rings[i],R=q.r*grow,rot=f.turn*q.dir+q.phase,deep=q.r>=180?1:q.r>=118?.86:.72; // 바깥 겹이 짙고 안쪽일수록 옅게(보스가 묻히지 않게)
      for(j=0;j<q.n;j++){
        var a0=rot+TAU*j/q.n+q.gap/2,a1=rot+TAU*(j+1)/q.n-q.gap/2,from=q.dir>0?a0:a1,to=q.dir>0?a1:a0;
        if(warn){
          Brush.sweep(ctx,cx,cy,R,w,from,to,{alpha:.09,seed:j,dry:0});Brush.sweep(ctx,cx,cy,R,w*.94,from,from+(to-from)*t,{alpha:.2+.16*t,seed:i+j});
          ctx.globalAlpha=(.5+.45*t)*(q.r<100?.6:1);ctx.setLineDash([9,6]);[-w/2,w/2].forEach(function(o){ctx.beginPath();ctx.arc(cx,cy,Math.max(0,R+o),a0,a1);Brush.stroke(ctx,'red',1.9+1.1*t);});ctx.setLineDash([]);ctx.globalAlpha=1;
          continue;
        }
        var off=phase==='off',lit=!off&&over<=0&&phaseTick<14?1-phaseTick/14:0,al=off?.15:k*deep;
        if(!off)Brush.sweep(ctx,cx,cy,R,w+4,from,to,{tone:'paper',alpha:.75*al,seed:i+j});
        Brush.sweep(ctx,cx,cy,R,w*(1+.12*lit),from,to,{alpha:al,seed:i+j});
        if(q.r<100)continue; // 가장 안쪽 겹은 글자 없이 띠만(보스 몸 위에 글자가 겹쳤다)
        var size=w*.8,step=size*1.18/R,mid=(a0+a1)/2,line=text,n;if(step*line.length>a1-a0-.08)line=j%2?text.slice(text.length>>1):text.slice(0,text.length>>1);
        n=line.length;if(step*n>a1-a0-.08)step=(a1-a0-.08)/n;
        ctx.globalAlpha=off?.22:Math.min(1,k*(.86+.14*deep));ctx.fillStyle=off?'#1d1a20':'#fff3dc';ctx.font='bold '+size.toFixed(1)+'px '+RUNE_FONT;ctx.textAlign='center';ctx.textBaseline='middle';
        for(var c=0;c<n;c++){var u=mid+(c-(n-1)/2)*step*(Math.sin(mid)>0?-1:1),x=cx+Math.cos(u)*R,y=cy+Math.sin(u)*R;if(y<78||x<-10||x>W+10)continue;ctx.fillText(line.charAt(c),x,y+1);}
        ctx.globalAlpha=1;
      }
    }
    if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  function runesBeyond(s,f){ // 판 위아래로 넘어간 고리는 여백에도 이어진다: 글자 중간에서 일자로 잘렸다(1-1 10차 심사)
    if(!aroundOn||!brushOn())return;var R=f.width,cy=finite(f.cy,120);f.rings.forEach(function(q){R=Math.max(R,q.r*(f.fit||1)+f.width);});if(cy+R>H-EDGE_LOW||cy-R<EDGE_TOP)aroundOver.push([null,1,function(){runesInk(s,f);}]);
  }
  /* 한자문 고리 공격: 엔진의 고리(틈 있는 호들)를 굵은 띠로, 띠 안에 보스의 한문 주문을 쓴다.
     심사(11-15, 5.8점): 예고가 켜진 띠보다 짙어 보였다 → 예고는 점선 윤곽만, 켜지면 띠를 짙게 채우고 글자는 바탕색으로 뒤집어(탁본처럼) 쓴다.
     글자는 호마다 한 번, 화면 기준 똑바로 세워 쓴다(아래쪽 호에서 뒤집히지 않게). 틈 양끝은 붓을 뗀 먹 맺힘으로 문을 표시. 위쪽 표시(HUD) 자리에는 글자를 쓰지 않는다.
     판정 선분은 Arcade.figureSegments와 같은 호다(띠 폭 = f.width, 판정은 그 62%). 수묵화풍에서 밝은 색은 먹으로, 어두운 색은 한지로 바뀐다. */
  function drawRunes(s,f){
    if(brushOn()){runesInk(s,f);return;}
    var phase=Arcade.figurePhase(f,s.tick),warn=phase==='warn'||phase==='charge',cycle=Arcade.FIGURE_ON_TICKS+Arcade.FIGURE_OFF_TICKS,phaseTick=s.tick%cycle;
    var charge=phase==='charge'?(phaseTick-cycle+Arcade.FIGURE_CHARGE_TICKS)/Arcade.FIGURE_CHARGE_TICKS:Math.min(1,f.age/f.warn);
    var color='#f1f1f1',letter='#0c0a08',over=f.age-f.warn-f.active,k=phase==='off'?.16:over>0?Math.max(0,1-over/Arcade.BEAM_FADE):1,band=f.width;
    var g0=Arcade.RUNE_GROW||.62,grow=(f.fit||1)*(g0+(1-g0)*(f.grow===undefined?1:f.grow)),cx=finite(f.cx,W/2),cy=finite(f.cy,120),text=verseOf(s.boss.actor),i,j,q,R,rot;
    var main=ctx,layer=null;if(canvas.width&&canvas.height){if(!runeLayer)runeLayer=document.createElement('canvas');if(runeLayer.width!==canvas.width||runeLayer.height!==canvas.height){runeLayer.width=canvas.width;runeLayer.height=canvas.height;}
      layer=runeLayer.getContext('2d');layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,runeLayer.width,runeLayer.height);layer.setTransform(main.getTransform());ctx=layer;} // 따로 그려 위쪽 표시(HUD) 경계에서 먹이 옅어지며 사라지게 한다
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineCap='butt';
    /* 결계 안과 틈은 칠하지 않는다: 배경이 그대로 보이고 고리 띠와 한자만 그 위에 얹힌다(사용자 11-16) */
    for(i=0;i<f.rings.length;i++){q=f.rings[i];R=q.r*grow;rot=f.turn*q.dir+q.phase;var layerK=q.r>=180?1:q.r>=118?.85:.7,outer=q.r>=180; // 바깥 겹이 짙고 안쪽일수록 옅게(보스가 묻히지 않게)
      // 꺼진 틈에도 고리와 한자를 통째로 옅게 남긴다. 회피 통로를 만들려고 띠 일부를 지우지 않는다.
      for(j=0;j<q.n;j++){var a0=rot+TAU*j/q.n+q.gap/2,a1=rot+TAU*(j+1)/q.n-q.gap/2;
        if(warn){var wg=charge;var last=phase==='charge'?charge:Math.max(0,(f.age-f.warn+18)/18);ctx.globalAlpha=.12+.14*wg+.22*last;ctx.strokeStyle=color;ctx.lineWidth=band;ctx.beginPath();ctx.arc(cx,cy,R,a0,a1);ctx.stroke(); // 곧 짙어질 자리를 옅은 담묵 면으로
          var blink=phase==='warn'&&f.age>f.warn-36?.7+.3*Math.sin(f.age*(.4+.5*(f.age-f.warn+36)/36)):1;ctx.globalAlpha=Math.min(1,(.42+.5*wg)*blink)*(q.r<100?.6:1);if(Ink&&Ink.raw)Ink.raw(1);try{ctx.strokeStyle=VERMILION;ctx.lineWidth=2+.9*wg;ctx.setLineDash([5,5]);[-band/2,band/2].forEach(function(o){ctx.beginPath();ctx.arc(cx,cy,Math.max(0,R+o),a0,a1);ctx.stroke();});ctx.setLineDash([]);}finally{if(Ink&&Ink.raw)Ink.raw(-1);} // 예고 윤곽은 인주색(경고, 사용자 규칙: 플레이어를 돕는 순간) // 점선 윤곽이 1초 동안 짙어진다
          continue;} // 틈 자리 원 표시는 뺐다: 네 겹이면 열두 개가 탄처럼 보였다(심사 11-16) // 틈 자리 매듭을 먼저 찍는다
        var lit=phase==='on'&&phaseTick<16?.5*(1-phaseTick/16):0;
        ctx.globalAlpha=Math.min(1,k*((outer?.64:.56)+.2*lit)*layerK);ctx.strokeStyle=color;ctx.lineWidth=band*(1+.3*lit);ctx.beginPath();ctx.arc(cx,cy,R,a0,a1);ctx.stroke(); // 짙은 띠(켜지는 순간 한 번 번진다)
        ctx.globalAlpha=Math.min(1,k*(.95+.5*lit));ctx.lineWidth=(outer?3.4:3)+2*lit;ctx.strokeStyle='#f8f8f8';var lw0=ctx.lineWidth,ea=ctx.globalAlpha;[-band/2,band/2].forEach(function(o,z){for(var m=0;m<8;m++){var p0=a0+(a1-a0)*m/8,p1=a0+(a1-a0)*(m+1)/8,pr=Math.sin(Math.PI*(m+.5)/8);ctx.lineWidth=lw0*(.45+.95*pr)*(z?.6:1.3);ctx.globalAlpha=ea*(.55+.45*pr)*(z?.65:1);ctx.beginPath();ctx.arc(cx,cy,Math.max(0,R+o),p0,p1+.004);ctx.stroke();}});ctx.lineWidth=lw0;ctx.globalAlpha=ea; // 붓 압력: 획 가운데는 굵고 짙게, 틈 쪽 끝은 가늘고 마르게(심사: 관처럼 균일했다) // 갈필 테
        ctx.globalAlpha=k*.3;ctx.lineWidth=1;ctx.strokeStyle=letter;[-.22,.05,.28].forEach(function(o,z){ctx.beginPath();ctx.arc(cx,cy,R+band*o,a0+.04*(z+1),a1-.05*(3-z));ctx.stroke();}); // 갈필 비백 줄
        ctx.globalAlpha=k*.6*layerK;ctx.fillStyle='#f8f8f8';[a0,a1].forEach(function(a,z){var ex=cx+Math.cos(a)*R,ey=cy+Math.sin(a)*R;ctx.beginPath();ctx.ellipse(ex,ey,band*.62,band*.46,a+(z?.5:-.5),0,TAU);ctx.fill();ctx.beginPath();ctx.arc(ex+Math.cos(a+(z?-1:1)*1.6)*band*.4,ey+Math.sin(a+(z?-1:1)*1.6)*band*.4,band*.2,0,TAU);ctx.fill();}); // 틈 양끝 붓을 눌러 뗀 먹 덩이
        if(q.r<100)continue; // 가장 안쪽 겹은 글자 없이 띠만(보스 몸 위에 글자가 겹쳤다)
        var size=band*.8,step=size*1.18/R,mid=(a0+a1)/2,line=text,n;if(step*line.length>a1-a0-.08)line=j%2?text.slice(text.length>>1):text.slice(0,text.length>>1); // 작은 안쪽 고리는 구절을 반씩 나눠 쓴다(11-16 네 겹)
        n=line.length;if(step*n>a1-a0-.08)step=(a1-a0-.08)/n;
        ctx.globalAlpha=outer?k:k*.7;ctx.fillStyle=letter;ctx.font='bold '+size.toFixed(1)+'px '+RUNE_FONT;ctx.textAlign='center';ctx.textBaseline='middle';
        for(var c=0;c<n;c++){var u=mid+(c-(n-1)/2)*step*(Math.sin(mid)>0?-1:1),x=cx+Math.cos(u)*R,y=cy+Math.sin(u)*R;if(y<78||x<-10||x>W+10)continue;ctx.fillText(line.charAt(c),x,y+1);}}}
    ctx.restore();ctx.globalAlpha=1;
    if(layer){ctx.save();ctx.globalCompositeOperation='destination-out';var fade=ctx.createLinearGradient(0,52,0,84);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fade;ctx.fillRect(-60,-60,W+120,144);ctx.restore();
      ctx=main;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(runeLayer,0,0);ctx.restore();}
  }
  var runeLayer=null;
  function drawFigures(s,sigils){
    var list=s.figures;if(!list||!list.length)return;
    var brushed=brushOn(),keep=null,f0=null,q0,safe=null;if(sigils&&!brushed){for(q0=0;q0<list.length;q0++)if(list[q0].sigil){f0=list[q0];break;}
      if(f0&&canvas.width&&canvas.height){if(!sigLayer)sigLayer=document.createElement('canvas');if(sigLayer.width!==canvas.width||sigLayer.height!==canvas.height){sigLayer.width=canvas.width;sigLayer.height=canvas.height;}
        var lc=sigLayer.getContext('2d');lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,sigLayer.width,sigLayer.height);lc.setTransform(ctx.getTransform());keep=ctx;ctx=lc;}}
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(var i=0;i<list.length;i++){
      var f=list[i];if(f.kind==='runes'){if(!sigils){drawRunes(s,f);runesBeyond(s,f);}continue;}if(!!f.sigil!==!!sigils)continue;ctx.globalAlpha=1;var fa=f.sigil?SIGIL_ALPHA:1;var color=COLORS[f.color]||'#ffffff',segs=Arcade.figureSegments(f),j;if(f.sigil)color=mix(color,SIGIL_MUTE,.32);
      var cool=false;if(f.sigil){color=bossTint(s)||COLORS[f.color]||'#ffffff';cool=paleOf(color);var c0=color,n0=parseInt(c0.slice(1,7),16),ba=s.boss&&s.boss.present&&Arcade.ACTORS[s.boss.actor],grey=Math.max(n0>>16&255,n0>>8&255,n0&255)-Math.min(n0>>16&255,n0>>8&255,n0&255)<60||!!(ba&&(ba.c2===0||ba.c2===2));if(cool)color=grey?mix(c0,SIGIL_VIOLET,.97):mix(color,SIGIL_COOL,.92);else color=sigilHue(color);} // 흰 보스와 붉은·보라 보조색 금빛 보스(루시퍼 등)는 보랏빛, 나머지 금빛 보스는 얼음빛: 셋이 같은 청록으로 모였다(심사 11차) // 보스 고유색(심사 6.13). 금빛·흰빛 보스는 탄도 같은 빛이라 차가운 백청으로 비튼다(심사 6.36)
      var phase=Arcade.figurePhase(f,s.tick),cycle=Arcade.FIGURE_ON_TICKS+Arcade.FIGURE_OFF_TICKS,phaseTick=s.tick%cycle,charging=phase==='charge';
      if(brushed){figureInk(f,segs,phase,phaseTick,i);continue;}
      if(f.sigil)drawSigilFrame(f,segs.slice(0,segs.length-(f.ring||0)),color,phase==='off'?.18:phase==='on'?1:.5,phase==='on');
      ctx.beginPath();for(j=0;j<segs.length;j++){var g=segs[j];ctx.moveTo(g[0],g[1]);ctx.lineTo(g[2],g[3]);}
      if(phase==='off'){
        ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.16;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.5,f.width*.45);ctx.stroke();
        if(f.sigil&&keep)safe={segs:segs,color:color,k:.22,cool:cool};
      }else if(phase==='warn'||charging){
        var t=charging?(phaseTick-cycle+Arcade.FIGURE_CHARGE_TICKS)/Arcade.FIGURE_CHARGE_TICKS:f.age/f.warn,blink=t;
        ctx.setLineDash(f.sigil?[18,9]:[]);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fa*(WARN_RED?.22+.26*t:.12+.18*t);ctx.strokeStyle=WARN_RED?'#c9406e':color;ctx.lineWidth=f.sigil?Math.max(f.width*(compact?.42+.5*t:.3+.45*t),compact?4.5:3):f.width*(.3+.7*t);ctx.stroke(); // 휴대폰은 화면이 작아 같은 굵기가 더 가늘게 보인다(사용자 11-18 PR 117 지적): 예고선을 1.5배 굵게 // 육망성 예고는 끊긴 가는 선: 켜진 먹 선(판정)과 달리 '예고'로 읽힌다(11-18 심사). 색은 인주색 예고 규칙(11-15) 유지
        ctx.globalAlpha=fa*(.4+.5*blink);ctx.strokeStyle='#ffffff';ctx.lineWidth=f.sigil&&compact?1.6:1;ctx.setLineDash([6,6]);ctx.stroke();
      }else{
        var over=f.age-f.warn-f.active,k=over>0?Math.max(0,1-over/Arcade.BEAM_FADE):Math.min(1,(phaseTick+1)/4),pulse=1+Math.sin(visual*6+i)*.025;
        var top=null;if(f.sigil){fa=SIGIL_LIVE;ctx.setLineDash([]);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=SIGIL_UNDER_ALPHA*k;ctx.strokeStyle=sigilFade(SIGIL_EDGE);ctx.lineWidth=f.width*SIGIL_UNDER*k;ctx.stroke();
          top=sigilFade(color);
          if(!lite){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.1*k;ctx.strokeStyle=top;ctx.lineWidth=f.width*SIGIL_BLOOM*k;ctx.stroke();}
          if(cool){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.5*k;ctx.strokeStyle=sigilFade(mix(bossTint(s)||color,'#000000',.2));ctx.lineWidth=f.width*SIGIL_RIM_W*k;ctx.stroke();}} // 금빛 보스의 백청 선에 보스 색 테: 따로 노는 시스템 광선처럼 보였다(심사 9차) // 켜진 큰 육망성: 닿으면 맞는 선이라 또렷하게, 밑에 짙은 테
        ctx.setLineDash([]);ctx.globalCompositeOperation='lighter';
        if(!lite){ctx.globalAlpha=fa*(.16*k);ctx.strokeStyle=color;ctx.lineWidth=f.width*1.6*k*pulse;ctx.stroke();} // 글로우를 줄여 레이저는 '벽', 탄은 '위협'으로 읽히게
        ctx.globalAlpha=fa*(.9*k);ctx.strokeStyle=top||color;ctx.lineWidth=f.width*k*pulse;ctx.stroke();
        ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fa*k*(top?SIGIL_CORE:1);ctx.strokeStyle=top?sigilFade(mix(color,'#ffffff',cool?.45:.85)):'#ffffff';ctx.lineWidth=f.width*(top?.55:.42)*k;ctx.stroke();
        if(top&&keep)safe={segs:segs,color:color,k:k,cool:cool};
        if(top&&phase==='on'&&phaseTick<SIGIL_IGNITE){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.14*(1-phaseTick/SIGIL_IGNITE);ctx.strokeStyle=sigilFade('#ffffff');ctx.lineWidth=f.width*2.2;ctx.stroke();} // 재점등은 약한 강조만: 빠른 화면 점멸 없이 켜진 선을 알린다
        if(f.sigil){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=SIGIL_FLOW*k;ctx.strokeStyle=sigilFade(mix(color,'#ffffff',.6));ctx.lineWidth=f.width*.7*k;ctx.setLineDash([46,150]);ctx.lineDashOffset=-visual*150;ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;} // 선을 따라 흐르는 빛: 켜진 선(맞는 선)임을 움직임으로 알린다
      }
    }
    if(keep){maskSigil(f0);ctx.restore();ctx=keep;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(sigLayer,0,0);ctx.restore();ctx.save();
      if(safe){ctx.lineCap='round';ctx.beginPath();for(q0=0;q0<safe.segs.length;q0++){var sg=safe.segs[q0];ctx.moveTo(sg[0],sg[1]);ctx.lineTo(sg[2],sg[3]);}ctx.globalCompositeOperation='source-over';ctx.strokeStyle=sigilFade(mix(safe.color,'#ffffff',safe.cool?.4:.6));ctx.lineWidth=f0.width*.3*safe.k;
        for(q0=0;q0<3;q0++){ctx.save();ctx.beginPath();if(q0===1)ctx.rect(24,0,W-48,H);else ctx.rect(q0?W-24:0,0,24,H);ctx.clip();ctx.beginPath();for(var z=0;z<safe.segs.length;z++){var sz=safe.segs[z];ctx.moveTo(sz[0],sz[1]);ctx.lineTo(sz[2],sz[3]);}ctx.globalAlpha=SIGIL_SAFE_CORE*safe.k*(q0===1?1:SIGIL_CORE_EDGE);ctx.stroke();ctx.restore();}}} // 필드 끝 24px에서는 심지도 절반으로: 테두리에 부딪혀 잘린 듯 보였다(심사 13차). 사라지지는 않는다 // 맞는 심지는 가리지 않는다: 번짐만 옅어지고 판정선은 어디서나 보인다(심사 11차: 흐린 끝에서 맞을 수 있다)
    if(sigils)hushSigil(s);
    ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.setLineDash([]);
  }
  /* 켜진 큰 육망성 위에 보스 둘레를 어둡게 덮는다(필드 끝 처리는 10차부터 maskSigil이 선 자체에서 한다)(7전문가 4차 6.43: 선이 보스보다 먼저 보이고, 화면 끝에서 뚝 잘린다).
     보스·탄·영웅보다 먼저 그리므로 그것들은 어두워지지 않는다. 판정과 무관. */
  function hushSigil(s){
    if(brushOn())return; // 붓 획은 보스 둘레를 지나지 않아 어둡게 누를 일이 없다
    var f=null;for(var i=0;i<s.figures.length;i++){var g=s.figures[i];if(g.sigil&&Arcade.figurePhase(g,s.tick)==='on'){f=g;break;}}if(!f)return;
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    var pool=mix(bossTint(s)||'#06040c','#06040c',.82),r=ctx.createRadialGradient(f.cx,f.cy,0,f.cx,f.cy,SIGIL_HUSH);r.addColorStop(0,pool+'b3');r.addColorStop(.6,pool+'66');r.addColorStop(1,pool+'00'); // 웅덩이에 보스 색을 살짝: 검은 구멍이 무대를 지웠다(심사 9차)
    ctx.fillStyle=r;ctx.fillRect(f.cx-SIGIL_HUSH,f.cy-SIGIL_HUSH,SIGIL_HUSH*2,SIGIL_HUSH*2);
  }
  // 영웅 탄은 반투명하게 그려 적 탄을 가리지 않는다.
  /* 탄 몰림 가독성(외부 심사 11-20 "탄이 몰리는 화면에서 적탄과 피격점을 먼저 보이게 하세요. 교주의 시계탄과 X자 광선처럼 강한 효과가 겹치는 순간에는 배경 문양과 아군 검기의 농도를 낮추는 편"):
     화면 탄 수·켜진 광선·떠 있는 문양으로 몰림(0~1)을 재고 천천히 따라간다. 몰릴수록 ① 배경·날씨·문양·스펠 문장 위에 바탕색 막을 얇게 덮고(보스·탄·영웅은 그 위에 그린다) ② 아군 검기·번개를 옅게 한다. 적탄·피격점은 건드리지 않는다. */
  var lateNotes=[]; // 몹과 탄 위에 얹는 첫 안내 글
  var crowd=0,CROWD_FROM=50,CROWD_SPAN=90,CROWD_WASH=.56,CROWD_WALL=.36,CROWD_SHOT=.6,ALARM_SHOT=.45;
  function crowdTarget(s){if(!s||(s.stage!=='card'&&s.stage!=='wave'))return 0;var k=Math.max(0,Math.min(1,(s.n-CROWD_FROM)/CROWD_SPAN)),live=0,i;
    for(i=0;i<s.lasers.length;i++){var l=s.lasers[i];if(l.age<l.warn+l.active)live++;}if(live>=2)k=Math.max(k,.75);else if(live)k=Math.max(k,.4);
    if(s.figures&&s.figures.length)k=Math.max(k,.55);if(s.n>=CROWD_FROM&&live)k=Math.min(1,k+.25);return k;}
  /* 적의 예고가 떠 있는 정도(0~1). 예고가 뜨면 필살의 붉은 결과 이름 띠가 한 걸음 물러난다(12-31 4차 심사: 붉은 잔상이 붉은 예고를 덮고, 이름 띠가 첫 예고와 겹쳤다) */
  var alarm=0;
  function alarmed(s){
    var i,q,L;if(!s||(s.stage!=='card'&&s.stage!=='wave'))return false;
    for(i=0,L=s.lasers||[];i<L.length;i++)if(L[i].age<L[i].warn&&!(Rhythm&&L[i].role==='note'))return true;
    for(i=0,L=s.figures||[];i<L.length;i++)if(L[i].age<(L[i].warn||0))return true;
    for(i=0,L=s.risers||[];i<L.length;i++)if(L[i].age<Arcade.RISER_WARN)return true;
    for(i=0,L=(s.cannons||[]).concat(s.weapons||[]);i<L.length;i++)if(L[i].age<=L[i].warn)return true;
    if(s.floor&&s.floor.warns.length||s.swampHands&&s.swampHands.phase==='warn')return true;
    if(s.v44){if((s.v44.marks||[]).length||s.v44.dash&&s.v44.dash.phase==='warn')return true;for(i=0,L=s.v44.zones||[];i<L.length;i++)if(L[i].age<L[i].warn)return true;
      q=s.v44.sig;if(q&&q.phase==='run')for(i=0,L=q.strokes;i<L.length;i++)if(q.age>=L[i].t0&&q.age<L[i].t0+L[i].warn)return true;}
    return bigOpen(s)||(s.floor&&s.floor.pieces.length?'ink':false); // 떨어지는 조각은 먹빛이라 영웅의 붉은 탄을 식힐 까닭이 없다
  }
  function bigOpen(s){var q=Phase2&&Phase2.inspect&&Phase2.active&&Phase2.active(s)?Phase2.inspect(s):null;return !!q&&(q.phase==='telegraph'||q.phase==='active'&&!!Phase2.pieces&&Phase2.pieces(s));} // 움직이는 조각의 공격은 맞기 시작한 뒤에도 앞길에 붉은 예고가 이어진다
  function stepAlarm(s,dt){var on=alarmed(s);alarm+=((on?1:0)-alarm)*Math.min(1,dt*(on?14:5));if(alarm<.01)alarm=0;var sting=hurtRing?.85*Math.max(0,1-(hurtRing.r-8)/82):0;if(HeroFx&&HeroFx.yieldTo)HeroFx.yieldTo(Math.max(alarm,sting),on===true,!sting&&s.tick+50<s.player.invulnerableUntil);} /* 맞은 순간에도 필살의 붉은색이 한 걸음 물러난다: 필살·맞은 얼룩·예고가 한꺼번에 가장 셌다(1-2 28차 심사 세 명) */
  /* 한지빛 막(12-24 1차 심사: 큰 공격마다 양옆 벽화까지 하얗게 바랬다): 탄과 영웅이 다니는 가운데 길은 다 걷고, 벽으로 갈수록 옅다. wall = 벽 쪽에 남기는 비율 */
  var washStrips={};
  var veilNow=0; // 장판이 깔린 동안 바닥을 걷는 한지빛. 풍경과 벽보다 밑이라 여백에서도 같은 차례로 칠한다(aroundScene)
  function fieldWash(alpha,color,wall,under){
    var key=color+wall,c=washStrips[key];
    if(!c){c=washStrips[key]=offscreen(W,8);var g=c.getContext('2d'),gr=g.createLinearGradient(0,0,W,0),e='rgba('+color+','+wall+')';gr.addColorStop(0,e);gr.addColorStop(.1,e);gr.addColorStop(.3,'rgba('+color+',1)');gr.addColorStop(.7,'rgba('+color+',1)');gr.addColorStop(.9,e);gr.addColorStop(1,e);g.fillStyle=gr;g.fillRect(0,0,W,8);}
    var o=offsetX||offsetY?SHAKE_PAD:0;ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha;ctx.drawImage(c,0,0,W,8,-o,-o,W+o*2,H+o*2);ctx.restore();
    if(aroundOn&&!under)aroundOver.push([null,alpha,function(g,y,h){g.drawImage(c,0,0,W,8,-SHAKE_PAD,y,W+SHAKE_PAD*2,h);}]);
  }
  function drawCrowdWash(s){
    if(mode==='playing')stepAlarm(s,Math.min(.05,drawnFor||.016));if(mode==='playing')crowd+=(crowdTarget(s)-crowd)*(crowdTarget(s)>crowd?.12:.05); // 몰릴 때는 빨리, 풀릴 때는 천천히
    if(HeroFx&&HeroFx.setDim)HeroFx.setDim((1-CROWD_SHOT*crowd)*(1-ALARM_SHOT*alarm)); // 붉은 예고 위를 지나는 영웅의 붉은 탄은 물러선다: 같은 색이 겹치면 어디가 맞을 자리인지 안 읽힌다(1-2 14차 심사)
    if(crowd<.02)return;if(Ink&&Ink.raw)Ink.raw(1);fieldWash(CROWD_WASH*crowd,Ink&&Ink.on?Hue&&s.hue&&Hue.mist(s,0)>.6?Hue.mistColor(s,Arcade.STAGES):'242,233,214':'6,6,14',CROWD_WALL);if(Ink&&Ink.raw)Ink.raw(-1);
  }
  function drawShots(s){
    if(HeroFx){HeroFx.shots(ctx,s,visual);return;} // 기억사수 성장 단계별 탄(src/hero-memory-v43.js)
    ctx.globalAlpha=.55*(1-CROWD_SHOT*crowd);ctx.globalCompositeOperation=settings.inkRedShots?'source-over':'lighter'; // 더해 그리되 한 단계 물러서게: 적 탄이 화면의 주인공이다(심사 9차: 주황 샷이 먼저 눈에 들어온다). 타격감은 명중 섬광이 맡는다
    var sprite=settings.inkRedShots?redShotSprite:shotSprite;
    if(settings.inkRedShots&&Ink&&Ink.raw)Ink.raw(1);
    for(var i=0;i<s.sn;i++){
      if(s.shoming[i])ctx.drawImage(sprite,s.sx[i]-3,s.sy[i]-9,6,18); // 유도탄도 주탄과 같은 길쭉한 빛줄기: 둥근 주황 점은 적 탄처럼 읽혔다(심사 7차)
      else ctx.drawImage(sprite,s.sx[i]-4,s.sy[i]-13,8,26);
    }
    if(settings.inkRedShots&&Ink&&Ink.raw)Ink.raw(-1);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  var SKILL_FX_BRIGHT=.4,BEAM_LOW_FADE=.45,BEAM_ROOT=48,PALE_BEAM_DIM=.3,PALE_CORE=.45,BEAM_CORE=.55,BEAM_DIM=.38,HERO_RING_WIDTH=3,BRIGHT_ART_DIM='brightness(.6) contrast(.72)',LITE_ART_DIM=.72,PLAYER_SHADE=46,HERO_RING='#7ff3ff',OUTER_RIM='#1c2236',SIGIL_ALPHA=.55;
  /* 영웅 시트의 한지 테(12-24): 모양만 따낸 여백을 영웅 밑에 깔아 짙은 배경·광선 위에서도 윤곽이 선다. 시트 그림 자체는 그대로 위에 그린다 */
  var heroRims={};
  function heroRim(key){
    if(heroRims[key]!==undefined)return heroRims[key];var img=dots[key];if(!img||!Bullets)return null;
    try{var w=img.naturalWidth,h=img.naturalHeight,c=offscreen(w,h),g=c.getContext('2d',BAKE),d;if(Ink.raw)Ink.raw(1);g.drawImage(img,0,0);if(Ink.raw)Ink.raw(-1);d=g.getImageData(0,0,w,h);Bullets.rim(d.data,w,h,1.9*h/128,3.2*h/128,true);var out=offscreen(w,h);out.getContext('2d').putImageData(d,0,0);heroRims[key]=out;}catch(e){heroRims[key]=null;}
    return heroRims[key];
  }
  var hurtTop=0; // 맞은 뒤 이때까지 영웅이 맨 위에 선다(다치지 않는 동안이라 탄이 영웅을 덮을 까닭이 없다). 붉은 획이 걷히자마자 영웅이 탄 밑으로 사라졌다(12-25 심사)
  /* 판 끝에 붙어도 몸이 잘리지 않게, 끝에서는 그림만 안쪽으로 비켜 선다. 맞는 자리(붉은 점)는 그대로라, 점이 늘 몸 위에 있을 만큼만 비킨다(1-1 7차 심사: 둘이 나는 영웅은 점이 몸 밖에 떨어져 있었다) */
  var NUDGE_MAX=7; // 12 는 점이 몸 밖에 놓였다(1-1 12차 심사 UX)
  function heroNudge(x,room,wide){return x<room?Math.min(NUDGE_MAX,room-x):x>wide-room?Math.max(-NUDGE_MAX,wide-room-x):0;}
  function drawPlayer(s){
    var p=s.player,struck=hurtBeat>0,push=struck?hurtPush():0,blink=!struck&&s.stage!=='bossClear'&&!(s.hue&&s.tick<s.hue.until)&&!(Ink&&HeroFx&&HeroFx.poseBeat&&HeroFx.poseBeat(s,visual))&&s.tick<p.invulnerableUntil&&Math.floor(s.tick/4)%2,seen=heroOpacity;if(struck)heroOpacity=1;if(push){ctx.save();ctx.translate(hurtRing.dx*push,hurtRing.dy*push);} // 맞은 순간에는 영웅이 온전히 보이고 맞은 쪽 반대로 밀린다
    var nudgeX=heroNudge(p.x,s.union?34:22,W),nudgeY=aroundOn?0:Math.min(0,Math.max(-18,602-p.y));if(nudgeX||nudgeY){ctx.save();ctx.translate(nudgeX,nudgeY);}
    if(HeroFx)HeroFx.field(ctx,s,visual,heroOpacity); // 영웅 둘레 시간 둔화(먹 붓끝, 원 고리 없음)
    // 영웅 뒤 어두운 빛무리: 밝은 광선·배경 사이에서도 영웅 자리가 먼저 보인다(심사 6.36). 수묵화풍에서는 잿빛 얼룩이 되어 쓰지 않고 한지 테가 대신한다
    if(!Ink){var sh=ctx.createRadialGradient(p.x,p.y,4,p.x,p.y,PLAYER_SHADE);sh.addColorStop(0,'rgba(6,8,16,.72)');sh.addColorStop(1,'rgba(6,8,16,0)');ctx.globalAlpha=heroOpacity*heroOpacity;ctx.fillStyle=sh;ctx.fillRect(p.x-PLAYER_SHADE,p.y-PLAYER_SHADE,PLAYER_SHADE*2,PLAYER_SHADE*2);}
    ctx.globalAlpha=(blink?(Ink?.95:.35):.95)*heroOpacity;
    var activeHero=s.union?'seoha-b':s.hero,offset=s.union?Arcade.UNION_OFFSET:0;
    if(blink&&Ink){heroHalo(isSeoha(activeHero)?'hero-'+activeHero:'gunner',p.x-(isSeoha(activeHero)?offset:0),p.y,p);if(s.union)heroHalo('gunner',p.x+offset,p.y-2,p);} // 두 몸보다 먼저 깐다(함께 나는 기억사수가 제 테에 덮여 흰 덩어리로 보였다). 다치지 않는 동안: 몸은 먹빛 그대로 두고 몸 뒤의 한지 테만 굵어졌다 가늘어진다(1-2 21차 심사 미술: 몸 위에 종이색을 덮으니 영웅이 잿빛으로 바랬다)
    if(s.union&&images.gunner)drawMemoryPlayer(p.x+offset,p.y-2);
    var heroImage=images['hero-'+activeHero];
    var dotCloud=Ink&&drawHeroCloud(p.x,p.y); // 닷츠 구름은 영웅 뒤에
    if(Ink&&isSeoha(activeHero)&&drawHeroSheet('hero-'+activeHero,p.x-offset,p.y,p)){}
    else if(isSeoha(activeHero)&&heroImage){var heroH=62,heroW=heroH*heroImage.width/heroImage.height;ctx.drawImage(heroImage,p.x-offset-heroW*.5,p.y-heroH*.5,heroW,heroH);}
    else if(!isSeoha(activeHero)&&images.gunner)drawMemoryPlayer(p.x,p.y);
    else{ctx.fillStyle='#9fefff';ctx.beginPath();ctx.moveTo(p.x,p.y-16);ctx.lineTo(p.x+10,p.y+12);ctx.lineTo(p.x-10,p.y+12);ctx.closePath();ctx.fill();}
    if(!dotCloud&&Ink&&Ink.heroCloud)Ink.heroCloud(ctx,p.x,p.y+22,visual); // 영웅은 흰 구름을 탄다(적은 먹구름, 사용자 11-15)
    if(HeroFx)HeroFx.clock(ctx,s,visual,heroOpacity); // 구름 위 시계: 보통·가속·둔화에 따라 바늘 빠르기가 바뀐다(사용자 11-16)
    ctx.globalAlpha=1;if(nudgeX||nudgeY)ctx.restore();
    if(push)ctx.restore();heroOpacity=seen;if(!struck&&visual>=hurtTop)drawBulletsOver(s);
    if(s.union||Ink)return;
    ctx.globalAlpha=(blink?.3:.8)*heroOpacity;ctx.strokeStyle=HERO_RING;ctx.lineWidth=HERO_RING_WIDTH;ctx.beginPath();ctx.arc(p.x,p.y,11,0,TAU);ctx.stroke();ctx.globalAlpha=1; // 영웅 자리 표시 고리(심사 6.36: 밝은 광선 사이에서 영웅을 놓친다). 수묵화풍에서는 두르지 않는다
  }
  /* 영웅 곁의 탄은 영웅 위에 한 번 더 그린다(12-24): 영웅이 옅어져 사라지지 않아도 탄이 몸에 가려지지 않는다. 판정점은 이 위에 그린다 */
  var OVER_HERO=70;
  function drawBulletsOver(s){
    var p=s.player,variant=skinVariant(s),i;
    for(i=0;i<s.n;i++){
      var dx=s.bx[i]-p.x,dy=s.by[i]-p.y,size=s.bsize[i],reach=size===SHAPE_PROP?OVER_HERO+50:OVER_HERO;
      if(!(dx*dx+dy*dy<reach*reach)||s.bage[i]<Arcade.BLOOM_TICKS||s.bexit&&s.bexit[i]||s.bfragment&&s.bfragment[i]&&s.bage[i]<s.bgrace[i]||nearBoss(s,s.bx[i],s.by[i]))continue;
      if(size===SHAPE_PROP){if(propLong(Arcade.PROPS[s.bcolor[i]])*s.sizeScale<64)drawProp(s,i,1,1);continue;} // 영웅보다 큰 기물은 영웅에 가려질 일이 없다: 위에 또 그리면 거꾸로 영웅을 덮는다(1-1)
      var skin=bulletSkin(s,i,variant),sp=shotSpriteOf(skin,size,s.bcolor[i],s.bform[i])||orbs[size]&&orbs[size][s.bcolor[i]];if(!sp)continue;var fit=lite?1:crowded(s,i,sp.body||sp.half*.8),hw=sp.half*fit;
      if(skin||size===SHAPE_RICE||sp.turn)drawOrientedBullet(s,i,sp,skin,fit);else ctx.drawImage(sp.image,s.bx[i]-hw,s.by[i]-hw,hw*2,hw*2);
      drawBreakableMark(s,i);
    }
  }
  function drawMemoryPlayer(x,y){if(Ink&&state&&drawHeroSheet('gunner',x,y,state.player))return;ctx.drawImage(images.gunner,x-258.5369*57/512,y-283.8754*57/512,57,57);}
  // 판정점은 항상 선명하게, 저속 이동 중에는 고리까지 맨 위에 그린다. 두 영웅이 함께 날 때도 같은 점이다: 붉은 하트로 그렸더니 줍는 하트로 읽혔다(1-1 5차 심사).
  function drawHitbox(s){
    var p=s.player;ctx.globalAlpha=1; // 접근 투명도와 무적 점멸은 치명점에 적용하지 않는다.
    if(Ink&&s.stage==='bossClear'&&visual>=aloft&&visual-aloft<.04)return; // 이기고 뛰어오르는 동안에는 몸만 보인다(점이 땅에 남으면 몸이 떨어져 나간 것처럼 보인다)
    if(Ink&&Ink.raw){ // 수묵: 먹 고리 + 인주 + 흰 심(9.0 심사 r2: 판정점이 영웅 그림에 묻힌다). 색 변환층을 건너뛰어 인주·흰색이 그대로 나온다
      ctx.save();Ink.raw(1);ctx.globalCompositeOperation='source-over';var hr=p.r+(p.focus?2.6:1.9);
      if(p.focus){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(visual*2.2);ctx.strokeStyle='rgba(20,15,12,.55)';ctx.lineWidth=1.4;for(var hq=0;hq<4;hq++){ctx.beginPath();ctx.arc(0,0,15,hq*TAU/4+.25,hq*TAU/4+1.15);ctx.stroke();}ctx.restore();} // 초능력(저속) 중에는 도는 먹 고리 네 획
      ctx.fillStyle='rgba(16,12,10,.92)';ctx.beginPath();ctx.arc(p.x,p.y,hr+1.4,0,TAU);ctx.fill();
      ctx.fillStyle='#c8322a';ctx.beginPath();ctx.arc(p.x,p.y,hr,0,TAU);ctx.fill();
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.3,p.r*.9),0,TAU);ctx.fill();
      Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;return;}
    if(!p.focus){ctx.globalAlpha=.85;ctx.fillStyle='#ff2a4a';ctx.beginPath();ctx.arc(p.x,p.y,p.r+1.4,0,TAU);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1,p.r*.8),0,TAU);ctx.fill();ctx.globalAlpha=1;return;} // 판정점은 늘 작게 보인다(심사 7차). 저속이면 아래처럼 고리까지
    if(!Ink){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(visual*3);ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(0,0,17,0,TAU);ctx.stroke();ctx.restore();}
    ctx.fillStyle='#ff2a4a';ctx.beginPath();ctx.arc(p.x,p.y,p.r+1.8,0,TAU);ctx.fill();
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.2,p.r),0,TAU);ctx.fill();
  }
  /* 끝난 패턴의 탄: 판정 없이 제 길로 흘러 화면 밖까지 가며 서서히 옅어진다(사용자 11-14). 진짜 탄과 헷갈리지 않게 속이 빈 옅은 점으로만 그린다. */
  var drifts=[],DRIFT_DRAW=600,DRIFT_LIFE=64,DRIFT_GREY='#8a8f99';
  /* 구간 전환 때 걷힌 탄·잡몹: 제자리에서 먹물 방울처럼 번지며 흐려진다(갑자기 사라지지 않게, 판정 없음). 탄은 작게, 잡몹은 크게. 조금씩 시차를 두어 물결처럼 걷힌다. */
  var inks=[],INK_DRAW=520,INK_LIFE=46;
  function drawInks(){
    if(!inks.length)return;ctx.save();
    for(var i=inks.length-1;i>=0;i--){var d=inks[i];d.age++;if(d.age>INK_LIFE){inks[i]=inks[inks.length-1];inks.pop();continue;}if(d.age<0)continue;
      var u=d.age/INK_LIFE,base=d.k===3?11:d.k===2?7:3.2,r=base*(1+1.6*Math.sqrt(u)),fade=(1-u)*(1-u);
      ctx.globalAlpha=.75*fade;ctx.fillStyle=u<.25?d.c:INK_DARK;ctx.beginPath();ctx.arc(d.x,d.y+u*6,r,0,TAU);ctx.fill();
      ctx.globalAlpha=.4*fade;ctx.fillStyle=INK_DARK;for(var k=0;k<3;k++){var q=k*2.1+d.x*.07;ctx.beginPath();ctx.arc(d.x+Math.cos(q)*r*1.5,d.y+Math.sin(q)*r*1.5+u*8,Math.max(.8,r*.22),0,TAU);ctx.fill();}}
    ctx.restore();ctx.globalAlpha=1;
  }
  // 잔상은 해가 없다는 게 한눈에 보여야 한다(7전문가 심사 11-14): 실탄 색 대신 회색, 옅게, 1초 남짓.

  function drawDrifts(){
    if(!drifts.length)return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineWidth=1.4;
    for(var i=drifts.length-1;i>=0;i--){var d=drifts[i];d.x+=d.vx;d.y+=d.vy;d.age++;
      if(d.age>DRIFT_LIFE||d.y>H+12||d.y<-20||d.x<-20||d.x>W+20){drifts[i]=drifts[drifts.length-1];drifts.pop();continue;}
      ctx.globalAlpha=.22*(1-d.age/DRIFT_LIFE);ctx.strokeStyle=DRIFT_GREY;ctx.beginPath();ctx.arc(d.x,d.y,3.2,0,TAU);ctx.stroke();}
    ctx.restore();
  }
  function drawParticles(){
    drawInkFx();
    ctx.save();if(!Ink)ctx.globalCompositeOperation='lighter'; // 먹 방울은 짙은 먹이라 곱하나 얹으나 같다: 방울마다 곱하면 휴대폰이 그때마다 화면을 되읽는다(12-31 렉)
    for(var i=particles.length-1;i>=0;i--){
      var q=particles[i],t=q.life/q.max;q.x+=q.vx;q.y+=q.vy;q.life--;
      if(q.life<=0){particles[i]=particles[particles.length-1];particles.pop();continue;}
      if(Ink){ // 튄 먹: 머리가 둥글고 꼬리가 가는 방울(짧은 선 끝에 점을 단 모양은 부호처럼 보였다)
        var qv=Math.sqrt(q.vx*q.vx+q.vy*q.vy)||1,qr=Math.max(.7,q.size*.38*t),ql=qr*1.6+Math.min(13,qv*3.4),qx=q.vx/qv,qy=q.vy/qv;
        ctx.globalAlpha=t*.9;ctx.fillStyle=q.color;ctx.beginPath();ctx.moveTo(q.x-qx*ql,q.y-qy*ql);ctx.quadraticCurveTo(q.x-qx*qr*.8-qy*qr*.7,q.y-qy*qr*.8+qx*qr*.7,q.x-qy*qr,q.y+qx*qr);ctx.quadraticCurveTo(q.x+qx*qr*1.5,q.y+qy*qr*1.5,q.x+qy*qr,q.y-qx*qr);ctx.quadraticCurveTo(q.x-qx*qr*.8+qy*qr*.7,q.y-qy*qr*.8-qx*qr*.7,q.x-qx*ql,q.y-qy*ql);ctx.fill();continue;}
      // 파편은 속이 찬 작은 불티 + 짧은 꼬리: 속 빈 고리는 탄처럼 읽혔다(심사 7차)
      ctx.globalAlpha=t*.9;ctx.fillStyle=q.color;ctx.strokeStyle=q.color;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(q.x-q.vx*3,q.y-q.vy*3);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.beginPath();ctx.arc(q.x,q.y,Math.max(.8,q.size*.32*t),0,TAU);ctx.fill();
    }
    ctx.restore();
    if(shock&&shock.ink){var sk=Math.max(0,1-shock.r/300);if(Ink&&Ink.raw)Ink.raw(1);var cg=ctx.createRadialGradient(shock.x,shock.y,0,shock.x,shock.y,shock.r+40);cg.addColorStop(0,'rgba(250,246,236,'+(.55*sk)+')');cg.addColorStop(.75,'rgba(250,246,236,'+(.35*sk)+')');cg.addColorStop(1,'rgba(250,246,236,0)');ctx.fillStyle=cg;ctx.fillRect(shock.x-shock.r-40,shock.y-shock.r-40,(shock.r+40)*2,(shock.r+40)*2);if(Ink&&Ink.raw)Ink.raw(-1);shock.r+=9;if(shock.r>300)shock=null;} // 탄 지우기: 보스 둘레 바탕이 한지빛으로 걷히며 퍼진다(원 고리 없이, 붉은색 없이)
    else if(shock){var sk=Math.max(0,1-shock.r/420);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=sk*.85;ctx.strokeStyle=state?themeColor(state):'#ffffff';ctx.lineWidth=1+4*sk;/* 충격파: 보스·장면 색, 퍼질수록 얇아진다 */ctx.beginPath();ctx.arc(shock.x,shock.y,shock.r,0,TAU);ctx.stroke();ctx.restore();shock.r+=13;if(shock.r>420)shock=null;}
  }
  function pad(n){return ('00000000'+Math.max(0,Math.floor(finite(n,0)))).slice(-8);}
  function starText(n){var out='';for(var i=0;i<3;i++)out+=i<n?'★':'☆';return out;}
  // 스테이지를 깼다: 이름 한 줄 + 별 + 기념물 그림. 게임은 멈추지 않는다.
  function fallHold(){return fall&&fall.finale||Finale&&Finale.on()?Finale.busy():!!(fall&&state&&state.tick-fall.tick<FALL_TICKS*FALL_HOLD);} // 보스가 먹으로 스미는 동안 그 자리를 가리는 띠·알림은 기다린다(심사 11-16)
  function drawToast(){
    if(!toast||fallHold())return;
    var t=toast.t/TOAST_SECONDS,alpha=Math.min(1,(TOAST_SECONDS-toast.t)/TOAST_IN,toast.t/TOAST_OUT),y=74;
    ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha));
    if(Ink&&Brush&&Brush.ready()){drawClearNote(t,y);ctx.restore();return;}
    var th=toast.tally?80:64;ctx.fillStyle='rgba(6,4,16,.78)';ctx.fillRect(40,y,W-80,th);ctx.fillStyle=toast.color;ctx.fillRect(40,y,W-80,1.5);ctx.fillRect(40,y+th-1.5,W-80,1.5);
    if(toast.img){var h=54,w=h*cellRatio(toast.key,toast.img);if(w>60){h*=60/w;w=60;}drawCell(toast.key,toast.img,0,false,48+(60-w)/2,y+5+(54-h)/2,w,h);}
    else{ctx.strokeStyle=toast.color;ctx.lineWidth=1.2;ctx.strokeRect(54,y+10,44,44);}
    ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font='600 15px '+SERIF;ctx.fillStyle='#fff3cf';
    var fullName=localText(toast.name),name=fullName;while(name.length>2&&ctx.measureText(name).width>W-80-84)name=name.slice(0,-1);ctx.fillText(name===fullName?name:name+'…',116,y+28);
    ctx.font='18px '+SANS;ctx.fillStyle='#ffd86a';ctx.fillText(starText(toast.stars),116,y+51);
    if(toast.tally){
      // Keep the score highlighted even when the surrounding tally changes language.
      var bonus=/\+[\d,.]+$/.exec(toast.tally),label=bonus?toast.tally.slice(0,bonus.index):toast.tally;
      ctx.translate(116,y+70);ctx.font='600 11px '+SANS;var labelWidth=ctx.measureText(label).width;
      ctx.font='700 12px '+SANS;var width=labelWidth+(bonus?ctx.measureText(bonus[0]).width:0);
      if(width>W-166)ctx.scale((W-166)/width,1);
      ctx.font='600 11px '+SANS;ctx.fillStyle='#fff3cf';ctx.fillText(label,0,0);
      if(bonus){ctx.font='700 12px '+SANS;ctx.fillStyle='#ffd86a';ctx.fillText(bonus[0],labelWidth,0);}
    }
    ctx.restore();
  }
  /* 수묵판의 결산: 찢은 한지 쪽지에 기념물을 먹으로 찍고 이름·별·결산을 쓴다. 위에서 툭 내려앉아 살짝 비뚤게 놓인다(12-24, 반투명 네모와 가는 선 둘이던 것) */
  /* u: 도장이 떨어진 뒤의 박자(0 보다 작으면 아직 빈 자리, 0~1 내려찍는 중, 1~3 먹이 튀는 중) */
  function noteStar(x,y,r,on,i,u){ // 결산 별: 글꼴의 ★ 대신 붓으로 찍은 다섯 갈래. 못 얻은 별은 옅은 먹 테만 남는다
    if(u===undefined)u=9;if(on&&u<1)noteStar(x,y,r,false,i);if(on&&u<0)return;var v=on&&u<1?(1-u)*(1-u):0,q0,a0;
    if(on&&u>=1&&u<3){ctx.save();ctx.globalAlpha*=1-(u-1)/2;ctx.strokeStyle='#a86f10';ctx.lineCap='round';for(q0=0;q0<9;q0++){a0=q0*.698+i*.5;ctx.lineWidth=1.7-.5*(q0%3);ctx.beginPath();ctx.moveTo(x+Math.cos(a0)*r*(1.15+.4*(u-1)),y+Math.sin(a0)*r*(1.15+.4*(u-1)));ctx.lineTo(x+Math.cos(a0)*r*(1.3+.62*(u-1)+.2*(q0%2)),y+Math.sin(a0)*r*(1.3+.62*(u-1)+.2*(q0%2)));ctx.stroke();}ctx.restore();}
    ctx.save();ctx.translate(x,y);ctx.rotate(-.12+i*.13-v*.7);if(on&&u<1){ctx.globalAlpha*=.35+.65*u;ctx.scale(1+1.5*v,1+1.5*v);}ctx.beginPath();for(var k=0;k<10;k++){var a=-Math.PI/2+k*Math.PI/5,q=r*(k%2?.46:1-.07*((k*7+i*3)%3));ctx[k?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}ctx.closePath();ctx.lineJoin='round';
    if(on){ctx.fillStyle='#a86f10';ctx.fill();ctx.strokeStyle='#a86f10';ctx.lineWidth=1.8;ctx.stroke();}else{ctx.strokeStyle='rgba(60,50,40,.36)';ctx.lineWidth=1.2;ctx.stroke();}ctx.restore();}
  var STAR_AT=.34,STAR_GAP=.2,STAR_FALL=.13;
  function drawClearNote(t,y){
    var haul=Spirit&&Spirit.haul?Spirit.haul():null,x=34,w=W-68,h=(toast.tally?94:76)+(haul?20:0),e=(1-t)*TOAST_SECONDS,land=Math.min(1,e/.16),drop=(1-land)*(1-land),tx=x+80,room=x+w-14-tx,name=localText(toast.name),size=18,k;
    ctx.translate(W/2,y+h/2-14*drop);ctx.rotate(-.014-.03*drop);ctx.scale(1+.06*drop,1+.06*drop);ctx.translate(-W/2,-y-h/2);
    if(Ink.raw)Ink.raw(1);
    try{Brush.note(ctx,x,y,w,h,{seed:toast.key.length});
      if(toast.img){Ink.raw(-1);try{var ih=60,iw=ih*cellRatio(toast.key,toast.img);if(iw>62){ih*=62/iw;iw=62;}drawCell(toast.key,toast.img,0,false,x+10+(62-iw)/2,y+h/2-ih/2,iw,ih);}finally{Ink.raw(1);}}
      ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#1d1a20';ctx.font='700 '+size+'px '+SERIF;while(size>11&&ctx.measureText(name).width>room)ctx.font='700 '+(--size)+'px '+SERIF;ctx.fillText(name,tx,y+28,room);
      var sx=tx,need,nw;for(k=0;k<3;k++){noteStar(sx+11,y+48,11,k<toast.stars,k,(e-STAR_AT-k*STAR_GAP)/STAR_FALL);sx+=27;need=k>=toast.stars&&toast.needs[k-toast.stars]; // 받은 별이 하나씩 찍히고, 빈 별에는 바로 옆에 그 별이 바라는 것이 적힌다
        if(need){ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,(e-.4)/.25));ctx.font='600 12px '+SERIF;ctx.fillStyle='rgba(29,26,32,.78)';nw=Math.min((x+w-12-tx-81)/2-10,ctx.measureText(need).width);ctx.fillText(need,sx-1,y+52,nw);ctx.restore();sx+=nw+9;}}
      if(toast.beat===undefined)toast.beat=0;while(toast.beat<toast.stars&&e>=STAR_AT+toast.beat*STAR_GAP+STAR_FALL){toast.beat++;play('seal',tx+toast.beat*27);if(toast.beat===3)shake=Math.max(shake,3);}
      if(toast.tally){
        Brush.seg(ctx,tx,y+66,x+w-16,y+66,1.6,{one:true,under:0,alpha:.4,seed:1});
        var bonus=/\+[\d,.]+$/.exec(toast.tally),label=bonus?toast.tally.slice(0,bonus.index):toast.tally,lw,all,up=Math.max(0,Math.min(1,(e-.2)/.6));if(bonus)bonus=['+'+Spirit.comma(Math.round(+bonus[0].replace(/[^\d]/g,'')*(1-(1-up)*(1-up))))]; // 결산 점수는 올라가며 센다
        ctx.font='600 11px '+SERIF;lw=ctx.measureText(label).width;ctx.font='700 13px '+SERIF;all=lw+(bonus?ctx.measureText(bonus[0]).width:0);
        ctx.save();ctx.translate(tx,y+82);if(all>room)ctx.scale(room/all,1);
        ctx.font='600 11px '+SERIF;ctx.fillStyle='rgba(29,26,32,.82)';ctx.fillText(label,0,0);if(bonus){ctx.font='700 13px '+SERIF;ctx.fillStyle='#8a5a00';ctx.fillText(bonus[0],lw,0);}ctx.restore();
      }
      if(haul)drawHaul(haul,tx,room,y+h-11,Math.min(1,land*1.4-.4));
    }finally{if(Ink.raw)Ink.raw(-1);}
  }
  /* 결산 쪽지의 마지막 줄: 쏟아진 하트와 필살기(예전에는 '잭팟' 쪽지가 따로 떠서 한순간에 종이 두 장이 놓였다, 12-31 심사) */
  function drawHaul(q,tx,room,y,a){
    if(a<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.textAlign='left';ctx.textBaseline='alphabetic';
    var one=localText('하트 ×{n}',{n:q.got}),two=' +'+Spirit.comma(q.sum),three=q.bombs>0?localText('필살기 +{n}',{n:q.bombs}):q.full?localText('필살기 가득'):'',a1,a2,a3;three=three.replace('필살기','필살'); // 단추에 적힌 말과 같게
    ctx.font='700 12px '+SERIF;a1=ctx.measureText(one).width;a2=ctx.measureText(two).width;a3=three?ctx.measureText(three).width+10:0;
    ctx.translate(tx,y);if(a1+a2+a3>room)ctx.scale(room/(a1+a2+a3),1);
    ctx.fillStyle='#8a2f22';ctx.fillText(one,0,0);ctx.fillStyle='#8a5a00';ctx.fillText(two,a1,0);if(three){ctx.fillStyle='#1d6e50';ctx.fillText(three,a1+a2+10,0);}
    ctx.restore();
  }
  /* 위쪽 어둠: 탄보다 먼저 그려 탄을 가리지 않는다 */
  function drawTopShade(){var top=ctx.createLinearGradient(0,0,0,96);top.addColorStop(0,'rgba(4,4,12,.85)');top.addColorStop(.6,'rgba(4,4,12,.5)');top.addColorStop(1,'rgba(4,4,12,0)');ctx.fillStyle=top;ctx.fillRect(-8,-8,W+16,104);}
  /* 오른쪽 위 남은 시간·패턴 이름 뒤 받침: 글자가 탄과 겹쳐도 읽힌다(심사 3차) */
  function namePlate(name){
    ctx.font='italic 12px '+SERIF;var w=Math.min(W*.7,ctx.measureText('「'+name+'」').width+28);
    var g=ctx.createLinearGradient(W-w-30,0,W,0);g.addColorStop(0,'rgba(4,4,12,0)');g.addColorStop(.25,'rgba(4,4,12,.72)');g.addColorStop(1,'rgba(4,4,12,.8)');
    ctx.fillStyle=g;ctx.fillRect(W-w-30,16,w+30,42);
  }
  /* 12-08 판매 품질(3·4차 심사 연출: "보스 스펠카드 선언이 없다, 이름이 HUD 잔글씨로만 나온다"): 수묵 화풍에서는 카드가 시작될 때
     닷츠 붓 광선의 농묵 줄(beam-ink-tile 0행)을 비스듬한 먹 띠로 깔고 그 위에 스펠 이름을 한지색 큰 글씨로 쓴다. 폰에서도 보인다.
     자리는 보스(위)와 영웅(아래) 사이, 1.1초 동안 왼쪽에서 붓질하듯 열렸다가 오른쪽으로 걷힌다. 판정·시간과 무관. 인주색은 쓰지 않는다. */
  /* 예고나 큰 공격이 뜨면 띠는 절반 높이로 가늘어져 체력 막대 바로 밑으로 비켜선다(12-31 4차 심사: 첫 예고와 이름이 한자리에 겹쳤다). 올라가며 보스 얼굴을 지나지 않는다: 밑에서 옅어지고 위에서 다시 뜬다(1-1 11차 심사) */
  var SPELL_DECLARE_TICKS=66,bandSlim=0;
  function drawSpellDeclare(s,t){
    var open=Math.min(1,t/.2),close=t>.78?(t-.78)/.22:0,ease=1-(1-open)*(1-open),step=Math.abs(1-2*bandSlim),slim=bandSlim<.5?0:1,y=H*.4+((hudOut==='mobile'?15:60)-H*.4)*slim,bw=W+60,bh=(hudOut==='mobile'?64:56)*(1-(hudOut==='mobile'?.6:.42)*slim),brush=Brush&&Brush.ready();
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip(); // 띠는 판 안에서만(5차 심사: PC 에서 옆 패널 위로 삐져나갔다)
    if(Ink.raw)Ink.raw(1);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-close*close)*step;ctx.translate(W/2+close*close*W*.6,y);ctx.rotate(-.07*(1-slim*.8));
    ctx.save();ctx.beginPath();ctx.rect(-bw/2,-bh,bw*ease,bh*2);ctx.clip();
    if(brush){ // 넓은 붓 한 획: 결이 다른 획을 겹쳐 가운데는 꽉 차고 끝은 갈라진다. 한지색 밑획이 어두운 배경과 갈라 준다
      var L=W*1.05,hh=bh*.86;ctx.rotate(-Math.PI/2);var ga=ctx.globalAlpha;
      ctx.globalAlpha=ga*.6;Brush.put(ctx,'paper','flat',0,-hh/2-3,-L/2-5,hh+6,L+10);ctx.globalAlpha=ga;
      Brush.put(ctx,'ink','flat',0,-hh/2,-L/2,hh,L);Brush.put(ctx,'ink','flat',1,-hh*.44,-L*.48,hh*.88,L*.97);
    }else{
      var base=ctx.createLinearGradient(-bw/2,0,bw/2,0);base.addColorStop(0,'rgba(14,10,8,0)');base.addColorStop(.12,'rgba(14,10,8,.88)');base.addColorStop(.88,'rgba(14,10,8,.88)');base.addColorStop(1,'rgba(14,10,8,0)');ctx.fillStyle=base;ctx.fillRect(-bw/2,-bh*.36,bw,bh*.72); // 먹 바탕을 먼저 깔아 한지색 글자가 어떤 배경에서도 읽힌다
      ctx.drawImage(dots.beam,0,1,256,62,-bw/2,-bh/2,bw,bh);
    }
    ctx.restore();
    var name=localText(bannerTitle),sub=localText(bannerSub),fs=(1-(hudOut==='mobile'?.4:.3)*slim)*Math.max(15,Math.min(hudOut==='mobile'?25:23,Math.floor((W-56)/Math.max(6,name.length*.62))));
    if(brush){ctx.beginPath();ctx.rect(-bw/2,-bh,bw*ease,bh*2);ctx.clip();}else ctx.globalAlpha*=ease; // 글자도 붓이 지나간 만큼만 드러난다
    ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=6;ctx.fillStyle='#f6ecd6';ctx.font='700 '+fs+'px '+SERIF;ctx.fillText(name,0,fs*.36+6*(1-slim),W-64); // 작은 줄과 겹치지 않게 이름을 띠의 아래쪽에 앉힌다
    if(slim<.5){ctx.globalAlpha*=1-2*slim;ctx.font='600 10px '+SANS;ctx.fillStyle='rgba(246,236,214,.86)';ctx.fillText(sub,0,fs*.36+6-fs*.86-5,W-92);}ctx.shadowBlur=0;
    if(!brush){ctx.fillStyle=themeColor(s);ctx.globalAlpha=Math.min(ctx.globalAlpha,.9);ctx.fillRect(-bw/2+30,bh*.36-2,(bw-60)*ease,2);} // 띠 아래 보스 고유색 한 줄(적 쪽 소재라 인주색은 쓰지 않는다)
    if(Ink.raw)Ink.raw(-1);ctx.restore();ctx.globalAlpha=1;
  }
  // 스테이지·보스·구간 이름: 오른쪽 가장자리에서 그어 나온 붓 한 획. 획의 길이는 이름 길이를 따르고 왼쪽 끝은 갈라져 마른다.
  function drawNameStroke(name,sub){
    var y=BANNER_Y+21,h=46,a=ctx.globalAlpha;
    ctx.textAlign='right';ctx.textBaseline='alphabetic';ctx.font='600 18px '+SERIF;var tw=Math.min(W-52,ctx.measureText(name).width);
    ctx.font='600 10px '+SANS;var len=Math.max(128,tw,Math.min(W-52,ctx.measureText(sub).width))+46;
    if(Ink.raw)Ink.raw(1);
    ctx.save();ctx.translate(W+8,y);ctx.rotate(Math.PI/2);
    ctx.globalAlpha=a*.6;Brush.put(ctx,'paper','flat',2,-h/2-3,-6,h+6,len+12);ctx.globalAlpha=a;
    Brush.put(ctx,'ink','flat',2,-h/2,0,h,len);Brush.put(ctx,'ink','flat',0,-h*.45,0,h*.9,len*.96);ctx.restore();
    var x0=W-Math.max(tw,len-60)-26,core=ctx.createLinearGradient(x0,0,x0+34,0);core.addColorStop(0,'rgba(30,26,24,0)');core.addColorStop(1,'rgba(30,26,24,.96)');ctx.fillStyle=core;ctx.fillRect(x0,y-14,W+8-x0,31); // 글자 자리만 먹을 한 번 더 먹인다: 비백이 글자를 가로질러 지운 줄처럼 보였다(12-31)
    ctx.shadowColor='rgba(0,0,0,.8)';ctx.shadowBlur=4;
    ctx.font='600 18px '+SERIF;ctx.fillStyle='#f6ecd6';ctx.fillText(name,W-14,y+3,W-52);
    ctx.font='600 10px '+SANS;ctx.fillStyle='rgba(246,236,214,.84)';ctx.fillText(sub,W-14,y+16,W-52);ctx.shadowBlur=0;
    if(Ink.raw)Ink.raw(-1);
  }
  /* 새 스테이지의 문턱(1-2 19차 심사 연출·UX: 구석의 작은 이름뿐이라 어디로 넘어왔는지 느껴지지 않았다): 바닥이 바뀌는 동안 굵은 먹 한 획이 왼쪽에서 오른쪽으로 그어지고 그 위에 곳의 이름이 선다. 적과 탄이 없는 사이에만 진하고, 몹·탄보다 먼저 그려 아무것도 가리지 않는다 */
  function drawStageStroke(name,sub,t,s){
    var y=H*.37,h=112,go=Math.min(1,t/.2),e=1-Math.pow(1-go,3),out=t>.66?1-(t-.66)/.34:1,say=Math.max(0,Math.min(1,(t-.1)/.13))*out,P=Hue&&Hue.PARTS&&Hue.PARTS[Hue.lookOf(Arcade.STAGES[loadedStage]||Arcade.STAGES[s.stageIndex])],edge=-24+(W+48)*e;out=out*out*(3-2*out);
    ctx.save();if(Ink.raw)Ink.raw(1);ctx.save();ctx.beginPath();ctx.moveTo(-30,y-h);ctx.lineTo(edge+10,y-h);for(var k=0;k<=12;k++)ctx.lineTo(edge+(k%2?-16:12)*(1-e)-Math.abs(k-6)*3*(1-e),y-h+k*h/6);ctx.lineTo(-30,y+h);ctx.closePath();ctx.clip();
    ctx.translate(-20,y);ctx.rotate(-Math.PI/2-.035);ctx.globalAlpha=.5*out;Brush.put(ctx,'paper','flat',1,-h*.54,-6,h*1.08,W+52);ctx.globalAlpha=.96*out;Brush.put(ctx,'ink','flat',1,-h*.5,0,h,W+44);Brush.put(ctx,'ink','flat',3,-h*.36,0,h*.72,W+30);ctx.restore();
    if(say>0){ctx.textAlign='center';ctx.textBaseline='alphabetic';var size=30;ctx.font='700 '+size+'px '+SERIF;while(size>17&&ctx.measureText(name).width>W-64){size--;ctx.font='700 '+size+'px '+SERIF;}
      ctx.globalAlpha=say;ctx.fillStyle='#f8efdc';ctx.fillText(name,W/2,y+13+(1-Math.min(1,(t-.1)/.13))*5);ctx.font='600 11px '+SANS;ctx.fillStyle=P?P.l:'#e6d9bd';ctx.fillText(sub,W/2,y-20);}
    if(Ink.raw)Ink.raw(-1);ctx.restore();
  }
  // 이름 띠(스펠 선언·스테이지·보스 이름)는 광선·판 공격·탄보다 먼저 그린다: 띠가 맞는 것을 가리지 않는다(12-24 1차 심사)
  function drawNameBand(s,late){
    if(mode!=='playing'||!(banner>0)||state&&state.tick<bannerTick)return;
    if(!bannerSpell&&global.HapilBossCut&&Arcade.entrancePhase&&Arcade.entrancePhase(s))return; // 등장 컷인이 방금 이름을 크게 보여 주었다. 대사 때 보스 머리 위에 같은 이름을 또 걸지 않는다
    var color=themeColor(s);
    if(!(bannerSpell&&banner>0)&&!late)bandSlim=0;
    if(banner>0&&bannerSpell&&Ink&&dots.beam){var hot=alarm>.3||s.boss.present&&s.boss.y>185||(shownPhase(s)||{no:1}).no>1||!!(Phase2&&Phase2.active&&Phase2.active(s))||!!(HeroFx&&HeroFx.stormLevel&&HeroFx.stormLevel(visual)>.15);if(!late)bandSlim+=((hot?1:0)-bandSlim)*(banner>.94?1:Math.min(1,Math.min(.05,drawnFor||.016)*12));if(!!late===(aroundOn&&bandSlim>.5))drawSpellDeclare(s,1-banner);} // 가늘어져 판 위 끝에 붙은 띠는 끝자락의 스민 띠보다 나중에 그린다
    else if(banner>0&&!late){
      var t=1-banner,slide=t<.18?(1-t/.18)*W:bannerSpell&&t>.72?((t-.72)/.28)*((t-.72)/.28)*W:0,alpha=bannerSpell?1:t>.75?(1-t)/.25:1; // 스펠 띠는 흐려지지 않고 오른쪽으로 빠져나간다(반투명 잔상이 받침 글자와 겹치지 않게)
      if(bannerStage&&!bannerSpell&&Ink&&Brush&&Brush.ready()){drawStageStroke(localText(bannerTitle),localText(bannerSub),t,s);return;}
      var sigOn=Phase2&&Phase2.inspect&&(Phase2.inspect(s)||{}).phase;if(sigOn)alpha*=.35; // 보스 스킬 시트가 도는 동안 띠를 옅게: 보스 머리·몸을 가리지 않는다(7전문가 11-25)
      ctx.save();ctx.globalAlpha=alpha;ctx.translate(slide,0);
      if(!bannerSpell&&Ink&&Brush&&Brush.ready())drawNameStroke(localText(bannerTitle),localText(bannerSub));
      else{
      var band=ctx.createLinearGradient(0,0,W,0),by0=BANNER_Y;band.addColorStop(0,'rgba(0,0,0,0)');if(bannerSpell){band.addColorStop(.3,'rgba(6,4,16,.22)');band.addColorStop(.62,'rgba(6,4,16,.3)');band.addColorStop(.8,'rgba(6,4,16,.8)');}else band.addColorStop(.3,'rgba(6,4,16,.88)');band.addColorStop(1,'rgba(6,4,16,.88)');ctx.fillStyle=band;ctx.fillRect(0,by0,W,42);
      var lx=bannerSpell?W*.55:90;ctx.fillStyle=color;ctx.fillRect(lx,by0,W-lx,1.5);ctx.fillRect(lx,by0+40.5,W-lx,1.5);
      ctx.textAlign='right';ctx.font='600 18px '+SERIF;ctx.fillStyle='#fff3cf';ctx.fillText(localText(bannerTitle),W-14,by0+24,W-34);
      ctx.font='10px '+SANS;ctx.fillStyle=color;ctx.fillText(localText(bannerSub),W-14,by0+36,W-34);}ctx.restore(); // 위쪽 HUD 바로 아래의 얇은 띠: 보스와 플레이어 사이 시야를 가리지 않는다
    }
  }
  function drawHud(s){
    if(mode!=='playing'){domHud(s);return;}
    domHud(s);hudClear(s);hudPaper(s);bloomClear(s);bombBadge(s);if(s.hue||hueBtn)hueButton(s);
    if(drill)drawDrill(s);
    drawToast(); // 토스트(저장·알림)는 남긴다
  }
  /* 다음 무대로 넘어가기(12-31 4차 심사 연출: 앞 무대에서 새 이름이 뜨고 몹이 나온 뒤에야 바닥이 바뀌었다): 보스를 깬 여운의 끝자락, 판이 비어 있는 SCENE_LEAD 틱에
     새 이름과 새 바닥이 함께 들어오고, 몹은 그다음에 온다. 그림만 앞당긴다. 판정·저장은 엔진의 때 그대로다. 부가 바뀌는 자리는 장 표지가 맡는다. */
  /* 차례: 결산 쪽지가 물러나고, 바닥이 바뀌기 시작한 뒤에 새 이름이 뜬다(1-1 6차 심사: 새 이름이 앞 스테이지 배경 위에 쪽지와 겹쳐 떴다). */
  var NAME_AFTER=26,SCENE_LEAD=66,aheadWant=-1,bannerAhead=-1;
  function lookAhead(s){
    var c=s.bossClear,q,n,g;if(!Ink||lite||!s.hue||s.stage!=='bossClear'||!c||s.expeditionId||s.party)return -1;
    q=Arcade.SEGMENTS[c.nextSegment];n=q?q.stage:-1;if(n<0||n===s.stageIndex||Arcade.STAGES[n].part!==Arcade.STAGES[s.stageIndex].part)return -1;
    if(aheadWant!==n){aheadWant=n;stageKeys(n).forEach(function(key){want[key]=true;loadImage(key);});}
    if(c.readyTick-s.tick>SCENE_LEAD)return -1;
    if(loadedStage!==n){if(mode!=='playing')return -1;loadStage(n);g=Arcade.STAGES[n];showBanner(g.name,localText('제{n}부 · STAGE {stage}',{n:g.part,stage:n+1}));bannerStage=true;bannerTick=s.tick+NAME_AFTER;bannerAhead=n;play('seal');}
    return n;
  }
  function draw(elapsed){
    if(Brush&&Brush.turn)Brush.turn(); // 겹친 예고의 차례(ink-brush 의 lane)
    var s=state,n=s&&s.stage==='bossClear'?lookAhead(s):-1,was;if(n<0){drawFrame(elapsed);return;}
    was=s.stageIndex;s.stageIndex=n;try{drawFrame(elapsed);}finally{s.stageIndex=was;}
  }
  function drawFrame(elapsed){
    if(state&&orbs.length){var tn=bossTint(state);if(orbTint!==tn){orbTint=tn;buildOrbs();}}
    var s=state;ctx.setTransform(scale,0,0,scale,0,0);
    if(!s){heroOpacity=1;ctx.fillStyle='#07070f';ctx.fillRect(0,0,W,H);return;}
    if(HeroVisibility&&mode==='playing')heroOpacity=HeroVisibility.smooth(heroOpacity,HeroVisibility.target(s,Arcade),elapsed);if(s.hue&&s.hue.until&&s.tick<s.hue.until)heroOpacity=1; // 만개 중에는 영웅이 옅어지지 않는다(주인공의 순간이다) // 한 프레임 1회: 섬광 뒤 재그리기에도 같은 값을 쓴다.
    if(fxStage!==s.stageIndex)initFx(themeOf(s.stageIndex).fx,s.stageIndex);
    if(mode==='playing')updateFx(Math.min(.05,elapsed));
    offsetX=offsetY=0;if(shake>0){if(settings.screenShake){if(Impact){Impact.shake(shake*(compact?.55:1),kickAt);offsetX=kickAt.x;offsetY=kickAt.y;}else{var amplitude=shake*(compact?.35:.7);offsetX=(Math.random()-.5)*amplitude;offsetY=(Math.random()-.5)*amplitude;}}shake--;}
    if(aroundOn){offsetX=Math.round(offsetX*scale)/scale;offsetY=Math.round(offsetY*scale)/scale;} // 흔들림은 화면 점에 딱 맞춘다: 반 칸 밀리면 판과 여백의 이음매에 가는 줄이 선다
    if(Impact){lookAt(s,elapsed);Impact.place(canvas,!compact);padsFollow();}
    if(Finale&&Finale.on()&&mode==='playing'){Finale.tick(Math.min(.05,elapsed));for(var beat;(beat=Finale.next());){play(beat.last&&!Finale.isMid()?'bossBloom':'bossBurst',beat.x);if(inkFlows()){Living.splash(beat.x,beat.y,beat.last?52:32,beat.last?3.4:2.4,beat.last?900:620,beat.x*.07+beat.y*.03);if(beat.last)Living.splash(beat.x,beat.y,78,1.6,1500,beat.x*.05+.9);}shake=Math.max(shake,beat.last?12:7);if(fall&&!beat.last)(fall.bites||(fall.bites=[])).push({x:beat.x,y:beat.y,size:beat.size,step:beat.step,at:visual+.05});if(beat.last)bump(Finale.isMid()?'piece':'finish',beat.x,beat.y,0,-1);}} // 먹 불꽃 하나마다 소리와 흔들림
    ctx.save();ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);
    // 순서: 배경 → 날씨 → 인물·몹 → 영웅 탄 → 영웅 → 장식 이펙트 → 아이템 → 광선 → 적 탄 → 판정점
    drawnFor=elapsed;if(seamDirty||(aroundAt++%30)===0){placeAround();if(aroundOn)seamDirty=false;}aroundOver.length=0;
    lateNotes.length=0;
    drawScenery(s);drawFx();if(hudOut!=='mobile')drawTopShade();flowInk(s,elapsed);drawVeil(s);drawCrowdWash(s);scarStep(s,mode==='playing'?Math.min(.05,elapsed):0);drawDusk(s);drawLull(s,mode==='playing'?Math.min(.05,elapsed):0);drawStormPaper(s);drawClimax(s,true);var hueOn=!!(Hue&&Ink&&s.hue),hueDt=mode==='playing'?Math.min(.05,elapsed):0;if(hueOn&&GlyphInk&&s.glyph){glyphView.part=Hue.partOf(s,Arcade.STAGES);glyphView.scale=scale;glyphView.lite=lite;GlyphInk.draw(ctx,s,glyphView,hueDt);if(glyphView.bang){glyphView.bang=false;if(!calmMotion)shake=Math.max(shake,7);}}if(hueOn){if(Hue.lamp)Hue.lamp(1-.3*Math.max(NIGHT[s.stageIndex]||0,(DEPTH[s.stageIndex]||0)-.45));Hue.under(ctx,s,visual,hueDt,lite);if(aroundOn){aroundOver.push([null,1,function(g,y,h){Hue.flowersOn(g,visual,y,y+h);if(Hue.flare)Hue.flare(g,s,visual);}]);}} /* 누르는 어둠과 터지는 빛도 판에서와 같은 차례에 적는다: 나중에 적으면 끝자락 띠만 밝게 남아 가로줄이 섰다(1-1 9차 심사) */drawArrival(s);drawLastStand(s,elapsed);drawCrack(s,elapsed);if(Cues)Cues.drawUnder(ctx,s,Arcade,Ink);drawFigures(s,true);drawEmblems(s);drawIllusions(s);drawBlow(elapsed);var dimmed=!!(V44R&&V44R.dim&&V44R.dim(s)),panelFloor=!!Phase2&&!dimmed;attackMark=aroundOver.length;if(panelFloor)Phase2.paint(ctx,s,'floor');if(!dimmed){drawLaserWash(s);beamsBeyond(s,false);}if(hueOn&&!dimmed)Hue.foot(ctx,s,visual);drawBoss(s);drawSkillFx(s);if(Finale)Finale.under(ctx);drawFall(s);if(Finale)Finale.draw(ctx);if(Ink&&Ink.raw)Ink.raw(1);if(V44R){V44R.dark(ctx,s);if(aroundOn&&s.v44&&s.v44.darkAlpha>.02)cover(pool(ctx,s.player.x,s.player.y,52,155,'32,28,34',[[0,0],[.8,.45],[1,1]],Math.min(.65,s.v44.darkAlpha)));}if(dimmed){drawLaserWash(s);beamsBeyond(s,false);}if(hueOn&&dimmed)Hue.foot(ctx,s,visual);drawRisers(s,true);roadsBeyond(s);drawFloor(s);var K44=V44R&&V44R.tools(stampProp),floorInk=!!(K44&&K44.brush);if(floorInk)drawTrails(s,K44);if(V44R){gloomTint(s);V44R.field(ctx,s,stampProp,roadRoom());if(sigsOut(s))aroundOver.push([null,1,function(g,y,h){V44R.beyond(g,s,stampProp,roadRoom(),y,y+h);}]);}if(Ink&&Ink.raw)Ink.raw(-1);drawBossClear(s);drawMobs(s);if(Pop&&Pop.count()){if(Ink&&Ink.raw)Ink.raw(1);Pop.draw(ctx,mode==='playing'?Math.min(.05,elapsed):0,lite);if(Ink&&Ink.raw)Ink.raw(-1);}if(s.party){if(Ink&&Ink.raw)Ink.raw(1);partyModule.draw(ctx,s,partySprites);if(Ink&&Ink.raw)Ink.raw(-1);}drawCardCast(s);drawPatternCue(s);var ult=ultOver(s);if(ult>0)attackUnder(s,ult,panelFloor);drawShots(s);drawDrifts();drawInks();if(hueOn)Hue.shots(ctx,s,visual);drawParticles();drawFlashes();var peak=climaxOver(s);if(!peak)drawClimax(s);drawItems(s);if(hueOn)Hue.mid(ctx,s,visual,hueDt,lite);if(HeroFx&&HeroFx.drawUnder)HeroFx.drawUnder(ctx,s,visual,[beamRoom(0),beamRoom(1)],peak);if(Spirit)Spirit.drawWorld(ctx,s,Arcade,Ink,mode==='playing',{quiet:!!toast||(bannerSpell&&banner>0)||!!(hueTip&&hueTip.said),dim:s.formHold>s.tick||!!(Arcade.entrancePhase&&Arcade.entrancePhase(s)),hold:!!Finale&&Finale.pending(),hush:glyphHush(s)>.1||!!(HeroFx&&HeroFx.wording&&HeroFx.wording(visual)),heart:itemSprites[0],late:lateNotes});if(Cues)Cues.drawWorld(ctx,s,Arcade,Ink);drawHeroLight(s);drawNameBand(s);drawLasers(s);beamsBeyond(s,true);drawBossFront(s);drawFigures(s);if(!(ult>0)){if(footOn!==1)attackMark=aroundOver.length;if(Phase2&&Phase2.paint(ctx,s,panelFloor?'over':undefined))drawBossAbove(s);}if(Ink&&Ink.raw)Ink.raw(1);drawRisers(s);if(Ink&&Ink.raw)Ink.raw(-1);bossForward(s);drawThrown(s);drawRipples(s);drawStormHalos(s);overMark=aroundOver.length;drawBullets(s);if(hueOn&&GlyphInk&&GlyphInk.scores)GlyphInk.scores(ctx,hueDt);while(lateNotes.length)lateNotes.shift()(ctx);drawLaserCues(s);if(Cues)Cues.drawOver(ctx,s,Arcade,Ink);drawNudgeCue(s);drawJabCue(s);if(Ink&&Ink.raw)Ink.raw(1);drawPieceScores(s);if(Ink&&Ink.raw)Ink.raw(-1);if(HeroFx)HeroFx.draw(ctx,s,visual);drawBossOver(s);if(V44R)V44R.overlay(ctx,s);if(!floorInk)drawTrails(s,null);footOn=footNow(s);if(footOn&&offsetY&&!(ult>0)){Ink.raw(1);attackTail(s,offsetY<0?1:0,true);Ink.raw(-1);} /* 판이 위로 흔들린 틈에도 먹이 끊기지 않는다 */if(peak){drawClimax(s);if(Ink.raw)Ink.raw(1);HeroFx.strikes(ctx,visual);if(Ink.raw)Ink.raw(-1);if(aroundOn)aroundOver.push([null,1,function(g){HeroFx.strikes(g,visual);}]);}if(hurtRing&&hurtFlash>0){hurtSplash(hurtRing);if(aroundOn&&hurtRing)(function(r){aroundOver.push([null,1,function(){Ink.raw(-1);hurtSplash(r);Ink.raw(1);}]);})({x:hurtRing.x,y:hurtRing.y,r:hurtRing.r,turn:hurtRing.turn});}edgeLay(s);if(aroundOn)drawNameBand(s,true);rockFoot(s);drawHeroGuard(s);if(!(flash>0&&Ink))drawPlayer(s);if(s.union||!(flash>0&&Ink))drawHitbox(s);if(HeroFx)HeroFx.drawTexts(ctx,visual,!!(s.v44&&s.v44.signal),pressing(s));if(hueOn){Hue.count(ctx,s,visual,hueDt,INK_SERIF);drawHueTip(s,hueDt);}if(Spirit&&Spirit.drawMid)Spirit.drawMid(ctx,s,Ink,mode==='playing');if(Ink&&Ink.raw)Ink.raw(1);drawBossIntro(state);drawFormShift(state);if(Ink&&Ink.raw)Ink.raw(-1); // 영웅은 탄·레이저 위에 그려 늘 보이게 한다
    ctx.restore();ctx.setTransform(scale,0,0,scale,0,0);
    // 스펠 선언 연출(사용자 11-18 "패턴·공격 미장센 강화"): 가장자리부터 먹이 번져 화면이 잠깐 조여졌다가 걷힌다. 보스에 시선이 모였다가 탄이 펼쳐진다(탄·영웅은 이 위에 그대로 읽힌다).
    var spell=null;if(spellDim>0&&Ink&&s.boss&&s.boss.present){spell={x:finite(s.boss.x,W/2),y:finite(s.boss.y,H/3),v:spellDim};if(Ink.raw)Ink.raw(1);ctx.fillStyle=pool(ctx,spell.x,spell.y,SPELL_IN,SPELL_OUT,SPELL_SHADE,SPELL_STOPS,spell.v);ctx.fillRect(0,0,W,H);cover(ctx.fillStyle);if(Ink.raw)Ink.raw(-1);spellDim=Math.max(0,spellDim-Math.min(.05,elapsed)/1.6);}
    else if(spellDim>0)spellDim=0;
    if(Finale&&Finale.on())drawFinaleStill(s);
    var paper=Math.max(climaxNow,Finale?Finale.light()*.9:0,blow&&!blow.quiet?blowLevel()*.42:0,Math.max(0,flash)*.2),hushed=moodHush=Math.max(Ink&&HeroFx&&HeroFx.hush?HeroFx.hush(visual):0,hueOn?Hue.hush(visual):0,cutShade(s)),washed=paper>0||hurtBeat>0||hurtFlash>0||hushed>0||!!(spell&&compact); // 판 전체가 빛·어둠·인주로 덮인 순간. 이때 판 끝의 여백 그림은 덮는 색을 섞어 맨 나중에 얹는다(drawMood)
    if(aroundOn){var calling=HeroFx&&HeroFx.hush?HeroFx.hush(visual):0,cutting=s.boss.present&&!s.boss.leaving&&arrival(s)<1?0:cutShade(s);if(Math.max(calling,cutting)>0)cover(cutting>calling?CUT_INK:HUSH,Math.max(calling,cutting));/* 만개의 어둠은 Hue.flare 가 제 차례에 따로 누른다 */if(Finale&&Finale.light()>0)aroundOver.push([null,1,function(g,y,h){Finale.wash(g,W,H,MOOD_LIGHT,y,h);}]);if(Finale&&Finale.on())aroundOver.push([null,1,function(g){Finale.beyond(g);}]);}
    if(!washed)drawSeams();drawHud(s);
    if(flash>0){if(Ink&&Ink.raw)Ink.raw(1);if(Ink){var fb=s.boss&&s.boss.present,fx0=fb?finite(s.boss.x,W/2):W/2,fy0=fb?finite(s.boss.y,H/3):H/3,fg=ctx.createRadialGradient(fx0,fy0,20,fx0,fy0,H*.9);fg.addColorStop(0,'rgba(255,252,244,'+(flash*.75)+')');fg.addColorStop(1,'rgba(255,252,244,'+(flash*.2)+')');ctx.fillStyle=fg;cover(fg);}else ctx.fillStyle='rgba(255,255,255,'+(flash*.8)+')';ctx.fillRect(0,0,W,H);if(Ink&&Ink.raw)Ink.raw(-1);if(Ink&&s.stage==='card')drawBossAbove(s,Math.min(1,flash*6)); /* 섬광은 배경에만: 보스는 먹 그대로 그 앞에 선다 */if(Ink){ctx.save();ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);drawPlayer(s);drawHitbox(s);ctx.restore();}flash-=.04;} // 수묵화에서도 섬광은 밝게: 먹색으로 뒤집히면 패턴 격파·보스 쓰러짐 때 화면이 잿빛으로 꺼졌다(보스 이펙트 전수조사 11-15). 보스에서 퍼지는 빛으로, 영웅·판정점은 섬광 위에 다시 그려 위치를 놓치지 않게(심사 1차 6.41)
    if(hurtBeat>0)drawHurtBeat(s,elapsed);
    if(aroundOn){if(moodKey!=='around'){moodKey='around';var still=$('arcade-mood');if(still&&still.style)still.style.opacity=0;}}else drawMood(paper,hurtDark,hurtFlash,washed,spell);hurtDark=0; // 판 전체를 덮은 빛과 어둠도 판 끝에서는 한지에 스민다(칼로 자른 듯한 가로줄이 보였다, 12-25)
    // 피격: 인주색 테두리 번쩍임 + 영웅 둘레에 금 간 붉은 고리(수묵화풍에서도 먹으로 바꾸지 않는다). 탄 지우기의 한지빛 섬광과 색·모양이 겹치지 않게.
    if(hurtFlash>0){if(Ink&&Ink.raw)Ink.raw(1);drawRedEdge(hurtFlash);if(aroundOn)(function(a){aroundOver.push([null,1,function(){drawRedEdge(a);}]);})(hurtFlash);if(hurtRing){ctx.save();ctx.setTransform(scale,0,0,scale,offsetX*scale,offsetY*scale);if(!splashReady()){ctx.strokeStyle=VERMILION;ctx.lineCap='round';for(var hk=0;hk<11;hk++){var ha=TAU*hk/11+.3,h0=hurtRing.r*(.35+.1*(hk%3)),h1=hurtRing.r*(.8+.35*((hk*5)%4)/3);ctx.globalAlpha=Math.min(1,hurtFlash*1.4)*(.55+.45*((hk*7)%5)/4);ctx.lineWidth=(2.5+3.5*((hk*3)%4)/3)*hurtFlash+.8;ctx.beginPath();ctx.moveTo(hurtRing.x+Math.cos(ha)*h0,hurtRing.y+Math.sin(ha)*h0);ctx.lineTo(hurtRing.x+Math.cos(ha)*h1,hurtRing.y+Math.sin(ha)*h1);ctx.stroke();}}ctx.restore();ctx.globalAlpha=1;hurtRing.r+=5;if(hurtRing.r>90&&hurtBeat<=0)hurtRing=null;}if(Ink&&Ink.raw)Ink.raw(-1);hurtFlash-=.05;}
    if(washed){var rim=1-Math.min(1,paper*1.25);if(rim<1&&Ink&&Ink.rim)Ink.rim(rim);if(rim>0)drawSeams(false,6,rim);if(rim<1)drawSeams(false,7,1-rim);}
    drawDeckle(s);finishAround(s);
    if(banner>0&&fallHold())bannerTick=s.tick;
    if(banner>0&&mode==='playing'&&!fallHold()){if(ultOver(s)>.35){if(bannerSpell)banner=0;else bannerTick=Math.max(bannerTick,s.tick+2);}else if(glyphHush(s)>.3)bannerTick=Math.max(bannerTick,s.tick+2);} // 필살이 터지는 동안 기믹 이름은 접고, 큰 이름 띠와 글자가 피는 동안의 띠는 그 뒤로 미룬다(1-2 27차 심사 연출·VFX: 한 순간에 여러 일이 겹쳤다)
    if(banner>0&&s.cardDown&&!s.cardEnding&&crackLevel(s)>0)bannerTick=Math.min(bannerTick,s.tick-SPELL_BANNER_TICKS); // '마지막 공격'이 뜨면 이름 띠는 물러난다: 막대·글·띠가 겹겹이 쌓여 보스 머리 위를 막았다(1-2 23차 심사 구도)
    if(banner>0&&bannerStage&&(held>=0||sceneGhost&&ghostFade>.5))bannerTick=Math.max(bannerTick,s.tick+2); // 새 이름은 새 무대가 드러난 뒤에 뜬다: 그림이 늦게 오는 기기에서 앞 무대 위에 다음 이름이 떴다(1-3 28차 심사 연출). 기다림은 heldUntil 이 끝낸다
    if(banner>0&&s.tick>=bannerTick)banner=Math.max(0,1-(s.tick-bannerTick)/BANNER_TICKS); // 게임 틱 기준: 화면이 느리거나 빨라도 1.3초 뒤에 걷힌다
    if(bannerSpell&&banner>0)banner=Math.max(0,1-(s.tick-bannerTick)/(Ink&&dots.beam?SPELL_DECLARE_TICKS:SPELL_BANNER_TICKS)); // 스펠 이름 띠는 0.7초: 보스·문양이 뜨는 순간을 오래 가리지 않는다(이름은 오른쪽 위 받침에 남는다) // 게임 틱 기준: 화면이 느리거나 빨라도 1.3초 뒤에 걷힌다
    if(toast&&mode==='playing'&&!fallHold()){/* 다음 스테이지 이름 띠가 뜨면 결산 쪽지는 빨리 물러난다(같은 자리라 글이 겹쳤다) */toast.t-=Math.min(.05,elapsed)*(banner>0&&!bannerSpell?4:1);var hl=Spirit&&Spirit.haul&&Spirit.haul();if(hl&&hl.busy&&!(banner>0&&!bannerSpell))toast.t=Math.max(toast.t,TOAST_READ+TOAST_OUT); /* 하트가 다 들어올 때까지 쪽지를 들고 있는다 */if(toast.t<=0)toast=null;}
  }

  function inputForStep(){
    var focus=!!keys.focus||focusHeld||focusLatched,bomb=bombQueued,bloom=bloomQueued;bombQueued=bloomQueued=false;
    var speed=focus?1.8:4.2,x=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),y=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
    if(x||y){if(state&&state.compact&&state.entranceAll)speed*=Arcade.LIVE_MOBILE.move;var n=Math.sqrt(x*x+y*y);return {dx:x/n*speed,dy:y/n*speed,focus:focus,bomb:bomb,bloom:bloom};}
    // 터치는 처음 짚은 자리를 기준으로 움직이고, 마우스는 가리킨 자리를 따라간다.
    if(finger.active&&state){
      var p=state.player;
      if(finger.relative)return {dx:finger.targetX-p.x,dy:finger.targetY-p.y,focus:focus,bomb:bomb,bloom:bloom};
      var lift=Math.min(FINGER_LIFT,Math.max(0,H-finger.y));
      return {dx:finite(finger.x-p.x,0),dy:finite(finger.y-lift-p.y,0),focus:focus,bomb:bomb,bloom:bloom};
    }
    return {dx:0,dy:0,focus:focus,bomb:bomb,bloom:bloom};
  }
  // 디버그 가속: 이 스테이지를 빨리 끝낸다(무적, 잡몹 구간은 대본 끝으로, 보스는 바로 쓰러진다).
  function rushTick(s){
    s.player.invulnerableUntil=s.tick+999;
    var seg=Arcade.SEGMENTS[s.seg];
    if(s.stage==='wave'&&seg&&s.segTick<seg.duration){s.segTick=seg.duration;s.mobs.length=0;if(s.glyph){s.glyph.seg=s.seg;s.glyph.squads=[];}}
    if(s.stage==='card')s.boss.hp=0;
    if(s.stage==='intro'||s.stage==='break')s.stageTick+=40;
  }
  // 그리는 도중 오류가 나도 그 한 프레임만 잃게 한다. 예전에는 먹 변환 끄기(Ink.raw)와 ctx.save 의 짝이 남아 새로고침 전까지 화면이 원색으로 보였다(12-22, 20스테이지).
  function recoverDraw(){
    for(var i=0;i<64;i++)ctx.restore();
    if(Ink&&Ink.release)Ink.release();
  }
  /* 프레임 간격 고르기(12-31 렉): 60Hz 화면의 간격은 16.6·16.7ms 로 조금씩 흔들려, 판의 한 틱(16.667ms)에 백만분의 몇 초 모자란 프레임은 한 틱도 안 나가고 다음 프레임에 두 틱이 나가 화면이 톡톡 튀었다.
     화면 주기(60Hz 의 한·두·세 배, 120Hz 의 반)에 가까운 간격은 딱 그 값으로 보고, 덜거나 더한 몫은 적어 두었다가 반 틱이 쌓이면 한 번에 갚는다(시계는 어긋나지 않는다). */
  var PACE=[1/120,1/60,2/60,3/60],PACE_NEAR=.0012,paceDebt=0;
  function pace(dt){
    for(var i=0;i<PACE.length;i++)if(Math.abs(dt-PACE[i])<PACE_NEAR){paceDebt+=dt-PACE[i];if(Math.abs(paceDebt)<1/120)return PACE[i];dt=Math.max(0,PACE[i]+paceDebt);break;}
    paceDebt=0;return dt;
  }
  function frame(stamp){
    requestAnimationFrame(frame);
    if(mode==='partyRest'){lastStamp=stamp;return;} // The full-screen workshop owns the display on phones.
    if(!lastStamp)lastStamp=stamp;var rawMs=stamp-lastStamp,elapsed=pace(finite(Math.min(.1,Math.max(0,(stamp-lastStamp)/1000)),0));lastStamp=stamp;visual+=elapsed;
    if(mode==='playing'&&state){
      adaptQuality(rawMs>STALL_FRAME_MS?rawMs:elapsed*1000);if(devMode)showDevBadge();var run=Impact&&!turbo&&!rushStage&&!drill?Impact.time(elapsed):elapsed;accumulator=Math.min(accumulator+run,4/60);if(devMode)accumulator=Math.min(accumulator+run*(DEV_SPEED-1),4*DEV_SPEED/60); // 개발자 모드는 같은 60Hz 틱을 두 배로 돌린다
      var steps=0,limit=turbo||rushStage?Math.max(4,turbo||60):devMode?4*DEV_SPEED:4;if(turbo||rushStage)accumulator=limit/60;
      if(drill){while(accumulator>=1/60&&steps<4){drillTick(inputForStep());accumulator-=1/60;steps++;}accumulator=Math.min(accumulator,1/60);}
      else while(accumulator>=1/60&&steps<limit&&mode==='playing'){if(beginStory())break;if(rushStage)rushTick(state);if(devMode)state.player.hp=state.player.maxHp;state.flameArtReady=!!images.p2_flame;Arcade.step(state,inputForStep());accumulator-=1/60;steps++;consume();if(Scroll&&state&&!drill)Scroll.tick(state);if(mode==='playing')beginStory();}
      if(mode==='playing'&&state&&state.expeditionId&&!state.expeditionRest)saveExpedition(state,false);
      if(Mobile&&state)Mobile.tick(state,mode,rawMs); // 진단은 잘리기 전 실제 프레임 시간(1초 넘는 복귀 프레임은 tick이 버림)
    }
    if(mode==='chapter'&&chapterCard&&!document.hidden)chapterCard.tick(elapsed*1000);
    if(mode==='story'&&story&&!document.hidden){if(story.phase==='impact'){story.phaseMs+=elapsed*1000;if(story.phaseMs>=STORY_IMPACT_MS)revealStory();}else if($('story-auto').checked){story.elapsed+=elapsed*1000;if(story.elapsed>=story.lineMs)nextStory();}}
    if(global.HapilMusic)global.HapilMusic.update(musicMode(),state,settings.music); // 구간이 바뀌면 이전 곡을 멈추고 전환한다
    var duckNow=!!(Rhythm&&state&&mode==='playing'&&state.special&&state.special.kind==='laser');if(duckNow!==musicDucked&&global.HapilMusic&&global.HapilMusic.setVolume){musicDucked=duckNow;if(duckNow&&fx&&fx.tune)fx.tune(global.HapilMusic.pick(mode,state));global.HapilMusic.setVolume(settings.musicVolume*(duckNow?RHYTHM_DUCK:1));}
    if(global.HapilBand)global.HapilBand.tick(global.HapilMusic,fx,state,mode==='playing'&&settings.music&&!duckNow&&!turbo&&!rushStage&&!drill); // 색을 따라 두꺼워지는 장단과 보스 묶음을 받는 북.  // 레이저 장단 구간에는 배경음을 낮춰 북·가야금 박이 이끈다(곡마다 빠르기가 달라 박을 겹치면 어긋난다)
    // 그릴 것이 없는 프레임은 건너뛴다(저사양 휴대폰의 발열·전지): 120Hz 화면에서 판이 한 틱도 안 나간 칸, 그리고 멈춤·메뉴 화면(화면이 바뀔 때와 0.1초마다만 다시 그린다).
    pendingElapsed=Math.min(.1,pendingElapsed+elapsed);
    var still=mode==='playing'||mode==='story'||mode==='chapter'?mode==='playing'&&!!state&&!steps&&!turbo&&!(Impact&&Impact.busy()&&pendingElapsed>1/62):!idleDirty&&visual-idleAt<IDLE_REDRAW_S;
    if(Ink&&Ink.still)Ink.still(still);if(still)return; // 건너뛴 칸에는 한지 결도 덧입히지 않는다(곱하기라 겹칠수록 어두워진다)
    elapsed=pendingElapsed;pendingElapsed=0;idleDirty=false;idleAt=visual;
    try{
    draw(elapsed);
    }catch(e){recoverDraw();throw e;}
  }

  /* ── 메뉴 ── */
  function show(id,on){var el=$(id);if(el)el.hidden=!on;}
  var SCREENS={title:'arcade-title',paused:'arcade-pause',result:'arcade-result',revive:'arcade-revive',keepsakes:'arcade-keepsake-screen',scroll:'arcade-scroll-screen',boss:'arcade-boss-screen',story:'arcade-story',rules:'arcade-rules',hero:'arcade-hero-select',chapters:'arcade-chapter-screen',chapter:'arcade-chapter-card',grove:'arcade-grove-screen',save:'arcade-save-screen'};
  function musicMode(){return mode==='partyRest'?'paused':mode==='story'||mode==='chapter'?'playing':(mode==='rules'&&rulesReturn!=='title')||(mode==='save'&&state)?'paused':mode;}
  function syncStoryFx(){var el=$('arcade-story');if(!el)return;el.dataset.paused=String(mode!=='story');el.dataset.lite=String(settings.lowQuality);el.dataset.shake=String(settings.screenShake);}
  function revealStory(){if(!story||story.phase!=='impact')return;story.phase='memory';story.elapsed=0;$('arcade-story').dataset.phase='memory';if(fx&&fx.suspend)fx.suspend(true);}
  function paintStory(){
    if(!story)return;var entry=story.entry,line=entry.lines[story.line];
    var caption=$('story-caption');if(caption){caption.dataset.i18n=entry.kind==='dialogue-adaptation'?'storyDialogue':'storyCanon';caption.textContent=T(caption.dataset.i18n);}
    $('story-title').textContent=localText(entry.title);$('story-speaker').textContent=localText(line.speaker||entry.speaker);
    $('story-text').textContent=localText(line.text);$('story-count').textContent=(story.line+1)+' / '+entry.lines.length;
    $('story-next').textContent=T(story.line+1===entry.lines.length?'storyFight':'storyNext');
    story.elapsed=0;story.lineMs=Math.max(2500,Math.min(6000,(entry.durationMs||6000)/entry.lines.length));
  }

  /* ── 보스 입장 연출(사용자 11-17): 수묵 컷인(필살기 컷인처럼 띠) → 보스가 판에 들어섬 → 짧은 대사 → 전투. 모든 보스·중간보스 공통. ── */
  var introLinesKey='',introLines=null,INK_PAPER='rgb(244,236,218)',INK_DARK='rgb(30,26,24)',INK_SERIF='"HapilSerif","Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",serif';
  function entranceLinesOf(s){
    var seg=Arcade.SEGMENTS[s.seg],key=s.seg+':'+seg.actor;if(introLinesKey===key&&introLines)return introLines;
    var who=Arcade.ACTORS[seg.actor],entry=BossIntros&&BossIntros.getBoss(seg.actor,s.stageIndex);
    var BLs=global.HapilArcadeBossLines,line=!seg.mid&&BLs&&(seg.formNo>0&&BLs.getShiftLine&&BLs.getShiftLine(s.stageIndex,seg.formNo)||BLs.getLine(seg.actor,s.stageIndex)); // 바뀐 모습에서 바로 시작하면 그 모습의 대사
    if(seg.mid)introLines=[]; // 사용자 11-20: 중간보스는 컷인만, 대사는 보스만(대사표 = arcade-boss-lines-v43.js)
    else if(line){
      var reply=BLs.getReply?.(seg.actor,s.stageIndex);
      introLines=reply?[line,{hero:true,text:reply}]:[line];
    }
    else if(entry)introLines=entry.lines;
    else if(BossIntros)introLines=BossIntros.fallbackLines(seg.actor,!!seg.mid,who&&who.name);
    else introLines=[{speaker:who&&who.name||'',text:'...'}];
    introLinesKey=key;return introLines;
  }
  /* 띄어쓰기 단위로 줄을 나눈다(11-26 실플레이 검수: 글자 단위라 '않나' 다음 '?' 하나만 다음 줄로 떨어지고 낱말이 중간에서 끊겼다).
     한 낱말이 한 줄보다 길면 그 낱말만 글자 단위로 자르고, 문장부호로 시작하는 줄은 앞줄 끝에 붙인다. */
  var NO_START=/^[、。，！？：；）】〉》?!.,…~)」』'"·:;]/;
  /* 번역문 줄바꿈(12-08 영·일 점검): 일본어·중국어는 띄어쓰기가 없어 글자 단위로 잘리면서 '練/生', 'だろ/う？'처럼 낱말 가운데가 끊겼다.
     한국어가 아닐 때는 낱말 묶음(일본어·중국어는 Intl.Segmenter 로 나눈 뒤 조사·어미·문장부호를 앞말에 붙인 문절 단위) 사이에서만 끊고,
     줄 수는 가장 적게, 되도록 문장부호 뒤에서 끊고 줄 길이를 고르게 맞춘다(마지막 줄에 한두 글자만 남지 않게). 한국어 화면은 예전 줄바꿈 그대로다. */
  var HIRA_ONLY=/^[\u3041-\u309f\u30fc]+$/,PHRASE_END=/[、。，！？!?….:;—　」』）]$/,OPEN_END=/(?:[「『（(]|[あこそど]の)$/,segmenters={};
  function phraseTokens(text){
    var lang=I18n.lang||'ko',cjk=/^(ja|zh|th)/.test(lang),toks=[]; // 태국어(12-22)도 띄어쓰기 없이 낱말을 이어 쓰므로 Intl.Segmenter 로 나눈다
    if(!cjk){String(text).split(' ').forEach(function(w){if(w)toks.push({t:w,sep:' '});});return toks;}
    if(!global.Intl||!global.Intl.Segmenter)return null;
    try{var sg=segmenters[lang]||(segmenters[lang]=new global.Intl.Segmenter(lang,{granularity:'word'})),it=sg.segment(String(text))[Symbol.iterator](),n;
      while(!(n=it.next()).done){var w=n.value.segment,last=toks[toks.length-1];if(!w)continue;
        if(last&&(/^\s+$/.test(w)||NO_START.test(w)||OPEN_END.test(last.t)||!n.value.isWordLike||lang==='ja'&&HIRA_ONLY.test(w)&&!PHRASE_END.test(last.t.replace(/\s+$/,''))))last.t+=w;else toks.push({t:w,sep:''});}
    }catch(e){return null;}
    return toks;
  }
  var KANJI_END=/[\u4e00-\u9fff]$/,KANJI_START=/^[\u4e00-\u9fff]/;
  function wrapPhrases(text,maxW){
    var toks=phraseTokens(text),n=toks&&toks.length,i,j;if(!n)return null;
    for(i=0;i<n;i++){toks[i].w=ctx.measureText(toks[i].t).width;if(toks[i].w>maxW)return null;} // 한 묶음이 한 줄보다 길면 예전 방식(글자 단위)에 맡긴다
    // 줄 나누기 비용: 줄 수가 적을수록, 줄 길이가 고를수록, 문장부호 뒤에서 끊을수록 좋다. 한자와 한자 사이(頑|張る 같은 낱말 속)는 되도록 끊지 않는다.
    var best=[0],from=[-1],cjkCut=/^(ja|zh|th)/.test(I18n.lang||'')?.5:.12;
    for(j=1;j<=n;j++){best[j]=Infinity;from[j]=-1;
      for(i=j-1;i>=0;i--){var row=toks.slice(i,j).map(function(k,x){return (x?k.sep:'')+k.t;}).join(''),w=ctx.measureText(row).width;if(w>maxW)break;
        var slack=(maxW-w)/maxW,last=toks[j-1].t.replace(/\s+$/,''),cut=j===n?0:PHRASE_END.test(last)?0:KANJI_END.test(last)&&KANJI_START.test(toks[j].t)?1.5:cjkCut,c=best[i]+10+slack*slack*(j===n?.5:1)+cut;
        if(c<best[j]){best[j]=c;from[j]=i;}}
      if(from[j]<0)return null;}
    var rows=[];for(j=n;j>0;j=from[j])rows.unshift(toks.slice(from[j],j).map(function(k,x){return (x?k.sep:'')+k.t;}).join('').trim());
    return rows;
  }
  function wrapText(text,maxW){var out=[],row='',words=String(text).split(' '),i,j;
    if(I18n.lang&&I18n.lang!=='ko'){var ph=wrapPhrases(text,maxW);if(ph)return ph;}
    for(i=0;i<words.length;i++){var w=words[i],cand=row?row+' '+w:w;
      if(ctx.measureText(cand).width<=maxW||!row&&!w){row=cand;continue;}
      if(row){out.push(row);row='';}
      if(ctx.measureText(w).width<=maxW){row=w;continue;}
      for(j=0;j<w.length;j++){var c=w[j];if(row&&ctx.measureText(row+c).width>maxW&&!NO_START.test(c)){out.push(row);row=c;}else row+=c;}}
    if(row)out.push(row);
    for(i=1;i<out.length;i++)while(out[i]&&NO_START.test(out[i])){out[i-1]+=out[i][0];out[i]=out[i].slice(1);}
    return out.filter(function(r){return r.length;});}
  function typedRows(rows,count,text){var out=[],pos=0,i;for(i=0;i<rows.length;i++){var at=text.indexOf(rows[i],pos);if(at<0)at=pos;if(count<=at)break;out.push(rows[i].slice(0,count-at));pos=at+rows[i].length;}return out;} // 줄을 먼저 정해 두고 글자만 차례로 드러낸다(치는 동안 낱말이 다음 줄로 튀지 않게). 줄 사이 띄어쓰기가 있든 없든 원문 위치로 센다
  // 대사 줄 나누기: 줄 수는 그대로 두고 너비를 좁혀 가며 줄 길이를 고르게 한다(마지막 줄에 낱말 하나만 남지 않게)
  function evenRows(text,maxW){var rows=wrapText(text,maxW),n=rows.length,w,next;if(n<2)return rows;for(w=maxW-12;w>maxW*.5;w-=12){next=wrapText(text,w);if(next.length!==n)break;rows=next;}return rows;}
  // 대사 쪽지: 찢은 한지. tail 은 말하는 쪽(-1 위의 보스, 1 아래의 영웅)으로 뻗는 짧은 꼬리
  function brushBox(x,y,w,h,alpha,tail){
    var B=global.HapilInkBrush;
    if(B&&B.note&&B.ready()){
      ctx.save();ctx.globalAlpha=alpha;if(Ink&&Ink.raw)Ink.raw(1);
      B.note(ctx,x,y,w,h,{seed:tail<0?5:9,tail:tail||0});
      if(Ink&&Ink.raw)Ink.raw(-1);ctx.restore();return;
    }
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='rgba(244,236,218,.94)';ctx.beginPath();ctx.moveTo(x+4,y+1);ctx.lineTo(x+w-3,y);ctx.lineTo(x+w,y+h-3);ctx.lineTo(x+3,y+h);ctx.closePath();ctx.fill();ctx.fillStyle=INK_DARK;ctx.fillRect(x+4,y-1.5,w-8,2.4);ctx.fillRect(x+6,y+h-1,w-14,2);ctx.restore();}
  // 쪽지가 찢겨 나간다: 비스듬한 찢김을 따라 두 조각이 위아래로 벌어지며 스러진다
  var SPEECH_OPEN=34,SPEECH_RIP=11;
  function tornNote(x,y,w,h,rip,paint){
    if(!(rip>0)){paint(1);return;}var e=rip*rip,i,j,n=9,px,py;
    for(j=0;j<2;j++){ctx.save();ctx.translate(x+w/2,y+h/2);ctx.translate((j?1:-1)*14*e,(j?30:-26)*e);ctx.rotate((j?.07:-.06)*e);ctx.translate(-x-w/2,-y-h/2);
      ctx.beginPath();ctx.moveTo(x-20,j?y+h+30:y-30);for(i=0;i<=n;i++){px=x-20+(w+40)*i/n;py=y+h*(.72-.44*i/n)+(hash01(i*3+5)-.5)*9;ctx.lineTo(px,py);}ctx.lineTo(x+w+20,j?y+h+30:y-30);ctx.closePath();ctx.clip();paint(j?1:1-rip);ctx.restore();}
  }
  /* 카메라가 다가가는 두 때(1-2 13차 심사 구도): 보스가 내려서서 말하는 동안 천천히, 그리고 마지막 탄이 빠져나간 숨에. 기세가 터지거나 쓰러지는 순간 되돌아온다 */
  function lookAt(s,dt){
    if(!Impact.gaze)return;var b=s.boss,en=s.bossEntrance,g=Arcade.SEGMENTS[s.seg],z=0,rate=7,ok=mode==='playing'&&!calmMotion&&settings.screenShake&&b&&b.present&&g&&!g.mid;
    if(ok&&s.stage==='intro'&&en&&en.segment===s.seg&&en.readyTick&&s.tick<en.readyTick-ROAR_LEAD&&s.tick>en.enteredTick+10){var go=Math.max(0,Math.min(1,(s.tick-en.enteredTick)/Math.max(60,en.readyTick-ROAR_LEAD-en.enteredTick)));z=.04+.15*go*go*(3-2*go);rate=2.2;} // 대사 내내 조금씩 더 다가간다(1-2 20차 심사 구도: 대사 열세 칸이 모두 같은 구도였다)
    else if(ok&&standPull>.02&&s.cardEnding){z=.045*standPull;rate=6;}
    Impact.gaze(z,finite(b&&b.x,W/2)/W,finite(b&&b.y,150)/H,rate,dt);
  }
  function drawBossIntro(s){
    var info=Arcade.entrancePhase?Arcade.entrancePhase(s):null;if(!info||mode!=='playing')return;
    var seg=Arcade.SEGMENTS[s.seg],who=Arcade.ACTORS[seg.actor];if(!who)return;
    var mid=!!seg.mid,role=localText(mid?'중간보스':'보스'),lines=entranceLinesOf(s),t=info.t;
    ctx.save();ctx.textBaseline='middle';
    if(info.phase==='cutin'){
      var Cut=global.HapilBossCut,key=segKey(seg),stageOf=Arcade.STAGES[s.stageIndex],opens=!mid&&!s.formShifts;images[key]||(images[key]=images[seg.actor]);
      if(Cut)Cut.draw(ctx,{t:t,W:W,H:H,mid:mid,lite:lite,stage:opens?s.stageIndex:null,name:localText(segName(seg)),role:role,place:stageOf?localText(stageOf.name):'',rtl:I18n.rtl,font:function(px){return '700 '+px+'px '+INK_SERIF;},
        art:images[key]?function(c,tall){drawArt(key,0,0,false,'#222',0,'',1,undefined,tall);}:null});
    }else{
      var n=lines.length;if(!n){ctx.restore();return;}
      /* 대사의 박자(1-2 13차 심사 연출): 보스가 내려선 뒤에 쪽지가 열리고, 보스가 기세를 터뜨리기(drawArrival, 준비 ROAR_LEAD 틱 전) 직전에 찢겨 나간다. 빈 하늘에 글부터 뜨거나 빛살이 쪽지 밑에서 잘리지 않는다 */
      var en=s.bossEntrance,age=s.tick-en.enteredTick+(en.speechAdvance||0),whole=en.readyTick-en.enteredTick+(en.speechAdvance||0),open=mid?0:SPEECH_OPEN,shut=Math.max(open+30,whole-ROAR_LEAD),span=shut-open,rip=Math.max(0,Math.min(1,(age-shut+SPEECH_RIP)/SPEECH_RIP));
      if(age<open||rip>=1){ctx.restore();return;}
      var idx=Math.min(n-1,n>1&&t>=.5?1+Math.floor((t-.5)*2*(n-1)):0),from=idx?whole*(.5+.5*(idx-1)/(n-1)):open,len=(n>1&&!idx?whole*.5:n>1?whole*(.5+.5*idx/(n-1)):shut)-from,lt=Math.max(0,Math.min(1,(age-from)/Math.max(1,Math.min(len,shut-from)))),line=lines[idx],speech=localText(line.text);
      var a=Math.min(1,(age-from+1)/8);
      ctx.font='700 16px '+INK_SERIF;ctx.textAlign='left';
      var typed=Math.max(1,Math.ceil(speech.length*Math.min(1,lt/.45))),full=evenRows(speech,284),rows=typedRows(full,typed,speech),bw=316,bh=52+full.length*22,bx=(W-bw)/2,by=line.hero?H*.59:Math.max(250,Math.min(300,H*.43));
      var speaker=line.hero?(s.union?T('unionName'):Arcade.heroProfile(s)?.name||'영웅'):(line.speaker||segName(seg));
      var rtl=I18n.rtl,tx0=rtl?bx+bw-16:bx+16; // 아랍어(12-22): 이름·대사는 상자 오른쪽에서 시작하고 넘기기 안내는 왼쪽 아래로
      tornNote(bx,by,bw,bh,rip,function(k){
        a*=k;ctx.textAlign=rtl?'right':'left';
        brushBox(bx,by,bw,bh,a,line.hero?1:-1);ctx.globalAlpha=a;ctx.font='600 12px '+INK_SERIF;ctx.fillStyle=line.hero?VERMILION:'rgba(30,26,24,.7)';ctx.fillText(localText(speaker),tx0,by+16,bw-32);
        ctx.font='700 16px '+INK_SERIF;ctx.fillStyle=INK_DARK;for(var r=0;r<rows.length;r++)ctx.fillText(rows[r],tx0,by+38+r*22);
        if(lt>.3&&!rip&&s.compact&&Brush&&Brush.ready()){ // 휴대폰: 글자 안내 대신 아래로 콕 찍은 붓점 하나가 숨쉰다(손가락 화면에 'Enter' 라고 적혀 있었다, 12-31 심사)
          var nx=rtl?bx+20:bx+bw-20,ny=by+bh-19+Math.sin(visual*5)*1.6;if(Ink.raw)Ink.raw(1);ctx.globalAlpha=a*.8;Brush.dab(ctx,nx,ny-5,nx,ny+9,8,{under:0,seed:2});if(Ink.raw)Ink.raw(-1);
        }else if(lt>.3&&!rip&&!s.compact){ctx.globalAlpha=a*.5;ctx.font='700 12px '+INK_SERIF;ctx.textAlign=rtl?'left':'right';ctx.fillText(localText(idx<n-1?'탭·Enter 다음 대사':'탭·Enter 넘기기'),rtl?bx+20:bx+bw-18,by+bh-14);}
      });
    }
    ctx.restore();
  }
  /* 합친 보스가 모습을 바꾸는 순간(엔진 formShift, 사용자 11-20 스테이지 합치기): 먹이 번지고 새 이름·대사가 입장 대사와 같은 붓 상자로 잠깐 뜬다. 엔진이 그동안 공격을 쉰다(FORM_HOLD). */
  var formSpeech=null;
  function beginFormShift(s){
    var seg=Arcade.SEGMENTS[s.seg],BL=global.HapilArcadeBossLines,line=BL&&BL.getShiftLine?BL.getShiftLine(s.stageIndex,s.formShifts||1):null;
    formSpeech={seg:s.seg,from:s.tick,ticks:Arcade.FORM_HOLD||170,name:segName(seg),text:line?line.text:''};
    inkBloom(s);play('bossCutin',s.boss.x);shake=Math.max(shake,6);showBanner(formSpeech.name,'모습을 바꾼다');
  }
  function drawFormShift(s){
    if(!formSpeech)return;var t=(s.tick-formSpeech.from)/formSpeech.ticks;if(t<0||t>=1||formSpeech.seg!==s.seg||mode!=='playing'&&mode!=='paused'){if(t>=1||t<0||formSpeech.seg!==s.seg)formSpeech=null;return;}
    if(s.boss.present&&t<.45){var rt=t/.45,rx=finite(s.boss.x,W/2),ry=finite(s.boss.y,150),k2;ctx.save();ctx.lineCap='round';for(k2=0;k2<2;k2++){var ru=Math.max(0,rt-k2*.22);if(ru<=0)continue;ctx.globalAlpha=(1-ru)*.6;ctx.strokeStyle='rgba(26,20,18,1)';ctx.lineWidth=10*(1-ru)+1.5;ctx.beginPath();ctx.arc(rx,ry,40+ru*170,0,Math.PI*2);ctx.stroke();}ctx.restore();} // 모습이 바뀌는 순간 보스에서 먹 고리가 두 번 번져 나간다: 대사 멈춤과 구별된다(심사 11-20)
    if(!formSpeech.text)return;
    var a=Math.min(1,t/.08)*(t>.9?(1-t)/.1:1);ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';ctx.font='700 16px '+INK_SERIF;
    var speech=localText(formSpeech.text),typed=Math.max(1,Math.ceil(speech.length*Math.min(1,t/.4))),full=evenRows(speech,284),rows=typedRows(full,typed,speech),bw=316,bh=52+full.length*22,bx=(W-bw)/2,by=Math.max(250,Math.min(300,H*.43));
    if(s.boss.present&&s.boss.y>205)by=92; // 보스가 내려와 있으면(패턴이 깨진 직후) 상자를 위로 올려 바뀐 모습을 가리지 않는다
    var tx0=I18n.rtl?bx+bw-16:bx+16;if(I18n.rtl)ctx.textAlign='right'; // 아랍어는 오른쪽 정렬
    brushBox(bx,by,bw,bh,a,by>200?-1:0);ctx.globalAlpha=a;ctx.font='600 12px '+INK_SERIF;ctx.fillStyle='rgba(30,26,24,.7)';ctx.fillText(localText(formSpeech.name),tx0,by+16,bw-32);
    ctx.font='700 16px '+INK_SERIF;ctx.fillStyle=INK_DARK;for(var r=0;r<rows.length;r++)ctx.fillText(rows[r],tx0,by+38+r*22);
    ctx.restore();
  }
  function beginStory(force){
    if(!state||story||(!force&&mode!=='playing'))return false;
    // 이미 본 컷신을 건너뛸 때도 같은 안전한 본보스 입장을 적용한다.
    if(Arcade.prepareBossEntrance&&Arcade.prepareBossEntrance(state)){
      clearCombatPresentation();
      var incoming=Arcade.SEGMENTS[state.seg];wantFx(sheetOwner(segKey(incoming),incoming.actor));
    }
    if(!force&&state.entranceAll)return false; // 11-17: 별도 컷신 화면 대신 판 위 입장 연출(drawBossIntro). 강제 호출(다시 보기)이나 entranceAll 이 꺼진 실행만 예전 화면
    if(!Story||!$('arcade-story'))return false;
    var seg=Arcade.SEGMENTS[state.seg];
    var eligible=function(g){return g&&g.kind==='card'&&(Arcade.isCinematicBoss?Arcade.isCinematicBoss(g.actor,g.mid):!g.mid);};
    if(force&&!eligible(seg))seg=Arcade.SEGMENTS.find(function(g){return g.stage===state.stageIndex&&eligible(g);});
    if(!eligible(seg))return false;
    var seenKey=state.stageIndex+':'+seg.actor;if(!force&&storySeen[seenKey])return false;
    var entry=BossIntros&&BossIntros.getBoss(seg.actor,state.stageIndex)||Story.getStage(state.stageIndex);if(!entry||!entry.lines||!entry.lines.length)return false;
    var actor=seg.actor,who=Arcade.ACTORS[actor],screen=$('arcade-story'),portrait=$('story-portrait');
    story={entry:entry,actor:actor,seenKey:seenKey,line:0,elapsed:0,lineMs:3000,phase:'impact',phaseMs:0};storyArrivalActor=actor;
    screen.dataset.phase='impact';screen.dataset.actor=actor;portrait.hidden=!actor||!listed(actor);
    if(!portrait.hidden){var info=manifest&&manifest[actor+'.webp'],frames=info&&info.frames||1,cell=info&&(info.cell||info.size),ratio=cell?cell[0]/cell[1]:.8;
      var form=Arcade.segArt?Arcade.segArt(seg):'',cut=FORM_CUTIN[form],art=cut||(actor==='violet'?'media/combat/boss01-purple-sword-spider-angel-cutin.webp':fileOf(actor));if(actor==='violet'||cut){frames=1;ratio=cut?.75:1;} // 다른 모습 보스(사몽각성 교주·악몽 군집체)는 그 모습의 컷인(닷츠 CX-0157AW)
      portrait.style.backgroundImage='url("'+art+'")';portrait.style.backgroundSize=frames>1?(frames*100)+'% 100%':'contain';portrait.style.aspectRatio=String(ratio);portrait.setAttribute('aria-label',localText(who.name));
    }
    if(screen.style.setProperty)screen.style.setProperty('--boss-accent',COLORS[who.c1]||'#b95748');
    if($('story-boss-name'))$('story-boss-name').textContent=localText(Arcade.actorName?Arcade.actorName(actor,state.stageIndex):who.name);
    if($('story-boss-role'))$('story-boss-role').textContent=T('storyMainBoss');
    paintStory();accumulator=0;lastStamp=0;setMode('story');play('bossCutin',W/2);$('story-skip').focus({preventScroll:true});return true;
  }
  function endStory(){
    if(!story)return;storySeen[story.seenKey]=true;try{global.localStorage.setItem(STORY_SEEN_KEY,JSON.stringify(storySeen));}catch(e){}
    if(story.phase==='impact'&&fx&&fx.suspend)fx.suspend(true); // 스킵한 컷인의 지연 타격음도 정리한다.
    story=null;accumulator=0;lastStamp=0;setMode('playing');
  }
  function nextStory(){if(!story||mode!=='story')return;if(story.phase==='impact'){revealStory();return;}if(++story.line>=story.entry.lines.length)endStory();else paintStory();}
  function openRules(){rulesReturn=mode;setMode('rules');$('arcade-rules-back').focus({preventScroll:true});}
  function closeRules(){setMode(rulesReturn==='paused'?'paused':'title');}
  function resume(){unlockAudio();accumulator=0;lastStamp=0;setMode(pauseReturn==='story'&&story?'story':'playing');}
  function chooseHero(run){
    if(!heroPicker){start(run);return;}setMode('hero');var panel=$('arcade-hero-select');if(panel)panel.dataset.lite=String(settings.lowQuality);
    heroPicker.show(selectedHero,function(id){selectedHero=heroId(id);try{global.localStorage.setItem(HERO_KEY,selectedHero);}catch(e){}run.hero=selectedHero;start(run);},function(){setMode('title');});
  }

  function setMode(next){
    if(next!=='grove'&&groveView){groveView.stop();groveView=null;}
    if(next!=='hero'&&heroPicker)heroPicker.hide();
    mode=next;idleDirty=true;var st=$('arcade-stage');if(st&&st.dataset)st.dataset.mode=next; // 플레이 중에만 판 둘레까지 touch-action:none(arcade.html)
    Object.keys(SCREENS).forEach(function(k){show(SCREENS[k],k===next);});
    var heldStory=!!story&&(next==='paused'||next==='rules'),storyEl=$('arcade-story');
    if(storyEl){if(heldStory)storyEl.hidden=false;storyEl.inert=heldStory;storyEl.setAttribute('aria-hidden',String(heldStory));}
    showDevBadge();
    ['arcade-pause-button','arcade-focus','arcade-bomb'].forEach(function(id){show(id,next==='playing');});show('arcade-drill-skip',next==='playing'&&!!drill);
    var hh=$('arcade-hud-high'),hl=$('arcade-hud-low');if(hh&&hl){if(next==='playing'&&state)domHud(state);else hh.hidden=hl.hidden=true;}
    if(next!=='playing')clearInput();
    else if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
    syncStoryFx();if(fx&&fx.suspend)fx.suspend(next==='partyRest'||next==='paused'||next==='rules'||(next==='save'&&!!state)||(next==='story'&&(!story||story.phase!=='impact')));
    if(next==='paused'){syncSettings();var resume=$('arcade-resume');if(resume&&resume.focus)resume.focus({preventScroll:true});}
    if(next!=='keepsakes')clearKeepsakes();
    if(global.HapilMusic)global.HapilMusic.update(musicMode(),state,settings.music); // 구간별 곡(arcade-music-v43.js). 없으면 예전 한 곡
    if(global.HapilStore&&global.HapilStore.onMode)global.HapilStore.onMode(next); // 웹판 배너: 화면마다 켜고 끈다(src/store-web-v43.js)
    else if(music){if((next==='playing'||next==='story')&&settings.music&&settings.musicVolume>0){var p=music.play();if(p&&p.catch)p.catch(function(){});}else music.pause();}
  }
  // 개발자 모드 표시: 탄이 오는 필드 밖(화면 오른쪽 위 구석)에 둔다(심사 1차: 필드 안 배지가 적·탄과 겹침)
  var devErrors=0,devLastError='',devBadgeAt=0;
  function devNote(msg){devErrors++;devLastError=String(msg||'').slice(0,60);}
  global.addEventListener('error',function(ev){devNote(ev&&(ev.message||(ev.target&&ev.target.src&&localText('불러오기 실패 {file}',{file:String(ev.target.src).split('/').pop()}))));},true);
  global.addEventListener('unhandledrejection',function(ev){devNote(ev&&ev.reason&&(ev.reason.message||ev.reason));});
  function devDiag(){return localText('DEV ×2 · 무적 · {fps}fps{lite} · 탄 {bullets} · 오류 {errors}',{fps:Math.round(1000/Math.max(1,frameMs)),lite:lite?' · lite':'',bullets:state?state.n:0,errors:devErrors})+(devLastError?' · '+devLastError:'');}
  function showDevBadge(){var e=$('arcade-dev-badge');if(e)e.hidden=!(devMode&&mode==='playing');if(e&&!e.hidden&&framesSeen-devBadgeAt>=0&&(devBadgeAt=framesSeen+30))e.textContent=devDiag();}
  /* run: {stage, bossOnly}. 원큐: 그 스테이지부터 끝까지 이어진다. */
  function start(run){
    clearInput();if(fx&&fx.reset)fx.reset();unlockAudio();
    var quiet=!!(run&&run.quiet);storyQuiet=quiet;story=null;storyArrivalActor='';pauseReturn='playing';
    var continued=run&&run.expedition,soloCheckpoint=run&&run.soloCheckpoint,expedition=null;
    var grown=run&&run.grown; // 이어하기와 재도전에서 물려받는 공격·필살 성장
    var bonusLife=Math.max(0,Math.min(1,run&&run.bonusLife|0)); // 12-16 보상형 광고(끝까지 본 경우만): 이번 판에 하트 하나 더
    var chapterPart=run&&Number.isInteger(run.chapter)?run.chapter:0;
    run={chapter:chapterPart,stage:Math.max(0,Math.min(Arcade.STAGES.length-1,run&&run.stage|0)),bossOnly:!!(run&&run.bossOnly),spellOnly:!!(run&&run.spellOnly&&Number.isInteger(run.segment)),segment:run&&run.segment,carry:run&&run.carry,practice:!!(run&&run.practice),hero:heroId(run&&run.hero||selectedHero)};
    if(global.HapilInkFx&&global.HapilInkFx.prime&&!turbo)global.HapilInkFx.prime(isSeoha(run.hero)?'slash':'bolt');
    lastRun=run;lastSpell=run.spellOnly?lastSpell:null;oneCreditEligible=run.stage===0&&!run.bossOnly&&!run.spellOnly&&!Number.isInteger(run.segment)&&!run.carry&&!run.practice&&!quiet&&!devMode;
    var options={ability:abilityFor(run.hero),entranceAll:true,difficulty:difficulty,seed:fixedSeed(difficulty,run.stage),stage:run.stage,hero:run.hero,compact:compact,bossOnly:run.bossOnly,spellOnly:run.spellOnly,growth:true,pacing:!quiet,rhythm:!quiet,bossV44:!quiet,hue:!quiet,song:!quiet,glyph:!quiet,fruits:Grove&&grove?Grove.equipped(grove):0,bulletSpeed:settings.handicapSpeed}; // 중간 스테이지에서 시작하면 그만큼 성장한 영웅으로.
    if(run.chapter&&Chapters){var ch=Chapters.list(Arcade.STAGES)[run.chapter-1];if(ch&&ch.last>=run.stage)options.stages=ch.last-run.stage+1;}
    if(partyModule&&!quiet&&!devMode&&!soloCheckpoint&&!run.bossOnly&&!run.spellOnly&&(!Number.isInteger(run.segment)||run.carry)&&global.HapilPartyLoadout&&global.HapilPartyLoadout()){
      options.partyAuto=!!(global.HapilPartyPilotAuto&&global.HapilPartyPilotAuto());
      if(campaign&&global.HapilPartyStop){
        expedition=continued||campaign.start({startStage:run.stage+1,endStage:options.stages?run.stage+options.stages:Arcade.STAGES.length,hero:run.hero,difficulty:difficulty,auto:options.partyAuto});
      }
      var config=expedition&&expedition.status==='rest'?global.HapilPartyLoadout():global.HapilPartyEnterStage?global.HapilPartyEnterStage(run.stage+1,{resume:!!(continued||run.carry)}):global.HapilPartyLoadout();
      options.party=expeditionConfig(config,expedition);
      if(options.party){oneCreditEligible=false;preparePartySprites();}
    }
    if(run.carry&&Number.isInteger(run.segment)&&Arcade.onRoute)run.segment=Arcade.onRoute(run.segment); // 예전 저장이 이제 건너뛰는 보스 페이즈를 가리킬 때
    if(Number.isInteger(run.segment))options.segment=run.segment;if(grown&&(grown.exp||grown.expRemainder||grown.fills||grown.union||typeof grown.stock==='number')){options.grown={exp:grown.exp|0,fills:grown.fills|0,expRemainder:grown.expRemainder};if(typeof grown.stock==='number')options.grown.stock=grown.stock;if(grown.union===true)options.grown.union=true;}
    if(state)bankSap(state);
    castBeat=null;casts.length=emblems.length=0;
    if(GlyphInk)GlyphInk.reset();
    state=Arcade.createRun(options);state.groveRun={banked:0,sap:0};if(bonusLife){state.player.maxHp+=bonusLife;state.player.hp+=bonusLife;state.adBonusLife=bonusLife;}syncAbility();heroOpacity=1;if(Spirit)Spirit.reset();if(Cues)Cues.reset();
    if(isSeoha(state.hero))loadImage('hero-'+state.hero);
    if(state.hero==='seoha')loadImage('hero-seoha-b');
    if(!run.bossOnly&&!run.spellOnly&&!quiet){journeyHero=run.hero;try{global.localStorage.setItem(JOURNEY_HERO_KEY,journeyHero);}catch(e){}}
    if(continued&&state.party){restorePilot(state,continued.carry);}else if(run.carry){state.hits+=run.carry.hits|0;state.bombsUsed+=run.carry.bombs|0;if(state.party)state.party.hits=state.hits;} // 중간 저장에서 이어 하면 앞 구간의 피격·폭탄도 별에 반영
    if(expedition&&state.party)state.expeditionId=expedition.id;
    buildSprites();loadStage(state.stageIndex);fxStage=-1;
    drill=null;var seenDrill=false,dq=/[?&]drill=([01])\b/.exec(global.location&&global.location.search||'');try{seenDrill=global.localStorage.getItem(DRILL_KEY)==='1';}catch(e){seenDrill=true;}
    if(dq)seenDrill=dq[1]==='0';else if(global.navigator&&global.navigator.webdriver)seenDrill=true; // 자동 검사 브라우저는 실습을 건너뛴다(?drill=1 이면 보인다): 기존 화면 검사가 1스테이지 진행을 본다
    if(!continued&&!seenDrill&&!quiet&&!devMode&&run.stage===0&&!run.bossOnly&&!run.spellOnly&&!Number.isInteger(run.segment))drill={step:0,t:0,all:0,moved:0,focusT:0,bombs:0,done:-1,lx:state.player.x,ly:state.player.y};
    show('arcade-drill-skip',!!drill);
    particles.length=0;drifts.length=0;inks.length=0;flash=hurtFlash=hurtBeat=hurtDark=shake=banner=0;shock=blow=phaseCut=jolt=null;hurtRing=null;toast=null;if(Impact)Impact.reset();if(HeroFx)HeroFx.reset();if(Finale)Finale.stop();accumulator=0;lastStamp=0;framesSeen=0;seenMs=0;rushStage=false;setMode('playing');
    if(global.HapilEyes)global.HapilEyes[quiet?'clear':'open'](); // 눈 뜨기(arcade-eyes-v43.js). 디버그 건너뛰기는 연출 없이
    if(continued&&continued.status==='rest'&&openPartyRest(state))return;
    if(expedition)saveExpedition(state,true);
    var firstOfPart=Chapters&&!quiet&&!run.bossOnly&&!run.spellOnly&&!Number.isInteger(run.segment)&&Chapters.list(Arcade.STAGES)[Arcade.STAGES[run.stage].part-1].first===run.stage;
    if(firstOfPart)openChapterCard(0,Arcade.STAGES[run.stage].part,function(){setMode('playing');if(global.HapilEyes)global.HapilEyes.open();}); // 챕터 첫 스테이지에서 시작하면 그 챕터의 문부터, 카드가 걷히면 눈을 다시 뜬다
  }
  /* 결과 숫자(12-25): 한 줄 글로 이어 적던 것을 칸으로. 열다섯 언어의 같은 문장을 가운뎃점(일본어는 ・)에서 나눠 쓰므로 새 번역이 없다. 나눌 수 없으면 false → 예전처럼 한 줄로 적는다.
     스테이지 하나를 깬 판은 별을 숫자 대신 그림 셋으로, 쓰러진 판은 '깬 스테이지'가 0이면 뺀다. */
  function resultCells(line,s,won,stars){
    var box=$('result-cells');if(!box)return false;box.hidden=true;box.innerHTML='';if(!line)return false;
    var parts=line.split(/\s*[\u00b7\u30fb]\s*/).map(function(t){return /^(.*?)\s*([\d,.]+)\s*(.*)$/.exec(t);});if(parts.length!==5||parts.some(function(m){return !m;}))return false;
    var one=won&&s.results.length===1;
    if(one){var row=document.createElement('p');row.className='stars';row.setAttribute('aria-label',parts[1][0]);for(var k=0,needs=starNeeds(s.results[0]);k<3;k++){var i=document.createElement('i');i.textContent='\u2605';if(k<stars)i.className='on';row.appendChild(i);if(k>=stars&&needs[k-stars]){var tip=document.createElement('small');tip.textContent=needs[k-stars];row.appendChild(tip);}}box.appendChild(row);}
    parts.forEach(function(m,n){
      if(one&&n<2||!s.results.length&&n<2)return;
      var c=document.createElement('span'),b=document.createElement('b');b.textContent=m[2];var l=document.createElement('small');l.textContent=(m[1]+' '+m[3]).trim();c.appendChild(b);c.appendChild(l);box.appendChild(c);
    });
    box.hidden=false;return true;
  }
  /* 이긴 판의 그림: 등장 컷인과 같은 먹 획 위의 보스 초상에 봉인 낙관을 찍는다(보스 체험·챕터 재도전·완주·스펠 연습) */
  var resultWatch=null;
  /* ── 한 폭의 그림(src/arcade-scroll-v43.js): 결과 화면의 '이 판의 그림'과 기념물 화면의 화첩 ── */
  var scrollView=null,albumRun=0;
  function scrollStore(){try{return global.localStorage;}catch(e){return null;}}
  function keepsScroll(s){return !devMode&&!turbo&&!rushStage&&!s.bossOnly&&!s.spellOnly&&!storyQuiet&&whole(Scroll.record());}
  function whole(r){return !!r&&!!Arcade.STAGES[r.stage]&&r.seg===Arcade.STAGES[r.stage].first;} // 한 스테이지를 처음부터 끝까지 싸운 판만 화첩에 남긴다. 중간부터 이어 한 판은 뺀다
  function scrollInk(){var F=global.HapilInkFx;if(Hue&&Hue.start)Hue.start();if(F&&F.load)F.load();return !!Hue&&Hue.ready()&&(!F||F.ready());} // 꽃·번짐과 먹 튐 그림을 다 받았나
  function scrollArt(r,cv,won,grown,score,small){
    var g=Arcade.STAGES[r.stage],part=Math.max(0,Math.min(7,(g&&g.part||1)-1)),look=Hue.lookOf?Hue.lookOf(g):part,P=Hue.PARTS[look],code=I18n.lang||'ko',name=localText(g?g.name:''),cjk=/^(ko|ja|zh)/.test(code);
    if(Ink&&Ink.raw)Ink.raw(1);
    try{return Scroll.paint(cv,r,Hue.easel(look),{part:part,small:!!small,bare:!!small&&!won,won:won,grown:grown,tint:P.c[0],tint2:P.c[1],title:name,cjk:cjk,rtl:I18n.rtl,seal:'합일몽세',lines:[pad(score),localText('스침 {n}',{n:r.grazes}),localText('만개 {n}',{n:r.blooms})],font:function(px){return '700 '+px+'px '+INK_SERIF;}});}
    finally{if(Ink&&Ink.raw)Ink.raw(-1);}
  }
  function grownOf(s){var a=Arcade.STAGES[s.stageIndex],b=Arcade.STAGES[s.stageIndex+1],n=(b?b.first:Arcade.SEGMENTS.length)-a.first;return .3+.7*Math.max(0,Math.min(1,(s.seg-a.first+(s.stage==='won'?1:.5))/Math.max(1,n)));}
  function resultScroll(s,won){
    var button=$('result-scroll'),live=Scroll&&Scroll.record(),r=null;if(!button)return;
    button.hidden=!(live&&live.run===s&&live.x.length>=80&&!s.spellOnly&&scrollInk()&&(r=Scroll.spread(live.stage,Scroll.squeeze(live)))); // 화첩에 남는 것과 똑같은 그림이 되게 줄인 기록으로 그린다
    if(button.hidden){scrollView=null;return;}
    scrollView={r:r,won:won,grown:won?1:grownOf(s),score:s.score,from:'result'};$('result-scroll-text').textContent=localText('이 판의 그림');$('result-scroll-kept').textContent=won&&live.kept?localText('화첩에 걸림'):'';$('result-scroll-kept').hidden=!(won&&live.kept);
    var view=scrollView;setTimeout(function(){ // 결과 화면이 먼저 뜨고 나서 그린다
      if(scrollView!==view||mode!=='result'&&mode!=='playing')return;var big=document.createElement('canvas'),t=$('result-scroll-thumb');
      try{var k=scrollArt(r,big,view.won,view.grown,view.score,true),c=t.getContext('2d'),x=0,y=0,w=Scroll.W,h=Scroll.H;if(!won&&k&&k.root){h=Math.min(h-60,Math.max(560,(h-60-k.top)/.8));w=h*2/3;x=Math.max(0,Math.min(Scroll.W-w,(k.root.x+k.tip.x)/2-w/2));y=Scroll.H-60-h;} // 쓰러진 판의 작은 그림: 부러진 끝 위로 하늘이 조금 남게 나무만
        c.imageSmoothingQuality='high';if(Ink&&Ink.raw)Ink.raw(1);c.drawImage(big,x,y,w,h,0,0,t.width,t.height);if(Ink&&Ink.raw)Ink.raw(-1);}catch(e){button.hidden=true;}
    },60);
  }
  function openScroll(view){
    if(!view||!Scroll)return;scrollView=view;var cv=$('scroll-canvas');try{scrollArt(view.r,cv,view.won,view.grown,view.score);}catch(e){return;}
    var g=Arcade.STAGES[view.r.stage];cv.setAttribute('aria-label',localText('이 판의 그림')+' · '+localText(g?g.name:''));
    $('scroll-note').textContent=localText('움직인 자취는 가지가, 되찾은 색은 꽃이 됩니다');$('scroll-again').textContent=localText('이 스테이지 다시');$('scroll-again').hidden=view.from!=='album'||!Progress.canPlay(progress,view.r.stage);$('scroll-save').textContent=localText('그림 저장');$('scroll-share').textContent=localText('그림 보내기');
    var native=!!(global.Capacitor&&global.Capacitor.isNativePlatform&&global.Capacitor.isNativePlatform());$('scroll-save').hidden=native;$('scroll-share').hidden=!Scroll.canShare(); // 앱판 창에는 내려받기가 없다
    setMode('scroll');
  }
  function closeScroll(){var from=scrollView&&scrollView.from;if(from==='album')openKeepsakes();else setMode(state&&(state.stage==='won'||state.stage==='lost')?'result':'title');}
  function sendScroll(how){
    var v=scrollView,cv=$('scroll-canvas');if(!v||!cv.toBlob)return;var n='HAPIL-STAGE'+('0'+(v.r.stage+1)).slice(-2)+'.png';
    Scroll.send(cv,n,how).then(function(done){if(mode!=='scroll'||done==='cancel'||done==='saved'&&how==='share')return;$('scroll-note').textContent=localText(done==='saved'?'그림을 저장했습니다.':'그림을 저장하지 못했습니다. 화면을 찍어 간직해 주세요.');});
  }
  // 화첩: 깬 스테이지마다 한 폭. 기록에서 한 장씩 다시 그려 작은 그림으로 걸어 둔다(한꺼번에 그리면 화면이 멈춘다).
  function paintAlbum(){
    var grid=$('arcade-album-grid'),list=Scroll?Scroll.album(scrollStore()):[],run=++albumRun;if(!grid)return;grid.textContent='';
    $('album-title').textContent=localText('화첩')+' '+list.length+' / '+Arcade.STAGES.length;$('album-note').textContent=localText('스테이지를 깰 때마다 그 판의 그림이 남습니다. 더 활짝 핀 그림이 자리를 차지합니다.');
    var cells=list.filter(function(r){return !!Arcade.STAGES[r.stage];}).map(function(r){var b=document.createElement('button'),c=document.createElement('canvas');b.type='button';b.className='leaf';c.width=160;c.height=240;b.appendChild(c);b.setAttribute('aria-label',localText(Arcade.STAGES[r.stage].name));b.addEventListener('click',function(){if(scrollInk())openScroll({r:r,won:true,grown:1,score:r.score,from:'album'});});grid.appendChild(b);return {r:r,c:c};});
    for(var blank=Math.min(Arcade.STAGES.length-list.length,(4-list.length%4)%4||4);blank>0;blank--){var leaf=document.createElement('span');leaf.className='leaf blank';leaf.setAttribute('aria-hidden','true');grid.appendChild(leaf);} // 다음에 걸릴 빈 자리
    var i=0;(function next(){if(run!==albumRun||mode!=='keepsakes'&&i)return;if(i>=cells.length)return;if(!scrollInk()){setTimeout(next,120);return;}
      var q=cells[i++],big=document.createElement('canvas');try{scrollArt(q.r,big,true,1,q.r.score,true);var g=q.c.getContext('2d');g.imageSmoothingQuality='high';if(Ink&&Ink.raw)Ink.raw(1);g.drawImage(big,0,0,160,240);if(Ink&&Ink.raw)Ink.raw(-1);}catch(e){}setTimeout(next,16);})();
  }
  function resultArt(s,won){
    var cv=$('result-art'),Cut=global.HapilBossCut;if(!cv)return;cv.hidden=true;if(!won||!Cut||!Cut.still||!cv.getContext)return;
    var stage=s.stageIndex,seg=Arcade.SEGMENTS[s.spellOnly?s.spellSeg:s.seg]||{};if(s.spellOnly&&seg.stage>=0)stage=seg.stage;var im=Cut.load(stage),g=Arcade.STAGES[stage];if(!im||!g)return;
    var end=!s.bossOnly&&!s.spellOnly&&stage>=Arcade.STAGES.length-1&&!!Cut.finale,logo=null;if(end){im=new Image();logo=new Image();im.src='media/arcade-v43-ink/keyart-landscape.webp';logo.src=I18n.lang&&I18n.lang!=='ko'?'media/arcade-v43-ink/logo-hapil-brush-latin.webp':'media/arcade-v43-ink/logo-hapil-brush.webp';} // 다 깬 판: 두 영웅과 제호
    var last=null;Arcade.SEGMENTS.forEach(function(q){if(q.stage===stage&&q.kind==='card'&&!q.mid)last=q;});
    var paint=function(){
      if(state!==s||!im.naturalWidth||logo&&!logo.naturalWidth)return;var k=2,tall=300;cv.hidden=false;var box=cv.getBoundingClientRect?cv.getBoundingClientRect():null;if(box&&box.width>0&&box.height>0)tall=Math.max(170,Math.min(300,Math.round(W*box.height/box.width)));cv.width=W*k;cv.height=tall*k;var c=cv.getContext('2d');c.scale(k,k);var hold=cv.parentNode&&cv.parentNode.getBoundingClientRect?cv.parentNode.getBoundingClientRect():null,loose=!!(box&&hold&&hold.width&&hold.width-box.width>4); // 낮은 화면에서는 칸이 납작해지므로 그 비율로 그려 뿔과 머리가 잘리지 않게 한다
      if(end){Cut.finale(c,{W:W,H:tall,loose:loose,art:im,logo:logo});return;}
      Cut.still(c,{W:W,H:tall,loose:loose,stage:stage,name:last?localText(segName(last)):'',place:localText(g.name),role:localText('보스'),rtl:I18n.rtl,seal:!s.spellOnly||!!s.captures,font:function(px){return '700 '+px+'px '+INK_SERIF;}});
    };
    if(im.complete)paint();else im.addEventListener('load',paint);if(logo)logo.addEventListener('load',paint);
    if(resultWatch)resultWatch.disconnect();resultWatch=null;
    if(global.ResizeObserver){var seen=0;resultWatch=new global.ResizeObserver(function(){var b=cv.getBoundingClientRect(),r=b.width?Math.round(b.height/b.width*100):0;if(r&&r!==seen){seen=r;paint();}});resultWatch.observe(cv);} // 칸 높이는 결과 화면이 열리고 아래 글이 다 들어간 뒤에 정해진다. 휴대폰을 돌려도 다시 맞춘다
  }
  function paintResult(s,won){
    var stars=0;s.results.forEach(function(r){stars+=r.stars;});
    var title=s.spellOnly?(s.captures?'봉인 성공':won?'봉인 놓침':'GAME OVER'):won?(s.bossOnly?'BOSS CLEAR':s.stageIndex>=Arcade.STAGES.length-1?'ALL CLEAR':'CLEAR'):'GAME OVER';
    $('result-title').textContent=localText(title);
    $('result-score').textContent=pad(s.score);$('result-best').textContent=pad(best);
    var bestRow=$('result-best').parentNode;if(bestRow)bestRow.hidden=s.score>=best; // 이번 점수가 곧 최고 점수면 같은 숫자를 두 번 적지 않는다(12-31 심사: 게임 오버에 같은 점수가 세 번)
    var diff=s.mode||s.difficulty,bl=$('result-bests'),none=localText('기록 없음');
    if(bl){
      var bestOne=bestOf(diff,'one'),practice=bestOf(diff,'practice');
      // 편대 원정(헬 본편 포함)은 최고 점수에 넣지 않는다(recordBestScore). 52스테이지를 다 깨고도 '기록 없음'만 보여 어리둥절했다(12-05 검수) → 그 사실을 적는다
      bl.hidden=!s.party&&(!bestOne&&!practice||!bestOne&&practice===s.score||!practice&&bestOne===s.score); // 적을 기록이 없으면 '기록 없음' 두 번 대신 줄을 비운다
      bl.textContent=s.party?localText('{difficulty} · 편대 원정 점수는 최고 점수에 넣지 않습니다',{difficulty:T(diff)}):localText('{difficulty} 원코인 최고 {one} · 연습 최고 {practice}',{difficulty:T(diff),one:bestOne?pad(bestOne):none,practice:practice?pad(practice):none});
    }
    var detail=$('result-detail'),pieces=[];resultCells('');resultArt(s,won);resultScroll(s,won);
    if(s.spellOnly){
      pieces.push(localText('스펠 연습 「{spell}」 · 스침 {graze} · 피격 {hits} · 연습 점수는 최고점에 넣지 않는다',{spell:localText((Arcade.SEGMENTS[s.spellSeg]||{}).name),graze:s.graze,hits:s.hits}));
    }else{
      if(!won)pieces.push(localText('STAGE {n} {name}',{n:s.stageIndex+1,name:localText(Arcade.STAGES[s.stageIndex].name)}));
      pieces.push(s.party?T('partyEnabled'):localText(oneCreditEligible?'원코인 여정':'연습/이어하기'));
      var line=localText('깬 스테이지 {stages} · 별 {stars} · 봉인 {seals} · 스침 {graze} · 피격 {hits}',{stages:s.results.length,stars:stars,seals:s.captures,graze:s.graze,hits:s.hits});
      if(!resultCells(line,s,won,stars))pieces.push(line);
      if(s.hue&&s.hue.fulls)pieces.push(localText('만개 {n}번 · 한 번에 꽃잎 {best}장',{n:s.hue.fulls,best:s.hue.bestChain}));
    }
    if(s.groveRun&&s.groveRun.sap&&!devMode)pieces.push(localText('성장나무 양분 +{n}',{n:s.groveRun.sap}));
    detail.textContent=pieces.join(' · ');
    var retry=$('arcade-retry');
    if(!won){retry.hidden=false;retry.textContent=T('retryFallen');retry.dataset.stage=String(s.stageIndex);}
    else if(s.bossOnly){retry.hidden=false;retry.textContent=T('retryBoss');retry.dataset.stage=String(s.rushStage);}
    else retry.hidden=true;
    retry.dataset.boss=s.bossOnly?'1':'';retry.dataset.chapter='';
    var sp=$('arcade-spell-retry'),again=s.spellOnly?{seg:s.spellSeg,stage:s.rushStage,name:(Arcade.SEGMENTS[s.spellSeg]||{}).name}:lastSpell;
    if(sp){sp.hidden=!again;if(again){sp.innerHTML='';var st=document.createElement('span');st.style.cssText='display:block;overflow-wrap:anywhere';st.textContent=localText(s.spellOnly?'이 스펠 한 번 더 연습':'방금 맞은 스펠 다시 연습');sp.appendChild(st);var sm=document.createElement('small');sm.style.cssText='display:block;font-size:12px;opacity:.8';sm.textContent=localText('「{spell}」',{spell:localText(again.name)});sp.appendChild(sm);sp.dataset.seg=String(again.seg);sp.dataset.stage=String(again.stage);}}
    if(sp)sp.className=s.spellOnly?'primary':'';if(s.spellOnly){retry.hidden=true;}
    /* 보스에게 쓰러졌으면 그 보스부터 다시(20차 심사 UX: 잡몹 구간을 매번 되풀이해야 했다). 앞 구간의 피격·필살은 그대로 물려받아 별이 쉬워지지 않는다 */
    var fromBoss=$('arcade-boss-retry'),den=won?-1:bossDoor(s);
    if(fromBoss){fromBoss.hidden=den<0;if(den>=0){fromBoss.textContent=localText('보스부터 다시');fromBoss.dataset.seg=String(den);fromBoss.dataset.stage=String(s.stageIndex);}fromBoss.className=den<0?'':'primary';retry.className=den<0?'primary':'';}
    paintAdRetry(s,won);
    $('arcade-home').className=retry.hidden?'primary':'';
    var chapterEnd=won&&!s.bossOnly&&!s.spellOnly&&Chapters?(lastRun&&lastRun.chapter?Arcade.STAGES[s.stageIndex].part:s.stageIndex>=Arcade.STAGES.length-1?Chapters.count():0):0;
    if(chapterEnd&&lastRun&&lastRun.chapter){var nx=Chapters.list(Arcade.STAGES)[chapterEnd];$('result-title').textContent=localText('제{n}부 완료',{n:chapterEnd});if(nx&&Progress.canPlay(progress,nx.first)){retry.hidden=false;retry.textContent=localText('다음 챕터 · 제{n}부',{n:nx.part});retry.dataset.stage=String(nx.first);retry.dataset.chapter=String(nx.part);$('arcade-home').className='';}} // 챕터 재도전 끝: 다음 챕터로 바로
    return chapterEnd;
  }
  /* 12-22 쓰러진 자리에서 광고 보고 부활(사용자 "죽으면 광고보고나면 다시 부활하게끔"). 광고가 있는 판(웹판·광고 앱판)에서만,
     한 판에 HapilStore.reviveAllowed() 번까지. 판은 쓰러진 순간 그대로 멈춰 있고, 광고를 끝까지 보면 Arcade.revive 로 그 자리에서 잇는다.
     광고가 준비돼 있지 않거나 '그만두기'면 예전처럼 눈을 감고 결과 화면으로 간다. */
  var reviveTicket=0,REVIVE_WAIT_MS=10000; // 부활 제안은 10초 동안(광고를 누르면 멈춘다)
  function canRevive(s){var store=global.HapilStore;return !!(store&&store.reviveAllowed&&Arcade.revive&&s&&s.stage==='lost'&&!devMode&&!s.spellOnly&&!drill&&!storyQuiet&&(s.revives|0)<store.reviveAllowed());}
  function offerRevive(s){
    if(!canRevive(s))return false;
    var store=global.HapilStore,ticket=++reviveTicket,go=$('arcade-revive-go'),wait=$('revive-wait');if(!go)return false;
    $('revive-title').textContent=localText('쓰러졌습니다');$('revive-detail').textContent=localText('부활하면 하트 1개와 필살기를 받고, 탄이 지워진 이 자리에서 다시 싸웁니다.');
    var left=store.reviveAllowed()-(s.revives|0),timer=$('revive-timer');$('revive-left').textContent=localText('이번 판 부활 {n}번 남음',{n:left});$('revive-left').hidden=true;if(timer){timer.hidden=true;timer.classList.remove('run');}
    $('revive-go-text').textContent=localText('광고 보고 이 자리에서 부활');$('revive-no-text').textContent=localText('그만두기');$('revive-sec').textContent='';$('arcade-revive').classList.remove('last');
    go.hidden=true;go.disabled=false;wait.hidden=false;wait.textContent=localText('광고를 확인하는 중…');
    setMode('revive');
    var settled=false,give=function(ok){if(settled||ticket!==reviveTicket||state!==s||mode!=='revive')return;settled=true;if(!ok){declineRevive(s);return;}wait.hidden=true;go.hidden=false;$('revive-left').hidden=false;if(go.focus)go.focus({preventScroll:true});
      if(timer){timer.hidden=false;timer.style.setProperty('--revive-ms',REVIVE_WAIT_MS+'ms');void timer.offsetWidth;timer.classList.add('run');} // 남은 시간 막대: 다 줄면 묻지 않고 넘어간다
      var until=Date.now()+REVIVE_WAIT_MS,sec=$('revive-sec'),box=$('arcade-revive'); // 남은 초를 '그만두기' 옆에, 마지막 3초는 굵게
      (function count(){if(ticket!==reviveTicket||state!==s||mode!=='revive'||go.disabled){sec.textContent='';return;}var left=Math.ceil((until-Date.now())/1000);if(left<=0){declineRevive(s);return;}sec.textContent='· '+left;box.classList.toggle('last',left<=3);setTimeout(count,250);})();};
    store.rewardedReady().then(give,function(){give(false);});setTimeout(function(){give(false);},3200); // 광고가 3초 안에 준비되지 않으면 묻지 않고 넘어간다
    return true;
  }
  function declineRevive(s){if(state!==s||mode!=='revive')return;reviveTicket++;setMode('playing');play('lose');finish();}
  function acceptRevive(){
    var s=state,store=global.HapilStore,go=$('arcade-revive-go'),wait=$('revive-wait'),ticket=reviveTicket;if(!s||mode!=='revive'||!store||go.disabled)return;
    go.disabled=true;var tm=$('revive-timer');if(tm){tm.classList.remove('run');tm.hidden=true;}$('revive-sec').textContent='';
    store.rewarded('revive').then(function(r){
      if(ticket!==reviveTicket||state!==s||mode!=='revive')return;
      if(r&&r.rewarded&&Arcade.revive(s)){reviveTicket++;oneCreditEligible=false;clearInput();accumulator=0;lastStamp=0;setMode('playing');consume();return;} // 이어 한 판은 '원 크레딧' 기록이 아니다
      go.hidden=true;wait.hidden=false;wait.textContent=localText(r&&r.reason==='dismissed'?'광고를 끝까지 보지 않아 부활하지 못했습니다.':'지금은 광고를 불러오지 못했습니다.');
      setTimeout(function(){declineRevive(s);},1600);
    },function(){if(ticket===reviveTicket)declineRevive(s);});
  }
  /* 12-16 원스토어판 보상형 광고(사용자 "원에드맥스 넣고 광고주기를 좀 널널하게"): 게임 오버 화면에서만, 광고가 실제로 준비돼 있을 때만 단추를 보인다.
     웹·시험판(HapilStore 대상 none)에서는 절대 보이지 않는다. 끝까지 본 경우에만 이 스테이지를 하트 하나 더 들고 다시 시작한다. */
  // 이 스테이지 보스전이 시작되는 구간. 아직 보스를 만나기 전이거나 연습·편대 판이면 -1
  function bossDoor(s){
    if(!s||s.bossOnly||s.spellOnly||s.party||s.expeditionId)return -1;
    for(var i=Arcade.STAGES[s.stageIndex].first,g;(g=Arcade.SEGMENTS[i])&&g.stage===s.stageIndex;i++)if(g.kind==='card'&&!g.mid&&(!Arcade.onRoute||Arcade.onRoute(i)===i))return s.seg>=i?i:-1;
    return -1;
  }
  function paintAdRetry(s,won){
    var b=$('arcade-ad-retry'),n=$('arcade-ad-note');if(!b)return;b.hidden=true;b.disabled=false;if(n){n.hidden=true;n.textContent='';}
    var store=global.HapilStore;if(won||s.spellOnly||devMode||!store||!store.rewardedReady)return;
    b.textContent=localText('광고 보고 하트 하나 더 들고 다시');b.dataset.stage=String(s.bossOnly?s.rushStage:s.stageIndex);b.dataset.boss=s.bossOnly?'1':'';
    store.rewardedReady().then(function(ok){if(ok&&state===s)b.hidden=false;},function(){}); // 결과판은 잠시 뒤에 열리지만 단추는 그 안에 있어 미리 켜 둬도 된다
  }
  function finish(){
    var s=state,won=s.stage==='won';rushStage=false;
    if(!won&&s.expeditionId)campaign.lose(s.expeditionId,s.stageIndex+1);
    recordBestScore(s);bankSap(s);
    var chapterEnd=paintResult(s,won);
    var eyes=!won&&global.HapilEyes;if(eyes)eyes.close(); // 목숨이 다하면 눈을 감고, 다 감긴 뒤 결과 화면
    var fallen=$('arcade-result');fallen.classList.toggle('fallen',!won&&!!eyes&&!eyes.state().off); // ?eyes=0 이면 감긴 눈 바탕이 없으니 예전 한지 결과판(리뷰 지적) // 게임 오버: 감긴 눈 위에 붉은 십자가가 그어지고 '다시하기'(이 스테이지 처음부터)
    var toResult=function(){if(state===s){setMode('result');if(eyes&&eyes.cross&&fallen.classList.contains('fallen'))eyes.cross($('result-cross'));if(global.HapilStore)global.HapilStore.onRunEnd({won:won,dev:devMode,quiet:storyQuiet}); /* 전면광고는 결과 화면에서만(플레이 중 없음), 웹·시험판은 안 뜬다 */}};
    setTimeout(function(){if(state!==s)return;if(chapterEnd&&openChapterCard(chapterEnd,0,toResult,lastRun&&lastRun.chapter?null:Chapters.finale()))return;toResult();},won?1500:eyes?Math.round(eyes.CLOSE_SECONDS*1000)+350:900);
  }
  /* 첫 플레이 30초 조작 실습(외부 심사 11-20 "첫 플레이에는 긴 규칙창과 함께 이동·저속·폭탄을 직접 써보는 30초 실습"): 여정을 처음 시작할 때 한 번.
     적·탄 없이 판 위에서 ① 이동(240px) ② 저속(누른 채 1초 — 피격점이 보인다) ③ 필살(한 번, 연습이라 개수는 줄지 않는다)을 해 본다. 단계마다 최대 10초, 다 하면 1초 뒤 바로 1스테이지. 건너뛰기 단추. */
  var DRILL_STEP=600,DRILL_MOVE=240,DRILL_FOCUS=60,DRILL_END=165,DRILL_SHOW=75;
  var DRILL_TEXT=[['이동','방향키 또는 WASD로 움직인다'],['초능력','Shift 또는 [초능력]을 누른 채 움직이면 느려지고 피격점(가운데 점)만 맞는다'],['필살','X 또는 [필살] — 화면의 적 탄을 지운다. 맞기 직전이면 저절로 터진다(헬 제외)']];
  /* 필살 단계의 연습 탄: 엔진의 진짜 탄을 위쪽에 줄지어 내려보내 세워 둔다(실습 동안은 엔진을 돌리지 않으므로 맞지 않는다). 폭탄을 누르면 실제 필살 연출과 함께 지워진다. */
  function drillVolley(s){
    s.n=0;for(var r=0;r<3;r++)for(var i=0;i<7-r%2;i++)Arcade.emit(s,{kind:'radial',bulletsPerWave:1,phaseOffset:Math.PI/2,bulletSpeed:60},0,{x:42+(r%2)*23+i*46,y:-20-r*34});
  }
  function drillBullets(s){for(var i=0;i<s.n;i++){s.bage[i]++;var stop=436-34*Math.floor(i<7?0:i<13?1:2);if(s.by[i]<stop)s.by[i]=Math.min(stop,s.by[i]+Math.max(.6,(stop-s.by[i])*.045));}}
  function drillWipe(s){
    for(var i=0;i<s.n;i++)s.cancelled.push(s.bx[i],s.by[i],s.bcolor[i]);s.n=0;
    s.lastBomb={hero:s.hero,level:s.bombLevel,name:Arcade.bombName(s,s.bombLevel),x:s.player.x,y:s.player.y,tick:s.tick,targets:[W/2,404]};s.events.push('bomb');consume();
  }
  function drillHint(id){['arcade-focus','arcade-bomb'].forEach(function(k){var b=$(k);if(b&&b.classList)b.classList.toggle('drill-cue',k===id);});}
  function endDrill(){if(drill&&state)state.n=0;drillHint('');drill=null;show('arcade-drill-skip',false);try{global.localStorage.setItem(DRILL_KEY,'1');}catch(e){}}
  function drillTick(inp){
    var d=drill,p=state.player;if(!d)return;d.t++;d.all++;
    Arcade.movePlayer(state,inp);state.tick++;
    var mv=Math.hypot(p.x-d.lx,p.y-d.ly);d.lx=p.x;d.ly=p.y;
    if(d.done>=0){if(d.all-d.done>=DRILL_END)endDrill();return;}
    if(d.step===0){d.moved+=mv;if(d.moved>=DRILL_MOVE)nextDrill(d);}
    else if(d.step===1){if(inp.focus)d.focusT++;if(d.focusT>=DRILL_FOCUS)nextDrill(d);}
    else if(d.step===2){drillBullets(state);if(inp.bomb){d.bombs++;drillWipe(state);nextDrill(d);}}
    if(d.t>=DRILL_STEP&&d.done<0)nextDrill(d);
  }
  function nextDrill(d){play('seal',state.player.x);d.step++;d.t=0;if(d.step===2)drillVolley(state);else state.n=0;drillHint(d.step===1?'arcade-focus':d.step===2?'arcade-bomb':'');if(d.step>=DRILL_TEXT.length)d.done=d.all;}
  /* 손가락만 있는 화면에는 키보드 이름 없이, 조금 더 큰 글자로(12-22) */
  var DRILL_TOUCH=['화면을 끌어 움직인다','[초능력]을 누른 채 움직이면 느려지고 피격점(가운데 점)만 맞는다','[필살]을 누르면 화면의 적 탄을 지운다'];
  function touchOnly(){try{return !!(global.matchMedia&&global.matchMedia('(hover:none) and (pointer:coarse)').matches);}catch(e){return false;}}
  /* 실습 쪽지(12-25): 찢은 한지 위에 세 단계의 붓 표, 지금 할 일 한 줄, 차오르는 붓 획. 판 위에서는 손가락(휴대폰)이나 글쇠(PC)가 먼저 해 보인다. */
  function drillKey(x,y,w,label,down){
    var B=global.HapilInkBrush;ctx.save();ctx.translate(x,y+(down?1.5:0));
    if(B&&B.note&&B.ready()){if(down){B.plate(ctx,-w/2-2,-13,w/2+2,13,{seed:2});B.plate(ctx,-w/2,-12,w/2,12,{seed:5});}else B.note(ctx,-w/2,-12,w,24,{seed:4});}
    else{ctx.fillStyle=down?INK_DARK:'#f2e8d2';ctx.fillRect(-w/2,-12,w,24);}
    ctx.font='700 13px '+SANS;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=down?'#fff3dc':INK_DARK;ctx.fillText(label,0,1);ctx.restore();
  }
  /* 손가락 끝: 굵기가 변하는 먹 획(바깥 먹과 안쪽 종이의 어긋난 두 모양)이고, 손목 쪽은 붓이 떨어지듯 가늘게 풀린다. 단추를 가리키는 손가락(.drill-cue::before, media/arcade-v43-ink/hud/finger.webp)과 같은 그림 */
  function drillFinger(x,y){
    var img=drillFinger.img;if(!img&&global.Image){img=drillFinger.img=new global.Image();img.src='media/arcade-v43-ink/hud/finger.webp';}
    if(img&&img.complete&&img.naturalWidth){ctx.save();ctx.translate(x,y);ctx.rotate(-.34);ctx.drawImage(img,-19,-5,38,76);ctx.restore();}
  }
  function drillShow(s,step,touch){
    var B=global.HapilInkBrush,q=s.tick,p=s.player;
    if(step===0){
      if(touch){var x=W/2+78*Math.sin(q/26),v=Math.cos(q/26),y=470;if(B&&B.ready()){ctx.globalAlpha=.55*Math.abs(v);B.dab(ctx,x-v*92,y+2,x,y+2,13,{seed:2,under:0});}ctx.globalAlpha=.92;drillFinger(x,y);}
      else{var on=Math.floor(q/28)%4;ctx.globalAlpha=.95;[['\u2190',-30,0],['\u2191',0,-28],['\u2192',30,0],['\u2193',0,0]].forEach(function(k,i){drillKey(W/2+k[1]*1.12,340+k[2],30,k[0],i===on);});}
    }else{
      if(!touch){var label=keyLabel(step===1?settings.keyFocus:settings.keyBomb),w;ctx.font='700 13px '+SANS;w=Math.max(28,ctx.measureText(label).width+18);ctx.globalAlpha=.95;drillKey(W/2,step===1?340:300,w+6,label,q%50<28);}
      if(step===1){ // 맞는 자리(가운데 점)를 양옆의 두 획이 짚어 준다
        var gap=15+3*Math.sin(q/9);ctx.globalAlpha=s.player.focus?1:.7;[-1,1].forEach(function(v){if(B&&B.ready())B.dab(ctx,p.x+v*(gap+22),p.y,p.x+v*gap,p.y,6,{tone:'red',seed:2+v});else{ctx.strokeStyle='#b02a1c';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(p.x+v*(gap+22),p.y);ctx.lineTo(p.x+v*gap,p.y);ctx.stroke();}});
      }
    }
    ctx.globalAlpha=1;
  }
  function drawDrill(s){
    var d=drill;if(!d)return;var i,step=Math.min(d.step,DRILL_TEXT.length-1),fin=d.done>=0,B=global.HapilInkBrush,brush=!!(Ink&&B&&B.note&&B.ready()),touch=touchOnly(),x0=22,y0=136,bw=W-44,bh=126;
    if(fin&&d.bombs&&d.all-d.done<DRILL_SHOW)return; // 처음 써 본 필살의 이름 띠와 연출을 쪽지가 가리지 않게 비켜 준다
    if(Ink&&Ink.raw)Ink.raw(1);ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(brush)B.note(ctx,x0,y0,bw,bh,{seed:6});else{ctx.fillStyle=Ink?'rgba(244,236,218,.95)':'rgba(10,10,22,.86)';ctx.fillRect(x0,y0,bw,bh);}
    var tx=Ink?'rgba(30,24,20,.95)':'#f6ead2',dim=Ink?'rgba(30,24,20,.62)':'rgba(246,234,210,.72)',red='#a8301f';
    ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='700 11px '+SERIF;ctx.fillStyle=dim;ctx.fillText(localText('조작 실습 · 남은 {n}초',{n:Math.max(0,Math.ceil((DRILL_STEP*3-d.all)/60))}),W/2,y0+19);
    for(i=0;i<DRILL_TEXT.length;i++){
      var cx=W/2+(I18n.rtl?1-i:i-1)*98,on=i===step&&!fin,ok=i<d.step,label=i===1?T('focus'):localText(DRILL_TEXT[i][0]);ctx.font='700 15px '+SERIF;var lw=Math.min(84,ctx.measureText(label).width);
      if(on&&brush){B.plate(ctx,cx-lw/2-14,y0+26,cx+lw/2+14,y0+54,{seed:i+1});B.plate(ctx,cx-lw/2-10,y0+28,cx+lw/2+10,y0+52,{seed:i+5});}
      ctx.fillStyle=on&&brush?'#fff3dc':on?tx:dim;ctx.fillText(label,cx,y0+45,84);
      if(ok){ctx.strokeStyle=red;ctx.lineWidth=3.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx+lw/2+1,y0+36);ctx.lineTo(cx+lw/2+6,y0+43);ctx.lineTo(cx+lw/2+16,y0+27);ctx.stroke();} // 해낸 단계는 인주 붓으로 표시한다
    }
    var line=fin?localText('준비 끝 — 곧 1스테이지가 시작된다'):localText(touch?DRILL_TOUCH[step]:DRILL_TEXT[step][1]);ctx.font='600 14px '+SANS;var rows=wrapText(line,bw-36),size=14;if(rows.length>2){size=12;ctx.font='600 12px '+SANS;rows=wrapText(line,bw-28);}
    ctx.fillStyle=tx;rows.forEach(function(r,k){ctx.fillText(r,W/2,y0+(rows.length>1?75:83)+k*(size+4));});
    if(!fin&&step<2){var k=step===0?Math.min(1,d.moved/DRILL_MOVE):Math.min(1,d.focusT/DRILL_FOCUS),l=x0+30,r=x0+bw-30;
      if(brush){ctx.globalAlpha=.16;B.dab(ctx,l,y0+113,r,y0+113,8,{seed:1,under:0});ctx.globalAlpha=1;if(k>.02)B.dab(ctx,l,y0+113,l+(r-l)*k,y0+113,9,{tone:'red',seed:1,under:0});}
      else{ctx.fillStyle='rgba(128,110,90,.3)';ctx.fillRect(l,y0+111,r-l,4);ctx.fillStyle=red;ctx.fillRect(l,y0+111,(r-l)*k,4);}}
    if(!fin)drillShow(s,step,touch);
    ctx.restore();if(Ink&&Ink.raw)Ink.raw(-1);
    if(step===1&&!fin&&s.player.focus){ctx.save();ctx.fillStyle='#b02a1c';ctx.globalAlpha=.9;ctx.fillRect(s.player.x-1.5,s.player.y-1.5,3,3);ctx.restore();} // 저속 단계: 맞는 자리(피격점)를 짚어 준다(플레이어를 돕는 표시라 인주색)
  }
  function pause(){if(mode==='playing'||mode==='story'){pauseReturn=mode;setMode('paused');}}
  /* ── 챕터 ── 카드는 자동 검사 브라우저에서는 뜨지 않는다(?chapter=1 이면 뜬다, ?chapter=0 이면 끈다): 기존 화면 검사가 1스테이지 진행을 본다. */
  function chapterCardsOn(){
    if(!Chapters||!chapterCard)return false;var q=/[?&]chapter=([01])\b/.exec(global.location&&global.location.search||'');if(q)return q[1]==='1';
    return !(global.navigator&&global.navigator.webdriver);
  }
  function chapterStats(part){
    var row=Chapters.summary(Arcade.STAGES,progress,chapterLog,function(i){return Progress.canPlay(progress,i);})[part-1];if(!row)return '';
    return localText('스테이지 {cleared}/{total} · 별 {stars}/{max}',{cleared:row.cleared,total:row.total,stars:row.stars,max:row.maxStars})+(row.complete&&row.levelName?' · '+localText('{level} 완주',{level:T(['','gentle','normal','hell','handicap'][row.level])}):'');
  }
  function placeOf(index){var lp=loopOf(index),k=lp||('bg-'+themeOf(index).bg);return listed(k)?fileOf(k):'';} // 다음 챕터 첫 무대의 배경을 카드 먹 면 뒤에 옅게(공간이 바뀐다는 단서)
  function beginSpec(part,lines){var c=Chapters.list(Arcade.STAGES)[part-1];if(!c)return null;var op=lines||Chapters.opening(Arcade.STAGES,part);return {part:part,title:c.title,numeral:c.numeral,lines:op&&op.lines?op.lines.slice(0,3):[],speaker:op&&op.speaker,firstStage:Arcade.STAGES[c.first].name,place:placeOf(c.first)};}
  /* 앞 챕터의 끝(낙관)과 다음 챕터의 시작(먹 번짐·제목·정본 연결 장면). to 가 0 이면 끝만, from 이 0 이면 시작만. done 이 없으면 판으로 돌아간다. */
  function openChapterCard(from,to,done,endLines){
    if(!chapterCardsOn()){if(done)done();return false;}
    var spec={lite:!!settings.lowQuality};
    if(from){var c=Chapters.list(Arcade.STAGES)[from-1];spec.end={part:from,title:c.title,stats:chapterStats(from),saved:saveOk,final:from===Chapters.count()&&!to};if(to&&state&&state.player)spec.end.refill={hp:state.player.hp,max:state.player.maxHp,power:state.power,bomb:state.bombLevel};} // 다음 챕터로 넘어가면 엔진이 목숨을 가득 채운다(partHeal -1) — 카드에 보여 준다
    if(to)spec.begin=beginSpec(to);else if(endLines){var tt=String(endLines.title||'').split(' — ');spec.begin={part:from,kicker:tt.length>1?tt[0]:'',title:tt.length>1?tt[1]:tt[0],numeral:'合',lines:endLines.lines.slice(0,3),speaker:endLines.speaker,final:true,place:placeOf(Arcade.STAGES.length-1)};} // 마지막 챕터를 마치면 정본 최종장 문장으로 닫는다
    chapterReturn=done||null;clearInput();
    var ok=chapterCard.show(spec,function(){var d=chapterReturn;chapterReturn=null;accumulator=0;lastStamp=0;if(d)d();else if(state)setMode('playing');});
    if(ok)setMode('chapter');return ok;
  }
  function chapterSound(kind){if(kind==='end'){play('seal');shake=0;}else play('phaseBreak',W/2);}
  function openGrove(){
    if(!Grove||!grove)return;setMode('grove');
    groveView=Grove.mount(document,$('arcade-grove-body'),grove,{changed:function(g){Grove.save(g);},sound:function(k){play(k==='fruit'?'seal':k==='petal'?'graze':k==='feed'?'item':'clockChime');}});
  }
  function drawChapters(){
    if(!Chapters)return;var rows=Chapters.summary(Arcade.STAGES,progress,chapterLog,function(i){return Progress.canPlay(progress,i);});
    Chapters.renderList(document,$('arcade-chapter-list'),rows,{restart:function(part){var c=rows[part-1];if(c&&Progress.canPlay(progress,c.first))chooseHero({stage:c.first,practice:true,chapter:part});},resume:function(stage){if(Progress.canPlay(progress,stage))chooseHero({stage:stage,practice:true});}});
    var done=rows.filter(function(r){return r.complete;}).length,cur=rows.filter(function(r){return r.open&&!r.complete;})[0];
    $('chapter-summary').textContent=localText('마친 챕터 {n} / {total}',{n:done,total:rows.length})+(cur?' · '+localText('지금 제{n}부 「{title}」',{n:cur.part,title:localText(cur.title)}):done===rows.length?' · '+localText('모든 챕터를 마쳤습니다'):'');
  }
  function openChapters(){
    if(!Chapters)return;drawChapters();
    paintSaveState();
    setMode('chapters');
  }
  function paintSaveState(){
    var el=$('chapter-save-state');if(!el)return;
    var t=lastSaveAt?new Date(lastSaveAt).toLocaleString(I18n.lang||'ko',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    el.textContent=saveOk?localText('스테이지를 깨거나 보스를 쓰러뜨리면 자동 저장됩니다. 세이브 파일로 다른 기기에 옮길 수 있습니다.')+(t?' · '+localText('마지막 저장 {time}',{time:t}):''):T('noSave');
  }
  function goTitle(){bankSap(state);saveExpedition(state,true);if(mode==='partyRest'&&global.HapilPartyStop)global.HapilPartyStop.close();castBeat=null;casts.length=emblems.length=0;wantFx('');story=null;storyArrivalActor='';if(global.HapilEyes)global.HapilEyes.clear();if(loadedStage>=0)releaseStage(loadedStage,-1);state=null;toast=null;refreshTitle();setMode('title');}
  /* 보스 도록(arcade-bossbook-v43.js): 쓰러뜨린 보스라면 어느 스테이지든 다시 싸운다. 예전에는 52곳 가운데 26곳만 골랐는데, 모든 스테이지에 본보스가 생긴 뒤에도 그대로였다(12-25). */
  function bossStages(){
    var Book=global.HapilBossBook;if(!Book)return;
    Book.open({stages:Arcade.STAGES,cleared:progress.cleared,stars:progress.stars,text:localText,starText:starText,
      name:function(i){return localText(segName(Arcade.SEGMENTS.filter(function(g){return g.stage===i&&g.kind==='card'&&!g.mid;}).pop()));}, // 마지막 모습의 이름(10: 초천사 → 루시퍼). 초상도 그 모습이다
      start:function(i){start({stage:i,bossOnly:true});}});
  }
  // 스테이지 선택: 부별로 묶고, 잠긴 스테이지는 고를 수 없다. 깬 스테이지에는 별을 단다.
  function fillStages(){
    var select=$('arcade-stage-select'),open=Progress.unlocked(progress),groups={},resume=Progress.resume(progress);select.textContent='';
    Arcade.STAGES.forEach(function(g,i){
      var group=groups[g.part];if(!group){group=groups[g.part]=document.createElement('optgroup');group.label=localText('제{n}부',{n:g.part});select.appendChild(group);}
      var option=document.createElement('option'),done=progress.cleared.indexOf(i)>=0,can=Progress.canPlay(progress,i);option.value=String(i);
      option.textContent=(i+1)+'. '+(can||done?localText(g.name):'■■■■ · '+localText('잠김'))+(done?' '+starText(progress.stars[i]||1):''); option.disabled=!can; // 잠긴 스테이지 이름도 가린다(스포 방지, 사용자 11-20). 예전에는 disabled 가 주석 뒤에 붙어 잠긴 칸도 고를 수 있었다(11-26 실플레이 검수)
      group.appendChild(option);
    });
    select.value=String(Math.min(open,resume));
    if(select.parentNode&&select.parentNode.classList)select.parentNode.hidden=open===0&&!progress.cleared.length; // 처음 켠 사람에게는 고를 스테이지가 하나뿐이다: '처음부터'와 같은 일을 하는 줄을 숨긴다(출시 전 점검 12-22)
  }
  function midway(){return Mobile&&Mobile.checkpoint?Mobile.checkpoint(Progress.resume(progress),difficulty):null;}
  function refreshTitle(){
    var run=activeExpedition(),resume=run?expeditionStage(run)-1:Progress.resume(progress),mid=run?null:midway(),any=!!run||progress.cleared.length>0||!!mid,cont=$('arcade-continue'),begin=$('arcade-start');
    cont.hidden=!any;cont.textContent=T(mid&&mid.seg!==Arcade.STAGES[resume].first?'continueMid':'continueStage',{n:resume+1});
    $('continue-note').textContent=any?localText(Arcade.STAGES[resume].name):'';$('continue-note').hidden=!any;
    cont.className=any?'primary':'';begin.className=any?'':'primary';
    $('title-best').textContent=pad(best);$('title-stars').textContent=String(Progress.totalStars(progress));$('title-stars-max').textContent=String(Arcade.STAGES.length*3);
    $('arcade-keepsakes').textContent=T('keepsakesCount',{n:progress.rewards.length,max:Arcade.STAGES.length});
    if($('arcade-chapters')){if(Chapters){var cs=Chapters.summary(Arcade.STAGES,progress,chapterLog,function(i){return Progress.canPlay(progress,i);});$('arcade-chapters').textContent=localText('챕터 기록 {n}/{max}',{n:cs.filter(function(r){return r.complete;}).length,max:cs.length});}else $('arcade-chapters').hidden=true;}
    if($('arcade-grove')){if(Grove&&grove){var gn=Grove.next(grove);$('arcade-grove').textContent=localText('성장나무 · 왜곡 {chance}',{chance:difficulty==='handicap'?localText('없음 (핸디캡)'):Grove.chancePct(grove)+'%'})+(gn&&grove.sap>=gn.need?' · '+localText('꽃 준비'):'');}else $('arcade-grove').hidden=true;}
    $('save-note').hidden=saveOk;
    fillStages();
  }
  function setDifficulty(next){
    if(!Arcade.DIFFICULTY[next])next='normal';difficulty=next;var rule=Object.assign({},Arcade.DIFFICULTY[difficulty]);if(Arcade.livesFor)rule.hp=Arcade.livesFor(difficulty,compact,true);$('difficulty-note').textContent=T(NOTES[difficulty],{hp:rule.hp,bombs:rule.bombs,minutes:Arcade.PACING&&Arcade.PACING[difficulty]?Arcade.PACING[difficulty].nominalMinutes:({gentle:60,normal:90,hell:120})[difficulty]}).split(' · ').map(function(v){return v.length>20?v:v.replace(/ /g,'\u00a0').replace(/·/g,'\u2060·\u2060');}).join('\u00a0· '); // 짧은 마디는 줄 가운데에서 끊지 않는다
    document.querySelectorAll('[data-difficulty]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.difficulty===difficulty));});
    if(global.HapilPartySetDifficulty)global.HapilPartySetDifficulty(difficulty);
    syncHandicapSpeed();
  }
  /* 핸디캡 적 탄속 배율(사용자 11-26): 핸디캡을 고르면 난이도 줄 아래에 ×1~×6 줄이 열린다. 값은 플레이 설정에 저장된다 */
  function syncHandicapSpeed(){var row=$('handicap-speed');if(!row)return;row.hidden=difficulty!=='handicap';var v=settings.handicapSpeed||1;
    row.querySelectorAll('[data-bullet-speed]').forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.bulletSpeed===v));});
    var n=$('handicap-speed-note');if(n){n.hidden=row.hidden;n.textContent=T('handicapSpeedNote',{x:v});}}
  // 기념물 격자: 얻은 것만 그림을 보이고, 못 얻은 칸은 가린다. 화면을 닫으면 그림을 버린다.
  function openKeepsakes(){
    var grid=$('arcade-keepsake-grid');grid.textContent='';
    Arcade.STAGES.forEach(function(g){
      var cell=document.createElement('div'),got=progress.rewards.indexOf(g.reward.key)>=0;cell.className='keepsake'+(got?'':' locked');
      var key='reward-'+g.reward.key;
      if(got){
        var rewardName=localText(g.reward.name);cell.title=rewardName;cell.setAttribute('aria-label',rewardName);
        var e=manifest&&manifest[fileOf(key).slice(ART_DIR.length)],frames=e&&Math.floor(Number(e.frames));
        if(frames>1&&e.cell&&!failed[key]){var art=document.createElement('div');art.className='sheet';art.style.backgroundImage='url("'+fileOf(key)+'")';art.style.backgroundSize=(frames*100)+'% 100%';art.style.aspectRatio=Number(e.cell[0])+'/'+Number(e.cell[1]);cell.appendChild(art);}
        else if(listed(key)&&!failed[key]){var img=document.createElement('img');img.alt=rewardName;img.decoding='async';img.loading='lazy';img.onerror=function(){failed[key]=true;img.remove();cell.textContent=rewardName;};img.src=fileOf(key);cell.appendChild(img);}
        else cell.textContent=rewardName;
      }else{
        cell.setAttribute('aria-label',localText('아직 얻지 못함'));
        // 못 얻은 칸: 이름은 감추고 먹 실루엣만 흐리게. 여러 칸짜리 시트이거나 그림이 없으면 물음표
        var lockedEntry=manifest&&manifest[fileOf(key).slice(ART_DIR.length)];
        if(listed(key)&&!failed[key]&&!(lockedEntry&&Number(lockedEntry.frames)>1)){var shade=document.createElement('img');shade.alt='';shade.className='shade';shade.decoding='async';shade.loading='lazy';shade.onerror=function(){shade.remove();cell.textContent='?';};shade.src=fileOf(key);cell.appendChild(shade);}
        else cell.textContent='?';
      }
      grid.appendChild(cell);
    });
    $('keepsake-count').textContent=progress.rewards.length+' / '+Arcade.STAGES.length+(progress.rewards.length?'':' · '+localText('스테이지를 깨면 그곳의 물건이 하나씩 놓입니다.'));
    setMode('keepsakes');paintAlbum();
  }
  function clearKeepsakes(){albumRun++;var album=$('arcade-album-grid');if(album&&album.firstChild)album.textContent='';var grid=$('arcade-keepsake-grid');if(grid&&grid.firstChild)grid.textContent='';}
  /* 설정은 진행 기록과 별도로 저장한다. 소리·화질 변경은 일시정지 상태를 바꾸지 않는다. */
  var BOOLEAN_SETTINGS=['music','sfx','hitSound','screenShake','haptics','inkRedShots','lowQuality'];
  function loadSettings(){
    var saved=null;try{saved=JSON.parse(global.localStorage.getItem(SETTINGS_KEY)||'null');}catch(e){}
    if(!saved||typeof saved!=='object')return;
    BOOLEAN_SETTINGS.forEach(function(k){if(typeof saved[k]==='boolean')settings[k]=saved[k];});
    ['musicVolume','sfxVolume'].forEach(function(k){if(typeof saved[k]==='number'&&isFinite(saved[k]))settings[k]=Math.max(0,Math.min(1,saved[k]));});
    // 사용자 11-20 "초능력설정 기본 7": 예전 저장값(abilityV 없음)의 0은 옛 기본값이라 7로 올리고, 0이 아닌 값은 사용자가 고른 것이니 그대로 둔다. 이후로는 0(끔)도 그대로 저장된다.
    ['abilityMemory','abilitySeoha'].forEach(function(k){if(typeof saved[k]==='number'&&isFinite(saved[k])){var v=Math.max(0,Math.min(7,Math.round(saved[k])));settings[k]=saved.abilityV>=2||v>0?v:7;
      if(k==='abilitySeoha'&&!(saved.abilityV>=3))settings[k]=Math.ceil(settings[k]*SEOHA_MAX/7);}}); // 서하 7단계→3단계(사용자 11-20): 옛 1~2→1, 3~4→2, 5~7→3, 끔은 끔
    settings.abilitySeoha=Math.min(SEOHA_MAX,settings.abilitySeoha);
    // Keep a separate preference. v1/v2 had the original 0..7 scale; v3 shared the trainee cap.
    // A v3 top-step choice returns to the awakened top step, but 0..2 and the trainee value stay unchanged.
    if(typeof saved.abilitySeohaB==='number'&&isFinite(saved.abilitySeohaB))settings.abilitySeohaB=clampAbility(saved.abilitySeohaB,'seoha-b');
    else if(!(saved.abilityV>=4)&&typeof saved.abilitySeoha==='number'&&isFinite(saved.abilitySeoha)){
      var old=clampAbility(saved.abilitySeoha,'seoha-b');settings.abilitySeohaB=saved.abilityV>=3?(old>=SEOHA_MAX?clampAbility(7,'seoha-b'):old):saved.abilityV>=2||old>0?old:clampAbility(7,'seoha-b');}
    ['keyFocus','keyBomb'].forEach(function(k){if(typeof saved[k]==='string'&&keyOk(saved[k]))settings[k]=saved[k];});
    if(typeof saved.handicapSpeed==='number')settings.handicapSpeed=Arcade.handicapSpeed?Arcade.handicapSpeed(saved.handicapSpeed):1; // 핸디캡 적 탄속 배율 1~6
    if(settings.keyFocus===settings.keyBomb){settings.keyFocus=KEY_DEFAULTS.keyFocus;settings.keyBomb=KEY_DEFAULTS.keyBomb;} // 저장값이 겹치면 기본값
    lite=settings.lowQuality;
  }
  /* 능력조절: 기억사수 출력조절(피해↑·적탄↑), 서하 시간제어(적탄↓·이동↓). 엔진 수치는 Arcade.abilityOf 가 정한다 */
  var SEOHA_MAX=Arcade.SEOHA_ABILITY_MAX||3; // 서하 시간제어 단계 수(엔진이 정한다)
  function abilityKey(hero){return hero==='seoha-b'?'abilitySeohaB':hero==='seoha'?'abilitySeoha':'abilityMemory';}
  function clampAbility(value,hero){return Math.max(0,Math.min(Arcade.abilityMax({hero:hero}),Math.round(Number(value)||0)));}
  function abilityFor(hero){return settings[abilityKey(hero)];}
  function controlHero(){return state?state.hero:selectedHero;}
  function seohaControlHero(){return controlHero()==='seoha-b'?'seoha-b':'seoha';} // union uses the trainee control, not the separately selectable form
  function abilityText(k,hero){var lv=abilityFor(hero)|0,o=$('value-'+k),n=$('note-'+k),seoha=isSeoha(hero);
    if(o)o.textContent=lv?T('abilityStep',{n:lv}):T('abilityOff');
    if(n){if(!lv)n.textContent=T('abilityOffNote');else{var a=Arcade.abilityOf&&Arcade.abilityOf({hero:hero,ability:lv,player:{}},true);
      n.textContent=seoha?T('abilityTimeNote',{s:Math.round((1-(a?a.bulletSpeed:1))*100)}):T('abilityPowerNote',{d:Math.round(((a?a.damage:1)-1)*100),s:Math.round(((a?a.bulletSpeed:1)-1)*100)});}}}
  function syncAbility(){
    var hero=controlHero(),sh=seohaControlHero(),rm=$('ability-row-memory'),rs=$('ability-row-seoha'),el=$('setting-abilitySeoha'),memory=$('setting-abilityMemory');
    if(memory)memory.value=String(abilityFor('memory'));
    if(el){var max=Arcade.abilityMax({hero:sh}),labelKey=sh==='seoha-b'?'abilityTimeAwakened':'abilityTime';
      el.max=String(max);el.value=String(abilityFor(sh));el.style.setProperty('--steps',String(max));el.dataset.i18nLabel=labelKey;el.setAttribute('aria-label',T(labelKey));
      var label=$('label-abilitySeoha');if(label){label.dataset.i18n=labelKey;label.textContent=T(labelKey);}}
    abilityText('abilityMemory','memory');abilityText('abilitySeoha',sh);
    if(rm)rm.dataset.active=String(!isSeoha(hero)||!!(state&&state.union));if(rs)rs.dataset.active=String(isSeoha(hero));var rt=$('ability-trade-seoha');if(rt)rt.dataset.active=String(isSeoha(hero));
    if(state&&Arcade.setAbility){Arcade.setAbility(state,abilityFor(state.hero));state.memoryAbility=settings.abilityMemory;}}
  function unlockAudio(){if(fx&&fx.unlock)fx.unlock();if(global.HapilMusic&&global.HapilMusic.unlock)global.HapilMusic.unlock();}
  function syncSettings(){
    BOOLEAN_SETTINGS.forEach(function(k){var e=$('setting-'+k);if(e)e.checked=settings[k];});
    ['musicVolume','sfxVolume'].forEach(function(k){var e=$('setting-'+k),o=$('value-'+k),v=Math.round(settings[k]*100);if(e)e.value=String(v);if(o)o.textContent=v+'%';});
    syncAbility();refreshKeyLabels();
    var sound=$('arcade-sound');if(sound){var on=settings.music||settings.sfx;sound.textContent=T(on?'soundOn':'soundOff');sound.setAttribute('aria-pressed',String(on));}
  }
  function applySettings(save){
    if(save)try{global.localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));}catch(e){}
    if(fx){if(fx.setEnabled)fx.setEnabled(settings.sfx);if(fx.setVolume)fx.setVolume(settings.sfxVolume);}
    if(global.HapilMusic){if(global.HapilMusic.setVolume)global.HapilMusic.setVolume(settings.musicVolume);if(global.HapilMusic.setEnabled)global.HapilMusic.setEnabled(settings.music);global.HapilMusic.update(musicMode(),state,settings.music);}
    else if(music){music.volume=.2*settings.musicVolume;if(!settings.music||settings.musicVolume===0)music.pause();else if(mode==='playing'){try{var p=music.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}}
    if(Ink&&Ink.setLite)Ink.setLite(lite);
    if(HeroFx&&HeroFx.setInkRed)HeroFx.setInkRed(settings.inkRedShots);
    syncSettings();syncStoryFx();
  }
  /* 메뉴 소리(12-24): 책장이 넘어가는 곳은 종이, 출격과 확정은 도장, 나머지 단추는 작은 붓 두드림. 전투 중의 단추(필살·초능력·일시정지)는 제 소리가 있어 뺀다. */
  var STAMP_KEYS='#hero-select-confirm,[data-slot],.sv-body .primary,#arcade-continue,#arcade-boss-start,#arcade-boss-retry,#arcade-retry,#arcade-spell-retry,#arcade-revive-go,#grove-feed,#grove-feed-all',
    PAGE_KEYS='#arcade-start,#arcade-stage-go,#story-next,#story-skip,#story-replay,#arcade-boss-open,#boss-parts button,#arcade-chapters,#arcade-save-open,#arcade-save-pause,#chapter-save-open,#arcade-keepsakes,#arcade-grove,#arcade-party-prepare,#arcade-home,#arcade-quit,#hero-select-cancel,[id^="arcade-rules"],[id$="-back"],[id$="-close"],summary,a[href]';
  function menuSound(e){
    if(mode==='playing'||!e.isTrusted)return;var b=e.target&&e.target.closest&&e.target.closest('button,summary,a[href],input[type=checkbox]');if(!b||b.disabled)return;
    unlockAudio();play(b.matches(STAMP_KEYS)?'uiStamp':b.matches(PAGE_KEYS)?'uiPage':'uiTap');
  }
  function canBuzz(){var n=global.navigator;return !!n&&typeof n.vibrate==='function'&&!!(global.matchMedia&&global.matchMedia('(pointer:coarse)').matches);} // 진동 설정은 진짜로 울릴 수 있는 기기에서만 보인다(아이폰 사파리·PC 는 지원하지 않는다)
  function bindSettings(){
    show('setting-haptics-row',canBuzz());if(document.addEventListener)document.addEventListener('click',menuSound,true);
    bindKeySettings();
    BOOLEAN_SETTINGS.forEach(function(k){var e=$('setting-'+k);if(!e)return;e.addEventListener('change',function(){settings[k]=!!e.checked;
      if(k==='lowQuality'){writeQualityMemo('user');scaleCap=2;lite=settings.lowQuality;if(Ink&&Ink.setLite)Ink.setLite(lite);framesSeen=0;seenMs=0;frameMs=16;fit();buildSprites();if(state)initFx(themeOf(state.stageIndex).fx,state.stageIndex);}
      applySettings(true);if(k==='music'||k==='sfx')unlockAudio();});});
    ['musicVolume','sfxVolume'].forEach(function(k){var e=$('setting-'+k);if(!e)return;e.addEventListener('input',function(){settings[k]=Math.max(0,Math.min(1,Number(e.value)/100||0));applySettings(true);unlockAudio();});});
    ['abilityMemory','abilitySeoha'].forEach(function(k){var e=$('setting-'+k);if(!e)return;e.addEventListener('input',function(){var hero=k==='abilitySeoha'?seohaControlHero():'memory';settings[abilityKey(hero)]=clampAbility(e.value,hero);applySettings(true);});});
  }

  /* 키 바꾸기(사용자 11-20 "초능력키랑 필살기(폭탄키) 임의로 다른키로 바꾸기 가능하게"): PC 키보드 전용. 키는 물리 위치(e.code)로 저장해 한글 입력기가 켜져도 같은 키로 읽는다.
     Shift·Ctrl·Alt 는 좌우를 같은 키로 본다. 이동(방향키·WASD)·Esc·Enter·Space·Tab 등 다른 기능과 겹치는 키는 막고, 초능력↔필살 서로 겹치면 맞바꾼다. 모바일 버튼은 그대로. */
  var KEY_DEFAULTS={keyFocus:'Shift',keyBomb:'KeyX'},KEY_RESERVED=/^(Escape|Enter|NumpadEnter|Space|Tab|Backspace|Delete|ContextMenu|Meta|Arrow(Up|Down|Left|Right)|Key[WASD]|F\d{1,2}|CapsLock|NumLock|ScrollLock|Pause|PrintScreen|Dead|Process|Unidentified)$/;
  function keyToken(e){
    var c=e.code,k=e.key;
    if(c&&c!=='Unidentified'){var m=/^(Shift|Control|Alt|Meta)(Left|Right)$/.exec(c);return m?m[1]:c;}
    if(k==='Shift'||k==='Control'||k==='Alt'||k==='Meta')return k;
    if(k===' ')return 'Space';
    if(typeof k==='string'&&k.length===1){var u=k.toUpperCase();return /^[A-Z]$/.test(u)?'Key'+u:/^[0-9]$/.test(u)?'Digit'+u:k;}
    return k||'';
  }
  /* 움직이는 글쇠는 자리(e.code)로 읽는다: 한글 입력 상태에서는 e.key 가 'ㅈㅁㄴㅇ'나 'Process' 로 와서 WASD 로 움직일 수 없었다(12-31). 자리로 모르는 것(숫자판 화살표 등)만 글자로 읽는다. */
  var MOVE_CODES={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'};
  function moveKey(e){
    var k=e.key||'';if(MOVE_CODES[e.code])return MOVE_CODES[e.code];
    k=k.length===1?k.toLowerCase():k;return ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].indexOf(k)>=0?k:'';
  }
  function keyOk(t){return typeof t==='string'&&t.length>0&&t.length<=24&&!KEY_RESERVED.test(t);}
  function keyLabel(t){
    var m;if(t==='Shift')return 'Shift';if(t==='Control')return 'Ctrl';if(t==='Alt')return 'Alt';
    if((m=/^Key([A-Z])$/.exec(t)))return m[1];if((m=/^Digit(\d)$/.exec(t)))return m[1];if((m=/^Numpad(\w+)$/.exec(t)))return 'Num '+m[1].replace('Add','+').replace('Subtract','-').replace('Multiply','*').replace('Divide','/').replace('Decimal','.');
    return {Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',Insert:'Ins',Home:'Home',End:'End',PageUp:'PgUp',PageDown:'PgDn'}[t]||String(t);
  }
  var keyCapture=null,keyNoteId='',keyNoteVars=null;
  function refreshKeyLabels(){
    var f=keyLabel(settings.keyFocus),b=keyLabel(settings.keyBomb),i;
    var els=document.querySelectorAll?document.querySelectorAll('[data-keyl]'):[];
    for(i=0;i<els.length;i++)els[i].textContent=els[i].getAttribute('data-keyl')==='bomb'?b:f;
    DRILL_TEXT[1][1]=T('drillFocus',{k:f});DRILL_TEXT[2][1]=T('drillBomb',{k:b});
    var bf=$('key-focus'),bb=$('key-bomb'),note=$('key-note');
    if(bf)bf.textContent=keyCapture==='keyFocus'?T('keyPress'):f;if(bb)bb.textContent=keyCapture==='keyBomb'?T('keyPress'):b;
    if(bf)bf.setAttribute('aria-pressed',String(keyCapture==='keyFocus'));if(bb)bb.setAttribute('aria-pressed',String(keyCapture==='keyBomb'));
    if(note)note.textContent=keyNoteId?T(keyNoteId,keyNoteVars):'';
  }
  function flashKeys(){['key-focus','key-bomb'].forEach(function(id){var b=$(id);if(!b||!b.classList||!b.classList.remove)return;b.classList.remove('flash');void b.offsetWidth;b.classList.add('flash');});}
  function endKeyCapture(note){keyCapture=null;keyNoteId=note||'';keyNoteVars=null;refreshKeyLabels();}
  function assignKey(name,tok){
    var other=name==='keyFocus'?'keyBomb':'keyFocus';
    if(!keyOk(tok)){keyNoteId='keyReserved';keyNoteVars={k:keyLabel(tok)};return false;}
    if(settings[name]===tok){keyNoteId='';return true;}
    if(settings[other]===tok){settings[other]=settings[name];settings[name]=tok;keyNoteId='keySwapped';keyNoteVars={k:keyLabel(tok),o:keyLabel(settings[other])};}
    else{settings[name]=tok;keyNoteId=name==='keyFocus'?'keyChangedFocus':'keyChangedBomb';keyNoteVars={k:keyLabel(tok)};}
    if(settings.keyFocus===settings.keyBomb){settings.keyFocus=KEY_DEFAULTS.keyFocus;settings.keyBomb=KEY_DEFAULTS.keyBomb;}
    return true;
  }
  function onKeyCaptureDown(e){
    if(!keyCapture)return;
    e.preventDefault();if(e.stopImmediatePropagation)e.stopImmediatePropagation();if(e.repeat)return;
    var tok=keyToken(e);
    if(tok==='Escape'){endKeyCapture('keyCancel');return;}
    var name=keyCapture;if(!assignKey(name,tok)){refreshKeyLabels();return;} // 안 되는 키는 안내만 하고 계속 기다린다
    keyCapture=null;applySettings(true);flashKeys();
  }
  function bindKeySettings(){
    var bf=$('key-focus'),bb=$('key-bomb'),br=$('key-reset');if(!bf||!bb)return;
    function arm(name){return function(){if(keyCapture===name){endKeyCapture('');return;}keyCapture=name;keyNoteId='keyWait';keyNoteVars=null;refreshKeyLabels();};}
    bf.addEventListener('click',arm('keyFocus'));bb.addEventListener('click',arm('keyBomb'));
    [bf,bb].forEach(function(b){b.addEventListener('blur',function(){if(keyCapture)endKeyCapture('');});});
    if(br)br.addEventListener('click',function(){keyCapture=null;settings.keyFocus=KEY_DEFAULTS.keyFocus;settings.keyBomb=KEY_DEFAULTS.keyBomb;keyNoteId='keyDefaulted';keyNoteVars=null;applySettings(true);});
    document.addEventListener('keydown',onKeyCaptureDown,true);
  }
  function syncFocusButton(){var b=$('arcade-focus'),on=!!(keys.focus||focusHeld||focusLatched);if(b){b.setAttribute('aria-pressed',String(on));var label=b.querySelector&&b.querySelector('.pad-label');(label||b).textContent=T(on?'focusActive':'focus');}}
  function clearInput(){
    var move=finger.id,focus=focusPointer;keys={};finger.active=false;finger.id=null;focusPointer=null;focusHeld=focusLatched=false;bombQueued=bloomQueued=false;
    try{if(move!==null)$('arcade-stage').releasePointerCapture(move);}catch(e){}
    try{if(focus!==null)$('arcade-focus').releasePointerCapture(focus);}catch(e){}
    syncFocusButton();
  }
  var fieldRect=null; // 이동 중에는 판 위치를 다시 재지 않는다: 매 pointermove 마다 getBoundingClientRect 가 레이아웃을 강제해 입력이 늦어지던 것(모바일 최적화 11-21). 짚을 때·크기 바뀔 때 새로 잰다
  function fieldPoint(e,fresh){if(fresh||!fieldRect||!fieldRect.width){if(Impact)Impact.flat(canvas);fieldRect=canvas.getBoundingClientRect();}var rect=fieldRect;return {x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height};}
  function devLabel(){var d=$('arcade-dev');d.textContent=T(devMode?'devOn':'devOff');d.setAttribute('aria-pressed',String(devMode));}
  function bind(){
    document.querySelectorAll('[data-bullet-speed]').forEach(function(button){button.addEventListener('click',function(){settings.handicapSpeed=Arcade.handicapSpeed?Arcade.handicapSpeed(button.dataset.bulletSpeed):1;applySettings(true);syncHandicapSpeed();});});
    document.querySelectorAll('[data-difficulty]').forEach(function(button){button.addEventListener('click',function(){setDifficulty(button.dataset.difficulty);progress.difficulty=difficulty;saveProgress();if(state===null)refreshTitle();});});
    $('arcade-continue').addEventListener('click',function(){
      var run=global.PartyExpedition&&activeExpedition();
      if(run){
        var stage=expeditionStage(run)-1,carry=run.carry,seg=carry&&carry.stage===stage&&carry.seg!==Arcade.STAGES[stage].first?carry.seg:undefined;
        start({expedition:run,stage:stage,segment:seg,hero:run.hero,chapter:carry&&carry.chapter,practice:true,carry:{},grown:carry});return;
      }
      var mid=midway();
      start(mid?{practice:true,soloCheckpoint:!(global.HapilPartyExplicitlyEnabled&&global.HapilPartyExplicitlyEnabled()),stage:mid.stage,segment:mid.seg===Arcade.STAGES[mid.stage].first?undefined:mid.seg,hero:heroId(mid.hero),carry:{hits:mid.hits,bombs:mid.bombs},grown:mid}
        :{practice:true,stage:Progress.resume(progress),hero:journeyHero});
    });
    $('arcade-start').addEventListener('click',function(){chooseHero({stage:0});});
    $('arcade-stage-go').addEventListener('click',function(){var i=Number($('arcade-stage-select').value);if(Progress.canPlay(progress,i))chooseHero({stage:i,practice:true});});
    $('arcade-boss-open').addEventListener('click',function(){bossStages();setMode('boss');});
    $('arcade-boss-start').addEventListener('click',function(){if(global.HapilBossBook)global.HapilBossBook.start();});
    $('arcade-boss-back').addEventListener('click',function(){setMode('title');});
    $('arcade-keepsakes').addEventListener('click',openKeepsakes);
    $('arcade-keepsake-back').addEventListener('click',function(){setMode('title');});
    if($('result-scroll')){$('result-scroll').addEventListener('click',function(){if(scrollView)openScroll(scrollView);});$('arcade-scroll-back').addEventListener('click',closeScroll);$('scroll-save').addEventListener('click',function(){sendScroll('save');});$('scroll-share').addEventListener('click',function(){sendScroll('share');});$('scroll-again').addEventListener('click',function(){var i=scrollView&&scrollView.r.stage;if(scrollView&&scrollView.from==='album'&&Progress.canPlay(progress,i))chooseHero({stage:i,practice:true});});}
    if($('arcade-spell-retry'))$('arcade-spell-retry').addEventListener('click',function(){var g=Number(this.dataset.seg);if(!Number.isInteger(g)||!Arcade.SEGMENTS[g])return;start({stage:Number(this.dataset.stage)||0,segment:g,spellOnly:true,practice:true,hero:state?state.hero:selectedHero});});
    if($('arcade-revive-go'))$('arcade-revive-go').addEventListener('click',acceptRevive);
    if($('arcade-revive-no'))$('arcade-revive-no').addEventListener('click',function(){declineRevive(state);});
    global.addEventListener('hapil-ad',function(ev){var open=!!(ev&&ev.detail&&ev.detail.open); // 웹판 광고가 떠 있는 동안 소리를 끈다(store-web-v43.js)
      if(open&&mode==='playing')pause();if(fx&&fx.suspend)fx.suspend(open||mode==='paused'||mode==='rules'||mode==='partyRest');if(global.HapilMusic&&global.HapilMusic.suspend)global.HapilMusic.suspend(open);});
    if($('arcade-ad-retry'))$('arcade-ad-retry').addEventListener('click',function(){
      var b=this,n=$('arcade-ad-note'),s=state,store=global.HapilStore;if(b.disabled||!store)return;b.disabled=true;
      var i=Number(b.dataset.stage)||0,boss=b.dataset.boss==='1';
      store.rewarded('retry_life').then(function(r){
        if(state!==s||mode!=='result')return;b.disabled=false;
        if(r&&r.rewarded){start({stage:i,practice:true,bossOnly:boss,hero:s?s.hero:selectedHero,grown:s,bonusLife:1});return;}
        b.hidden=true;if(n){n.hidden=false;n.textContent=localText(r&&(r.reason==='not_loaded'||r.reason==='unavailable'||r.reason==='error'||r.reason==='not_configured')?'지금은 광고를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.':'광고를 끝까지 보지 않아 하트를 받지 못했습니다.');}
      });
    });
    $('arcade-retry').addEventListener('click',function(){
      var i=Number(this.dataset.stage)||0,ch=Number(this.dataset.chapter)||0;
      start({stage:i,practice:true,bossOnly:this.dataset.boss==='1',chapter:ch||undefined,hero:state?state.hero:selectedHero,grown:state});
    });
    if($('arcade-boss-retry'))$('arcade-boss-retry').addEventListener('click',function(){
      var g=Number(this.dataset.seg),s=state;if(!s||!Arcade.SEGMENTS[g])return;
      start({stage:Number(this.dataset.stage)||0,segment:g,practice:true,soloCheckpoint:true,hero:s.hero,carry:{hits:s.hits,bombs:s.bombsUsed},grown:s});
    });
    if($('arcade-chapters'))$('arcade-chapters').addEventListener('click',openChapters);
    if($('arcade-chapter-back'))$('arcade-chapter-back').addEventListener('click',function(){setMode('title');});
    if($('arcade-grove'))$('arcade-grove').addEventListener('click',openGrove);
    if($('arcade-grove-back'))$('arcade-grove-back').addEventListener('click',function(){refreshTitle();setMode('title');});
    ['arcade-save-open','arcade-save-pause','chapter-save-open'].forEach(function(id){var b=$(id);if(b)b.addEventListener('click',openSave);});
    if($('arcade-save-back'))$('arcade-save-back').addEventListener('click',closeSave);
    $('arcade-home').addEventListener('click',goTitle);
    $('arcade-resume').addEventListener('click',resume);
    ['arcade-rules-title','arcade-rules-pause'].forEach(function(id){var b=$(id);if(b)b.addEventListener('click',openRules);});
    if($('arcade-rules-back'))$('arcade-rules-back').addEventListener('click',closeRules);
    if($('story-next'))$('story-next').addEventListener('click',nextStory);
    if($('story-skip'))$('story-skip').addEventListener('click',function(){if(mode==='story')endStory();});
    if($('story-auto'))$('story-auto').addEventListener('change',function(){if(story)story.elapsed=0;});
    if($('story-replay'))$('story-replay').addEventListener('click',function(){storySeen={};try{global.localStorage.removeItem(STORY_SEEN_KEY);}catch(e){}this.textContent=T('storyReplayDone');});
    $('arcade-pause-button').addEventListener('click',pause);
    if($('arcade-drill-skip'))$('arcade-drill-skip').addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();endDrill();});
    $('arcade-quit').addEventListener('click',goTitle);
    var rep=$('arcade-report');if(rep)rep.addEventListener('click',function(){if(!Mobile)return;Mobile.copyReport(function(ok){rep.textContent=T(ok?'reportDone':'reportFail');if(!ok)global.prompt&&global.prompt(localText('기기 진단'),Mobile.report());setTimeout(function(){rep.textContent=T('report');},4000);});}); // 기기 진단(오류·프레임·스테이지 기록)을 글로 복사
    $('arcade-dev').hidden=!devUnlocked;if($('arcade-dev-note'))$('arcade-dev-note').hidden=!devUnlocked;if($('arcade-report'))$('arcade-report').hidden=!devUnlocked;devLabel();
    $('arcade-dev').addEventListener('click',function(){devMode=!devMode;if(devMode)oneCreditEligible=false;try{global.localStorage.setItem(DEV_KEY,devMode?'1':'0');}catch(e){}devLabel();showDevBadge();});
    $('arcade-sound').addEventListener('click',function(){var on=!(settings.music||settings.sfx);settings.music=settings.sfx=on;applySettings(true);unlockAudio();});
    bindSettings();
    // 이동 손가락과 저속 손가락은 각자 캡처한다. 버튼 밖으로 살짝 밀려도 손을 뗄 때까지 유지한다.
    var focusButton=$('arcade-focus');
    focusButton.addEventListener('pointerdown',function(e){if(mode!=='playing'||(e.button!==undefined&&e.button!==0))return;e.preventDefault();e.stopPropagation();if(focusPointer!==null)return;focusPointer=e.pointerId;focusHeld=true;focusLatched=false;syncFocusButton();try{focusButton.setPointerCapture(e.pointerId);}catch(ignore){}});
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(type){focusButton.addEventListener(type,function(e){if(e.pointerId!==focusPointer)return;focusPointer=null;focusHeld=false;syncFocusButton();});});
    focusButton.addEventListener('click',function(e){if(e.detail===0&&mode==='playing'){focusLatched=!focusLatched;syncFocusButton();}}); // 키보드·보조기술로도 켜고 끌 수 있다
    $('arcade-bomb').addEventListener('pointerdown',function(e){if(mode!=='playing'||(e.button!==undefined&&e.button!==0))return;e.preventDefault();e.stopPropagation();bombQueued=true;});
    $('arcade-bomb').addEventListener('click',function(e){if(e.detail===0&&mode==='playing')bombQueued=true;});
    var flower=$('arcade-bloom');if(flower){flower.addEventListener('pointerdown',function(e){if(mode!=='playing'||(e.button!==undefined&&e.button!==0))return;e.preventDefault();e.stopPropagation();bloomQueued=true;});flower.addEventListener('click',function(e){if(e.detail===0&&mode==='playing')bloomQueued=true;});}
    var stage=$('arcade-stage');
    /* 이동 손가락(모바일 터치 안 먹는 버그, 11-21):
       1) 새 손가락이 판을 짚으면 언제나 그 손가락이 이동을 맡는다. 예전에는 앞 손가락의 pointerup 이 빠지면(캡처 유실·가림막·브라우저 제스처)
          finger.active 가 true 로 남아 그 뒤 모든 터치를 무시했다.
       2) 짚은 채 컷인·일시정지·대사 넘기기를 지나와 추적이 끊긴 손가락도 움직이는 순간 다시 이동을 맡는다.
       3) 플레이 중에는 판 둘레 여백(HUD 줄)도 touch-action:none 이라 세로로 끌어도 브라우저 스크롤이 pointercancel 로 손가락을 빼앗지 않는다. */
    function blocked(e){return e.target&&e.target.closest&&e.target.closest('button,input,select,label,textarea');}
    function grab(e){
      var q=fieldPoint(e,true),old=finger.id;
      if(old!==null&&old!==e.pointerId){try{stage.releasePointerCapture(old);}catch(ignore){}}
      finger.active=true;finger.id=e.pointerId;finger.x=q.x;finger.y=q.y;
      finger.relative=!!state&&(e.pointerType==='touch'||e.pointerType==='pen');
      if(finger.relative){finger.targetX=state.player.x;finger.targetY=state.player.y;}
      try{stage.setPointerCapture(e.pointerId);}catch(ignore){}
    }
    function down(e){
      if(e.arcadeSeen)return;e.arcadeSeen=true;
      if(mode!=='playing'||(e.button!==undefined&&e.button!==0)||blocked(e))return;
      var ph=state&&Arcade.entrancePhase&&Arcade.entrancePhase(state);
      if(ph&&ph.phase==='speech'&&ph.t>.3&&Arcade.skipEntrance(state)){e.preventDefault();return;}
      if(e.pointerId===focusPointer)return;
      e.preventDefault();grab(e);
    }
    stage.addEventListener('pointerdown',down);
    if(document.addEventListener)document.addEventListener('pointerdown',down); // 태블릿·가로 화면: 판 밖 좌우 여백을 짚어도 움직인다
    stage.addEventListener('pointermove',function(e){
      if(!finger.active||e.pointerId!==finger.id){
        // 추적이 끊긴 채 화면에 닿아 있는 손가락: 움직이면 이어 받는다(초능력 버튼을 누른 손가락은 빼고).
        if(mode!=='playing'||!state||e.pointerId===focusPointer||(e.pointerType!=='touch'&&e.pointerType!=='pen')||blocked(e))return;
        if(finger.active&&finger.id!==null)return;
        grab(e);return;
      }
      e.preventDefault();var q=fieldPoint(e);
      if(finger.relative&&state){
        var gain=keys.focus||focusHeld||focusLatched?Arcade.LIVE_MOBILE.focusDrag:Arcade.LIVE_MOBILE.drag;
        var dx=(q.x-finger.x)*gain,dy=(q.y-finger.y)*gain,p=state.player;
        // 방향을 바꾸면 아직 따라가지 못한 거리를 버려 역방향 회피가 곧바로 시작된다.
        if(dx*(finger.targetX-p.x)<0)finger.targetX=p.x;
        if(dy*(finger.targetY-p.y)<0)finger.targetY=p.y;
        finger.targetX=Math.max(8,Math.min(W-8,finger.targetX+dx));
        finger.targetY=Math.max(40,Math.min(H-14,finger.targetY+dy));
      }
      finger.x=q.x;finger.y=q.y;
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(type){stage.addEventListener(type,function(e){if(e.pointerId===finger.id){finger.active=false;finger.id=null;}});});
    document.addEventListener('keydown',function(e){var key=!e.key?'':e.key.length===1?e.key.toLowerCase():e.key,form=e.target&&e.target.closest&&e.target.closest('input,select,textarea,button');
      if(mode==='scroll'&&key==='Escape'){e.preventDefault();if(!e.repeat)closeScroll();return;}
      if(mode==='save'&&key==='Escape'){e.preventDefault();if(!e.repeat)closeSave();return;}
      if(mode==='rules'&&key==='Escape'){e.preventDefault();if(!e.repeat)closeRules();return;}
      if(mode==='playing'&&!form&&(key==='Enter')&&state&&Arcade.entrancePhase&&Arcade.entrancePhase(state)){e.preventDefault();if(!e.repeat)Arcade.skipEntrance(state);return;}
      if(mode==='chapter'&&chapterCard){e.preventDefault();if(e.repeat)return;if(key==='Escape')chapterCard.skip();else if(key==='Enter'||key===' '||key==='z')chapterCard.next();return;}
      if(mode==='story'){if(key==='Escape'){e.preventDefault();if(!e.repeat)pause();return;}if(form)return;if(key==='Enter'||key===' '||key==='z'){e.preventDefault();if(!e.repeat)nextStory();}return;}
      if(key==='Escape'||(key===' '&&!form)){if(mode==='playing'||mode==='paused')e.preventDefault();if(e.repeat)return;if(mode==='playing')pause();else if(mode==='paused')$('arcade-resume').click();return;}
      if((form&&form.tagName!=='BUTTON')||mode!=='playing')return;
      var tok=keyToken(e);
      if(tok===settings.keyBomb){e.preventDefault();if(!e.repeat)bombQueued=true;return;}
      if(tok===bloomKey()&&state&&state.hue){e.preventDefault();if(!e.repeat)bloomQueued=true;return;}
      if(tok===settings.keyFocus){e.preventDefault();keys.focus=true;syncFocusButton();return;}
      var mv=moveKey(e);if(mv){e.preventDefault();keys[mv]=true;syncFocusButton();}});
    document.addEventListener('keyup',function(e){var mv=moveKey(e);if(mv)delete keys[mv];if(keyToken(e)===settings.keyFocus)delete keys.focus;syncFocusButton();});
    document.addEventListener('visibilitychange',function(){if(document.hidden){saveExpedition(state,true);pause();}});
    global.addEventListener('pagehide',function(){saveExpedition(state,true);});
    global.addEventListener('blur',function(){clearInput();pause();});global.addEventListener('resize',fit);
  }
  function ready(){var b=$('arcade-start');if(!b.disabled)return;b.disabled=false;b.dataset.i18n='fromStart';b.textContent=T('fromStart');}
  // Redraw labels in place. A language change can happen while a run is paused.
  function refreshLanguage(){
    var stagePick=$('arcade-stage-select'),stageValue=stagePick.value;
    refreshTitle();stagePick.value=stageValue;if(mode==='boss')bossStages();
    setDifficulty(difficulty);syncSettings();syncFocusButton();devLabel();
    if(heroPicker&&heroPicker.refreshLanguage)heroPicker.refreshLanguage();
    if(story){
      var elapsed=story.elapsed;paintStory();story.elapsed=elapsed;
      var actor=Arcade.ACTORS[story.actor],name=Arcade.actorName?Arcade.actorName(story.actor,state.stageIndex):actor.name;
      $('story-boss-name').textContent=localText(name);
      $('story-portrait').setAttribute('aria-label',localText(name));
    }
    if(mode==='partyRest'&&state&&(!$('arcade-party-dialog')||!$('arcade-party-dialog').open))openPartyRest(state);
    if(mode==='chapters'){drawChapters();paintSaveState();}
    if(mode==='save'&&saveView)saveView.refresh();
    if(mode==='grove'&&groveView){groveView.stop();openGrove();}
    if(mode==='keepsakes')openKeepsakes();
    if(mode==='result'&&state)paintResult(state,state.stage==='won');
    banner=0;toast=null;hudText={};badgeKey='';
    if(state&&mode==='playing')domHud(state);
  }
  function boot(){
    I18n.apply(document);refreshKeyLabels();
    if(global.HapilHeroSelect&&global.HapilHeroSelect.mount)heroPicker=global.HapilHeroSelect.mount($('arcade-stage'));
    if(Chapters&&Chapters.mountCard)chapterCard=Chapters.mountCard(document,chapterSound);
    loadProgress();loadSettings();bootQuality();setDifficulty(progress.difficulty);
    try{var nav=global.navigator;if(nav&&nav.storage&&nav.storage.persist&&!/Firefox\//.test(nav.userAgent||''))nav.storage.persist().catch(function(){});}catch(e){} // 모바일 브라우저가 저장 공간을 비울 때 기록이 먼저 지워지지 않게(파이어폭스는 묻는 창이 떠서 뺀다)
    try{fx=global.HapilAudio&&global.HapilAudio.create?global.HapilAudio.create():null;}catch(e){fx=null;}
    if(!global.HapilMusic)try{music=new Audio('media/bgm/field.mp3');music.loop=true;music.volume=.2;music.preload='none';}catch(e){music=null;}
    if(global.HapilStore)global.HapilStore.init(); // 스토어 교체층(src/store-v43.js): 웹·시험판은 아무것도 안 하고, 앱판은 광고 제거 구매를 복원한다
    bind();applySettings(false);fit();refreshTitle();noteLoaded();global.addEventListener('hapil-languagechange',refreshLanguage);requestAnimationFrame(frame);
    // 그림 목록을 먼저 읽는다(없는 그림을 요청하지 않으려고). 못 읽어도 3초 뒤에는 시작할 수 있다.
    var done=function(){loadImage('gunner');loadDots();if(manifest&&manifest['heart.webp']){want.heart=true;loadImage('heart');}ready();warmStage(0);};
    try{
      loadFxList();loadLaserList();
      global.fetch(ART_DIR+'manifest.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(m){manifest=m&&typeof m==='object'?m:null;lateList();done();},function(){manifest=null;done();});
    }catch(e){done();}
    setTimeout(done,3000);
  }
  function snapshot(){return {mode:mode,scale:scale,lite:lite,compact:compact,frameMs:frameMs,bullets:state?state.n:0,stage:state?state.stage:'',stageIndex:state?state.stageIndex:-1,seg:state?state.seg:-1,
    hp:state?state.player.hp:0,score:state?state.score:0,hero:state?state.hero:selectedHero,union:!!(state&&state.union),heroOpacity:heroOpacity,particles:particles.length,images:Object.keys(images).sort(),loading:Object.keys(loading).sort(),loadedStage:loadedStage,
    oneCreditEligible:oneCreditEligible,story:story?{stage:story.entry.stage,actor:story.actor,phase:story.phase,phaseMs:story.phaseMs,line:story.line,total:story.entry.lines.length}:null,settings:Object.assign({},settings),focus:!!(keys.focus||focusHeld||focusLatched),fx:{kind:fxKind,count:fxCount,pool:FX_POOL},toast:toast?{name:toast.name,stars:toast.stars,hasArt:!!toast.img}:null,difficulty:difficulty,saveOk:saveOk};}
  /* 디버그 훅(헤드리스 검증용): 상태를 읽고, 스테이지·구간으로 건너뛰고, 진행 기록을 본다. */
  global.HapilArcadeApp={
    getState:snapshot,devDiag:devDiag,drawPropArt:drawPropArt, // tools/build-drawn-props-v43.cjs가 그림 파일을 구울 때 쓴다
    pause:pause,back:function(){if($('arcade-party-dialog')&&$('arcade-party-dialog').open){$('arcade-party-dialog').close();return;}if(global.HapilFit&&global.HapilFit.closeMore())return;if(mode==='scroll')closeScroll();else if(mode==='chapter'&&chapterCard)chapterCard.skip();else if(mode==='story')pause();else if(mode==='rules')closeRules();else if(mode==='save')closeSave();else if(mode==='paused')$('arcade-resume').click();else if(mode!=='title'&&mode!=='playing')goTitle();}, // 앱의 뒤로가기(arcade-mobile-v43.js)
    drill:function(){return drill?JSON.parse(JSON.stringify(drill)):null;},skipDrill:function(){if(drill)endDrill();},
    debugState:function(){
      return {state:state,app:snapshot(),signature:Phase2&&state?Phase2.inspect(state):null,progress:JSON.parse(JSON.stringify(progress)),saved:(function(){try{return global.localStorage.getItem(SAVE_KEY);}catch(e){return null;}})(),
        jumpStage:function(i,bossOnly){start({stage:i,bossOnly:!!bossOnly,quiet:true});return snapshot();},
        jumpSegment:function(i,live){var seg=Arcade.SEGMENTS[i];if(!seg)return null;start({stage:seg.stage,segment:i,quiet:!live});return snapshot();},
        finishStage:function(){if(state&&mode==='playing')rushStage=true;return snapshot();},
        turbo:function(n){turbo=Math.max(0,Math.min(600,n|0));return turbo;},
        lose:function(){if(!state||mode!=='playing')return null;state.player.hp=0;state.stage='lost';state.stageTick=0;state.events.push('lose');consume();return snapshot();},
        setTheme:function(theme){if(!state)return null;themeOverride=theme?{stage:state.stageIndex,bg:theme.bg,tint:theme.tint,fx:theme.fx}:null;backgroundStage=-1;fxStage=-1;return snapshot();},
        sheet:function(key){var img=images[key];if(!img)return null;var x=sheetOf(key,img);return {frames:x.frames,cw:x.cw,ch:x.ch,fps:x.fps,width:img.width,height:img.height};},
        showStory:function(){return beginStory(true);},skipStory:endStory,chapterCard:function(){return chapterCard?chapterCard.state():null;},openChapterCard:openChapterCard,skipChapter:function(){if(chapterCard)chapterCard.skip();},exportCode:exportCode,importCode:importCode,lastSaveAt:function(){return lastSaveAt;},stageKeys:stageKeys,weather:Object.keys(WEATHER)};
    }
  };
  boot();
})(window);
