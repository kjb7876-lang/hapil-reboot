'use strict';
// 27~38스테이지 보스의 큰 공격(src/arcade-phase2-far-v43.js) 가운데 35~38스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(35,{cards:[441],untouched:[440,442]}); // 뻗는 신경 세포
suite(36,{cards:[453],untouched:[450,452]}); // 모였다 터지는 시계판
suite(37,{cards:[461],untouched:[460,462]}); // 걸어가는 모래 기둥
suite(38,{cards:[477],untouched:[476,478]}); // 꿰매는 바늘과 실
