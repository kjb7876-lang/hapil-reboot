'use strict';
// 40~52스테이지 보스의 큰 공격(src/arcade-phase2-last-v43.js) 가운데 50~52스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(50,{cards:[621],untouched:[]}); // 두 겹의 세모
suite(51,{cards:[629],untouched:[]}); // 딛고 가는 다리
suite(52,{cards:[639],untouched:[]}); // 갈라지는 공간
