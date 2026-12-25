/* 수묵 탄 한 벌 (12-24): 모든 적 탄을 같은 문법으로 굽는다.
 *  - 몸은 먹, 둘레는 모양을 그대로 따라가는 얇은 한지 테. 동그란 받침이나 감싸는 고리는 없다(사용자 11-15).
 *  - 구슬은 먹물 방울: 왼쪽 위에서 빛을 받고 가장자리에 먹이 고인다. 큰 것일수록 속이 옅어 화면을 검게 덮지 않는다.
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

  /* 먹 방울 구슬. R = 몸 반지름(픽셀), big 0(작은 알)…1(큰 덩이). 둘레는 낮은 물결로만 고르지 않다(톱니처럼 삐죽대지 않게). */
  function pearl(p,w,h,R,big,shade,seed){
    var t=TONES[shade&3],cx=w/2,cy=h/2,s=seed||1,x,y,k,f=[];
    function rnd(){s=(s*16807+11)%2147483647;return s/2147483647;}
    for(k=0;k<6;k++)f.push(rnd()*6.283);
    for(y=0;y<h;y++)for(x=0;x<w;x++){
      var dx=x+.5-cx,dy=y+.5-cy,r=Math.sqrt(dx*dx+dy*dy);k=(y*w+x)*4;if(r>R*1.12+1){p[k+3]=0;continue;}
      var a=Math.atan2(dy,dx),edge=R*(1+.026*Math.sin(2*a+f[0])+.022*Math.sin(3*a+f[1])+.016*Math.sin(5*a+f[2])+.009*Math.sin(9*a+f[3])),cover=clamp(edge-r+.5);
      if(!cover){p[k+3]=0;continue;}
      var u=dx/R,v=dy/R,q=r/edge,lx=u-LIGHT[0],ly=v-LIGHT[1],lit=Math.pow(clamp(1-Math.sqrt(lx*lx+ly*ly)/1.12),1.5);
      var L=.055+(.2+.2*big)*lit,pool=step(.7,.98,q); // 가장자리에 먹이 고인다
      L+=big*.085*(1-pool)*step(0,.62,1-q);L*=1-.6*pool;
      var back=Math.max(0,u*.72+v*.7)*step(.62,.86,q)*(1-step(.9,1,q));L+=back*(.1+.08*big); // 오른쪽 아래로 되비친 물빛
      if(big>.3){var n=Math.sin(a*3+q*9+f[4])*.5+Math.sin(a*7-q*21+f[5])*.3+Math.sin(q*46+a*2)*.2,band=step(.42,.6,q)*(1-step(.76,.9,q));L+=band*Math.max(0,n-.28)*.2*big;} // 붓이 돌며 남긴 비백
      var hx=u+.4,hy=v+.44,ha=.72,e1=(hx*Math.cos(ha)-hy*Math.sin(ha))/(.27-.05*big),e2=(hx*Math.sin(ha)+hy*Math.cos(ha))/(.13-.02*big),spec=1-step(.45,1,Math.sqrt(e1*e1+e2*e2)); // 물기 하이라이트
      var g=clamp(L)*255,sp=spec*(.86-.2*big);
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,g*t[c])*(1-sp)+PAPER[c]*sp;
      p[k+3]=cover*255;
    }
    return p;
  }
  /* 큰 방울(거품 탄): 물에 떨군 먹 한 점. 가운데가 가장 짙고 물기를 따라 옅어지다 가장자리에 다시 고인다. */
  function bubble(p,w,h,R,shade,seed){
    var t=TONES[shade&3],cx=w/2,cy=h/2,s=seed||1,f=[],x,y,k;function rnd(){s=(s*16807+11)%2147483647;return s/2147483647;}for(k=0;k<6;k++)f.push(rnd()*6.283);
    for(y=0;y<h;y++)for(x=0;x<w;x++){var dx=x+.5-cx,dy=y+.5-cy,r=Math.sqrt(dx*dx+dy*dy);k=(y*w+x)*4;if(r>R*1.12+1){p[k+3]=0;continue;}
      var a=Math.atan2(dy,dx),edge=R*(1+.03*Math.sin(2*a+f[0])+.024*Math.sin(3*a+f[1])+.016*Math.sin(5*a+f[2])),cover=clamp(edge-r+.5);if(!cover){p[k+3]=0;continue;}
      var q=r/edge,u=dx/R,v=dy/R,core=Math.exp(-Math.pow(q/(.36+.03*Math.sin(2*a+f[3])),2)),pool=step(.7,.97,q),vein=Math.max(0,Math.sin(a*6+f[4]+Math.sin(q*8+f[5])*.8))*step(.2,.5,q)*(1-step(.6,.86,q));
      var lx=u-LIGHT[0],ly=v-LIGHT[1],lit=Math.pow(clamp(1-Math.sqrt(lx*lx+ly*ly)/1.1),1.4),L=(.25+.2*lit-.06*vein)*(1-.8*core)*(1-.62*pool);
      var hx=u+.46,hy=v+.5,e1=(hx*.75-hy*.66)/.17,e2=(hx*.66+hy*.75)/.07,spec=(1-step(.4,1,Math.sqrt(e1*e1+e2*e2)))*.72,g=clamp(L)*255;
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,g*t[c])*(1-spec)+PAPER[c]*spec;p[k+3]=cover*(.86+.14*Math.max(core,pool))*255;}
    return p;
  }
  /* 쌀알 탄: 붓을 눌렀다 떼는 한 획. 머리(진행 방향 +x)가 둥글고 꼬리는 두 갈래로 마른다. R = 반폭, L = 반길이 */
  function rice(p,w,h,R,L,shade){
    var t=TONES[shade&3],cx=w/2,cy=h/2,x,y,k;
    for(y=0;y<h;y++)for(x=0;x<w;x++){var u=(x+.5-cx)/L,v=(y+.5-cy);k=(y*w+x)*4;
      if(u<-1||u>1){p[k+3]=0;continue;}
      var half=R*(u>.34?Math.sqrt(Math.max(0,1-Math.pow((u-.34)/.66,2))):.2+.8*step(-1.06,.34,u)),cover=clamp(half-Math.abs(v)+.5),split=u<-.42?clamp(1.1-Math.abs(v)/(R*.16*(-u-.4)/.6+.01)):0;
      cover*=1-split;if(!cover){p[k+3]=0;continue;}
      var q=Math.abs(v)/Math.max(.5,half),lit=clamp(1-Math.abs(v/R+.34)/.72)*step(-.75,.2,u)*(1-step(.72,1,u)),l=(.06+.26*lit)*(1-.4*step(.7,1,q)),spec=(1-step(.35,1,Math.sqrt(Math.pow((u-.3)/.27,2)+Math.pow((v/R+.36)/.2,2))))*.8;
      for(var c=0;c<3;c++)p[k+c]=Math.min(255,l*255*t[c])*(1-spec)+PAPER[c]*spec;p[k+3]=cover*255;}
    return p;
  }
  /* 문양 탄의 그림판(12-25, media/arcade-v43-ink/shot-art.webp). 이미 먹 농담으로 구운 그림이라 먹색 기운만 입힌다.
     칸은 192, 그림 단위 u 는 60(앱의 buildShot 과 같은 단위), 한 줄에 여덟 칸, 진행 방향은 +x, 칸 한가운데가 판정점. 굽기: tools/build-shot-art-v43.py(차례가 같아야 한다) */
  var ART={cell:192,unit:60,cols:8,order:['drop','needle','missile','bolt','flame','horn','fist','eye','bell','coin','crown','hourglass','key','lips','mask','rose','sword','pennon','scythe','talisman','fang','thorn','hook','fly','split','web','leaf','feather','moon','chain','clock','facet','scale','star','dagger','gear','skull','blaze','nib']};
  function wash(p,shade){var t=TONES[shade&3],k,c;for(k=0;k<p.length;k+=4)if(p[k+3])for(c=0;c<3;c++)p[k+c]=Math.min(255,p[k+c]*t[c]);return p;}
  return {PAPER:PAPER,TONES:TONES,ART:ART,distance:distance,rim:rim,tone:tone,wash:wash,pearl:pearl,bubble:bubble,rice:rice};
});
