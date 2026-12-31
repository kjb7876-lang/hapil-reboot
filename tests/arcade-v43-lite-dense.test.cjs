'use strict';
// 느린 폰(가벼운 화면)의 빽빽한 스펠 구간: 보스 둘레 장식과 글자판 갱신을 줄인다(사용자 12-11 '가볍게 만들기').
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'..','src/arcade-app-v43.js'),'utf8');
const body=name=>{const m=new RegExp('function '+name+'\\([^)]*\\)\\{([\\s\\S]*?)\\n  \\}').exec(app);assert(m,name);return m[1];};

test('the light screen keeps one rune ring around the boss',()=>{
  assert.match(body('drawRuneBarrier'),/var count=lite\?1:compact\?2:3/);
});
test('the light screen draws the boss backlight from a picture made once',()=>{
  const b=body('drawBoss');
  assert.match(b,/if\(lite\|\|Ink\)\{[^}]*drawImage\(overInk\(backlightSprite\(tc,bright\)\)/);
  assert.match(body('backlightSprite'),/backlightSprites\[key\]=offscreen\(128,128\)/,'one picture per colour, reused');
  assert.match(body('overInk'),/if\(!Ink\|\|!c\|\|c\.over\)return c&&c\.over\|\|c;/,'the source-over copy is made once per picture too');
});
test('the light screen lays the melted body again for the echo instead of drawing and melting it twice',()=>{
  const o=body('drawBossOver');
  assert.match(o,/if\(bossDraw\.layerOk&&meltBox\)\{[^]*?drawImage\(live\|\|meltLayer,[^]*?return;\}/);
  assert.match(body('meltBegin'),/bossDraw\.layerOk=false/,'any other use of the layer stops the reuse');
  assert.match(body('drawBoss'),/meltEnd\(main,bx,fy,tall,(?:1|V44R\?V44R\.bossAlpha\(s\):1)\);bossDraw\.layerOk=true;/); // v44 블링크 보스는 몸 알파가 바뀐다
});
test('on the light screen the darker aura of later forms is drawn below the melt, so the reused layer holds only the body',()=>{
  assert.match(body('drawBoss'),/dkLite=lite&&!b\.mid&&[^;]*;if\(dkLite\)deepShade\(bx,fy,tall\);var main=meltBegin/);
});
test('the light screen changes the HUD text at most about 8 times a second',()=>{
  assert.match(app,/HUD_LITE_MS=120/);
  assert.match(body('setHud'),/if\(lite&&hudText\[key\]!==undefined\)\{var hn=Date\.now\(\);if\(hn-\(hudAt\[key\]\|\|0\)<HUD_LITE_MS\)return;/);
});
