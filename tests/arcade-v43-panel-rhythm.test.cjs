'use strict';
/* 7전문가 심사(11-15 새벽, 6.56): PC 패널 내용이 가운데에 떠서 위아래가 비고, 막대 길이가 화면마다 다르고, 스펠이 하나뿐인 보스는 목록이 빠지며,
   일시정지 버튼이 패널과 줄이 안 맞고, 금빛 원반의 흰 하이라이트가 날아간다. */
const test=require('node:test'),assert=require('node:assert/strict');
const h=require('./helpers/arcade-v43.cjs');

test('v43 boss art: bright boss art is pressed down further during spells so its highlight no longer clips',()=>{
 const app=h.read('src/arcade-app-v43.js'),m=/BRIGHT_ART_DIM='brightness\(([\d.]+)\)/.exec(app);
 assert(m&&+m[1]<=.7,'brightness at most .7');
});
