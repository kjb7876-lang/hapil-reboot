/* 세로판 모바일 출시 도우미(11-15 "모바일 출시 준비" 스레드).
 * - 오류 기록: 잡히지 않은 오류를 기기에 최근 20개까지 남긴다(밖으로 보내지 않음).
 * - 플레이 기록: 스테이지별 시도·클리어·게임 오버·걸린 시간, 프레임 시간(평균·느린 5%)을 기기에 남긴다.
 * - 중간 저장: 구간이 바뀌거나 필살 게이지를 채울 때 체크포인트를 남겨, 앱이 꺼져도 구간과 성장 단계를 잇는다.
 * - 기기 진단: 위 내용을 글로 묶어 복사한다(사용자가 스레드에 붙여 넣는 용도).
 * - 앱 포장(Capacitor) 안에서는 안드로이드 뒤로가기 = 일시정지, 앱이 뒤로 가면 일시정지.
 * 게임 규칙은 건드리지 않는다. 저장이 막힌 브라우저에서도 조용히 넘어간다. */
(function(global){
  'use strict';
  var ERR_KEY='hapil-arcade-errors-v43',STATS_KEY='hapil-arcade-stats-v43',CP_KEY='hapil-arcade-checkpoint-v43';
  var ERR_MAX=20,CP_MAX_AGE=30*24*3600*1000,BUCKET_MS=2,BUCKETS=60;
  function load(key,fallback){try{var t=global.localStorage.getItem(key);var v=t?JSON.parse(t):null;return v&&typeof v==='object'?v:fallback;}catch(e){return fallback;}}
  function store(key,value){try{global.localStorage.setItem(key,JSON.stringify(value));return true;}catch(e){return false;}}
  function clip(text,n){text=String(text==null?'':text);return text.length>n?text.slice(0,n)+'…':text;}

  /* ── 오류 기록 ── */
  var errors=load(ERR_KEY,[]);if(!Array.isArray(errors))errors=[];
  function logError(kind,message,where,stack){
    var last=errors[errors.length-1],msg=clip(message,240);
    if(last&&last.message===msg&&last.where===where){last.count=(last.count||1)+1;last.at=Date.now();}
    else{errors.push({kind:kind,message:msg,where:clip(where,160),stack:clip(stack,400),at:Date.now(),count:1});if(errors.length>ERR_MAX)errors.splice(0,errors.length-ERR_MAX);}
    store(ERR_KEY,errors);
  }
  if(global.addEventListener){
    global.addEventListener('error',function(e){
      if(e&&e.target&&e.target!==global&&(e.target.src||e.target.href)){logError('load','불러오기 실패',e.target.src||e.target.href,'');return;}
      logError('error',e&&e.message,(e&&e.filename?String(e.filename).replace(/^.*\//,''):'')+':'+(e&&e.lineno)+':'+(e&&e.colno),e&&e.error&&e.error.stack);
    },true);
    global.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;logError('promise',r&&r.message||r,'',r&&r.stack);});
  }

  /* ── 플레이 기록 ── */
  var stats=load(STATS_KEY,null);
  if(!stats||stats.v!==1)stats={v:1,since:Date.now(),stages:{},frames:{n:0,sum:0,hist:[]},playMs:0};
  // 반쯤 망가진 기록이 남아도 이 파일 전체(중간 저장·뒤로가기)가 멈추지 않게 칸마다 확인한다(12-22)
  if(!stats.frames||typeof stats.frames!=='object')stats.frames={n:0,sum:0,hist:[]};if(!stats.stages||typeof stats.stages!=='object')stats.stages={};
  ['n','sum'].forEach(function(k){if(!isFinite(stats.frames[k])||stats.frames[k]===null)stats.frames[k]=0;});['since','playMs'].forEach(function(k){if(typeof stats[k]!=='number'||!isFinite(stats[k]))stats[k]=k==='since'?Date.now():0;});
  if(!Array.isArray(stats.frames.hist))stats.frames.hist=[];
  var seen=null,seenStage=-1,seenResults=0,seenEnd='',stageMs=0,seenSeg=-1,seenFills=-1,seenUnion=false,savedClear=null,dirty=false,lastFlush=0;
  function stageRow(i,difficulty){var key=difficulty+':'+i;return stats.stages[key]||(stats.stages[key]={tries:0,clears:0,losses:0,ms:0,bestMs:0});}
  function flush(force){var now=Date.now();if(!dirty||(!force&&now-lastFlush<5000))return;lastFlush=now;dirty=false;store(STATS_KEY,stats);}

  /* ── 중간 저장 ── */
  function checkpointHero(id){
    var H=global.HapilArcadeHeroes,A=global.HapilArcade,p=H&&H.get?H.get(id):A&&A.heroProfile?A.heroProfile(id):null;
    return p&&typeof p.id==='string'?p.id:(id==='seoha'||id==='seoha-b'?id:'memory');
  }
  /* 스테이지 합치기(11-20) 전에 남긴 중간 저장은 옛 번호다: 번호가 그대로인 앞쪽 스테이지(합치기 전 구간) 것만 쓰고, 나머지는 버린다(그 스테이지 처음부터 — 깬 기록은 그대로). */
  function readCheckpoint(){var c=load(CP_KEY,null);if(!c||c.v!==1)return null;var A=global.HapilArcade,L=A&&A.LAYOUT;
    if(L&&c.layout!==L.version){var same=0;while(same<L.NEW_FROM.length&&L.NEW_FROM[same].length===1&&L.NEW_FROM[same][0]===same)same++;if(!(c.stage<same))return null;}
    return c;}
  function clearCheckpoint(){try{global.localStorage.removeItem(CP_KEY);}catch(e){}}
  function checkpointCount(value){return typeof value==='number'&&isFinite(value)&&value>=0?Math.min(2147483647,Math.floor(value)):0;}
  function hasBombGrowth(s,stage){
    var A=global.HapilArcade;
    return s.union||s.fills>A.BOMB_FILLS[A.chapterFloor({stageIndex:stage})-1];
  }
  function storeCheckpoint(s,index,stage,retry){
    var nextStage=stage===undefined?s.stageIndex:stage,continuing=!retry&&nextStage===s.stageIndex;
    var data={v:1,layout:global.HapilArcade&&global.HapilArcade.LAYOUT?global.HapilArcade.LAYOUT.version:undefined,stage:nextStage,
      seg:index,hero:checkpointHero(s.hero),difficulty:s.mode||s.difficulty,at:Date.now(),
      hits:continuing?checkpointCount(s.hits-s.mark.hits):0,bombs:continuing?checkpointCount(s.bombsUsed-s.mark.bombs):0,
      exp:checkpointCount(s.exp),fills:checkpointCount(s.fills)};
    if(!retry)data.stock=checkpointCount(s.bombs);if(s.hue)data.hue=Math.min(100,checkpointCount(Math.round(retry?s.hue.v*.5:s.hue.v))); // 채색(12-30)
    if(s.expRemainder)data.expRemainder=s.expRemainder;
    if(s.union)data.union=true;
    store(CP_KEY,data);
  }
  function checkpointStageStart(s,stage,retry){
    var A=global.HapilArcade;
    if(A&&A.STAGES[stage]&&hasBombGrowth(s,stage))storeCheckpoint(s,A.STAGES[stage].first,stage,retry);
    else clearCheckpoint();
  }
  // 격파 순간 앱도 호출한다. 2초의 화면 연출 중 나가도 쓰러뜨린 보스부터 다시 싸우지 않는다.
  function commitBossClear(s){
    if(!s||s.stage!=='bossClear'||!s.bossClear)return false;
    if(s.bossOnly||s.spellOnly||savedClear===s.bossClear)return true;
    savedClear=s.bossClear;
    var A=global.HapilArcade,index=s.bossClear.nextSegment;
    if(!Number.isInteger(index)&&A&&A.nextSegmentIndex)index=A.nextSegmentIndex(s);
    var next=A&&A.SEGMENTS[index];
    if(!s.bossClear.stageCommitted&&next&&next.stage===s.stageIndex)storeCheckpoint(s,index);
    else checkpointStageStart(s,next?next.stage:s.stageIndex+1,false);
    return true;
  }
  /* stage(이어할 스테이지)와 난이도가 맞고, 그 스테이지 안의 구간이며, 30일 안에 남긴 것만 쓴다. */
  function checkpoint(stage,difficulty){
    var c=readCheckpoint(),A=global.HapilArcade;if(!c||!A)return null;
    if(!Number.isInteger(stage)||!A.STAGES[stage]||!Number.isInteger(c.stage)||!Number.isInteger(c.seg)||typeof c.at!=='number'||!isFinite(c.at))return null;
    var seg=A.SEGMENTS[c.seg];
    var age=Date.now()-c.at;
    if(!Object.prototype.hasOwnProperty.call(A.DIFFICULTY,c.difficulty)||(difficulty!==undefined&&c.difficulty!==difficulty))return null;
    if(c.stage!==stage||!seg||seg.stage!==stage||age<0||age>=CP_MAX_AGE)return null;
    c.hero=checkpointHero(c.hero);
    if(c.hero!=='seoha'||c.union!==true)delete c.union;
    if(c.expRemainder!==undefined)c.expRemainder=Math.min(99,checkpointCount(c.expRemainder));
    ['hits','bombs','exp','fills'].forEach(function(k){c[k]=checkpointCount(c[k]);});if(c.stock!==undefined)c.stock=checkpointCount(c.stock);
    if(A.STAGES[stage].first===c.seg&&!hasBombGrowth(c,stage))return null;
    return c;
  }

  /* 앱이 매 프레임 부른다. s: 지금 판, mode: 화면 상태, ms: 지난 프레임 시간. */
  function tick(s,mode,ms){
    if(mode!=='playing'||!s)return;
    if(ms>0&&ms<1000){var b=Math.min(BUCKETS-1,Math.floor(ms/BUCKET_MS));stats.frames.hist[b]=(stats.frames.hist[b]||0)+1;stats.frames.n++;stats.frames.sum+=ms;stats.playMs+=ms;stageMs+=ms;dirty=true;} // 스테이지 시간은 실제로 그린 프레임만 더한다(일시정지·백그라운드 시간 제외)
    if(s!==seen){seen=s;seenStage=-1;seenResults=s.results.length;seenEnd='';seenSeg=-1;seenFills=-1;seenUnion=false;}
    var journey=!s.bossOnly&&!s.spellOnly;
    if(s.results.length>seenResults){ // 스테이지를 깼다
      seenResults=s.results.length;var r=s.results[s.results.length-1],row=stageRow(r.stage!=null?r.stage:s.stageIndex,s.mode||s.difficulty),took=Math.round(stageMs);
      if(!s.bossOnly){row.clears++;row.ms+=took;row.bestMs=row.bestMs?Math.min(row.bestMs,took):took;}
      if(journey&&s.stage!=='bossClear')checkpointStageStart(s,(r.stage!=null?r.stage:s.stageIndex)+1,false);
      dirty=true;flush(true);
    }
    // 깬 스테이지 시간을 먼저 적은 뒤(엔진이 결과와 다음 스테이지 번호를 한 프레임에 바꾼다) 새 스테이지 시계를 잰다.
    if(s.stageIndex!==seenStage){seenStage=s.stageIndex;stageMs=0;if(!s.bossOnly)stageRow(s.stageIndex,s.mode||s.difficulty).tries++;dirty=true;}
    if((s.stage==='lost'||s.stage==='won')&&seenEnd!==s.stage){
      seenEnd=s.stage;
      if(s.stage==='lost'&&!s.bossOnly){var lr=stageRow(s.stageIndex,s.mode||s.difficulty);lr.losses++;lr.ms+=Math.round(stageMs);}
      if(journey)checkpointStageStart(s,s.stageIndex+(s.stage==='won'?1:0),s.stage==='lost');
      dirty=true;flush(true);return;
    }
    if(commitBossClear(s)){flush(false);return;} // 화면에 남은 이전 seg를 다시 저장하지 않는다.
    if(journey&&s.started&&(s.seg!==seenSeg||s.fills!==seenFills||!!s.union!==seenUnion)&&s.stage!=='lost'&&s.stage!=='won'){
      seenSeg=s.seg;seenFills=s.fills;seenUnion=!!s.union;var A=global.HapilArcade,seg=A&&A.SEGMENTS[s.seg];
      if(seg&&seg.stage===s.stageIndex)storeCheckpoint(s,s.seg); // 영웅·성장과 이 스테이지의 피격·폭탄을 보존한다.
    }
    flush(false);
  }

  /* ── 기기 진단 ── */
  function percentile(hist,n,q){var want=n*q,acc=0;for(var i=0;i<hist.length;i++){acc+=hist[i]||0;if(acc>=want)return (i+1)*BUCKET_MS;}return BUCKETS*BUCKET_MS;}
  function report(){
    var nav=global.navigator||{},scr=global.screen||{},app=global.HapilArcadeApp&&global.HapilArcadeApp.getState?global.HapilArcadeApp.getState():{},f=stats.frames,lines=[];
    flush(true);
    var tr=(global.HapilI18n&&global.HapilI18n.text)||function(source,values){
      return values?source.replace(/\{(\w+)\}/g,function(_,key){return values[key];}):source;
    };
    lines.push('['+tr('합일 세로판 기기 진단')+'] '+new Date().toISOString());
    lines.push(tr('기기')+': '+clip(nav.userAgent,220));
    lines.push(tr('화면')+': '+(scr.width|0)+'x'+(scr.height|0)+' '+tr('창')+' '+(global.innerWidth|0)+'x'+(global.innerHeight|0)+' '+tr('배율')+' '+(global.devicePixelRatio||1)+' '+tr('코어')+' '+(nav.hardwareConcurrency||'?')+' '+tr('메모리')+' '+(nav.deviceMemory||'?')+'GB');
    lines.push(tr('앱')+': '+(isNative()?tr('앱')+'('+nativePlatform()+(version?' '+version:'')+')':tr('웹'))+' '+tr('휴대폰모드')+' '+!!app.compact+' '+tr('화질배율')+' '+app.scale+' '+tr('저사양')+' '+!!app.lite+' '+tr('저장')+' '+tr(app.saveOk!==false?'됨':'안 됨'));
    if(f.n)lines.push(tr('프레임: {n}개 평균 {avg}ms 중앙 {median}ms 느린5% {p95}ms 느린1% {p99}ms',{n:f.n,avg:(f.sum/f.n).toFixed(1),median:percentile(f.hist,f.n,.5),p95:percentile(f.hist,f.n,.95),p99:percentile(f.hist,f.n,.99)}));
    lines.push(tr('플레이 {n}분 (기록 시작 {date})',{n:Math.round(stats.playMs/60000),date:new Date(stats.since).toISOString().slice(0,10)}));
    var keys=Object.keys(stats.stages).sort(function(a,b){var x=a.split(':'),y=b.split(':');return x[0]<y[0]?-1:x[0]>y[0]?1:x[1]-y[1];});
    if(keys.length){lines.push(tr('스테이지(난이도:번호 시도/클리어/게임오버 누적분 최단초):'));keys.forEach(function(k){var r=stats.stages[k],p=k.split(':');lines.push(' '+p[0]+':'+(Number(p[1])+1)+' '+r.tries+'/'+r.clears+'/'+r.losses+' '+(r.ms/60000).toFixed(1)+' '+(r.bestMs?Math.round(r.bestMs/1000):'-'));});}
    var cp=readCheckpoint();if(cp)lines.push(tr('중간 저장: STAGE {stage} 구간 {seg} {difficulty}',{stage:cp.stage+1,seg:cp.seg,difficulty:cp.difficulty}));
    if(errors.length){lines.push(tr('오류 {n}건:',{n:errors.length}));errors.forEach(function(e){lines.push(' '+new Date(e.at).toISOString().slice(5,16)+' ['+e.kind+'] '+e.message+(e.where?' @'+e.where:'')+(e.count>1?' ×'+e.count:''));});}
    else lines.push(tr('오류 없음'));
    return lines.join('\n');
  }
  function copyReport(done){
    var text=report(),ok=function(){if(done)done(true,text);},fail=function(){if(done)done(false,text);};
    try{if(global.navigator.clipboard&&global.navigator.clipboard.writeText){global.navigator.clipboard.writeText(text).then(ok,function(){fallbackCopy(text)?ok():fail();});return text;}}catch(e){}
    if(fallbackCopy(text))ok();else fail();return text;
  }
  function fallbackCopy(text){try{var t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();var ok=document.execCommand('copy');t.remove();return !!ok;}catch(e){return false;}}

  /* ── 앱(Capacitor) 연결 ── */
  function isNative(){var C=global.Capacitor;return !!(C&&C.isNativePlatform&&C.isNativePlatform());}
  function nativePlatform(){var C=global.Capacitor;return C&&C.getPlatform?C.getPlatform():'';}
  /* 앱(WebView)에서는 새 탭이 없어 target=_blank 링크가 게임 화면을 통째로 바꿔 버린다(하던 판이 끊긴다).
   * 앱 안 문서(개인정보처리방침·서사 정본)는 게임 위에 창으로 띄우고, 돌아가기·뒤로가기로 닫는다. */
  var reader=null;
  function closeReader(){if(!reader||!reader.open)return false;reader.close();return true;}
  function openReader(href,title){
    var tr=(global.HapilI18n&&global.HapilI18n.text)||function(t){return t;},body;
    if(!reader){reader=document.createElement('dialog');reader.id='arcade-reader';document.body.appendChild(reader);}
    reader.textContent='';reader.setAttribute('aria-label',title);
    var close=document.createElement('button');close.type='button';close.textContent=tr('돌아가기');close.addEventListener('click',closeReader);reader.appendChild(close);
    if(/\.txt$/.test(href)){ // 글 파일은 글자 깨짐 없이(UTF-8) 직접 읽고, 편집용 머리말과 '=====' 줄은 빼고 본문만 보여 준다
      body=document.createElement('div');body.className='reader-text';reader.appendChild(body);
      global.fetch(href).then(function(r){return r.text();}).then(function(t){body.textContent=t.replace(/^[\s\S]*?\n(?=={5})/,'').replace(/^=+\r?$/gm,'').trim();},function(){body.textContent=tr('불러오기 실패 {file}',{file:title});});
    }else{body=document.createElement('iframe');body.title=title;body.src=href;reader.appendChild(body);}
    if(!reader.open)reader.showModal();close.focus();
  }
  function bindReader(){document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest&&e.target.closest('a[target="_blank"]'),href=a&&a.getAttribute('href');
    if(!href||/^[a-z][a-z0-9+.-]*:/i.test(href))return;e.preventDefault();openReader(href,a.textContent);});}
  var version='';
  function showVersion(App){ // 문의를 받을 때 어느 판인지 바로 알 수 있게 시작 화면 아래에 작게 적는다
    if(!App.getInfo)return;App.getInfo().then(function(i){version=i&&i.version?i.version+' ('+i.build+')':'';
      var line=document.getElementById('arcade-privacy-line');if(!version||!line)return;var v=document.createElement('span');v.id='arcade-version';v.textContent=' · v'+i.version;line.appendChild(v);},function(){});
  }
  function bindNative(){
    if(!isNative())return;bindReader();var P=global.Capacitor.Plugins||{},App=P.App;if(!App||!App.addListener)return;showVersion(App);
    App.addListener('backButton',function(){var a=global.HapilArcadeApp;var st=a&&a.getState?a.getState():{},pd=document.getElementById('arcade-party-dialog');
      if(closeReader())return;if(global.HapilFit&&global.HapilFit.closeMore())return;if(pd&&pd.open){if(a&&a.back)a.back();return;} // 겹친 창(문서 읽기·편대 편성)이 있으면 그것부터 닫는다. 전에는 시작 화면 위 편대 창에서 뒤로 가면 앱이 통째로 내려갔다(12-22)
      if(st.mode==='playing'&&a.pause)a.pause();else if(st.mode==='title'){if(App.minimizeApp)App.minimizeApp();}else if(a.back)a.back();});
    App.addListener('appStateChange',function(e){var a=global.HapilArcadeApp,mu=global.HapilMusic;if(mu&&mu.suspend)mu.suspend(!(e&&e.isActive));if(e&&!e.isActive){flush(true);if(a&&a.pause)a.pause();}});
  }
  if(global.document&&document.readyState!=='loading')setTimeout(bindNative,0);else if(global.addEventListener)global.addEventListener('DOMContentLoaded',bindNative);
  if(global.addEventListener)global.addEventListener('pagehide',function(){flush(true);});

  global.HapilMobile={tick:tick,checkpoint:checkpoint,clearCheckpoint:clearCheckpoint,commitBossClear:commitBossClear,report:report,copyReport:copyReport,logError:logError,isNative:isNative,
    _stats:function(){return stats;},_errors:function(){return errors;}};
})(typeof window!=='undefined'?window:globalThis);
