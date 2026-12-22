/* 웹판 광고 어댑터(2026-12-22, 사용자 "광고넣은다음 sns나 웹이나 유튜브로 전세계로 뿌려서", "죽으면 광고보고나면 다시 부활하게끔", "게임할때는 작은 배너광고만").
   SNS 링크로 여는 웹판(tools/build-web.cjs 가 만든 dist-web)에서만 켜진다. 깃허브 Pages·앱판에서는 이 파일이 실리지 않거나, 실려도 대상이 'web' 이 아니라 아무것도 안 한다.
   - 보상형·전면: 구글 H5 게임 광고(Ad Placement API, adBreak/adConfig). https://developers.google.com/ad-placement/apis
       rewardedReady() = adBreak({type:'reward'}) 를 미리 걸어 beforeReward(showAdFn) 가 오면 '광고 있음'. rewarded() = 그 showAdFn 을 부른다. adViewed 일 때만 보상.
       interstitial() = adBreak({type:'next'}) (결과 화면, 빈도는 store-v43.js CONFIG.interstitial + 구글 자체 빈도 제한).
   - 배너: 애드센스 디스플레이 광고 단위(<ins class="adsbygoogle">) 하나를 화면 아래 고정 띠에 둔다. 어느 화면에서 보일지는 HAPIL_WEB_ADS.banner('menu'|'play'|'off').
   - 광고 스크립트는 게임이 다 뜬 뒤(첫 화면 단추가 켜진 뒤)에 불러 첫 로딩을 늦추지 않는다.
   다른 페이지 안(원스토어 앱의 iframe 등, HAPIL_FRAMED)에서는 구글 광고를 켜지 않는다(원스토어 첫 출시는 광고 없음, 12-22).
   설정: 빌드가 넣는 window.HAPIL_WEB_ADS = {client:'ca-pub-…', test:true|false, bannerSlot:'…', banner:'menu'}. client 가 없으면 광고는 없다(부활 제안도 안 뜬다). */
(function(global){
  'use strict';
  var Store=global.HapilStore,doc=global.document;
  if(!Store||!Store.register||!doc)return;
  var cfg=global.HAPIL_WEB_ADS||{},framed=!!global.HAPIL_FRAMED,client=!framed&&typeof cfg.client==='string'&&/^ca-pub-\d{6,}$/.test(cfg.client)?cfg.client:'';
  var bannerMode=cfg.banner==='play'||cfg.banner==='off'?cfg.banner:'menu',bannerSlot=typeof cfg.bannerSlot==='string'&&/^\d{5,}$/.test(cfg.bannerSlot)?cfg.bannerSlot:'';
  var READY_WAIT_MS=2500,SHOW_LIMIT_MS=120000;
  var loaded=false,failed=false,pending=null,probing=null,bannerEl=null,bannerPushed=false,lastMode='title';
  function push(o){try{(global.adsbygoogle=global.adsbygoogle||[]).push(o);}catch(e){}}
  function adBreak(o){push(o);}
  function notify(open){ // 광고가 떠 있는 동안 게임 소리를 끄고 판을 멈춘다(app 이 듣는다)
    doc.documentElement.classList.toggle('web-ad-open',!!open);
    try{global.dispatchEvent(new CustomEvent('hapil-ad',{detail:{open:!!open}}));}catch(e){}
  }
  function load(){
    if(loaded||!client)return;loaded=true;
    var sc=doc.createElement('script');sc.async=true;sc.crossOrigin='anonymous';
    sc.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);
    if(cfg.test)sc.setAttribute('data-adbreak-test','on'); // 시험 모드: 실제 수익 없이 시험 광고만(출시 전 반드시 끈다)
    sc.onerror=function(){failed=true;}; // 광고 차단기·네트워크: 광고 없이 그냥 게임
    doc.head.appendChild(sc);
    push({preloadAdBreaks:'on',sound:'on'}); // adConfig
    setTimeout(function(){onMode(lastMode);},0); // 이미 배너 화면이면 광고 단위를 채운다
  }
  /* 첫 화면이 준비된 뒤(시작 단추가 켜지면) 광고 스크립트를 부른다 */
  function loadWhenReady(){
    var b=doc.getElementById('arcade-start');
    if(!b||!b.disabled){setTimeout(load,800);return;}
    var mo=new MutationObserver(function(){if(!b.disabled){mo.disconnect();setTimeout(load,800);}});
    mo.observe(b,{attributes:true,attributeFilter:['disabled']});
  }
  function available(){return !!client&&!failed;}
  function rewardedReady(){
    if(!available())return Promise.resolve(false);
    if(pending&&!pending.used)return Promise.resolve(true);
    if(probing)return probing;
    if(!loaded)load();
    probing=new Promise(function(resolve){
      var slot={used:false,viewed:false,done:null,show:null},settled=false;
      function settle(v){if(settled)return;settled=true;probing=null;resolve(v);}
      adBreak({type:'reward',name:'revive',
        beforeReward:function(showAdFn){slot.show=showAdFn;pending=slot;settle(true);},
        beforeAd:function(){notify(true);},afterAd:function(){notify(false);},
        adDismissed:function(){slot.viewed=false;},adViewed:function(){slot.viewed=true;},
        adBreakDone:function(info){
          var st=info&&info.breakStatus||'other';if(pending===slot)pending=null;
          if(slot.done){var d=slot.done;slot.done=null;d({rewarded:slot.viewed===true&&st==='viewed',shown:st==='viewed'||st==='dismissed',reason:st==='viewed'?'viewed':st==='dismissed'?'dismissed':st});}
          settle(false);
        }});
      setTimeout(function(){settle(false);},READY_WAIT_MS);
    });
    return probing;
  }
  function rewarded(){
    return rewardedReady().then(function(ok){
      var slot=pending;if(!ok||!slot||slot.used||!slot.show)return {rewarded:false,reason:'not_loaded'};
      slot.used=true;
      return new Promise(function(resolve){
        var t=setTimeout(function(){if(slot.done){slot.done=null;notify(false);resolve({rewarded:slot.viewed===true,shown:true,reason:'timeout'});}},SHOW_LIMIT_MS);
        slot.done=function(r){clearTimeout(t);resolve(r);};
        try{slot.show();}catch(e){slot.done=null;clearTimeout(t);resolve({rewarded:false,reason:'error'});}
      });
    });
  }
  function interstitial(placement){
    if(!available())return Promise.resolve({shown:false,reason:'unavailable'});
    if(!loaded)load();
    return new Promise(function(resolve){
      var done=false,t=setTimeout(function(){fin({shown:false,reason:'timeout'});},SHOW_LIMIT_MS);
      function fin(r){if(done)return;done=true;clearTimeout(t);notify(false);resolve(r);}
      adBreak({type:'next',name:String(placement||'result'),beforeAd:function(){notify(true);},afterAd:function(){notify(false);},
        adBreakDone:function(info){var st=info&&info.breakStatus||'other';fin({shown:st==='viewed'||st==='dismissed',reason:st});}});
    });
  }
  /* 아래 고정 배너 띠. 광고 단위 번호(bannerSlot)가 있어야 만든다. */
  function bannerWanted(mode){
    if(!bannerSlot||bannerMode==='off'||mode==='off')return false;
    if(mode==='playing')return bannerMode==='play';
    return mode!=='revive'&&mode!=='story'&&mode!=='chapter'&&mode!=='partyRest'; // 부활 제안·이야기·챕터 카드에는 띄우지 않는다
  }
  function bannerShow(on){
    if(!on&&!bannerEl)return;
    if(!bannerEl){
      bannerEl=doc.createElement('div');bannerEl.id='web-ad-banner';bannerEl.setAttribute('aria-label','advertisement');
      var ins=doc.createElement('ins');ins.className='adsbygoogle';ins.style.cssText='display:inline-block;width:320px;height:50px';
      ins.setAttribute('data-ad-client',client);ins.setAttribute('data-ad-slot',bannerSlot);if(cfg.test)ins.setAttribute('data-adtest','on');
      bannerEl.appendChild(ins);doc.body.appendChild(bannerEl);
    }
    bannerEl.hidden=!on;doc.documentElement.classList.toggle('web-banner-on',!!on);
    if(on&&!bannerPushed&&loaded){bannerPushed=true;push({});}
  }
  function onMode(mode){lastMode=mode;bannerShow(available()&&bannerWanted(mode));}
  Store.register('web',{
    billing:{available:function(){return false;},owned:function(){return Promise.resolve([]);},buy:function(){return Promise.resolve({ok:false,reason:'unavailable'});}},
    ads:{available:available,rewardedReady:rewardedReady,rewarded:rewarded,interstitial:interstitial,
      banner:function(show){bannerShow(!!show&&available());return Promise.resolve(!!show);},onMode:onMode}
  });
  if(String(global.HAPIL_STORE_TARGET||'')==='web'&&client){
    if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',loadWhenReady);else loadWhenReady();
  }
  global.HapilWebAds={config:{client:client,test:!!cfg.test,banner:bannerMode,bannerSlot:bannerSlot},state:function(){return {loaded:loaded,failed:failed,pending:!!(pending&&!pending.used),banner:!!(bannerEl&&!bannerEl.hidden)};}};
})(typeof window!=='undefined'?window:globalThis);
