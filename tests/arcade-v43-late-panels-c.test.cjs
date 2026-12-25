'use strict';
// 11~25스테이지 보스의 큰 공격(src/arcade-phase2-late-v43.js) 가운데 22~25스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(22,{cards:[275],untouched:[273]}); // 문 하나만 열린 성벽
suite(23,{cards:[283],untouched:[285]}); // 거부권 도장
suite(24,{cards:[300],untouched:[296]}); // 떨어지는 형광등
suite(25,{cards:[307],untouched:[309]}); // 튕기는 코어
