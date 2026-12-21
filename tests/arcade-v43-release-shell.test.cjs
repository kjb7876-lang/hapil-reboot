'use strict';
/* 출시 전 점검(12-22): 앱(Capacitor) 껍데기에서만 드러나는 것들. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function shell(party){
  const native={},docs={},calls=[],made=[];
  const node=tag=>{const n={tagName:tag,open:false,children:[],setAttribute(k,v){n[k]=v;},addEventListener(k,f){n['on'+k]=f;},appendChild(c){n.children.push(c);},focus(){},showModal(){n.open=true;},close(){n.open=false;}};
    Object.defineProperty(n,'textContent',{get:()=>n.text||'',set:v=>{n.text=v;n.children.length=0;}});made.push(n);return n;};
  const document={readyState:'loading',body:node('body'),createElement:node,getElementById:id=>id==='arcade-party-dialog'?party:null,addEventListener:(k,f)=>{docs[k]=f;}};
  const w={document,navigator:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},setTimeout:()=>0,addEventListener:(k,f)=>{if(k==='DOMContentLoaded')docs.ready=f;},
    fetch:()=>new Promise(()=>{}),HapilArcadeApp:{getState:()=>({mode:w.mode}),pause:()=>calls.push('pause'),back:()=>calls.push('back')},mode:'title',
    Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{App:{addListener:(k,f)=>{native[k]=f;},minimizeApp:()=>calls.push('minimize')}}}};
  w.window=w;w.globalThis=w;vm.runInNewContext(read('src/arcade-mobile-v43.js'),w);docs.ready();
  return {w,native,docs,calls,made};
}
test('back closes the squad window over the title instead of leaving the app',()=>{
  const party={open:true},s=shell(party);s.native.backButton();assert.deepEqual(s.calls,['back']);
  party.open=false;s.native.backButton();assert.deepEqual(s.calls,['back','minimize']);
  s.w.mode='playing';s.native.backButton();assert.equal(s.calls.at(-1),'pause');
  const app=read('src/arcade-app-v43.js');assert.match(app,/back:function\(\)\{if\(\$\('arcade-party-dialog'\)&&\$\('arcade-party-dialog'\)\.open\)\{\$\('arcade-party-dialog'\)\.close\(\);return;\}/);
});
test('bundled documents open over the game in the app; outside links are left alone',()=>{
  const s=shell(null),click=href=>{let stopped=false;s.docs.click({target:{closest:()=>({getAttribute:()=>href,textContent:'문서'})},preventDefault(){stopped=true;}});return stopped;};
  assert.equal(click('https://example.com/'),false);assert.equal(click('mailto:a@b.c'),false);
  assert.equal(click('privacy.html?lang=ko'),true);const reader=s.made.find(n=>n.id==='arcade-reader');assert(reader.open);
  s.native.backButton();assert.equal(reader.open,false);assert.deepEqual(s.calls,[],'back only closed the document');
  s.native.backButton();assert.deepEqual(s.calls,['minimize']);
});
test('PC key names in help texts are hidden on touch screens in every language',()=>{
  const w={navigator:{language:'ko'},localStorage:{getItem:()=>null,setItem(){}},location:{search:''},addEventListener(){}};w.window=w;w.globalThis=w;const ctx=vm.createContext(w);
  for(const m of read('arcade.html').matchAll(/<script src="(src\/arcade-i18n[^"?]+)/g))vm.runInContext(read(m[1]),ctx);
  for(const [lang,dict] of Object.entries(w.HapilI18n.DICT))for(const key of ['pauseHelp','rulesBody','controls']){
    // pc-only 안에는 data-keyl span 이 한 겹 들어간다
    const touch=dict[key].replace(/<span class=["']?pc-only["']?>(?:(?!<\/?span)[\s\S]|<span data-keyl[^>]*>[^<]*<\/span>)*<\/span>/g,'');
    assert.doesNotMatch(touch,/data-keyl|WASD|\bEsc\b/,lang+'/'+key);
  }
});
test('the Android shell keeps the screen on and hides the system bars',()=>{
  const main=read('app/android/app/src/main/java/kr/hapil/arcade/MainActivity.java');
  assert.match(main,/FLAG_KEEP_SCREEN_ON/);assert.match(main,/onWindowFocusChanged[\s\S]*hide\(WindowInsetsCompat\.Type\.systemBars\(\)\)/);
  assert.equal(JSON.parse(read('app/capacitor.config.json')).plugins.SystemBars.hidden,true);
});
test('half-broken play stats never stop the checkpoint and back-button module',()=>{
  for(const saved of ['{"v":1}','{"v":1,"frames":null,"stages":7}','{"v":1,"frames":{"n":null},"since":"x"}']){
    const w={navigator:{},screen:{},addEventListener(){},setTimeout:()=>0,localStorage:{getItem:k=>k==='hapil-arcade-stats-v43'?saved:null,setItem(){},removeItem(){}}};w.window=w;w.globalThis=w;
    vm.runInNewContext(read('src/arcade-mobile-v43.js'),w);assert(w.HapilMobile,saved);assert.doesNotThrow(()=>w.HapilMobile.report(),saved);assert.equal(Number.isFinite(w.HapilMobile._stats().playMs),true);
  }
});
