'use strict';
/* 12-22 웹판(사용자 "죽으면 광고보고나면 다시 부활하게끔", "sns이용해서 링크로바로 접속하는 방식"):
   쓰러진 자리에서 광고 보고 부활(엔진 Arcade.revive), 판당 횟수, 웹 광고 어댑터(구글 H5 게임 광고 adBreak), 웹판 빌드. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const h=require('./helpers/arcade-v43.cjs'),A=h.need();
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

function die(s){h.put(s,s.player.x,s.player.y,{bage:100});A.step(s,{dx:0,dy:0});}

test('revive returns to the exact moment of death with 1 heart, full bombs, cleared bullets and long invulnerability',()=>{
 const s=h.idle({difficulty:'handicap',seed:9});
 for(let i=0;i<30;i++)A.step(s,{dx:0,dy:0});
 const stage=s.stage,seg=s.seg;die(s);
 assert.equal(s.stage,'lost');assert.deepEqual(s.reviveFrom&&s.reviveFrom.stage,stage);
 s.bombs=0;h.put(s,s.player.x+30,s.player.y,{bage:100});
 assert.equal(A.revive(s),true);
 assert.equal(s.stage,stage);assert.equal(s.seg,seg);assert.equal(s.player.hp,1);assert.equal(s.bombs,s.rules.bombs);
 assert.equal(s.revives,1);assert.ok(s.player.invulnerableUntil>=s.tick+A.REVIVE_INVULN-1);assert.ok(s.events.includes('revive'));
 let live=0;for(let i=0;i<s.n;i++)if(s.bx[i]===s.bx[i]&&!(s.bexit&&s.bexit[i]))live++;
 assert.equal(live,0,'bullets on screen are cancelled');
 for(let i=0;i<60;i++)A.step(s,{dx:0,dy:0});assert.notEqual(s.stage,'lost','play continues after reviving');
 assert.equal(A.revive(s),false,'revive only works while lost');
});

test('revive cannot be used twice for one death and needs a death',()=>{
 const s=h.idle({difficulty:'handicap',seed:4});
 assert.equal(A.revive(s),false);die(s);assert.equal(A.revive(s),true);
 s.stage='lost';assert.equal(A.revive(s),false,'no stored moment → no revive');
});

function loadStore(extra){
 const ctx={console,setTimeout,clearTimeout,Promise,Date,JSON,Math};ctx.globalThis=ctx;ctx.window=ctx;Object.assign(ctx,extra||{});
 vm.createContext(ctx);vm.runInContext(read('src/store-v43.js'),ctx);return ctx;
}
test('store: revive only where ads exist (none target = no offer), count comes from CONFIG',()=>{
 const ctx=loadStore();assert.equal(ctx.HapilStore.reviveAllowed(),0,'web/GitHub Pages/no-ads app never offers a revive');
 assert.equal(ctx.HapilStore.CONFIG.revivesPerRun,1);
 ctx.HAPIL_STORE_TARGET='web';ctx.HapilStore.register('web',{billing:{available:()=>false},ads:{available:()=>true}});
 assert.equal(ctx.HapilStore.reviveAllowed(),1);
});

function fakeDoc(){
 const els={};const el=()=>({hidden:false,disabled:false,style:{},attrs:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v;},appendChild(){},children:[]});
 return {readyState:'complete',documentElement:{classList:{toggle(){},add(){},remove(){}}},head:{appendChild(sc){els.script=sc;}},body:{appendChild(){}},
   createElement:el,getElementById:id=>id==='arcade-start'?{disabled:false}:null,addEventListener(){},_els:els};
}
function loadWeb(adsPush,cfg){
 const doc=fakeDoc();const ctx=loadStore({document:doc,CustomEvent:function(n,o){this.type=n;this.detail=o&&o.detail;},dispatchEvent(){},addEventListener(){},MutationObserver:function(){this.observe=()=>{};}});
 ctx.HAPIL_STORE_TARGET='web';ctx.HAPIL_WEB_ADS=Object.assign({client:'ca-pub-1234567890123456',test:true},cfg||{});ctx.adsbygoogle={push:adsPush};
 vm.runInContext(read('src/store-web-v43.js'),ctx);return {ctx,doc};
}
test('web ads: reward ad = adBreak reward; ready only when beforeReward arrives; reward only when viewed',async()=>{
 const calls=[];
 const {ctx,doc}=loadWeb(o=>{calls.push(o);if(o.type==='reward')setTimeout(()=>o.beforeReward(()=>{o.beforeAd();o.adViewed();o.afterAd();o.adBreakDone({breakStatus:'viewed'});}),5);});
 assert.equal(ctx.HapilStore.target(),'web');
 assert.equal(await ctx.HapilStore.rewardedReady(),true);
 const r=await ctx.HapilStore.rewarded('revive');assert.equal(r.rewarded,true);
 assert.ok(calls.some(c=>c.preloadAdBreaks==='on'),'adConfig preload');
 assert.match(doc._els.script.src,/adsbygoogle\.js\?client=ca-pub-1234567890123456/);assert.equal(doc._els.script.attrs['data-adbreak-test'],'on');
});
test('web ads: dismissed reward gives nothing; no ad (adBreakDone without beforeReward) is not ready',async()=>{
 let mode='dismiss';
 const {ctx}=loadWeb(o=>{if(o.type!=='reward')return;if(mode==='none'){setTimeout(()=>o.adBreakDone({breakStatus:'frequencyCapped'}),5);return;}
   setTimeout(()=>o.beforeReward(()=>{o.beforeAd();o.adDismissed();o.afterAd();o.adBreakDone({breakStatus:'dismissed'});}),5);});
 assert.equal(await ctx.HapilStore.rewardedReady(),true);const r=await ctx.HapilStore.rewarded('revive');
 assert.equal(r.rewarded,false);assert.equal(r.reason,'dismissed');
 mode='none';assert.equal(await ctx.HapilStore.rewardedReady(),false);
});
test('web ads: no client id = no ads at all',async()=>{
 const {ctx}=loadWeb(()=>{throw new Error('must not call');},{client:''});
 assert.equal(ctx.HapilStore.reviveAllowed(),0);assert.equal(await ctx.HapilStore.rewardedReady(),false);
});

test('app: lose offers a revive first, the overlay exists, and strings are translated in every locale',()=>{
 const app=read('src/arcade-app-v43.js'),html=read('arcade.html'),menus=read('src/arcade-i18n-menus-v43.js'),hi=read('src/arcade-i18n-hi-v43.js');
 assert.match(app,/e==='lose'\)\{noteSpell\(s\);if\(offerRevive\(s\)\)\{s\.events\.length=0;return;\}play\('lose'\);finish\(\);\}/);
 assert.match(app,/revive:'arcade-revive'/);assert.match(app,/Arcade\.revive\(s\)/);
 for(const id of ['revive-timer','revive-left','arcade-revive','arcade-revive-go','arcade-revive-no','revive-wait','revive-title','revive-detail','revive-go-text'])assert.ok(html.includes(`id="${id}"`),id);
 for(const k of ['쓰러졌습니다','광고 보고 이 자리에서 부활','그만두기','광고를 확인하는 중…','광고를 끝까지 보지 않아 부활하지 못했습니다.','지금은 광고를 불러오지 못했습니다.','이번 판 부활 {n}번 남음','부활하면 하트 1개와 필살기를 받고, 탄이 지워진 이 자리에서 다시 싸웁니다.']){
   const row=menus.split('\n').find(l=>l.trim().startsWith('['+JSON.stringify(k)+','));assert.ok(row,'menus row '+k);assert.equal(JSON.parse(row.trim().replace(/,$/,'')).length,7,k);
   assert.ok(hi.includes(JSON.stringify(k)+':'),'hi '+k);}
});

test('web build tool wires the web ad layer, boot screen, service worker and host headers',()=>{
 const b=read('tools/build-web.cjs');
 for(const s of ["HAPIL_STORE_TARGET='web'",'store-web-v43.js','web/boot-head.html','web/boot-body.html','web/sw.js','_headers','ads.txt','og:image','ink-v43.js'])assert.ok(b.includes(s),s);
 assert.ok(read('web/boot-body.html').includes('__TOTAL__'));assert.ok(read('web/sw.js').includes('__BUILD__'));
});

test('web cache never keeps files fetched while a new release is still spreading',async()=>{
 const vm=require('node:vm'),SETTLE=2e12;let now=0;const on={},puts=[];
 const cache={match:async()=>undefined,put:async r=>{puts.push(r.url);}};
 vm.runInNewContext(read('web/sw.js').replace('__BUILD__','t').replace('__SETTLE__',String(SETTLE)),{URL,Number,Date:{now:()=>now},
  self:{addEventListener:(k,f)=>{on[k]=f;},location:{origin:'https://x'}},caches:{open:async()=>cache,match:async()=>undefined},fetch:async()=>({ok:true,clone(){return this;}})});
 const get=async url=>{let got;on.fetch({request:{method:'GET',url:'https://x'+url,mode:'no-cors',headers:new Map()},respondWith:p=>{got=p;}});assert.ok((await got).ok,url);await new Promise(setImmediate);};
 const urls=['/src/a.js?v=2','/src/b.css?v=2','/media/c.webp'];
 now=SETTLE-1;for(const u of urls)await get(u);assert.deepEqual(puts,[]);
 now=SETTLE;for(const u of urls)await get(u);assert.deepEqual(puts,urls.map(u=>'https://x'+u));
 const b=read('tools/build-web.cjs'),wait=+/Date\.now\(\)\+(\d+)\*60e3/.exec(b)[1]*60,age=+/'\/src\/\*','  Cache-Control: public, max-age=(\d+)'/.exec(b)[1];
 assert.ok(age<wait,'the browser copy must expire before the service worker starts keeping files');
});

test('ONE store Web SDK: only inside a frame, lifecycle order, back key, no ads inside ONE store, frame-ancestors header',()=>{
 const os=read('web/onestore.html'),b=read('tools/build-web.cjs'),web=read('src/store-web-v43.js'),head=read('web/boot-head.html');
 assert.match(os,/if\(w\.HAPIL_FRAMED\)\{\s*import\('https:\/\/h5sdk\.onestore\.net\/lib\/__OS_VER__\/onestore-h5-sdk\.min\.js'\)/);
 const order=['sdk.on(\'pause\'','sdk.on(\'exit\'','sdk.onBackPressed(','sdk.initializeAsync()','if(!info||info.err)return','sdk.setLoadingProgress','sdk.startGameAsync()'].map(k=>os.indexOf(k));
 assert.ok(order.every(i=>i>=0),'all lifecycle calls present');assert.deepEqual(order,[...order].sort((x,y)=>x-y),'listeners before init, progress before start');
 assert.match(os,/if\(!a\|\|!m\|\|m==='title'\)return false;/,'title screen lets ONE store show its exit confirm');
 assert.match(head,/w\.HAPIL_FRAMED=framed/);assert.match(web,/client=!framed&&/);
 assert.ok(b.includes("frame-ancestors 'self' https://*.onestore.co.kr https://*.onestore.net"));assert.ok(!/X-Frame-Options/.test(b.replace(/\/\/.*$/gm,'')),'no X-Frame-Options header');
});

test('ONE store ads: rewarded = showRewardedAsync with a fresh requestId, reward only on "rewarded"; interstitial on results; ids from build',()=>{
 const os=read('web/onestore.html'),b=read('tools/build-web.cjs');
 assert.match(os,/showRewardedAsync\(\{placementId:rid,requestId\}\)/);assert.match(os,/rewarded:st==='rewarded'/);
 assert.match(os,/showInterstitialAsync\(\{placementId:iid\}\)/);assert.match(os,/S\.register\('web'/);assert.match(os,/isReadyAsync\('rewarded',rid\)/);
 assert.ok(b.includes('ONESTORE_REWARD_PLACEMENT')&&b.includes('ONESTORE_INTERSTITIAL_PLACEMENT')&&b.includes('HAPIL_ONESTORE_ADS'));
});
test('privacy: build rewrites the "no ads" lines for the ads actually used',()=>{
 const b=read('tools/build-web.cjs'),p=read('privacy.html');
 for(const k of ['웹 버전과 현재 안드로이드 앱에는 분석 도구와 광고가 없습니다.','광고: 현재 버전에는 광고가 없습니다.','The web version and the current Android app contain no analytics tools or ads.'])assert.ok(p.includes(k)&&b.includes(k),k);
 assert.match(b,/patchPrivacy\(!!client,!!\(osReward\|\|osInter\)\)/);
});
