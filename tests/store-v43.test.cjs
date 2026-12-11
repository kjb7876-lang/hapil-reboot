'use strict';
// 스토어 교체층(2026-12-11): 웹·시험판은 광고·구매 없음, 앱판만 어댑터로 광고 제거·전면광고. 탄막 플레이 중에는 광고를 부르지 않는다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),Store=require('../src/store-v43.js');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function fake(opts){
  const calls={interstitial:0,banner:[],buy:0};let owned=(opts&&opts.owned)||[];
  return {calls,impl:{
    billing:{available:()=>true,owned:()=>Promise.resolve(owned.slice()),buy:sku=>{calls.buy++;if(opts&&opts.fail)return Promise.resolve({ok:false,reason:'cancelled'});owned.push(sku);return Promise.resolve({ok:true,sku});}},
    ads:{available:()=>true,interstitial:()=>{calls.interstitial++;return Promise.resolve({shown:true});},rewarded:()=>Promise.resolve({rewarded:true}),banner:show=>{calls.banner.push(show);return Promise.resolve(show);}}}};
}
function fresh(target){Store._reset();globalThis.HAPIL_STORE_TARGET=target;}
test('the default target is none: no ads, nothing to buy, the game behaves as before',async()=>{
  fresh(undefined);assert.equal(Store.target(),'none');assert.equal(Store.canBuy(),false);
  assert.deepEqual(await Store.buyRemoveAds(),{ok:false,reason:'unavailable'});
  for(let i=0;i<10;i++)assert.equal((await Store.onRunEnd({won:false})).shown,false);
  assert.equal(await Store.init(),'none');
});
test('an unknown target falls back to none',()=>{fresh('steam');assert.equal(Store.target(),'none');});
test('interstitial policy: not in the first runs or first minutes, spaced out, never after remove-ads',()=>{
  const P=Store.POLICY,t0=1e12,later=t0+P.graceMs+1;
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns-1,firstSeenAt:t0},later),false);
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns,firstSeenAt:t0},t0+1000),false,'grace period');
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns,firstSeenAt:t0},later),true);
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns+1,firstSeenAt:t0},later),false,'every other run');
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns+P.everyRuns,firstSeenAt:t0,lastAdAt:later-1000},later),false,'minimum gap');
  assert.equal(Store.shouldShowInterstitial({runs:P.firstAfterRuns,firstSeenAt:t0,adsRemoved:true},later),false);
});
test('an app build with an adapter shows result-screen ads by policy and stops after remove-ads is bought',async()=>{
  fresh('play');const f=fake();Store.register('play',f.impl);
  const P=Store.POLICY;Store._reset();globalThis.HAPIL_STORE_TARGET='play';
  // 유예 시간을 지난 것으로 맞춘다
  const realNow=Date.now;let now=realNow();Date.now=()=>now;
  try{
    await Store.init();now+=P.graceMs+1;
    for(let i=0;i<P.firstAfterRuns;i++)await Store.onRunEnd({won:true});
    assert.equal(f.calls.interstitial,1,'first interstitial after the opening runs');
    assert.equal((await Store.onRunEnd({won:true,dev:true})).reason,'skipped','developer runs never show ads');
    assert.deepEqual(await Store.buyRemoveAds(),{ok:true});assert.equal(Store.adsRemoved(),true);assert.deepEqual(f.calls.banner,[false]);
    now+=P.minGapMs*10;for(let i=0;i<6;i++)await Store.onRunEnd({won:true});
    assert.equal(f.calls.interstitial,1,'no more interstitials after remove-ads');
  }finally{Date.now=realNow;}
});
test('remove-ads is restored from the store on start, and a cancelled purchase changes nothing',async()=>{
  fresh('onestore');Store.register('onestore',fake({owned:['remove_ads']}).impl);assert.equal(await Store.init(),'onestore');assert.equal(Store.adsRemoved(),true);
  fresh('onestore');const f=fake({fail:true});Store.register('onestore',f.impl);await Store.init();
  assert.deepEqual(await Store.buyRemoveAds(),{ok:false,reason:'cancelled'});assert.equal(Store.adsRemoved(),false);
});
test('a failing native plugin never breaks the result screen',async()=>{
  fresh('play');Store.register('play',{billing:{available:()=>true,owned:()=>Promise.reject(new Error('x')),buy:()=>{throw new Error('y');}},ads:{available:()=>true,interstitial:()=>Promise.reject(new Error('z')),rewarded:()=>Promise.reject(new Error('w')),banner:()=>Promise.reject(new Error('v'))}});
  await Store.init();for(let i=0;i<8;i++)await Store.onRunEnd({});
  assert.equal((await Store.buyRemoveAds()).ok,false);assert.equal((await Store.rewarded('continue')).rewarded,false);
});
test('the game loads the store layer, asks it only at the result screen, and the app build can pick a store',()=>{
  const html=read('arcade.html'),app=read('src/arcade-app-v43.js'),build=read('tools/build-app-www.cjs');
  assert.ok(html.indexOf('src/store-v43.js')>0&&html.indexOf('src/store-v43.js')<html.indexOf('src/arcade-app-v43.js'));
  assert.match(app,/var toResult=function\(\)\{if\(state===s\)\{setMode\('result'\);[^\n]*?if\(global\.HapilStore\)global\.HapilStore\.onRunEnd\(\{won:won,dev:devMode,quiet:storyQuiet\}\)/);
  assert.equal((app.match(/HapilStore\.onRunEnd/g)||[]).length,1,'no ad call anywhere else, so none during play');
  assert.match(build,/--store=onestore\|play/);assert.match(build,/HAPIL_STORE_TARGET/);
});
