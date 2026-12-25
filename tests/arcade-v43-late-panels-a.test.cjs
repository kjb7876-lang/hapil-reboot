'use strict';
// 11~25스테이지 보스의 큰 공격(src/arcade-phase2-late-v43.js) 가운데 11~16스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(11,{cards:[130],untouched:[131]}); // 검은 파도
suite(12,{cards:[139],untouched:[140,143]}); // 날아와 쌓이는 쓰레기
suite(13,{cards:[152],untouched:[154]}); // 기어 내려오는 질투의 뱀
suite(14,{cards:[165],untouched:[167]}); // 식칼과 프라이팬
suite(16,{cards:[199],untouched:[197]}); // 튀는 동전
