'use strict';
// 살아 있는 먹(12-26): 보스의 몸을 휘고 먹을 흘리는 GPU 층. 못 쓰는 기기에서는 아무 일도 하지 않고 예전 그림이 그대로 나와야 한다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const src=read('src/arcade-living-ink-v43.js'),app=read('src/arcade-app-v43.js');
function world(gl,search=''){
  const asked=[],win={location:{search},document:{createElement(){return {width:0,height:0,getContext(kind){asked.push(kind);return gl;},addEventListener(){}};}},Float32Array,Uint8Array,Math,Error,String};
  win.window=win;vm.runInNewContext(src,win);return {ink:win.HapilLivingInk,asked};
}
const body=ink=>ink.body({width:10,height:10},{x:0,y:0,w:10,h:10},{who:'a',x:0,y:0,tall:100,scale:1,dx:0,dy:0,time:1,since:-1});
const quiet=ink=>{ink.drop(10,10,5,1);ink.splash(10,10,5,1,100,0);assert.equal(body(ink),null);assert.equal(ink.flow(.016),false);assert.equal(ink.pour({},1),false);assert.equal(ink.veil({},0,0,10,10),false);assert.equal(ink.wet(),false);assert.equal(ink.alive(),false);ink.dryUp();};
test('without a document nothing is made, so Node keeps the old picture',()=>{const win={};vm.runInNewContext(src,{window:win});assert.equal(win.HapilLivingInk,undefined);});
test('without WebGL2 every call quietly does nothing, and the context is asked for once',()=>{const {ink,asked}=world(null);quiet(ink);quiet(ink);assert.deepEqual(asked,['webgl2']);});
test('a software renderer is refused unless the page asks for it',()=>{
  const soft={getExtension:()=>({UNMASKED_RENDERER_WEBGL:1}),getParameter:()=>'ANGLE (Google, Vulkan 1.3 (SwiftShader Device), SwiftShader driver)'};
  const {ink}=world(soft);quiet(ink);assert.equal(ink.fault(),'no graphics chip');
  const forced=world(soft,'?living=1');assert.equal(body(forced.ink),null);assert.notEqual(forced.ink.fault(),'no graphics chip');});
test('a failing driver falls back instead of throwing',()=>{const {ink}=world({getExtension(){return null;},getParameter(){throw new Error('lost');}});quiet(ink);});
test('the cast curve draws back, thrusts, then settles',()=>{const {castCurve}=world(null).ink;assert.equal(castCurve(-1),0);assert(castCurve(7)<-.6);assert(castCurve(14)>.9);assert(Math.abs(castCurve(64))<.05);assert.equal(castCurve(65),0);
  for(let i=0;i<64;i++)assert(Math.abs(castCurve(i+1)-castCurve(i))<.4,'no jump at '+i);});
test('the game only reads the engine, skips weak and calm screens, and gives this layer up first when frames are slow',()=>{
  assert.match(app,/function inkFlows\(\)\{return !!Living&&!lite&&!calmMotion;\}/);
  assert.match(app,/if\(!Living\|\|!b\|\|lite\|\|calmMotion\)return null;/);
  const quality=app.slice(app.indexOf('function adaptQuality'));assert(quality.indexOf('Living.off()')<quality.indexOf('lite=true')||quality.indexOf('lite=true')<0);
  const flow=/function flowInk\(s,elapsed\)\{([\s\S]*?)\n  \}/.exec(app)[1];assert.doesNotMatch(flow,/\bs\.[\w.]+\s*=[^=]/);
  assert(app.indexOf('flowInk(s,elapsed);drawVeil(s)')>0,'the ink lies under warnings and bullets');});
test('the swamp warning is a red water edge, not a drawn frame with arrows',()=>{const swamp=read('src/arcade-swamp-hands-v44.js');assert.doesNotMatch(swamp,/붓 화살/);});
