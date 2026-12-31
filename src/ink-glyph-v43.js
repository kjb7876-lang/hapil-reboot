/* 붓길 편대의 화면(2026-12-31). 규칙은 src/arcade-glyph-v43.js(엔진), 이 파일은 그리기만 한다.
 *   쓰는 중 : 편대의 맨 앞을 따라 붓이 지나가며 옅은 먹 획이 자란다. 몹·탄·예고보다 아래, 배경 바로 위.
 *   일필   : 편대를 모두 잡으면 그 획 위로 물감 붓이 단숨에 끝까지 달리고, 지나간 자리에 꽃이 톡톡 핀다.
 *   글자   : 모든 획이 물들면 글자 전체가 한 번 환해졌다가 꽃잎으로 흩어진다. 놓친 획이 있으면 마른 먹인 채 배경으로 가라앉는다.
 * 획은 털 서른 가닥으로 긋는다. 가닥마다 먹을 머금은 만큼만 이어지고 끝으로 갈수록 갈라진다(비백). 한 번 그은 자리는 다시 그리지 않으므로 매 틱 값이 싸다.
 * 붉은 인주색은 쓰지 않는다(위험·도움 신호 전용). 적 탄보다 늘 옅다. */
(function(global){
  'use strict';
  var G=global.HapilGlyph,W=360,X0=0,Y0=22,LW=360,LH=372,HAIR=30,WIDE=15.5,INK_A=.4,WON_A=.74,GUIDE_A=.1,TAU=Math.PI*2;
  var pages=[],seg=-1,clock=0,pops=[],sums=[];
  function raw(k){var I=global.HapilInk;if(I&&I.raw)I.raw(k);}
  function clamp(v){return v<0?0:v>1?1:v;}
  function ease(t){t=clamp(t);return 1-(1-t)*(1-t)*(1-t);}
  function noise(n){var v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);}
  function smooth(n){var a=Math.floor(n),f=n-a;f=f*f*(3-2*f);return noise(a)*(1-f)+noise(a+1)*f;}
  function canvas(k){var c=document.createElement('canvas');c.width=Math.round(LW*k);c.height=Math.round(LH*k);var g=c.getContext('2d');g.setTransform(k,0,0,k,-X0*k,-Y0*k);return {c:c,g:g,used:false};}
  /* 본(1/10)·먹(4할)·물감(7할 반)을 한 장(mix)에 섞어 두고 화면에는 그 한 장만 얹는다. 붓이 지나간 자리만 다시 섞는다 */
  function soil(p,x,y,r){var d=p.dirt;if(!d)p.dirt=[x-r,y-r,x+r,y+r];else{if(x-r<d[0])d[0]=x-r;if(y-r<d[1])d[1]=y-r;if(x+r>d[2])d[2]=x+r;if(y+r>d[3])d[3]=y+r;}}
  function blend(p){
    var d=p.dirt,k=p.k,g,x,y,w,h;if(!d)return;p.dirt=null;if(!p.mix)p.mix=sheet(k);x=Math.max(0,Math.floor((d[0]-X0)*k));y=Math.max(0,Math.floor((d[1]-Y0)*k));w=Math.min(p.mix.c.width,Math.ceil((d[2]-X0)*k))-x;h=Math.min(p.mix.c.height,Math.ceil((d[3]-Y0)*k))-y;if(w<=0||h<=0)return;
    p.mix.used=true;g=p.mix.g;g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(x,y,w,h);
    [[p.guide,GUIDE_A],[p.ink,INK_A],[p.won,WON_A]].forEach(function(q){if(q[0]){g.globalAlpha=q[1];g.drawImage(q[0].c,x,y,w,h,x,y,w,h);}});g.restore();
  }
  function drop(p){give(p.ink);give(p.won);give(p.guide);give(p.mix);}
  var spare=[];
  function sheet(k){for(var i=0;i<spare.length;i++)if(spare[i].k===k)return spare.splice(i,1)[0];var s=canvas(k);s.k=k;return s;}
  function give(s){if(!s)return;if(s.used){s.g.save();s.g.setTransform(1,0,0,1,0,0);s.g.clearRect(0,0,s.c.width,s.c.height);s.g.restore();s.used=false;}if(spare.length<8)spare.push(s);}
  /* 획의 굵기: 눌러 찍고 들어가서(기필) 가운데는 조금 가늘고, 꺾이는 데서 다시 눌리고, 끝에서 빠진다 */
  function thick(T,u,turn){var head=u<.1?.72+.5*Math.sin(Math.PI*.5*u/.1):1.22-.36*clamp((u-.1)/.25),tail=u>.8?1-.62*Math.pow((u-.8)/.2,1.5):1;return WIDE*head*tail*(1+.22*turn);}
  var P={x:0,y:0,ux:0,uy:0},Q={x:0,y:0,ux:0,uy:0};
  /* 길의 a~b 구간을 털 가닥으로 긋는다 */
  function brush(S,T,a,b,color,seed,wet){
    var len=T.to-T.from,g=S.g,i,d,step=2.4;if(b<=a)return;S.used=true;raw(1);g.strokeStyle=color;g.lineCap='round';g.lineJoin='round';
    var n=Math.max(1,Math.ceil((b-a)/step)),X=[],Y=[],NX=[],NY=[],R=[],U=[];
    for(i=0;i<=n;i++){d=a+(b-a)*i/n;G.at(T,T.from+d,P);G.at(T,T.from+Math.min(len,d+9),Q);var turn=clamp((1-(P.ux*Q.ux+P.uy*Q.uy))*7),u=d/len;X.push(P.x);Y.push(P.y);NX.push(-P.uy);NY.push(P.ux);U.push(u);R.push(thick(T,u,turn));}
    for(var h=0;h<HAIR;h++){
      var o=(h+.5)/HAIR*2-1,j=noise(seed*13+h*7.3),load=(wet?1.5:1.12)-.55*Math.abs(o)-.45*j,open=false,w=2.1+1.5*noise(seed+h*3.1);
      o+=(j-.5)*.09;g.lineWidth=w;g.beginPath();
      for(i=0;i<=n;i++){
        var q=U[i],dry=smooth(seed*5+h*2.7+q*len/26),on=load-q*(wet?.62:.86)>dry*.72-.12||q<.12;
        if(q>.9&&noise(seed*3+h*1.9)<(q-.9)*6)on=false;
        if(!on){open=false;continue;}
        var x=X[i]+NX[i]*o*R[i],y=Y[i]+NY[i]*o*R[i];if(open)g.lineTo(x,y);else{if(i===0||true)g.moveTo(x,y);g.lineTo(x+.01,y);open=true;}
      }
      g.stroke();
    }
    raw(-1);
  }
  /* 붓 자국 그림(brush-kit 의 넓은 획 셋)을 길을 따라 얇게 썰어 붙인다: 젖은 머리에서 시작해 끝에서 갈라지는 진짜 붓결. 그림을 아직 못 받았으면 위의 털 가닥으로 긋는다 */
  var strips={};
  function strip(color,i){
    var B=global.HapilInkBrush;if(!B||!B.ready||!B.ready()||!B.sheet)return null;var key=color+i;if(strips[key])return strips[key];
    var S=B.sheet('ink');if(!S)return null;var q=B.CELLS.flat[i%3],c=document.createElement('canvas');c.width=q[2];c.height=q[3];var g=c.getContext('2d');raw(1);
    g.drawImage(S,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='source-atop';g.globalAlpha=.3;g.drawImage(S,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);raw(-1);var n=0,k;for(k in strips)n++;if(n>24)strips={};return strips[key]=c;
  }
  /* 기필: 붓끝을 뾰족하게 대고 눌러 들어간다. 첫머리가 네모나면 비석처럼 보인다 */
  function entry(d){var q=clamp(d/15);return .16+.84*Math.sqrt(1-(1-q)*(1-q));}
  function lay(S,T,a,b,color,seed,wet){
    var tex=strip(color,seed);if(!tex)return brush(S,T,a,b,color,seed,wet);if(b<=a)return;
    var len=T.to-T.from,g=S.g,k=S.k,step=1.6,d,h=tex.height,w=tex.width,flip=seed&1?-1:1;S.used=true;raw(1);
    for(d=a;d<b;d+=step){var e=Math.min(step,b-d),u=d/len;G.at(T,T.from+d,P);G.at(T,T.from+Math.min(len,d+9),Q);
      var turn=clamp((1-(P.ux*Q.ux+P.uy*Q.uy))*7),R=thick(T,u,turn)*1.12*entry(d),sy=u*h*.97,sh=Math.max(1,Math.min(h-sy,(e+.7)/len*h));
      g.setTransform(-P.uy*k*flip,P.ux*k*flip,P.ux*k,P.uy*k,(P.x-X0)*k,(P.y-Y0)*k);g.drawImage(tex,0,sy,w,sh,-R,0,R*2,e+.7);}
    g.setTransform(k,0,0,k,-X0*k,-Y0*k);raw(-1);
  }
  function smear(p,T,a,b){for(var d=Math.max(0,a);;d=Math.min(b,d+18)){G.at(T,T.from+d,P);soil(p,P.x,P.y,WIDE*2.1);if(d>=b)break;}}
  function hue(){return global.HapilInkHue;}
  function tint(part){var H=hue();return H&&H.PARTS?H.PARTS[part].c:['#c084b8','#86b48c'];}
  function deep(hex){var n=parseInt(hex.slice(1),16),f=.94;return 'rgb('+Math.round((n>>16&255)*f)+','+Math.round((n>>8&255)*f*.96)+','+Math.round((n&255)*f*.9)+')';} // 한지빛을 미리 곱한 색: 화면에는 곱하지 않고 그냥 얹는다(docs/v43/frame-cost.md)
  function boxOf(g,c){ // 글자가 실제로 차지하는 칸만 화면에 얹는다
    var b=[X0+LW,Y0+LH,X0,Y0];g.squads.forEach(function(q){if(q.c!==c)return;var T=G.table(q.ch,q.k);for(var i=0;i<=12;i++){G.at(T,T.from+(T.to-T.from)*i/12,P);b[0]=Math.min(b[0],P.x-WIDE*2.2);b[1]=Math.min(b[1],P.y-WIDE*2.2);b[2]=Math.max(b[2],P.x+WIDE*2.2);b[3]=Math.max(b[3],P.y+WIDE*2.2);}});
    return [Math.max(X0,Math.floor(b[0])),Math.max(Y0,Math.floor(b[1])),Math.min(X0+LW,Math.ceil(b[2])),Math.min(Y0+LH,Math.ceil(b[3]))];
  }
  function show(c,p,S){var b=p.box,k=p.k,w=b[2]-b[0],h=b[3]-b[1];if(w>0&&h>0)c.drawImage(S.c,(b[0]-X0)*k,(b[1]-Y0)*k,w*k,h*k,b[0],b[1],w,h);}
  function open(s,view){ // 새 구간: 앞 구간의 글자는 스러지게 두고 새 종이를 편다
    var g=s.glyph,i;for(i=0;i<pages.length;i++)if(pages[i].gone<0)pages[i].gone=clock;
    for(i=0;i<g.chars.length;i++)pages.push({c:i,seg:g.seg,ch:g.chars[i].ch,ink:null,won:null,guide:null,mix:null,dirt:null,todo:null,born:clock,strokes:{},gone:-1,bloom:-1,k:view.lite?1:view.scale>1.6?2:1.5,box:boxOf(g,i)});
    seg=g.seg;
  }
  function pop(x,y,z,delay){if(pops.length<40)pops.push({x:x,y:y,z:z,t:-delay});}
  function reset(){while(pages.length)drop(pages.pop());pops.length=0;sums.length=0;seg=-1;}
  /* view:{part,scale,lite}. dt 는 멈춤·일시정지 때 0 */
  function draw(c,s,view,dt){
    clock+=dt;var g=s.glyph,i,k,q,p;if(!G)return;
    if(g&&g.seg>=0&&g.seg!==seg&&g.squads.length&&s.stage==='wave'&&g.seg===s.seg)open(s,view);
    if(g&&g.seg===seg)for(i=0;i<g.squads.length;i++){
      q=g.squads[i];if(!q.state)continue;p=null;for(k=0;k<pages.length;k++)if(pages[k].seg===seg&&pages[k].c===q.c)p=pages[k];if(!p||p.gone>=0)continue;
      var T=G.table(q.ch,q.k),len=T.to-T.from,m=p.strokes[i]||(p.strokes[i]={ink:0,won:0,from:0,at:-1,seed:q.k*11+q.ch.charCodeAt(0)%97});
      // 본: 쓰일 글자를 아주 옅게 먼저 비춰 준다(습자의 본). 무엇을 쓰는지, 다음 획이 어디로 오는지 보인다
      if(!p.guide&&!view.lite){p.guide=sheet(p.k);p.todo=[];for(k=0;k<g.squads.length;k++)if(g.squads[k].c===q.c)p.todo.push(k);}
      if(p.todo&&p.todo.length&&p.told!==clock){p.told=clock;k=p.todo.shift();var N=G.table(g.squads[k].ch,g.squads[k].k);brush(p.guide,N,0,N.to-N.from,'#1e1a18',k*5+2,true);for(k=0;k<=8;k++){G.at(N,N.from+(N.to-N.from)*k/8,P);soil(p,P.x,P.y,60);}} // 한 프레임에 한 획씩만 그어 멈칫하지 않게
      // 글자가 둘인 구간: 둘째 글자의 첫 획이 시작되면 앞 글자는 물러난다
      if(q.c>0&&q.n)for(k=0;k<pages.length;k++)if(pages[k].seg===seg&&pages[k].c<q.c&&pages[k].bloom<0&&pages[k].gone<0&&g.chars[pages[k].c].done)pages[k].gone=clock;
      var to=q.state===3&&!q.n?len:Math.max(0,Math.min(len,q.lead-T.from));
      if(to>m.ink+.5){if(!p.ink)p.ink=sheet(p.k);if(q.state===3&&!q.n)to=Math.min(to,m.ink+9);lay(p.ink,T,Math.max(0,m.ink-1.2),to,'#1e1a18',m.seed,false);smear(p,T,m.ink-2,to);m.ink=to;}
      if(q.state===2){ // 일필: 물감 붓이 단숨에
        if(m.at<0){m.at=clock;m.dur=.16+len/1500;if(q.pay&&sums.length<8)sums.push({x:q.x,y:q.y,v:q.pay,t:-m.dur*.6,big:false});}
        var e=ease((clock-m.at)/m.dur)*len;if(e>m.won+.5||m.won===0&&dt>0){if(!p.won)p.won=sheet(p.k);lay(p.won,T,Math.max(0,m.won-1.2),Math.max(e,1),deep(tint(view.part)[i%2]),m.seed,true);smear(p,T,m.won-2,e);
          for(var z=Math.floor(m.won/54)+1;z*54<=e;z++){G.at(T,T.from+z*54,P);pop(P.x+(noise(z+i)-.5)*10,P.y+(noise(z*3+i)-.5)*10,20+noise(z*7+i)*15,0);}
          m.won=e;}
      }
      var C=g.chars[q.c];if(C.done===2&&p.bloom<0&&clock-(m.at<0?clock:m.at)>.34){p.bloom=clock;if(sums.length<8)sums.push({x:G.BOX.x,y:G.BOX.y+150,v:5000,t:-.12,big:true});for(k=0;k<g.squads.length;k++){var b=g.squads[k];if(b.c!==q.c)continue;var B=G.table(b.ch,b.k);[0,.5,1].forEach(function(u,h){G.at(B,B.from+(B.to-B.from)*u,P);pop(P.x,P.y,h===1?34:27,.05*k+.06*h);});}}
    }
    if(s.stage!=='wave')for(i=0;i<pages.length;i++)if(pages[i].gone<0&&pages[i].bloom<0)pages[i].gone=clock;
    raw(1);var n=0;
    for(i=0;i<pages.length;i++){
      p=pages[i];var a=1,sc=1,lift=0,lit=0;
      if(p.bloom>=0){var t=clock-p.bloom;if(t>1.5){drop(p);continue;}lit=t<.12?t/.12:clamp(1-(t-.12)/.5);a=clamp((1.5-t)/.8);sc=1+.035*ease(t/.3);}
      else if(p.gone>=0){var f=clock-p.gone;if(f>1.1){drop(p);continue;}a=1-f/1.1;}
      pages[n++]=p;c.save();if(sc!==1){c.translate(G.BOX.x,G.BOX.y+118);c.scale(sc,sc);c.translate(-G.BOX.x,-G.BOX.y-118-lift);}
      blend(p);if(p.mix){c.globalAlpha=a*clamp((clock-p.born)/.7);show(c,p,p.mix);if(lit>0&&p.won){c.globalAlpha=lit*.8*a;show(c,p,p.won);}}
      c.restore();
    }
    pages.length=n;c.globalAlpha=1;c.globalCompositeOperation='source-over';
    var H=hue(),l=pops;n=0;if(H&&H.ready&&H.ready()&&H.stamp)for(i=0;i<l.length;i++){q=l[i];q.t+=dt;if(q.t<0){l[n++]=q;continue;}if(q.t>1.15)continue;var o=ease(q.t/.22);H.stamp(c,view.part,q.x,q.y+q.t*5,q.x*.7+q.t*.5,q.z*(.3+.75*o-.05*clamp(q.t*4-1)),clamp((1.15-q.t)/.45));l[n++]=q;}
    l.length=n;n=0; // 얻은 점수: 획이 끝난 자리에서 붓글씨로 떠오른다
    if(sums.length){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(i=0;i<sums.length;i++){q=sums[i];q.t+=dt;if(q.t<0){sums[n++]=q;continue;}var life=q.big?1.3:.9;if(q.t>life)continue;
      c.save();c.globalAlpha=clamp(q.t/.08)*clamp((life-q.t)/.3);c.translate(Math.max(48,Math.min(W-48,q.x)),Math.max(74,Math.min(470,q.y))-q.t*20);var z1=1+.5*Math.pow(1-clamp(q.t/.16),2);c.scale(z1,z1);c.font='800 '+(q.big?24:16)+'px "HapilSerif","Noto Serif KR","Nanum Myeongjo",serif';
      var txt='+'+String(q.v).replace(/\B(?=(\d{3})+$)/g,',');c.lineWidth=q.big?5:4;c.strokeStyle='rgba(251,246,232,.95)';c.strokeText(txt,0,0);c.fillStyle='#2a211c';c.fillText(txt,0,0);c.restore();sums[n++]=q;}
      sums.length=n;}
    c.globalAlpha=1;raw(-1);
  }
  global.HapilInkGlyph={draw:draw,reset:reset,pages:pages,pops:pops};
})(typeof window!=='undefined'?window:globalThis);
