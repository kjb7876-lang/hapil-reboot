/* 합일 v44 · 제3~5부 보스 고유 대응 14종(S23 S24 S26~S31 S33~S38).
 * 닷츠 52보스 감사표의 보스별 한 줄을 도형 획으로 옮겼다. S22·S25·S32 는 기존 고유 패턴을 유지한다. */
(function(root,factory){
  var S=typeof module==='object'&&module.exports?require('./arcade-boss-sigs-v44.js'):root.HapilBossSigsV44;
  var api=factory(S);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossSigsP35V44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(S){
  'use strict';
  var W=S.W,H=S.H,TAU=Math.PI*2,clamp=S.clamp,TOP=214,POSE=[W/2,118];
  function side(p){return p.x<W/2?1:-1;}
  function ed(c,K,col,w,under){S.edge(c,K,col,w,under);}
  function alpha(i){return i.live?i.fade===undefined?1:i.fade:.35+.5*i.f;}
  function poly(c,x,y,r,n,rot){c.beginPath();for(var k=0;k<n;k++){var a=rot+k*TAU/n;c[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r);}c.closePath();}

  /* S23 통제자 1차: 명령 원 두 개가 뜨지만 하나는 거짓 명령이라 예고 중간에 지워진다 → 남은 원으로 옮겨 들어가고, 풀리면 한 걸음 나온다. */
  function orderArt(c,st,i,K){
    c.globalAlpha=st.fake?Math.max(0,.85-i.f*1.4):alpha(i);
    if(st.kind==='safe'&&K.brush){var B=K.brush,q=st.r*.36;B.box(c,st.x-q,st.y-q,st.x+q,st.y+q,3,{seed:3,one:true});c.fillStyle=K.ink;c.textAlign='center';c.textBaseline='middle';c.font='900 '+(q*1.5).toFixed(1)+'px "HapilSerif","Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo","Songti SC","SimSun",serif';c.fillText('令',st.x,st.y+q*.06); /* 세로 두 줄은 일시정지 단추로 읽혔다(1-1 11차 심사): 명령을 뜻하는 글자로 찍는다 */
      if(st.fake&&i.f>.35)B.seg(c,st.x-st.r*.6,st.y-st.r*.6,st.x+st.r*.6,st.y+st.r*.6,8,{seed:5,one:true});return;}
    if(st.kind==='safe'){poly(c,st.x,st.y,st.r*.5,4,Math.PI/4);ed(c,K,K.ink,1.6);c.beginPath();c.rect(st.x-7,st.y-9,5,18);c.rect(st.x+2,st.y-9,5,18);c.fillStyle=K.ink;c.fill();
      if(st.fake&&i.f>.35){c.beginPath();c.moveTo(st.x-st.r*.6,st.y-st.r*.6);c.lineTo(st.x+st.r*.6,st.y+st.r*.6);ed(c,K,K.ink,2.4);}return;}
    if(st.kind==='bar'){var l=i.bar;if(S.stamp(c,K,'p3_lance',i.live?l[0]+(l[2]-l[0])*Math.min(1,.15+i.k/10):36+20*i.f,l[1],170,0))return;c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);ed(c,K,K.paper,i.live?3:1.4,K.ink);return;}
    if(S.stamp(c,K,'p3_lance',st.x,st.y-(i.live?26:96-34*i.f),150,Math.PI/2))return;
    c.beginPath();c.moveTo(st.x,st.y-st.r*1.5);c.lineTo(st.x,st.y+st.r*.5);c.moveTo(st.x-9,st.y-st.r*.1);c.lineTo(st.x,st.y+st.r*.5);c.lineTo(st.x+9,st.y-st.r*.1);ed(c,K,K.ink,i.live?3:1.8);
  }
  S.define(22,'controller',{cueWarn:'laserWarn',cueLive:'gateClang',pose:POSE,art:orderArt,build:function(p,k,act,round){
    var out=[],r=k.pick([58,54,50]),y=clamp(p.y-20,300,540),dx=k.pick([78,82,86]);
    var xa=clamp(p.x-dx,r+8,W-r-8),xb=clamp(p.x+dx,r+8,W-r-8),realA=(round+(p.x<W/2?1:0))%2===0;
    var w=Math.max(k.w(120),104),hold=k.pick([40,46,52]),gap=k.pick([36,33,30]),x=realA?xa:xb;
    out.push(k.safe(0,w,hold,xa,y,r,realA?{veil:.62}:{fake:true,mute:true,quiet:true}));
    out.push(k.safe(0,w,hold,xb,y,r,realA?{fake:true,mute:true,quiet:true}:{veil:.62}));
    out.push(k.disc(w+hold+gap-k.w(60),k.w(60),20,x,y,r-10,{cueWarn:'countdown',cueLive:'laserFire'}));
    if(act>0)out.push(k.bar(w+hold+gap+30-k.w(60)+k.pick([40,36,32]),k.w(60),18,-20,y,W+20,y,30,{cueLive:'laserFire'}));
    return out;
  }});

  /* S24 통제자 2차: 여섯 줄이 한 줄 걸러 박자로 내리꽂힌다. 마지막 비스듬한 투창은 박자 뒤에 온다. */
  function lanceArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(st.kind==='bar'){var l=i.span,go=i.live?Math.min(1,i.k/9):0,at=.16+.1*i.f+.58*go;if(S.stamp(c,K,'p3_lance',l[0]+(l[2]-l[0])*at,l[1]+(l[3]-l[1])*at,190,Math.atan2(l[3]-l[1],l[2]-l[0])))return;c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);ed(c,K,K.paper,i.live?3:1.4,K.ink);return;}
    var r=i.rect,x=(r[0]+r[2])/2,z=Math.round(x/30),deep=-34+40*S.chance(z*2.9); // 창마다 박히는 깊이·기울기·크기가 조금씩 다르고, 끝까지 내려가 박힌 뒤 잠깐 떤다
    if(i.live&&i.k>=5)S.impact(c,K,x,H-18+deep*.3,i.k-5,30+8*S.chance(z),x|0);
    if(S.stampV(c,K,'p3_lance',x,i.live?S.lunge(st,i.k,6)-78+(i.k>=5?deep*Math.min(1,(i.k-4)/2)+5*Math.exp(-(i.k-5)/3)*Math.cos((i.k-5)*2.2):0):r[1]+44+22*i.f+10*S.chance(z*4.3),168,Math.PI/2,z,true))return;
    var tip=i.live?H-14:r[1]+(H-r[1])*(.15+.4*i.f);
    c.beginPath();c.moveTo(x,r[1]);c.lineTo(x,tip-22);ed(c,K,K.ink,i.live?3.2:1.8);
    c.beginPath();c.moveTo(x-11,tip-26);c.lineTo(x,tip);c.lineTo(x+11,tip-26);c.closePath();c.fillStyle=K.ink;c.fill();ed(c,K,K.paper,1.2,K.ink);
  }
  S.define(23,'controller',{plunge:6,cueWarn:'countdown',cueLive:'boltRelease',pose:POSE,art:lanceArt,build:function(p,k,act){
    var out=[],w=k.w(84),gap=k.pick([50,46,42]),first=Math.floor(clamp(p.x,0,W-1)/60)&1,beats=act>0?4:3;
    for(var b=0;b<beats;b++)for(var col=0;col<6;col++)if((col&1)===((first+b)&1))
      out.push(k.rect(b*gap,w,16,col*60+1,TOP,col*60+59,H,col<2?{}:{mute:true,quiet:true}));
    var t=beats*gap+k.pick([16,12,8]),lean=p.x<W/2?1:-1;
    out.push(k.bar(t,w,18,p.x-lean*220,p.y-330,p.x+lean*120,p.y+180,26,{cueLive:'laserFire'}));
    return out;
  }});

  /* S26 기억파편의 문: ㄴ자 블록이 떨어진다 → 한 칸 비켜 준 뒤, 발치에 떨어지는 짧은 조각까지 피한다. */
  function blockArt(c,st,i,K){
    var r=i.rect;c.globalAlpha=i.live?1:.3+.5*i.f;
    if(K.hz&&K.hz.wall(c,K.brush,r[0],r[1],r[2]-r[0],r[3]-r[1]))return; // 문에서 떨어져 나온 성벽 돌담
    c.globalAlpha=alpha(i);c.beginPath();
    for(var y=r[1]+30;y<r[3];y+=30){c.moveTo(r[0],y);c.lineTo(r[2],y);}
    for(var x=r[0]+30;x<r[2];x+=30){c.moveTo(x,r[1]);c.lineTo(x,r[3]);}
    ed(c,K,K.paper,1,K.ink);
    if(!i.live){c.beginPath();var mx=(st.x0+st.x1)/2;c.moveTo(mx,st.y1+16);c.lineTo(mx,st.y1+70);c.moveTo(mx-8,st.y1+58);c.lineTo(mx,st.y1+70);c.lineTo(mx+8,st.y1+58);c.setLineDash([4,5]);ed(c,K,K.ink,1.8);}
  }
  S.define(25,'p3_gate',{body:0,front:true,cueWarn:'countdown',cueLive:'gateClang',pose:POSE,art:blockArt,build:function(p,k,act,round){
    var out=[],w=k.w(92),col=clamp(Math.floor(p.x/90),0,3),foot=col===0?1:col===3?2:col+(round%2?-1:1),vy=k.pick([3.2,3.6,4]);
    var life=Math.ceil((H-TOP+260)/vy);
    out.push(k.rect(0,w,life,col*90+2,TOP-240,col*90+88,TOP,{vy:vy}));
    out.push(k.rect(0,w,life,foot*90+2,TOP-90,foot*90+88,TOP,{vy:vy,mute:true,quiet:true}));
    if(act>0){var c2=col<2?col+2:col-2;out.push(k.rect(w+60,w,life,c2*90+2,TOP-150,c2*90+88,TOP,{vy:vy}));}
    return out;
  }});

  /* S27 고블린 두목: 덫 세 개를 깔고 가로로 한 번 벤다 → 덫 사이로 비켜 선다. */
  function trapArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(st.kind==='bar'){var l=i.bar,y=l[1],reach=i.live?W:W*(.2+.5*i.f),d=st.from,sweep=i.live?Math.min(1,(i.k+1)/9):0,sx=40+16*i.f+sweep*(W-40);
      if(S.stamp(c,K,'cleaver',d>0?sx:W-sx,y,132,d>0?0:Math.PI))return;
      c.beginPath();c.moveTo(d>0?0:W,y-9);c.quadraticCurveTo(d>0?reach*.6:W-reach*.6,y-16,d>0?reach:W-reach,y);c.quadraticCurveTo(d>0?reach*.6:W-reach*.6,y+5,d>0?0:W,y+9);c.closePath();
      c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.8);return;}
    var n=8,open=i.live?.25:1;c.beginPath();
    for(var q=0;q<n;q++){var a=q*TAU/n,r0=st.r*.55,r1=st.r*(.55+.4*open);c.moveTo(st.x+Math.cos(a-.2)*r0,st.y+Math.sin(a-.2)*r0);c.lineTo(st.x+Math.cos(a)*r1,st.y+Math.sin(a)*r1);c.lineTo(st.x+Math.cos(a+.2)*r0,st.y+Math.sin(a+.2)*r0);}
    ed(c,K,K.ink,i.live?2.2:1.5);c.beginPath();c.arc(st.x,st.y,st.r*.5,0,TAU);ed(c,K,K.ink,1.5);
  }
  S.define(26,'goblin',{props:['cleaver'],cueWarn:'grooveAccent',cueLive:'charge',pose:POSE,art:trapArt,build:function(p,k,act,round){
    var out=[],w=k.w(78),r=k.pick([27,29,31]),d=84,x=clamp(p.x,d+r,W-d-r),y=clamp(p.y,TOP+d+r,H-50),up=round%2&&y+d+r<H-30?-1:1;
    var long=k.pick([118,112,106]);
    [[-d,0],[d,0],[0,-d*up]].forEach(function(o,n){out.push(k.disc(n*14,w,long,x+o[0],y+o[1],r,n?{mute:true}:{}));});
    out.push(k.bar(46,k.w(90),18,-20,y,W+20,y,40,{from:side(p),cueLive:'laserFire'}));
    if(act>0)out.push(k.bar(46+k.w(90)+18+k.pick([30,26,22])-k.w(66),k.w(66),18,-20,y+up*62,W+20,y+up*62,36,{from:-side(p),cueLive:'laserFire'}));
    return out;
  }});

  /* S28 기사: 세로·가로 두 검격으로 축을 보여 준 뒤, 검기 감옥이 닫힌다 → 문 한 곳으로 빠져나온다. */
  function slashArt(c,st,i,K){
    var l=i.span,dx=l[2]-l[0],dy=l[3]-l[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,reach=i.live?len:len*(.2+.6*i.f),h=st.w*.4;
    c.globalAlpha=alpha(i);
    if(K.brush&&st.w<18){ // 감옥의 네 변: 틀이 아니라 그어진 검기다. 모서리에서 서로 엇갈려 지나가고 끝이 빠진다(1-2 22차 심사 미술: 네모난 액자로 보였다)
      if(!i.live)return;var grow=Math.min(1,(i.k+1)/5),sd=Math.round(l[0]*3+l[1]),back=len>120?24:3,fore=len>120?30:3,ext=len>120;
      S.taper(c,K,S.path(l[0]-ux*back,l[1]-uy*back,l[0]+ux*((len+fore)*grow),l[1]+uy*((len+fore)*grow),11,(sd%2?1:-1)*(ext?2.5:0)),function(t,q){return Math.max(.5,st.w*.5*(ext?Math.min(1,t*7+.1)*Math.min(1,(1-t)*6+.06):Math.min(1,.55+t*3))*(1+.22*Math.sin(t*5+sd)+.16*(S.chance(q*2.3+sd)-.5)));},{rim:3.6,dry:.75,seed:sd%37});return;}
    var go=i.live?Math.min(1,(i.k+1)/7):0,at=Math.min(len-60,70+16*i.f+go*(len-130));
    if(S.stamp(c,K,'p4_sword',l[0]+ux*at,l[1]+uy*at,150,Math.atan2(uy,ux)-Math.PI/2))return;
    c.beginPath();c.moveTo(l[0],l[1]);c.quadraticCurveTo(l[0]+ux*reach*.5-uy*h,l[1]+uy*reach*.5+ux*h,l[0]+ux*reach,l[1]+uy*reach);
    c.quadraticCurveTo(l[0]+ux*reach*.5+uy*h*.3,l[1]+uy*reach*.5-ux*h*.3,l[0],l[1]);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);
  }
  // 감옥 안을 채우는 검기: 먹 칼자국 일곱이 네 변을 넘어 엇갈려 그어진다. 검은 네모 위의 흰 초승달 둘은 상자와 달로 보였다(1-2 20차 심사 미술)
  function cutsArt(c,st,i,K){
    if(!i.live||!K.brush)return;var r=i.rect,w=r[2]-r[0],h=r[3]-r[1],n,a0=c.globalAlpha,fx=K.fx;
    if(fx&&fx.put&&!K.mono)fx.put(c,'splat',(r[0]+r[2])/2,(r[1]+r[3])/2,w*1.25,{mid:true,rot:st.t0*.3,alpha:.5*Math.min(1,(i.k+2)/4)});
    for(n=0;n<7;n++){var up=Math.min(1,(i.k-n*.9+1.5)/2.6);if(!(up>0))continue;var z=S.chance(n*3+st.t0),a=(n%2?-.82:.7)+(z-.5)*.34,off=(n-3)/3.2*w*.5,cx=(r[0]+r[2])/2+off*Math.sin(a)*(n%2?-1:1),cy=(r[1]+r[3])/2+off*Math.cos(a),L=w*(.62+.14*S.chance(n*7+st.t0)),fat=n<2?11:5.5+4*z;
      c.globalAlpha=a0;S.taper(c,K,S.path(cx-Math.cos(a)*L,cy-Math.sin(a)*L,cx+Math.cos(a)*L*(2*up-1),cy+Math.sin(a)*L*(2*up-1),20,(n%2?1:-1)*(10+12*z)),function(t){return Math.max(.4,fat*Math.pow(Math.sin(Math.PI*Math.min(1,t*.96+.02)),1.25)*(.55+.75*t));},{rim:2.6,dry:.5,seed:n+st.t0%31,fade:1});}
  }
  function cageBody(K){return K.brush?.04:1;}
  function cageScene(c,q,T,K){
    var o=q.strokes.origin;if(!o||T<o.t||T>o.t+o.w+o.a)return;
    S.hint(c,K,o.dx,o.dy,15,Math.min(1,(T-o.t)/o.w));
  }
  S.define(27,'p4_knight',{props:['p4_sword'],cueWarn:'laserWarn',cueLive:'laserFire',pose:POSE,art:slashArt,scene:cageScene,build:function(p,k,act,round){
    var out=[],w=k.w(80),x=clamp(p.x,96,W-96),y=clamp(p.y,TOP+96,H-96),half=k.pick([84,80,76]),door=k.pick([30,27,24]),gap=k.pick([34,30,26]);
    out.push(k.bar(0,w,16,x,TOP-30,x,H+30,24));out.push(k.bar(gap,w,16,-30,y,W+30,y,24));
    var t=gap*2+10,cw=Math.max(k.w(96),88),life=k.pick([70,64,58]),sideN=(round+(p.x<W/2?0:2))%4,wd=14;
    // 감옥 네 변. 한 변에는 문이 뚫려 있다.
    for(var n=0;n<4;n++){
      var hz=n%2===0,sg=n<2?-1:1,ax=hz?x-half:x+sg*half,ay=hz?y+sg*half:y-half,bx=hz?x+half:x+sg*half,by=hz?y+sg*half:y+half;
      if(n===sideN){var mx=(ax+bx)/2,my=(ay+by)/2,ux=hz?1:0,uy=hz?0:1;
        out.push(k.bar(t,cw,life,ax,ay,mx-ux*door,my-uy*door,wd,{mute:true,quiet:true,body:cageBody}));out.push(k.bar(t,cw,life,mx+ux*door,my+uy*door,bx,by,wd,{mute:true,quiet:true,body:cageBody}));
        out.origin={dx:mx,dy:my,t:t,w:cw,a:life};
      }else out.push(k.bar(t,cw,life,ax,ay,bx,by,wd,n===(sideN+1)%4?{body:cageBody}:{mute:true,quiet:true,body:cageBody}));
    }
    // 감옥 안은 문이 닫힐 무렵 검기로 찬다.
    out.push(k.rect(t+cw+life-22-k.w(70),k.w(70),22,x-half+8,y-half+8,x+half-8,y+half-8,{art:cutsArt,body:0,cueLive:'gateClang'}));
    return out;
  }});

  /* S29 불면귀: 위아래 눈꺼풀이 감기며 가로 틈 하나만 남긴다 → 틈으로 오르내려 들어간 뒤, 틈을 따라 굴러오는 눈동자를 피해 다시 나온다. */
  function lidArt(c,st,i,K){
    var n,a,x,y;c.globalAlpha=alpha(i);
    if(st.kind==='disc'){ // 굴러오는 눈알: 핏줄 선 흰자, 결이 있는 홍채
      var R=st.r;x=st.x+st.vx*i.k;y=st.y;var roll=i.k*st.vx/R,gx=x+Math.cos(roll)*R*.12,gy=y+Math.sin(roll)*R*.12;
      c.beginPath();c.arc(x,y,R*.93,0,TAU);c.fillStyle=K.paper;c.fill();
      for(n=0;n<11;n++){a=n*TAU/11+S.chance(n)*.4+roll;var r0=R*.92,r1=R*(.62+.14*S.chance(n+5));S.taper(c,K,[[x+Math.cos(a)*r0,y+Math.sin(a)*r0],[x+Math.cos(a+.09)*(r0+r1)/2,y+Math.sin(a+.09)*(r0+r1)/2],[x+Math.cos(a-.03)*r1,y+Math.sin(a-.03)*r1]],function(t){return Math.max(.3,1.9*(1-t));},{rim:0,dry:0,flat:true,fade:.75});}
      if(K.brush)K.brush.disc(c,gx,gy,R*.56,{seed:st.t0});else{c.beginPath();c.arc(gx,gy,R*.56,0,TAU);c.fillStyle=K.ink;c.fill();}
      c.strokeStyle=K.paper;c.lineWidth=1.3;c.save();c.globalAlpha*=.6;c.beginPath();for(n=0;n<18;n++){a=n*TAU/18+S.chance(n+9)*.2+roll;c.moveTo(gx+Math.cos(a)*R*.3,gy+Math.sin(a)*R*.3);c.lineTo(gx+Math.cos(a)*R*(.42+.1*S.chance(n)),gy+Math.sin(a)*R*(.42+.1*S.chance(n)));}c.stroke();c.restore();
      c.beginPath();c.arc(gx-R*.18,gy-R*.2,R*.12,0,TAU);c.fillStyle=K.paper;c.fill();return;}
    var r=i.rect,up=r[1]<=TOP+2,edgeY=up?r[3]:r[1],d=up?-1:1,pull=i.live?0:(1-i.f)*d*30,E=edgeY+pull;
    if(!K.brush){c.beginPath();c.moveTo(0,E);c.lineTo(W,E);ed(c,K,K.ink,i.live?3:1.8);return;}
    /* 커다란 눈이 감긴다(1-2 22차 심사 미술 "가시 돋은 널빤지 두 장"): 틈 안에 눈동자가 비치고, 위아래 살에는 감기는 끝과 나란한 잔주름이 판화처럼 새겨진다 */
    var pass,m,px,len,bow;
    if(up&&st.sy!=null){var gap=Math.abs(st.sy-edgeY),ey=st.sy,I=78;c.save();c.beginPath();c.rect(0,E,W,Math.max(0,2*(ey-E)));c.clip();var g0=c.createRadialGradient(W/2,ey,8,W/2,ey,I);g0.addColorStop(0,'rgba(24,21,28,.5)');g0.addColorStop(.34,'rgba(24,21,28,.44)');g0.addColorStop(.4,'rgba(60,56,70,.16)');g0.addColorStop(.86,'rgba(60,56,70,.22)');g0.addColorStop(.95,'rgba(30,27,36,.42)');g0.addColorStop(1,'rgba(30,27,36,0)');
      c.globalAlpha=i.live?.8:.25+.55*i.f;c.fillStyle=g0;c.fillRect(W/2-I,ey-gap-40,I*2,gap*2+80);c.strokeStyle='rgba(30,27,36,.5)';c.lineWidth=.9;c.beginPath();for(n=0;n<46;n++){a=n*TAU/46+S.chance(n)*.1;c.moveTo(W/2+Math.cos(a)*I*.42,ey+Math.sin(a)*I*.42);c.lineTo(W/2+Math.cos(a)*I*(.6+.3*S.chance(n+3)),ey+Math.sin(a)*I*(.6+.3*S.chance(n+3)));}c.stroke();
      c.fillStyle='rgba(255,252,242,.8)';c.beginPath();c.ellipse(W/2-17,ey-13,9,6,-.5,0,TAU);c.fill();c.restore();}
    c.save();c.beginPath();if(up)c.rect(0,r[1],W,Math.max(0,E-r[1]));else c.rect(0,E,W,K.low-E+4);c.clip();c.lineCap='round';c.strokeStyle=K.paper;
    for(pass=0;pass<3;pass++){c.beginPath();
      for(n=0;n<17;n++){if((n%6===1?2:n%2)!==pass)continue;y=E+d*(11+n*6.5+n*n*.95);bow=d*(30-n*1.2);px=function(u){var q=(u-W/2)/(W/2);return y+bow*q*q+d*2.6*Math.sin(u/37+n*1.7);};
        for(x=-40+70*S.chance(n*2.7+d),m=0;x<W+20;m++){len=70+150*S.chance(n*5.3+m*3.1+d);c.moveTo(x,px(x));for(var v=1;v<=4;v++)c.lineTo(x+len*v/4,px(x+len*v/4));x+=len+14+60*S.chance(n*1.9+m*7.7);}}
      c.globalAlpha=alpha(i)*(i.live?[.3,.24,.5][pass]:[.24,.2,.36][pass]);c.lineWidth=[.9,.7,1.7][pass];c.stroke();}
    c.restore();
    // 속눈썹: 감기는 끝에서 살 쪽으로 말려 올라간다. 판정 밖(틈)으로는 나오지 않는다.
    for(x=10,n=0;x<W;x+=15+S.chance(n)*8,n++){var o=(x-W/2)/(W/2),ln=20+S.chance(n+3)*16,bx=o*17+(S.chance(n+7)-.5)*7;S.taper(c,K,[[x,E+d*2],[x+bx*.25,E+d*ln*.42],[x+bx*.85,E+d*ln*.8],[x+bx*1.9,E+d*ln]],function(t){return Math.max(.3,2.7*(1-t));},{rim:1.3,dry:0,flat:true,fade:i.live?.95:.75});}
    S.taper(c,K,S.path(-10,E+d*4.5,W+10,E+d*4.5,14),function(t,q){return 4.6+1.5*Math.sin(t*9+2)+1.1*Math.sin(t*23);},{rim:i.live?3.4:2.6,dry:0,flat:true,seed:up?4:9});
  }
  S.define(28,'insomnia',{cueWarn:'inkSwell',cueLive:'gateClang',pose:POSE,art:lidArt,build:function(p,k,act,round){
    var out=[],w=Math.max(k.w(104),92),gh=k.pick([42,40,38]),hold=k.pick([60,66,72]),up=p.y>(TOP+H)/2;
    function lids(t,sy,wn){out.push(k.rect(t,wn,hold,0,TOP,W,sy-gh,{sy:sy}));out.push(k.rect(t,wn,hold,0,sy+gh,W,H,{mute:true,quiet:true}));return t+wn+hold;}
    var sy=clamp(p.y+(up?-1:1)*k.pick([96,104,112]),TOP+gh+40,H-gh-30),t=lids(0,sy,w);
    // 눈꺼풀이 열리는 순간 눈동자가 틈을 따라 굴러온다. 틈을 벗어나 위나 아래로 나온다.
    var from=(round%2)?W+50:-50,v=k.pick([4.2,4.6,5])*(from<0?1:-1),pw=Math.max(k.w(56),52);
    out.push(k.disc(t-pw+6,pw,Math.ceil((W+100)/Math.abs(v)),from,sy,gh+8,{vx:v,cueWarn:'countdown',cueLive:'charge'}));
    if(act>0){var sy2=clamp(sy+(sy<(TOP+H)/2?1:-1)*150,TOP+gh+40,H-gh-30);lids(t+Math.ceil((W+100)/Math.abs(v))+10,sy2,Math.max(k.w(90),80));}
    return out;
  }});

  /* S30 순환의 교단: 세 갈래 의식 획이 시계 방향으로 돈다 → 획 사이 빈 칸에 붙어 같이 돈다. */
  function ritualScene(c,q,T,K){
    var st=q.strokes[0];if(!st)return;
    if(K.brush){ // 의식의 눈금: 도는 쪽으로 눕힌 붓점 스물넷과 한가운데의 육망성(1-2 14차 심사 미술: 점선 원과 빈 동그라미가 비어 보였다)
      var z,b,spin=(st.om||0)*T*.5,lean=(st.om>0?1:-1)*.07,hub=15;c.globalAlpha=.6;
      c.beginPath();c.arc(st.px,st.py,150,0,TAU);c.strokeStyle=K.ink;c.lineWidth=1.4;c.globalAlpha=.34;c.stroke();c.globalAlpha=.66;
      for(z=0;z<24;z++){b=z*TAU/24+spin;var big=z%4===0;S.taper(c,K,[[st.px+Math.cos(b)*(big?134:143),st.py+Math.sin(b)*(big?134:143)],[st.px+Math.cos(b+lean*.1)*150,st.py+Math.sin(b+lean*.1)*150],[st.px+Math.cos(b+lean*.3)*(big?169:158),st.py+Math.sin(b+lean*.3)*(big?169:158)]],function(t){return Math.max(.5,(big?4.2:2.2)*Math.sin(Math.PI*(.2+t*.8)));},{rim:2,dry:0,flat:true});}
      c.globalAlpha=1;c.beginPath();c.arc(st.px,st.py,hub+6,0,TAU);c.fillStyle=K.ink;c.fill();c.strokeStyle=K.paper;c.lineWidth=2;c.lineJoin='round';
      for(z=0;z<2;z++){c.beginPath();for(var v=0;v<3;v++){b=spin*2+z*Math.PI+v*TAU/3-Math.PI/2;c[v?'lineTo':'moveTo'](st.px+Math.cos(b)*hub,st.py+Math.sin(b)*hub);}c.closePath();c.stroke();}
      return;}
    c.globalAlpha=.5;c.setLineDash([3,7]);
    c.beginPath();c.arc(st.px,st.py,150,0,TAU);ed(c,K,K.ink,1.4);c.setLineDash([]);
    c.beginPath();c.arc(st.px,st.py,14,0,TAU);c.fillStyle=K.paper;c.globalAlpha=.9;c.fill();ed(c,K,K.ink,2);
  }
  function spokeArt(c,st,i,K){
    var l=i.live?i.bar:S.barAt(st,0),dx=l[2]-l[0],dy=l[3]-l[1];c.globalAlpha=alpha(i);
    if(i.live)S.sweepStroke(c,K,l,st.w*1.04,Math.min(1,(i.k+3)/6),{seed:Math.round(st.t0+dx),tail:86,bend:(st.om>0?1:-1)*9}); // 큰 붓 세 자루가 함께 돈다. 도는 쪽으로 살짝 휜다
    if(!i.live&&!st.quiet){var a=Math.atan2(dy,dx),sw=st.om>0?.5:-.5;c.beginPath();c.arc(st.px,st.py,70,a,a+sw,sw<0);
      var ax=st.px+Math.cos(a+sw)*70,ay=st.py+Math.sin(a+sw)*70,tn=a+sw+(sw<0?-1:1)*Math.PI/2;
      c.moveTo(ax-Math.cos(tn-.5)*9,ay-Math.sin(tn-.5)*9);c.lineTo(ax,ay);c.lineTo(ax-Math.cos(tn+.5)*9,ay-Math.sin(tn+.5)*9);ed(c,K,K.ink,1.8);}
  }
  S.define(29,'p5_cult',{body:0,trail:true,cueWarn:'seal',cueLive:'inkSwell',pose:POSE,scene:ritualScene,art:spokeArt,every:[460,420,380],build:function(p,k,act,round){
    var out=[],px=W/2,py=clamp(p.y-10,360,470),om=k.pick([.0095,.0108,.012])*(round%2?-1:1),turn=k.pick([2.2,2.5,2.8]),w=k.w(104),L=300;
    // 영웅이 두 획의 한가운데에서 시작하도록 맞춘다.
    var a0=Math.atan2(p.y-py,p.x-px)+Math.PI/3;
    for(var n=0;n<3;n++){var a=a0+n*TAU/3;out.push(k.bar(0,w,Math.ceil(turn/Math.abs(om)),px+Math.cos(a)*18,py+Math.sin(a)*18,px+Math.cos(a)*L,py+Math.sin(a)*L,18,{om:om,px:px,py:py,mute:n>0,quiet:n>0}));}
    return out;
  }});

  /* S31 육각 수문장(둥근 부적, 화폭 가운데 쪽): 결계 안으로 들어간다 → 결계가 터지며 번지니 밖으로 → 다시 선 결계 안으로. 안-밖-안. */
  function hexArt(c,st,i,K){
    c.globalAlpha=alpha(i);var r=st.r+(st.dr||0)*i.k;
    // 둥근 부적: 두 겹 원 + 둘레 글자획. 터질 때는 바깥으로 갈라지는 금.
    c.beginPath();c.arc(st.x,st.y,r*.78,0,TAU);c.moveTo(st.x+r*.56,st.y);c.arc(st.x,st.y,r*.56,0,TAU);ed(c,K,K.ink,i.live?2.2:1.4);
    c.beginPath();for(var n=0;n<12;n++){var a=n*TAU/12+.13;c.moveTo(st.x+Math.cos(a)*r*.6,st.y+Math.sin(a)*r*.6);c.lineTo(st.x+Math.cos(a+.12)*r*.74,st.y+Math.sin(a+.12)*r*.74);}ed(c,K,K.ink,1.2);
    if(st.kind!=='safe'){c.beginPath();for(var m=0;m<8;m++){var b=m*TAU/8;c.moveTo(st.x+Math.cos(b)*r*.3,st.y+Math.sin(b)*r*.3);c.lineTo(st.x+Math.cos(b+.2)*r*.55,st.y+Math.sin(b+.2)*r*.55);c.lineTo(st.x+Math.cos(b)*r*.95,st.y+Math.sin(b)*r*.95);}ed(c,K,K.ink,1.5);}
  }
  S.define(30,'p5_archon',{cueWarn:'seal',cueLive:'gateClang',pose:POSE,art:hexArt,every:[470,430,390],build:function(p,k,act){
    var out=[],r=k.pick([72,68,64]),x=clamp(W/2+(p.x-W/2)*.35,r+40,W-r-40),y=clamp(p.y-40,330,470),w=Math.max(k.w(104),90),a=k.pick([30,34,38]);
    out.push(k.safe(0,w,a,x,y,r));
    var t=w+a+k.pick([34,30,26]),grow=k.pick([.5,.56,.62]),burst=44;
    out.push(k.disc(t-k.w(60),k.w(60),burst,x,y,r-6,{dr:grow,cueWarn:'countdown',cueLive:'charge'}));
    var back=Math.max(k.w(100),Math.ceil((r+burst*grow)/1.8)+34);
    out.push(k.safe(t+burst+6,back,a,x,y,r-6));
    if(act>0)out.push(k.disc(t+burst+6+back+a+30-k.w(60),k.w(60),burst,x,y,r-12,{dr:grow,cueWarn:'countdown',cueLive:'charge'}));
    return out;
  }});

  /* S33 오벨리스크: 돌기둥 여섯이 둘러서 솟고 가운데가 무너진다 → 기둥 사이 틈으로 빠져나온다. */
  function obeliskArt(c,st,i,K){
    c.globalAlpha=alpha(i);var x=st.x,y=st.y,r=st.r;
    if(st.core){c.beginPath();for(var n=0;n<5;n++){var a=n*1.3+.4;c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);}ed(c,K,K.ink,i.live?2:1.3);return;}
    var z=Math.round(x*.13+y*.07),late=S.chance(z*3.3)*3,h=i.live?1:.3+.5*i.f;if(i.live&&K.brush){h=i.k<late?.8:1+.34*Math.exp(-(i.k-late)/4)*Math.cos((i.k-late)*.5);if(i.k>=late)S.impact(c,K,x,y+r*.55,i.k-late,r*.9,z);} // 돌기둥이 하나씩 땅을 뚫고 제 키를 넘어 솟았다 내려앉는다
    if(K.brush?S.stampV(c,K,'obelisk',x,y+r*.7-r*1.7*h,r*3.4*h,0,z,false):S.stamp(c,K,'obelisk',x,y+r*.7-r*1.7*h,r*3.4*h,0))return;
    c.beginPath();c.moveTo(x-r*.42,y+r*.55);c.lineTo(x-r*.3,y+r*.55-r*1.5*h);c.lineTo(x,y+r*.55-r*1.9*h);c.lineTo(x+r*.3,y+r*.55-r*1.5*h);c.lineTo(x+r*.42,y+r*.55);c.closePath();
    c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.8);c.beginPath();c.moveTo(x,y+r*.4);c.lineTo(x,y+r*.55-r*1.4*h);ed(c,K,K.gray,1);
  }
  S.define(32,'p5_grand',{props:['obelisk'],cueWarn:'countdown',cueLive:'gateClang',pose:POSE,art:obeliskArt,build:function(p,k,act,round){
    var out=[],R=k.pick([112,108,104]),r=k.pick([30,32,34]),x=clamp(p.x,R+r-20,W-R-r+20),y=clamp(p.y,TOP+R+r,H-R*.6),w=k.w(84),long=k.pick([118,110,102]);
    for(var n=0;n<6;n++){var a=n*TAU/6+(round%2?Math.PI/6:0);out.push(k.disc(n*8,w,long-n*8,x+Math.cos(a)*R,y+Math.sin(a)*R,r,n?{mute:true}:{}));}
    out.push(k.disc(w+long-28-k.w(80),k.w(80),28,x,y,R-r-k.pick([8,6,4]),{core:true,cueLive:'charge'}));
    if(act>0)out.push(k.ring(w+long-k.w(60),k.w(60),70,x,y,R+r+16,18,1.5,-Math.PI/2,1.1,{art:function(){},cueLive:'inkSwell'}));
    return out;
  }});

  /* S34 화로: 배출구 넷이 끓다가 셋이 뿜는다. 안 뿜는 구멍은 한 칸씩 옮겨 간다 → 식은 구멍을 따라간다. */
  // 굴뚝 연기: 아래는 좁고 짙게, 위로 갈수록 넓고 옅게 말려 오른다. 판정이 켜지면 칸 폭을 꽉 채운다.
  function ventSmoke(c,st,i,K){
    if(!K.fx)return false;
    var r=i.rect,x=(r[0]+r[2])/2,w=r[2]-r[0],grow=i.live?1:.2+.62*i.f,top=K.low-(K.low-r[1])*grow,m=i.live?9:7,b,u,y,z,s=st.x0|0;
    c.save();c.beginPath();c.rect(r[0]-(i.live?5:3),r[1]-(i.live?74:20),w+(i.live?10:6),K.low-r[1]+80);c.clip();
    if(i.live){ // 기둥의 몸(1-1 9차 심사: 무늬를 채운 네모 판으로 보였다): 배출구 쪽은 그을음으로 짙고 위로 갈수록 풀려 선 없이 스러진다. 맞는 너비만 양옆의 붓선이 또렷하게 말한다
      var in_=Math.min(1,(i.k+2)/5),l=c.createLinearGradient(0,r[1]-34,0,K.low);l.addColorStop(0,'rgba(36,33,38,0)');l.addColorStop(.16,'rgba(36,33,38,.5)');l.addColorStop(.6,'rgba(30,27,33,.72)');l.addColorStop(1,'rgba(22,19,25,.94)');
      c.globalAlpha=in_*(i.fade!=null?i.fade:1);c.fillStyle=l;c.fillRect(r[0],r[1]-34,w,K.low-r[1]+40);top-=30;
    }
    K.fx.put(c,'splat',x,K.low+2,56,{mid:true,wide:1.5,rot:s,alpha:i.live?.95:.5+.3*i.f}); // 끓는 배출구
    for(b=m-1;b>=0;b--){
      u=((b+i.T*(i.live?.075:.035))%m)/m;y=K.low+6+(top-K.low-6)*u;z=(i.live?104*(.62+.5*(((b*5+(s/90|0)*3)%4)/3)):44+30*i.f)*(.72+.62*u); // 덩이마다 크기가 달라야 무늬로 보이지 않는다
      K.fx.put(c,'smoke',x+Math.sin(u*6+s+i.T*.05)*(i.live?13:5)*(.4+u),y,z,{mid:true,rot:-.62+Math.sin(b*2.4+s)*(i.live?1.1:.5),flip:(b+(s/90|0))%2===1,alpha:(i.live?.55+.45*((b*3+(s/90|0))%3)/2:.34+.36*i.f)*(1-Math.pow(u,i.live?3:4)*(i.live?.96:.75))*Math.min(1,u*8+.3)});
    }
    if(i.live){ // 맞는 너비: 연기와 함께 일렁이는 가는 먹선. 위에서는 연기처럼 풀린다
      var edge=function(rgb,wide,a){var g=c.createLinearGradient(0,r[1]-6,0,r[1]+120);g.addColorStop(0,'rgba('+rgb+',0)');g.addColorStop(1,'rgba('+rgb+','+a+')');c.strokeStyle=g;c.lineWidth=wide;c.stroke();};
      c.globalAlpha=i.fade!=null?i.fade:1;c.lineJoin='round';c.beginPath();for(b=0;b<2;b++)for(y=r[1]-6;y<K.low+12;y+=9){u=(b?r[2]:r[0])+1.5*Math.sin(y*.031+s+b*2-i.T*.09)+.9*Math.sin(y*.083+s*1.3+b);c[y===r[1]-6?'moveTo':'lineTo'](u,y);}
      edge('251,246,232',5.2,.86);edge('24,20,27',2.5,.95);
    }
    c.restore();return true;
  }
  function ventArt(c,st,i,K){
    if(ventSmoke(c,st,i,K))return;
    var r=i.rect,x=(r[0]+r[2])/2;c.globalAlpha=alpha(i);c.beginPath();
    c.ellipse(x,H-10,30,8,0,0,TAU);ed(c,K,K.ink,2);
    var top=i.live?r[1]+26:H-40-(H-r[1]-40)*(.25+.6*i.f);
    if(K.brush){ // 연기: 위로 갈수록 크고 옅은 먹 덩이가 굽이치며 오른다. 흰 동그라미 머리는 쓰지 않는다.
      for(var b=0,m=9;b<m;b++){var u=(b+((i.T*.028)%1))/m,by=H-20+(top-H+20)*u,rr=20+26*u;K.brush.disc(c,x+Math.sin(u*5+i.T*.07+st.x0)*12*u,by,rr,{tone:i.live?'paper':'ink',alpha:(i.live?.3:.24)*(1-.6*u),seed:b,spin:b*1.7+i.T*.015});}
      return;
    }
    // 연기 머리: 기둥 끝에 둥근 그을음 덩이.
    c.beginPath();c.arc(x-12,top-2,16,0,TAU);c.moveTo(x+30,top-6);c.arc(x+12,top-6,18,0,TAU);c.moveTo(x+18,top-22);c.arc(x,top-22,18,0,TAU);
    c.fillStyle=K.paper;c.globalAlpha*=.9;c.fill();c.globalAlpha=alpha(i);ed(c,K,K.ink,i.live?2:1.3);c.beginPath();
    for(var n=-1;n<=1;n++){c.moveTo(x+n*15,H-16);for(var y=H-46;y>top;y-=30)c.quadraticCurveTo(x+n*15+((y/30|0)%2?10:-10),y+15,x+n*15,y);}
    ed(c,K,K.ink,i.live?2.6:1.4);
  }
  function ventScene(c,q,T,K){
    var o=q.strokes.origin;if(!o)return;
    for(var b=0;b<o.safe.length;b++){var t=T-b*o.gap;if(t>=0&&t<o.w+o.a)S.hint(c,K,o.safe[b]*90+45,o.y,30,Math.min(1,t/o.w));}
  }
  S.define(33,'p5_furnace',{body:function(K){return K.fx?0:.5;},trail:true,cueWarn:'inkSwell',cueLive:'charge',pose:POSE,art:ventArt,scene:ventScene,build:function(p,k,act){
    var out=[],w=k.w(96),a=k.pick([26,30,34]),gap=w+a+k.pick([30,24,18]),col=clamp(Math.floor(p.x/90),0,3),dir=col<2?1:-1,beats=act>0?3:2,safe=[];
    for(var b=0;b<beats;b++){var s=clamp(col+dir*(b+1),0,3);if(b===2)s=clamp(col+dir,0,3);safe.push(s);
      for(var n=0;n<4;n++)if(n!==s)out.push(k.rect(b*gap,w,a,n*90+6,TOP+70,n*90+84,H,n===(s+1)%4?{}:{mute:true,quiet:true}));}
    out.origin={safe:safe,gap:gap,w:w,a:a,y:clamp(p.y,TOP+60,H-60)};
    return out;
  }});

  /* S35 첨탑의 신경: 신경 계단이 한쪽으로 올라갔다가 반대쪽으로 뒤집힌다 → 낮은 쪽으로 계단을 넘어간다. */
  function stairArt(c,st,i,K){
    var r=i.rect,x=(r[0]+r[2])/2,top=r[1]+13,sd=Math.round(r[0]/60)*7,up=i.live?Math.min(1,(i.k+3)/8):.3+.5*i.f,y1=K.low+6-(K.low+6-top)*up,n,q;c.globalAlpha=alpha(i)*(i.live?1:.7);
    // 신경 한 가닥이 아래에서 자라 계단 꼭대기에 세포체를 맺는다. 먹 기둥 위에 한지빛으로 뜬다.
    var pts=[];for(q=0;q<=12;q++){var t=q/12;pts.push([x+Math.sin(t*7+sd)*7*(1-t*.4),K.low+6-(K.low+6-y1)*t]);}
    var pale={rim:0,dry:0,col:i.live?K.paper:null,flat:true,fade:.92};
    S.taper(c,K,pts,function(t,q){return 3.9-2.5*t+(S.chance(q+sd)-.5)*1.1;},pale);
    // 가지돌기: 줄기에서 비스듬히 나와 위로 휘며 가늘어지고, 끝에서 한 번 더 갈라진다. 곧은 선 두 개를 꺾은 잔가지는 나무 도형으로 읽혔다(1-1 7차 심사)
    function arm(x0,y0,a,len,w0,bend,deep,k){var p=[[x0,y0]],m=5,g=a,px=x0,py=y0;for(var z=1;z<=m;z++){g+=bend/m;px+=Math.cos(g)*len/m;py+=Math.sin(g)*len/m;p.push([px,py]);}
      S.taper(c,K,p,function(t){return Math.max(.35,w0*(1-t*.86));},pale);if(deep)for(var e=0;e<2;e++)arm(p[2+e][0],p[2+e][1],a+bend*(e?.7:.4)+(e?-1:1)*(.7+S.chance(k+e)*.5),len*(.42+.2*S.chance(k+e+5)),w0*.5,(e?1:-1)*.5,0,k+9);}
    for(n=1;n<12;n++){if(S.chance(n*3+sd)<.3)continue;var b=pts[n],s=n%2?1:-1,z=17+S.chance(n+sd)*13;arm(b[0],b[1],-Math.PI/2+s*(1.15+.35*S.chance(n*5+sd)),z,2.1-n*.08,-s*(.5+.5*S.chance(n*11+sd)),S.chance(n*7+sd)<.55,n+sd);}
    if(up>.95){ // 세포체: 둥근 몸에서 가지돌기 일곱이 뻗고 속에 핵 하나
      for(q=0;q<7;q++){var a=-Math.PI/2+(q-3)*.82+(S.chance(q+sd)-.5)*.4;arm(x+Math.cos(a)*4,top+Math.sin(a)*3.4,a,13+S.chance(q*3+sd)*8,2.5,(S.chance(q*5+sd)-.5)*1.4,0,q);}
      c.beginPath();for(q=0;q<=20;q++){var h=7.2+1.1*Math.sin(q*.9+sd)+.7*Math.sin(q*2.3);a=q*TAU/20;c[q?'lineTo':'moveTo'](x+Math.cos(a)*h,top+Math.sin(a)*h*.86);}c.closePath();c.fillStyle=i.live?K.paper:K.ink;c.fill();c.beginPath();c.arc(x+.6,top-.3,2.7,0,TAU);c.fillStyle=i.live?K.ink:K.paper;c.fill();}
  }
  S.define(34,'p5_neuron',{cueWarn:'laserWarn',cueLive:'laserFire',pose:POSE,art:stairArt,build:function(p,k,act){
    var out=[],w=k.w(110),a=k.pick([26,28,30]),high=p.x<W/2?1:-1,stepH=k.pick([46,50,54]),pc=clamp(Math.floor(p.x/60),0,5),pr=Math.max(1,high>0?5-pc:pc),base=clamp(p.y-40-(5-pr)*stepH,TOP+10,H-130),flips=act>0?3:2,t=0;
    // 첫 계단은 영웅 쪽이 높다(영웅이 계단에 잠긴다) → 낮은 반대쪽으로 넘어가야 한다.
    var cross=Math.max(k.w(150),176);
    for(var f=0;f<flips;f++){
      var dir=f%2?-high:high,ww=f?cross:w;
      for(var col=0;col<6;col++){var rank=dir>0?5-col:col;var top=base+(5-rank)*stepH;if(rank<1||top>H-24)continue;out.push(k.rect(t,ww,a,col*60+1,top,col*60+59,H,col===2?{}:{mute:true,quiet:true}));}
      t+=ww+a+k.pick([10,6,2])-cross;
    }
    return out;
  }});

  /* S36 묘지기: 묘비 둘이 선으로 이어지고, 셋째 묘비가 서면 세모 안이 닫힌다 → 선을 비키되 세모 밖에 선다. */
  function tombArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(st.kind==='disc'){if(K.brush&&S.riser(c,K,'skull',st.x,st.y,30+(i.live?4:0),{tone:i.live?K.paper:K.ink,alpha:i.live?.92:.3+.5*i.f}))return;c.beginPath();c.moveTo(st.x-10,st.y+6);c.lineTo(st.x+10,st.y+6);c.moveTo(st.x,st.y-12);c.lineTo(st.x,st.y+6);ed(c,K,K.ink,1.5);return;}
    var l=i.bar;
    if(K.brush&&S.riser(c,K,'tomb',-400,-400,10,{alpha:0})){ // 묘비 둘을 쇠사슬이 잇는다: 예고 동안 한 고리씩 이어지고, 조여드는 순간 팽팽해진다
      var tight=i.live?Math.min(1,i.k/4):0;
      S.links(c,K,l[0],l[1],l[2],l[3],st.w,i.live?1:.2+.8*i.f,{sag:(1-tight)*9,jolt:i.live&&i.k<9?5*(1-i.k/9):0});c.globalAlpha=i.live?i.fade===undefined?1:i.fade:.6+.4*i.f;
      for(var g=0;g<2;g++)S.riser(c,K,'tomb',l[g*2],l[g*2+1]-5,31,{plate:true,flip:g===1});return;
    }
    for(var e=0;e<2;e++){var x=l[e*2],y=l[e*2+1];c.beginPath();c.moveTo(x-10,y+12);c.lineTo(x-10,y-6);c.arc(x,y-6,10,Math.PI,0);c.lineTo(x+10,y+12);c.closePath();c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.8);}
    c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.setLineDash(i.live?[]:[2,6]);ed(c,K,K.paper,i.live?2:1.2,K.ink);
  }
  S.define(35,'p5_keeper',{risers:['tomb','skull'],cueWarn:'brushStroke',cueLive:'gateClang',pose:POSE,art:tombArt,build:function(p,k,act,round){
    var out=[],w=k.w(84),gap=k.pick([40,36,32]),x=p.x,y=p.y,up=(round%2?1:-1)*(p.y<TOP+170?-1:1)*(p.y>H-170?1:1);if(y+up*150>H-30)up=-1;if(y+up*150<TOP+20)up=1;
    var iron={body:0,trail:true},A=[x-112,y+24],B=[x+112,y-24],C=[clamp(x+(round%2?-20:20),30,W-30),clamp(y+up*150,TOP+20,H-30)],wd=22;
    out.push(k.bar(0,w,18,A[0],A[1],B[0],B[1],wd,iron));out.push(k.bar(gap,w,18,B[0],B[1],C[0],C[1],wd,iron));out.push(k.bar(gap*2,w,18,C[0],C[1],A[0],A[1],wd,iron));
    var cx=(A[0]+B[0]+C[0])/3,cy=(A[1]+B[1]+C[1])/3;
    out.push(k.disc(gap*2+18+k.pick([20,16,12]),k.w(78),24,cx,cy,k.pick([54,58,62]),{cueLive:'inkSwell'}));
    return out;
  }});

  /* S37 명령 고리: 고리 둘이 차례로 조여든다. 열린 쐐기가 서로 어긋나 있다 → 첫 쐐기에서 다음 쐐기로 한 칸 옮긴다. */
  var ORDERS='六環鎖命沙柱崩儀';
  function ringArt(c,st,i,K){
    var R=st.r+st.dr*i.k,n,m;if(R<8)return;c.globalAlpha=alpha(i);
    // 오므라드는 물결: 밖으로 튀는 먹 물살. 눈금처럼 고르던 짧은 줄을 걷었다.
    if(i.live&&K.brush)for(n=0;n<17;n++){var a=st.gap+st.half+.08+(TAU-2*st.half-.16)*(n+.2+.6*S.chance(n+st.t0))/17,z=14+S.chance(n*3)*20,lean=.05+.05*S.chance(n+4);
      S.taper(c,K,[[st.x+Math.cos(a)*(R+2),st.y+Math.sin(a)*(R+2)],[st.x+Math.cos(a+lean)*(R+z*.5),st.y+Math.sin(a+lean)*(R+z*.5)],[st.x+Math.cos(a+lean*2.6)*(R+z),st.y+Math.sin(a+lean*2.6)*(R+z)]],function(t){return Math.max(.4,5.5*(1-t));},{rim:2.2,dry:0,flat:true});}
    // 고리에는 명령이 새겨져 있다: 보스 뒤의 글 고리에서 떼어 온 글자들이 조여들며 따라 돈다(1-2 14차 심사 미술: 고리가 밋밋한 띠였다)
    if(i.live&&K.brush&&R>34){var len=(TAU-2*st.half)*R,count=Math.floor((len-26)/25),turn=(i.k||0)*.0035*(st.quiet?-1:1);c.save();c.fillStyle=K.paper;c.textAlign='center';c.textBaseline='middle';c.font='900 17px "HapilSerif","Noto Serif KR","Batang",serif';
      for(n=0;n<count;n++){var at=st.gap+st.half+(TAU-2*st.half)*((((n+.5)/count+turn)%1+1)%1);var near=Math.min(1,Math.min(at-st.gap-st.half,st.gap-st.half+TAU-at)*R/16);if(near<.15)continue;
        c.save();c.globalAlpha=alpha(i)*.94*near;c.translate(st.x+Math.cos(at)*R,st.y+Math.sin(at)*R);c.rotate(at+Math.PI/2);c.fillText(ORDERS.charAt((n+(st.quiet?3:0))%ORDERS.length),0,1);c.restore();}
      c.restore();c.globalAlpha=alpha(i);}
    c.beginPath();for(m=-1;m<=1;m+=2){var b=st.gap+m*st.half,x=st.x+Math.cos(b)*R,y=st.y+Math.sin(b)*R,tx=-Math.sin(b)*m,ty=Math.cos(b)*m;c.moveTo(x-tx*9+Math.cos(b)*8,y-ty*9+Math.sin(b)*8);c.lineTo(x,y);c.lineTo(x-tx*9-Math.cos(b)*8,y-ty*9-Math.sin(b)*8);}
    ed(c,K,K.mono?K.gray:K.red,2.2);
  }
  S.define(36,'p5_rings',{cueWarn:'seal',cueLive:'inkSwell',pose:POSE,art:ringArt,every:[470,430,390],build:function(p,k,act,round){
    var out=[],cx=W/2,cy=clamp(p.y-40,360,460),speed=k.pick([1.1,1.25,1.4]),R0=330,half=k.pick([.5,.44,.38]),w=k.w(120);
    var a0=Math.atan2(p.y-cy,p.x-cx)+(round%2?-1:1)*.75,turn=(round%2?1:-1)*k.pick([.8,.9,1]),rings=act>0?3:2,space=k.pick([150,138,126]);
    for(var n=0;n<rings;n++)out.push(k.ring(Math.round(n*space/speed),w,Math.ceil((R0-12)/speed),cx,cy,R0,18,-speed,a0+n*turn,half,n?{quiet:true}:{}));
    return out;
  }});

  /* S38 아르벨리아: 시곗바늘이 한 눈금씩 '똑' 하고 넘어온다 → 눈금을 읽고 한 박자 늦게, 지나간 눈금으로 넘어선다. */
  function clockScene(c,q,T,K){
    var st=q.strokes[0];if(!st)return;var x=st.x0,y=st.y0;c.globalAlpha=.55;c.beginPath();
    if(K.brush){for(var z=0;z<12;z++){var b=z*TAU/12,big=z%3===0;S.taper(c,K,[[x+Math.cos(b)*(big?126:132),y+Math.sin(b)*(big?126:132)],[x+Math.cos(b)*141,y+Math.sin(b)*141],[x+Math.cos(b)*(big?158:150),y+Math.sin(b)*(big?158:150)]],function(t){return Math.max(.5,(big?4.4:2.6)*(1-t*.8));},{rim:2,dry:0,flat:true});}return;} // 눈금: 눌렀다 빼는 짧은 붓점, 세 칸마다 굵게
    for(var n=0;n<12;n++){var a=n*TAU/12;c.moveTo(x+Math.cos(a)*132,y+Math.sin(a)*132);c.lineTo(x+Math.cos(a)*(n%3?140:148),y+Math.sin(a)*(n%3?140:148));}
    ed(c,K,K.ink,1.6);c.globalAlpha=.9;c.beginPath();c.arc(x,y,7,0,TAU);c.fillStyle=K.ink;c.fill();
  }
  function handArt(c,st,i,K){
    var l=i.bar,dx=l[2]-l[0],dy=l[3]-l[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,w=st.w;c.globalAlpha=alpha(i)*(i.live?1:.6);
    // 옛 시계의 바늘: 가는 목에서 넓어져 창끝으로 모인다. 가장 넓은 곳이 판정 폭이다.
    c.save();c.translate(l[0],l[1]);c.rotate(Math.atan2(uy,ux));
    // 대성당 시계의 쇠 바늘: 축에서 가늘게 나와 판정 폭까지 벌어지고 창끝으로 모인다. 뒤로는 초승달 추가 달린다
    var h=w*.5,N=Math.max(2,Math.floor((len-96)/50)),q,x0=46,bay=(len-60-x0)/N;
    function body(){
      c.beginPath();c.moveTo(-20,-h*.2);c.lineTo(16,-h*.22);c.quadraticCurveTo(x0-16,-h*.2,x0,-h*.86);
      for(q=0;q<N;q++)c.quadraticCurveTo(x0+bay*(q+.5),-h*1.14,x0+bay*(q+1),-h*.84);
      c.quadraticCurveTo(len-34,-h*.5,len,0);c.quadraticCurveTo(len-34,h*.5,x0+bay*N,h*.84);
      for(q=N-1;q>=0;q--)c.quadraticCurveTo(x0+bay*(q+.5),h*1.14,x0+bay*q,h*.86);
      c.quadraticCurveTo(x0-16,h*.2,16,h*.22);c.lineTo(-20,h*.2);c.closePath();
    }
    c.lineJoin='round';body();c.strokeStyle=K.paper;c.lineWidth=4;c.stroke();c.fillStyle=K.brush&&K.brush.wet?K.brush.wet(c):K.ink;c.fill();c.strokeStyle=K.ink;c.lineWidth=1.3;c.stroke();
    // 새긴 골: 가운데 등줄기 하나와, 마디마다 아몬드꼴 홈을 가는 한지빛으로 판다. 속을 뚫으면 예고의 붉은 물이 비쳐 필름 띠로 읽혔다(1-1 8차 심사)
    c.strokeStyle=K.paper;c.lineCap='round';var deep=c.globalAlpha;c.globalAlpha=deep*.72;c.lineWidth=1.1;c.beginPath();
    for(q=0;q<N;q++){var m=x0+bay*(q+.5),e=bay*.4,v=h*.5;c.moveTo(m-e,0);c.quadraticCurveTo(m,v*1.5,m+e,0);c.moveTo(m-e*.9,-h*.08);c.quadraticCurveTo(m,-v*1.35,m+e*.9,-h*.08);}c.stroke();
    c.globalAlpha=deep*.5;c.lineWidth=.9;c.beginPath();c.moveTo(18,0);c.lineTo(x0+bay*N+30,0);c.stroke();c.globalAlpha=deep*.22;c.lineWidth=h*.34;c.beginPath();c.moveTo(x0,-h*.42);c.lineTo(x0+bay*N,-h*.4);c.stroke();c.globalAlpha=deep; // 등줄기와 윗면에 스친 빛
    c.beginPath();c.arc(-30,0,13,.5,TAU-.5);c.arc(-25,0,9,TAU-.75,.75,true);c.closePath();c.strokeStyle=K.paper;c.lineWidth=3.4;c.stroke();c.fillStyle=K.ink;c.fill();
    c.restore();
    if(!(K.brush&&S.riser(c,K,'gear',l[0],l[1],19,{plate:true,rot:st.t0+(i.live?Math.min(1,i.k/3)*.26:0)}))){c.beginPath();c.arc(l[0],l[1],w*.3,0,TAU);c.fillStyle=K.ink;c.fill();ed(c,K,K.paper,2.4,K.ink);}
  }
  S.define(37,'arbelia',{risers:['gear'],body:0,trail:true,cueWarn:'countdown',cueLive:'gateClang',pose:POSE,scene:clockScene,art:handArt,build:function(p,k,act,round){
    var out=[],cx=W/2,cy=clamp(p.y-70,330,430),L=330,dir=round%2?-1:1,stepA=TAU/12,w=k.w(74),gap=k.pick([34,30,27]),ticks=act>0?6:5;
    // 바늘은 영웅보다 두 눈금 뒤에서 시작해 영웅을 지나 넘어간다.
    var a0=Math.round(Math.atan2(p.y-cy,p.x-cx)/stepA)*stepA-dir*2*stepA;
    for(var n=0;n<ticks;n++){var a=a0+dir*n*stepA;out.push(k.bar(n*gap,w,16,cx,cy,cx+Math.cos(a)*L,cy+Math.sin(a)*L,k.pick([34,38,42])));}
    return out;
  }});
  return {stages:[22,23,25,26,27,28,29,30,32,33,34,35,36,37]};
});
