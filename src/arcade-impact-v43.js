/* 합일 총집본 v43 · 손맛(12-24 AAA 점검 2차).
 * 맞고, 깨고, 쓰러뜨리는 순간에만 시간을 잠깐 붙잡고, 화면을 밀고, 휴대폰을 울린다.
 * 엔진의 60Hz 틱은 건드리지 않는다. 앱이 '이번 프레임에 틱을 얼마나 돌릴지'만 이 파일에 묻는다 → 기록·재현·리듬 판정이 바뀌지 않고, 멈춘 동안 누른 손가락·필살 단추도 다음 틱에 그대로 들어간다.
 *   hold 판이 멈춰 있는 실제 시간(초). 그동안에도 먹 튐·섬광·흔들림은 움직인다
 *   slow 멈춤 뒤 제 속도로 돌아오는 시간(초)과 시작 배율
 *   kick 화면을 미는 세기(예전 shake 와 같은 눈금 0~16)
 *   zoom 그 자리로 다가가는 배율. 화면 판(canvas)의 CSS 변환이라 그림을 다시 그리지 않는다
 *   buzz 휴대폰 진동 무늬(ms)
 *   dip  배경음악이 물러나는 깊이(0~1)·머무는 시간·돌아오는 시간(초). 큰 소리가 음악에 묻히지 않게 한다
 * 세기는 사건의 무게를 따른다: 기물 하나 < 필살 부르기 < 필살 마지막 한 획 < 페이즈 격파 < 피격 < 중간보스 < 보스. 잡몹·스치기·적중처럼 늘 일어나는 일에는 쓰지 않는다. */
(function(root,factory){
  'use strict';
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilImpact=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  var TIERS={
    piece:{hold:.028,slow:0,from:1,kick:5,zoom:0,buzz:[12],rank:1,rest:.35},
    bigMob:{hold:.03,slow:.1,from:.6,kick:6,zoom:0,buzz:[14],rank:1,rest:.35},
    bomb:{hold:.035,slow:.12,from:.6,kick:9,zoom:.01,buzz:[20],dip:[.4,.35,.9],rank:2,rest:.2},
    bloom:{hold:.06,slow:.24,from:.4,kick:9,zoom:.02,buzz:[16,26,34],dip:[.45,.2,.8],rank:3,rest:.2}, // 만개(12-30)
    petalGuard:{hold:.05,slow:.14,from:.5,kick:7,zoom:0,buzz:[30],rank:3,rest:.2},
    finish:{hold:.075,slow:.2,from:.4,kick:12,zoom:.026,buzz:[22,24,64],dip:[.5,.3,.9],rank:3,rest:.2},
    phase:{hold:.085,slow:.26,from:.4,kick:7,zoom:.022,buzz:[26],dip:[.35,.2,.7],rank:3,rest:.2},
    hurt:{hold:.11,slow:.34,from:.32,kick:15,zoom:.03,buzz:[52],dip:[.6,.25,.9],rank:4,rest:0},
    midBoss:{hold:.12,slow:.42,from:.35,kick:13,zoom:.035,buzz:[30,30,60],dip:[.5,.5,1],rank:5,rest:0},
    boss:{hold:.17,slow:.75,from:.26,kick:16,zoom:.06,buzz:[36,40,36,40,110],dip:[.75,.9,1.8],rank:6,rest:0},
    fallen:{hold:.2,slow:.6,from:.2,kick:15,zoom:.05,buzz:[90],dip:[.85,.7,1.4],rank:7,rest:0}
  };
  var MAX_HOLD=.2,ZOOM_OUT=.5,BUZZ_GAP=90;
  var hold=0,slowAt=0,slowFor=0,from=1,rest=0,rank=0,zoom=0,zoomTo=0,zoomAt=0,zoomFor=0,zx=.5,zy=.5,shown='',cut=false,lean=0,leanTo=0,leanRate=4,lx=.5,ly=.25;
  var phase=0,dirX=0,dirY=1,before=0,lastBuzz=-1e9;

  function clamp(v,lo,hi){return v<lo?lo:v>hi?hi:v;}
  function reset(){lean=leanTo=0;hold=slowAt=slowFor=rest=rank=zoom=zoomTo=zoomAt=zoomFor=before=0;from=1;}
  /* 한 사건. o: x,y 그 자리(판 좌표 비율 0~1) · dx,dy 밀리는 방향 · light 시간을 붙잡지 않고 흔들림·진동만(리듬 레이저 구간: 박이 어긋나지 않게) · calm 다가가지 않는다(화면 흔들림을 껐거나 기기가 움직임 줄이기일 때)
     돌려주는 값은 흔들림 세기(앱의 shake 에 큰 쪽으로 넣는다) */
  function hit(name,o){
    var t=TIERS[name];if(!t)return 0;o=o||{};
    if(typeof o.dx==='number'&&typeof o.dy==='number'){var d=Math.sqrt(o.dx*o.dx+o.dy*o.dy);if(d>.001){dirX=o.dx/d;dirY=o.dy/d;}}else{dirX=0;dirY=1;}
    phase=0;before=0;
    // 작은 사건이 잇달아 와도 판이 덜컥거리지 않게: 방금 멈췄으면 더 무거운 사건만 다시 붙잡는다.
    if(!o.light&&(rest<=0||t.rank>rank)){
      hold=Math.min(MAX_HOLD,Math.max(hold,t.hold));rank=t.rank;rest=t.rest+t.hold+t.slow;
      if(t.slow){slowFor=t.slow;slowAt=0;from=t.from;}else if(slowAt>=slowFor){slowFor=0;from=1;}
      if(t.zoom&&!o.calm){zoomTo=Math.max(zoom,t.zoom);zoomFor=t.hold+t.slow*.5;zoomAt=0;zx=clamp(typeof o.x==='number'?o.x:.5,0,1);zy=clamp(typeof o.y==='number'?o.y:.5,0,1);}
    }
    return t.kick;
  }
  /* 천천히 다가가 머무는 카메라(1-2 13차 심사 구도 "등장도 격파도 늘 같은 거리"): 보스의 대사와 쓰러지기 직전 숨에만 쓴다. 매 프레임 가려는 배율을 알려 주고, 0 이면 물러난다 */
  function gaze(to,x,y,rate,dt){
    leanTo=to;if(to>0){lx=clamp(x,0,1);ly=clamp(y,0,1);}lean+=(leanTo-lean)*Math.min(1,(rate||4)*Math.min(.05,dt));if(!leanTo&&lean<.0012)lean=0;
  }
  /* 이번 프레임의 실제 시간 dt(초) 가운데 판이 쓸 시간. 멈춤 몫을 빼고, 남은 시간은 느림 배율을 곱한다. */
  function time(dt){
    if(!(dt>0))return 0;
    rest=Math.max(0,rest-dt);if(!rest)rank=0;
    if(zoomFor>0){zoomAt+=dt;if(zoomAt>=zoomFor+ZOOM_OUT){zoomFor=0;zoom=0;}else{var up=Math.min(1,zoomAt/.07),down=clamp((zoomAt-zoomFor)/ZOOM_OUT,0,1);zoom=zoomTo*(1-(1-up)*(1-up)*(1-up))*(1-down*down*(3-2*down));}}
    var used=Math.min(hold,dt),left=dt-used;hold-=used;if(hold<1e-6)hold=0;
    if(!(slowFor>0)||left<=0)return left;
    var k=clamp((slowAt+left*.5)/slowFor,0,1),rate=from+(1-from)*k*k; // 처음에는 느리게 머물다가 뒤로 갈수록 빨리 제 속도로 돌아온다
    slowAt+=left;if(slowAt>=slowFor){slowFor=0;from=1;}
    return left*rate;
  }
  /* 흔들림: 프레임마다 아무 데로나 튀던 떨림 대신, 맞은 쪽으로 한 번 밀렸다가 잦아드는 진동. amount 는 앱의 shake(프레임마다 1씩 준다). */
  function shake(amount,out){
    if(amount>before+.5){phase=0;} // 새 충격
    before=amount;var a=amount*(.35+.65*amount/16),c=Math.cos(phase*1.25),s=Math.sin(phase*1.9);phase++;
    out.x=a*.62*(dirX*c-dirY*s*.5);out.y=a*.62*(dirY*c+dirX*s*.5);return out;
  }
  /* 다가가기: 판의 CSS 변환. 값이 바뀔 때만 쓴다. */
  /* 판을 zoom 만큼 다가가 보인다. framed 는 판 둘레가 보이는 PC: 테두리는 제자리에 두고 그 안의 그림만 다가온다(판이 통째로 커지면 종이가 부풀어 보인다) */
  function place(el,framed){
    if(!el||!el.style)return;var z=zoom+lean,v=z>.0008?'scale('+(1+z).toFixed(4)+')':'';if(v===shown)return;
    var ox=z?(zx*zoom+lx*lean)/z:.5,oy=z?(zy*zoom+ly*lean)/z:.5; // 둘이 겹치면 무게대로 섞인 점을 향한다: 점이 갑자기 옮겨 앉지 않는다
    if(v)el.style.transformOrigin=(ox*100).toFixed(1)+'% '+(oy*100).toFixed(1)+'%';el.style.transform=v;shown=v;
    if(framed||cut){var k=z/(1+z),side=[oy,1-ox,1-oy,ox].map(function(n){return (n*k*100).toFixed(2)+'%';});cut=!!(framed&&v);el.style.clipPath=cut?'inset('+side.join(' ')+')':'';}
  }
  function flat(el){if(shown&&el&&el.style){el.style.transform='';shown='';if(cut){el.style.clipPath='';cut=false;}}} // 손가락 자리를 잴 때: 다가간 만큼 어긋나지 않게 잠깐 편다
  function buzz(name,on,now){
    var t=TIERS[name],nav=typeof navigator!=='undefined'?navigator:null;if(!on||!t||!t.buzz||!nav||typeof nav.vibrate!=='function')return false;
    if(now-lastBuzz<BUZZ_GAP)return false;lastBuzz=now;try{return !!nav.vibrate(t.buzz);}catch(e){return false;}
  }
  return {TIERS:TIERS,hit:hit,time:time,shake:shake,gaze:gaze,place:place,flat:flat,buzz:buzz,reset:reset,busy:function(){return hold>0||zoomFor>0||slowFor>0;},held:function(){return hold>0;},state:function(){return {hold:hold,slow:slowFor-slowAt,from:from,zoom:zoom,rest:rest};}};
});
