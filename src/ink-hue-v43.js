/* 채색·만개의 화면(2026-12-30). 규칙은 src/arcade-hue-v43.js(엔진), 이 파일은 그리기만 한다.
 *   바탕  : 먹 배경에 담채가 스민다. 단계마다 물드는 자리가 다르다: 1 벽 끝 → 2 벽 전체 → 3 가운데 길 → 4 판 밖 여백까지 → 만개는 가장 맑다.
 *           단계가 오르면 영웅 자리에서 물감이 번져 나가고, 맞으면 먹이 색을 빨아들인다.
 *   길가  : 색이 짙어질수록 양옆에 그 부의 꽃이 한 송이씩 핀다(꽃이 곧 게이지다). 맞으면 오므라들며 꽃잎이 떨어진다.
 *   자국  : 탄을 스친 자리에 물감이 한 방울 번진다.
 *   영웅  : 발밑의 물감이 넓어지고, 쏘는 탄에 꽃잎이 실린다.
 *   만개  : 둘레의 탄이 꽃잎이 되어 적에게 날아간다. 고리로 두르지 않고 꽃잎이 소용돌이친다.
 * 적 탄은 늘 이 모든 것 위에 그린다. 붉은 인주색은 쓰지 않는다(위험·도움 신호 전용). 그림은 tools/build-hue-flowers-v43.py 가 만든다. */
(function(global){
  'use strict';
  var TAU=Math.PI*2,W=360,H=640,CELL=128,PET=40,BASE='media/arcade-v43-hue/',FRAMES=5;
  /* 부마다 꽃(k 주, m 곁)과 물감. c: 벽에 번지는 주색·곁색, l: 가운데 길에 스미는 옅은 색, b: 단추·게이지.
     한 부에 색은 둘까지만 쓴다(12-30 심사: 하늘+노랑+보라가 한 판에 있으니 축제 깃발 같았다). 노랑은 꽃술에만.
     꽃은 부의 표지라 부 안에서 같고, 물감은 자리마다 다르다(LOOKS). 부마다 한 쌍이던 때는 청록+보라가 되풀이돼 어디인지 색으로 알 수 없었다(12-31 3차 심사).
     길에는 분홍·주홍을 쓰지 않는다: 맞을 자리를 알리는 인주색 예고와 섞인다(23스테이지 예고 띠가 분홍 바탕에 묻혔다) */
  var PARTS=[
    {k:0,m:6,c:['#d09ac6','#6fbfa8'],l:'#b4e0d2',b:'#8f3f86'}, // 1 매화
    {k:1,m:0,c:['#c084b8','#86b48c'],l:'#d6e2c8',b:'#8a3f94'}, // 2 모란
    {k:2,m:5,c:['#8d80dc','#68b0dc'],l:'#c3d4f6',b:'#5546ae'}, // 3 도라지
    {k:3,m:0,c:['#e8b23c','#74b294'],l:'#f1e3ac',b:'#97660f'}, // 4 국화
    {k:4,m:5,c:['#4fb0a4','#c79ad6'],l:'#b0e0d8',b:'#96489a'}, // 5 연꽃
    {k:5,m:2,c:['#6f8ce4','#6cc4cc'],l:'#bcdcf0',b:'#3a57ae'}, // 6 수국
    {k:6,m:4,c:['#c79fe0','#84b4dc'],l:'#cbdef6',b:'#8d549e'}, // 7 벚꽃
    {k:7,m:2,c:['#5fb6e0','#a792e6'],l:'#bfe2f4',b:'#2b739e'}  // 8 몽환화
  ];
  /* 자리의 색 짝: 그곳의 사물에서 고른 [벽 주색, 벽 곁색, 길 옅은 색]. 이름은 테마의 배경 이름. 없는 자리는 부의 색을 그대로 쓴다. 벽에도 맑은 주홍은 두지 않는다(인주색 예고와 섞인다) */
  var LOOKS={
    p1_cave:['#8f86c8','#93b06a','#d3dfc0'],p1_swamp:['#8aa85c','#c9a45c','#dfe3b8'],p1_castle:['#7a9ccc','#d39ab4','#cfdcea'],p1_grave:['#6a82c0','#86b8a4','#c4d4e6'],p1_pillars:['#d3a552','#a58cc4','#efe2b6'],
    p1_summon:['#a27fc4','#6fa6c4','#d4cdea'],p1_ward:['#70b8ae','#d0a0b4','#c6e4de'],p1_injection:['#a2bc5a','#7fb4c0','#dfe8bd'],p1_mask:['#d9b04e','#7c90c8','#f0e4b8'],
    p2_chapel:['#8a7ecc','#d9b660','#dcd6ee'],p2_sloth:['#dba67c','#8aac66','#e4e6c4'],p2_envy:['#62ae84','#b581b8','#c8e2cc'],p2_gluttony:['#dba23e','#a8789c','#f1e2b0'],p2_greed:['#dfae38','#5c9f88','#f2e4a8'],
    p2_snow:['#8abde0','#b9b0e0','#dcecf8'],p2_wrath:['#d6984e','#8a7fae','#efdcae'],p2_pride:['#70ace0','#e0bc62','#cfe4f6'],p2_core:['#54b0b0','#9c8cd8','#c0e4e2'],
    p3_war:['#8a7ed6','#cfa862','#d3d4f0'],p3_rampart:['#688cd0','#9fb8a0','#c8d8f0'],p3_nexus:['#5eb2d8','#a8c474','#c6e8f0'],p3_migration:['#a088d8','#66c0a6','#d0e6de'],p3_gate:['#dcb250','#8878d0','#f0e6bc'],
    p4_rampart:['#cb9656','#7496c4','#ecdfb8'],p4_fogvillage:['#8ebcaa','#d8bc78','#dfe8d4'],
    p5_outer:['#d8b670','#6aa4c4','#eee4c4'],p5_forest:['#72ac64','#b088bc','#cfe2b8'],p5_layers:['#a08ed4','#8cb09c','#d8d6ec'],p5_workshop:['#54a48e','#d8aa4c','#dde4b8'],p5_neural:['#688cdc','#cf98c0','#c8daf4'],
    p5_graveyard:['#90ae6e','#9890bc','#d8e0c4'],p5_ritual:['#b078b8','#dab25c','#e2daee'],p5_corridor:['#66aedc','#b4bc74','#cbe4f2'],p5_core:['#5a7ac8','#e0c070','#c6d4f0'],
    p6_siege:['#6f8ce4','#d0a868','#cfdcf0'],p6_core:['#dfb856','#6f94dc','#f0e8c0'],
    p7_hotel:['#dfb45c','#8a86d0','#f0e6c4'],p7_villa:['#5eb09e','#d8a4c8','#c6e6dc'],p7_rooftop:['#b096e0','#dcb088','#dfd6f0'],
    p8_collective:['#9480e0','#60bca6','#d2d0f4'],p8_castle:['#6484d4','#dcc27c','#ccd8f4'],p8_harvest:['#dabc62','#64a6d0','#f0eac4'],p8_approach:['#ae84d4','#6898d0','#dad2f0'],p8_core:['#5f58cc','#e6b748','#e8e0c6']
  },lookAt={};
  function deep(hex){ // 단추·게이지의 짙은 색: 같은 색을 글자가 읽히는 짙기로
    var c=rgb(hex),a=Math.max(c[0],c[1],c[2]),b=Math.min(c[0],c[1],c[2]);return '#'+c.map(function(v){var k=(v-b)/Math.max(1,a-b);return ('0'+Math.round(44+k*84).toString(16)).slice(-2);}).join('');
  }
  /* 잡몹이 입는 물감: 그곳의 곁색을 짙게. 바닥의 주색과 섞이지 않는다. 붉은 기가 돌면(위험 표시의 색) 주색을 쓴다 */
  /* 잡몹의 옷: 비취색은 '들어가야 할 자리'의 색이다. 그 언저리 빛을 입게 될 스테이지에서는 두 물감 모두에서 먼 빛을 고른다(29차 심사 조명: 1·9·12·22·31·34·39·52스테이지 몹이 안전 고리와 같은 청록이었다) */
  var COATS=[{deep:'#a8701c',pale:'#f4dfae',h:36,cost:35},{deep:'#7f2f80',pale:'#ecd3ea',h:299,cost:0},{deep:'#34459c',pale:'#d3daf4',h:230,cost:0}];
  function tintOf(c){var q=rgb(c),M=Math.max(q[0],q[1],q[2]),m=Math.min(q[0],q[1],q[2]),d=M-m||1;return ((M===q[0]?(q[1]-q[2])/d+6:M===q[1]?(q[2]-q[0])/d+2:(q[0]-q[1])/d+4)*60)%360;}
  function coat(s,stages){
    var P=PARTS[partOf(s,stages)],w=wear(s,stages),h=tintOf(w.deep);if(P.coat)return P.coat;if(!w.gold&&(h<108||h>206))return P.coat=w;
    return P.coat=COATS.map(function(o){return {o:o,v:Math.min.apply(null,P.c.slice(0,2).map(function(c){var d=Math.abs(tintOf(c)-o.h)%360;return d>180?360-d:d;}))-o.cost};}).sort(function(a,b){return b.v-a.v;})[0].o;
  }
  function wear(s,stages){var P=PARTS[partOf(s,stages)];if(!P.w){var c=rgb(P.c[1]),warm=c[0]>c[2]&&c[0]-c[1]>(c[0]-c[2])*.34;P.w=deep(P.c[warm?0:1]);c=rgb(P.w);P.gold=c[0]>c[2]+24&&c[1]>c[2];if(P.gold)P.w='#a87a1c';}return {deep:P.w,pale:P.gold?'#f0d27a':P.l,gold:!!P.gold};} // 누런 물감은 먹 위에서 흙빛으로 죽는다 → 치자빛으로 밝힌다(24차 심사 조명: 34·39스테이지 몹에 색이 없다)
  /* 스테이지의 색 짝 번호. 0~7 은 부의 색, 그 뒤는 자리의 색 */
  function lookOf(g){var part=Math.max(0,Math.min(7,(g&&g.part||1)-1)),k=g&&g.theme&&g.theme.bg,L=LOOKS[k],P=PARTS[part];if(!L)return part;if(lookAt[k]===undefined)lookAt[k]=PARTS.push({k:P.k,m:P.m,c:[L[0],L[1]],l:L[2],b:deep(L[0])})-1;return lookAt[k];}
  var img={},want=0,got=0;
  function start(done){ // 그림 다섯 장. 없으면 조용히 아무것도 그리지 않는다(규칙은 그대로 돈다)
    if(want||typeof Image==='undefined')return;
    ['flowers','petals','dabs','wash','bloom'].forEach(function(k){want++;var im=new Image();im.onload=function(){img[k]=im;got++;if(k==='petals')rimmed(im);if(k==='wash')wet();if(done)done();};im.src=BASE+k+'.webp?v=20270205-strike';});
  }
  function ready(){return want>0&&got===want;}
  function rimmed(im){ // 적에게 날아가는 꽃잎은 한지빛 테를 둘러 탄·배경과 떼어 놓는다
    try{var c=make(im.width,im.height),g=c.getContext('2d');raw(1);g.shadowColor='rgba(255,250,238,1)';g.shadowBlur=2.6;for(var i=0;i<3;i++)g.drawImage(im,0,0);g.shadowBlur=0;g.shadowColor='transparent';g.drawImage(im,0,0);raw(-1);img.rimmed=c;}catch(e){img.rimmed=im;}
  }
  function make(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
  function seeded(n){var x=(n*2654435761+97)>>>0;return function(){x=(Math.imul(x,1664525)+1013904223)>>>0;return ((x>>>8)&65535)/65536;};}
  function clamp(v){return v<0?0:v>1?1:v;}
  function ease(t){t=clamp(t);return 1-(1-t)*(1-t)*(1-t);}
  function raw(k){var I=global.HapilInk;if(I&&I.raw)I.raw(k);}

  var st={lamp:1,stage:-1,off:0,part:0,seed:0,cur:null,curLv:-1,prev:null,wave:null,src:null,dabs:[],marks:[],flowers:[],loose:[],rush:0,shown:0,count:0,countPunch:0,countUntil:0,countAt:null,bloom:0,v:0,tall:0,hurtAt:0,readyPulse:0,wide:0,aura:56,pops:[],rush2:[],hush:0,from:0,settle:0,mist:0,face:null,burns:[],crush:0,lostAt:0,foot:null,floor:0,wonAt:0,wonFor:null,wait:false};
  function reset(){st.dabs.length=st.loose.length=st.marks.length=st.pops.length=st.rush2.length=st.burns.length=0;st.crush=0;st.foot=null;st.hush=0;st.mist=0;st.wave=null;st.bloom=0;st.count=0;st.countUntil=0;st.stage=-1;st.readyPulse=0;}
  function partOf(s,stages){return lookOf(stages[s.stageIndex]);}

  /* ── 바탕: 먹 배경 한 장에 단계별 담채를 입혀 둔다. 매 틱 덧칠하지 않고 단계가 바뀔 때만 한 번 굽는다 ── */
  /* 단계마다 [벽 진하기, 벽에서 안쪽으로 스미는 폭(판 너비 대비), 길 진하기, 물기 없는 먹으로 남는 만큼] */
  var SPREAD=[[0,0,0,.42],[.8,.15,0,.34],[.95,.27,.16,.2],[1,.33,.7,.06],[1,.4,.95,0],[1,.48,1,0]];
  var WET=null; // 번짐 높낮이 두 장 + 종이 알갱이(각 256×512, 사방이 이어진다)
  function wet(){if(WET)return WET;var c=make(768,512),g=c.getContext('2d',{willReadFrequently:true}),d,o=[],i,k,x,y;raw(1);g.drawImage(img.wash,0,0);d=g.getImageData(0,0,768,512).data;raw(-1);for(k=0;k<3;k++){var f=new Float32Array(131072);for(y=0;y<512;y++)for(x=0;x<256;x++)f[y*256+x]=d[(y*768+k*256+x)*4]/255;o.push(f);}return WET=o;}
  /* 물든 자리만 불투명한 그림. 높낮이를 물 높이에서 잘라 물감 자리를 정하므로, 벽에서 멀어져도 흐려지지 않고 자리 자체가 좁아진다(붓으로 칠한 담채). 가장자리에는 안료가 고인 테가 남는다 */
  /* 한 번에 다 셈하면 휴대폰이 0.1초쯤 멈춘다(12-31 렉: 탄을 스쳐 단계가 오르는 바로 그 순간이었다) → 몇 줄씩 나눠 미리 해 둔다. 돌려준 함수(줄 수)는 다 되면 그림을, 아니면 null 을 준다 */
  var WARP=64;
  function hueJob(index,part,lv){
    var w=256,h=512,at=0,c=make(w,h),g=c.getContext('2d'),r=seeded(index*31+7),P=PARTS[part],S=SPREAD[lv],F=wet(),d0=(r()*h)|0,d1=(r()*h)|0,d2=(r()*h)|0,f=r()<.5,x,y,k,v,a,sd;
    var A=F[0],B=F[1],G=F[2],c0=rgb(P.c[0]),c1=rgb(P.c[1]),l=rgb(P.l),im=g.createImageData(w,h),D=im.data,cut0=new Float32Array(w),cut1=new Float32Array(w),far=new Float32Array(w),soft=new Float32Array(2048),m;
    for(y=0;y<64;y++)for(x=0;x<32;x++){v=A[((y*8+d2+256)&511)*256+((x*8+96)&255)];soft[y*32+x]=v<.38?0:v>.62?1:(v-.38)/.24;}
    /* 번짐 높낮이는 네모 격자에서 만든 것이라 그대로 자르면 물든 자리가 가로세로로 반듯하게 끊겼다(1-1). 자리를 느린 물결로 휘어 읽고(흐르는 물), 사이 값은 이어서 읽는다 */
    function flow(T,px,py){var ix=Math.floor(px),iy=Math.floor(py),u=px-ix,t=py-iy,x0=ix&255,x1=(ix+1)&255,y0=(iy&511)*256,y1=((iy+1)&511)*256;return (T[y0+x0]*(1-u)+T[y0+x1]*u)*(1-t)+(T[y1+x0]*(1-u)+T[y1+x1]*u)*t;}
    function damp(px,py){var ix=px>>3,iy=py>>3,u=(px&7)/8,t=(py&7)/8,x1=(ix+1)&31,y0=iy*32,y1=((iy+1)&63)*32;return (soft[y0+ix]*(1-u)+soft[y0+x1]*u)*(1-t)+(soft[y1+ix]*(1-u)+soft[y1+x1]*u)*t;}
    for(x=0;x<w;x++){var e=Math.min(x,w-1-x)/w/Math.max(.01,S[1]);cut0[x]=S[0]?.31+.6*Math.pow(e,1.45):2;cut1[x]=S[0]?.47+.5*Math.pow(e,1.45):2;far[x]=Math.min(1,Math.max(0,(Math.min(x,w-1-x)/w-.1)/.3));}
    return function(rows){var end=Math.min(h,at+(rows||h));
    for(y=at;y<end;y++)for(x=0;x<w;x++){
      var fx=f?w-1-x:x,n=(G[((y+d2)&511)*256+x]-.5),R=0,Gn=0,Bl=0,al=0,first=0,wy=y+(x-128)*.22,sx=Math.sin((wy+d1)*.0368)*9+(A[((y+d1+200)&511)*256+((x+70)&255)]-.5)*WARP,sy=Math.sin((fx+d2)*.0491)*11+(B[((y+d0+90)&511)*256+((x+150)&255)]-.5)*WARP;
      if(S[2]>0){v=flow(B,w-1-fx+sx,y+d2+sy);sd=v-.26;a=S[2]*(.34+(sd>0?.36*Math.min(1,sd/.05)+.10*Math.exp(-sd/.02):0)+n*.10);al=a;R=l[0];Gn=l[1];Bl=l[2];}
      for(k=0;k<2;k++){
        sd=(k?flow(B,fx-sy,y+d1+sx)-cut1[x]-.16*first:flow(A,fx+sx,y+d0+sy)-cut0[x]);if(sd<=-.03)continue;
        /* 가장자리는 자리마다 다르다: 마른 데는 결에 걸려 까슬하고, 젖은 데는 길 쪽으로 스르르 풀린다(12-31: 어디나 같은 굵기의 테라 셀로판을 오려 붙인 듯했다). 물기는 느린 결(B 를 반 토막 자리에서)로 정한다 */
        m=damp(x,y);a=sd+n*(.05-.03*m);if(a<=0)continue;a=Math.min(1,a/(.034+.2*m));a=a*a*(3-2*a);
        a*=S[0]*(.44+.3*Math.min(1,sd/.3)+.26*(1-m)*Math.exp(-sd/.022)+n*.5)*(1-.4*far[x]);a*=.78+.5*A[((y+d2+40)&511)*256+((x+200)&255)];if(k)a*=(1-.42*al)*(1-.84*first);a=a<0?0:a>1?1:a;if(!k)first=a; /* 두 물감이 겹친 데는 잿빛으로 탁해졌다: 먼저 앉은 색이 이긴다 */var q=k?c1:c0,o=a+al*(1-a);
        R=(q[0]*a+R*al*(1-a))/o;Gn=(q[1]*a+Gn*al*(1-a))/o;Bl=(q[2]*a+Bl*al*(1-a))/o;al=o;
      }
      k=(y*w+x)*4;D[k]=R;D[k+1]=Gn;D[k+2]=Bl;D[k+3]=al*255;
    }
    at=end;if(at<h)return null;g.putImageData(im,0,0);return c;};
  }
  /* 미리 해 두기: 이 스테이지의 단계 다섯 장, 다음 스테이지의 지금 단계 한 장, 그리고 곧 오를 단계의 배경 한 장. 판이 잔잔한 칸마다 조금씩만 한다 */
  var ahead={key:'',job:null,maps:{}},next={cv:null,lv:-1,src:null,step:0,map:null};
  function mapKey(index,lv){return index+':'+lv;}
  function mapOf(index,part,lv){
    var k=mapKey(index,lv),m=ahead.maps[k];if(m)return m;
    var job=ahead.key===k&&ahead.job||hueJob(index,part,lv);m=job();if(ahead.key===k){ahead.key='';ahead.job=null;}
    return ahead.maps[k]=m;
  }
  function prepare(view){ // 한 칸에 한 가지만, 1밀리초 남짓. 순서: 곧 오를 단계의 셈 → 그 배경 칠하기 → 나머지 단계 → 다음 스테이지
    var index=st.stage,part=st.part,lv=view.last&&st.curLv<5?5:st.curLv+1,i,t,m; // 보스의 끝이 가까우면 격파 때 쓸 가득 찬 색을 미리 굽는다
    if(ahead.job){t=clock();do{m=ahead.job(8);}while(!m&&clock()-t<1);if(m){ahead.maps[ahead.key]=m;ahead.key='';ahead.job=null;}return;}
    if(lv<=5){
      if(!ahead.maps[mapKey(index,lv)])return begin(index,part,lv);
      if(next.lv!==lv||next.src!==st.src){next.lv=lv;next.src=st.src;next.step=0;next.map=ahead.maps[mapKey(index,lv)];}
      if(next.step<BAKE_STEPS){next.cv=bakeStep(st.src,lv,next.cv,next.map,next.step++);return;}
    }
    for(i=1;i<=5;i++)if(!ahead.maps[mapKey(index,i)])return begin(index,part,i);
    var nl=view.nextLv|0;if(view.nextPart>=0&&nl>0&&!ahead.maps[mapKey(index+1,nl)])begin(index+1,view.nextPart,nl);
  }
  function begin(index,part,lv){ahead.key=mapKey(index,lv);ahead.job=hueJob(index,part,lv);}
  function clock(){return global.performance&&global.performance.now?global.performance.now():0;}
  /* lv 0 은 물기 없는 먹, 1~4 는 차오르는 담채, 5 는 만개 */
  function bake(bg,lv,into){
    if(next.lv===lv&&next.src===bg&&next.step>0&&next.cv&&next.cv!==into){ // 미리 칠해 둔 배경이 있으면 남은 붓질만 마저 하고 바꿔 든다
      while(next.step<BAKE_STEPS)bakeStep(bg,lv,next.cv,next.map,next.step++);
      var done=next.cv;next.cv=into||null;next.lv=-1;next.src=null;next.step=0;return done;
    }
    var map=lv?mapOf(st.stage,st.part,lv):null,c=into;for(var i=0;i<BAKE_STEPS;i++)c=bakeStep(bg,lv,c,map,i);return c;
  }
  var BAKE_STEPS=6,PAPER_DYE=.16;
  /* 뿌연 배경은 밝고 어두운 폭을 넓힌다(21차 심사 조명: 평상시가 중간 밝기로 뿌옇다). 그림마다 가장 밝은 쪽과 어두운 쪽의 사이를 재서, 좁은 그림만 스스로를 겹쳐 빛과 그늘을 벌린다. 이미 또렷한 그림은 그대로다 */
  function depth(c){
    try{var q=make(24,48),g=q.getContext('2d',{willReadFrequently:true}),d,l=[],i;g.drawImage(c,0,0,24,48);d=g.getImageData(0,0,24,48).data;for(i=0;i<d.length;i+=4)l.push((d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255);l.sort(function(a,b){return a-b;});
      return clamp((.62-(l[l.length*.92|0]-l[l.length*.08|0]))/.3)*.8;}catch(e){return 0;}
  }
  function bakeStep(bg,lv,into,map,step){
    var c=into&&into.width===bg.width&&into.height===bg.height?into:make(bg.width,bg.height),g=c.getContext('2d'),w=c.width,h=c.height;
    raw(1);g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingQuality='high';
    if(step===0){g.clearRect(0,0,w,h);g.drawImage(bg,0,0);}
    else if(step===1){if(SPREAD[lv][3]){g.globalCompositeOperation='saturation';g.globalAlpha=SPREAD[lv][3];g.fillStyle='#808080';g.fillRect(0,0,w,h);g.globalCompositeOperation='color';g.globalAlpha=PAPER_DYE;g.fillStyle=PARTS[st.part].c[0];g.fillRect(0,0,w,h);}} // 아직 물들지 않은 자리는 먹빛. 다만 종이 자체에 그곳의 색이 옅게 배어 있다(12-31 4차 심사: 색이 차기 전에는 어느 스테이지나 같은 베이지였다)
    else if(step===5){var dk=depth(c);if(dk>.04){g.globalCompositeOperation='overlay';g.globalAlpha=dk;g.drawImage(c,0,0);}}
    else if(map){ // 색만 입힌 뒤(밝기 그대로) 곱해서 고인 테를 남기고, 종이를 조금 밝혀 맑은 담채로. 탄은 더 또렷해진다
      if(step===2){g.globalCompositeOperation='color';g.globalAlpha=.8;g.drawImage(map,0,0,w,h);}
      else if(step===3){g.globalCompositeOperation='multiply';g.globalAlpha=lv===5?.4:.46;g.drawImage(map,0,0,w,h);}
      else{g.globalCompositeOperation='soft-light';g.globalAlpha=[0,.06,.12,.22,.3,.46][lv];g.fillStyle=lv===5?'#fff6dc':'#ffffff';g.fillRect(0,0,w,h);}
    }
    g.restore();raw(-1);return c;
  }
  /* 판 밖 여백과 판 끝에 스민 자락도 같은 색을 띤다. 색을 다 입힌 그림을 한 장 겹쳐 두고 진하기만 단계에 맞춘다(단계가 바뀔 때마다 다시 굽지 않는다) */
  var FLOOR_V=[0,.16,.36,.6,.85,1]; // 바닥값마다 피어 있는 꽃의 몫
  var DRY=36; // 맞은 뒤 먹만 남는 시간(틱)
  var RIM=[0,.12,.34,.62,1,1]; // 단계마다 판 밖이 물드는 만큼: 판 안보다 한 박자 늦게, 다 차면 끝까지
  function wash(g,x,y,w,h,x0,x1,part,much){ // 판 끝과 맞닿은 벽의 주색이 여백으로 옅게 이어진다. x0~x1 은 이 그림 안에서 판의 왼쪽·오른쪽 끝
    var P=PARTS[part],q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,P.c[0]);q.addColorStop(.3,P.l);q.addColorStop(.7,P.l);q.addColorStop(1,P.c[0]);
    g.fillStyle=q;g.globalCompositeOperation='color';g.globalAlpha=.5*(much||1);g.fillRect(x,y,w,h);g.globalCompositeOperation='multiply';g.globalAlpha=.16*(much||1);g.fillRect(x,y,w,h);g.globalAlpha=1;
  }
  function tintSeam(c,x,w,h,part){ // 판 끝 자락 한 장 → 색 입힌 사본(투명도는 그대로)
    var o=make(c.width,c.height),g=o.getContext('2d'),k=c.width/w;raw(1);g.drawImage(c,0,0);wash(g,0,0,c.width,c.height,-x*k,(W-x)*k,part);g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);raw(-1);return o;
  }
  var rim={el:null,cv:null,key:''};
  /* 가로 화면(PC)의 여백은 CSS 필터(대비 .36)를 거치므로 그 안에 물감을 얹으면 회색으로 죽었다(12-31 3차 심사). 여기서는 같은 흐림을 그림에 먼저 먹이고, 필터 밖의 겹에 색을 얹는다 */
  function margin(art,s,part,now){ // art: 여백에 깔린 먹그림. 화면이 돌아가거나 스테이지가 바뀔 때만 다시 그린다
    var bleed=document.getElementById('arcade-bleed');if(!bleed||!bleed.appendChild)return;var lv=s&&s.hue&&!st.wait?levelShown(s):0,vw=global.innerWidth,vh=global.innerHeight,key=art?[art.width,s.stageIndex,vw,vh].join():'';
    if(!rim.cv){rim.cv=document.createElement('canvas');rim.cv.id='arcade-hue-margin';rim.cv.setAttribute('aria-hidden','true');bleed.appendChild(rim.cv);}
    var wide=vw>=vh&&'filter' in rim.cv.getContext('2d'),home=wide?bleed.parentNode:bleed;if(rim.cv.parentNode!==home){rim.key='';if(wide){home.insertBefore(rim.cv,bleed.nextSibling);rim.cv.style.cssText='position:fixed;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);z-index:-1;pointer-events:none';rim.o=undefined;}else{home.appendChild(rim.cv);rim.cv.style.cssText='';rim.o=undefined;}}
    if(art&&key!==rim.key&&bleed.classList.contains('washed')){
      rim.key=key;var w=vw+48,h=vh+48,land=vw>=vh;rim.cv.width=Math.round(w*.5);rim.cv.height=Math.round(h*.5);var g=rim.cv.getContext('2d'),f=Math.max(w/art.width,h/art.height)*.5,px=land?.5:.5,py=land?.38:.5;
      raw(1);if(wide)g.filter='sepia(.16) contrast(.5) brightness(1.24) blur(1.2px)';g.drawImage(art,(rim.cv.width-art.width*f)*px,(rim.cv.height-art.height*f)*py,art.width*f,art.height*f);if(wide)g.filter='none';wash(g,0,0,rim.cv.width,rim.cv.height,0,rim.cv.width,part,wide?1.7:1);g.globalCompositeOperation='source-over';raw(-1);
    }
    var o=art&&rim.key===key?RIM[lv]:0;/* 판 안의 번짐과 같은 시계로 옅어지고 짙어진다(CSS 의 실제 시간으로 바꾸면 느려진 순간에 판 끝에서 색이 일직선으로 끊겼다, 12-31) */
    var dt=now-rim.t;rim.t=now;if(rim.o===undefined||!(dt>=0&&dt<.5))rim.o=o;else rim.o=rim.o<o?Math.min(o,rim.o+dt/.9):Math.max(o,rim.o-dt/.7);
    var q=RIM[lv];if(rim.s===undefined||!(dt>=0&&dt<.5))rim.s=q;else rim.s=rim.s<q?Math.min(q,rim.s+dt/.9):Math.max(q,rim.s-dt/.7);
    var css=Math.round(rim.o*100)/100;if(rim.css!==css||!rim.cv.style.opacity){rim.css=css;rim.cv.style.opacity=css;}
  }
  function strength(s){return s&&s.hue?rim.s!==undefined?rim.s:RIM[levelShown(s)]:0;}
  /* 가운데 길의 안개도 3단계부터 물든다. 앱이 한지빛 안개와 이 비율로 섞는다 */
  function mist(s,dt){var want=s&&s.hue&&ready()&&!st.wait?[0,0,.25,.8,1,1][levelShown(s)]:0;st.mist+=(want-st.mist)*Math.min(1,dt*3);return Math.abs(want-st.mist)<.02?st.mist=want:st.mist;}
  /* 그곳의 그늘색과 모서리에 걸리는 빛색(1-2 22차 심사 조명): 벽의 주색을 깊게, 길의 옅은 색에 주색을 조금 섞어. 부 번호로 된 표를 자리 번호로 읽어 보스 구름이 먼저 들른 차례대로 보라로 물들던 것을 여기서 바로잡는다 */
  function shadeColor(s,stages){return rgb(PARTS[partOf(s,stages)].c[0]).map(function(v){return Math.round(10+v*.3);}).join(',');}
  function glintColor(s,stages,lit){var P=PARTS[partOf(s,stages)],l=rgb(P.l),c=rgb(P.c[0]),t=lit?lit.split(','):[255,250,236];return l.map(function(v,i){return Math.min(255,Math.round(v*.52+c[i]*.06+t[i]*.44));}).join(',');}
  function mistColor(s,stages){var c=rgb(PARTS[partOf(s,stages)].l);return c.map(function(v,i){return Math.round(v*.62+[252,248,238][i]*.38);}).join(',');}
  /* 이야기의 색(12-31 심사: 절정인 보스전이 가장 회색이었다). 스친 만큼 차는 색(h.lv) 말고도, 판이 깊어질수록 앱이 정한 바닥값(st.floor)까지는 늘 물들어 있다. 그림만의 값이라 화력·점수·단추의 게이지는 그대로다 */
  function levelShown(s){var h=s.hue;return h.until&&s.tick<h.until||st.floor===5?5:h.lost>0&&s.tick-h.lost<DRY?0:Math.max(h.lv,st.floor);} // 맞으면 색이 한순간 다 빠졌다가, 남은 만큼만 영웅 자리에서 다시 번져 나온다
  function foe(s){var f=null,bd=1e9,i,m,d,p=s.player;if(s.stage==='card'&&s.boss&&s.boss.present&&s.boss.hp>0&&s.boss.y>0)return s.boss;for(i=0;i<s.mobs.length;i++){m=s.mobs[i];if(m.y<=0||m.hp<=0)continue;d=Math.abs(m.x-p.x)+Math.abs(m.y-p.y);if(d<bd){bd=d;f=m;}}return f;}
  /* 배경 한 장이 새로 왔거나(스테이지·그림 도착) 단계가 바뀌었는지 본다 */
  /* 격파의 색(1-1 9차 심사 "격파 뒤 색이 번지는 순간이 없다"). 색의 물결은 전부터 있었지만 보스가 쓰러지는 순간, 곧 판이 한지로 덮인 사이에 시작해 걷히고 나면 이미 다 물들어 있었다.
     종이 밑에서 세상을 먹빛으로 되돌려 두었다가, 마지막 먹 불꽃이 터지는 순간(WON_WAIT) 그 자리에서 색이 번져 나가고 지나간 자리의 꽃이 핀다 */
  var WON_WAIT=.9,WON_LAST=1.25;
  function front(w,now){var t=clamp((now-w.from)/w.last);return w.up?(w.won&&t<=0?0:40+780*Math.pow(t,w.big?.72:w.won?1.1:.86)):780*Math.pow(1-t,1.25);} // 번지는(빠지는) 물결의 반지름
  function sync(s,bg,tall,part,now,lite){
    var won=!lite&&st.stage===s.stageIndex&&st.floor===5&&s.boss&&s.boss.down&&levelShown(s)===5,fresh=won&&st.wonFor!==s.boss.down,going=won&&st.wave&&st.wave.won; // fresh: 만개 중에 쓰러뜨려 이미 다 물든 판도 먹빛에서 다시 번진다
    if(won&&st.src!==bg&&(going||fresh)){ // 쓰러지는 순간 배경 그림도 보스전 것에서 갈아 끼워진다: 물결은 이어 가고 바탕만 새 그림으로 굽는다
      st.src=bg;st.tall=tall;if(going){st.cur=bake(bg,5,st.cur);st.prev=bake(bg,0,st.prev);return;}
    }
    if(st.src!==bg||st.stage!==s.stageIndex){
      if(st.stage!==s.stageIndex){Object.keys(ahead.maps).forEach(function(k){if(parseInt(k,10)!==s.stageIndex)delete ahead.maps[k];});if(ahead.key&&parseInt(ahead.key,10)!==s.stageIndex){ahead.key='';ahead.job=null;}plant(s.stageIndex,part,tall);}
      st.stage=s.stageIndex;st.part=part;st.src=bg;st.tall=tall;st.curLv=levelShown(s);st.cur=bake(bg,st.curLv,st.cur);st.wave=null;return;
    }
    var lv=levelShown(s);if(lv===st.curLv&&!fresh)return;
    var old=st.wave;if(old&&old.up&&!old.big&&lv<st.curLv&&(now-old.from)/old.last<.5){var newer=st.cur;st.cur=st.prev;st.prev=newer;}
    var spare=st.prev;st.prev=st.cur;st.cur=bake(bg,lv,spare);
    var spent=st.curLv===5,at=won?s.boss.down:spent&&foe(s)||s.player;won=fresh;if(won){st.wonFor=s.boss.down;st.prev=bake(bg,0,st.prev);st.wonAt=now+WON_WAIT;st.wait=true;}st.wave={won:won,x:at.x,y:at.y,from:now+(won?WON_WAIT:lv===5?.12:0),last:won?WON_LAST:lv===5?.8:lv>st.curLv?1.15:spent?.8:.5,up:won||lv>st.curLv,big:lv===5&&!won,spent:spent&&!won};st.curLv=lv; // 만개가 끝날 때는 색이 꽃잎을 따라 적에게 빨려 들고, 맞았을 때는 영웅에게서 먹이 색을 빨아들인다
  }
  function blob(g,x,y,r,seed){ // 물이 번지는 가장자리: 일그러진 원
    var n=Math.min(200,72+r*.24)|0,i,a,q,px,py,cx,cy,x0,y0;g.beginPath();
    for(i=0;i<=n+1;i++){a=TAU*(i%n)/n;q=edgeAt(r,a,seed);cx=x+Math.cos(a)*q;cy=y+Math.sin(a)*q;if(i===1){x0=(px+cx)/2;y0=(py+cy)/2;g.moveTo(x0,y0);}else if(i>1)g.quadraticCurveTo(px,py,(px+cx)/2,(py+cy)/2);px=cx;py=cy;}g.closePath();
  }
  function edgeAt(r,a,seed){return r*(1+.075*Math.sin(a*3+seed)+.05*Math.sin(a*5+seed*2.3)+.028*Math.sin(a*11+seed*.7)+.014*Math.sin(a*23+seed*1.9));}
  /* 번지는 앞선: 선을 긋지 않고 물 자국을 이어 찍는다(고른 띠 세 겹은 등고선처럼 보였다, 12-30 2차 심사). 오를 때는 물감, 맞았을 때는 먹에 섞여 빠져나가는 물감 */
  function shore(g,w,r,t){
    var m=tinted(st.part),lap=TAU*r*1.05/(w.up?40:34),n=Math.max(8,Math.min(150,lap|0)),seed=w.from*9%6+1,i,a,q,x,y,z,v,k=w.up?(1-t)*.62:Math.min(1,r/130)*(.42+.3*t);if(k<=.02)return;
    g.save();g.globalCompositeOperation='multiply';
    for(i=0;i<n;i++){a=TAU*i/n;v=((i*7919+13)%97)/97;q=edgeAt(r,a,seed)*(1.02+.05*(v-.5));x=w.x+Math.cos(a)*q;y=w.y+Math.sin(a)*q;if(x<-60||x>W+60||y<-60||y>H+60)continue;
      z=(w.up?74:88)*(.62+.8*v);g.globalAlpha=k*(.45+.55*(((i*31+7)%53)/53));g.save();g.translate(x,y);g.rotate(a+v*6);g.scale(1,.8+.5*v);g.drawImage(m[(i%2?6:0)+i%6],-z*.5,-z*.5,z,z);g.restore();}
    g.restore();g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
  function ground(g,s,view){ // view:{background,tall,part,now,roll(img,tall)}
    if(!ready()||!view.background)return false;
    st.floor=view.floor|0;st.wait=st.wonAt>view.now&&st.wonAt-view.now<=WON_WAIT&&st.floor===5&&!view.lite;st.bank=view.bank;st.off=view.off===undefined?view.now*14:view.off;
    sync(s,view.background,view.tall,view.part,view.now,view.lite);
    var w=st.wave;if(w&&(view.lite||view.now-w.from>=w.last))w=st.wave=null; // 절전 그래픽: 번지는 물결 없이 바로 갈아 끼운다(덧그리기 0번)
    if(!w){if(view.idle)prepare(view);view.roll(st.cur,view.tall);return true;}
    var t=clamp((view.now-w.from)/w.last),r=front(w,view.now),under=w.up?st.prev:st.cur,over=w.up?st.cur:st.prev;
    view.roll(under,view.tall);raw(1);
    for(var k=0;k<2;k++){g.save();blob(g,w.x,w.y,Math.max(1,r*(k?1:1.07)),w.from*9%6+1);g.clip();g.globalAlpha=(k?1:.45)*(w.up?1:clamp(r/300));view.roll(over,view.tall);g.restore();} // 빠질 때는 줄면서 옅어진다: 끝에 또렷한 동그라미가 남지 않게(12-31)
    if(!w.big&&!w.spent&&r>42)shore(g,w,r,t); // 만개의 물결은 꽃보다 앞서지 않게 테를 두르지 않는다
    raw(-1);return true;
  }

  /* 판 위아래로 이어 그리는 자리(휴대폰). ground 가 방금 정한 상태로 그림만 놓는다. 셈을 밀거나 미리 굽지 않는다 */
  function groundOn(g,view){
    if(!ready()||!st.cur)return false;var w=st.wave;if(!w){view.roll(st.cur,view.tall);return true;}
    var r=front(w,view.now);view.roll(w.up?st.prev:st.cur,view.tall);
    g.save();blob(g,w.x,w.y,Math.max(1,r),w.from*9%6+1);g.clip();g.globalAlpha=w.up?1:clamp(r/300);view.roll(w.up?st.cur:st.prev,view.tall);g.restore();return true;
  }
  /* 멈춤 단추와 하트가 있는 줄을 지나는 꽃은 옅어진다: 꽃잎이 목숨 숫자 뒤에 겹쳐 글이 묻혔다(1-1 6차 심사). 그 줄의 자리는 앱이 준다 */
  function keepClear(mid,half){st.clear=half>0?[mid,half]:null;}
  function shy(y,z){var c=st.clear;if(!c)return 1;var k=clamp((Math.abs(y-c[0])-c[1]-z*.34)/30);return .1+.9*k*k*(3-2*k);}
  function lamp(v){st.lamp=v;} // 어두운 스테이지에서는 꽃도 어둠에 잠긴다(만개 중에는 그대로 밝다)
  /* 꽃은 가지에서 핀다(21차 심사 미술: 줄기 없이 벽에 붙은 스티커 같았다). 무더기마다 벽을 타고 내려오는 먹 가지 한 줄기를 한 번 굽고, 송이마다 잔가지가 나간다. 꽃보다 한 박 먼저 자란다 */
  function limb(c,p,w0,w1,r){ // p: 이어진 점들. 굵기는 뿌리에서 끝으로 가늘어지고 마디에서 조금 부푼다
    var n=p.length-1,i,k,t,a,b,x,y,w;c.beginPath();
    for(i=0;i<n;i++){a=p[i];b=p[i+1];var z=p[i-1]||a,q=p[i+2]||b,m=Math.max(4,Math.hypot(b[0]-a[0],b[1]-a[1])/1.1|0);
      for(k=0;k<m;k++){t=k/m;var f=function(j){return .5*(2*a[j]+(b[j]-z[j])*t+(2*z[j]-5*a[j]+4*b[j]-q[j])*t*t+(3*a[j]-z[j]-3*b[j]+q[j])*t*t*t);};
        x=f(0);y=f(1);w=(w0+(w1-w0)*(i+t)/n)*(.82+.36*r())*(i&&t<.12?1.28:1);c.moveTo(x+w,y);c.arc(x+(r()-.5)*.7,y,Math.max(.4,w),0,TAU);}}
    c.fill();
  }
  function growTwig(q,tall){
    var P=tall*2,l=q.l,y0=l[0].y,r=seeded(q.seed),pts=l.map(function(f){var d=f.y-y0;if(d>tall)d-=P;if(d<-tall)d+=P;return {x:q.side?W-f.x:f.x,y:d,z:f.z};}).sort(function(a,b){return a.y-b.y;}); // 벽에서 잰 자리
    var top=pts[0].y-46,end=pts[pts.length-1].y+12,K=2,c=make(92*K,Math.ceil(end-top+12)*K),g=c.getContext('2d'),main=[[-12,top+4]],i,y;
    raw(1);g.scale(K,K);g.translate(14,-top);g.fillStyle='#231d22';
    for(y=top+26,i=0;y<end-16;y+=26+r()*14,i++)main.push([(i%2?3:11)+r()*5,y]);main.push([8+r()*6,end]);limb(g,main,3.5,1,r);
    pts.forEach(function(p){ // 잔가지: 꽃보다 조금 위의 줄기에서 나와 꽃 밑으로 든다
      var from=main[0],k;for(k=0;k<main.length;k++)if(main[k][1]<p.y-8)from=main[k];if(Math.hypot(p.x-from[0],p.y-from[1])<12)return;
      var mx=from[0]+(p.x-from[0])*.55,my=from[1]+(p.y-from[1])*.3-5;limb(g,[from,[mx,my],[p.x,p.y]],1.9,.9,r);
      if(r()<.7){var a=(r()-.7)*1.6,d=9+r()*9;limb(g,[[mx,my],[mx+Math.cos(a)*d*.5,my+Math.sin(a)*d*.5-1],[mx+Math.cos(a)*d,my+Math.sin(a)*d]],1.2,.5,r);g.beginPath();g.arc(mx+Math.cos(a)*d,my+Math.sin(a)*d,1.9,0,TAU);g.fill();} // 아직 맺힌 눈
    });
    g.globalCompositeOperation='destination-out';for(i=0;i<70;i++){g.globalAlpha=.25+.5*r();g.beginPath();g.ellipse(-12+r()*70,top+(end-top)*r(),.5+r()*.7,2+r()*4,(r()-.5)*.8,0,TAU);g.fill();} // 마른 붓결
    raw(-1);q.cv=c;q.y=y0;q.top=top;q.h=c.height/K;
  }
  function twigs(g,y0,y1,open){
    var l=st.twigs,P=st.tall*2,off=st.off%P,i,j,k,q,y,o;if(!l)return;
    for(i=0;i<l.length;i++){q=l[i];for(o=0,j=0;j<q.l.length;j++)o=Math.max(o,q.l[j].o);if(o<=.02)continue;if(!q.cv)growTwig(q,st.tall);
      var grow=Math.min(1,o*1.7);for(k=0;k<2;k++){y=(q.y+off)%P-60-k*P+q.top;if(y>y1||y+q.h*grow<y0)continue;
        g.globalAlpha=.86*(open?1:st.lamp)*(1-.94*(st.bank?st.bank[q.side]:0))*shy(y+q.h*.5,q.h*1.3);g.save();if(q.side){g.translate(W,0);g.scale(-1,1);}g.drawImage(q.cv,0,0,q.cv.width,Math.max(1,q.cv.height*grow),-14,y,q.cv.width/2,q.h*grow);g.restore();}}
    g.globalAlpha=1;
  }
  function flowersOn(g,now,y0,y1){ // 판 끝에 걸친 꽃송이가 잘리지 않게 같은 꽃을 이어 그린다
    if(!ready()||!st.cur||!st.tall)return;var open=st.bloom>0||st.floor===5,P=st.tall*2,off=st.off%P,l=st.flowers,i,q,f,y,fr,z;twigs(g,y0,y1,open);
    for(i=0;i<l.length;i++){f=l[i];if(f.o<=0)continue;for(q=0;q<2;q++){y=(f.y+off)%P-60-q*P;z=f.z*(.62+.38*f.o)*(open?1.08:1);if(y<y0-z*.64||y>y1+z*.64)continue;
      fr=Math.min(FRAMES-1,Math.floor(f.o*(FRAMES-.01)));g.globalAlpha=Math.min(1,f.o*2.4)*.96*(open?1:st.lamp)*f.far*(1-.94*(st.bank?st.bank[f.side]:0))*shy(y,z);g.save();g.translate(f.x,y);g.rotate(f.rot+Math.sin(now*.9+f.ph)*.05);if(f.flip)g.scale(-1,1);g.drawImage(img.flowers,(f.pose*FRAMES+fr)*CELL,f.k*CELL,CELL,CELL,-z*.64,-z*.64,z*1.28,z*1.28);g.restore();}}
    g.globalAlpha=1;
  }

  /* ── 길가의 꽃: 배경과 함께 흘러내린다. 큰 송이 하나에 중간·작은 송이가 붙은 무더기로 핀다. 옆모습은 줄기가 벽 쪽을 향한다 ── */
  var POSES=3;
  function plant(index,part,tall){
    var r=seeded(index*17+3),list=st.flowers=[],P=PARTS[part],groups=9,g,i=0,total=0;st.twigs=[];
    function put(side,x,y,z,pose,k,far,bonus){
      var out=side?-1:1,rot=pose===2?out*(.75+r()*.75):pose===1?out*(.1+r()*.6)-(r()<.3?.5:0):r()*TAU; // 옆모습: 고개가 길 쪽으로 기운다(줄기는 벽 쪽)
      list.push({g:g,side:side,x:side?W-x:x,y:((y%(tall*2))+tall*2)%(tall*2),z:z,n:i++,bonus:bonus,k:k,pose:pose,rot:rot,flip:r()<.5,o:0,ph:r()*TAU,far:far});
    }
    /* 피는 버릇은 스테이지마다 다르다(1-3, 28차 심사 공간 "꽃이 어디나 같다"): 0 무더기, 1 한쪽 벽으로 기운 무더기, 2 벽을 타고 내리는 잔꽃 넝쿨, 3 크게 홀로 핀 송이와 봉오리 */
    var habit=index%4,lean=(index>>2)&1,big=habit===3?1.24:habit===2?.66:1,small=habit===3?.66:habit===2?1.08:1,tight=habit===2?.5:1,sides=[];
    for(g=0;g<groups;g++){
      var side=habit===1?(g%4===3?1-lean:lean):g%2,y=(g*.618034%1)*tall*2+r()*40,lush=g%3!==2;sides[g]=side;
      put(side,-2+r()*14,y,(lush?64+r()*18:46+r()*10)*big,r()<.5?0:1,P.k,1,false);
      put(side,(18+r()*16)*tight,y+(r()<.5?-1:1)*(34+r()*12)*(habit===3?1.2:1),(34+r()*9)*small,2,P.k,1,false);
      if(lush)put(side,2+r()*10,y+54+r()*22,(40+r()*10)*small,1,r()<.6?P.m:P.k,.92,false);
      put(side,(36+r()*16)*tight,y-6+r()*30+(habit===2?74:0),(23+r()*7)*(habit===2?1.25:1),2,r()<.3?P.m:P.k,.78,g%2===0);
      put(side,(26+r()*20)*tight,y-58-r()*20,20+r()*8,r()<.5?0:2,P.m,.62,true);
    }
    for(g=0;g<groups;g++)st.twigs.push({side:sides[g],seed:index*31+g*7+1,l:list.filter(function(f){return f.g===g;}),cv:null});list.forEach(function(f){if(!f.bonus)total++;});var seen=0;list.forEach(function(f){f.th=f.bonus?1.01:.05+.93*((seen++*7)%total)/total;});
    list.sort(function(a,b){return b.z-a.z;}); // 큰 송이가 먼저, 작은 송이가 앞에
  }
  function shed(x,y,k,n,burst){ // 떨어지는 꽃잎(그림만)
    for(var i=0;i<n&&st.loose.length<(burst?110:64);i++){var a=Math.random()*TAU,v=burst?60+Math.random()*150:10+Math.random()*26;
      st.loose.push({x:x+(Math.random()-.5)*14,y:y+(Math.random()-.5)*14,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(burst?20:0),k:k,r:Math.random()*TAU,w:(Math.random()-.5)*5,f:Math.random()*6,z:10+Math.random()*9,t:0,life:1.5+Math.random()*1.6});}
  }
  function flowers(g,s,now,dt,lite){
    var w=st.wave&&st.wave.won?st.wave:null,edge=w?front(w,now):0,open=!w&&(st.bloom>0||st.floor===5),dry=levelShown(s)===0&&s.hue.lv>0,v=dry||w?0:Math.max(s.hue.v/100,FLOOR_V[st.floor]),tall=st.tall,P=tall*2,off=st.off%P,list=st.flowers,sheet=img.flowers,i;if(!lite)twigs(g,-60,H+60,open);
    for(i=0;i<list.length;i++){
      var f=list[i],was=f.o,want=w?(Math.hypot(f.x-w.x,(f.y+off)%P-60-w.y)<edge?1:0):open||v>=f.th?1:0;
      f.o+=(want-f.o)*Math.min(1,dt*(want?open||w?9:4.2:dry||w?8:5));if(want&&f.o>.985)f.o=1;if(!want&&f.o<.015)f.o=0;
      var y=(f.y+off)%P-60;if(f.o<=0||y>H+50)continue;
      if(!want&&!w&&was>.62&&f.o<=.62&&y>-20)shed(f.x,y,f.k,lite?1:f.z>50?6:3);
      if(want&&was<.5&&f.o>=.5&&y>0&&!lite)shed(f.x,y,f.k,1);
      var fr=Math.min(FRAMES-1,Math.floor(f.o*(FRAMES-.01))),pop=want&&f.o<1?1+.12*Math.sin(Math.PI*f.o):1,z=f.z*(.62+.38*f.o)*pop*(open?1.08:1);
      g.globalAlpha=Math.min(1,f.o*2.4)*.96*(open?1:st.lamp)*f.far*(1-.94*(st.bank?st.bank[f.side]:0))*shy(y,z);g.save();g.translate(f.x,y);g.rotate(f.rot+Math.sin(now*.9+f.ph)*.05);if(f.flip)g.scale(-1,1);g.drawImage(sheet,(f.pose*FRAMES+fr)*CELL,f.k*CELL,CELL,CELL,-z*.64,-z*.64,z*1.28,z*1.28);g.restore();
    }
    g.globalAlpha=1;
  }
  function petalAt(g,k,f,x,y,rot,z,a,rim){g.globalAlpha=a;g.save();g.translate(x,y);g.rotate(rot);g.drawImage(rim&&img.rimmed||img.petals,(((f|0)%6+6)%6)*PET,k*PET,PET,PET,-z*.5,-z*.5,z,z);g.restore();}
  function fall(g,now,dt){
    var l=st.loose,n=0;for(var i=0;i<l.length;i++){var q=l[i];q.t+=dt;if(q.t>q.life||q.y>H+20)continue;var d=Math.pow(.18,dt);q.vx*=d;q.vy=q.vy*d+(34+Math.sin(now*3+q.f)*8)*dt*1.9;q.x+=(q.vx+Math.sin(now*2.2+q.f*2)*16)*dt;q.y+=q.vy*dt+14*dt;q.r+=q.w*dt;
      petalAt(g,q.k,q.f+q.t*7,q.x,q.y,q.r,q.z,.9*clamp((q.life-q.t)*2.2));l[n++]=q;}
    l.length=n;g.globalAlpha=1;
  }

  /* ── 물감 자국 ── */
  function tinted(part){
    if(st.marksPart===part&&st.marks.length)return st.marks;st.marksPart=part;st.marks=[];
    PARTS[part].c.concat(PARTS[part].l).forEach(function(col){for(var i=0;i<6;i++){var c=make(96,96),g=c.getContext('2d');raw(1);g.drawImage(img.dabs,i*CELL,0,CELL,CELL,0,0,96,96);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,96,96);raw(-1);st.marks.push(c);}});
    return st.marks;
  }
  function drop(x,y,z,strong){var l=st.dabs;if(l.length>=30)l.shift();l.push({x:x,y:y,z:z,i:(st.rush++*5)%18,r:Math.random()*TAU,t:0,a:strong});}
  function dabs(g,dt){
    var l=st.dabs,n=0,m=tinted(st.part);g.globalCompositeOperation='multiply';
    for(var i=0;i<l.length;i++){var d=l[i];d.t+=dt;if(d.t>1.9)continue;d.y+=14*dt;var z=d.z*(.35+.65*ease(d.t/.35)),a=d.a*(d.t<.12?d.t/.12:1)*clamp((1.9-d.t)/1.2);
      g.globalAlpha=a;g.save();g.translate(d.x,d.y);g.rotate(d.r);g.drawImage(m[d.i],-z*.5,-z*.5,z,z);g.restore();l[n++]=d;}
    l.length=n;g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }

  function faceAt(g,k,x,y,rot,size,a){ // 가지 없는 활짝 핀 꽃. size 는 꽃 지름. 작게 쓸 때는 미리 줄여 둔 그림을 쓴다(큰 그림을 바로 줄이면 자글거린다)
    var small=size<=44,src=img.bloom,sx=(k%4)*288,sy=(k>>2)*288,z=288;
    if(small){st.faces=st.faces||[];src=st.faces[k];if(!src){src=st.faces[k]=make(96,96);var q=src.getContext('2d');raw(1);q.imageSmoothingQuality='high';q.drawImage(img.bloom,sx,sy,288,288,0,0,96,96);raw(-1);}sx=sy=0;z=96;}
    else{st.bigs=st.bigs||[];src=st.bigs[k];if(!src){src=st.bigs[k]=make(288,288);var b=src.getContext('2d');raw(1);b.shadowColor='rgba(255,251,240,.95)';b.shadowBlur=11;b.drawImage(img.bloom,sx,sy,288,288,0,0,288,288);b.drawImage(img.bloom,sx,sy,288,288,0,0,288,288);b.shadowBlur=0;b.shadowColor='transparent';b.drawImage(img.bloom,sx,sy,288,288,0,0,288,288);raw(-1);}sx=sy=0;} // 한지빛 테: 꽃과 바탕이 같은 색인 부에서도 범위가 읽힌다
    var h=size*.66;g.globalAlpha=a;g.save();g.translate(x,y);g.rotate(rot);g.drawImage(src,sx,sy,z,z,-h,-h,h*2,h*2);g.restore();
  }
  /* ── 꽃 도장: 탄이 꽃으로 바뀐 자리, 꽃잎이 적을 때린 자리에 작은 꽃이 톡 피었다 진다 ── */
  function pop(x,y,z,life,k){var l=st.pops;if(l.length>=30)l.shift();l.push({x:x,y:y,z:z,k:k,t:0,life:life,r:Math.random()*TAU});}
  function pops(g,dt){
    var l=st.pops,n=0;for(var i=0;i<l.length;i++){var q=l[i];q.t+=dt;if(q.t>q.life)continue;var u=q.t/q.life,o=ease(u*2.6),z=q.z*(.4+.72*o-.12*clamp(u*3-1));
      faceAt(g,q.k,q.x,q.y,q.r+u*.7,z,clamp((1-u)*2.4));l[n++]=q;}
    l.length=n;g.globalAlpha=1;
  }
  /* 만개가 끝나면 발밑의 꽃이 흩어지며 남은 꽃잎이 한꺼번에 적에게 몰려간다(그림만, 피해는 엔진의 꽃잎이 준다) */
  function rushOut(s){
    var p=s.player,k=PARTS[st.part].k,f=foe(s),x=f?f.x:p.x,y=f?f.y:-40,i;
    for(i=0;i<22;i++){var a=Math.random()*TAU,d=st.aura*(.2+.85*Math.sqrt(Math.random())),o=.5+Math.random();
      st.rush2.push({x0:p.x+Math.cos(a)*d,y0:p.y+Math.sin(a)*d,x1:x+(Math.random()-.5)*44,y1:y+(Math.random()-.5)*34,bx:Math.cos(a)*100*o,by:(Math.sin(a)*60+24)*o,t:i<9?0:-Math.random()*.22,last:.42+Math.random()*.2,hit:!!f,k:k,z:18+Math.random()*13,f:(Math.random()*3)|0});}
  }
  function rushing(g,dt){
    var l=st.rush2,n=0;for(var i=0;i<l.length;i++){var q=l[i];q.t+=dt;if(q.t<0){l[n++]=q;continue;}var u=q.t/q.last;if(u>=1){if(q.hit&&i%2===0)pop(q.x1,q.y1,46,.5,q.k);continue;}var e=u*u*(1.6-.6*u),b=Math.sin(Math.PI*u),x=q.x0+(q.x1-q.x0)*e+q.bx*b*.6,y=q.y0+(q.y1-q.y0)*e+q.by*b*.6,a=Math.atan2(q.y1-y,q.x1-x);
      petalAt(g,q.k,q.f,x-Math.cos(a)*9,y-Math.sin(a)*9,a,q.z*.8,.4);petalAt(g,q.k,q.f,x,y,a,q.z,1,true);l[n++]=q;}
    l.length=n;g.globalAlpha=1;
  }
  /* 만개를 누른 순간 판 전체를 한 박자 누른다. 앱이 판 밖 여백도 같은 만큼 누른다(HeroFx.hush 와 같은 약속) */
  function hush(now){var a=now-st.from;return st.bloom&&a>=0&&a<.34?.26*Math.min(1,a/.04)*clamp((.34-a)/.16):0;}
  /* 만개를 누른 순간의 어둠과 터지는 종이빛. 휴대폰에서는 앱이 판 위아래 여백에도 같은 것을 얹는다: 판에만 그리면 판 끝에 가로줄이 선다(1-1 9차 심사) */
  function flare(g,s,now){
    if(!st.bloom)return;var dark=hush(now),lit=now-st.from;if(dark>0){g.globalAlpha=dark;g.fillStyle='#1e1a18';g.fillRect(-12,-90,W+24,H+180);g.globalAlpha=1;}
    if(lit<.34){var lr=70+230*ease(lit/.2),lg=g.createRadialGradient(s.player.x,s.player.y,8,s.player.x,s.player.y,lr),la=.86*clamp(lit/.03)*clamp((.34-lit)/.2);lg.addColorStop(0,'rgba(255,251,238,'+la+')');lg.addColorStop(.62,'rgba(255,250,234,'+la*.72+')');lg.addColorStop(1,'rgba(255,250,234,0)');g.fillStyle=lg;g.fillRect(s.player.x-lr,s.player.y-lr,lr*2,lr*2);} // 터지는 순간의 종이빛: 꽃보다 먼저 퍼져 보라 꽃도 묻히지 않는다
  }
  /* 영웅·몹보다 아래: 꽃, 자국, 발밑 물감 */
  function under(g,s,now,dt,lite){
    if(!ready()||!st.cur)return;var h=s.hue,on=h.until&&s.tick<h.until,i;if(on&&!st.bloom)st.from=now;st.bloom=on?1:0;
    raw(1);
    flowers(g,s,now,dt,lite);
    dabs(g,dt);
    flare(g,s,now);
    var p=s.player,z=on?st.aura*3.1+10*Math.sin(now*6):18+34*h.v/100,m=tinted(st.part);
    if((h.v>8||on)&&s.stage!=='lost'){g.globalCompositeOperation='multiply';for(i=0;i<(on?3:1);i++){g.globalAlpha=on?.34:.20+.22*h.v/100;g.save();g.translate(p.x,p.y+(on?0:12));g.rotate(now*(i%2?-.5:.4)+i*2);var q=z*(1-.22*i);g.drawImage(m[i*6+(on?1:3)],-q*.5,-q*.5,q,q);g.restore();}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    if(on&&dt>0&&!lite){st.gust=(st.gust||0)+dt*22;while(st.gust>1){st.gust--;if(st.loose.length<90){var gx=Math.random()*(W+60)-30;st.loose.push({x:gx,y:-14,vx:(Math.random()-.5)*60,vy:120+Math.random()*170,k:Math.random()<.75?PARTS[st.part].k:PARTS[st.part].m,r:Math.random()*TAU,w:(Math.random()-.5)*7,f:Math.random()*6,z:9+Math.random()*11,t:0,life:3.4});}}}
    var openFoot=h.ready||on&&h.until-s.tick>6;st.readyPulse+=((openFoot?1:0)-st.readyPulse)*Math.min(1,dt*(openFoot?5:9));if(h.lost!==st.lostAt){if(on&&h.lost>st.lostAt)st.crush=1;st.lostAt=h.lost;}st.crush=Math.max(0,st.crush-dt*2.2);st.wide+=((on?1:0)-st.wide)*Math.min(1,dt*9); // 다 찼다: 영웅 발밑에 큰 꽃이 핀다(단추가 없는 PC 에서도 보인다)
    if(st.readyPulse>.04){ // 만개 중에는 꽃 크기가 곧 탄이 꽃잎으로 바뀌는 범위다. 누른 순간에는 더 크고 짙게 터졌다가 제 크기로 가라앉는다
      var o=st.readyPulse,age=on?now-st.from:9,snap=on&&age<1?Math.exp(-age*5.2):0,burst=on&&age<.16?clamp(age/.16):1,fz=(84+(st.aura*2.62-84)*st.wide+5*Math.sin(now*4.4))*o*(1+.62*snap*burst)*(1-.42*Math.sin(Math.PI*.5*st.crush));st.aura+=((h.aura||56)-st.aura)*Math.min(1,dt*6);
      var F=st.foot||(st.foot={});F.at=now;F.x=p.x;F.y=p.y+6;F.r=now*(.4+.8*st.wide)+2.2*(1-snap)*st.wide;F.z=fz*(.35+.65*o*burst);F.a=(.96-.12*st.wide*(1-snap))*Math.min(1,o*1.6);if(on&&h.until-s.tick<72)F.a*=.72+.28*Math.cos((h.until-s.tick)*.44); // 끝나기 1.2초 전부터 꽃이 가물거려 곧 닫힌다고 알린다
      faceAt(g,PARTS[st.part].k,F.x,F.y,F.r,F.z,F.a);g.globalAlpha=1;}
    fall(g,now,dt);
    raw(-1);
  }
  /* 붉은 예고는 땅의 얼룩이라 꽃 위에 칠해진다 → 꽃을 한 번 더 얹어 제 색을 지킨다. 예고는 꽃잎 사이로 옅게 비쳐 위험은 그대로 읽힌다(12-30 2차 심사) */
  function foot(g,s,now){var F=st.foot;if(!F||F.at!==now||!ready())return;raw(1);faceAt(g,PARTS[st.part].k,F.x,F.y,F.r,F.z,F.a*.46);g.globalAlpha=1;raw(-1);}
  /* 만개가 삼키지 못하는 공격(광선·큰 먹 공격)이 꽃에 닿은 자리는 먹으로 타들어 간다: 여기는 안 막힌다는 표시. 자리 스물넷을 여섯씩 돌아가며 살핀다 */
  function beam(s,x,y){for(var i=0;i<s.lasers.length;i++){var l=s.lasers[i];if(l.age<l.warn||l.age>=l.warn+l.active)continue;var c=Math.cos(l.angle),q=Math.sin(l.angle),dx=x-l.x,dy=y-l.y;if((l.full||dx*c+dy*q>-4)&&Math.abs(dy*c-dx*q)<l.width*.5+2)return true;}return false;}
  function scorch(g,s,now,dt){
    var l=st.burns,n=0,i,q,p=s.player,big=global.HapilPhase2Native,m=st.ink;
    if(st.bloom&&dt>0)for(i=0;i<6;i++){var k=st.probe=((st.probe||0)+7)%24,a=TAU*(k%12)/12+(k>11?.26:0),r=st.aura*(k>11?.5:.95),x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
      if(x<0||x>W||y<0||y>H||l.length>=16||!(beam(s,x,y)||big&&big.touch&&big.touch(s,x,y)))continue;l.push({x:x-p.x,y:y-p.y,r:k,z:58+k%5*8,t:0});if(k%3===0)shed(x,y,PARTS[st.part].k,2,true);}
    if(!l.length)return;if(!m){m=st.ink=[];for(i=0;i<6;i++){var c=make(96,96),d=c.getContext('2d');raw(1);d.drawImage(img.dabs,i*CELL,0,CELL,CELL,0,0,96,96);d.globalCompositeOperation='source-in';d.fillStyle='#1e1a18';d.fillRect(0,0,96,96);raw(-1);m.push(c);}}
    for(i=0;i<l.length;i++){q=l[i];q.t+=dt;if(q.t>.55||!st.bloom)continue;var z=q.z*(.5+.6*ease(q.t/.16));g.globalAlpha=.9*clamp((.55-q.t)/.3);g.save();g.translate(p.x+q.x,p.y+q.y);g.rotate(q.r);g.drawImage(m[q.r%6],-z*.5,-z*.5,z,z);g.drawImage(m[(q.r+2)%6],-z*.36,-z*.36,z*.72,z*.72);g.restore();l[n++]=q;}
    l.length=n;g.globalAlpha=1;
  }
  /* 영웅 탄에 실리는 꽃잎. 색이 짙을수록 크고 많다 */
  function shots(g,s,now){
    if(!ready()||!st.cur)return;var on=st.bloom,lv=on?5:s.hue.lv;if(lv<1)return;var k=PARTS[st.part].k,z=[0,9,10,12,13,16][lv],skip=lv<3?3:2,a=[0,.6,.68,.76,.84,.95][lv];
    raw(1);for(var i=0;i<s.sn;i+=skip){var y=s.sy[i];if(y<-20)continue;var vx=s.svx?s.svx[i]:0,small=s.shoming&&s.shoming[i]?.72:1;petalAt(g,k,(i%4===3)?2:0,s.sx[i],y+4,-Math.PI/2+Math.atan2(vx,15),z*small,a*(y<90?.5+.5*Math.max(0,y)/90:1));}
    g.globalAlpha=1;raw(-1);
  }
  /* 몹·영웅 위, 적 탄 아래: 날아가는 꽃잎과 만개 소용돌이 */
  function mid(g,s,now,dt,lite){
    if(!ready()||!st.cur)return;var h=s.hue,l=h.petals,k=PARTS[st.part].k,m=PARTS[st.part].m,i,q,p=s.player;raw(1);
    for(i=0;i<l.length;i++){q=l[i];var z=q.big?31:22,kk=q.k===3?m:k;
      if(!lite)for(var e=l.length>90?1:2;e>0;e--)petalAt(g,kk,q.age*.3+q.k-e,q.x-Math.cos(q.a)*q.v*1.9*e,q.y-Math.sin(q.a)*q.v*1.9*e,q.a,z*(1-.2*e),.42/e);
      petalAt(g,kk,q.age*.3+q.k,q.x,q.y,q.a,z,1,true);}
    scorch(g,s,now,dt);pops(g,dt);rushing(g,dt);
    if(st.bloom){
      var left=(h.until-s.tick)/60,age=(s.tick-h.from)/60,n=lite?7:15,fade=clamp(left/1.4);
      for(i=0;i<n;i++){if(i/n>.25+.75*fade)continue;var arm=i%3,back=Math.floor(i/3)/(n/3),a=now*5.2+arm*TAU/3-back*1.5,r=(30+arm*7+back*10+4*Math.sin(now*7+i))*st.aura/56;petalAt(g,arm===2?m:k,now*12+i,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.92,a+Math.PI/2+.4,19-back*6,(1-back*.55)*(.55+.45*fade));}
      if(age<.55){ // 첫 터짐: 탄이 꽃으로 바뀌는 끝자락(175px)까지 꽃잎이 한 겹 밀려 나가 잠깐 머문다. 판정이 넓어지는 0.37초와 같은 빠르기
        var o=Math.sin(Math.PI*.5*clamp(age/.366)),gone=clamp((age-.3)/.25),cnt=lite?16:40;for(i=0;i<cnt;i++){var b=TAU*i/cnt+.12*(i%3),rr=24+(145-(i%3)*15)*o;petalAt(g,i%4===3?m:k,i%3,p.x+Math.cos(b)*rr,p.y+Math.sin(b)*rr,b+.25*(i%2?1:-1),(i%3?20:27)*(.7+.3*o),1-gone,true);}}
    }
    g.globalAlpha=1;raw(-1);
  }
  /* 꽃송이 수: 만개 동안 바꾼 탄을 영웅 어깨에 센다. 글 대신 꽃 한 송이와 숫자라 모든 언어에서 같다 */
  function count(g,s,now,dt,font){
    st.clock=now;    if(!ready()||!st.cur)return;var h=s.hue;if(st.bloom&&h.turned>st.base){var c=h.turned-st.base;if(c!==st.count){st.count=c;st.countPunch=1;st.countUntil=now+1.3;}}
    if(now>st.countUntil||!st.count)return;st.countPunch=Math.max(0,st.countPunch-dt*(st.bloom?6:4));
    var p=s.player,side=p.x>W-84?-1:1,x=p.x+side*40,y=Math.max(70,p.y-34),a=clamp((st.countUntil-now)*2.5),z=(15+Math.min(11,st.count*.12))*(1+.22*st.countPunch)*(st.bloom?1:1.3);
    raw(1);g.save();g.globalAlpha=a;g.font='900 '+z.toFixed(1)+'px '+font;g.textAlign=side>0?'left':'right';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='rgba(247,240,224,.96)';g.fillStyle='#2a2422';
    var icon=z*1.5;faceAt(g,PARTS[st.part].k,x-side*icon*.12,y,0,icon*.86,a);g.globalAlpha=a;x+=side*icon*.42;g.strokeText(String(st.count),x,y);g.fillText(String(st.count),x,y);g.restore();raw(-1);
  }
  /* 엔진이 이번 틱에 남긴 스침·꽃잎 자리를 화면 자국으로 옮긴다(그리기 전용) */
  function tick(s){
    var h=s.hue,i,q;if(!ready())return;
    var turned=h.turned-(st.turned||0),none=0;st.turned=h.turned;if(st.bloom&&turned>0&&turned<200)for(i=h.petals.length-1;i>=0&&i>=h.petals.length-turned*2&&i>h.petals.length-16;i-=2){q=h.petals[i];if(q.age<2)pop(q.x,q.y,q.big?40:24,.42,PARTS[st.part].k);}
    for(i=0;i<h.sparks.length;i++){q=h.sparks[i];if(q.k||(i&1)===0)drop(q.x,q.y,q.k===2?64:q.k?46:28,q.k?.62:.42);}
    for(i=0;i<h.hits.length;i++){q=h.hits[i];if(i%3===0)drop(q.x,q.y,q.big?46:30,.26);if(i%3===0)shed(q.x,q.y,PARTS[st.part].k,1,true);if(i%2===0&&st.pops.length<18)pop(q.x+(Math.random()-.5)*16,q.y+(Math.random()-.5)*12,q.big?46:33,.38,PARTS[st.part].k);}
  }
  function onEvent(e,s){
    if(e==='hueBloom'){st.base=s.hue.turned;st.count=0;st.countUntil=0;for(var i=0;i<4;i++)shed(s.player.x,s.player.y,PARTS[st.part].k,5,true);}
    else if(e==='hueShield')shed(s.player.x,s.player.y,PARTS[st.part].k,14,true);
    else if(e==='hueEnd'){shed(s.player.x,s.player.y,PARTS[st.part].k,26,true);rushOut(s);st.countPunch=2.2;st.countUntil=Math.max(st.countUntil,st.clock+1.5);}
  }
  /* 한 폭의 그림(src/arcade-scroll-v43.js)이 쓰는 붓: 그 부의 꽃·꽃잎·먹 튐을 제 크기 그대로 찍는다 */
  function easel(part){var P=PARTS[part];return {
    flower:function(g,x,y,rot,z,a,tilt){var h=z*.66;g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(rot);if(tilt)g.scale(1,tilt);g.rotate(rot*3);g.drawImage(img.bloom,(P.k%4)*288,(P.k>>2)*288,288,288,-h,-h,h*2,h*2);g.restore();}, // 전투용 흰 테 없이, 비스듬히도 핀다
    side:function(g,x,y,rot,z,step){var c=5+Math.max(0,Math.min(FRAMES-1,step));g.save();g.translate(x,y);g.rotate(rot);g.drawImage(img.flowers,c*CELL,P.k*CELL,CELL,CELL,-z*.5,-z*.5,z,z);g.restore();},
    petal:function(g,x,y,rot,z,f,a){petalAt(g,P.k,f,x,y,rot,z,a===undefined?.92:a);g.globalAlpha=1;},
    wash:function(g,x,y,rot,z,color,a){var i=Math.abs(Math.round(x*3+y))%4,c=blot(i,color);g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=Math.min(1,a);g.drawImage(c,-z*.5,-z*.5,z,z);g.restore();g.globalAlpha=1;},
    splash:function(g,x,y,rot,z,a,big){var F=global.HapilInkFx;if(!F||!F.ready()){this.wash(g,x,y,rot,z,'#1e1a18',a);return;}g.globalAlpha=a;F.put(g,big?'burst':'splat',x,y,z,{rot:rot,mid:true});g.globalAlpha=1;}
  };}
  /* 물 번짐 한 방울: 가운데는 옅고 고르게, 가장자리는 종이 결을 따라 들쭉날쭉 스미고 일부에만 물 고인 선이 남는다. 네 모양을 한 번만 굽는다 */
  function blot(i,color){
    var N=160,B=st.blots||(st.blots={}),key=color+i;if(B[key])return B[key];
    var mask=B['m'+i];if(!mask){mask=B['m'+i]=make(N,N);var m=mask.getContext('2d');raw(1);
      try{var n=make(N,N),q=n.getContext('2d',{willReadFrequently:true});q.drawImage(img.wash,(i&1)*256+(i>>1)*70,30+i*92,186,186,0,0,N,N);var d=q.getImageData(0,0,N,N),D=d.data;
        for(var y=0;y<N;y++)for(var x=0;x<N;x++){var o=(y*N+x)*4,v=D[o]/255,dx=(x-N/2)/(N/2),dy=(y-N/2)/(N/2),e=1-Math.sqrt(dx*dx+dy*dy),k=e*1.5+(v-.5)*.95-.12,body=clamp(k/.42);body=body*body*(3-2*body);var rim=Math.exp(-Math.pow((k-.1)/.06,2))*clamp((v-.4)*3)*.32;D[o]=D[o+1]=D[o+2]=0;D[o+3]=Math.round(255*clamp((body*(.62+.38*(1-v))+rim)*clamp(e*7)));}
        m.putImageData(d,0,0);}catch(err){m.drawImage(img.dabs,i*CELL,0,CELL,CELL,0,0,N,N);}raw(-1);}
    var c=B[key]=make(N,N),h=c.getContext('2d');raw(1);h.drawImage(mask,0,0);h.globalCompositeOperation='source-in';h.fillStyle=color;h.fillRect(0,0,N,N);raw(-1);return c;
  }
  function stamp(g,part,x,y,rot,z,a){faceAt(g,PARTS[part].k,x,y,rot,z,a);} // 붓길 편대가 쓰는 꽃 도장
  global.HapilInkHue={wear:wear,coat:coat,shadeColor:shadeColor,glintColor:glintColor,stamp:stamp,petal:function(g,part,f,x,y,rot,z,a){petalAt(g,PARTS[part].k,f,x,y,rot,z,a,true);},shed:shed,easel:easel,start:start,ready:ready,reset:reset,ground:ground,groundOn:groundOn,flowersOn:flowersOn,lamp:lamp,keepClear:keepClear,under:under,foot:foot,shots:shots,mid:mid,count:count,tick:tick,onEvent:onEvent,partOf:partOf,lookOf:lookOf,tintSeam:tintSeam,margin:margin,strength:strength,hush:hush,flare:flare,mist:mist,mistColor:mistColor,PARTS:PARTS,images:img,state:st};
})(typeof window!=='undefined'?window:globalThis);
