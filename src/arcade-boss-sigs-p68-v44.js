/* 합일 v44 · 제6~8부 보스 고유 대응 12종(S40~S51).
 * 닷츠 52보스 감사표의 보스별 한 줄을 도형 획으로 옮겼다. S52(마지막 교주)는 감사표대로 기존 5막을 유지한다. */
(function(root,factory){
  var S=typeof module==='object'&&module.exports?require('./arcade-boss-sigs-v44.js'):root.HapilBossSigsV44;
  var api=factory(S);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilBossSigsP68V44=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(S){
  'use strict';
  var W=S.W,H=S.H,TAU=Math.PI*2,clamp=S.clamp,TOP=214,POSE=[W/2,118];
  function side(p){return p.x<W/2?1:-1;}
  function ed(c,K,col,w,under){S.edge(c,K,col,w,under);}
  function alpha(i){return i.live?i.fade===undefined?1:i.fade:.35+.5*i.f;}
  function none(){}

  /* S40 교주 1차: 가운데로 돌진한 뒤 양옆 호위 장막이 내려온다 → 바깥으로 나갔다가 가운데로 돌아온다. */
  function spearArt(c,st,i,K){
    if(st.curtain){var r0=i.rect,d=st.curtain,ex=d>0?r0[2]:r0[0],arr=i.live?0:1;c.globalAlpha=alpha(i);
      if(!i.live){ex=d>0?st.x1+st.vx*st.active:st.x0+st.vx*st.active;c.beginPath();c.moveTo(d>0?6:W-6,TOP+40);c.lineTo(ex,TOP+40);c.moveTo(ex-d*10,TOP+32);c.lineTo(ex,TOP+40);c.lineTo(ex-d*10,TOP+48);c.setLineDash([5,6]);ed(c,K,K.ink,1.6);c.setLineDash([]);return;}
      // 장막: 천의 주름이 가장자리로 갈수록 촘촘하고, 앞선 끝단이 두껍게 접힌다
      for(var fx=ex-d*20,fn=0;d>0?fx>r0[0]:fx<r0[2];fx-=d*(17+fn*6),fn++)S.taper(c,K,S.path(fx,TOP-6,fx-d*6,K.low+6,34,d*(6+S.chance(fn)*8)),function(t,q){return (.9+1.5*S.chance(fn+2))*(.45+.75*S.chance(q*3+fn));},{rim:0,dry:0,col:K.paper,fade:.62-.05*Math.min(8,fn)});
      var hem=[],hy;for(hy=TOP-6;hy<=K.low+20;hy+=15)hem.push([ex-d*(8+4.2*Math.sin(hy/43+i.k*.16)+2.6*Math.sin(hy/17-i.k*.11)),hy]); // 끝단은 밀려오며 물결친다: 곧은 띠는 널빤지로 보였다(1-2 22차 심사 미술)
      S.taper(c,K,hem,function(t,q){return (5+2.4*Math.sin(t*13+i.k*.13)+1.2*Math.sin(t*37))*Math.min(1,t*9+.05);},{rim:3.4,dry:0,flat:true,seed:3});return;}
    var r=i.rect,n=Math.max(1,Math.round((r[2]-r[0])/40)),tip=i.live?H-12:r[1]+(H-r[1])*(.18+.4*i.f);c.globalAlpha=alpha(i);
    var ly=i.live?S.lunge(st,i.k,7)-84:r[1]+34+22*i.f,quake=i.live&&i.k>6?6*Math.exp(-(i.k-6)/3)*Math.cos((i.k-6)*2.2):0;
    if(i.live&&i.k>=6)S.impact(c,K,(r[0]+r[2])/2,H-26,i.k-6,46,5);
    if(S.stamp(c,K,'p6_lance',(r[0]+r[2])/2,ly+quake,176,Math.PI/2)){for(var g=1;g<n;g++){var o=(g%2?-1:1)*Math.ceil(g/2)*34,drop=i.live?S.lunge(st,Math.max(-1,i.k-1-g%3),7)-84:ly;S.stampV(c,K,'p6_lance',(r[0]+r[2])/2+o,drop-8*Math.ceil(g/2)-22*S.chance(g*4.1)+quake,150,Math.PI/2,g+2,true);}return;} // 앞선 창이 먼저 박히고 곁의 창이 한 박씩 늦게 따라온다
    for(var q=0;q<n;q++){var x=r[0]+(r[2]-r[0])*(q+.5)/n;c.beginPath();c.moveTo(x,r[1]);c.lineTo(x,tip-20);ed(c,K,K.ink,i.live?2.6:1.5);
      c.beginPath();c.moveTo(x-7,tip-22);c.lineTo(x,tip);c.lineTo(x+7,tip-22);c.closePath();c.fillStyle=st.charge?K.ink:K.paper;c.fill();ed(c,K,K.ink,1.3);}
  }
  S.define(39,'chief',{plunge:7,props:['p6_lance'],cueWarn:'grooveAccent',cueLive:'charge',pose:POSE,art:spearArt,build:function(p,k,act,round){
    var out=[],w=k.w(86),a=k.pick([20,22,24]),half=k.pick([54,58,62]),x=clamp(p.x,half+70,W-half-70),gap=k.pick([44,40,36]);
    out.push(k.rect(0,w,a,x-half,TOP,x+half,H,{charge:true}));
    // 돌진이 지나간 뒤 양옆 장막이 화면 끝에서 가운데로 밀려 든다 → 막 식은 돌진 자리로 들어간다.
    var cw=Math.max(k.w(70),62),ca=k.pick([66,62,58]),ct=w+a+4-cw,lw=x-half+12,rw=W-x-half+12;
    out.push(k.rect(ct,cw,ca,-lw,TOP,0,H,{vx:lw/ca,cueLive:'gateClang',curtain:1}));out.push(k.rect(ct,cw,ca,W,TOP,W+rw,H,{vx:-rw/ca,mute:true,quiet:true,curtain:-1}));
    if(round%2)out.push(k.rect(ct+cw+ca+16-k.w(60),k.w(60),a,x-half,TOP,x+half,H,{charge:true}));
    return out;
  }});

  /* S41 성 밖의 악마들: 성문 네 변의 그림자가 한 변씩 돌아가며 덮친다 → 구석에서 ㄱ자로 돌아 나간다. */
  // 뿔 달린 해골 떼가 그 변 바깥에서 두 겹으로 밀고 들어온다. 예고 동안에는 뿔끝만 넘실거리고 판정에서 한꺼번에 덮친다.
  function shadeHorde(c,st,i,K){
    if(!S.riser(c,K,'horn',-200,-200,10,{alpha:0}))return false;
    var r=i.rect,wide=r[2]-r[0]>r[3]-r[1],back=wide?(r[1]<=TOP?-1:1):(r[0]<=0?-1:1),deep=wide?r[3]-r[1]:r[2]-r[0],long=wide?r[2]-r[0]:r[3]-r[1],step=62,n=Math.ceil(long/step)+1;
    var rush=i.live?Math.min(1,.55+i.k/9):.1+.34*i.f,sway=i.T*.09;
    c.save();c.beginPath();c.rect(r[0]-2,r[1]-2,r[2]-r[0]+4,r[3]-r[1]+4);c.clip();
    for(var row=1;row>=0;row--)for(var q=0;q<n;q++){
      var along=(q+(row?.5:0))*step+6*Math.sin(sway+q*1.7+row),out=(1-rush)*(deep*.9+30)+(row?deep*.62:deep*.24)+5*Math.sin(sway*1.6+q*2.3);
      var x=wide?r[0]+along:(back<0?r[2]-deep+deep-out:r[0]+out),y=wide?(back<0?r[3]-out:r[1]+out):r[1]+along;
      S.riser(c,K,'horn',x,y,row?40:44,{plate:true,rot:.16*Math.sin(sway+q*2+row),alpha:(i.live?1:.45+.4*i.f)*(row?.92:1)});
    }
    c.restore();return true;
  }
  function shadeArt(c,st,i,K){
    if(shadeHorde(c,st,i,K))return;
    var r=i.rect,wide=r[2]-r[0]>r[3]-r[1];c.globalAlpha=alpha(i);c.beginPath();
    for(var d=20;d<(wide?r[2]-r[0]:r[3]-r[1]);d+=44){var x=wide?r[0]+d:(r[0]+r[2])/2,y=wide?(r[1]+r[3])/2:r[1]+d;
      c.moveTo(x-12,y+14);c.quadraticCurveTo(x-16,y-12,x-7,y-18);c.lineTo(x-3,y-8);c.lineTo(x+3,y-8);c.lineTo(x+7,y-18);c.quadraticCurveTo(x+16,y-12,x+12,y+14);}
    ed(c,K,K.ink,i.live?2:1.3);
  }
  S.define(40,'p6_demons',{risers:['horn'],cueWarn:'inkSwell',cueLive:'gateClang',pose:POSE,art:shadeArt,build:function(p,k,act,round){
    var out=[],w=k.w(92),a=k.pick([30,32,34]),gap=k.pick([50,46,42]),T=k.pick([104,110,116]),mid=(TOP+H)/2;
    var sides=[[0,TOP,T,H],[0,H-T-20,W,H],[W-T,TOP,W,H],[0,TOP,W,TOP+T+20]];
    // 영웅 쪽 변에서 시작해 한 방향으로 돈다.
    var start=p.y>mid+90?1:p.x<W/2?0:2,dir=round%2?-1:1,n=act>0?5:4;
    for(var q=0;q<n;q++){var r=sides[((start+dir*q)%4+4)%4];out.push(k.rect(q*gap,w,a,r[0],r[1],r[2],r[3]));}
    return out;
  }});

  /* S42 교주 2차: 분신 셋이 돌진을 겨눈다. 둘은 흐려지는 잔상이고 하나만 진짜다 → 남는 선을 읽고 비킨다. */
  function cloneArt(c,st,i,K){
    var l=i.span,dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,x=l[0],y=l[1];
    c.globalAlpha=st.fake?Math.max(0,.8-i.f*1.3):alpha(i);
    var dash=i.live?Math.min(1,(i.k+1)/9):0;
    if(i.live&&K.brush)S.sweepStroke(c,K,i.bar,st.w,Math.min(1,(i.k+4)/7),{seed:st.t0,tail:150,bend:10}); // 돌진이 지나간 큰 붓 자국
    if(i.fade!==undefined)return;
    if(S.stamp(c,K,'chief_alt50',x+dx*dash*.8,y+16+dy*dash*.8,104,0,st.fake?.9:1)){ // 지금 싸우는 그 모습의 분신이다
      if(!i.live)K.brush.seg(c,x+ux*46,y+uy*46+8,x+dx*(.3+.5*i.f),y+dy*(.3+.5*i.f),3,{broken:true,alpha:.8,seed:3});
      return;
    }
    c.beginPath();c.arc(x,y,11,0,TAU);c.moveTo(x-14,y+42);c.quadraticCurveTo(x,y+2,x+14,y+42);ed(c,K,K.ink,st.fake?1.2:2);
    var reach=i.live?1:.3+.5*i.f,ex=x+dx*reach,ey=y+dy*reach;
    c.beginPath();c.moveTo(x+ux*30,y+uy*30);c.lineTo(ex,ey);c.moveTo(ex-ux*14-uy*9,ey-uy*14+ux*9);c.lineTo(ex,ey);c.lineTo(ex-ux*14+uy*9,ey-uy*14-ux*9);
    c.setLineDash(i.live?[]:[5,7]);ed(c,K,K.ink,i.live?3:1.6);c.setLineDash([]);
  }
  /* S42 우두머리 2차: 분신 셋이 보스 곁에서 비스듬히 내리꽂힌다. 진짜 하나만 영웅을 겨누고 둘은 예고 중간에 흩어진다(1차의 곧은 돌진과 다르게). */
  S.define(41,'chief',{actors:['chief_alt50'],body:0,trail:true,cueWarn:'brushStroke',cueLive:'charge',pose:POSE,art:cloneArt,build:function(p,k,act,round){
    var out=[],w=k.w(104),a=k.pick([20,22,24]),bw=k.pick([60,64,68]),runs=act>0?2:1,y=clamp(p.y,330,560);
    for(var q=0;q<runs;q++){
      var t=q*(w+a+k.pick([20,14,8])),real=(round+q+(p.x<W/2?0:2))%3,tx=q?clamp(p.x+(p.x<W/2?90:-90),40,W-40):p.x;
      for(var n=0;n<3;n++){
        var sx=W/2+(n-1)*120,sy=TOP+16,aim=n===real?tx:clamp(tx+(n-real)*130,-40,W+40),u=(H+20-sy)/Math.max(1,y-sy);
        out.push(k.bar(t,w,a,sx,sy,sx+(aim-sx)*u,H+20,bw,n===real?{}:{fake:true,mute:true,quiet:true}));
      }
    }
    return out;
  }});

  /* S43 은회색 승용차: 차가 차선을 따라 내려온다. 옆 차선에도 뒤차가 온다 → 차가 지나간 칸으로 뒤따라 들어간다. */
  function carArt(c,st,i,K){
    var r=i.rect,x=(r[0]+r[2])/2;c.globalAlpha=alpha(i);
    if(!i.live){c.beginPath();c.moveTo(x-18,st.y1+10);c.lineTo(x-30,H);c.moveTo(x+18,st.y1+10);c.lineTo(x+30,H);c.setLineDash([6,8]);ed(c,K,K.ink,1.5);c.setLineDash([]);}
    if(!i.live)c.globalAlpha*=.45; // 기다리는 차는 보스 앞에 선다: 몸을 가리지 않게 옅게, 달려 나올 때 진하게
    if(S.stamp(c,K,'p7_sedan',x,r[3]-40,86,Math.PI/2)){for(var w=-1;w<=1;w+=2)K.brush.seg(c,x+w*22,r[3]-88,x+w*20,r[3]-88-(i.live?92:30+30*i.f),4,{broken:true,alpha:.8,tone:'paper',under:0,seed:w+2});return;}
    var y=r[3]-64;c.beginPath();c.moveTo(x-26,y-52);c.quadraticCurveTo(x-30,y,x-24,y+56);c.quadraticCurveTo(x,y+66,x+24,y+56);c.quadraticCurveTo(x+30,y,x+26,y-52);c.quadraticCurveTo(x,y-60,x-26,y-52);
    c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,2);
    c.beginPath();c.rect(x-18,y-28,36,22);c.rect(x-17,y+14,34,14);ed(c,K,K.ink,1.3);
    c.beginPath();c.ellipse(x-16,y+56,6,4,0,0,TAU);c.ellipse(x+16,y+56,6,4,0,0,TAU);c.fillStyle=K.ink;c.fill();
  }
  S.define(42,'p7_car',{props:['p7_sedan'],cueWarn:'countdown',cueLive:'charge',pose:POSE,art:carArt,build:function(p,k,act){
    var out=[],w=k.w(90),vy=k.pick([6,6.8,7.6]),lane=clamp(Math.floor(p.x/90),0,3),gap=k.pick([46,42,38]),len=150,life=Math.ceil((H-TOP+len+20)/vy);
    function car(t,l,o){if(l>=0&&l<4)out.push(k.rect(t,w,life,l*90+8,TOP-len,l*90+82,TOP,S_add({vy:vy},o)));}
    car(0,lane);car(gap,lane-1,lane>0?null:{mute:true});car(gap,lane+1,lane>0?{mute:true,quiet:true}:null);
    if(act>0)car(gap*2,lane);
    return out;
  }});
  function S_add(a,b){if(b)for(var q in b)a[q]=b[q];return a;}

  /* 고리 위에 걸린 옛 가로등의 등갓. (x,y)는 등불 바로 아래. 쇠 팔이 위로 휘어 올라가 어둠 속으로 사라지고, 등은 조금 흔들린다 */
  function lantern(c,K,x,y,i){
    var sway=Math.sin(i.T*.05)*.05,q;c.save();c.translate(x,y-62);c.rotate(sway);
    var arm=[[0,8]];for(q=0;q<=26;q++){var u=q/26,g=-u*4.9,R=27*(1-.74*u*u);arm.push([-27+19*u*u*-.55+Math.cos(g)*R,-2-3*u+Math.sin(g)*R]);}
    S.taper(c,K,arm,function(t){return 3-1.9*t;},{rim:2.6,dry:0,flat:true}); // 말린 쇠 팔
    S.taper(c,K,[[0,2],[0,14]],function(){return 2.2;},{rim:2.4,dry:0,flat:true});
    function shape(list){c.beginPath();for(q=0;q<list.length;q++)c[q?'lineTo':'moveTo'](list[q][0],list[q][1]);c.closePath();}
    c.lineJoin='round';
    shape([[-9,27],[9,27],[14,51],[-14,51]]);c.strokeStyle=K.ink;c.lineWidth=5;c.stroke();c.fillStyle=K.paper;c.fill(); // 유리
    c.save();c.globalAlpha*=.62;c.fillStyle=K.mono?K.gray:K.red;c.beginPath();c.moveTo(0,31);c.bezierCurveTo(5,38,5.5,42,0,47.5);c.bezierCurveTo(-5.5,42,-5,38,0,31);c.fill();c.restore(); // 심지 불
    c.strokeStyle=K.ink;c.lineWidth=1.5;c.beginPath();c.moveTo(-3.6,27);c.lineTo(-5.6,51);c.moveTo(3.6,27);c.lineTo(5.6,51);c.stroke();
    shape([[0,8],[5,15],[17,23],[20,29],[12,27],[-12,27],[-20,29],[-17,23],[-5,15]]);c.strokeStyle=K.paper;c.lineWidth=3;c.stroke();c.fillStyle=K.ink;c.fill(); // 갓
    shape([[-17,50],[17,50],[11,57],[3,58],[0,64],[-3,58],[-11,57]]);c.stroke();c.fill();
    c.restore();
  }
  /* S44 뒤늦은 그림자: 가로등 불빛이 천천히 옮겨 간다. 불빛 밖은 그림자가 문다 → 불빛을 따라 걷는다. */
  function lampArt(c,st,i,K){
    var x=st.x+st.vx*i.k,y=st.y+st.vy*i.k;c.globalAlpha=alpha(i);
    if(K.brush)return lantern(c,K,x,y-st.r-4,i);
    c.beginPath();c.moveTo(x,y-st.r-34);c.lineTo(x,y-st.r-6);c.moveTo(x-12,y-st.r-34);c.lineTo(x+12,y-st.r-34);c.moveTo(x-9,y-st.r-34);c.lineTo(x-5,y-st.r-24);c.lineTo(x+5,y-st.r-24);c.lineTo(x+9,y-st.r-34);ed(c,K,K.ink,1.8);
    c.beginPath();for(var n=-2;n<=2;n++){c.moveTo(x+n*5,y-st.r-20);c.lineTo(x+n*st.r*.42,y-st.r*.2);}c.setLineDash([3,6]);ed(c,K,K.gray,1);
  }
  S.define(43,'p7_shadow',{cueWarn:'seal',cueLive:'inkSwell',pose:POSE,crest:false,art:lampArt,every:[470,430,390],build:function(p,k,act,round){
    var out=[],r=k.pick([62,58,54]),v=k.pick([.9,1,1.1]),x=clamp(p.x+side(p)*40,r+10,W-r-10),y=clamp(p.y-10,320,540);
    var w=Math.max(k.w(104),88),dist=k.pick([150,165,180]),dir=x<W/2?1:-1,walk=Math.ceil(dist/v);
    out.push(k.safe(0,w,walk,x,y,r,{vx:dir*v,vy:(round%2?-1:1)*v*.35}));
    if(act>0){var x2=x+dir*v*walk,y2=y+(round%2?-1:1)*v*.35*walk;var w2=Math.max(k.w(60),52);out.push(k.safe(w+walk-w2,w2,walk,x2,y2,r,{vx:-dir*v*.8,vy:-(round%2?-1:1)*v*.5,mute:true,quiet:true}));}
    return out;
  }});

  /* S45 세 번의 경보: 열감지 자국 세 곳이 차례로 울리며 번진다 → 자국에서 미리 물러나 번지는 원 사이에 선다. */
  function alarmArt(c,st,i,K){
    var r=st.r+st.dr*i.k;c.globalAlpha=alpha(i);
    c.beginPath();for(var n=1;n<=2;n++)c.arc(st.x,st.y,r*n/3,-.9,.9),c.moveTo(st.x-Math.cos(.9)*r*n/3,st.y+Math.sin(.9)*r*n/3),c.arc(st.x,st.y,r*n/3,Math.PI-.9,Math.PI+.9),c.moveTo(st.x,st.y);
    ed(c,K,K.ink,i.live?2:1.3);
    c.beginPath();c.moveTo(st.x-8,st.y+6);c.quadraticCurveTo(st.x-8,st.y-10,st.x,st.y-10);c.quadraticCurveTo(st.x+8,st.y-10,st.x+8,st.y+6);c.closePath();c.fillStyle=K.ink;c.fill();
  }
  S.define(44,'p7_alarm',{cueWarn:'countdown',cueLive:'laserWarn',pose:POSE,art:alarmArt,build:function(p,k,act,round){
    var out=[],w=k.w(80),r=k.pick([34,36,38]),grow=k.pick([.7,.78,.86]),ring=54,gap=k.pick([40,36,32]),d=k.pick([150,146,142]);
    var x=clamp(p.x,60,W-60),y=clamp(p.y,TOP+70,H-70),dx=x<W/2?1:-1,dy=y>(TOP+H)/2?-1:1;
    [[0,0],[dx*d,0],[0,dy*d]].forEach(function(o,n){out.push(k.disc(n*gap,w,ring,clamp(x+o[0],30,W-30),clamp(y+o[1],TOP+30,H-30),r,{dr:grow}));});
    if(act>0||round%2)out.push(k.disc(3*gap,w,ring,clamp(x+dx*d,30,W-30),clamp(y+dy*d,TOP+30,H-30),r,{dr:grow}));
    return out;
  }});

  /* S46 집행자: 횡단보도 줄이 번갈아 켜지고, 빨간불(눈 그림)에는 멈춘다 → 줄은 자리로, 신호는 행동으로 따로 읽는다. */
  function zebraArt(c,st,i,K){
    var r=i.rect,h=r[3]-r[1],n=0;if(h<8)return;c.globalAlpha=alpha(i);
    // 횡단보도: 붓으로 한 칸씩 칠한 굵은 자국. 칸마다 기울고 끝이 닳았다.
    // 원근을 준다: 윗변·아랫변은 길과 나란하고 옆변만 소실점 쪽으로 눕는다. 칠이 닳아 세로결로 벗겨졌다(반듯한 네모를 줄지어 찍으면 바둑판이었다, 1-1)
    var y0=r[1]+4,y1=r[3]-4,a0=c.globalAlpha;
    for(var x=30;x<W;x+=60,n++){
      var lean=(x-W/2)*.07,z=16+3*S.chance(n+r[1]),q,jx=function(k){return (S.chance(k+n*9+r[1])-.5)*3;};
      c.globalAlpha=a0*(i.live?.72+.22*S.chance(n+r[1]*2):.32);c.fillStyle=K.paper;c.beginPath();c.moveTo(x-lean-z+jx(1),y0+jx(2));c.lineTo(x-lean+z+jx(3),y0+jx(4)*.6);
      for(q=1;q<5;q++)c.lineTo(x-lean+2*lean*q/5+z+jx(4+q),y0+(y1-y0)*q/5);c.lineTo(x+lean+z+jx(10),y1+jx(11)*.6);c.lineTo(x+lean-z+jx(12),y1+jx(13));
      for(q=4;q>0;q--)c.lineTo(x-lean+2*lean*q/5-z+jx(13+q),y0+(y1-y0)*q/5);c.closePath();c.fill();
      c.globalAlpha=a0*.5;c.strokeStyle=K.ink;c.lineWidth=1.1;c.beginPath();for(q=0;q<3;q++){var u=-z+4+(z*2-8)*S.chance(q*5+n+r[1]),f0=.5*S.chance(q+n*3),f1=f0+.3+.3*S.chance(q+n);c.moveTo(x-lean+2*lean*f0+u,y0+(y1-y0)*f0);c.lineTo(x-lean+2*lean*f1+u,y0+(y1-y0)*Math.min(1,f1));}c.stroke();
    }c.globalAlpha=a0;
  }
  function lightScene(c,q,T,K){
    var cmd=S.command(q),x=W-34,y=250;c.globalAlpha=.95;
    if(S.stamp(c,K,'p7_signal',x,y,104,0)){ // 위 등(정지)과 아래 등(이동)에 불빛 얼룩을 얹는다
      if(cmd)K.brush.disc(c,x+11,y-25,13,{tone:K.mono?'paper':'red',alpha:.95});else K.brush.disc(c,x+9,y+34,12,{tone:'paper',alpha:.9});
      return;
    }
    c.beginPath();c.rect(x-15,y-34,30,68);c.fillStyle=K.ink;c.fill();ed(c,K,K.paper,1.4,K.ink);
    c.beginPath();c.arc(x,y-16,9,0,TAU);c.fillStyle=cmd?(K.mono?K.paper:K.red):K.gray;c.fill();
    c.beginPath();c.arc(x,y+16,9,0,TAU);c.fillStyle=cmd?K.gray:K.paper;c.fill();
  }
  S.define(45,'executor',{props:['p7_signal'],cueWarn:'countdown',cueLive:'boltRelease',pose:POSE,scene:lightScene,art:zebraArt,build:function(p,k,act){
    var out=[],w=k.w(84),a=18,band=44,gap=k.pick([54,50,46]),hold=k.pick([34,40,46]),y0=clamp(p.y,TOP+band,H-band)-band/2,beats=act>0?4:3,t=0;
    for(var b=0;b<beats;b++){
      for(var n=-9;n<=9;n++){if((n&1)!==(b&1))continue;var y=y0+n*band;if(y+band<=TOP||y>=H)continue;
        out.push(k.rect(t,w,a,0,Math.max(TOP,y+1),W,y+band-1,n===(b&1)?{own:true}:{own:true,mute:true,quiet:true}));}
      if(b===0){out.push(k.hold(w+a+4-k.w(60)+0,k.w(60),hold,{cueWarn:'laserWarn',cueLive:'gateClang'}));t+=hold+8;}
      t+=gap;
    }
    return out;
  }});

  /* S47 전자칩: ㄱ자 회로가 영웅 자리에서 꺾이고, 회로 안쪽에 전류가 찬다 → 꺾인 접점을 돌아 바깥으로 나간다. */
  // 신경줄: 굽이치는 세 가닥과 매듭. 안쪽 칸에는 거미줄이 쳐진다.
  /* 켜진 신경 다발: 여러 가닥을 꼰 굵은 줄 하나가 판정 폭을 채운다. 신호가 지나는 자리의 가닥이 하얗게 달아오르고, 군데군데 풀린 올이 삐져나온다 */
  function axon(c,K,l,L,ux,uy,w,i){
    var step=12,n=Math.max(3,Math.round(L/step)),h=w*.5,q,x,a,pulse=(i.k*.9)%14;step=L/n;
    c.save();c.translate(l[0],l[1]);c.rotate(Math.atan2(uy,ux));c.lineJoin=c.lineCap='round';
    for(q=1;q<n;q++)if(S.chance(q*7+l[0]+l[3])<.3){var s=S.chance(q*2+l[1])<.5?1:-1,z=7+9*S.chance(q*4);x=step*q;S.taper(c,K,S.path(x,s*h*.6,x+20+12*S.chance(q),s*(h+z),4,s*(5+4*S.chance(q*6))),function(t){return 1.9*(1-t)+.3;},{rim:1.8,dry:0,flat:true});} // 풀린 올
    function lobe(grow){c.beginPath();c.moveTo(x-8-grow,-a*.72);c.bezierCurveTo(x-5,-a*1.16-grow,x+4,-a*1.1-grow,x+7,-a*.6);c.bezierCurveTo(x+11,-a*.1,x+13,a*.3,x+19+grow,a*.72);c.bezierCurveTo(x+16,a*1.16+grow,x+7,a*1.1+grow,x+4,a*.6);c.bezierCurveTo(x,a*.1,x-2,-a*.3,x-8-grow,-a*.72);c.closePath();}
    c.fillStyle=K.paper;a=h;for(q=0;q<n;q++){x=step*q;lobe(2);c.fill();}
    for(q=0;q<n;q++){x=step*q;a=h*(.94+.1*S.chance(q*3+l[0]));var hot=Math.abs((q%14)-pulse),lit=hot<1.2;
      lobe(0);c.fillStyle=lit?K.paper:K.brush.wet?K.brush.wet(c):K.ink;c.fill();c.strokeStyle=K.ink;c.lineWidth=1.5;c.stroke();
      c.strokeStyle=lit?K.ink:K.paper;c.globalAlpha*=.62;c.lineWidth=1;c.beginPath();c.moveTo(x-1,-a*.7);c.bezierCurveTo(x+4,-a*.2,x+6,a*.2,x+11,a*.66);c.stroke();c.globalAlpha/=.62;}
    c.restore();
  }
  function nerve(c,st,i,K){
    if(!S.riser(c,K,'web',-200,-200,10,{alpha:0}))return false;
    var tone=i.live?K.paper:K.ink,n;
    if(st.kind==='rect'){
      var r=i.rect,w=r[2]-r[0],h=r[3]-r[1],nx=Math.max(1,Math.round(w/104)),ny=Math.max(1,Math.round(h/104)),z=Math.max(w/nx,h/ny)*.58;
      c.save();c.beginPath();c.rect(r[0],r[1],w,h);c.clip();
      for(var a=0;a<nx;a++)for(var b=0;b<ny;b++)S.riser(c,K,'web',r[0]+w*(a+.5)/nx,r[1]+h*(b+.5)/ny,z*(i.live?1:.7+.3*i.f),{tone:tone,rot:(a*2+b)*1.3+(i.live?i.k*.01:0),flip:(a+b)%2===1,alpha:i.live?.9:.25+.45*i.f});
      c.restore();return true;
    }
    var l=i.bar,dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,m=Math.max(3,Math.ceil(L/14));
    if(i.live){axon(c,K,l,L,ux,uy,st.w,i);S.riser(c,K,'web',l[2],l[3],37,{plate:true,rot:i.T*.02});return true;}
    for(n=-1;n<=1;n++){c.beginPath();
      for(var q=0;q<=m;q++){var u=L*q/m,o=n*5+3.4*Math.sin(u*.075+n*2+i.T*(i.live?.35:.12));c[q?'lineTo':'moveTo'](l[0]+ux*u-uy*o,l[1]+uy*u+ux*o);}
      c.globalAlpha=i.live?1:.4+.5*i.f;ed(c,K,tone,n?1.5:2.4,i.live?K.ink:K.paper);}
    for(n=0;n<2;n++)S.riser(c,K,'web',l[n*2],l[n*2+1],22,{plate:true,rot:i.T*.03+n,alpha:i.live?1:.5+.5*i.f});
    return true;
  }
  function traceArt(c,st,i,K){
    if(nerve(c,st,i,K))return;
    c.globalAlpha=alpha(i);
    if(K.brush&&i.live&&st.kind==='bar'){S.bolt(c,K,i.bar[0],i.bar[1],i.bar[2],i.bar[3],st.w*.62,{beat:i.T/3|0});return;} // 회로를 달리는 전류
    if(K.brush&&i.live&&st.kind==='rect'){var z=i.rect,zw=z[2]-z[0],zh=z[3]-z[1],bt=i.T/4|0;for(var g=0;g<5;g++){var gx=z[0]+zw*S.chance(g*3+bt),gy=z[1]+zh*S.chance(g*5+bt+2),ga=TAU*S.chance(g+bt*2),gl=34+40*S.chance(g*7+bt);c.save();c.beginPath();c.rect(z[0],z[1],zw,zh);c.clip();S.taper(c,K,[[gx,gy],[gx+Math.cos(ga)*gl*.4,gy+Math.sin(ga)*gl*.4],[gx+Math.cos(ga+.7)*gl*.7,gy+Math.sin(ga+.7)*gl*.7],[gx+Math.cos(ga)*gl*1.2,gy+Math.sin(ga)*gl*1.2]],function(t){return Math.max(.4,2.6*(1-t));},{rim:0,dry:0,col:K.paper,fade:.85});c.restore();}return;}
    if(st.kind==='rect'){var r=i.rect;c.beginPath();for(var y=r[1]+10;y<r[3];y+=20){c.moveTo(r[0],y);c.lineTo(r[2],y);}for(var x=r[0]+10;x<r[2];x+=20){c.moveTo(x,r[1]);c.lineTo(x,r[3]);}ed(c,K,K.ink,i.live?1.4:.9);return;}
    var l=i.bar;c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);ed(c,K,K.paper,i.live?3.4:1.8,K.ink);
    c.beginPath();for(var u=.12;u<1;u+=.16){var mx=l[0]+(l[2]-l[0])*u,my=l[1]+(l[3]-l[1])*u;c.moveTo(mx+5,my);c.arc(mx,my,5,0,TAU);}c.fillStyle=K.ink;c.fill();
    for(var e=0;e<2;e++){c.beginPath();c.rect(l[e*2]-6,l[e*2+1]-6,12,12);c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);}
  }
  S.define(46,'p8_chip',{risers:['web'],cueWarn:'laserWarn',cueLive:'laserFire',pose:POSE,art:traceArt,build:function(p,k,act,round){
    var out=[],w=k.w(86),wd=30,x=clamp(p.x,70,W-70),y=clamp(p.y,TOP+70,H-90),left=p.x<W/2,ex=left?-20:W+20,gap=k.pick([36,32,28]);
    out.push(k.bar(0,w,20,ex,y,x,y,wd,{body:0,trail:true}));out.push(k.bar(0,w,20,x,H+20,x,y,wd,{mute:true,quiet:true,body:0,trail:true}));
    // 회로 안쪽(벽 쪽 아래 칸)에 전류가 찬다.
    out.push(k.rect(gap+20,w,26,left?0:x+wd/2,y+wd/2,left?x-wd/2:W,H,{cueLive:'inkSwell'}));
    var x2=clamp(x+(left?1:-1)*86,40,W-40),y2=clamp(y-86,TOP+30,H-60),ex2=left?W+20:-20;
    out.push(k.bar(gap*2+30,w,20,ex2,y2,x2,y2,wd,{body:0,trail:true}));out.push(k.bar(gap*2+30,w,20,x2,TOP-20,x2,y2,wd,{mute:true,quiet:true,body:0,trail:true}));
    if(act>0)out.push(k.rect(gap*3+50,w,26,left?x2+wd/2:0,TOP,left?W:x2-wd/2,y2-wd/2,{cueLive:'inkSwell'}));
    return out;
  }});

  /* S48 악몽 군집체: 두 자아가 위아래 두 줄에서 서로 반대로 쓸고 지나간다 → 엇갈리는 틈으로 길게 빠져나간다. */
  function selfArt(c,st,i,K){
    var x=st.x+st.vx*i.k,y=st.y;c.globalAlpha=alpha(i);
    // 반은 희고 반은 검은 가면이 지나온 쪽으로 제 얼굴을 흘리며 쓸고 간다.
    if(S.riser(c,K,'mask',-200,-200,10,{alpha:0})){
      var go=st.vx>0?1:-1,tilt=go*(.1+.05*Math.sin(i.T*.12)),peek=i.live?0:clamp(1-i.f*1.4,0,1)*18;c.globalAlpha=1;
      for(var g=3;g>0;g--)S.riser(c,K,'mask',x-go*(g*st.r*.62),y+Math.sin(i.T*.1+g)*3,st.r*(.92-.1*g),{flip:go<0,rot:tilt*1.6,alpha:(i.live?.5:.22)/g});
      S.riser(c,K,'mask',x-go*peek,y,st.r*.98,{plate:true,flip:go<0,rot:tilt,alpha:i.live?1:.5+.5*i.f});return;
    }
    c.beginPath();c.arc(x,y,st.r,0,TAU);ed(c,K,K.ink,i.live?3.2:1.8);
    c.beginPath();for(var t2=1;t2<=3;t2++){c.moveTo(x-(st.vx>0?1:-1)*(st.r+t2*12),y-st.r*.5+t2*8);c.lineTo(x-(st.vx>0?1:-1)*(st.r+t2*12+26),y-st.r*.5+t2*8);}ed(c,K,K.ink,1.4);
    c.beginPath();c.arc(x,y-st.r*.2,st.r*.36,0,TAU);ed(c,K,K.ink,1.8);
    c.beginPath();c.arc(x-st.r*.14,y-st.r*.24,3,0,TAU);c.arc(x+st.r*.14,y-st.r*.24,3,0,TAU);c.fillStyle=K.ink;c.fill();
    c.beginPath();c.moveTo(x-st.r*.5,y+st.r*.6);c.quadraticCurveTo(x,y,x+st.r*.5,y+st.r*.6);ed(c,K,K.ink,1.6);
    if(!i.live){var d=st.vx>0?1:-1;c.beginPath();c.moveTo(x+d*(st.r+8),y);c.lineTo(x+d*(st.r+44),y);c.moveTo(x+d*(st.r+34),y-8);c.lineTo(x+d*(st.r+44),y);c.lineTo(x+d*(st.r+34),y+8);ed(c,K,K.ink,1.8);}
  }
  S.define(47,'p8_collective',{body:.7,risers:['mask'],cueWarn:'brushStroke',cueLive:'inkSwell',pose:POSE,art:selfArt,build:function(p,k,act,round){
    var out=[],w=k.w(96),r=k.pick([44,47,50]),v=k.pick([1.9,2.1,2.3]),y=clamp(p.y,TOP+r*2+20,H-r*2-20),life=Math.ceil((W+r*2)/v),flip=round%2?-1:1;
    out.push(k.disc(0,w,life,flip>0?-r:W+r,y-r+6,r,{vx:flip*v}));out.push(k.disc(0,w,life,flip>0?W+r:-r,y+r-6,r,{vx:-flip*v,mute:true}));
    if(act>0)out.push(k.disc(k.pick([70,64,58]),w,life,flip>0?-r:W+r,clamp(y+r*3,TOP+r,H-r),r,{vx:flip*v}));
    return out;
  }});

  /* S49 세뇌된 장로: 설교의 파문이 번진다(열린 쪽을 먼저 본다) → 그쪽 결계에 들어가 설교가 끝날 때까지 멈춘다. */
  function sermonArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(st.kind==='safe'){c.beginPath();c.moveTo(st.x-16,st.y+8);c.lineTo(st.x,st.y+2);c.lineTo(st.x+16,st.y+8);c.moveTo(st.x-16,st.y+8);c.lineTo(st.x-16,st.y-10);c.lineTo(st.x,st.y-16);c.lineTo(st.x+16,st.y-10);c.lineTo(st.x+16,st.y+8);c.moveTo(st.x,st.y-16);c.lineTo(st.x,st.y+2);ed(c,K,K.ink,1.6);return;}
    var R=st.r+st.dr*i.k;c.beginPath();
    for(var n=0;n<14;n++){var a=st.gap+st.half+(TAU-2*st.half)*(n+.5)/14;c.moveTo(st.x+Math.cos(a)*(R-6),st.y+Math.sin(a)*(R-6));c.lineTo(st.x+Math.cos(a+.05)*(R+6),st.y+Math.sin(a+.05)*(R+6));}
    ed(c,K,K.paper,1.3,K.ink);
  }
  S.define(48,'p8_brainwashed_elder',{cueWarn:'inkSwell',cueLive:'grooveAccent',pose:POSE,art:sermonArt,every:[470,430,390],build:function(p,k,act,round){
    var out=[],bx=W/2,by=150,speed=k.pick([1.7,1.9,2.1]),w=k.w(110),half=k.pick([.34,.3,.26]);
    // 열린 쪽은 영웅 반대편 아래 대각선.
    var gapA=Math.PI/2+(p.x<W/2?-1:1)*k.pick([.5,.55,.6]),life=Math.ceil(620/speed),r=k.pick([60,56,52]);
    out.push(k.ring(0,w,life,bx,by,40,20,speed,gapA,half));
    var sx=clamp(bx+Math.cos(gapA)*330,r+8,W-r-8),sy=clamp(by+Math.sin(gapA)*330,300,H-r-20),t=w+Math.ceil(300/speed),hold=k.pick([36,42,48]);
    out.push(k.safe(t-Math.max(k.w(100),90)+40,Math.max(k.w(100),90),hold,sx,sy,r,{cueWarn:'seal'}));
    out.push(k.hold(t-k.w(64)+40,k.w(64),hold,{mute:true}));
    return out;
  }});

  /* S50 한리안과 백이온: 한리안의 장판이 한쪽 절반을 덮고, 백이온이 가운데 솔기를 길게 벤 뒤, 반대 절반이 덮인다. 건넜다가, 솔기를 피하고, 되건넌다. */
  function unionArt(c,st,i,K){
    c.globalAlpha=alpha(i);
    if(st.kind==='bar'){var l=i.bar,reach=i.live?1:.2+.6*i.f;c.beginPath();c.moveTo(l[0]-8,l[1]);c.lineTo(l[0],l[1]+(l[3]-l[1])*reach);c.lineTo(l[0]+8,l[1]);c.closePath();c.fillStyle=K.paper;c.fill();ed(c,K,K.ink,1.6);return;}
    var r=i.rect,x=(r[0]+r[2])/2;
    if(S.riser(c,K,'hexagram',x,(Math.max(0,r[1])+H)/2,Math.min(118,(r[2]-r[0])*.62),{tone:i.live?K.paper:K.ink,rot:i.live?.012*i.k:0,alpha:i.live?.82:.25+.35*i.f}))return; // 봉인진 하나가 면을 채운다(작은 것을 줄지어 찍으면 무늬로 보였다, 1-1)
    for(var y=r[1]+70;y<H-40;y+=130){
      if(S.riser(c,K,'hexagram',x,y,34,{tone:i.live?K.paper:K.ink,rot:.05*(y%3-1),alpha:i.live?.8:.3+.35*i.f}))continue; // 한리안의 봉인진 도장
      c.beginPath();for(var n=0;n<6;n++){var a=n*TAU/6-Math.PI/2,b=a+TAU/3;c.moveTo(x+Math.cos(a)*30,y+Math.sin(a)*30);c.lineTo(x+Math.cos(b)*30,y+Math.sin(b)*30);}ed(c,K,K.ink,i.live?1.8:1.2);}
  }
  S.define(49,'rian',{risers:['hexagram'],cueWarn:'seal',cueLive:'gateClang',pose:POSE,art:unionArt,build:function(p,k,act){
    var out=[],seam=k.pick([26,30,34]),w=Math.max(k.w(104),Math.ceil((W/2+seam)/1.8)+8),a=k.pick([24,26,28]),left=p.x<W/2,mid=W/2;
    out.push(k.rect(0,w,a,left?0:mid+seam,TOP,left?mid-seam:W,H));
    out.push(k.bar(w+a+4-k.w(70),k.w(70),20,mid,TOP-20,mid,H+20,seam*2,{cueWarn:'laserWarn',cueLive:'laserFire'}));
    var t2=w+a+24+k.pick([20,14,8]),w2=Math.max(k.w(100),Math.ceil((seam*2+30)/1.8)+30);
    out.push(k.rect(t2+0,w2,a,left?mid+seam:0,TOP,left?W:mid-seam,H));
    if(act>0)out.push(k.bar(t2+w2+a+8-k.w(70),k.w(70),20,mid,TOP-20,mid,H+20,seam*2,{cueWarn:'laserWarn',cueLive:'laserFire'}));
    return out;
  }});

  /* S51 교주 1차: 육망성의 획이 하나씩 그어진다. 한 획은 비어 있다 → 별 안이 차기 전에 빈 획으로 나간다. */
  function starScene(c,q,T,K){
    var o=q.strokes.origin;if(!o||T>o.end)return;S.hint(c,K,o.dx,o.dy,15,Math.min(1,T/90));
  }
  function strokeArt(c,st,i,K){
    if(st.kind!=='bar')return;var l=i.bar,reach=i.live?1:i.f;c.globalAlpha=alpha(i);
    if(K.brush){ // 결계의 한 변 = 붓 한 획. 모서리를 조금 지나쳐 엇갈리고, 문이 난 쪽 끝은 붓털이 갈라진다
      var L=Math.hypot(l[2]-l[0],l[3]-l[1])||1,ux=(l[2]-l[0])/L,uy=(l[3]-l[1])/L,a=st.lap0==null?9:st.lap0,b=st.lap1==null?9:st.lap1;if(!i.live)return;
var slam=i.k<6?1+.34*(1-i.k/6):1,wd=st.w*.55*slam;
      S.taper(c,K,S.path(l[0]-ux*a,l[1]-uy*a,l[2]+ux*b,l[3]+uy*b,7,3*(S.chance(l[0]+l[1]*2)-.5)),function(t,q){var e=Math.min(t*L/wd,(1-t)*L/wd*.55,1);return wd*(Math.sqrt(Math.max(.03,e*(2-e)))*(.98-.2*t)+.1*(S.chance(q*3+l[0])-.5));},{rim:3,dry:.5,seed:Math.round(l[0]*3+l[1])});return;
    }
    c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[0]+(l[2]-l[0])*reach,l[1]+(l[3]-l[1])*reach);ed(c,K,K.paper,i.live?2:1.2,K.ink);
  }
  S.define(50,'cultist',{risers:['hexagram'],cueWarn:'brushStroke',cueLive:'seal',pose:POSE,art:strokeArt,scene:starScene,build:function(p,k,act,round){
    var out=[],R=k.pick([104,100,96]),x=clamp(p.x,R+6,W-R-6),y=clamp(p.y,TOP+R+6,H-R-6),w=k.w(84),gap=k.pick([20,18,16]),wd=14,life=k.pick([150,140,130]);
    var open=((round*2+(p.x<W/2?1:4))%6+6)%6,door=k.pick([26,24,22]);
    // 육각 테두리 여섯 변(육망성의 바깥 고리). open 번째 변에 문이 있다.
    for(var n=0;n<6;n++){
      var a=n*TAU/6-Math.PI/2,b=a+TAU/6,ax=x+Math.cos(a)*R,ay=y+Math.sin(a)*R,bx=x+Math.cos(b)*R,by=y+Math.sin(b)*R,t=n*gap,L=life-n*gap;
      if(n===open){var mx=(ax+bx)/2,my=(ay+by)/2,len=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len;
        out.push(k.bar(t,w,L,ax,ay,mx-ux*door,my-uy*door,wd,{mute:true,quiet:true,body:0,trail:true,lap1:-2}));out.push(k.bar(t,w,L,bx,by,mx+ux*door,my+uy*door,wd,{mute:true,quiet:true,body:0,trail:true,lap1:-2}));
        out.origin={dx:mx,dy:my,end:w+life};
      }else out.push(k.bar(t,w,L,ax,ay,bx,by,wd,n===(open+1)%6?{body:0,trail:true}:{mute:true,quiet:true,body:0,trail:true}));
    }
    out.push(k.disc(w+life-24-k.w(76),k.w(76),24,x,y,R*.78,{cueLive:'gateClang',art:function(c,st,i,K){
      c.globalAlpha=alpha(i);if(K.brush&&S.riser(c,K,'hexagram',st.x,st.y,st.r*(i.live?.96:.7+.2*i.f),{tone:i.live?K.paper:K.ink,alpha:i.live?.9:.2+.5*i.f}))return;for(var q=0;q<2;q++){c.beginPath();for(var m=0;m<3;m++){var g=q*Math.PI+m*TAU/3-Math.PI/2;c[m?'lineTo':'moveTo'](st.x+Math.cos(g)*st.r*.9,st.y+Math.sin(g)*st.r*.9);}c.closePath();ed(c,K,K.ink,i.live?2:1.3);}
    }}));
    return out;
  }});
  return {stages:[39,40,41,42,43,44,45,46,47,48,49,50]};
});
