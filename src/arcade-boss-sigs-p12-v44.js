/* 합일 v44 · 제1부·제2부 보스 고유 대응 15종(S01 S06~S10 S12~S20).
 * 닷츠 52보스 감사표의 '새로 읽을 신호/대응' 한 줄씩을 도형 획으로 옮겼다.
 * 보스마다 동사가 다르다: 사이로 서기·문틈 서기·틈으로 빠지기·멈추기·오르내리기·엇갈려 서기… */
(function(root,factory){
  var S=typeof module==='object'&&module.exports?require('./arcade-boss-sigs-v44.js'):root.HapilBossSigsV44;
  var api=factory(S);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossSigsP12V44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(S){
  'use strict';
  var W=S.W,H=S.H,TAU=Math.PI*2,clamp=S.clamp,TOP=214;
  function side(p){return p.x<W/2?1:-1;}
  function ed(c,K,col,w,under){S.edge(c,K,col,w,under);}
  function alpha(i){return i.live?i.fade===undefined?1:i.fade:.35+.5*i.f;}

  // 도형 위에 얹는 불꽃·칼: 그 보스가 던지는 무기와 같은 그림(S.stamp). 못 받았으면 아래 선 그림이 대신한다.
  function blaze(c,K,i,x,y,h,n){return S.stamp(c,K,'p2_flame',x,y,h*(1+.07*Math.sin(i.T*.45+n*2.1)),.07*Math.sin(i.T*.3+n)+.5*Math.sin(n*5.7));}

  /* 굵은 뿌리 세 가닥이 서로 감기며 뻗는다. 밑동은 굵고 끝은 뾰족하며 마디마다 잔뿌리가 돋는다(1-1 5차 심사: 전에는 꺾은선 세 줄이 겹쳐 철망 같은 마름모 무늬가 났다). 폭은 판정 띠 안이다. */
  function braidRoot(c,K,x0,y0,ux,uy,nx,ny,L,w,i,seed){
    var up=i.live?Math.min(1,(i.k+2)/7):.22+i.f*.5,reach=L*up,n,q,m=Math.max(6,Math.ceil(reach/11)),turn=.052,hair=function(z){z=Math.sin(z*12.9898+seed)*43758.5453;return z-Math.floor(z);};
    var fade=i.live?(i.fade===undefined?1:i.fade):.2+.34*i.f;c.globalAlpha=fade;c.lineJoin='round';
    for(n=0;n<3;n++){
      var left=[],right=[],ph=n*TAU/3+seed;
      for(q=0;q<=m;q++){
        var d=reach*q/m,u=d/L,tip=Math.min(1,(reach-d)/70),o=Math.sin(d*turn*(1+.08*n)+ph)*w*.27+Math.sin(d*.013+ph*2)*w*.05,h=w*(.2-.07*u)*(.28+.72*tip)*tip+(tip>0?.6:0)+(hair(q+n*50)-.5)*w*.045*tip;
        left.push([x0+ux*d+nx*(o+h),y0+uy*d+ny*(o+h)]);right.push([x0+ux*d+nx*(o-h),y0+uy*d+ny*(o-h)]);}
      c.beginPath();c.moveTo(left[0][0],left[0][1]);for(q=1;q<=m;q++)c.lineTo(left[q][0],left[q][1]);for(q=m;q>=0;q--)c.lineTo(right[q][0],right[q][1]);c.closePath();
      for(q=3+n;q<m-2;q+=5){ // 잔뿌리: 마디에서 비스듬히 앞으로 돋는 가는 가시
        var sd=(q+n)%2?1:-1,e=sd>0?left[q]:right[q],ln=w*(.16+.14*hair(q*3+n)),fx=e[0]+ux*ln*1.5+nx*sd*ln*.7,fy=e[1]+uy*ln*1.5+ny*sd*ln*.7;
        c.moveTo(e[0]-ux*4-nx*sd*2,e[1]-uy*4-ny*sd*2);c.quadraticCurveTo(e[0]+nx*sd*ln*.6,e[1]+ny*sd*ln*.6,fx,fy);c.quadraticCurveTo(e[0]+ux*7+nx*sd*ln*.2,e[1]+uy*7+ny*sd*ln*.2,e[0]+ux*5-nx*sd*2,e[1]+uy*5-ny*sd*2);c.closePath();}
      if(i.live){c.strokeStyle=K.paper;c.lineWidth=3.4;c.stroke();}
      c.fillStyle=K.ink;c.fill();
      if(i.live){ // 껍질의 결: 빛 드는 쪽에 마른 획이 많고 그늘 쪽은 먹이 고인다
        var bark=K.brush.pattern(c,'paper','grain');if(bark){c.globalAlpha=.3*fade;c.fillStyle=bark;c.fill();}
        c.strokeStyle=K.paper;
        for(var row=0;row<3;row++){var at=[.2,.4,.72][row],odds=[.62,.44,.24][row];c.lineWidth=[1.5,1.1,.8][row];c.globalAlpha=[.62,.46,.3][row]*fade;c.beginPath();
          for(q=1;q<m-1;q++)if(hair(q*7+n*3+row*31)<odds){var g=at+(hair(q*5+row*17)-.5)*.14;c.moveTo(left[q][0]*(1-g)+right[q][0]*g,left[q][1]*(1-g)+right[q][1]*g);c.lineTo(left[q+1][0]*(1-g)+right[q+1][0]*g,left[q+1][1]*(1-g)+right[q+1][1]*g);}
          c.stroke();}
        c.globalAlpha=fade;}
    }
  }

  /* S01 큰 나무: 뿌리가 땅에서 비스듬히 솟아 엇갈린다 → 두 뿌리가 벌린 갈래 사이에 선다. */
  function rootArt(c,st,i,K){
    var l=i.bar,rise=i.live?1:.25+i.f*.5,x0=l[0],y0=l[1],dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
    if(K.brush){braidRoot(c,K,x0,y0,dx/L,dy/L,nx,ny,L,st.w,i,Math.round(st.t0*3+Math.abs(x0)));return;}
    c.globalAlpha=alpha(i);c.beginPath();
    for(var n=-1;n<=1;n++){
      var segs=Math.max(3,Math.floor(L*rise/24));c.moveTo(x0+nx*n*st.w*.32,y0+ny*n*st.w*.32);
      for(var q=1;q<=segs;q++){var u=q/segs*rise,o=n*st.w*.32*(1-u*.7)+((q+n)%2?7:-7)*(1-u*.5);c.lineTo(x0+dx*u+nx*o,y0+dy*u+ny*o);}
    }
    ed(c,K,K.ink,i.live?4.2:2.2);
    if(!i.live){c.beginPath();c.moveTo(x0,y0);c.lineTo(l[2],l[3]);c.setLineDash([3,6]);ed(c,K,K.gray,1.2);c.setLineDash([]);}
  }
  function root(k,t,w,a,bx,px,py,o){
    // 땅(bx,H+12)에서 (px,py)를 지나 화폭 위쪽 TOP+24 까지.
    var by=H+12,u=(by-(TOP+24))/Math.max(1,by-py),tx=bx+(px-bx)*u;
    return k.bar(t,w,a,bx,by,tx,TOP+24,k.pick([40,44,48]),o);
  }
  S.define(0,'p1_tree',{body:0,trail:true,cueWarn:'inkSwell',cueLive:'brushStroke',pose:[W/2,118],art:rootArt,build:function(p,k,act,round){
    var s=side(p),w=k.w(98),a=k.pick([40,44,48]),out=[],y=clamp(p.y,330,560);
    out.push(root(k,0,w,a,clamp(p.x-s*150,-60,W+60),p.x,y));
    out.push(root(k,k.w(42),w,a,clamp(p.x+s*190,-60,W+60),p.x+s*70,y-30));
    // 2막부터: 늦은 뿌리가 갈래 반대편을 다시 꿰뚫는다. 먼저 솟은 뿌리가 식은 뒤라 그쪽으로 돌아갈 수 있다.
    if(act>0||round%2)out.push(root(k,k.w(42)+a+k.pick([40,34,30]),w,a,clamp(p.x+s*40,-60,W+60),p.x+s*150,y-10));
    return out;
  }});

  /* S06 문지기: 문짝 두 장이 닫힌다 → 문틈에 선다. 다음 문틈은 두 칸 건너에 열린다. */
  function doorArt(c,st,i,K){
    var r=i.rect,left=st.x0<=1,ex=left?r[2]:r[0],w=r[2]-r[0],q,x,y,d=left?-1:1;
    if(!(w>6))return;c.beginPath();c.rect(r[0],r[1],w,r[3]-r[1]);c.clip();c.globalAlpha=alpha(i)*(i.live?1:.5);
    // 널판의 살: 골에서 어두워지고 가운데가 볼록하다. 나뭇결은 세로로 흐르다 옹이를 돌아간다(1-2 16차 심사 미술: 판자가 납작한 색면이었다)
    for(x=ex,q=0;left?x>r[0]:x<r[2];q++){var pw=q?38+S.chance(q+2)*16:46,px=left?x-pw:x,pg=c.createLinearGradient(px,0,px+pw,0),kx=px+pw*(.3+.4*S.chance(q*5+1)),ky=r[1]+90+S.chance(q*3+4)*240,n;
      [[0,.62],[.14,.2],[.42,0],[.72,.12],[1,.66]].forEach(function(o){pg.addColorStop(o[0],'rgba(14,11,14,'+o[1]+')');});c.fillStyle=pg;c.fillRect(px,r[1],pw,K.low-r[1]);
      c.save();c.strokeStyle='rgba(16,12,14,.5)';c.lineWidth=.9;c.beginPath();for(n=1;n<6;n++){var gx=px+pw*n/6+(S.chance(q*7+n)-.5)*3,near=gx-kx,way=near<0?-1:1;c.moveTo(gx,r[1]);for(y=r[1];y<K.low;y+=18){var b=Math.exp(-Math.pow((y-ky)/26,2))*Math.max(0,12-Math.abs(near))*way;c.lineTo(gx+b+Math.sin(y*.021+q+n)*1.6,y);}}c.stroke();
      c.fillStyle='rgba(16,12,14,.6)';c.beginPath();c.ellipse(kx,ky,3.4,8.5,0,0,TAU);c.fill();c.restore();x+=d*pw;}
    // 널판 사이 골: 자로 그은 줄이 아니라 끊기며 떨리는 마른 선
    c.strokeStyle=K.paper;c.lineWidth=1.2;c.save();c.globalAlpha*=.34;c.beginPath();
    for(x=ex+d*46,q=0;left?x>r[0]:x<r[2];x+=d*(38+S.chance(q+3)*16),q++)for(y=r[1];y<K.low;y+=26)if(S.chance(q*9+y)<.74){c.moveTo(x+(S.chance(y+q)-.5)*3,y);c.lineTo(x+(S.chance(y+26+q)-.5)*3,y+24);}
    c.stroke();c.restore();
    // 쇠띠와 못, 문이 맞물리는 가장자리
    for(y=r[1]+62,q=0;y<K.low;y+=128,q++){
      pg=c.createLinearGradient(0,y+4,0,y+30);pg.addColorStop(0,'rgba(12,9,12,.72)');pg.addColorStop(1,'rgba(12,9,12,0)');c.fillStyle=pg;c.fillRect(r[0],y+4,w,26); // 쇠띠가 널판에 드리운 그늘
      S.taper(c,K,S.path(ex,y,left?r[0]-8:r[2]+8,y+(S.chance(q)-.5)*5,24,2),function(t,n){return 8.5+(S.chance(n*3+q)-.5)*1.6;},{rim:i.live?4.4:3,dry:.5,seed:q,flat:true});
      for(x=ex+d*16;left?x>r[0]:x<r[2];x+=d*31){c.beginPath();c.arc(x,y,3.1,0,TAU);c.fillStyle=K.paper;c.fill();c.beginPath();c.arc(x+.8,y+.9,2,0,TAU);c.fillStyle=K.ink;c.fill();}
    }
    S.taper(c,K,S.path(ex+d*7,r[1]-8,ex+d*7,K.low+8,26),function(t,n){return 6.4+(S.chance(n*5)-.5)*1.8;},{rim:i.live?4.4:2.6,dry:.5,flat:true,seed:7});
    if(w>58){x=ex+d*32;y=r[1]+126;c.beginPath();c.arc(x,y,10,0,TAU);c.fillStyle=K.paper;c.fill();c.beginPath();c.arc(x,y,7,0,TAU);c.fillStyle=K.ink;c.fill(); // 문고리
      c.lineCap='round';c.beginPath();c.arc(x,y+17,14,-1.15,Math.PI+1.15);c.strokeStyle=K.paper;c.lineWidth=8;c.stroke();c.strokeStyle=K.ink;c.lineWidth=4.2;c.stroke();}
  }
  S.define(5,'p1_gate',{cueWarn:'countdown',cueLive:'gateClang',pose:[W/2,118],art:doorArt,build:function(p,k,act,round){
    var half=k.pick([35,32,29]),g1=clamp(p.x+side(p)*78,half+16,W-half-16),step=g1<W/2?120:-120,out=[],t=0,slams=act>0?3:2;
    for(var n=0;n<slams;n++){
      var gx=clamp(g1+(n%2?step:0),half+16,W-half-16),w=n?Math.max(k.w(86),78):k.w(104),a=k.pick([24,28,30]);
      out.push(k.rect(t,w,a,0,TOP,gx-half,H));out.push(k.rect(t,w,a,gx+half,TOP,W,H,{mute:true,quiet:true}));
      t+=w+a+6-Math.min(w-78,k.pick([0,6,10]));
    }
    return out;
  }});

  /* S07 발록: 불씨 셋 → 가운데 착지(밖으로) → 번지는 충격 고리의 열린 틈으로 빠진다. */
  function flame(c,x,y,h){
    c.moveTo(x,y-h);c.bezierCurveTo(x+h*.55,y-h*.35,x+h*.5,y+h*.45,x,y+h*.5);
    c.bezierCurveTo(x-h*.5,y+h*.45,x-h*.55,y-h*.2,x-h*.12,y-h*.42);c.quadraticCurveTo(x+h*.05,y-h*.6,x,y-h);
  }
  /* 바닥이 갈라지는 금(1-2 18차 심사 연출·VFX "7스테이지 공격이 작은 돌 하나 놓이는 것 같다"): 가운데에서 밖으로 뾰족하게 꺾여 나가고, 곁가지가 하나씩 돋는다 */
  function rift(c,x,y,a,len,w,seed){
    var n,m=6,L=[],R=[],co=Math.cos(a),si=Math.sin(a),off=0,h=function(z){z=Math.sin(z*12.9898+seed)*43758.5453;return z-Math.floor(z);};
    for(n=0;n<=m;n++){var d=len*n/m,t=w*Math.pow(1-n/m,.8)*(.7+.6*h(n));off+=n?(h(n*3)-.5)*len*.17:0;L.push([x+co*d-si*(off+t),y+si*d+co*(off+t)]);R.push([x+co*d-si*(off-t),y+si*d+co*(off-t)]);}
    c.beginPath();c.moveTo(L[0][0],L[0][1]);for(n=1;n<=m;n++)c.lineTo(L[n][0],L[n][1]);for(n=m;n>=0;n--)c.lineTo(R[n][0],R[n][1]);c.closePath();
    n=2+(h(9)*2|0);var b=a+(h(5)<.5?-.75:.75),z=len*.3;c.moveTo(L[n][0],L[n][1]);c.lineTo(L[n][0]+Math.cos(b)*z,L[n][1]+Math.sin(b)*z);c.lineTo(R[n][0],R[n][1]);c.closePath();c.fill();
  }
  function erupt(c,K,st,i){ // 땅을 뚫고 결정 셋이 솟는다: 금이 먼저 벌어지고, 가운데가 제 키를 넘어 솟구쳤다 가라앉고, 부스러기가 튄다
    var R=st.r,n,k=i.live?i.k:0,pop=i.live?1+.75*Math.exp(-k/4)*Math.cos(k*.38):0,grow=i.live?1:Math.max(0,(i.f-.25)/.75),a0=c.globalAlpha,reach=i.live?R*(1.5+1.5*Math.min(1,k/4)):R*.95*grow,sd=st.x*.37+st.y*.11,ok=false;
    c.fillStyle=K.ink;c.globalAlpha=a0*(i.live?.9:.5);for(n=0;n<7;n++)if(reach>8)rift(c,st.x,st.y+R*.3,n*TAU/7+.4+sd,reach*(.7+.5*Math.abs(Math.sin(sd+n*2.3))),i.live?3.4:1.5,sd+n);c.globalAlpha=a0;
    if(i.live)for(n=-1;n<=1;n+=2)ok=S.stampV(c,K,'p2_flame',st.x+n*R*(.62+.24*S.chance(sd+n)),st.y+R*(.02+.24*S.chance(sd*3+n)),R*(2.1+.8*S.chance(sd*5+n))*(.55+.45*Math.min(1,k/5))*(1+.3*(pop-1)),n*(.3+.3*S.chance(sd*7+n)),sd+n*2)||ok;
    ok=S.stampV(c,K,'p2_flame',st.x,st.y-(i.live?R*.5:4),i.live?R*3.3*pop:R*(.7+1.1*grow),.03*Math.sin(i.T*.4),sd)||ok;
    if(i.live&&k<16&&K.fx&&K.fx.put){var u=k/16;for(n=0;n<8;n++){var t=-Math.PI/2+(n-3.5)*.36+.2*Math.sin(sd+n),d=R*(1+2.6*(1-Math.pow(1-u,2)));K.fx.put(c,'shard'+n%5,st.x+Math.cos(t)*d,st.y+Math.sin(t)*d+R*2.2*u*u,11+n%3*5,{rot:n*1.7+u*7,alpha:a0*(1-u*u)});}}
    return ok;
  }
  function emberArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(K.brush&&K.prop){
      var ok=false,q0;
      if(st.kind==='ring'){var R0=st.r+st.dr*i.k,m0=clamp(Math.round(R0*(TAU-2*st.half)/44),6,26);for(q0=0;q0<m0;q0++){var a0=st.gap+st.half+(TAU-2*st.half)*(q0+.5)/m0;ok=blaze(c,K,i,st.x+Math.cos(a0)*R0,st.y+Math.sin(a0)*R0-6,i.live?40:26,q0)||ok;}}
      else if(st.r>60){for(q0=0;q0<7;q0++){var t0=q0*TAU/7-Math.PI/2;ok=blaze(c,K,i,st.x+Math.cos(t0)*st.r*.62,st.y+Math.sin(t0)*st.r*.62-4,i.live?70:22+22*i.f,q0)||ok;}blaze(c,K,i,st.x,st.y-6,i.live?118*(1+.5*Math.exp(-i.k/5)):34+26*i.f,9);if(i.live){c.fillStyle=K.ink;c.globalAlpha=.85*alpha(i);for(q0=0;q0<9;q0++)rift(c,st.x,st.y,q0*TAU/9+.3,st.r*(.9+.75*Math.min(1,i.k/5))*(.8+.3*Math.abs(Math.sin(q0*2.1))),4.2,q0*3+1);c.globalAlpha=alpha(i);}}
      else ok=erupt(c,K,st,i);
      if(ok)return;
    }
    if(st.kind==='ring'){
      var R=st.r+st.dr*i.k;c.beginPath();
      for(var n=0;n<18;n++){var a=st.gap+st.half+(TAU-2*st.half)*(n+.5)/18;flame(c,st.x+Math.cos(a)*R,st.y+Math.sin(a)*R,7);}
      ed(c,K,K.ink,1.3);
      // 열린 틈 양 끝 꺾쇠
      c.beginPath();for(var m=-1;m<=1;m+=2){var b=st.gap+m*st.half,x=st.x+Math.cos(b)*R,y=st.y+Math.sin(b)*R;c.moveTo(x-8,y-8);c.lineTo(x,y);c.lineTo(x+8,y-8);}
      ed(c,K,K.mono?K.gray:K.red,2.2);return;
    }
    c.beginPath();flame(c,st.x,st.y,st.r*(i.live?.8:.35+.3*i.f));ed(c,K,K.ink,i.live?2.6:1.6);
    if(st.r>60){c.beginPath();for(var q=0;q<6;q++){var t=q*TAU/6+.3;c.moveTo(st.x+Math.cos(t)*st.r*.55,st.y+Math.sin(t)*st.r*.55);c.lineTo(st.x+Math.cos(t)*st.r*.9,st.y+Math.sin(t)*st.r*.9);}ed(c,K,K.gray,1.4);}
  }
  S.define(6,'balrog',{props:['p2_flame'],cueWarn:'inkSwell',cueLive:'charge',pose:[W/2,118],art:emberArt,build:function(p,k,act){
    var out=[],w=k.w(72),cy=clamp(p.y,330,500),cx=W/2,R=k.pick([84,90,96]);
    [[0,0],[-66,22],[66,22]].forEach(function(o,n){out.push(k.disc(n*22,w,20,clamp(p.x+o[0],30,W-30),clamp(p.y+o[1],TOP+30,H-30),30));});
    var t=w+52,lw=k.w(86);
    out.push(k.disc(t,lw,16,cx,cy,R,{cueLive:'gateClang'}));
    var gap=p.x<cx?Math.PI:0;if(act>0)gap=p.y<cy?-Math.PI/2:Math.PI/2;
    out.push(k.ring(t,lw+16,150,cx,cy,R,16,k.pick([2,2.3,2.6]),gap,k.pick([.62,.56,.5]),{mute:true,quiet:true}));
    return out;
  }});

  /* S08 가면: 눈을 뜨면 멈춘다. 그 사이사이 바닥에서 먹이 차오르니 눈 감은 동안 미리 올라가 둔다. */
  function maskScene(c,q,T,K){
    var cmd=S.command(q),open=cmd&&cmd.live,x=W/2,y=92;
    /* 판화로 새긴 가면이 보스 얼굴 옆에 떠 있다(1-2 20차 심사 미술: 도형으로 그린 흰 가면이 보스 얼굴을 덮었다). 눈을 뜨면 커지며 두 눈이 켜지고, 감으면 눈구멍이 먹으로 잠긴다 */
    var b=K.boss,mx=clamp((b?b.x:x)+(b&&b.x>W/2+20?-86:86),44,W-44),my=(b?b.y:y)+34+Math.sin(T*.05)*3,z=open?42:36,tilt=(mx<W/2?-.1:.1)+(open?0:Math.sin(T*.04)*.03);
    if(S.riser(c,K,'mask',mx,my,z,{plate:true,rot:tilt,alpha:open?1:.9})){
      c.translate(mx,my);c.rotate(tilt);
      for(var e=-1;e<=1;e+=2){var ux=z*(e<0?-.425:.413),uy=-z*.19,f=cmd?cmd.f:0;c.beginPath();c.ellipse(ux,uy,z*.2,z*(open?.11:.1),e*.06,0,TAU);c.fillStyle=K.ink;c.fill();
        if(open){c.fillStyle=K.mono?K.paper:K.red;c.globalAlpha=.3;c.beginPath();c.arc(ux,uy,z*.2,0,TAU);c.fill();c.globalAlpha=1;c.beginPath();c.arc(ux,uy,z*.085,0,TAU);c.fill();}
        else if(f>.25){c.fillStyle=K.mono?K.paper:K.red;c.globalAlpha=(f-.25)*1.1;c.beginPath();c.ellipse(ux,uy,z*.16*f,z*.028,0,0,TAU);c.fill();c.globalAlpha=1;}}
      return;
    }
    c.globalAlpha=.92;c.beginPath();c.moveTo(x-50,y-30);c.quadraticCurveTo(x,y-52,x+50,y-30);c.quadraticCurveTo(x+56,y+22,x,y+44);c.quadraticCurveTo(x-56,y+22,x-50,y-30);c.closePath();
    c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,2.4,K.paper);
    for(var n=-1;n<=1;n+=2){
      var ex=x+n*22,ey=y-4;c.beginPath();
      if(open){c.ellipse(ex,ey,13,9,0,0,TAU);c.fillStyle=K.ink;c.fill();c.beginPath();c.arc(ex,ey,3.4,0,TAU);c.fillStyle=K.mono?K.paper:K.red;c.fill();}
      else{c.moveTo(ex-13,ey);c.quadraticCurveTo(ex,ey+(cmd?8*cmd.f:7),ex+13,ey);ed(c,K,K.ink,2.6,K.paper);}
      c.beginPath();c.moveTo(ex-14*n,ey-17-(open?5:0));c.lineTo(ex+10*n,ey-15+(open?4:0));ed(c,K,K.ink,2.2,K.paper);
    }
    c.beginPath();c.moveTo(x-12,y+24);c.quadraticCurveTo(x,y+(open?18:30),x+12,y+24);ed(c,K,K.ink,2,K.paper);
  }
  function tideArt(c,st,i,K){
    var r=i.rect;c.globalAlpha=alpha(i);c.beginPath();
    for(var x=0;x<=W;x+=24){c.moveTo(x,r[1]);c.quadraticCurveTo(x+6,r[1]-9,x+12,r[1]);c.quadraticCurveTo(x+18,r[1]+7,x+24,r[1]);}
    ed(c,K,K.ink,i.live?2.6:1.6);
  }
  S.define(7,'mask',{risers:['mask'],cueWarn:'laserWarn',cueLive:'gateClang',pose:[W/2,96],scene:maskScene,art:tideArt,build:function(p,k,act,round){
    var out=[],w=k.w(64),hold=k.pick([40,46,52]),rest=k.pick([70,62,56]),vy=-k.pick([.55,.62,.7]),gazes=act>0?3:2;
    var span=rest+gazes*(w+hold+rest),floor=clamp(p.y+86,430,H+8),t=rest-(round%2?10:0);
    out.push(k.rect(0,w,span-w,0,floor,W,H+200,{vy:vy,cueWarn:'inkSwell',cueLive:'brushStroke'}));
    for(var n=0;n<gazes;n++,t+=w+hold+rest)out.push(k.hold(t,w,hold));
    return out;
  }});

  /* S09 의료진: 주사기 세 대가 가로로 꽂힌다(가운데 → 아래 → 위). 세로로 한 뼘씩 비킨다. */
  function needleArt(c,st,i,K){
    var l=i.bar,fromLeft=st.from>0,y=l[1],reach=i.live?1:.2+.5*i.f,x0=fromLeft?0:W,x1=fromLeft?W*reach:W-W*reach;
    c.globalAlpha=alpha(i);
    // 예고 동안 화면 끝에서 바늘을 내밀고, 판정이 켜지면 한 번에 가로지른다.
    var run=i.live?Math.min(1,i.k/12):0,out=24+34*i.f+run*(W+40);
    if(S.stamp(c,K,'p1_syringe',fromLeft?out:W-out,y,150,fromLeft?0:Math.PI))return;
    c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);ed(c,K,K.ink,i.live?3:1.6);
    var bx=fromLeft?Math.min(x1,70):Math.max(x1,W-70),d=fromLeft?-1:1;
    c.beginPath();c.rect(Math.min(bx,bx+d*52),y-7,52,14);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);
    c.beginPath();for(var n=1;n<5;n++){c.moveTo(bx+d*n*10,y-7);c.lineTo(bx+d*n*10,y-2);}
    c.moveTo(bx+d*52,y-11);c.lineTo(bx+d*52,y+11);c.moveTo(bx+d*52,y);c.lineTo(bx+d*66,y);c.moveTo(bx+d*66,y-8);c.lineTo(bx+d*66,y+8);ed(c,K,K.ink,1.5);
  }
  S.define(8,'p1_staff',{cueWarn:'countdown',cueLive:'boltRelease',pose:[W/2,118],art:needleArt,build:function(p,k,act,round){
    var y=clamp(p.y,TOP+120,H-90),w=k.w(80),gap=k.pick([38,34,30]),sp=k.pick([56,54,52]),flip=round%2?-1:1,out=[];
    var rows=[0,sp*flip,-sp*flip];if(act>0)rows.push(0);
    rows.forEach(function(dy,n){out.push(k.bar(n*gap,w,20,-20,y+dy,W+20,y+dy,24,{from:n%2?-1:1}));});
    return out;
  }});

  /* S10 루시퍼: 비스듬한 날개 파편이 한 줄 걸러 쏟아진다 → 빗금 사이로 엇갈려 선다. 마지막엔 반대 기울기. */
  function shardArt(c,st,i,K){
    var l=i.bar,dx=l[2]-l[0],dy=l[3]-l[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,odd=S.chance(Math.round(l[0]/37)),sd=Math.round(l[0]/7),FL=236,e;
    // 검은 날개깃이 비스듬히 꽂힌다. 띠 하나에 깃털 몇 장이 앞뒤로 물려 판정 자리를 다 덮는다(1-1: 전에는 빗금 띠 위에 붉은 격자가 겹쳤다).
    c.globalAlpha=alpha(i);
    if(!i.live){e=130+odd*150+i.f*40;S.feather(c,K,l[0]+ux*e,l[1]+uy*e,ux,uy,FL,st.w*.9,sd);return;}
    var slide=Math.min(1,(i.k+1)/5);slide=(1-slide)*-120;
    for(e=len-FL*(.5+odd*.4);e>-FL;e-=FL*.6)S.feather(c,K,l[0]+ux*(e+slide),l[1]+uy*(e+slide),ux,uy,FL,st.w*1.02,sd+Math.round(e));
  }
  S.define(9,'lucifer',{body:0,trail:true,cueWarn:'laserWarn',cueLive:'laserFire',pose:[W/2,118],art:shardArt,build:function(p,k,act){
    var out=[],w=k.w(88),a=20,gap=k.pick([50,46,42]),sp=74,width=k.pick([58,62,66]),slope=.5;
    function set(t,odd,lean){for(var n=-4;n<=4;n++)if((n&1)===odd){var x=p.x+n*sp;out.push(k.bar(t,w,a,x-lean*slope*(p.y+60),-60,x+lean*slope*(H-p.y+60),H+60,width,n===odd?{}:{mute:true,quiet:true}));}}
    set(0,0,1);set(gap,1,1);set(gap*2,0,act>0?-1:1);
    return out;
  }});

  /* S12 벨페고르: 느린 휴지 벽이 내려온다. 접힌 틈은 늦게 펴진다 → 서두르지 말고 틈을 보고 건넌다. */
  // 구겨진 휴지가 빈틈없이 늘어선 벽. 틈 자리의 뭉치는 예고 절반을 지나면 양옆으로 벌어지며 옅어진다.
  function tissueWall(c,st,i,K){
    var r=i.rect,y=(r[1]+r[3])/2,left=st.slot!=null,a=alpha(i),n=0,x,roll=i.live?i.k*.012:0;
    if(!K.brush||!S.stamp(c,K,'tissue',-90,-90,42,0,0))return false;
    c.save();c.beginPath();c.rect(r[0]-3,r[1]-9,r[2]-r[0]+6,r[3]-r[1]+18);c.clip();
    for(var row=0;row<2;row++)for(x=left?r[2]-15-row*13:r[0]+15+row*13;left?x>r[0]-22:x<r[2]+22;x+=left?-27:27,n++)
      S.stamp(c,K,'tissue',x,y+(row?4:-4)+(n%3-1)*2,46,n*2.3+roll*(n%2?1:-1),a*(row?1:.92));
    // 흰 휴지가 밝은 마룻바닥과 같은 명도라 벽으로 읽히지 않았다(1-2 21차 심사 조명): 벽의 아랫배에 먹 그늘을 실어 두루마리처럼 둥글게 세운다
    if(i.live){var sh=c.createLinearGradient(0,r[1]-9,0,r[3]+9);sh.addColorStop(0,'rgba(20,16,15,0)');sh.addColorStop(.42,'rgba(20,16,15,0)');sh.addColorStop(.86,'rgba(20,16,15,.62)');sh.addColorStop(1,'rgba(20,16,15,.3)');c.globalAlpha=a;c.fillStyle=sh;c.fillRect(r[0]-3,r[1]-9,r[2]-r[0]+6,r[3]-r[1]+18);}
    c.restore();
    if(left){ // 지나갈 틈의 두 귀퉁이는 비취색 붓점이다: 안전한 자리는 어느 보스든 같은 빛깔(1-2 19차 심사 UX)
      var ready=i.live?1:clamp((i.f-.5)/.2,0,1);c.globalAlpha=ready*Math.min(1,a*1.2);
      if(ready>0)for(var g=-1;g<=1;g+=2)K.brush.seg(c,st.slot+g*(st.slotHalf-5),y-17,st.slot+g*(st.slotHalf-5),y+17,4.2,{tone:'jade',seed:3+g,one:true,under:.6});c.globalAlpha=a;
    }
    if(!i.live&&left){
      var open=clamp((i.f-.45)/.25,0,1),e=st.slot;
      if(open<1)for(var q=-1;q<=1;q+=2)S.stamp(c,K,'tissue',e+q*(st.slotHalf*.42+open*st.slotHalf*.8),y+q*3,46,q*1.1+open*q,a*(1-open));
    }
    return true;
  }
  function tissueArt(c,st,i,K){
    if(tissueWall(c,st,i,K))return;
    var r=i.rect;c.globalAlpha=alpha(i);c.beginPath();
    for(var x=r[0]+8;x<r[2]-4;x+=22){c.moveTo(x,r[1]+4);c.lineTo(x+7,r[3]-4);c.lineTo(x+14,r[1]+4);}
    ed(c,K,K.paper,1.2,K.ink);
    if(!i.live&&st.slot!=null){
      // 접힌 종이가 예고의 절반을 지나면 펴지며 틈을 보여 준다.
      var open=clamp((i.f-.45)/.25,0,1),h=st.slotHalf*(1-open),e=st.slot;
      if(h>1){c.beginPath();c.rect(e-st.slotHalf,r[1],st.slotHalf*2,r[3]-r[1]);c.fillStyle=K.gray;c.globalAlpha=.5*(1-open);c.fill();c.globalAlpha=1;
        c.beginPath();c.moveTo(e-h,r[1]);c.lineTo(e,r[3]);c.lineTo(e+h,r[1]);ed(c,K,K.ink,1.4);}
    }
  }
  S.define(11,'p2_belphegor',{body:.3,props:['tissue'],cueWarn:'brushStroke',cueLive:'inkSwell',pose:[W/2,118],art:tissueArt,every:[480,430,390],build:function(p,k,act){
    var out=[],w=k.w(132),half=k.pick([33,30,27]),vy=k.pick([1,1.1,1.2]),bands=act>0?2:1;
    for(var n=0;n<bands;n++){
      var y=clamp(p.y-130,TOP+14,H-250)-n*150,slot=clamp(p.x+(n?-1:1)*side(p)*108,half+14,W-half-14),life=Math.ceil((H+30-y)/vy);
      out.push(k.rect(0,w,life,0,y-17,slot-half,y+17,{vy:vy,slot:slot,slotHalf:half}));
      out.push(k.rect(0,w,life,slot+half,y-17,W,y+17,{vy:vy,mute:true,quiet:true}));
    }
    return out;
  }});

  /* S13 레비아탄: 유리칼이 벽에 닿고 꺾여 돌아온다 → 닿을 자리를 읽고 꺾인 길 반대쪽에 선다. */
  function knifeArt(c,st,i,K){
    var l=i.bar,dx=l[2]-l[0],dy=l[3]-l[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,reach=i.live?len:len*(.25+.75*i.f),h=st.w/2;
    c.globalAlpha=alpha(i);
    if(i.live&&K.brush)S.sweepStroke(c,K,l,st.w,Math.min(1,(i.k+3)/6),{seed:st.t0+3,tail:70}); // 칼이 그은 길
    if(i.fade!==undefined)return;
    // 칼이 벽까지 날아가 박힌다. 다음 획은 박힌 자리에서 튕겨 나간다.
    var go=i.live?Math.min(1,i.k/9):0,at=Math.min(len-34,30+go*(len-64));
    if(S.stamp(c,K,'p2_knife',l[0]+ux*at,l[1]+uy*at,104,Math.atan2(uy,ux)-Math.PI/2)){if(i.live&&go===1)S.impact(c,K,clamp(l[2],14,W-14),clamp(l[3],14,H-14),i.k-9,26,st.t0+2);return;}
    c.beginPath();c.moveTo(l[0]-uy*h*.5,l[1]+ux*h*.5);c.lineTo(l[0]+ux*reach,l[1]+uy*reach);c.lineTo(l[0]+uy*h*.5,l[1]-ux*h*.5);c.closePath();
    c.fillStyle=K.paper;c.globalAlpha*=.8;c.fill();c.globalAlpha=alpha(i);ed(c,K,K.ink,1.6);
    c.beginPath();c.moveTo(l[0]+ux*20,l[1]+uy*20);c.lineTo(l[0]+ux*reach*.85,l[1]+uy*reach*.85);ed(c,K,K.gray,1);
    // 벽 접점
    c.beginPath();c.moveTo(l[2]-7,l[3]-7);c.lineTo(l[2]+7,l[3]+7);c.moveTo(l[2]+7,l[3]-7);c.lineTo(l[2]-7,l[3]+7);ed(c,K,K.ink,2.4);
  }
  S.define(12,'p2_leviathan',{body:0,trail:true,cueWarn:'laserWarn',cueLive:'laserFire',pose:[W/2,118],art:knifeArt,build:function(p,k,act){
    // 첫 칼은 영웅 자리를 지나 벽이나 바닥에 닿고, 닿은 자리에서 거울처럼 꺾인다.
    var out=[],w=k.w(86),gap=k.pick([34,30,26]),x=W/2,y=150,bounces=act>0?3:2,width=k.pick([22,24,26]);
    var dx=p.x-x,dy=Math.max(p.y,y+120)-y,len=Math.hypot(dx,dy);dx/=len;dy/=len;
    for(var n=0;n<bounces;n++){
      var tx=dx>0?(W-x)/dx:dx<0?-x/dx:1e9,ty=dy>0?(H-8-y)/dy:dy<0?(TOP-y)/dy:1e9,t=Math.min(tx,ty),ex=x+dx*t,ey=y+dy*t;
      out.push(k.bar(n*gap,w,18,x,y,ex,ey,width));
      if(tx<ty)dx=-dx;else dy=-dy;x=ex;y=ey;
    }
    return out;
  }});

  /* S14 베엘제붑: 식칼이 한 칸씩 썰며 다가온다 → 도망가지 말고 방금 썬 칸으로 넘어선다. */
  function cleaverArt(c,st,i,K){
    var r=i.rect,x=(r[0]+r[2])/2,drop=i.live?1:.12+.3*i.f,y=r[1]+(H-r[1])*drop*.62;
    c.globalAlpha=alpha(i);
    // 예고 동안 위에서 치켜들었다가(살짝 물러났다) 판정과 함께 내리찍는다.
    var chop=i.live?Math.min(1,(i.k+1)/6):0,cy=r[1]+42-10*Math.sin(Math.PI*i.f)*(i.live?0:1)+chop*chop*(H-r[1]-110);
    if(S.stamp(c,K,'cleaver',x,cy,146,Math.PI/2)){if(chop===1)S.impact(c,K,x,cy+84,i.k-5,30,x|0);return;}
    c.beginPath();c.moveTo(x-20,y-58);c.lineTo(x+20,y-58);c.lineTo(x+22,y);c.quadraticCurveTo(x,y+9,x-22,y);c.closePath();
    c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,2);
    c.beginPath();c.rect(x-5,y-96,10,38);c.fillStyle=K.ink;c.fill();
    c.beginPath();c.arc(x+11,y-46,3.2,0,TAU);ed(c,K,K.ink,1.3);
    if(i.live){c.beginPath();for(var n=-1;n<=1;n++){c.moveTo(x+n*16,y+16);c.lineTo(x+n*20,H-10);}c.setLineDash([10,14]);ed(c,K,K.ink,1.5);}
  }
  S.define(13,'p2_beelzebub',{cueWarn:'countdown',cueLive:'gateClang',pose:[W/2,118],art:cleaverArt,build:function(p,k,act,round){
    var out=[],w=k.w(74),gap=k.pick([40,36,32]),a=16,from=(p.x<W/2)!==(round%2===1&&act>0)?5:0,dir=from?-1:1;
    for(var n=0;n<6;n++){var col=from+dir*n;out.push(k.rect(n*gap,w,a,col*60+2,TOP,col*60+58,H));}
    return out;
  }});

  /* S15 아스모데우스: 입맞춤 자리 두 곳. 첫 원에서 버틴 뒤 맞은편 원으로 건너간다. */
  function kissArt(c,st,i,K){
    var x=st.x,y=st.y,u=st.r*.34,col=K.ink;c.globalAlpha=alpha(i);
    // 종이에 찍힌 입술 자국: 대피 자리라 인주색으로 찍고, 판정이 켜지면 한 번 꾹 눌린다.
    if(S.riser(c,K,'lips',x,y,st.r*(i.live?.6+.12*Math.max(0,1-i.k/8):.6),{tone:K.mono?K.ink:K.red,rot:-.12,alpha:i.live?.62:.72}))return;
    c.beginPath();c.moveTo(x-u*1.5,y);c.bezierCurveTo(x-u*.8,y-u*.9,x-u*.3,y-u*.8,x,y-u*.35);c.bezierCurveTo(x+u*.3,y-u*.8,x+u*.8,y-u*.9,x+u*1.5,y);
    c.bezierCurveTo(x+u*.7,y+u*.95,x-u*.7,y+u*.95,x-u*1.5,y);c.closePath();ed(c,K,col,1.8,K.paper);
    c.beginPath();c.moveTo(x-u*1.5,y);c.quadraticCurveTo(x,y+u*.25,x+u*1.5,y);ed(c,K,col,1.2,K.paper);
  }
  S.define(14,'asmodeus',{risers:['lips'],cueWarn:'seal',cueLive:'grooveAccent',pose:[W/2,118],art:kissArt,every:[450,410,370],build:function(p,k,act){
    var out=[],r=k.pick([66,62,58])*(k.compact?.92:1),x1=clamp(p.x+side(p)*82,r+6,W-r-6),y1=clamp(p.y,300,540);
    var w1=k.w(112),a=k.pick([36,40,44]),x2=clamp(x1+(x1<W/2?150:-150),r+6,W-r-6),y2=clamp(y1-64,280,540),w2=Math.max(k.w(104),98);
    out.push(k.safe(0,w1,a,x1,y1,r));out.push(k.safe(w1+a,w2,a,x2,y2,r));
    if(act>0)out.push(k.safe(w1+a+w2+a,w2,a,x1,clamp(y2+96,300,560),r));
    return out;
  }});

  /* S16 탐욕: 인장이 위아래 끝 줄부터 가로로 접혀 든다. 마지막 남은 줄도 닫히니, 먼저 식은 줄로 오르내려 빠진다. */
  var RH=(H-TOP)/4;
  function rowY(n){return TOP+n*RH;}
  var HANJA='"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang","Songti SC","SimSun","Noto Sans CJK KR",serif';
  function sealArt(c,st,i,K){
    var r=i.rect,y=(r[1]+Math.min(r[3],H))/2,x;if(st.hush&&!i.live&&K.hot>0)return;c.globalAlpha=alpha(i); // 지금 서 있으라는 줄에 다음 인장을 미리 놓지 않는다(1-2 17차 심사 UX)
    if(K.hz){ // 탐할 탐 자를 새긴 인장이 줄마다 찍힌다. 판정이 켜지는 순간 위에서 쾅 내려앉는다.
      var slam=i.live?1+.32*Math.max(0,1-i.k/6):.94,n=0;
      // 줄마다 큰 인장 하나, 자리는 줄마다 어긋난다. 같은 도장을 넷씩 늘어놓으면 벽지 무늬로 보였다(1-1 6차 심사)
      n=Math.max(0,Math.round((st.y0-TOP)/RH));x=W*[.27,.72,.4,.64][n%4];
      c.save();c.beginPath();c.rect(r[0]-2,r[1]-6,r[2]-r[0]+4,r[3]-r[1]+12);c.clip();c.translate(x,y);c.rotate([-.07,.05,.09,-.05][n%4]);c.scale(slam,slam);
      K.hz.carved(c,0,0,RH*.92,'貪',{font:HANJA,tone:i.live?'paper':'ink',alpha:i.live?1:.5+.45*i.f});c.restore();
      return;
    }
    for(x=r[0]+45;x<r[2]-20;x+=90){
      c.beginPath();c.rect(x-22,y-22,44,44);ed(c,K,K.ink,i.live?2.6:1.5);
      c.beginPath();c.moveTo(x-13,y-11);c.lineTo(x+13,y-11);c.moveTo(x,y-11);c.lineTo(x,y+13);c.moveTo(x-11,y+2);c.lineTo(x+11,y+2);c.moveTo(x-14,y+13);c.lineTo(x+14,y+13);ed(c,K,K.ink,1.6);
    }
    if(!i.live){c.beginPath();c.moveTo(r[0]+6,st.y0<rowY(1)?r[3]:r[1]);c.lineTo(r[2]-6,st.y0<rowY(1)?r[3]:r[1]);c.setLineDash([8,6]);ed(c,K,K.gray,1.3);c.setLineDash([]);}
  }
  function sealScene(c,q,T,K){
    var o=q.strokes.origin;if(!o)return;
    if(T<o.end-20)S.hint(c,K,o.x,rowY(o.keep)+RH/2,34,Math.min(1,T/60));
    else if(T>=o.end&&T<o.end+o.last+26)S.hint(c,K,o.x,rowY(o.exit)+RH/2,34,1);
  }
  S.define(15,'p2_greed',{scene:sealScene,cueWarn:'countdown',cueLive:'seal',pose:[W/2,118],art:sealArt,build:function(p,k,act){
    var out=[],keep=clamp(Math.floor((p.y-TOP)/RH),1,2),order=keep===1?[3,0,2]:[0,3,1],w=k.w(88),gap=k.pick([30,26,22]),hold=k.pick([56,50,44]);
    var end=w+gap*2+hold,last=k.pick([30,26,22]);
    function row(n,t,wn,a){return k.rect(t,wn,a,0,rowY(n)+2,W,rowY(n)+RH-2);}
    order.forEach(function(n,q){out.push(row(n,q*gap,w,end-q*gap-w));});
    var close=row(keep,end+last-k.w(70),k.w(70),26);close.hush=true;out.push(close);
    if(act>0)out.push(row(order[2],end+last+26+last-k.w(70),k.w(70),26));
    out.origin={keep:keep,exit:order[0],end:end,last:last,x:clamp(p.x,60,W-60)};
    return out;
  }});

  /* S17 맘몬: 금화가 바둑판으로 쏟아진다 → 빈 칸에 섰다가, 방금 떨어진 칸으로 되돌아온다. */
  function coinArt(c,st,i,K){
    var r=i.rect,x=(r[0]+r[2])/2,y=(r[1]+r[3])/2,fall=i.live?0:(1-i.f)*-70;c.globalAlpha=alpha(i);
    if(S.stamp(c,K,'p2_goldcoin',x,y+fall*(1-i.f),i.live?62:40+16*i.f,(1-i.f)*2.2))return;
    for(var n=0;n<3;n++){
      var cy=y+12-n*11+fall*(n+1)*.5;c.beginPath();c.ellipse(x,cy,24,9,0,0,TAU);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);
    }
    c.beginPath();c.rect(x-5,y-15+fall*1.5,10,5);ed(c,K,K.ink,1.2);
  }
  /* 들어갈 칸은 먼저 한지 빛으로 갠다: 방금 금화가 쏟아져 먹으로 덮인 칸에 안전 고리만 뜨니 피할 곳이 검은 칸이었다(1-2 21차 심사 UX) */
  function lit(c,K,x,y,T,f,seed){
    var a=Math.min(1,f*5)*Math.min(1,(1-f)*6),n,u,z;if(!(a>.02)||!K.paper)return;c.save();c.globalAlpha=.84*a;c.fillStyle=K.paper;c.beginPath();
    for(n=0;n<24;n++){u=(n%6)/6*(T-12);z=6+3.5*S.chance(n*7+seed*3);if(n<6)c.lineTo(x+6+u,y+z);else if(n<12)c.lineTo(x+T-z,y+6+u);else if(n<18)c.lineTo(x+T-6-u,y+T-z);else c.lineTo(x+z,y+T-6-u);}
    c.closePath();c.fill();c.restore();
  }
  function coinScene(c,q,T,K){
    var o=q.strokes.origin;if(!o)return;
    for(var b=0;b<o.beats;b++){var t=T-b*o.gap,late=b?o.w-o.gap+20:0,end=o.w+18;if(t>=late&&t<end){var odd=(b&1)===0,f=Math.min(1,(t-late)/Math.max(1,o.w-late)),cx=o.x+(odd?o.dir*o.T:0);lit(c,K,cx,o.y,o.T,(t-late)/(end-late),b);S.hint(c,K,cx+o.T/2,o.y+o.T/2,o.T/2-9,f);}} // 쏟아지는 동안에도 고리는 남는다(28차 심사 UX)
    K.hinted=true; // 앞 박의 금화가 다 쏟아진 뒤에야 다음 칸을 짚는다: 지금 맞는 검은 칸 위에 초록 고리가 떠 있었다(1-2 22차 심사 UX)
  }
  S.define(16,'p2_mammon',{props:['p2_goldcoin'],scene:coinScene,cueWarn:'grooveAccent',cueLive:'seal',pose:[W/2,118],art:coinArt,build:function(p,k,act){
    var out=[],T=92,w=k.w(86),gap=k.pick([64,58,52]),ox=p.x-T/2,oy=clamp(p.y,TOP+T,H-T)-T/2,beats=act>0?4:3;
    for(var b=0;b<beats;b++)for(var gx=-5;gx<=5;gx++)for(var gy=-7;gy<=7;gy++){
      if(((gx+gy)&1)!==(b&1))continue;
      var x0=ox+gx*T,y0=oy+gy*T;if(x0>=W||x0+T<=0||y0+T<=TOP||y0>=H)continue;
      var first=gx===0&&gy===0||gx===1&&gy===0;
      out.push(k.rect(b*gap,w,18,Math.max(0,x0+2),Math.max(TOP,y0+2),Math.min(W,x0+T-2),y0+T-2,first?{own:true}:{own:true,mute:true,quiet:true}));
    }
    // 가까운 옆 칸(화면 안쪽)을 다음 자리로 짚어 준다.
    out.origin={x:ox,y:oy,T:T,gap:gap,w:w,beats:beats,dir:ox+T*2>W?-1:1};
    return out;
  }});

  /* S18 분노: 불길이 ㄷ자로 한 바퀴 돈 뒤 가운데가 터진다 → 먼저 타고 식은 쪽으로 되돌아간다. */
  function burnArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(K.brush&&K.prop){
      var lit=false,u,big=i.live?66:24+22*i.f;
      if(st.kind==='disc'){for(u=0;u<8;u++){var b=u*TAU/8;lit=blaze(c,K,i,st.x+Math.cos(b)*st.r*.66,st.y+Math.sin(b)*st.r*.66-6,big,u)||lit;}blaze(c,K,i,st.x,st.y-8,big*1.45,9);}
      else{var r1=i.rect;c.beginPath();var lick=r1[1]>1&&r1[3]-r1[1]>r1[2]-r1[0]?34:3;c.rect(r1[0]-3,r1[1]-lick,r1[2]-r1[0]+6,r1[3]-r1[1]+lick+3);c.clip();var flat=r1[2]-r1[0]>r1[3]-r1[1],span=flat?r1[2]-r1[0]:r1[3]-r1[1],m=Math.max(1,Math.round(span/74));
        for(u=0;u<m;u++){var z=S.chance(u*3+Math.round(r1[0])),side=(u%2?1:-1)*(.08+.2*z),d1=(u+.5+(S.chance(u*7+1)-.5)*.5)/m*span,wide1=Math.min(1.9,Math.min(r1[2]-r1[0],r1[3]-r1[1])/58);lit=blaze(c,K,i,flat?r1[0]+d1:(r1[0]+r1[2])/2+side*(r1[2]-r1[0]),flat?(r1[1]+r1[3])/2+side*(r1[3]-r1[1]):r1[1]+d1,big*wide1*(u%3===1?.62:.95+.3*z),u*2.3+z*4)||lit;}} // 큰 불길 사이에 작은 불길: 같은 크기를 같은 간격으로 세우면 벽지 무늬였다(1-1)
      if(lit)return;
    }
    c.beginPath();
    if(st.kind==='disc'){for(var n=0;n<7;n++){var a=n*TAU/7;flame(c,st.x+Math.cos(a)*st.r*.55,st.y+Math.sin(a)*st.r*.55,14);}flame(c,st.x,st.y,22);}
    else{var r=i.rect,wide=r[2]-r[0]>r[3]-r[1];
      for(var d=24;d<(wide?r[2]-r[0]:r[3]-r[1]);d+=46)flame(c,wide?r[0]+d:(r[0]+r[2])/2,wide?(r[1]+r[3])/2:r[1]+d,i.live?20:9+8*i.f);}
    ed(c,K,K.ink,i.live?2.2:1.4);
  }
  S.define(17,'p2_wrath',{cueWarn:'inkSwell',cueLive:'charge',pose:[W/2,118],art:burnArt,build:function(p,k,act){
    var out=[],w=k.w(82),a=k.pick([34,36,38]),gap=k.pick([34,31,28]),left=p.x<W/2,col=86,top=250;
    var A=left?[0,top,col,H]:[W-col,top,W,H],B=[0,H-92,W,H],C=left?[W-col,top,W,H]:[0,top,col,H];
    [A,B,C].forEach(function(r,n){out.push(k.rect(n*gap,w,a,r[0],r[1],r[2],r[3]));});
    var t=gap*2+a+k.pick([8,4,0]);
    out.push(k.disc(t,k.w(76),30,W/2,410,k.pick([92,98,104]),{cueLive:'gateClang'}));
    if(act>0)out.push(k.rect(t+k.w(76)+30-k.w(60)+k.pick([34,30,26]),k.w(60),24,A[0],A[1],A[2],A[3]));
    return out;
  }});

  /* S19 교만: 두 전극 사이 전류가 시소처럼 돈다 → 앞질러 달리지 말고 축 가까이 붙어 반대편으로 돈다. */
  function arcArt(c,st,i,K){
    var l=i.live?i.bar:S.barAt(st,0),dx=l[2]-l[0],dy=l[3]-l[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
    c.globalAlpha=alpha(i);
    if(K.brush){ // 전류: 세 틱마다 꺾임이 뒤집히는 한지빛 번개, 두 끝은 전극판
      var px=l[0],py=l[1],flick=(i.T/3|0)&1;
      if(i.live)S.bolt(c,K,l[0],l[1],l[2],l[3],st.w,{beat:i.T/3|0});else
      for(var v=26,m=0;v<=len+1;v+=26,m++){var vv=Math.min(v,len),j=v>=len-13?0:((m+flick)%2?1:-1)*(i.live?8:4)*(1-.5*((m*7)%3)/2),qx=l[0]+ux*vv-uy*j,qy=l[1]+uy*vv+ux*j;K.brush.seg(c,px,py,qx,qy,i.live?3.6:1.8,{tone:'paper',seed:m,under:.9});px=qx;py=qy;}
      var th=Math.atan2(uy,ux);S.stamp(c,K,'p2_electrode',l[0],l[1],46,th+Math.PI);S.stamp(c,K,'p2_electrode',l[2],l[3],46,th);
      K.brush.disc(c,st.px,st.py,9,{tone:'paper'});K.brush.ring(c,st.px,st.py,10,{under:0});
      if(!i.live){var b0=Math.atan2(dy,dx),s1=st.om*st.active,e1=b0+s1,tn=e1+(s1<0?-1:1)*Math.PI/2,hx=st.px+Math.cos(e1)*60,hy=st.py+Math.sin(e1)*60;c.beginPath();c.arc(st.px,st.py,60,b0,e1,s1<0);
        c.moveTo(hx-Math.cos(tn-.5)*10,hy-Math.sin(tn-.5)*10);c.lineTo(hx,hy);c.lineTo(hx-Math.cos(tn+.5)*10,hy-Math.sin(tn+.5)*10);ed(c,K,K.ink,2.2);}
      return;
    }
    c.beginPath();c.moveTo(l[0],l[1]);
    for(var d=14,n=0;d<len;d+=14,n++){var z=(n%2?1:-1)*(i.live?6:3);c.lineTo(l[0]+ux*d-uy*z,l[1]+uy*d+ux*z);}
    ed(c,K,K.paper,i.live?2:1.2,K.ink);
    for(var e=0;e<2;e++){var x=l[e*2],y=l[e*2+1];c.beginPath();c.arc(x,y,9,0,TAU);c.fillStyle=K.ink;c.fill();ed(c,K,K.paper,1.4,K.ink);}
    c.beginPath();c.arc(st.px,st.py,6,0,TAU);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,2);
    if(!i.live){var a0=Math.atan2(dy,dx),sw=st.om*st.active;c.beginPath();c.arc(st.px,st.py,60,a0,a0+sw,sw<0);
      var ax=st.px+Math.cos(a0+sw)*60,ay=st.py+Math.sin(a0+sw)*60,t=a0+sw+(sw<0?-1:1)*Math.PI/2;
      c.moveTo(ax-Math.cos(t-.5)*9,ay-Math.sin(t-.5)*9);c.lineTo(ax,ay);c.lineTo(ax-Math.cos(t+.5)*9,ay-Math.sin(t+.5)*9);ed(c,K,K.ink,1.8);}
  }
  S.define(18,'pride',{body:0,trail:true,cueWarn:'laserWarn',cueLive:'laserFire',pose:[W/2,118],art:arcArt,build:function(p,k,act,round){
    var out=[],px=W/2,py=clamp(p.y-20,330,470),L=230,om=k.pick([.0105,.0118,.013])*(round%2?-1:1),sweep=1.75,w=k.w(96);
    // 전류는 영웅보다 조금 뒤에서 돌기 시작해 영웅 쪽으로 쓸어 온다.
    var a0=Math.atan2(p.y-py,p.x-px)-(om>0?1:-1)*.62;
    out.push(k.bar(0,w,Math.ceil(sweep/Math.abs(om)),px-Math.cos(a0)*L,py-Math.sin(a0)*L,px+Math.cos(a0)*L,py+Math.sin(a0)*L,16,{om:om,px:px,py:py}));
    if(act>0){var a1=a0+om/Math.abs(om)*(sweep+.5),t=w+Math.ceil(sweep/Math.abs(om))+10-k.w(70);
      out.push(k.bar(t,k.w(70),Math.ceil(1.2/Math.abs(om)),px-Math.cos(a1)*L,py-Math.sin(a1)*L,px+Math.cos(a1)*L,py+Math.sin(a1)*L,16,{om:-om,px:px,py:py}));}
    return out;
  }});

  /* S20 연산핵: 일곱 기억 가운데 셋을 되짚는다(식칼 줄 → 양옆 불길 → 금화 원). 나갔다, 돌아왔다, 다시 나간다. */
  function coreArt(c,st,i,K){
    if(st.kind==='safe')return; // 대피 원은 공통 그림만 쓴다. 불길 그림은 네모 판정을 전제로 해 여기서 오류가 났다(12-22)
    if(st.motif==='cleaver')return cleaverArt(c,st,i,K);
    if(st.motif==='coin'){var u=st.r;c.globalAlpha=alpha(i);if(S.stamp(c,K,'p2_goldcoin',st.x,st.y,i.live?u*1.5:u*(.7+.5*i.f),(1-i.f)*2.2))return;for(var n=0;n<3;n++){c.beginPath();c.ellipse(st.x,st.y+10-n*10,u*.42,u*.16,0,0,TAU);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);}return;}
    return burnArt(c,st,i,K);
  }
  function coreScene(c,q,T,K){
    // 연산핵이 다음 기억을 세 점으로 미리 센다. 켜진 기억은 먹이 차고, 다가오는 기억은 테만 진하다(네모 칸은 화면 도구 상자처럼 보였다).
    var x=W/2-26,y=236;
    for(var n=0;n<3;n++){var st=null;for(var j=0;j<q.strokes.length;j++)if(q.strokes[j].beat===n){st=q.strokes[j];break;}
      var state=st?S.stateOf(st,T):0,cx=x+n*26,cy=y+(n===1?3:0);c.globalAlpha=.92;
      if(K.brush){K.brush.disc(c,cx,cy,state===2?9:6.5,{tone:state===2?'ink':'paper',seed:n});if(state===1)K.brush.ring(c,cx,cy,8,{under:.4,seed:n});else if(state!==2)K.brush.ring(c,cx,cy,7,{thin:true,under:0,alpha:.6,seed:n});}
      else{c.beginPath();c.arc(cx,cy,8,0,TAU);c.fillStyle=state===2?K.ink:state===1?K.gray:K.paper;c.fill();ed(c,K,K.ink,1.4);}}
  }
  S.define(19,'p2_core',{props:['cleaver','p2_goldcoin','p2_flame'],cueWarn:'countdown',cueLive:'gateClang',pose:[W/2,118],art:coreArt,scene:coreScene,build:function(p,k,act){
    var out=[],w=k.w(80),gap=k.pick([42,38,34]),x=clamp(p.x,44,W-44),half=40;
    out.push(k.rect(0,w,18,x-half,TOP,x+half,H,{motif:'cleaver',beat:0}));
    out.push(k.rect(gap,w,18,Math.max(0,x-half-96),TOP,x-half,H,{motif:'burn',beat:1}));
    out.push(k.rect(gap,w,18,x+half,TOP,Math.min(W,x+half+96),H,{motif:'burn',mute:true,quiet:true}));
    out.push(k.disc(gap*2+4,w,22,x,clamp(p.y,300,560),k.pick([62,68,74]),{motif:'coin',beat:2}));
    if(act>1)out.push(k.safe(gap*2+4+w+22,Math.max(k.w(100),96),36,clamp(x+(x<W/2?128:-128),70,W-70),clamp(p.y-40,300,540),60,{cueWarn:'seal'}));
    return out;
  }});
  return {stages:[0,5,6,7,8,9,11,12,13,14,15,16,17,18,19]};
});
