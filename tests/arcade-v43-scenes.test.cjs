'use strict';
/* 12-25 AAA 6차: 보스 등장 컷인 · 첫 연습 판 · 결과 화면 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),A=require('../src/arcade-v43.js'),Cut=require('../src/arcade-bosscut-v43.js');
const APP=read('src/arcade-app-v43.js');
test('보스 52명 모두 등장 초상이 있고, 처음 모습이 다른 보스는 처음 모습의 그림을 쓴다',()=>{
  for(let i=0;i<A.STAGES.length;i++){const f=path.join(ROOT,Cut.file(i));assert(fs.existsSync(f),Cut.file(i));assert(fs.statSync(f).size>4000,f);}
  assert.equal(A.STAGES.length,52);const builder=read('tools/build-boss-book-v43.py');
  for(const k of Object.keys(Cut.FIRST)){assert.match(Cut.file(+k),/-first\.webp$/);assert(builder.includes('-first'));}
});
test('긴 이름은 두 줄까지 나누고 너비 안에 든다',()=>{
  const c={font:'',measureText(t){return {width:t.length*parseFloat(this.font)*.62};}},font=px=>px+'px serif';
  for(const name of ['문지기','Deathdream-Awakened Cult Leader','아주긴이름이띄어쓰기없이이어지는보스']){const f=Cut.fit(c,name,font,46,288);assert(f.rows.length<=2);c.font=font(f.size);for(const r of f.rows)assert(c.measureText(r).width<=288,name);assert.equal(f.rows.join('').replace(/ /g,''),name.replace(/ /g,''));}
});
const SPLIT=/\s*[\u00b7\u30fb]\s*/;
test('결과 숫자 문장은 열다섯 언어 모두 다섯 칸으로 나뉜다',()=>{
  const ko='깬 스테이지 {stages} · 별 {stars} · 봉인 {seals} · 스침 {graze} · 피격 {hits}',lines=[ko];
  for(const f of fs.readdirSync(path.join(ROOT,'src')).filter(f=>/^arcade-i18n-.*\.js$/.test(f))){
    const s=read('src/'+f),at=s.indexOf('"'+ko+'"');if(at<0)continue;
    if(f==='arcade-i18n-combat-v43.js'||s[at+ko.length+2]===','){const row=s.slice(s.lastIndexOf('[',at),s.indexOf(']',at)+1);lines.push(...JSON.parse(row).slice(1));}
    else lines.push(JSON.parse(/^\s*:\s*("(?:[^"\\]|\\.)*")/.exec(s.slice(at+ko.length+2))[1]));
  }
  assert(APP.includes(String.raw`line.split(/\s*[\u00b7\u30fb]\s*/)`));assert(lines.length>=15,'언어 '+lines.length);
  for(const l of lines){const t=l.replace('{stages}','12').replace('{stars}','30').replace('{seals}','4').replace('{graze}','1284').replace('{hits}','2'),p=t.split(SPLIT).map(x=>/^(.*?)\s*([\d,.]+)\s*(.*)$/.exec(x));
    assert.equal(p.length,5,l);assert.deepEqual(p.map(m=>m&&m[2]),['12','30','4','1284','2'],l);for(const m of p)assert((m[1]+m[3]).trim(),l);}
});
test('연습 판의 탄은 끝나거나 건너뛰면 남지 않고, 폭탄 개수도 줄지 않는다',()=>{
  assert.match(APP,/function endDrill\(\)\{if\(drill&&state\)state\.n=0;/);
  const wipe=APP.slice(APP.indexOf('function drillWipe('),APP.indexOf('function drillHint('));assert(!/bombs--|bombsUsed/.test(wipe));
  const s=A.createRun({difficulty:'normal',seed:1,stage:0,hero:'memory',entranceAll:true});A.emit(s,{kind:'radial',bulletsPerWave:1,phaseOffset:Math.PI/2,bulletSpeed:60},0,{x:42,y:-20});assert.equal(s.n,1,'연습 탄 한 발이 엔진 탄으로 놓인다');
});
