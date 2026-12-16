'use strict';
/* 7전문가 심사(11-15 새벽, 6.53): PC 패널 가운데가 여전히 비고 스펠명이 작다, 보스가 좌우 끝으로 가 문양이 잘린다, 필드 안 스펠명이 패널과 겹친다.
   패널을 넓히고 가운데에 여정 목록(앞뒤 스테이지)과 이 보스의 스펠 목록을 두며, 보스는 화면 가운데 쪽에서만 움직인다. */
const test=require('node:test'),assert=require('node:assert/strict');
const h=require('./helpers/arcade-v43.cjs');

test('v43 framing: during spells the boss keeps to the middle so its sigil is not cut by the field edges',()=>{
 const a=h.need(),i=a.SEGMENTS.findIndex(g=>g.kind==='card'&&g.spell);
 const s=a.createRun({difficulty:'normal',seed:9,segment:i,stages:1}),xs=[];
 for(let t=0;t<2000&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;a.step(s,{dx:0,dy:0});h.clear(s);if(s.stage==='card')xs.push(s.boss.x);}
 assert(xs.length>300);
 assert(Math.min(...xs)>=a.WIDTH*.33-1&&Math.max(...xs)<=a.WIDTH*.67+1,'boss x within the middle third: '+Math.min(...xs).toFixed(0)+'..'+Math.max(...xs).toFixed(0));
});

