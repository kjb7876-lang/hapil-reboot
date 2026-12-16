'use strict';
// v44 보스 고유 대응: 모든 시그니처에 피할 길이 있는지(느린 손 1.8px/틱), 그림·판정이 같은 도형인지 검사한다.
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/arcade-boss-sigs-v44.js');
require('../src/arcade-boss-sigs-p12-v44.js');
require('../src/arcade-boss-sigs-p35-v44.js');
require('../src/arcade-boss-sigs-p68-v44.js');
const V44=require('../src/arcade-boss-profiles-v44.js');
const CELL=6,SPEED=1.8,X0=8,Y0=40,NX=Math.floor((352-X0)/CELL)+1,NY=Math.floor((626-Y0)/CELL)+1;
const PAD=CELL*.71; // 격자 칸 안 어디에 있어도 안전하도록 반 대각선만큼 더 넓게 본다
function survivable(q,pr,start){
  const end=q.total;let win=new Uint8Array(NX*NY).fill(1),next=new Uint8Array(NX*NY),budget=0;
  for(let t=end-1;t>=0;t--){
    const frozen=!!S.holding(q,t);
    if(!frozen){budget+=SPEED;while(budget>=CELL){budget-=CELL;
      for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*NX+x;
        next[i]=win[i]||(x&&win[i-1])||(x<NX-1&&win[i+1])||(y&&win[i-NX])||(y<NY-1&&win[i+NX])?1:0;}
      const sw=win;win=next;next=sw;}}
    const live=q.strokes.filter(st=>st.kind!=='hold'&&!st.fake&&S.stateOf(st,t)===2);
    if(live.length)for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*NX+x;if(!win[i])continue;
      for(const st of live)if(S.margin(st,t-st.t0-st.warn,X0+x*CELL,Y0+y*CELL,pr+PAD)<=0){win[i]=0;break;}}
  }
  const sx=Math.round((start.x-X0)/CELL),sy=Math.round((start.y-Y0)/CELL);
  return win[sy*NX+sx]===1;
}
const STARTS=[{x:20,y:600},{x:180,y:560},{x:340,y:470},{x:96,y:380},{x:262,y:300}];
const stages=Object.keys(S.DEFS).map(Number);
test('고유 대응은 프로필의 같은 보스에 붙는다',()=>{
  assert.ok(stages.length>=15);
  for(const st of stages)assert.equal(V44.PROFILES[st].actor,S.DEFS[st].actor,'stage '+st);
});
for(const st of stages){
  const def=S.DEFS[st],acts=V44.PROFILES[st].move.length;
  test('S'+String(st+1).padStart(2,'0')+' '+def.actor+' 고유 대응은 어느 자리에서 시작해도 피할 길이 있다',()=>{
    // 모바일은 예고만 길어지므로 가장 빡빡한 지옥에서만, 되풀이(round)는 1막에서만 본다.
    for(let lv=0;lv<3;lv++)for(const compact of lv===2?[false,true]:[false])for(let act=0;act<acts;act++)for(let round=0;round<(act?1:2);round++)for(const p of STARTS){
      const q=S.build(def,p,lv,compact,act,round);
      assert.ok(q.strokes.length>0&&q.total<1100,'길이 '+q.total);
      for(const k of q.strokes){assert.ok(k.warn>=50,'예고가 너무 짧다 '+k.warn);assert.ok(k.active>0);}
      assert.ok(survivable(q,lv===0?1.6:lv===1?2:2.4,p),`막힘: lv${lv} compact=${compact} act${act} round${round} 시작 ${p.x},${p.y}`);
    }
  });
  test('S'+String(st+1).padStart(2,'0')+' '+def.actor+' 고유 대응은 가만히 있으면 맞는다(읽고 움직여야 한다)',()=>{
    let forced=0,all=0;
    for(const p of STARTS){const q=S.build(def,p,1,false,0,0);all++;let hit=false;
      for(let t=0;t<q.total&&!hit;t++)hit=S.danger(q,t,p.x,p.y,2);
      if(hit||q.strokes.some(k=>k.kind==='hold'))forced++;}
    assert.ok(forced>=all-1,`가만히 있어도 안 맞는 시작 자리가 ${all-forced}곳`);
  });
}
