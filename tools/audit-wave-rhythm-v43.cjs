#!/usr/bin/env node
'use strict';
/* 잡몹 구간의 박자 재기: 성장한 영웅으로 한 스테이지를 처음부터 끝까지 이어서(실제 게임 설정) 돌며, 잡몹 구간이 보스전에 견주어 얼마나 붐비는지, 빈 시간이 얼마나 긴지, 몹이 쏘기 전에 죽는지를 센다.
 *   node tools/audit-wave-rhythm-v43.cjs [--difficulty normal] [--hero memory] [--device mobile] [--stages 1,17,34|all] [--json 파일]
 *   --check  기준을 벗어난 스테이지가 있으면 1 로 끝난다(검사 tests/arcade-v43-wave-rhythm.test.cjs 가 몇 스테이지를 골라 쓴다)
 *   --v44    보스 고유 공격·움직임까지 켠 실제 게임 판으로 잰다(끄면 예전 검사와 같은 조용한 판)
 *   --field  보스전 화면 탄 수만 재어 엔진 표(BOSS_FIELD)에 넣을 한 줄로 찍는다
 * 영웅은 사람 손처럼 0.25초마다 목표를 다시 잡고 천천히 따라가며, 맞아도 죽지 않는다. 난수는 스테이지마다 고정이라 두 번 돌리면 같은 값이 나온다. */
const fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js');
const RULE={low:.42,high:.9,idleGap:2,idle:.12,calmGap:5}; // 화면 탄 비율(잡몹/보스)의 아래·위, 쏠 것도 피할 것도 없는 가장 긴 시간(초)과 그 몫, 탄이 거의 없는 가장 긴 시간(초, 남은 탄이 빠지는 때는 뺀다)
function hash(t){let n=2166136261;t=String(t);for(let i=0;i<t.length;i++){n^=t.charCodeAt(i);n=Math.imul(n,16777619);}return n>>>0;}
function hazard(s){const F=s.floor;return !!(s.lasers.length||s.figures.length||(F&&(F.pieces.length||F.warns.length))||(s.risers&&s.risers.length)||(s.weapons&&s.weapons.length)||(s.v44&&s.v44.sig));}
function measure(stage,{difficulty='normal',hero='memory',device='mobile',glyph=true,v44=false}={}){
  const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:hash('hapil-v43#'+difficulty+'#'+stage)||1,stage,stages:1,hero,compact:device==='mobile',growth:true,pacing:true,rhythm:true,distort:false,hue:glyph,glyph,...(v44?{bossV44:true}:{})});
  const log=[],w={t:0,sum:0,born:0,foes:0,peak:0},b={t:0,sum:0,born:0},seen=new Map(),life=[];let killed=0,left=0,mute=0,shooters=0,aim=180,guard=0;
  const inView=m=>m.y>0&&m.y<A.HEIGHT&&m.x>-6&&m.x<A.WIDTH+6;
  for(;guard<60*600&&s.stage!=='won'&&s.stage!=='lost';guard++){
    let tx=180,by=-1;if(s.stage==='card')tx=s.boss.x;else for(const m of s.mobs)if(m.y>by&&m.y<500&&m.y>30&&m.x>-6&&m.x<A.WIDTH+6){by=m.y;tx=m.x;}
    if(guard%15===0)aim=tx;const dx=Math.max(-2.4,Math.min(2.4,aim-s.player.x)),dy=Math.max(-2,Math.min(2,524-s.player.y));
    s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=s.tick+999;
    const wave=s.stage==='wave',seg=s.seg,before=s.enemyShotsBorn;
    A.step(s,{dx,dy,focus:false});s.events.length=s.cancelled.length=s.pops.length=0;
    let n=0;for(let i=0;i<s.n;i++)if(s.by[i]>0&&s.by[i]<A.HEIGHT&&!s.bexit[i])n++;
    const born=s.enemyShotsBorn-before,busy=hazard(s);
    if(wave){const foes=s.mobs.filter(inView).length;w.t++;w.sum+=n;w.born+=born;w.foes+=foes;w.peak=Math.max(w.peak,n);
      log.push([seg,n,busy?1:0,foes,s.segTick>=A.waveDuration(s,A.SEGMENTS[seg])-1&&s.mobs.every(m=>m.tail)?1:0]);
      const now=new Set(s.mobs);for(const m of s.mobs){let r=seen.get(m);if(!r){r={in:0};seen.set(m,r);}if(m.y>0&&m.x>0&&m.x<A.WIDTH)r.in++;r.x=m.x;r.y=m.y;r.shots=m.shots;r.tail=m.tail;}
      for(const [m,r] of seen)if(!now.has(m)){if(r.y<A.HEIGHT-40&&r.y>-20&&r.x>-40&&r.x<A.WIDTH+40){killed++;if(!r.tail){life.push(r.in/60);shooters++;if(!r.shots)mute++;}}else left++;seen.delete(m);}
    }else if(s.stage==='card'){b.t++;b.sum+=n;b.born+=born;}
  }
  life.sort((x,y)=>x-y);const at=q=>life.length?life[Math.floor((life.length-1)*q)]:0,wave=w.sum/Math.max(1,w.t),boss=b.sum/Math.max(1,b.t);
  // 성긴 문턱은 그 스테이지 보스전의 3할(1~3발). 이지는 보스전에도 대여섯 발이라 같은 셋을 쓰면 늘 빈 것으로 읽힌다
  const few=Math.max(1,Math.min(3,Math.round(boss*.3)));let idle=0,calm=0,tail=0,idleRun=0,calmRun=0,idleGap=0,calmGap=0,last=-1;
  for(const [seg,n,busy,foes,end] of log){if(seg!==last){idleRun=calmRun=0;last=seg;}tail+=end;const soft=n<=few&&!busy;
    if(soft&&!foes){idle++;idleGap=Math.max(idleGap,++idleRun);}else idleRun=0;
    if(soft&&!end){calm++;calmGap=Math.max(calmGap,++calmRun);}else calmRun=0;}
  const T=Math.max(1,w.t);
  return {stage:stage+1,end:s.stage,power:s.power,seconds:w.t/60,wave,boss,ratio:wave/Math.max(.1,boss),peak:w.peak,waveBpm:w.born/T*3600,bossBpm:b.born/Math.max(1,b.t)*3600,few,
    idle:idle/T,idleGap:idleGap/60,calm:calm/T,calmGap:calmGap/60,tail:tail/T,foes:w.foes/T,killed,left,shotless:mute/Math.max(1,shooters),life:[at(.1),at(.5),at(.9)]};
}
function faults(r){const f=[];if(r.ratio<RULE.low)f.push('성김');if(r.ratio>RULE.high)f.push('역전 위험');if(r.idleGap>RULE.idleGap)f.push('할 일 없음');if(r.calmGap>RULE.calmGap)f.push('탄 없는 시간');if(r.idle>RULE.idle)f.push('한산함');return f;}
function row(r){const p=v=>Math.round(v*100)+'%',n=(v,d=1)=>v.toFixed(d);
  return ['S'+String(r.stage).padStart(2,'0'),'화면 탄 '+n(r.wave)+'/'+n(r.boss)+' = '+n(r.ratio,2),'분당 '+Math.round(r.waveBpm)+'/'+Math.round(r.bossBpm),'할 일 없음 '+p(r.idle)+'(길면 '+n(r.idleGap)+'s)','탄 없음 '+p(r.calm)+'(길면 '+n(r.calmGap)+'s)','탄 빠짐 '+p(r.tail),'보이는 몹 '+n(r.foes),'잡음 '+r.killed+'·놓침 '+r.left,'못 쏨 '+p(r.shotless),'버팀 '+r.life.map(v=>n(v)).join('/')+'s',Math.round(r.seconds)+'초','힘 '+r.power,faults(r).join('·')].join('  ');}
module.exports={measure,faults,row,RULE};
if(require.main===module){
  const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1];},has=k=>process.argv.includes('--'+k);
  const o={difficulty:arg('difficulty','normal'),hero:arg('hero','memory'),device:arg('device','mobile'),v44:has('v44')},list=arg('stages','all');
  const stages=list==='all'?A.STAGES.map((g,i)=>i):list.split(',').map(v=>+v-1),out=stages.map(st=>{const r=measure(st,o);if(!has('field'))console.log(row(r));return r;});
  if(has('field'))console.log(o.device,o.difficulty,o.hero,'['+out.map(r=>Math.round(r.boss)).join(',')+']');
  else{const m=k=>out.reduce((a,r)=>a+r[k],0)/out.length,bad=out.filter(r=>faults(r).length);console.log(`${o.device} ${o.difficulty} ${o.hero}: 비율 평균 ${m('ratio').toFixed(2)} (${Math.min(...out.map(r=>r.ratio)).toFixed(2)}~${Math.max(...out.map(r=>r.ratio)).toFixed(2)}), 할 일 없음 ${Math.round(m('idle')*100)}%, 탄 없음 ${Math.round(m('calm')*100)}%, 탄 빠짐 ${Math.round(m('tail')*100)}%, 보이는 몹 ${m('foes').toFixed(1)}, 기준 밖 ${bad.length}/${out.length}`);if(has('check')&&bad.length)process.exitCode=1;}
  if(arg('json'))fs.writeFileSync(path.resolve(arg('json')),JSON.stringify(out));
}
