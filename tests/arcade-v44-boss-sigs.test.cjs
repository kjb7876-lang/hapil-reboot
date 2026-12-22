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
// 12-22: S20 연산핵의 대피 원에 네모 전용 그림을 부르다 오류가 나 화면이 원색으로 남았다. 모든 보스·막·획을 실제로 그려 본다.
test('모든 고유 대응 그림은 오류나 잘못된 좌표 없이 끝까지 그려진다',()=>{
  let bad='',saved=0;
  const finite=(name,a)=>{for(const v of a.flat())if(typeof v==='number'&&!Number.isFinite(v))bad=bad||name+' 좌표가 숫자가 아니다';if(name==='arc'&&a[2]<0)bad=bad||'반지름이 음수다';};
  const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{finite(String(k),a);if(k==='save')saved++;if(k==='restore')saved--;},set:(o,k,v)=>{finite(String(k),[v]);o[k]=v;return true;}});
  const K={ink:'#1e1a18',paper:'#f2e9d6',gray:'#8a7c68',red:'#b23a2c',mono:false};
  for(const st of stages)for(let act=0;act<V44.PROFILES[st].move.length;act++)for(let round=0;round<2;round++)for(const compact of [false,true])for(const p of STARTS.slice(0,3)){
    const q=S.build(S.DEFS[st],p,1,compact,act,round);q.stage=st;
    for(q.age=0;q.age<q.total;q.age+=3){
      try{S.paint(c,q,K);}catch(e){bad=bad||e.message;}
      if(bad||saved)assert.fail(`S${st+1} ${S.DEFS[st].actor} act${act} ${q.age}틱: ${bad||'save/restore 짝이 안 맞는다'}`);
    }
  }
});
