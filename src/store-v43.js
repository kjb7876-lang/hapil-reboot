/* 스토어 교체층(2026-12-11, 사용자 "둘 다 모바일 저격, D-U-N-S 나오면 광고 넣고 광고 제거로 돈 벌게, 그전엔 원스토어·스토브 한국 테스트").
   게임 코드는 이 파일의 HapilStore 만 부른다. 스토어마다 다른 결제(광고 제거)·광고는 어댑터로 바꿔 끼운다.
   - 'none'(기본: 웹·GitHub Pages·원스토어 베타 시험판): 광고 없음, 구매 없음. 지금 게임 동작은 그대로다.
   - 'onestore' / 'play': 안드로이드 앱 안에서 네이티브 플러그인(Capacitor)이 있으면 그것을 부른다.
       결제 플러그인 이름 HapilOneStoreBilling(원스토어 IAP v21, 관리형 상품을 소비하지 않고 acknowledge) / HapilPlayBilling(Play Billing 일회성 비소모).
       광고 플러그인 이름 HapilAds(플레이판=애드몹, 원스토어판=원스토어 광고. 애드몹은 원스토어를 지원 스토어로 보지 않아 제한 게재).
       플러그인이 없으면 'none' 처럼 조용히 아무것도 안 한다.
   - 대상은 빌드가 정한다: tools/build-app-www.cjs --store=onestore|play 가 index.html 에 HAPIL_STORE_TARGET 을 심는다.
   광고 정책(탄막 게임): 플레이 중 배너·전면광고 없음. 결과 화면에서만 전면광고, 처음 판 몇 번과 짧은 간격 안에는 안 띄운다.
   광고 제거를 사면 전면·배너는 영구히 끈다(보상형은 사용자가 고를 때만이라 남긴다). */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilStore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var KEY='hapil-store-v1',SKU_REMOVE_ADS='remove_ads';
  var POLICY={firstAfterRuns:3,everyRuns:2,minGapMs:5*60*1000,graceMs:10*60*1000};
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
  /* 네이티브 플러그인 계약(나중에 Java 로 만든다): owned()→{skus:[...]}, buy({sku})→{ok,sku,reason}, interstitial({placement})→{shown}, rewarded({placement})→{rewarded}, banner({show}) */
  function nativeAdapter(billingName){
    return {
      billing:{available:function(){return !!plugin(billingName);},
        owned:function(){var b=plugin(billingName);if(!b)return resolved([]);return b.owned().then(function(r){return (r&&r.skus)||[];});},
        buy:function(sku){var b=plugin(billingName);if(!b)return resolved({ok:false,reason:'unavailable'});return b.buy({sku:sku});}},
      ads:{available:function(){return !!plugin('HapilAds');},
        interstitial:function(placement){var a=plugin('HapilAds');if(!a)return resolved({shown:false,reason:'unavailable'});return a.interstitial({placement:placement});},
        rewarded:function(placement){var a=plugin('HapilAds');if(!a)return resolved({rewarded:false,reason:'unavailable'});return a.rewarded({placement:placement});},
        banner:function(show){var a=plugin('HapilAds');if(!a)return resolved(false);return a.banner({show:!!show}).then(function(){return !!show;});}}
    };
  }
  var adapters={none:NONE,onestore:nativeAdapter('HapilOneStoreBilling'),play:nativeAdapter('HapilPlayBilling')};
  function target(){var t=String(global.HAPIL_STORE_TARGET||'none');return adapters[t]?t:'none';}
  function adapter(){return adapters[target()];}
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
  function rewarded(placement){var a=adapter();if(!a.ads.available())return resolved({rewarded:false,reason:'unavailable'});return safe(function(){return a.ads.rewarded(placement);},{rewarded:false,reason:'error'});}
  function init(){return restore().then(function(){return target();},function(){return target();});}
  return {revision:1,SKU_REMOVE_ADS:SKU_REMOVE_ADS,POLICY:POLICY,init:init,target:target,
    adsRemoved:function(){return state().adsRemoved;},canBuy:function(){return adapter().billing.available();},
    buyRemoveAds:buyRemoveAds,restore:restore,onRunEnd:onRunEnd,rewarded:rewarded,shouldShowInterstitial:shouldShowInterstitial,
    register:function(name,impl){if(name!=='none')adapters[name]=impl;},
    _reset:function(opts){st=null;memory={};storage=opts&&opts.storage||null;}};
});
