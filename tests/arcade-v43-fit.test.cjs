'use strict';
// 12-22 "휠등최소화": 메뉴를 한 화면에 담는 층(src/arcade-fit-v43.js)이 빠지거나 번역이 비지 않게 지킨다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('arcade.html'),fit=read('src/arcade-fit-v43.js');

test('fit script loads after the app and the hand-made UI layer',()=>{
  const at=f=>html.indexOf(`src="src/${f}?v=`);
  assert.ok(at('arcade-fit-v43.js')>0);
  assert.ok(at('arcade-fit-v43.js')>at('arcade-app-v43.js'));
  assert.ok(at('arcade-fit-v43.js')>at('arcade-ui-hand-v43.js'));
});

test('every element the fit script moves still exists in arcade.html',()=>{
  const made=new Set(['arcade-more','more-title']);
  const ids=[...fit.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]).filter(id=>!made.has(id));
  assert.ok(ids.length>10);
  for(const id of new Set(ids))assert.ok(html.includes(`id="${id}"`),id);
});

test('new menu words exist in every language table',()=>{
  const menus=read('src/arcade-i18n-menus-v43.js'),hi=read('src/arcade-i18n-hi-v43.js');
  const words=['설정·더 보기','소리·화면','능력·조작','이전 쪽','다음 쪽'];
  for(const w of words){
    assert.ok(fit.includes(`'${w}'`),w);
    const row=menus.split('\n').find(l=>l.trim().startsWith(`["${w}"`));assert.ok(row,w);
    const cells=JSON.parse(row.trim().replace(/,$/,''));
    assert.equal(cells.length,7,w);assert.ok(cells.every(Boolean),w);
    assert.ok(hi.includes(`"${w}":"`),`hi ${w}`);
  }
});

test('phone back button closes the settings sheet before leaving the title',()=>{
  assert.match(read('src/arcade-mobile-v43.js'),/HapilFit[\s\S]{0,40}closeMore\(\)/);
  assert.match(read('src/arcade-app-v43.js'),/HapilFit[\s\S]{0,40}closeMore\(\)/);
});
