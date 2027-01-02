/* 수묵 탄 한 벌 (12-24): 모든 적 탄을 같은 문법으로 굽는다.
 *  - 몸은 먹, 둘레는 모양을 그대로 따라가는 얇은 한지 테. 동그란 받침이나 감싸는 고리는 없다(사용자 11-15).
 *  - 구슬은 꾹 눌렀다 튕겨 뗀 붓점: 머리에 먹이 고이고 나아가는 반대쪽으로 털이 갈라지며 마른다(유리구슬 광택과 털 뭉치 결 금지, 12-26·12-31). 큰 방울은 속이 묽게 비어 화면을 검게 덮지 않는다.
 *  - 문양 탄(잎·달·시계·해골…)은 시트의 밝은 속을 먹 농담으로 눌러 "검은 것 = 위험"을 지킨다.
 *  - 먹색은 네 가지 먹(송연·청묵·갈묵·녹묵)의 옅은 기운으로만 갈린다. 인주색은 쓰지 않는다.
 * 픽셀 계산만 하고 판정·크기 규칙은 모른다. 화면(canvas)이 없어도 돌아 검사에서 그대로 쓴다. */
(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.HapilInkBullets=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var EVEN=.2,PAPER=[252,246,231],TONES=[[1,.965,.93],[.915,.98,1.075],[1.1,.965,.84],[.955,1.0,.945]];
  var LIGHT=[-.36,-.4]; // 빛은 늘 왼쪽 위에서
  function clamp(v){return v<0?0:v>1?1:v;}
  function step(a,b,x){var t=clamp((x-a)/(b-a));return t*t*(3-2*t);}

  /* 몸 바깥으로의 거리(픽셀). 5×5 챔퍼 두 번 훑기라 크기에 비례해서만 든다. 반쯤 덮인 가장자리는 덮인 만큼 안쪽에서 출발해 테가 계단지지 않는다. */
  function distance(alpha,w,h){
    var W=w+4,H=h+4,far=1e4,d=new Float32Array(W*H),x,y,i,v,a=1,b=1.4142,c=2.2361;
    d.fill(far);
    for(y=0;y<h;y++)for(x=0;x<w;x++){v=alpha[y*w+x];if(v>.02)d[(y+2)*W+x+2]=v>=.98?0:1-v;}
    function near(k,o,s){var t=d[k+o]+s;if(t<v)v=t;}
    for(y=2;y<H-2;y++)for(x=2;x<W-2;x++){i=y*W+x;v=d[i];if(!v)continue;near(i,-1,a);near(i,-W,a);near(i,-W-1,b);near(i,-W+1,b);near(i,-W-2,c);near(i,-W+2,c);near(i,-2*W-1,c);near(i,-2*W+1,c);d[i]=v;}
    for(y=H-3;y>1;y--)for(x=W-3;x>1;x--){i=y*W+x;v=d[i];if(!v)continue;near(i,1,a);near(i,W,a);near(i,W+1,b);near(i,W-1,b);near(i,W+2,c);near(i,W-2,c);near(i,2*W+1,c);near(i,2*W-1,c);d[i]=v;}
    var out=new Float32Array(w*h);for(y=0;y<h;y++)for(x=0;x<w;x++)out[y*w+x]=d[(y+2)*W+x+2];return out;
  }
  function solid(p,n){var a=new Float32Array(n);for(var i=0;i<n;i++)a[i]=step(.3,.72,p[i*4+3]/255);return a;} // 옅은 번짐은 몸으로 치지 않는다

  /* 한지 테: width 만큼 또렷하고, 그 밖으로 glow 만큼 스미며 사라진다. only 면 몸 없이 테(실루엣)만 남긴다. */
  function rim(p,w,h,width,glow,only){
    var n=w*h,body=solid(p,n),d=distance(body,w,h),i,k,ra,sa,oa;
    for(i=0;i<n;i++){
      ra=Math.max(1-step(width-.6,width+.6,d[i]),glow>0&&d[i]<width+glow?.42*Math.pow(1-Math.max(0,d[i]-width)/glow,2):0);k=i*4;sa=only?0:p[k+3]/255;
      if(ra<=0&&sa<=0){p[k+3]=0;continue;}
      oa=sa+ra*(1-sa);
      for(var c=0;c<3;c++)p[k+c]=(p[k+c]*sa+PAPER[c]*ra*(1-sa))/oa;
      p[k+3]=Math.min(255,oa*255);
    }
    return p;
  }

  /* 문양 탄: 시트의 밝기를 먹 농담으로 옮긴다. 크림색 속(시계판·해골)도 회색 먹까지만 밝다. 결은 남기고 왼쪽 위를 조금 밝혀 덩이로 보이게 한다. */
  function tone(p,w,h,shade,lift){
    var t=TONES[shade&3],top=lift===undefined?.5:lift,x,y,k,L,q,sum=0,n=0;
    // 같은 무늬도 시트 색에 따라 밝기가 다르다(푸른 것이 옅었다). 몸의 평균이 EVEN 을 넘으면 넘은 만큼 눌러, 색이 달라도 위험의 짙기는 같게 한다.
    for(k=0;k<w*h*4;k+=4)if(p[k+3]>127){sum+=Math.pow((p[k]*.3+p[k+1]*.59+p[k+2]*.11)/255,1.25);n++;}
    if(n&&sum/n>EVEN)top*=EVEN*n/sum;
    for(y=0;y<h;y++)for(x=0;x<w;x++){k=(y*w+x)*4;if(!p[k+3])continue;
      L=(p[k]*.3+p[k+1]*.59+p[k+2]*.11)/255;q=1-(x/w+y/h)/2; // 왼쪽 위 1 → 오른쪽 아래 0
      L=.05+top*Math.pow(L,1.25)*(.62+.62*q);
      p[k]=Math.min(255,L*255*t[0]);p[k+1]=Math.min(255,L*255*t[1]);p[k+2]=Math.min(255,L*255*t[2]);}
    return p;
  }

  /* 먹점 구슬. R = 몸 반지름(픽셀), big 0(작은 알)…1(큰 방울), 나아가는 쪽은 +x. 붓을 꾹 눌렀다 튕겨 뗀 한 점이다:
     머리(판정인 가운데 원)는 젖은 먹이 고이고, 나아가는 반대쪽으로 붓털이 갈라지며 마른다. 그래서 멈춘 그림에서도 어디로 가는지 읽힌다(12-31 4차 심사: 검은 조약돌처럼 밋밋했다).
     세 꼴을 섞는다(form): 0 곧게 뗀 점, 1 휘어 뗀 점, 2 튄 점(짧은 털과 물방울), 3 반대로 휜 점. 큰 방울은 속이 묽게 비고 가장자리에 먹이 고인 물방울이라 멀리서도 크기가 갈린다.
     털은 꼬리에만 있다: 머리 속에 결을 넣으면 털 뭉치로 읽혔다 */
  var GRID=[];(function(){var s=7919;for(var i=0;i<1024;i++){s=(s*16807+11)%2147483647;GRID.push(s/2147483647);}})();
  function grain(x,y){x+=64;y+=64;var i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);function g(p,q){return GRID[(p*37+q*101)&1023];}return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b;} // 먹 얼룩 0~1
  var FORMS=[{tail:1.5,bend:.1,wide:.9},{tail:1.42,bend:.62,wide:.84},{tail:.72,bend:-.12,wide:.98,spray:1},{tail:1.42,bend:-.56,wide:.84}],REACH=2.55; // REACH: 꼬리 끝까지의 길이(몸 반지름 배). 앱이 그림판 크기를 여기에 맞춘다
  /* 부마다 다른 붓버릇(kin 0~7). 먹점이라는 말씨와 판정인 머리 크기는 그대로 두고 꼬리와 끝만 달라진다: 어느 부의 잡몹이나 같은 먹방울을 쏘던 것(1-1).
     0 그대로 · 1 제비 꼬리로 갈라짐 · 2 곡옥처럼 크게 휨 · 3 털 없이 길게 빠지는 눈물 · 4 사방으로 튄 점 · 5 앞이 뾰족한 가시 · 6 속이 빈 고리 방울 · 7 세 가닥으로 갈라진 갈퀴 */
/* 꼬리만 다르면 작은 화면에서는 어디나 같은 검은 공이었다(1-2 23차 심사 미술). 머리 윤곽도 부마다 다르게 깎는다: 씨앗 · 한쪽으로 갈고리 진 날 · 눈 뚫린 곡옥 · 가는 눈물 · 튄 먹 얼룩 · 어깨 있는 화살촉 · 고리 · 앞이 파인 초승달.
     짝을 이룬 것(뿔 둘, 눈 둘)은 쓰지 않는다: 작은 얼굴로 읽혀 2부의 탄이 고양이 머리로 보였다(1-3 29차 심사 미술)
     몸의 평균 굵기는 그대로 두어 맞는 자리(가운데)와 눈에 보이는 몸이 어긋나지 않는다 */
  var KIN=[{},{fork:.85,tail:1.62,hook:.78},{curl:1.75,tail:1.5,slim:.86,eye:.3},{smooth:1,tail:1.6,slim:.72,thin:1.34},{spray:1,tail:.5,burst:.34},{beak:.72,tail:1.5,spear:1,keel:1},{hollow:1,tail:1.15},{trident:.8,tail:1.6,moon:.66}];
  function pearl(p,w,h,R,big,shade,seed,form,kin){
    var t=TONES[shade&3],B=FORMS[(form|0)&3],Q=KIN[(kin|0)&7],F={tail:B.spray?Math.max(B.tail,(Q.tail||B.tail)*.62):Q.tail||B.tail,bend:B.bend*(Q.curl||1)+(Q.curl&&Math.abs(B.bend)<.2?.5:0),wide:B.wide*(Q.slim||1),spray:Q.spray||B.spray},cx=w/2,cy=h/2,s=(seed||1)+(form|0)*97,x,y,k,f=[],soft=1/R,drops=[];
    function rnd(){s=(s*16807+11)%2147483647;return s/2147483647;}
    for(k=0;k<9;k++)f.push(rnd()*6.283);
    if(F.spray)for(k=0;k<(Q.spray?6:4);k++)drops.push(Q.spray&&k>3?[.35-.9*(k-4)-rnd()*.3,(k&1?1:-1)*(1.3+rnd()*.14),.17-rnd()*.03]:[-1.28-.3*k-rnd()*.2,(rnd()-.5)*(1.3-.2*k),.2-.03*k-rnd()*.04]);
    var far=1+F.tail*(1-.35*big),side=(form|0)&1?1:-1;
    for(y=0;y<h;y++)for(x=0;x<w;x++){
      var u=(x+.5-cx)/R,v=(y+.5-cy)/R,r=Math.sqrt(u*u+v*v),rb=Q.thin?Math.sqrt(u*u*.8+v*v*Q.thin*Q.thin):r;k=(y*w+x)*4;
      if(r>REACH){p[k+3]=0;continue;}
      var a=Math.atan2(v,u),edge=1+.03*Math.sin(2*a+f[0])+.024*Math.sin(3*a+f[1])+.014*Math.sin(5*a+f[2])+(Q.beak?(u>0?Q.beak*Math.pow(u/r,9):0)-.16*Math.pow(Math.abs(v/r),2)*(u>0?1:0):0)+(Q.hook?Q.hook*Math.exp(-Math.pow((a*side-.5)/(a*side>.5?.3:.17),2))-.2*Math.exp(-Math.pow((a*side+.5)/.5,2)):0)+(Q.burst?Q.burst*Math.pow(Math.max(0,Math.cos(3.5*a+f[3])),5)*(1+.5*Math.sin(2*a+f[4]))-.05:0),inside=edge-rb,cover=clamp(inside*R+.5),hairs=0,q=0;
      if(Q.moon){var bite=Math.sqrt((u-.98)*(u-.98)+(v+.1*side)*(v+.1*side))-Q.moon;inside=Math.min(1.16-rb,bite);cover=clamp(inside*R+.5);}
      if(u<.3&&u>-far-.1){
        // 꼬리: 폭을 따라 털 한 올마다 길이가 다르고, 끝으로 갈수록 사이가 벌어진다
        q=clamp((.3-u)/(far+.3));var mid=F.bend*q*q*far*.62,half=Math.min(.93,F.wide+.06*(1-q))*(1-.7*Math.pow(q,1.25)),z=(v-mid)/half;
        if(Math.abs(z)<1.04){
          var lane=grain(z*2.1+f[3],7.3+f[4]),fine=grain(z*5.4+f[5],2.1),strand=grain(z*8.5+f[6],u*.35+f[7]),long=.5+.62*lane-.2*z*z+.1*fine; // 이 털이 닿는 데
          if(Q.fork)long+=.16-Q.fork*Math.exp(-z*z*9);if(Q.trident)long+=.1-Q.trident*.8*(.5-.5*Math.cos(z*9.4));if(Q.spear)long=1.02-.72*Math.abs(z)+.12*(fine-.5);if(Q.smooth){long=1.04-.5*z*z;strand=1.3;}
          hairs=clamp((1-Math.abs(z))*half*R+.5)*(1-step(long-.09,long+.05,q))*(1-step(.02,.3,(q-.3)*1.05-strand+.12));
        }
      }
      for(var n=0;n<drops.length;n++){var e=drops[n],dx=u-e[0],dy=v-e[1];hairs=Math.max(hairs,clamp((e[2]-Math.sqrt(dx*dx*.7+dy*dy))*R+.5));}
      var body=Math.max(cover,hairs);if(!body){p[k+3]=0;continue;}
      // 머리 속: 앞쪽 가장자리에 먹이 고이고 뒤로 갈수록 묽다. 물이 밀고 간 얼룩의 가장자리에 물자국이 남는다
      var n1=grain(u*1.5+f[4],v*1.5+f[5]),n2=grain(u*3.9+f[6],v*3.9+f[7]),n3=grain(u*9.5+f[8],v*9.5+f[3]),L;
      if(cover>.01){
        var back=step(.15,.75,-u),deep=clamp(inside/edge)*(1-back)+back*.5,lake=.2-.75*u+.62*(n1-.5)+.2*(n2-.5)-.4*v*F.bend,pale=step(.0,.75,lake)*step(.14,.46,deep),tide=step(.02,.12,lake)*(1-step(.12,.3,lake))*step(.14,.34,deep);
        L=.04+pale*(.13+.12*n3)*(1-.55*back)+.045*tide;
        // 큰 방울: 붓을 눌러 끌고 간 결. 털이 지나간 자리로 한지가 가늘게 비친다(1-1: 가운데를 고르게 옅게 했더니 흐린 볼링공처럼 보였다)
        if(big>.8){var bow=v*(1+.34*u)+.1*F.bend*u,ply=grain(bow*8.5+f[6],u*.5+f[7]),thin=grain(bow*24+f[8],u*.8+f[2]),rib=step(.55,.63,ply*.46+thin*.6-.03)*step(-.5,.12,-u+.42*(n1-.5)+.3*(thin-.5)),lip=step(.09,.2,deep);
          L=.042+.035*n1+rib*lip*(.3+.3*n3);}
        if(Q.hollow)L=Math.max(L,(1-step(.4,.52,r+.05*(n2-.5)))*(.76+.14*n3));if(Q.eye)L=Math.max(L,(1-step(Q.eye-.07,Q.eye+.05,Math.sqrt((u-.22)*(u-.22)+v*v)))*.86);if(Q.hook){var vein=v-side*(.1+.42*u+.12*u*u);L=Math.max(L,(1-step(.02,.1,Math.abs(vein)))*step(-.75,-.1,u)*(1-step(.72,1.2,u))*(.45+.35*n3));}if(Q.moon)L=Math.max(L,(1-step(.02,.09,Math.abs(Math.sqrt((u-.98)*(u-.98)+(v+.1*side)*(v+.1*side))-Q.moon-.2)))*step(.3,.6,n2+.2*n1)*.62);if(Q.keel)L=Math.max(L,(1-step(.03,.1,Math.abs(v)))*step(-.5,0,u)*.6); // 가운데가 비어 한지가 비친다
      }else L=.055+.12*q+.05*n3;
      var g=clamp(L)*255;for(var c=0;c<3;c++)p[k+c]=Math.min(255,g*t[c]);p[k+3]=(cover>=hairs?body:body*(1-.12*q))*255;
    }
    return p;
  }
  /* 큰 방울(거품 탄): 물에 떨군 먹이 소용돌이치며 도는 한 점. 붓이 휘돌며 남긴 비백이 가운데로 말려 들고, 가장자리에 먹이 고인다.
     예전에는 고른 농담뿐이라 흐린 단추처럼 보였다(12-26). 테 안의 결만 바뀌고 크기와 윤곽은 그대로다. */
  function bubble(p,w,h,R,shade,seed){
    var t=TONES[shade&3],cx=w/2,cy=h/2,s=seed||1,f=[],x,y,k;function rnd(){s=(s*16807+11)%2147483647;return s/2147483647;}for(k=0;k<9;k++)f.push(rnd()*6.283);
    for(y=0;y<h;y++)for(x=0;x<w;x++){var dx=x+.5-cx,dy=y+.5-cy,r=Math.sqrt(dx*dx+dy*dy);k=(y*w+x)*4;if(r>R*1.12+1){p[k+3]=0;continue;}
      var a=Math.atan2(dy,dx),edge=R*(1+.03*Math.sin(2*a+f[0])+.024*Math.sin(3*a+f[1])+.016*Math.sin(5*a+f[2])),cover=clamp(edge-r+.5);if(!cover){p[k+3]=0;continue;}
      var q=r/edge,u=dx/R,v=dy/R,turn=a+2.3*Math.log(q+.16),core=Math.exp(-Math.pow(q/.3,2)),pool=step(.76,.98,q);
      // 굵은 붓결 세 가닥 위에 가는 털 자국을 얹는다. turn 이 같은 자리가 한 획이다
      var arm=.5+.5*Math.sin(turn*3+f[3]+.5*Math.sin(turn+f[4])),hair=.5+.5*Math.sin(turn*17+f[5]+1.4*Math.sin(q*9+f[6])),fine=.5+.5*Math.sin(turn*31+f[7]+2*Math.sin(q*14+f[8]));
      // 납작한 먹 위에 마른 붓이 말려 들며 남긴 비백. 부드러운 빛 번짐으로 그리면 윤이 도는 유리구슬로 보였다(24차 심사 구도·미술)
      var wide=step(.42,.78,arm),bristle=step(.5,.72,hair*.58+fine*.42+.2*(arm-.5)),spec=wide*bristle*step(.14,.34,q)*(1-step(.7,.93,q-.05*Math.sin(3*a+f[1])))*.78,L=.06+.035*fine+.03*wide;L*=1-.5*Math.max(core,pool);
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,clamp(L)*255*t[c])*(1-spec)+PAPER[c]*spec;p[k+3]=cover*255;}
    return p;
  }
  /* 쌀알 탄: 붓을 눌렀다 떼는 한 획. 머리(진행 방향 +x)가 둥글고 꼬리는 두 갈래로 마른다. R = 반폭, L = 반길이 */
  function rice(p,w,h,R,L,shade){
    var t=TONES[shade&3],cx=w/2,cy=h/2,x,y,k;
    for(y=0;y<h;y++)for(x=0;x<w;x++){var u=(x+.5-cx)/L,v=(y+.5-cy);k=(y*w+x)*4;
      if(u<-1||u>1){p[k+3]=0;continue;}
      var half=R*(u>.34?Math.sqrt(Math.max(0,1-Math.pow((u-.34)/.66,2))):.2+.8*step(-1.06,.34,u)),cover=clamp(half-Math.abs(v)+.5),split=u<-.42?clamp(1.1-Math.abs(v)/(R*.16*(-u-.4)/.6+.01)):0;
      cover*=1-split;if(!cover){p[k+3]=0;continue;}
      // 둥근 점과 같은 납작한 먹(12-31: 한쪽에만 비친 빛이 물방울 유리처럼 보였다). 머리는 꽉 차고, 꼬리로 갈수록 털이 지나간 결이 갈라진다
      var z=v/R,hair=.5+.5*Math.sin(z*11+1.1*Math.sin(u*3.2+shade)),fine=.5+.5*Math.sin(z*23+2.1*Math.sin(u*2.3+shade*1.7)),q=Math.abs(v)/Math.max(.5,half);
      var l=.055+.05*step(-.6,.3,-u)*fine+.03*hair,spec=step(.62,.95,hair*.6+fine*.4+.34*step(0,1,-u)-.1)*step(-.12,.8,-u)*(1-step(.8,1,q))*.62;
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,l*255*t[c])*(1-spec)+PAPER[c]*spec;p[k+3]=cover*255;}
    return p;
  }
  /* 문양 탄의 그림판(12-25, media/arcade-v43-ink/shot-art.webp). 이미 먹 농담으로 구운 그림이라 먹색 기운만 입힌다.
     칸은 192, 그림 단위 u 는 60(앱의 buildShot 과 같은 단위), 한 줄에 여덟 칸, 진행 방향은 +x, 칸 한가운데가 판정점. 굽기: tools/build-shot-art-v43.py(차례가 같아야 한다) */
  var ART={cell:192,unit:60,cols:8,order:['drop','needle','missile','bolt','flame','horn','fist','eye','bell','coin','crown','hourglass','key','lips','mask','rose','sword','pennon','scythe','talisman','fang','thorn','hook','fly','split','web','leaf','feather','moon','chain','clock','facet','scale','star','dagger','gear','skull','blaze','nib']};
  function wash(p,shade){var t=TONES[shade&3],k,c;for(k=0;k<p.length;k+=4)if(p[k+3])for(c=0;c<3;c++)p[k+c]=Math.min(255,p[k+c]*t[c]);return p;}
  return {PAPER:PAPER,TONES:TONES,ART:ART,REACH:REACH,distance:distance,rim:rim,tone:tone,wash:wash,pearl:pearl,bubble:bubble,rice:rice};
});
