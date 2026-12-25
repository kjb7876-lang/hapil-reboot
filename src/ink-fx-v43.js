/* 합일 v43 · 먹 효과 그림(12-24 AAA 점검)
 * 시계 폭풍·영웅 탄·맞는 순간의 튐이 코드로 그은 선과 삼각형이라 판화 같은 보스 그림 옆에서 도형으로 읽혔다.
 * 시계판·시곗바늘·톱니·먹 튐·번개·붓 화살·파편·연기를 원화에서 구운 fx-kit.webp 한 장(tools/build-fx-kit-v43.py)으로 바꾼다.
 * 여기서는 색을 입혀 축에 맞춰 찍기만 한다. 그림을 아직 못 받았으면 ready() 가 false 라서 부르는 쪽이 예전 선 그림을 그대로 쓴다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilInkFx=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  var SRC='media/arcade-v43-ink/fx-kit.webp',TAU=Math.PI*2;
  // 이름:[x,y,너비,높이,축x,축y]. 이름 뒤 ~ 는 그 그림의 한지 테(반 크기로 구웠다). 표는 tools/build-fx-kit-v43.py 가 쓴다.
  var CELLS=/* cells */{bolt:[873,4,125,236,62.5,118],'bolt~':[56,618,70,126,35,63],burst:[203,4,305,250,152.5,125],dial:[4,364,255,250,127.5,125],gear:[263,364,243,236,121.5,118],hour:[788,4,81,250,40.5,228.8],'hour~':[4,618,48,133,24,118.4],lance:[136,4,63,260,31.5,78],'lance~':[973,364,39,138,19.5,43],minute:[4,4,62,356,31,329.3],'minute~':[732,364,39,186,19.5,168.7],needle:[70,4,62,285,31,142.5],'needle~':[930,364,39,150,19.5,75],shard0:[130,618,83,84,41.5,42],shard1:[217,618,82,84,41,42],shard2:[376,618,45,84,22.5,42],shard3:[512,618,84,78,42,39],shard4:[303,618,69,84,34.5,42],slash:[512,4,272,250,136,125],smoke:[510,364,218,200,109,100],splat:[775,364,151,150,75.5,75],'splat~':[425,618,83,83,41.5,41.5]}/* end */,SIZE=[1024,760];
  var PAPER='#f6efde',PLATE='#f3ecdc';
  var img=null,sheets={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function load(){
    if(img||typeof root.Image!=='function'||typeof root.document==='undefined')return;
    img=new root.Image();img.decoding='async';img.src=SRC;
  }
  function ready(){return !!(img&&img.complete&&img.naturalWidth>=SIZE[0]&&SIZE[0]>0);}
  /* 색을 입힌 판. tone 이 없으면 구운 먹 그대로, 있으면 그 색을 얹되 쇠의 결은 남긴다. 색마다 한 번만 만든다.
     한지 테 칸은 물들이지 않는다(어느 색 탄이든 받침은 종이다). */
  function sheet(tone){
    var key=tone||'ink';if(sheets[key]||!ready())return sheets[key]||null;
    var c=root.document.createElement('canvas');c.width=SIZE[0];c.height=SIZE[1];
    var g=c.getContext('2d');if(!g)return null;
    raw(1);
    try{
      g.drawImage(img,0,0);
      if(tone){
        g.globalCompositeOperation='source-atop';g.globalAlpha=.84;g.fillStyle=tone;
        for(var k in CELLS)if(k.slice(-1)!=='~'){var q=CELLS[k];g.fillRect(q[0],q[1],q[2],q[3]);}
      }
    }finally{raw(-1);}
    return sheets[key]=c;
  }
  function opt(o,k,d){return o&&o[k]!=null?o[k]:d;}
  /* 한 점을 찍는다. 축이 (x,y)에 놓이고 h 는 그림 높이(화면 px).
     rot 돌림 · alpha · tone 색 · flip 좌우 뒤집기 · wide 가로 배율 · mid 그림 한가운데를 축으로 · rim 한지 테의 진하기(0 이면 없음) */
  function put(c,name,x,y,h,o){
    var S=sheet(opt(o,'tone',null)),q=CELLS[name];if(!S||!q||!(h>0))return;
    var k=h/q[3],kx=k*opt(o,'wide',1)*(opt(o,'flip',false)?-1:1),rot=opt(o,'rot',0),a=c.globalAlpha*opt(o,'alpha',1),r=opt(o,'rim',0),edge=r>0&&CELLS[name+'~'],down=opt(o,'mid',false)?q[5]-q[3]/2:0;
    c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(kx,k);
    if(edge){c.globalAlpha=a*r;c.drawImage(S,edge[0],edge[1],edge[2],edge[3],-edge[4]*2,down-edge[5]*2,edge[2]*2,edge[3]*2);}
    c.globalAlpha=a;c.drawImage(S,q[0],q[1],q[2],q[3],-q[4],down-q[5],q[2],q[3]);
    c.restore();
  }
  /* 긴 시곗바늘: 끝 장식과 축은 제 비율대로 두고 가운데 자루만 늘인다(길게 늘여도 장식이 뭉개지지 않는다).
     ang 은 바늘이 가리키는 쪽, len 은 축에서 끝까지, fat 은 장식 크기(1 = 구운 크기의 절반) */
  var TIP=.36,HUB=.18;
  function hand(c,x,y,ang,len,o){
    var S=sheet(opt(o,'tone',null)),q=CELLS.minute;if(!S||!q||!(len>4))return;
    var reach=q[5],fat=opt(o,'fat',1)*.5,tip=q[3]*TIP,hub=q[3]*HUB,over=q[3]-reach;
    var top=tip*fat,low=hub*fat,down=over*fat;if(top+low-down>len){fat*=len/(top+low-down);top=tip*fat;low=hub*fat;down=over*fat;}
    var w=q[2]*fat,left=-q[4]*fat,shaft=len-top-low+down;
    c.save();c.translate(x,y);c.rotate(ang+Math.PI/2);c.globalAlpha*=opt(o,'alpha',1);
    c.drawImage(S,q[0],q[1],q[2],tip,left,-len,w,top);
    if(shaft>.5)c.drawImage(S,q[0],q[1]+tip,q[2],q[3]-tip-hub,left,-len+top-.4,w,shaft+.8);
    c.drawImage(S,q[0],q[1]+q[3]-hub,q[2],hub,left,down-low,w,low);
    c.restore();
  }
  /* 시계 하나: 옅은 한지 판 + 숫자 새긴 테 + 두 바늘(긴 바늘은 지나간 잔상 몇 겹).
     long·short 는 바늘이 가리키는 각, blur 는 잔상이 벌어지는 각(0 이면 없음), plate 는 판의 진하기 */
  function clock(c,x,y,r,long,short,o){
    if(!(r>2)||!ready())return;
    var a=opt(o,'alpha',1),tone=opt(o,'tone',null),blur=opt(o,'blur',0),plate=opt(o,'plate',.5),turn=opt(o,'turn',0),i;
    c.save();c.globalAlpha*=a;
    if(plate>0){c.save();c.globalAlpha*=plate;c.fillStyle=PLATE;c.beginPath();c.arc(x,y,r*.95,0,TAU);c.fill();c.restore();}
    put(c,'dial',x,y,r*2,{tone:tone,rot:turn});
    put(c,'hour',x,y,r*.72,{tone:tone,rot:short+Math.PI/2});
    if(blur)for(i=3;i>0;i--)put(c,'minute',x,y,r*.93,{tone:tone,rot:long-blur*i+Math.PI/2,alpha:.36/i});
    put(c,'minute',x,y,r*.93,{tone:tone,rot:long+Math.PI/2});
    c.restore();
  }
  function reset(){sheets={};}
  load();
  return {load:load,ready:ready,sheet:sheet,put:put,hand:hand,clock:clock,reset:reset,CELLS:CELLS,SIZE:SIZE,PAPER:PAPER,SRC:SRC};
});
