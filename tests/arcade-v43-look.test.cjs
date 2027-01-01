'use strict';
// 12-31 화면 다듬기(docs/v43/look-1231.md): 자리마다 다른 색 짝, 탄 네 모양, 필살 절정의 세기, 결산 쪽지 한 장, 늦게 온 그림 목록
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js'),ROOT=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8'),APP=read('src/arcade-app-v43.js');
require('../src/ink-hue-v43.js');const Hue=globalThis.HapilInkHue;
const NONE={dx:0,dy:0,focus:false,bomb:false};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),far=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));

test('neighbouring stages never share a colour pair, and one chapter shows several',()=>{
  const looks=A.STAGES.map(g=>Hue.PARTS[Hue.lookOf(g)]);
  for(const L of looks)for(const c of [...L.c,L.l])assert.match(c,/^#[0-9a-f]{6}$/i);
  let same=0;for(let i=1;i<looks.length;i++)if(A.STAGES[i].theme.bg!==A.STAGES[i-1].theme.bg&&far(looks[i].c[0],looks[i-1].c[0])+far(looks[i].c[1],looks[i-1].c[1])<30)same++;
  assert.equal(same,0,'two different places in a row look alike');
  assert(new Set(looks.map(L=>L.c.join())).size>=30,'places have their own colours');
  assert.equal(Hue.lookOf(A.STAGES[0]),Hue.lookOf(A.STAGES[0]),'asking twice does not grow the list');
});
test('round bullets keep one of four ink-dot shapes for life, also when the pool closes a gap',()=>{
  const s=A.createRun({difficulty:'normal',stage:0,seed:5,entranceAll:true,compact:true});assert(s.bform instanceof Uint8Array);
  const seen=new Set();for(let t=0;t<900;t++){s.player.invulnerableUntil=1e9;A.step(s,NONE);for(let i=0;i<s.n;i++){assert(s.bform[i]<4);seen.add(s.bform[i]);}}
  assert(seen.size>=3,'shapes seen: '+[...seen]);assert.match(read('src/arcade-v43.js'),/s\.bform\[i\]=s\.bform\[/,'removing a bullet moves its shape too');
});
test('only an ultimate the player pressed turns the page white; the automatic one stays faint',()=>{
  const fx=read('src/hero-memory-v43.js');assert.equal((fx.match(/auto:!!b\.auto\}\);/g)||[]).length,2,'both heroes remember who fired');
  const auto=/if\(at\.auto\)k\*=ground\?(\.\d+):(\.\d+);/.exec(APP);assert(auto&&+auto[1]<=.5&&+auto[2]<=.34,'the automatic one is at most half as strong');assert.match(APP,/if\(!!ground!==!!at\.auto\)return;/,'and it only lights the ground, never the boss and the bullets');assert.match(fx,/if\(!bombs\[i\]\.auto\)strikeAtNow\.auto=false/);
});
test('a boss haul is told once, on the stage note; a midboss keeps its own tag',()=>{
  const sp=require('../src/arcade-spirit-v43.js'),texts=[],ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='measureText'?()=>({width:40}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):k==='fillText'?x=>texts.push(String(x)):()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
  const pour=mid=>{sp.reset();texts.length=0;const s=A.createRun({difficulty:'normal',seed:4});s.stageIndex=0;s.lastJackpot={mid,n:9,worth:500,total:4500,x:180,y:150,bombs:mid?1:2,bombsWanted:mid?1:2,bombKind:mid?'mid':'boss',bombsFull:false};sp.onEvent('jackpot',s,A);
    for(let n=0;n<600;n++){s.tick++;sp.drawWorld(ctx,s,A,{mono:2},true,{});sp.drawMid(ctx,s,{mono:2},true);const j=sp.state().jackpot;if(!j||j.got===j.n)break;}return sp.haul();};
  const big=pour(false);assert.equal(big.got,9);assert.equal(big.sum,4500);assert.equal(big.bombs,2);assert(!texts.some(t=>/잭팟/.test(t)),'no second paper for a boss');
  assert.equal(pour(true),null);assert(texts.some(t=>/하트 보상/.test(t)));assert.match(APP,/drawHaul\(haul,tx,room,/);
});
test('a stage that began before the picture list arrived asks for its pictures again',()=>{
  assert.match(APP,/manifest=m&&typeof m==='object'\?m:null;lateList\(\);done\(\);/);
  const body=/function lateList\(\)\{[\s\S]*?\n  \}/.exec(APP)[0];for(const w of ['delete failed[key]','loadImage(key)','backgroundStage=-1','sheets={}'])assert(body.includes(w),w);
});

test('휴대폰: 세로 광선과 낙하 예고의 붉은 길은 판 위아래 여백까지 이어진다', () => {
  const fs = require('node:fs'), path = require('node:path'), app = fs.readFileSync(path.join(__dirname, '../src/arcade-app-v43.js'), 'utf8');
  assert.match(app, /drawLaserWash\(s\);beamsBeyond\(s,false\)/); assert.match(app, /drawLasers\(s\);beamsBeyond\(s,true\)/); assert.match(app, /drawRisers\(s,true\);roadsBeyond\(s\)/);
  assert.match(app, /function coverMoves\(s\)\{[^\n]*beamsOut\(s\)[^\n]*roadsOut\(s\)/); // 띠를 묵히면 한 프레임 늦은 광선이 판 끝에 남는다
});
