/* 합일 v43 · 잡몹이 터지는 순간(12-25 AAA 점검)
 * 한 판에 수백 번 보는 순간인데 옅은 얼룩 하나가 번지고 말았다 → 세 박으로 끝낸다(모두 0.4초 안).
 *   1) 몸이 먹 그림자로 번쩍이며 살짝 부푼다.
 *   2) 몸을 덮는 붓 획 다발로 터지고(finish-ink.webp 의 pop. 갈래가 한쪽으로 몰려 별·꽃 모양이 되지 않는다), 곁에서 한 번 더 터진다.
 *   3) 마른 결로 갈라지며 걷히고 몸 조각이 떨어진다. 큰 몹은 더 크고 조각도 많다.
 * 탄 아래 층에 그리고 한지 테를 두르지 않는다(적 탄과 헷갈리지 않게). 그림일 뿐 판정·점수에는 손대지 않는다.
 * 붓 그림을 아직 못 받았으면 add 가 false 라서 앱이 예전 얼룩을 그대로 그린다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilPop=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  // flash 그림자가 버티는 시간 · life 다 걷히는 때(초) · size 다발의 한 변(몸 키의 배수) · bits 떨어지는 몸 조각 수
  // more 곁에서 한 번 더 터지는 다발: [늦는 시간, 크기 배수]
  var SMALL={flash:.05,life:.38,size:2.85,bits:3,more:[.05,.56]},BIG={flash:.08,life:.58,size:3.1,bits:7,more:[.06,.74]},MAX=20,TAU=Math.PI*2;
  var list=[],turn=0;

  function kit(){var k=root.HapilInkFx;return k&&k.pop&&k.finishReady&&k.finishReady()?k:null;}
  function clamp(v){return v<0?0:v>1?1:v;}
  /* x,y 터진 자리 · tall 몸 크기(키, 옆으로 넓은 몸은 너비로) · big 큰 몹 · body(c,k) 몸 그림자를 k 배로 그리는 함수(모르면 null) */
  function add(x,y,tall,big,body){
    if(!kit()||!(tall>0))return false;
    if(list.length>=MAX)list.shift();turn=(turn+1)%997;
    list.push({x:x,y:y,tall:Math.min(tall,big?98:70),big:!!big,body:body||null,t:0,rot:(turn*2.399963)%TAU,flip:turn%2===1});return true;
  }
  function burst(c,K,p,t,life,size,rot,dx,dy){
    var u=t/life;if(!(u>0)||u>=1)return;var g=1-(1-u)*(1-u)*(1-u);
    K.pop(c,p.x+dx,p.y+dy,p.tall*size*(.68+.41*g),{rot:rot,flip:p.flip,alpha:u<.5?.96:.96*(1-(u-.5)/.5),dry:clamp((u-.26)/.4)});
  }
  /* 몸 조각: 위로 튀었다가 떨어진다. 자리는 시간만으로 정해져 멈춘 시간에도 어긋나지 않는다 */
  function bits(c,K,p,q){
    var t=p.t-q.flash*.8,u=t/(q.life+.1-q.flash*.8);if(!(t>0)||u>=1)return; // 몸이 터진 뒤에, 몸 가장자리에서 떨어져 나간다
    for(var i=0;i<q.bits;i++){var a=p.rot+i*TAU/q.bits+.5*(i%2),v=p.tall*(1.9+.5*(i%3)),x=p.x+Math.cos(a)*(p.tall*.3+v*t),y=p.y+Math.sin(a)*(p.tall*.24+v*.7*t)-p.tall*1.1*t+p.tall*6.5*t*t;
      K.put(c,'shard'+(i%5),x,y,p.tall*(.17+.06*(i%3)),{mid:true,rot:a+t*(i%2?9:-8),alpha:.85*(1-u*u)});}
  }
  /* dt 는 이번 프레임의 시간(초). lite 는 가벼운 그림: 다발 하나만 */
  function draw(c,dt,lite){
    if(!list.length)return;var K=kit();if(!K){list.length=0;return;}
    c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';
    for(var i=list.length-1;i>=0;i--){
      var p=list[i],q=p.big?BIG:SMALL;p.t+=dt;if(p.t>=q.life+.1){list.splice(i,1);continue;}
      if(p.body&&p.t<q.flash*1.8){c.save();c.globalAlpha=1-clamp((p.t-q.flash)/(q.flash*.8));p.body(c,1+.14*clamp(p.t/q.flash));c.restore();}
      burst(c,K,p,p.t-q.flash*.5,q.life-q.flash*.5,q.size,p.rot,0,0);
      if(!lite){burst(c,K,p,p.t-q.flash*.5-q.more[0],q.life-q.flash*.5-q.more[0],q.size*q.more[1],p.rot+2.2,Math.cos(p.rot)*p.tall*.34,Math.sin(p.rot)*p.tall*.26);bits(c,K,p,q);}
    }
    c.restore();
  }
  return {add:add,draw:draw,reset:function(){list.length=0;},count:function(){return list.length;},SMALL:SMALL,BIG:BIG,MAX:MAX};
});
