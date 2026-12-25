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
  var BOXES=/* boxes */{orchid:[-1,-.74,1,.74],plum:[-1,-.83,1,.83],bamboo:[-1,-.89,1,.89],lotus:[-1,-.89,1,.88],wave:[-1,-.77,1,.77],cloud:[-1,-.73,.99,.74],mountain:[-.99,-.74,.99,.73],sun:[-.97,-1,.98,1],moon:[-1,-.63,.99,.63],flame:[-.81,-1,.82,1],tree:[-1,-.92,1,.92],rose:[-.86,-1,.86,1],skull:[-.71,-.99,.71,1],crown:[-1,-.89,1,.89],key:[-.43,-1.01,.43,1.01],bell:[-.74,-1,.74,1],mask:[-.81,-1,.81,.99],chalice:[-.71,-1,.71,1],cauldron:[-.87,-1,.87,1],tomb:[-1,-.79,1,.8],glasses:[-1,-.47,1,.47],syringe:[-.4,-1.01,.41,1.01],horn:[-1,-.83,1,.83],wing:[-1,-.87,1,.87],scythe:[-.74,-1,.75,1],sword:[-.2,-1,.2,1],spear:[-.24,-1,.23,1],candle:[-.72,-1.01,.73,1.01],tower:[-1,-.86,.99,.87],castle:[-1,-.83,1,.82],lips:[-1,-.79,1,.8],whirl:[-1,-.73,1,.73],web:[-1,-.76,1,.76],chain:[-1,-.75,1.01,.74],vial:[-.52,-1,.52,1],heel:[-1.01,-.88,1,.88],coin:[-.99,-.98,.99,.99],book:[-1,-.84,1,.83],eye:[-.92,-.87,.92,.87],hourglass:[-.91,-1,.91,.99],gear:[-.99,-1,.99,1],mirror:[-.81,-1,.82,.99],hexagram:[-.83,-.99,.83,.99]}/* end */;
  var THROWN=['throw-scythe','throw-axe','throw-chakram']; // 던지는 큰 무기: 오른쪽 칸이 테가 아니라 꽉 찬 한지 몸이다
  var art={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function part(im,k){
    var c=root.document.createElement('canvas'),g;c.width=c.height=CELL;g=c.getContext('2d');if(!g)return null;
    raw(1);try{g.drawImage(im,k*CELL,0,CELL,CELL,0,0,CELL,CELL);}finally{raw(-1);}
    return c;
  }
  function has(kind){return !!BOXES[kind]||THROWN.indexOf(kind)>=0;}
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
  /* 꽉 찬 한지 몸. 검은 먹 면 위에 그림을 올리면 비치는 흰 데까지 검어져 윤곽만 남으므로 밑에 받친다.
     칸 바깥에서 물을 부어 닿지 않는 자리가 몸이다. 절반 크기로 한 번만 만든다(가장자리는 테가 덮는다). */
  function plate(kind){
    var a=art[kind];if(!a||!a.body)return null;if(a.plate!==undefined)return a.plate;a.plate=null;
    try{
      var N=CELL/2,c=root.document.createElement('canvas'),g,d,p,i,x,y,out=new Uint8Array(N*N),todo=[];c.width=c.height=N;g=c.getContext('2d');
      raw(1);try{g.drawImage(a.body,0,0,N,N);if(a.rim)g.drawImage(a.rim,0,0,N,N);}finally{raw(-1);}
      d=g.getImageData(0,0,N,N);p=d.data;
      function pour(k){if(!out[k]&&p[k*4+3]<110){out[k]=1;todo.push(k);}}
      for(i=0;i<N;i++){pour(i);pour((N-1)*N+i);pour(i*N);pour(i*N+N-1);}
      while(todo.length){i=todo.pop();x=i%N;y=(i-x)/N;if(x)pour(i-1);if(x<N-1)pour(i+1);if(y)pour(i-N);if(y<N-1)pour(i+N);}
      for(i=0;i<N*N;i++){p[i*4]=255;p[i*4+1]=243;p[i*4+2]=220;p[i*4+3]=out[i]?0:255;}
      g.putImageData(d,0,0);a.plate=c;
    }catch(e){}
    return a.plate;
  }
  // 한 가지 색으로 물들인 몸(검은 면 위의 한지색 거미줄, 대피 자리의 인주색 입술).
  function tinted(kind,tone){
    var a=art[kind],key='tone'+tone,c,g;if(!a||!a.body)return null;if(a[key])return a[key];
    c=root.document.createElement('canvas');c.width=c.height=CELL;g=c.getContext('2d');if(!g)return a.body;
    raw(1);try{g.drawImage(a.body,0,0);g.globalCompositeOperation='source-in';g.fillStyle=tone;g.fillRect(0,0,CELL,CELL);}finally{raw(-1);}
    return a[key]=c;
  }
  /* 원화 한 점을 찍는다(보스 고유 대응이 쓴다). 못 받았으면 false.
     rot 돌림 · alpha · flip 좌우 뒤집기 · plate 한지 몸을 받친다 · tone 물들일 색(테 없이 그림만) */
  function put(c,kind,x,y,size,o){
    var a=art[kind],h=size*SPAN;if(!a||!a.body){want(kind);return false;}o=o||{};
    c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);if(o.flip)c.scale(-1,1);if(o.alpha!=null)c.globalAlpha*=o.alpha;
    var under=o.plate&&plate(kind);if(under)c.drawImage(under,-h,-h,h*2,h*2);
    if(a.rim&&!o.tone)c.drawImage(a.rim,-h,-h,h*2,h*2);
    c.drawImage(o.tone?tinted(kind,o.tone):a.body,-h,-h,h*2,h*2);
    c.restore();return true;
  }
  function width(kind){var b=BOXES[kind];return b?Math.max(-b[0],b[2]):0;}
  function box(kind){return BOXES[kind]||null;}
  return {PATH:PATH,CELL:CELL,SPAN:SPAN,has:has,want:want,keep:keep,sprite:sprite,put:put,width:width,box:box,THROWN:THROWN,kinds:function(){return Object.keys(BOXES);}};
});
