'use strict';
// 7스테이지: 검은 불기둥(중간보스)
require('./helpers/early-panels.cjs').suite(7,{cards:[74],untouched:[75],waves:[[70,71,72,73],74]});

const test=require('node:test'),assert=require('node:assert/strict'),{A,N}=require('./helpers/early-panels.cjs');
test('S7 발록의 큰 공격 둘은 서로 다른 페이즈에 하나씩 있다(사용자 12-31 "중복패턴 줄여")',()=>{
 for(const i of [70,71,72,73]){assert.equal(A.SEGMENTS[i].kind,'wave');assert.equal(N.slotFor(i),null);}
 for(const i of [75,76,78,79,80,81,82,83,84])assert.equal(N.slotFor(i),null);
 assert.ok(N.slotFor(85)?.encore);assert.equal(N.slotFor(85).actor,'balrog');
 assert.deepEqual(N.slotFor(77).themes,['meteor']);assert.deepEqual(N.slotFor(85).themes,['spatial-slash']);assert.equal(N.slotFor(77).actor,'balrog');
});
