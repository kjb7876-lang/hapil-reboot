#!/usr/bin/env node
'use strict';
/* 채색·만개를 재는 봇. node tools/hue-bot-v43.cjs <gentle|normal|hell> <스테이지 1~52> [--hero memory|seoha] [--style dodge|graze] [--skill mid|low] [--no-press] [--off]
 *   dodge = 피하기만 하는 손, graze = 일부러 스치고 만개 때 탄막으로 들어가는 손. --off 는 규칙을 끈 비교값.
 * 목숨은 줄지 않고 필살기·시공간 왜곡은 끈다(맞은 횟수를 그대로 센다). 사람 플레이가 아니라 되풀이해 견줄 수 있는 잣대다. */
const A=require('../src/arcade-v43.js'),bot=require('./playtest-bot-v43.cjs');
const argv=process.argv.slice(2),flag=(n,d)=>{const i=argv.indexOf('--'+n);return i<0?d:argv[i+1];},diff=argv[0],stage=+argv[1],style=flag('style','dodge'),press=!argv.includes('--no-press');
const K=bot.SKILLS[flag('skill','low')],hash=t=>{let n=2166136261;for(const c of String(t)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;};
/* 보스 시그니처가 그림 함수를 상태에 담는 스테이지(51)가 있어 structuredClone 대신 함수는 그대로 물려주는 복제를 쓴다 */
function copy(o,seen){if(!o||typeof o!=='object')return o;if(ArrayBuffer.isView(o))return o.slice();const had=seen.get(o);if(had)return had;const c=Array.isArray(o)?new Array(o.length):{};seen.set(o,c);for(const k in o)c[k]=copy(o[k],seen);return c;}
let fast=true;const clone=s=>{if(fast)try{return structuredClone(s);}catch(e){fast=false;}return copy(s,new Map());};
const st=stage-1,s=A.createRun({ability:7,entranceAll:true,difficulty:diff,seed:hash('hapil-v43#'+diff+'#'+st)||1,stage:st,stages:1,hero:flag('hero','memory'),compact:true,growth:true,pacing:true,rhythm:true,distort:false,bossV44:true,hue:!argv.includes('--off')});
const aim=()=>s.boss.present&&s.stage==='card'?s.boss.x:(s.mobs.find(m=>m.y>0)||{x:180}).x,clip=v=>Math.max(-4.2,Math.min(4.2,v));
function room(c){let b=60;for(let i=0;i<c.n;i++){if(c.bexit[i])continue;const d=Math.hypot(c.bx[i]-c.player.x,c.by[i]-c.player.y);if(d<b)b=d;}return b;}
function pick(){
  let best=bot.MOVES[0],min=Infinity;const tx=aim(),bloom=s.hue&&s.tick<s.hue.until;
  for(const m of bot.MOVES){
    if(K.coarse&&m.focus)continue;const c=clone(s),h0=c.hits;let hit=-1;
    for(let t=0;t<K.look;t++){c.player.hp=99;c.bombs=0;if(c.hue)c.hue.shield=false;A.step(c,m);c.events.length=0;if(c.hits>h0){hit=t;break;}}
    let q=hit>=0?1e6-hit*1e3:0;const p=c.player;
    if(style==='graze'&&c.hue&&!bloom)q+=Math.abs(room(c)-20)*2-(c.hue.v-s.hue.v)*14;
    else if(style==='graze'&&bloom){let near=0;for(let i=0;i<c.n;i++)if(Math.hypot(c.bx[i]-p.x,c.by[i]-p.y)<90)near++;q-=(c.hue.turned-s.hue.turned)*12+near*2;}
    else q-=Math.min(40,room(c))*8;
    q+=Math.abs(p.x-tx)*.15+Math.abs(p.y-520)*.3*(bloom?.2:1)+(m.focus?0:.5);if(q<min){min=q;best=m;}
  }
  return best;
}
let move={dx:0,dy:0,focus:false},bt=0,shield=0;const lv=[0,0,0,0,0],at=[];
while(s.stage!=='won'&&s.stage!=='lost'&&s.stageIndex===st&&s.tick<40000){
  s.player.hp=99;s.bombs=0;
  if(!s.n&&!bot.hazards(s))move={dx:clip(aim()-s.player.x),dy:clip(520-s.player.y),focus:false};else if(s.tick%K.every===0)move=pick();
  const m={...move};if(press&&s.hue&&s.hue.ready&&(s.n>10&&s.stage==='card'||s.tick-s.hue.readyAt>300))m.bomb=true;
  A.step(s,m);if(s.events.includes('hueBloom'))at.push(Math.round(s.tick/60));if(s.events.includes('hueShield'))shield++;s.events.length=s.cancelled.length=s.pops.length=0;
  if(s.hue){if(s.tick<s.hue.until)bt++;else lv[s.hue.lv]++;}
}
const T=s.tick,h=s.hue;
console.log(JSON.stringify({diff,stage,style,hue:!!h,sec:Math.round(T/60),hits:s.hits,shield,graze:s.graze,score:s.score,blooms:h?h.fulls:0,at,turned:h?h.turned:0,best:h?h.bestChain:0,bloomPct:Math.round(bt/T*100),lv:lv.map(v=>Math.round(v/T*100)),end:s.stage}));
