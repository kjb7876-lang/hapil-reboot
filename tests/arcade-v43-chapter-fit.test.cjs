'use strict';
// 챕터 기록의 접힌 제목이 번역(영·러·태)·가로 폰에서 말줄임으로 잘리던 것(12-22): 넘치는 제목만 두 줄(.ch-wrap), 잠김 문구는 조금 줄여 한 줄
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const C=require('../src/arcade-chapters-v43.js');
function cls(){const s=new Set();return {add:k=>s.add(k),remove:k=>s.delete(k),contains:k=>s.has(k)};}
function fake(textPx,width,base){const view={getComputedStyle:()=>({fontSize:base+'px',paddingLeft:'0px',paddingRight:'24px'})};
  const e={style:{fontSize:''},classList:cls(),clientWidth:width,ownerDocument:{defaultView:view}};
  Object.defineProperty(e,'scrollWidth',{get(){const f=parseFloat(e.style.fontSize)||base;return Math.round(textPx*f/base);}});return e;}
function box(heads,metas,all){return {querySelectorAll(sel){if(sel==='.ch-row .ch-head')return all||heads;if(sel.includes('.ch-meta'))return metas;return heads;}};}
test('only overflowing collapsed titles fold to two lines; short ones keep their size',()=>{
  const long=fake(238,216,15),short=fake(150,216,15);
  C.fitRows(box([long,short],[]));
  assert.ok(long.classList.contains('ch-wrap'));assert.ok(!short.classList.contains('ch-wrap'));
  assert.equal(long.style.fontSize,'');assert.equal(short.style.fontSize,'');
});
test('a title running into the right gutter (padding) also folds',()=>{
  const e=fake(160,164,15);e.querySelector=()=>({getBoundingClientRect:()=>({width:159})});C.fitRows(box([e],[]));assert.ok(e.classList.contains('ch-wrap'));
  const f=fake(120,164,15);f.querySelector=()=>({getBoundingClientRect:()=>({width:120})});C.fitRows(box([f],[]));assert.ok(!f.classList.contains('ch-wrap'));
});
test('expanded title loses the fold; hidden list untouched',()=>{
  const x=fake(300,216,15);x.classList.add('ch-wrap');C.fitRows(box([],[],[x]));assert.ok(!x.classList.contains('ch-wrap'));
  const h=fake(400,0,15);C.fitRows(box([h],[]));assert.ok(!h.classList.contains('ch-wrap'));
});
test('locked lines shrink together by at most FIT_DROP',()=>{
  const m=fake(167,164,11.5),n=fake(120,164,11.5);C.fitRows(box([],[m,n]));
  assert.ok(m.scrollWidth<=m.clientWidth+1);assert.equal(m.style.fontSize,n.style.fontSize);assert.ok(parseFloat(m.style.fontSize)>=11.5-C.FIT_DROP);
});
test('the fold is styled: two-line clamp on the title span',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../src/arcade-ui-hand-v43.css'),'utf8');
  assert.match(css,/\.ch-head\.ch-wrap \.ch-title\{[^}]*-webkit-line-clamp:2/);
  assert.match(fs.readFileSync(path.join(__dirname,'../src/arcade-chapters-v43.js'),'utf8'),/'span','ch-title'/);
});
