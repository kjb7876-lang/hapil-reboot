/* 합일 v43 · 솟는 먹 그림의 원화(12-24 AAA 점검)
 * 아래에서 솟는 소재는 코드로 그린 단순한 도형(ink-motifs-v43.js)이라 판화 같은 보스 그림 옆에서 아이콘처럼 보였다.
 * tools/build-riser-art-v43.py 가 구운 그림 한 장 = 왼쪽 칸은 먹(흰 데는 바탕이 비친다, 사용자 11-16), 오른쪽 칸은 바깥 윤곽의 한지 테.
 * 지금 스테이지에 나올 소재만 받아 두고, 아직 못 받았거나 원화가 없는 소재는 부르는 쪽이 코드 그림을 쓴다. 시계·난수·저장 없음. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilInkRisers=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  var PATH='media/arcade-v43-ink/risers/',CELL=384,SPAN=1.15;
  // 그림 크기(size)를 1로 본 몸의 테두리 [왼쪽, 위, 오른쪽, 아래]. 원화가 있는 소재의 목록이기도 하다. 굽는 도구가 고친다.
  var BOXES=/* boxes */{whirl:[-1,-.73,1,.73],web:[-1,-.76,1,.76],orchid:[-.98,-.85,1,.85],chain:[-1,-.75,1.01,.74],flame:[-1,-.61,1,.67],vial:[-.52,-1,.52,1],heel:[-1.01,-.88,1,.88],coin:[-.99,-.98,.99,.99],castle:[-.99,-.8,.99,.79],candle:[-.59,-1,.59,1],book:[-1,-.84,1,.83],rose:[-1,-.97,.99,.98],eye:[-.96,-1,.96,1],hourglass:[-.91,-1,.91,.99],tower:[-1,-.82,1.01,.81],gear:[-.99,-1,.99,1],mirror:[-.82,-1,.81,.99],sword:[-.55,-1,.55,.99],hexagram:[-.83,-.99,.83,.99]}/* end */;
  var art={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function part(im,k){
    var c=root.document.createElement('canvas'),g;c.width=c.height=CELL;g=c.getContext('2d');if(!g)return null;
    raw(1);try{g.drawImage(im,k*CELL,0,CELL,CELL,0,0,CELL,CELL);}finally{raw(-1);}
    return c;
  }
  function has(kind){return !!BOXES[kind];}
  function want(kind){
    if(!has(kind)||art[kind]||typeof root.Image!=='function'||typeof root.document==='undefined')return;
    var im=new root.Image(),a=art[kind]={body:null,rim:null};im.decoding='async';
    im.onload=function(){a.body=part(im,0);a.rim=part(im,1);};
    im.onerror=function(){if(art[kind]===a)delete art[kind];}; // 다음에 나올 때 다시 받는다
    im.src=PATH+kind+'.webp';
  }
  // 스테이지가 바뀌면 새 소재를 받고 지난 스테이지에만 쓰던 그림은 놓아준다.
  function keep(kinds){
    Object.keys(art).forEach(function(k){if(kinds.indexOf(k)<0)delete art[k];});
    kinds.forEach(want);
  }
  // size 로 그릴 그림: {image, rim, half(가운데에서 칸 끝까지)}. 아직이면 null.
  function sprite(kind,size){var a=art[kind];return a&&a.body?{image:a.body,rim:a.rim,half:size*SPAN}:null;}
  function width(kind){var b=BOXES[kind];return b?Math.max(-b[0],b[2]):0;}
  function box(kind){return BOXES[kind]||null;}
  return {PATH:PATH,CELL:CELL,SPAN:SPAN,has:has,want:want,keep:keep,sprite:sprite,width:width,box:box,kinds:function(){return Object.keys(BOXES);}};
});
