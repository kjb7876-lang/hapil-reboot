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
// 12-16: 결제는 CONFIG.billing 으로 꺼 둔다. 예전 결제 시험은 '나중에 켰을 때'를 확인하도록 잠깐 켜고 돌린다.
async function withBilling(target,fn){const before=Store.CONFIG.billing[target];Store.CONFIG.billing[target]=true;try{return await fn();}finally{Store.CONFIG.billing[target]=before;}}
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
test('an app build with an adapter shows result-screen ads by policy and stops after remove-ads is bought',()=>withBilling('play',async()=>{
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
}));
test('remove-ads is restored from the store on start, and a cancelled purchase changes nothing',()=>withBilling('onestore',async()=>{
  fresh('onestore');Store.register('onestore',fake({owned:['remove_ads']}).impl);assert.equal(await Store.init(),'onestore');assert.equal(Store.adsRemoved(),true);
  fresh('onestore');const f=fake({fail:true});Store.register('onestore',f.impl);await Store.init();
  assert.deepEqual(await Store.buyRemoveAds(),{ok:false,reason:'cancelled'});assert.equal(Store.adsRemoved(),false);
}));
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

test('12-16: payment is switched off in one config place for every store, while ads still run',async()=>{
  assert.deepEqual(Store.CONFIG.billing,{onestore:false,play:false},'광고 제거 판매는 사람이 모인 뒤에 연다');
  fresh('onestore');const f=fake({owned:['remove_ads']});Store.register('onestore',f.impl);
  assert.equal(Store.billingOn(),false);assert.equal(Store.canBuy(),false,'no purchase button while payment is off');
  assert.deepEqual(await Store.buyRemoveAds(),{ok:false,reason:'unavailable'});assert.equal(f.calls.buy,0,'the store is never asked to charge');
  await Store.init();assert.equal(Store.adsRemoved(),false,'restore does not run while payment is off');
  const realNow=Date.now;let now=realNow();Date.now=()=>now;
  try{now+=Store.POLICY.graceMs+1;for(let i=0;i<Store.POLICY.firstAfterRuns;i++)await Store.onRunEnd({won:false});assert.equal(f.calls.interstitial,1,'ads still show by policy');}
  finally{Date.now=realNow;}
  await withBilling('onestore',async()=>{assert.equal(Store.canBuy(),true,'one switch turns the purchase back on');});
});
test('12-16: interstitials are spaced generously and a rewarded ad pauses them',async()=>{
  const P=Store.POLICY;
  assert(P.firstAfterRuns>=4&&P.everyRuns>=3,'not in the first runs, then one in every few results');
  assert(P.minGapMs>=8*60*1000&&P.graceMs>=15*60*1000,'at least 8 minutes apart and none in the first 15 minutes');
  fresh('onestore');const f=fake();Store.register('onestore',f.impl);
  const realNow=Date.now;let now=realNow();Date.now=()=>now;
  try{
    await Store.init();now+=P.graceMs+1;
    for(let i=0;i<P.firstAfterRuns-1;i++)await Store.onRunEnd({won:false});
    assert.deepEqual(await Store.rewarded('retry_life'),{rewarded:true,reason:undefined});
    await Store.onRunEnd({won:false});assert.equal(f.calls.interstitial,0,'no interstitial right after a rewarded ad');
  }finally{Date.now=realNow;}
});
test('12-16: the rewarded button shows only when an ad is loaded',async()=>{
  fresh('none');assert.equal(await Store.rewardedReady(),false,'web and test builds never show it');
  fresh('onestore');Store.register('onestore',Object.assign({},fake().impl,{ads:Object.assign({},fake().impl.ads,{rewardedReady:()=>Promise.resolve(true)})}));
  assert.equal(await Store.rewardedReady(),true);
  fresh('onestore');Store.register('onestore',Object.assign({},fake().impl,{ads:Object.assign({},fake().impl.ads,{rewardedReady:()=>Promise.reject(new Error('x'))})}));
  assert.equal(await Store.rewardedReady(),false,'a failing plugin hides the button');
  fresh('onestore');Store.register('onestore',Object.assign({},fake().impl,{ads:Object.assign({},fake().impl.ads,{rewarded:()=>Promise.resolve({rewarded:false,shown:true,reason:'skipped'})})}));
  assert.equal((await Store.rewarded('retry_life')).rewarded,false,'closing early gives no reward');
});
