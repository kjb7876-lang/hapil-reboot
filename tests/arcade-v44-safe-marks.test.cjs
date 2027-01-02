'use strict';
/* 보스 고유 공격: 영웅이 선 자리가 곧 맞을 자리면, 비취색 안전 표시(고리·줄·문)가 서 있어야 한다.
   29차 심사 UX "표시가 있는 공격과 없는 공격이 섞여 규칙으로 배우지 못한다": 26·43·47·13·29 스테이지는 위험한 틱의 33~68% 에서 아무 표시도 없었다. */
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/arcade-boss-sigs-v44.js');for(const k of ['p12','p35','p68'])require(`../src/arcade-boss-sigs-${k}-v44.js`);

let jade=0;
const brush=new Proxy({},{get(t,k){
  if(k==='then'||k==='TONES')return undefined;if(k==='omen')return ()=>'red';
  return (...a)=>{if(a.some(o=>o==='jade'||o&&typeof o==='object'&&o.tone==='jade'))jade++;};
}});
const grad={addColorStop(){}};
const canvas=new Proxy({},{get(t,k){return k in t?t[k]:k==='canvas'?{width:360,height:640}:()=>/Gradient|Pattern/.test(String(k))?grad:{width:10};},set(t,k,v){t[k]=v;return true;}});

test('맞을 자리에 서 있으면 어느 보스의 고유 공격에서도 안전한 자리가 보인다',()=>{
  const missing=[];let seen=0;
  for(const key of Object.keys(S.DEFS)){
    let hot=0,bare=0;
    for(const act of [0,1])for(const x of [60,180,300]){
      const p={x,y:545},q=S.build(S.DEFS[key],p,1,true,act,0);
      for(let T=0;T<q.total;T+=3){
        q.age=T;jade=0;S.paint(canvas,q,{brush,mono:false,hero:p,paper:'#fff',red:'#f00',ink:'#000',room:[24,14],compact:true});
        if(q.strokes.some(z=>z.kind==='hold'&&[1,2].includes(S.stateOf(z,T))))continue; // '멈춤' 공격은 제 팻말이 말한다
        const danger=q.strokes.some(z=>{
          if(z.fake||z.kind==='safe'||z.kind==='hold'||!S.stateOf(z,T))return false;
          const at=z.t0+z.warn;for(let t=Math.max(T,at);t<Math.min(T+45,at+z.active);t+=3)if(S.margin(z,t-at,p.x,p.y,4)<=0)return true;return false;
        });
        if(danger){hot++;if(!jade)bare++;}
      }
    }
    if(hot){seen++;if(bare/hot>.25)missing.push(`S${+key+1} ${Math.round(bare/hot*100)}%`);}
  }
  assert.ok(seen>=35,'위험한 공격을 충분히 살폈다: '+seen);
  assert.deepEqual(missing,[]);
});
