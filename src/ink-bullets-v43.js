/* 수묵 탄 한 벌 (12-24): 모든 적 탄을 같은 문법으로 굽는다.
 *  - 몸은 먹, 둘레는 모양을 그대로 따라가는 얇은 한지 테. 동그란 받침이나 감싸는 고리는 없다(사용자 11-15).
 *  - 구슬은 납작한 먹점: 가장자리에 먹이 고이고, 붓을 뗀 쪽만 마른 털 자국으로 터진다(유리구슬 광택 금지, 12-26·12-31). 큰 것일수록 속이 옅어 화면을 검게 덮지 않는다.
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

  /* 먹점 구슬. R = 몸 반지름(픽셀), big 0(작은 알)…1(큰 덩이), 나아가는 쪽은 +x. 붓끝에서 튄 먹 한 점이다: 앞머리는 먹이 고여 둥글고 짙으며, 뒤로 갈수록 묽어져 마른 털 자국으로 갈라진다.
     그래서 점 하나만 봐도 어디로 가는지 읽힌다(12-31: 결 없이 까만 원은 단추처럼, 왼쪽 위 초승달 비백은 유리구슬처럼 보였다). 판정은 가운데의 원 그대로다 */
  function pearl(p,w,h,R,big,shade,seed){
    var t=TONES[shade&3],cx=w/2,cy=h/2,s=seed||1,x,y,k,f=[],tuft=[];
    function rnd(){s=(s*16807+11)%2147483647;return s/2147483647;}
    for(k=0;k<9;k++)f.push(rnd()*6.283);for(k=0;k<64;k++)tuft.push(rnd());
    var hairs=7+6*big; // 큰 점일수록 붓털이 많이 보인다
    function lane(z,m,o){z=(z+1.4)*m+o;var n=Math.floor(z),q=z-n;q=q*q*(3-2*q);return tuft[n&63]*(1-q)+tuft[n+1&63]*q;} // 털마다 다른 마름
    for(y=0;y<h;y++)for(x=0;x<w;x++){
      var dx=x+.5-cx,dy=y+.5-cy,r=Math.sqrt(dx*dx+dy*dy);k=(y*w+x)*4;if(r>R*1.34+1){p[k+3]=0;continue;}
      var a=Math.atan2(dy,dx),u=dx/R,v=dy/R,bow=v+.08*Math.sin(u*2.4+f[5]),back=step(.1,1,-Math.cos(a)),hair=lane(bow,hairs*.62,0),fine=lane(bow,hairs*1.7,29);
      // 몸: 앞은 둥글고 옆은 조금 눌리고, 뒤는 털이 뜨는 만큼 들쭉날쭉하게 빠진다
      var edge=R*(1.03-.07*Math.sin(a)*Math.sin(a)+.022*Math.sin(2*a+f[0])+.018*Math.sin(3*a+f[1])+back*back*(.27*hair*hair-.1*fine-.02)),cover=clamp((edge-r)*(1-.45*back)+.5);
      if(!cover){p[k+3]=0;continue;}
      var stain=.5+.25*Math.sin(u*2.6+f[3]+1.4*Math.sin(v*2.1+f[4]))+.25*Math.sin(v*3.3+f[5]+1.2*Math.sin(u*2.4+f[7]));
      var L=.055+(.05+.05*big)*stain+(.07+.05*big)*step(-.2,1,-u)*(.35+.65*fine); // 납작한 먹. 둥글게 밝히거나 테를 두르면 구슬·열매로 보인다
      var sp=step(.56,.86,fine*.7+hair*.3+.3*step(-.3,1.1,-u)-.12)*step(.08-.3*big,.95,-u)*(.78-.14*big),g=clamp(L)*255; // 비백: 털이 지나간 결만 종이가 비친다
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,g*t[c])*(1-sp)+PAPER[c]*sp;
      p[k+3]=cover*255;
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
      var dry=step(.5,.95,arm)*(.45+.55*step(.35,.75,hair*.65+fine*.35))*step(.12,.4,q)*(1-step(.74,.93,q));
      var lx=u-LIGHT[0],ly=v-LIGHT[1],lit=Math.pow(clamp(1-Math.sqrt(lx*lx+ly*ly)/1.15),1.3),L=(.1+.1*lit+.36*dry*(.72+.5*lit))*(1-.7*core)*(1-.7*pool);
      var g=clamp(L)*255;
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,g*t[c]);p[k+3]=cover*(.94+.06*Math.max(core,pool))*255;}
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
  return {PAPER:PAPER,TONES:TONES,ART:ART,distance:distance,rim:rim,tone:tone,wash:wash,pearl:pearl,bubble:bubble,rice:rice};
});
