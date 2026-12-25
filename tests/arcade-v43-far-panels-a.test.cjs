'use strict';
// 27~38스테이지 보스의 큰 공격(src/arcade-phase2-far-v43.js) 가운데 27~30스테이지. 검사는 2~9스테이지와 같은 묶음을 쓴다
const {suite}=require('./helpers/early-panels.cjs');
suite(27,{cards:[337],untouched:[336,338]}); // 늑대 떼
suite(28,{cards:[361],untouched:[359,360]}); // 꽂힌 채 남는 대검
suite(29,{cards:[369],untouched:[368,370]}); // 흔들리는 등
suite(30,{cards:[387],untouched:[386,388]}); // 되돌아오는 칼바퀴
