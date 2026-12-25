'use strict';
// 40~52스테이지 보스의 큰 공격(src/arcade-phase2-last-v43.js) 가운데 43~45스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(43,{cards:[544],untouched:[]}); // 미끄러지는 차
suite(44,{cards:[551],untouched:[]}); // 떨어지는 편지
suite(45,{cards:[560],untouched:[]}); // 내려오는 방화문
