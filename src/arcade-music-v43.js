/* 세로판 배경음악: HTMLAudioElement 하나만 사용하며, 곡은 정지 후 교체한다.
 * 목록이 없으면 media/bgm/field.mp3을 사용한다(옛 단일 곡 파일과 같은 곡). 음량은 곡의 믹스 × 사용자 음량.
 * 이전 play()의 늦은 완료가 현재 곡·일시정지·음소거 상태를 바꾸지 않게 관리한다. */
(function(global){
  'use strict';
  if(global.HapilMusic&&global.HapilMusic.singlePlayer===true)return;
  var DIR='media/bgm/',LEGACY={field:{file:'field.mp3',volume:.2},boss:{file:'field.mp3',volume:.2},final:{file:'field.mp3',volume:.2}};
  var tracks=null,players={},main=null,current='',ready=false,away=false,pageAway=false,live=false,enabled=true,volume=1;
  var positions=Object.create(null),failedSources=Object.create(null),lastMode='title',lastState=null,hasUpdate=false;
  function now(){return global.performance?global.performance.now():Date.now();}
  function hidden(){return pageAway||!!(global.document&&global.document.hidden);}
  function clamp(value,fallback){var n=Number(value);return value===undefined||value===null||!isFinite(n)?fallback:Math.max(0,Math.min(1,n));}
  function track(key){return tracks&&Object.prototype.hasOwnProperty.call(tracks,key)?tracks[key]:null;}
  function source(key){var t=track(key);return t&&typeof t.file==='string'&&t.file?DIR+t.file:'';}
  function target(key){var t=track(key);return t?clamp(t.volume,.2)*volume:0;}
  // 큰 순간(피격·필살·보스 격파)에는 음악이 잠깐 물러났다가 부드럽게 돌아온다. 이미 더 깊이 물러난 동안에는 얕은 요청을 무시한다.
  var dipDeep=0,dipFrom=0,dipHold=0,dipBack=1;
  function dipped(){if(!dipDeep)return 1;var t=(now()-dipFrom)/1000-dipHold;if(t<=0)return 1-dipDeep;t/=dipBack;if(t>=1){dipDeep=0;return 1;}return 1-dipDeep*(1-t*t*(3-2*t));}
  function dip(deep,hold,back){deep=clamp(deep,0);if(1-dipped()>deep)return;dipDeep=deep;dipHold=Math.max(0,Number(hold)||0);dipBack=Math.max(.05,Number(back)||1);dipFrom=now();}
  function load(){
    try{global.fetch(DIR+'index.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(j){tracks=j&&j.tracks&&typeof j.tracks==='object'?j.tracks:LEGACY;warm();},function(){tracks=LEGACY;warm();});}
    catch(e){tracks=LEGACY;warm();}
  }
  function warm(){
    ready=true;var keys=Object.keys(tracks),first=source('title')?'title':keys.find(function(k){return source(k);});
    if(first)ensure(source(first));
    if(hasUpdate)update(lastMode,lastState);
  }
  function wanted(){return !!main&&live&&enabled&&volume>0&&!away&&!hidden()&&target(current)>0&&source(current)===main.src;}
  function pauseAll(){
    if(!main)return;main.generation++;main.pending=false;main.a.pause();main.a.muted=false;main.a.volume=0;
  }
  function seek(){if(main&&main.seek!==null)try{main.a.currentTime=main.seek;main.seek=null;}catch(e){}}
  function ensure(src){
    if(main)return main;
    try{
      var a=new global.Audio(src),p={a:a,src:src,pending:false,generation:0,lastTry:-Infinity,failed:false,seek:null};
      a.loop=true;a.preload='auto';a.volume=0;main=p;players.main=p;
      if(a.addEventListener){
        a.addEventListener('loadedmetadata',seek);
        a.addEventListener('error',function(){if(!a.error)return;failedSources[p.src]=true;p.failed=true;pauseAll();});
      }
      return p;
    }catch(e){return null;}
  }
  function select(key){
    var src=source(key);if(!src){pauseAll();return false;}
    var p=ensure(src);if(!p)return false;if(p.src===src)return false;
    var time=Number(p.a.currentTime);if(isFinite(time)&&time>=0)positions[p.src]=time;
    // One physical player: cancel the old request before changing its source.
    pauseAll();p.src=src;p.a.src=src;pace(1);p.lastTry=-Infinity;p.failed=!!failedSources[src];
    p.seek=/^(boss|final)/.test(key)?0:positions[src]||0;seek();return true;
  }
  function play(){
    var p=main;if(!p||!wanted()||p.failed||p.pending||!p.a.paused)return;
    p.pending=true;p.lastTry=now();var token=++p.generation,src=p.src;p.a.muted=false;p.a.volume=target(current);seek();
    function done(ok,error){
      if(token!==p.generation||src!==p.src){if(!wanted())pauseAll();return;}
      p.pending=false;
      if(!ok&&error&&error.name==='NotSupportedError'){failedSources[src]=true;p.failed=true;}
      if(!ok||!wanted()){p.a.pause();p.a.volume=0;}else p.a.volume=target(current);
    }
    try{var result=p.a.play();if(result&&result.then)result.then(function(){done(true);},function(e){done(false,e);});else done(true);}
    catch(e){done(false,e);}
  }
  // A gesture retries only the selected track. Muted pre-playing of other songs is never used.
  function unlock(){if(ready&&wanted())play();}
  try{if(global.addEventListener)['pointerdown','touchstart','touchend','click','keydown'].forEach(function(t){global.addEventListener(t,unlock,{capture:true,passive:true});});}catch(e){}
  // 지역(부)마다 다른 곡: 도중 곡은 두 부씩 네 곡, 보스 곡은 부마다 셋을 돌린다. 목록에 없으면 첫 곡으로 돌아간다.
  var FIELDS=['field','field2','field3','field4'],BOSSES=['boss','boss2','boss3'];
  function variant(list,s){
    var A=global.HapilArcade,st=A&&A.STAGES&&A.STAGES[s.stageIndex],part=st&&Number(st.part)>0?Number(st.part):1;
    var key=list===FIELDS?list[Math.min(list.length-1,Math.floor((part-1)/2))]:list[(part-1)%list.length];
    return tracks&&tracks[key]&&source(key)?key:list[0];
  }
  function pick(mode,s){
    if(mode==='paused')return current;
    if(mode!=='playing')return 'title';
    if(!s)return 'field';
    if(s.stage==='won'||s.stage==='lost')return 'title';
    var A=global.HapilArcade,last=A?A.STAGES.length-1:-1,bossy=s.stage==='card'||s.stage==='intro'||s.stage==='bossClear'||(s.stage==='break'&&s.boss&&s.boss.present);
    if(bossy)return s.stageIndex===last&&tracks&&tracks.final?'final':variant(BOSSES,s);
    return variant(FIELDS,s);
  }
  function update(mode,s,soundOn){
    lastMode=mode;lastState=s;hasUpdate=true;if(typeof soundOn==='boolean')enabled=soundOn;
    if(!ready)return;
    var wasLive=live,want=pick(mode,s);current=want;var changed=select(want);
    live=enabled&&volume>0&&target(want)>0&&!!source(want)&&mode!=='paused'&&!away&&!hidden();
    if(!live){pauseAll();return;}
    if(!main)return;main.a.volume=target(current)*dipped();seek();
    // Only rejected autoplay attempts are throttled; a real resume starts immediately.
    if(changed||!wasLive||now()-main.lastTry>=1000)play();
  }
  function suspend(on){away=!!on;if(away){live=false;pauseAll();}}
  function setEnabled(on){enabled=!!on;if(!enabled){live=false;pauseAll();}}
  function setVolume(value){volume=clamp(value,volume);if(volume===0){live=false;pauseAll();}else if(live&&main)main.a.volume=target(current);}
  /* 장단(src/arcade-band-v43.js)이 읽는 시계: 지금 곡과 자리(초), 그리고 곡이 제 음량의 몇 할로 울리는지(사용자 음량 × 잠깐 물러남). */
  function clock(){var on=!!main&&live&&!main.a.paused&&!main.pending&&main.src===source(current);return {key:current,time:on?Number(main.a.currentTime)||0:0,playing:on,level:on?volume*dipped():0};}
  // 곡을 판의 박에 맞출 때만 쓰는 아주 작은 빠르기 조정(±2.5%). 음높이는 브라우저가 지킨다.
  function pace(rate){if(main)try{main.a.playbackRate=Math.max(.97,Math.min(1.03,Number(rate)||1));}catch(e){}}
  try{
    if(global.document&&global.document.addEventListener)global.document.addEventListener('visibilitychange',function(){if(hidden()){live=false;pauseAll();}});
    if(global.addEventListener){global.addEventListener('pagehide',function(){pageAway=true;live=false;pauseAll();});global.addEventListener('pageshow',function(){pageAway=false;});}
  }catch(e){}
  load();
  global.HapilMusic={singlePlayer:true,update:update,pick:pick,suspend:suspend,unlock:unlock,setEnabled:setEnabled,setVolume:setVolume,dip:dip,clock:clock,pace:pace,_players:function(){return players;},_tracks:function(){return tracks;},stats:function(){return {enabled:enabled,volume:volume,current:current,live:live};}};
})(typeof window!=='undefined'?window:globalThis);
