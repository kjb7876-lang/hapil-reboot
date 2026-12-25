'use strict';
// 11~25스테이지 보스의 큰 공격(src/arcade-phase2-late-v43.js) 가운데 17~21스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(17,{cards:[214],untouched:[210]}); // 위아래로 무는 얼음 이빨
suite(19,{cards:[241],untouched:[237]}); // 갈라진 번개
suite(20,{cards:[251],untouched:[253]}); // 뒤집히는 회로판
suite(21,{cards:[262],untouched:[264]}); // 걸어오는 폭격
