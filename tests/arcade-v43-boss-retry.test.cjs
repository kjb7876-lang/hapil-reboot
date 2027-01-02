'use strict';
/* 쓰러진 뒤 '보스부터 다시': 보스를 만난 판에서만 뜨고, 앞 구간의 피격·필살을 물려받으며, 모든 언어에 글이 있다 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),app=read('src/arcade-app-v43.js'),Arcade=require('../src/arcade-v43.js');
const from=app.indexOf('  function bossDoor('),door=vm.runInNewContext(app.slice(from,app.indexOf('  function paintAdRetry('))+';bossDoor',{Arcade});

test('보스를 만나기 전에는 없고, 만난 뒤에는 그 스테이지 보스전의 첫 구간을 가리킨다',()=>{
  assert(from>0);
  for(let stage=0;stage<Arcade.STAGES.length;stage++){
    const own=Arcade.SEGMENTS.map((g,i)=>({g,i})).filter(q=>q.g.stage===stage&&Arcade.onRoute(q.i)===q.i),boss=own.filter(q=>q.g.kind==='card'&&!q.g.mid);
    assert(boss.length,'보스 없는 스테이지 '+(stage+1));
    for(const {g,i} of own)assert.equal(door({stageIndex:stage,seg:i}),i>=boss[0].i?boss[0].i:-1,`${stage+1}스테이지 ${i}번 구간(${g.kind})`);
  }
  const last=Arcade.SEGMENTS.length-1,s={stageIndex:Arcade.SEGMENTS[last].stage,seg:last};
  for(const mode of ['bossOnly','spellOnly','party','expeditionId'])assert.equal(door({...s,[mode]:1}),-1,mode);
});

test('앞 구간에서 맞은 횟수와 쓴 필살을 물려받는다(별이 쉬워지지 않는다)',()=>{
  const at=app.indexOf("$('arcade-boss-retry').addEventListener"),body=app.slice(at,app.indexOf('});\n',app.indexOf('start({',at))+3);
  assert.match(body,/practice:true/);assert.match(body,/carry:\{hits:s\.hits,bombs:s\.bombsUsed\}/);assert.match(body,/segment:g/);
  const s=Arcade.createRun({difficulty:'normal',seed:3,stage:3,segment:door({stageIndex:3,seg:Arcade.STAGES[4].first-1}),hero:'memory',pacing:true});
  assert.equal(s.stageIndex,3);assert.equal(Arcade.SEGMENTS[s.seg].stage,3);assert.equal(Arcade.SEGMENTS[s.seg].mid||false,false);
});

test('모든 언어에 글이 있다',()=>{
  assert.match(read('arcade.html'),/id="arcade-boss-retry"/);
  for(const l of ['ar','fr','hi','id','ru','th','tr','vi'])assert.match(read(`src/arcade-i18n-${l}-v43.js`),/"보스부터 다시":"[^"]{4,}"/,l);
  assert.equal((/\["보스부터 다시"(, "[^"]{4,}"){6}\]/.exec(read('src/arcade-i18n-menus-v43.js'))||[]).length>0,true);
});
