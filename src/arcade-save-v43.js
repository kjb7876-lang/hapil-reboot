/* 저장·불러오기(사용자 12-26 "저장불러오기등도 그리고 세이브파일로 이어서 할 수 있게").
   - 세이브 한 벌 = 진행·중간 저장·편대 원정·성장나무·챕터 기록 등 KEYS 의 저장값을 글자 그대로 담은 것. 기기마다 다른 것(그래픽 품질·언어·진단·광고 제거 구매)은 담지 않는다.
   - 저장 칸 셋 + '불러오기 전 기록' 하나는 이 기기에, 세이브 파일(.json)과 기록 코드는 다른 기기로.
   - 불러오기는 지금 기록과 '바꾸기'다. 바꾸기 직전의 기록을 늘 남겨 되돌릴 수 있고, 쓰다가 실패하면 원래대로 돌려놓는다.
   앱(arcade-app-v43.js)이 불러온 뒤 페이지를 다시 읽어 모든 모듈이 새 저장값으로 시작한다. */
(function(root,factory){
  var api=factory(root);if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HapilSave=api;
})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  var SAVE='hapil-arcade-save-v43',CHECK='hapil-arcade-checkpoint-v43',RUN='hapil.ai-party.expedition.campaign.v1',PARTY='hapil.arcade.party-controls.v1',SETTINGS='hapil-arcade-settings-v43';
  var KEYS=[SAVE,'hapil-arcade-save-v43-bak','hapil-arcade-chapters-v43',CHECK,'hapil-arcade-best-v43','hapil-arcade-bests-v43','hapil-arcade-grove-v1',
    'hapil-arcade-hero-v43','hapil-arcade-journey-hero-v43','hapil-arcade-boss-seen-v4','hapil-arcade-v43-drill','hapil-arcade-v43-spellbook','hapil-arcade-v43-hue','hapil-arcade-scrolls-v1',
    RUN,'hapil.ai-party.campaign.v1','hapil.ai-party.forge.v1',PARTY];
  var SLOTS_KEY='hapil-arcade-slots-v1',SLOTS=3,MAX_TEXT=2000000;

  function hash(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return ('0000000'+(h>>>0).toString(16)).slice(-8);}
  function parse(text){try{var v=JSON.parse(text);return v&&typeof v==='object'&&!Array.isArray(v)?v:null;}catch(e){return null;}}
  /* 저장소를 막아 둔 브라우저에서도 화면은 열리고 파일은 만들 수 있게 한다(쓰기는 실패로 돌아온다). */
  function storage(){
    try{root.localStorage.getItem(SAVE);return root.localStorage;}
    catch(e){return {getItem:function(){return null;},setItem:function(){throw e;},removeItem:function(){}};}
  }
  /* memory: 앱이 들고 있는 지금 값(키→글자). 저장 공간이 모자라 자동 저장이 실패했을 때도 옛 저장값이 아니라 지금 기록이 나가게 이것이 우선한다. */
  function capture(store,now,memory){
    var keys={},v;KEYS.concat(SETTINGS).forEach(function(k){v=memory&&typeof memory[k]==='string'?memory[k]:store.getItem(k);if(typeof v==='string')keys[k]=v;});
    return {game:'HAPIL',kind:'save',v:1,at:now,keys:keys};
  }
  /* 밖에서 온 값: 아는 키의 글자만 남긴다. 값의 속은 게임이 읽을 때마다 하던 검사(Progress.sanitize 등)가 다시 본다. */
  function clean(b){
    if(!b||typeof b!=='object'||b.game!=='HAPIL'||b.kind!=='save'||b.v!==1||!b.keys||typeof b.keys!=='object')return null;
    var keys={};KEYS.concat(SETTINGS).forEach(function(k){if(Object.prototype.hasOwnProperty.call(b.keys,k)&&typeof b.keys[k]==='string')keys[k]=b.keys[k];});
    var p=parse(keys[SAVE]);if(!p||!Array.isArray(p.cleared))return null;
    return {game:'HAPIL',kind:'save',v:1,at:typeof b.at==='number'&&isFinite(b.at)&&b.at>0?b.at:0,keys:keys};
  }
  function pack(b){return JSON.stringify(Object.assign({},b,{sum:hash(JSON.stringify(b.keys))}),null,1);}
  function unpack(text){
    text=String(text||'');if(text.length>MAX_TEXT)return null;
    var b=parse(text.replace(/^\ufeff/,''));if(!b||!b.keys||b.sum!==hash(JSON.stringify(b.keys)))return null;return clean(b);
  }
  /* 저장값을 통째로 바꾼다. 하나라도 못 쓰면(공간 부족) 전부 원래대로 돌리고 false. */
  function apply(store,b,now){
    b=clean(b);if(!b)return false;
    var next=Object.assign({},b.keys),old={},cp=parse(next[CHECK]);
    if(cp){cp.at=now;next[CHECK]=JSON.stringify(cp);} // 중간 저장은 30일이 지나면 버린다 → 오래된 세이브 파일도 멈춘 구간부터 이어지게 지금 시각으로
    KEYS.forEach(function(k){old[k]=store.getItem(k);});
    function put(from){KEYS.forEach(function(k){if(typeof from[k]==='string')store.setItem(k,from[k]);else store.removeItem(k);});}
    try{put(next);if(store.getItem(SAVE)!==next[SAVE])throw new Error('not saved');}
    catch(e){try{KEYS.forEach(function(k){store.removeItem(k);});put(old);}catch(e2){}return false;}
    try{if(typeof next[SETTINGS]==='string'&&store.getItem(SETTINGS)===null)store.setItem(SETTINGS,next[SETTINGS]);}catch(e){} // 소리·조작 설정은 이 기기에 아직 없을 때만
    return true;
  }
  function readSlots(store){
    var raw=null;try{raw=parse(store.getItem(SLOTS_KEY));}catch(e){}
    var list=raw&&Array.isArray(raw.slots)?raw.slots:[],out={v:1,slots:[],undo:clean(raw&&raw.undo)};
    for(var i=0;i<SLOTS;i++)out.slots.push(clean(list[i]));return out;
  }
  function writeSlots(store,s){try{var t=JSON.stringify(s);store.setItem(SLOTS_KEY,t);return store.getItem(SLOTS_KEY)===t;}catch(e){return false;}}
  /* 그 세이브로 '이어하기'를 누르면 서게 될 자리와 요약. 앱의 이어하기와 같은 순서로 고른다(편대 원정 → 진행 기록). */
  function describe(b,Arcade){
    var P=Arcade.Progress,p=P.sanitize(parse(b.keys[SAVE])),d=(parse(b.keys[SAVE])||{}).difficulty;if(!Object.prototype.hasOwnProperty.call(Arcade.DIFFICULTY,d))d=p.difficulty;
    var stage=P.resume(p),run=parse(b.keys[RUN]),prefs=parse(b.keys[PARTY])||{},on=(prefs.choices||{})[d];
    if(run&&(run.status==='battle'||run.status==='rest')&&run.difficulty===d&&(on===undefined?d==='hell':on===true)&&Number.isInteger(run.stage))stage=Math.max(0,Math.min(Arcade.STAGES.length-1,run.status==='rest'?run.stage:run.stage-1));
    return {stage:stage,part:Arcade.STAGES[stage].part,name:Arcade.STAGES[stage].name,difficulty:d,cleared:p.cleared.length,stars:P.totalStars(p),total:Arcade.STAGES.length,at:b.at};
  }
  function fileName(info,date){
    function two(n){return ('0'+n).slice(-2);}
    return 'HAPIL-STAGE'+two(info.stage+1)+'-'+date.getFullYear()+two(date.getMonth()+1)+two(date.getDate())+'-'+two(date.getHours())+two(date.getMinutes())+'.json';
  }

  /* ── 파일 주고받기 ── 앱(안드로이드)은 저장 위치를 고르는 창, 아이폰은 공유 창('파일에 저장'), 나머지는 내려받기. 돌려주는 값: 'saved' | 'cancel' | 'fail' */
  function deliver(name,text){
    var nav=root.navigator||{},plugin=root.Capacitor&&root.Capacitor.Plugins&&root.Capacitor.Plugins.HapilFiles;
    if(plugin&&plugin.save)return plugin.save({name:name,data:text}).then(function(r){return r&&r.saved?'saved':'cancel';},function(){return 'fail';});
    function download(){
      try{
        var url=root.URL.createObjectURL(new root.Blob([text],{type:'application/json'})),a=root.document.createElement('a');
        a.href=url;a.download=name;a.hidden=true;root.document.body.appendChild(a);a.click();a.remove();setTimeout(function(){root.URL.revokeObjectURL(url);},60000);return 'saved';
      }catch(e){return 'fail';}
    }
    var apple=/iP(hone|ad|od)/.test(nav.userAgent||'')||nav.platform==='MacIntel'&&nav.maxTouchPoints>1;
    if(apple&&nav.canShare&&root.File)try{
      var file=new root.File([text],name,{type:'application/json'});
      if(nav.canShare({files:[file]}))return nav.share({files:[file]}).then(function(){return 'saved';},function(e){return e&&e.name==='AbortError'?'cancel':download();});
    }catch(e){}
    return Promise.resolve(download());
  }
  function readFile(file){
    return new Promise(function(done){
      if(!file||file.size>MAX_TEXT){done('');return;}
      var r=new root.FileReader();r.onload=function(){done(String(r.result||''));};r.onerror=function(){done('');};r.readAsText(file);
    });
  }

  /* ── 화면 ── on: {T, text, lang(), Arcade, now():세이브, canSave():bool, load(세이브):bool, code():string, decode(text):세이브|null, merge(text):string|null, paused():bool} */
  var NUMERALS=['壹','貳','參'];
  function mount(doc,body,on){
    var store=storage(),slots=null,pending=null,armed=-1,fresh=-1,armTimer=0,message='',tr=on.text;
    var $=function(id){return doc.getElementById(id);},picker=$('save-file'),codeBox=$('save-code');
    function el(tag,cls,label){var e=doc.createElement(tag);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e;}
    function button(label,act,cls){var b=el('button',cls||'',label);b.type='button';b.addEventListener('click',act);return b;}
    function say(m){message=m||'';var s=$('save-message');if(s)s.textContent=message;}
    function when(at){return at?new Date(at).toLocaleString(on.lang(),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):'';}
    function row(mark,label,b,actions,cls){
      var r=el('div','sv-row'+(cls?' '+cls:'')+(b?'':' empty')),m=el('div','sv-mark',mark),t=el('div','sv-text');m.setAttribute('aria-hidden','true');r.appendChild(m);r.appendChild(t);
      var info=b&&describe(b,on.Arcade);
      if(!info)t.appendChild(el('span','',tr('빈 칸')));
      else{ // 단추가 있는 줄은 좁다 → 별은 빼고 자리·난이도·이름만
        var name=tr(info.name),slim=!!actions,time=when(info.at);r.dataset.part=String(info.part);
        if(label||time)t.appendChild(el('small','',label+(label&&time&&!slim?' · ':'')+(label&&slim?'':time)));
        t.appendChild(el('b','','STAGE '+(info.stage+1)+(slim?'':' · '+name)));
        t.appendChild(el('span','',on.T(info.difficulty)+' · '+(slim?(label&&time?time:name):tr('별 {stars} / {max}',{stars:info.stars,max:info.total*3}))));
      }
      if(actions){var a=el('div','sv-actions');actions.forEach(function(x){if(x)a.appendChild(x);});r.appendChild(a);}
      return r;
    }
    function current(){return Object.assign(on.now(),{at:0});} // 지금 기록에는 시각을 적지 않는다
    function ask(b){disarm();pending=b;say('');paint();var go=body.querySelector('.primary');if(go)go.focus({preventScroll:true});}
    function disarm(){armed=-1;clearTimeout(armTimer);}
    function saveTo(i){
      if(slots.slots[i]&&armed!==i){disarm();armed=i;armTimer=setTimeout(function(){disarm();say('');paint();},4000);say(tr('한 번 더 누르면 이 칸에 덮어씁니다.'));paint();focusSlot(i);return;}
      disarm();var before=slots.slots[i];slots.slots[i]=on.now();
      if(on.canSave()&&writeSlots(store,slots)){fresh=i;say(tr('{n}번 칸에 저장했습니다.',{n:i+1})+(on.paused()?' '+tr('불러오면 지금 구간의 처음부터 이어집니다.'):''));}
      else{slots.slots[i]=before;say(on.T('noSave'));}
      paint();fresh=-1;focusSlot(i);
    }
    function focusSlot(i){var b=body.querySelector('[data-slot="'+i+'"]');if(b)b.focus({preventScroll:true});}
    function confirmLoad(){
      var was=slots.undo,b=pending;slots.undo=on.now();
      if(!writeSlots(store,slots)||!on.load(b)){slots.undo=was;writeSlots(store,slots);pending=null;say(on.T('noSave'));paint();} // 되돌릴 기록을 남기지 못하면 불러오지 않는다
    }
    function paint(){
      body.textContent='';codeBox.hidden=true;var foot=$('arcade-save-back');foot.hidden=!!pending;
      if(pending){
        body.appendChild(row('今',tr('지금 기록'),current(),null,'past'));
        body.appendChild(el('div','sv-arrow','↓'));
        body.appendChild(row('續',tr('불러올 기록'),pending,null,'now'));
        body.appendChild(el('p','note',tr('지금 기록은 ‘불러오기 전 기록’으로 남아 다음에 불러올 때까지 되돌릴 수 있습니다.').replace(/’(?=[가-힣])/g,'’\u2060')));
        body.appendChild(button(tr('이 기록으로 이어하기'),confirmLoad,'primary'));
        body.appendChild(button(tr('취소'),cancel));
        return;
      }
      body.appendChild(row('今',tr('지금 기록')+' · '+tr('자동 저장'),current(),null,'now'));
      slots.slots.forEach(function(b,i){
        var s=button(armed===i?tr('덮어쓰기'):tr('저장하기'),function(){saveTo(i);},armed===i?'armed':'');s.dataset.slot=String(i);s.setAttribute('aria-label',tr('{n}번 칸',{n:i+1})+' · '+s.textContent);
        var l=b&&button(tr('불러오기'),function(){ask(b);});if(l)l.setAttribute('aria-label',tr('{n}번 칸',{n:i+1})+' · '+l.textContent);
        if(l)l.className='load';body.appendChild(row(NUMERALS[i],'',b,[s,l],fresh===i?'fresh':'')); // 방금 저장한 칸은 도장을 찍듯 잠깐 진해진다
      });
      if(slots.undo)body.appendChild(row('前',tr('불러오기 전 기록'),slots.undo,[button(tr('되돌리기'),function(){ask(slots.undo);})],'undo'));
      var files=el('div','row sv-files');files.appendChild(button(tr('세이브 파일로 저장'),exportFile));files.appendChild(button(tr('세이브 파일 불러오기'),function(){picker.value='';picker.click();}));body.appendChild(files);
      codeBox.hidden=false;
    }
    function exportFile(){
      disarm();var b=on.now(),name=fileName(describe(b,on.Arcade),new Date());
      deliver(name,pack(b)).then(function(r){
        if(r==='saved')say(tr('세이브 파일을 만들었습니다. 다른 기기의 이 화면에서 불러오면 이어서 할 수 있습니다.'));
        else if(r==='fail')say(tr('파일을 만들지 못했습니다. 기록 코드를 복사해 옮겨 주세요.'));
      });
    }
    function take(b){if(b)ask(b);else say(tr('세이브 파일이 아니거나 손상된 파일입니다.'));}
    function closeCode(){$('chapter-code').hidden=true;$('chapter-import-go').hidden=true;codeBox.classList.remove('open');}
    function cancel(){pending=null;say('');paint();}
    picker.addEventListener('change',function(){var f=picker.files&&picker.files[0];if(f)readFile(f).then(function(t){take(unpack(t)||on.decode(t));});});
    $('chapter-export').addEventListener('click',function(){
      var code=on.code(),box=$('chapter-code');box.hidden=false;box.value=code;codeBox.classList.add('open');$('chapter-import-go').hidden=true;try{box.select();}catch(e){}
      var done=function(ok){say(tr(ok?'기록 코드를 복사했습니다. 메모 앱 등에 붙여 두면 다른 기기에서 [기록 코드 불러오기]로 이어 할 수 있습니다.':'아래 기록 코드를 길게 눌러 복사해 두세요.'));};
      try{root.navigator.clipboard.writeText(code).then(function(){done(true);},function(){done(false);});}catch(e){done(false);}
    });
    $('chapter-import').addEventListener('click',function(){var box=$('chapter-code');box.hidden=false;box.value='';box.placeholder=tr('HAPIL43- 로 시작하는 기록 코드를 붙여 넣으세요');codeBox.classList.add('open');$('chapter-import-go').hidden=false;say('');try{box.focus();}catch(e){}});
    $('chapter-import-go').addEventListener('click',function(){
      var t=$('chapter-code').value,b=on.decode(t);if(b){closeCode();ask(b);return;}
      var merged=on.merge(t); // 12-26 전에 만든 코드에는 진행 기록만 있다 → 예전처럼 지금 기록에 합친다
      if(merged===null){say(tr('코드를 읽지 못했습니다. HAPIL43- 부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.'));return;}
      closeCode();paint();say(merged);
    });
    return {
      open:function(){slots=readSlots(store);pending=null;disarm();closeCode();say('');paint();},
      refresh:function(){var m=message;paint();say(m);},
      back:function(){if(pending){cancel();return true;}if(codeBox.classList.contains('open')){closeCode();say('');return true;}return false;}
    };
  }
  return {KEYS:KEYS,storage:storage,SLOTS_KEY:SLOTS_KEY,SLOTS:SLOTS,capture:capture,clean:clean,pack:pack,unpack:unpack,apply:apply,readSlots:readSlots,writeSlots:writeSlots,describe:describe,fileName:fileName,mount:mount};
});
