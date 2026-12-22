/* 스토어 교체층(2026-12-11, 사용자 "둘 다 모바일 저격, D-U-N-S 나오면 광고 넣고 광고 제거로 돈 벌게, 그전엔 원스토어·스토브 한국 테스트").
   게임 코드는 이 파일의 HapilStore 만 부른다. 스토어마다 다른 결제(광고 제거)·광고는 어댑터로 바꿔 끼운다.
   - 'none'(기본: 웹·GitHub Pages·원스토어 베타 시험판): 광고 없음, 구매 없음. 지금 게임 동작은 그대로다.
   - 'web'(12-22 SNS 링크용 웹판, tools/build-web.cjs): src/store-web-v43.js 가 register('web', …) 로 구글 H5 게임 광고(Ad Placement API)를 붙인다.
   - 'onestore' / 'play': 안드로이드 앱 안에서 네이티브 플러그인(Capacitor)이 있으면 그것을 부른다.
       결제 플러그인 이름 HapilOneStoreBilling(원스토어 IAP v21, 관리형 상품을 소비하지 않고 acknowledge) / HapilPlayBilling(Play Billing 일회성 비소모).
       광고 플러그인 이름 HapilAds(플레이판=애드몹, 원스토어판=원스토어 광고. 애드몹은 원스토어를 지원 스토어로 보지 않아 제한 게재).
       플러그인이 없으면 'none' 처럼 조용히 아무것도 안 한다.
   - 대상은 빌드가 정한다: tools/build-app-www.cjs --store=onestore|play 가 index.html 에 HAPIL_STORE_TARGET 을 심는다.
   광고 정책(탄막 게임): 플레이 중 배너·전면광고 없음. 결과 화면에서만 전면광고, 처음 판 몇 번과 짧은 간격 안에는 안 띄운다.
   광고 제거를 사면 전면·배너는 영구히 끈다(보상형은 사용자가 고를 때만이라 남긴다).
   2026-12-16(사용자 "결제끄고 원에드맥스 붙이는 작업해봐", "사람들이 많아지면 그때 광고제거 판다던가"): 원스토어판은 광고만으로 시작한다.
   - 결제 켜고 끄기와 광고 간격은 아래 CONFIG 한 곳에서만 바꾼다. 결제 코드는 그대로 두고 CONFIG.billing 만 true 로 바꾸면 다음 업데이트에서 광고 제거 판매가 열린다.
   - 원스토어판 광고는 원애드맥스(ONE AdMax, 원스토어 광고 SDK). 네이티브 쪽은 app/android 의 HapilAdsPlugin.java.
   - 보상형: 게임 오버 화면에서 사용자가 누를 때만(하트 하나 더 들고 다시). 전면: 결과 화면에서만, 처음 몇 판과 첫 15분은 없고, 3판에 한 번·최소 8분 간격. 플레이·보스전 중에는 어떤 광고도 없다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilStore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var KEY='hapil-store-v1',SKU_REMOVE_ADS='remove_ads';
  /* ── 여기만 고치면 된다 ── */
  var CONFIG={
    /* 광고 제거 결제를 열지(스토어별). 지금은 모두 끔: 구매 버튼·구매 복원 모두 안 한다. */
    billing:{onestore:false,play:false},
    /* 결과 화면 전면광고 간격(넉넉하게). firstAfterRuns: 이 판 수 전에는 안 띄움, everyRuns: 그 뒤 몇 판에 한 번, minGapMs: 광고 사이 최소 간격, graceMs: 처음 켠 뒤 이 시간 동안은 없음 */
    interstitial:{firstAfterRuns:4,everyRuns:3,minGapMs:8*60*1000,graceMs:15*60*1000},
    /* 보상형 광고를 본 직후에는 전면광고를 이만큼 쉰다(광고 두 번 연속 방지) */
    rewardedQuietMs:8*60*1000,
    /* 쓰러진 자리에서 광고 보고 부활(12-22): 한 판(한 번 시작해서 끝날 때까지)에 몇 번까지. 0 이면 부활 제안을 안 띄운다.
       1 은 코디네이터 추천값(탄막 긴장감 유지), 사용자 확정 전. 여기 숫자만 바꾸면 된다. */
    revivesPerRun:1
  };
  var POLICY=CONFIG.interstitial;
  var memory={},storage=null;
  function store(){
    if(storage)return storage;
    try{if(global.localStorage){global.localStorage.getItem(KEY);return global.localStorage;}}catch(e){}
    return {getItem:function(k){return Object.prototype.hasOwnProperty.call(memory,k)?memory[k]:null;},setItem:function(k,v){memory[k]=String(v);}};
  }
  function load(){
    var s=null;try{s=JSON.parse(store().getItem(KEY)||'null');}catch(e){}
    s=s&&typeof s==='object'?s:{};
    return {adsRemoved:s.adsRemoved===true,runs:Math.max(0,s.runs|0),lastAdAt:+s.lastAdAt||0,firstSeenAt:+s.firstSeenAt||0};
  }
  function save(s){try{store().setItem(KEY,JSON.stringify(s));}catch(e){}}
  function resolved(v){return Promise.resolve(v);}
  /* 순수 함수: 이번 결과 화면에서 전면광고를 띄울지. st={adsRemoved,runs,lastAdAt,firstSeenAt}, now=ms */
  function shouldShowInterstitial(st,now,policy){
    var p=policy||POLICY;if(!st||st.adsRemoved)return false;
    if(st.runs<p.firstAfterRuns)return false;
    if(st.firstSeenAt&&now-st.firstSeenAt<p.graceMs)return false;
    if(st.lastAdAt&&now-st.lastAdAt<p.minGapMs)return false;
    return (st.runs-p.firstAfterRuns)%p.everyRuns===0;
  }
  var NONE={
    billing:{available:function(){return false;},owned:function(){return resolved([]);},buy:function(){return resolved({ok:false,reason:'unavailable'});}},
    ads:{available:function(){return false;},interstitial:function(){return resolved({shown:false,reason:'unavailable'});},rewarded:function(){return resolved({rewarded:false,reason:'unavailable'});},banner:function(){return resolved(false);}}
  };
  function plugin(name){var c=global.Capacitor;return c&&c.Plugins&&c.Plugins[name]||null;}
  /* 네이티브 플러그인 계약: owned()→{skus:[...]}, buy({sku})→{ok,sku,reason}(결제 플러그인은 아직 없음),
     HapilAds(app/android/.../HapilAdsPlugin.java): interstitial({placement})→{shown,reason}, rewarded({placement})→{rewarded,shown,reason}, status()→{configured,interstitialLoaded,rewardedLoaded}, banner({show}) */
  function nativeAdapter(billingName){
    return {
      billing:{available:function(){return !!plugin(billingName);},
        owned:function(){var b=plugin(billingName);if(!b)return resolved([]);return b.owned().then(function(r){return (r&&r.skus)||[];});},
        buy:function(sku){var b=plugin(billingName);if(!b)return resolved({ok:false,reason:'unavailable'});return b.buy({sku:sku});}},
      ads:{available:function(){return !!plugin('HapilAds');},
        interstitial:function(placement){var a=plugin('HapilAds');if(!a)return resolved({shown:false,reason:'unavailable'});return a.interstitial({placement:placement});},
        rewarded:function(placement){var a=plugin('HapilAds');if(!a)return resolved({rewarded:false,reason:'unavailable'});return a.rewarded({placement:placement});},
        rewardedReady:function(){var a=plugin('HapilAds');if(!a||!a.status)return resolved(false);return a.status().then(function(r){return !!(r&&r.rewardedLoaded);});},
        banner:function(show){var a=plugin('HapilAds');if(!a)return resolved(false);return a.banner({show:!!show}).then(function(){return !!show;});}}
    };
  }
  var adapters={none:NONE,onestore:nativeAdapter('HapilOneStoreBilling'),play:nativeAdapter('HapilPlayBilling')};
  function target(){var t=String(global.HAPIL_STORE_TARGET||'none');return adapters[t]?t:'none';}
  function billingOn(){return CONFIG.billing[target()]===true;}
  var NO_BILLING=NONE.billing;
  /* 결제가 꺼져 있으면 결제 어댑터 대신 '없음'을 돌려준다(코드는 남아 있고, 켜면 그대로 쓴다) */
  function adapter(){var a=adapters[target()];return billingOn()?a:{billing:NO_BILLING,ads:a.ads};}
  /* 네이티브 호출을 함수로 받아 즉시 throw 와 거부를 모두 막는다 */
  function safe(call,fallback){try{return Promise.resolve(call()).catch(function(){return fallback;});}catch(e){return resolved(fallback);}}
  var st=null;
  function state(){if(!st){st=load();if(!st.firstSeenAt){st.firstSeenAt=Date.now();save(st);}}return st;}
  function restore(){
    var a=adapter();if(!a.billing.available())return resolved(state().adsRemoved);
    return safe(function(){return a.billing.owned();},null).then(function(skus){
      if(skus){var s=state();s.adsRemoved=skus.indexOf(SKU_REMOVE_ADS)>=0;save(s);if(s.adsRemoved)safe(function(){return a.ads.banner(false);},false);}
      return state().adsRemoved;
    });
  }
  function buyRemoveAds(){
    var a=adapter();if(!a.billing.available())return resolved({ok:false,reason:'unavailable'});
    return safe(function(){return a.billing.buy(SKU_REMOVE_ADS);},{ok:false,reason:'error'}).then(function(r){
      r=r||{ok:false,reason:'error'};
      if(r.ok||r.reason==='already_owned'){var s=state();s.adsRemoved=true;save(s);safe(function(){return a.ads.banner(false);},false);return {ok:true};}
      return {ok:false,reason:r.reason||'cancelled'};
    });
  }
  /* 결과 화면에 들어설 때 한 번. info={won,dev,quiet}. 절대 throw 하지 않는다. */
  function onRunEnd(info){
    info=info||{};if(info.dev||info.quiet)return resolved({shown:false,reason:'skipped'});
    var s=state(),now=Date.now();s.runs++;save(s);
    var a=adapter();if(!a.ads.available()||!shouldShowInterstitial(s,now))return resolved({shown:false,reason:a.ads.available()?'policy':'unavailable'});
    return safe(function(){return a.ads.interstitial('result');},{shown:false,reason:'error'}).then(function(r){r=r||{shown:false};if(r.shown){s.lastAdAt=Date.now();save(s);}return r;});
  }
  /* 사용자가 직접 고른 보상형 광고. 본 뒤에는 전면광고를 잠시 쉰다. {rewarded:true} 일 때만 보상을 준다. */
  function rewarded(placement){var a=adapter();if(!a.ads.available())return resolved({rewarded:false,reason:'unavailable'});
    return safe(function(){return a.ads.rewarded(placement);},{rewarded:false,reason:'error'}).then(function(r){r=r||{rewarded:false,reason:'error'};
      if(r.shown===true||r.rewarded===true){var s=state();s.lastAdAt=Date.now()-Math.max(0,POLICY.minGapMs-CONFIG.rewardedQuietMs);save(s);}
      return {rewarded:r.rewarded===true,reason:r.reason};});}
  /* 보상형 광고 단추를 보여 줄지: 광고가 실제로 불러와져 있을 때만 true */
  function rewardedReady(){var a=adapter();if(!a.ads.available()||!a.ads.rewardedReady)return resolved(false);return safe(function(){return a.ads.rewardedReady();},false).then(function(v){return v===true;});}
  /* 이번 판에서 광고 부활을 몇 번까지 줄지(광고가 아예 없는 대상이면 0) */
  function reviveAllowed(){var a=adapter();return a.ads.available()?Math.max(0,CONFIG.revivesPerRun|0):0;}
  /* 화면이 바뀔 때마다(app setMode). 웹판 배너처럼 화면에 따라 켜고 끄는 광고가 쓴다. 광고 제거를 샀으면 배너를 끈다. */
  function onMode(mode){var a=adapter();if(!a.ads.available()||!a.ads.onMode)return;var off=state().adsRemoved;safe(function(){return a.ads.onMode(off?'off':mode);},null);}
  function init(){return restore().then(function(){return target();},function(){return target();});}
  return {revision:2,SKU_REMOVE_ADS:SKU_REMOVE_ADS,CONFIG:CONFIG,POLICY:POLICY,init:init,target:target,billingOn:billingOn,rewardedReady:rewardedReady,
    adsRemoved:function(){return state().adsRemoved;},canBuy:function(){return adapter().billing.available();},
    buyRemoveAds:buyRemoveAds,restore:restore,onRunEnd:onRunEnd,rewarded:rewarded,reviveAllowed:reviveAllowed,onMode:onMode,shouldShowInterstitial:shouldShowInterstitial,
    register:function(name,impl){if(name!=='none')adapters[name]=impl;},
    _reset:function(opts){st=null;memory={};storage=opts&&opts.storage||null;}};
});
