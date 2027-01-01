/* 굵은 먹 띠(보스 광선) 속의 결. 예전에는 네온 광선 그림에서 밝은 선만 골라 좌우로 뒤집어 이어 붙였다: 늘어나 흐리고 같은 무늬가 거울처럼 되풀이돼 벽지로 보였다
   (1-1 10차 심사 두 분야). 이제 보스마다 정한 소재를 한지빛 붓 선으로 길게 한 번 그린다. 그림의 양 끝이 이어지도록 모두 한 바퀴(P)로 도는 식이라 이음선이 없다.
   판정과는 무관하고, 보스가 바뀔 때 한 장만 굽는다. */
(function(root,make){var api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.HapilInkBands=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  var P=1344,H=112,TAU=Math.PI*2,PAPER='#fff3dc',INK='#1b181d';
  // 소재: 보스의 광선 시트 이름마다 하나
  var THEMES={p1_tree:['braid',{n:3,k:4,amp:.27,thick:.2,bark:3,thorn:22}],p1_gate:['braid',{n:3,k:13,amp:.3,thick:.2,bark:2,thorn:0}],p2_chairman:['braid',{n:4,k:5,amp:.34,thick:.1,bark:1,thorn:0}],
    violet:['feather',{lean:1}],mask:['feather',{lean:1.5}],p1_chaser:['flame',{n:58,wild:.7}],balrog:['flame',{n:50,wild:1}],p2_wrath:['flame',{n:64,wild:1.25}],p2_mammon:['coins',{}],p2_greed:['coins',{}],
    p2_demons:['wave',{curl:7}],p1_horn:['wave',{curl:3,bubble:26}],p2_belphegor:['wave',{curl:2,bubble:34}],p2_beelzebub:['flame',{n:44,wild:1.5}],p3_body:['wave',{curl:0,bubble:44}],
    p2_leviathan:['crack',{n:2}],pride:['crack',{n:3}],p3_rampart:['bricks',{}],p2_core:['circuit',{}],controller:['circuit',{}],p3_defense:['circuit',{}],
    p3_gate:['chain',{r:25}],goblin:['braid',{n:2,k:3,amp:.24,thick:.17,bark:2,thorn:44}],p4_knight:['feather',{lean:1.25}],insomnia:['flame',{n:120,wild:.55,fine:.45}],p5_cult:['clock',{}],p5_archon:['chain',{r:34}],p5_common:['clock',{hands:5}],p5_grand:['bricks',{}],
    p5_furnace:['gear',{}],p5_neuron:['crack',{n:2,cell:12}],p5_keeper:['bricks',{}],p5_rings:['ripple',{}],arbelia:['chain',{r:20}],siren:['wave',{curl:9,bubble:12}],chief:['bricks',{}],p6_demons:['braid',{n:2,k:2,amp:.26,thick:.2,bark:4,thorn:10}],
    p7_car:['road',{}],p7_shadow:['ray',{n:110}],p7_alarm:['ripple',{}],executor:['clock',{hands:8}],p8_chip:['circuit',{}],p8_collective:['braid',{n:5,k:5,amp:.36,thick:.075,bark:1,thorn:0}],p8_brainwashed_elder:['wave',{curl:4,bubble:20}],rian:['flame',{n:54,wild:.8}],cultist:['eye',{}],
    lucifer:['ripple',{}],asmodeus:['ray',{n:120}],p1_comrade:['ray',{n:80}],p1_staff:['ray',{n:90}],p1_seraph:['feather',{lean:2}],p3_legion:['ray',{n:100}]};
  function h(n){var v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);}
  // 굵기가 바뀌는 붓 선 하나. pts [[x,y]..], w(t,i) 는 반 굵기. 한 바퀴 밖으로 나간 자리는 반대쪽에도 그린다
  function line(g,pts,w,a){
    var i,n=pts.length,L=[],R=[],x0=1e9,x1=-1e9,d,nx,ny,q;for(i=0;i<n;i++){var p=pts[Math.max(0,i-1)],r=pts[Math.min(n-1,i+1)];nx=p[1]-r[1];ny=r[0]-p[0];d=Math.hypot(nx,ny)||1;q=w(i/(n-1),i);nx*=q/d;ny*=q/d;L.push([pts[i][0]+nx,pts[i][1]+ny]);R.push([pts[i][0]-nx,pts[i][1]-ny]);x0=Math.min(x0,pts[i][0]);x1=Math.max(x1,pts[i][0]);}
    for(var s=-1;s<=1;s++){if(x1+s*P<-30||x0+s*P>P+30)continue;g.globalAlpha=a===undefined?1:a;g.beginPath();for(i=0;i<n;i++)g[i?'lineTo':'moveTo'](L[i][0]+s*P,L[i][1]);for(i=n-1;i>=0;i--)g.lineTo(R[i][0]+s*P,R[i][1]);g.closePath();g.fill();}
  }
  function nib(size,seed){return function(t,i){return size*Math.pow(Math.sin(Math.PI*Math.min(1,.06+t*.94)),.7)*(.72+.56*h(i*3.1+seed));};} // 붓을 눌렀다 떼는 굵기
  function around(g,x,go){for(var s=-1;s<=1;s++){if(x+s*P<-60||x+s*P>P+60)continue;g.save();g.translate(x+s*P,0);go(g);g.restore();}}
  var DRAW={
    /* 꼬인 덩굴·밧줄·전선: 가닥끼리 넘나든다. 짧은 마디마다 뒤에 있는 가닥부터 그려 겹침이 저절로 생긴다 */
    braid:function(g,o){
      var step=4,x,i,j,list,s=[],f=function(i,x){var u=TAU*(o.k*x/P+i/o.n);return H/2+o.amp*H*(Math.sin(u)+.22*Math.sin(TAU*(3*x/P)+i*2.3)+.16*Math.sin(TAU*((o.k+5)*x/P)+i*4.1));},
        z=function(i,x){return Math.cos(TAU*(o.k*x/P+i/o.n))+i*.01;},t=function(i,x){return o.thick*H*(1+.2*Math.sin(TAU*(5*x/P)+i*1.9)+.12*Math.sin(TAU*(11*x/P)+i));};
      for(i=0;i<o.n;i++)s.push(i);
      for(x=-step;x<P+step;x+=step){
        list=s.slice().sort(function(a,b){return z(a,x)-z(b,x);});
        for(j=0;j<list.length;j++){i=list[j];var y0=f(i,x),y1=f(i,x+step),t0=t(i,x),t1=t(i,x+step),a=Math.atan2(y1-y0,step),nx=-Math.sin(a),ny=Math.cos(a),e,k,v,X=(x+P)%P;
          g.globalAlpha=1;g.fillStyle=INK;g.beginPath();g.moveTo(x-1.5+nx*t0,y0+ny*t0);g.lineTo(x+step+1.5+nx*t1,y1+ny*t1);g.lineTo(x+step+1.5-nx*t1,y1-ny*t1);g.lineTo(x-1.5-nx*t0,y0-ny*t0);g.closePath();g.fill();
          g.strokeStyle=PAPER;g.lineCap='round';
          for(e=-1;e<=1;e+=2){v=.5+.5*Math.sin(TAU*(7*x/P)+i*2+e);g.globalAlpha=.95;g.lineWidth=(e<0?1.5:2.5)+1.9*v;g.beginPath();g.moveTo(x+nx*t0*e,y0+ny*t0*e);g.lineTo(x+step+nx*t1*e,y1+ny*t1*e);g.stroke();}
          for(k=0;k<o.bark;k++){v=(k+.9)/(o.bark+.8)*1.7-.95;if(h(Math.floor(X/23)*7+k*3+i*11)<.3)continue;g.globalAlpha=.34+.3*h(Math.floor(X/23)+k);g.lineWidth=.9+.8*h(Math.floor(X/46)*3+k);g.beginPath();g.moveTo(x+nx*t0*v,y0+ny*t0*v);g.lineTo(x+step+nx*t1*v,y1+ny*t1*v);g.stroke();}
        }}
      g.fillStyle=PAPER;for(j=0;j<o.thorn;j++){x=(j+h(j)*.7)*P/o.thorn;i=j%o.n;var up=h(j*5)<.5?-1:1,yy=f(i,x)+up*t(i,x),len=10+9*h(j*9);line(g,[[x-6,yy],[x-1,yy+up*len*.45],[x+9+5*h(j),yy+up*len]],function(q){return 3.2*(1-q);});}
    },
    feather:function(g,o){
      var i,x,up,n=78,len,q,pts,y;g.fillStyle=PAPER;
      pts=[];for(x=-20;x<=P+20;x+=14)pts.push([x,H/2+5*Math.sin(TAU*3*x/P)]);line(g,pts,function(t,i){return 2.1+1.3*h(i);});
      for(i=0;i<n;i++)for(up=-1;up<=1;up+=2){x=(i+.5*h(i*3+up))*P/n;len=.62+.38*h(i*7+up*2);pts=[];for(q=0;q<=8;q++){var t=q/8;y=H/2+5*Math.sin(TAU*3*x/P)+up*H*.49*len*Math.pow(t,.8);pts.push([x+(34+30*len)*o.lean*t*t+8*t,y+up*2*Math.sin(t*5+i)]);}
        line(g,pts,nib(i%5===0?3.6:1.7,i*3+up),i%5===0?.95:.62);}
      for(i=0;i<16;i++){x=(i+h(i))*P/16;up=i%2?1:-1;line(g,[[x,H/2+up*16],[x+26,H/2+up*(30+8*h(i))],[x+70*o.lean,H/2+up*(46+6*h(i*3))]],nib(4.4,i),.9);}
    },
    flame:function(g,o){
      var i,q,pts,x,y,len,amp,ph;g.fillStyle=PAPER;
      for(i=0;i<o.n;i++){x=(i+h(i*2.1))*P/o.n;y=H*(.1+.8*h(i*5.3));len=90+170*h(i*3.7);amp=(5+15*h(i*1.9))*o.wild;ph=h(i*8.1)*TAU;pts=[];
        for(q=0;q<=16;q++){var t=q/16;pts.push([x+len*t,y+amp*Math.sin(ph+t*(3.2+2.5*h(i)))*(.35+t)+(H/2-y)*.18*t]);}
        line(g,pts,nib((i%6===0?5.2:i%3?1.3:2.6)*(o.fine||1),i),i%3?.6:.95);
        if(i%4===0)line(g,[[x+len*.6,pts[10][1]],[x+len*.72,pts[10][1]-9*o.wild],[x+len*.95,pts[10][1]-13*o.wild]],nib(2.6,i*7),.9);}
      for(i=0;i<26;i++){x=h(i*13.7)*P;y=H*(.08+.84*h(i*4.9));line(g,[[x,y],[x+5+9*h(i),y-2]],nib(2.4,i),.9);}
    },
    wave:function(g,o){
      var j,x,pts,i,q;g.fillStyle=PAPER;
      var lift=function(x,j){return 7*Math.sin(TAU*(3*x/P)+j*.42)+5*Math.sin(TAU*(7*x/P)+j*.9);};
      for(j=0;j<9;j++){pts=[];for(x=-16;x<=P+16;x+=12)pts.push([x,H*(j+.5)/9+lift(x,j)]);(function(j){line(g,pts,function(t,i){var X=i*12,v=Math.sin(TAU*((4+j%3)*X/P)+j*1.7);return v<-.55?0:(j%3===0?2.6:1.2)*(.35+.65*Math.max(0,v))*(.8+.4*h(i+j*31));},j%3===0?.95:.66);})(j);}
      for(i=0;i<(o.curl||0);i++){x=(i+.25+.4*h(i*3))*P/o.curl;(function(i){around(g,x,function(c){ // 청해파: 겹쳐 선 물결 비늘 한 무리
        [[-34,.86,23],[26,.92,27],[-6,1.02,34]].forEach(function(z,m){var r=z[2]*(.85+.35*h(i*3+m)),y=H*z[1]-8-10*h(i+m),k,q,pts;c.fillStyle=INK;c.globalAlpha=1;c.beginPath();c.arc(z[0],y,r+3,Math.PI,0);c.fill();c.fillStyle=PAPER;
          for(k=0;k<4;k++){pts=[];for(q=0;q<=14;q++){var a=Math.PI+q/14*Math.PI;pts.push([z[0]+Math.cos(a)*r*(1-k*.24),y+Math.sin(a)*r*(1-k*.24)]);}plain(c,pts,nib(k?1.5:3.4,i*7+k+m),k?.75:1);}});});})(i);}
      for(i=0;i<(o.bubble||0);i++){x=h(i*9.1)*P;var y=H*(.12+.76*h(i*5.7)),r=2.5+8*Math.pow(h(i*2.3),2);(function(y,r,i){around(g,x,function(c){c.fillStyle=INK;c.globalAlpha=1;c.beginPath();c.arc(0,y,r,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=1.1+r*.14;c.globalAlpha=.95;c.beginPath();c.arc(0,y,r,-2.4,1.5+h(i));c.stroke();c.lineWidth=.8;c.globalAlpha=.6;c.beginPath();c.arc(0,y,r,1.9+h(i),3.6);c.stroke();});})(y,r,i);}
    },
    crack:function(g,o){
      var m,i,pts,x,y,n=42,main=function(m){var q=[];for(i=0;i<=n;i++){q.push([i*P/n,H*(.5+(m-(o.n-1)/2)*.27)+(h((i%n)*3.3+m*17)-.5)*H*.34]);}return q;};g.fillStyle=PAPER;
      for(m=0;m<o.n;m++){pts=main(m);(function(m){line(g,pts,function(t,i){return (m===0?3.4:1.9)*(.45+.9*h((i%n)*5.1+m));});})(m);
        for(i=0;i<n;i+=2){if(h(i*7+m)<.35)continue;x=pts[i][0];y=pts[i][1];var d=h(i*3+m)<.5?-1:1,l=[[x,y]],k;for(k=1;k<=4;k++)l.push([x+k*(9+5*h(i+k)),y+d*k*(6+6*h(i*2+k))+(h(k*9+i)-.5)*9]);line(g,l,function(t){return 2.3*(1-t)+.3;},.85);}}
      for(i=0;i<(o.cell||0);i++){x=(i+.5*h(i*3))*P/o.cell;y=H*(.5+(h(i*7)-.5)*.5);(function(x,y,i){around(g,x,function(c){var r=7+7*h(i*5),k;c.fillStyle=PAPER;for(k=0;k<7;k++){var a=k*TAU/7+h(i+k);plain(c,[[Math.cos(a)*r*.6,y+Math.sin(a)*r*.6],[Math.cos(a+.2)*r*1.7,y+Math.sin(a+.2)*r*1.5],[Math.cos(a)*r*(2.4+h(k+i)),y+Math.sin(a)*r*2]],function(t){return 2.6*(1-t)+.3;},.9);}c.fillStyle=INK;c.globalAlpha=1;c.beginPath();c.arc(0,y,r,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=2.4;c.stroke();c.fillStyle=PAPER;c.beginPath();c.arc(r*.15,y,r*.36,0,TAU);c.fill();});})(x,y,i);}
    },
    circuit:function(g){
      var j,x,y,i,k,lanes=7,pts;g.fillStyle=PAPER;
      for(j=0;j<lanes;j++){x=h(j)*40;y=j;pts=[[x,H*(j+.5)/lanes]];while(x<P+40-60){x+=46+h(x+j*9)*96;pts.push([x,H*(y+.5)/lanes]);k=h(x*3+j)<.5?-1:1;if(y+k>=0&&y+k<lanes&&h(x+j*5)<.7){y+=k;x+=H/lanes;pts.push([x,H*(y+.5)/lanes]);}}
        (function(j){line(g,pts,function(t,i){return (j%3===0?2.2:1.15)*(.7+.6*h(i+j*7));},j%3?.7:.95);})(j);
        for(i=1;i<pts.length;i+=3)(function(p,i){around(g,p[0],function(c){c.globalAlpha=1;c.fillStyle=INK;c.beginPath();c.arc(0,p[1],5.4,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=2;c.beginPath();c.arc(0,p[1],4.3,0,TAU);c.stroke();if(i%2){c.fillStyle=PAPER;c.beginPath();c.arc(0,p[1],1.8,0,TAU);c.fill();}});g.fillStyle=PAPER;})(pts[i],i);}
    },
    ray:function(g,o){
      var i,x,y,len;g.fillStyle=PAPER;for(i=0;i<o.n;i++){x=h(i*3.3)*P;y=H*(.06+.88*h(i*7.7));len=40+330*Math.pow(h(i*1.3),2);var s=(h(i)-.5)*5;line(g,[[x,y],[x+len*.3,y+s*.4],[x+len*.7,y+s*.7],[x+len,y+s]],nib(i%9===0?3.8:.7+1.3*h(i*4),i),.45+.5*h(i*9));}
    },
    ripple:function(g){
      var i,k,n=30,x,pts,bow;g.fillStyle=PAPER;for(i=0;i<n;i++){x=(i+.6*h(i*3))*P/n;bow=10+22*h(i*5);pts=[];for(k=0;k<=12;k++){var t=k/12*2-1;pts.push([x+bow*(1-t*t),H/2+t*H*.47]);}line(g,pts,nib(i%4===0?4.6:1.9,i),i%4?.62:.95);}
      for(i=0;i<46;i++){x=h(i*4.4)*P;var y=H*(.1+.8*h(i*8.8));line(g,[[x,y],[x+16+34*h(i),y]],nib(1.3,i),.6);}
    },
    coins:function(g){
      var i,n=58;for(i=0;i<n;i++){var x=(i+.35*h(i*3))*P/n,y=H*(.5+(h(i*7)-.5)*.56),r=17+12*h(i*5),sq=.45+.55*h(i*11),a=(h(i*13)-.5)*1.5;around(g,x,function(c){c.translate(0,y);c.rotate(a);c.scale(1,sq);c.globalAlpha=1;c.fillStyle=INK;c.beginPath();c.arc(0,0,r+2,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=3.1;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.lineWidth=1.1;c.globalAlpha=.75;c.beginPath();c.arc(0,0,r*.8,.3,5.6);c.stroke();c.globalAlpha=1;c.lineWidth=2;c.strokeRect(-r*.24,-r*.24,r*.48,r*.48);c.globalAlpha=.6;c.lineWidth=1.3;for(var k=0;k<4;k++){c.beginPath();var b=k*TAU/4+.78;c.moveTo(Math.cos(b)*r*.45,Math.sin(b)*r*.45);c.lineTo(Math.cos(b)*r*.68,Math.sin(b)*r*.68);c.stroke();}});}
    },
    // 엇갈려 꿰인 쇠사슬: 누운 고리와 선 고리가 번갈아 선다
    chain:function(g,o){
      var n=Math.round(P/(o.r*1.5)/2)*2,i;for(i=0;i<n;i+=2)ring(i);for(i=1;i<n;i+=2)ring(i);
      function ring(i){var x=i*P/n,flat=i%2===0,y=H/2+5*Math.sin(TAU*2*x/P),a=.1*Math.sin(i*2.3);around(g,x,function(c){c.translate(0,y);c.rotate(a);var rx=o.r*(flat?1.16:1.02),ry=flat?o.r*.86:o.r*.2;
        c.globalAlpha=1;c.lineCap='round';if(flat){c.strokeStyle=INK;c.lineWidth=o.r*.62;oval(c,rx,ry,0,TAU);c.strokeStyle=PAPER;c.lineWidth=2.6;oval(c,rx+o.r*.2,ry+o.r*.2,0,TAU);c.lineWidth=1.5;oval(c,rx-o.r*.2,ry-o.r*.2,0,TAU);c.globalAlpha=.6;c.lineWidth=1.2;oval(c,rx,ry,3.5+h(i),5.6);oval(c,rx,ry,.5,1.3+h(i*3));}
        else{c.fillStyle=INK;c.beginPath();c.ellipse(0,0,rx,ry+2.5,0,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=2.2;oval(c,rx,ry+2.5,0,TAU);c.globalAlpha=.7;c.lineWidth=1.3;c.beginPath();c.moveTo(-rx*.6,-1);c.lineTo(rx*.55,0);c.stroke();}});}
      function oval(c,x,y,a,b){c.beginPath();c.ellipse(0,0,x,y,0,a,b);c.stroke();}
    },
    gear:function(g){
      var i,n=15,k;for(i=0;i<n;i++){var x=(i+.3*h(i*3))*P/n,r=20+26*h(i*7+2),y=H*.5+(i%2?1:-1)*(8+16*h(i*5)),teeth=Math.round(r*.42)+3,t0=h(i)*TAU;(function(x,y,r,teeth,t0,i){around(g,x,function(c){c.translate(0,y);c.fillStyle=INK;c.strokeStyle=PAPER;c.lineJoin='round';c.globalAlpha=1;c.beginPath();
        for(k=0;k<teeth*4;k++){var a=t0+k*TAU/teeth/4,q=(k%4<2)?r:r*.83;c[k?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}c.closePath();c.fill();c.lineWidth=2.7;c.stroke();c.lineWidth=1.4;c.beginPath();c.arc(0,0,r*.6,0,TAU);c.stroke();c.fillStyle=PAPER;c.beginPath();c.arc(0,0,r*.15,0,TAU);c.fill();c.globalAlpha=.8;for(k=0;k<5;k++){var b=t0+k*TAU/5;c.lineWidth=1.9;c.beginPath();c.moveTo(Math.cos(b)*r*.2,Math.sin(b)*r*.2);c.lineTo(Math.cos(b)*r*.58,Math.sin(b)*r*.58);c.stroke();}});})(x,y,r,teeth,t0,i);}
    },
    // 펼친 시계판: 눈금이 이어지고 바늘이 드문드문 누웠다
    clock:function(g,o){
      var i,n=112,x;g.fillStyle=PAPER;for(i=0;i<n;i++){x=i*P/n;var big=i%7===0,len=big?26:i%7===3?15:9;line(g,[[x,5],[x+(h(i)-.5)*2,5+len]],nib(big?2.9:1.3,i),big?1:.7);line(g,[[x,H-5],[x+(h(i*3)-.5)*2,H-5-len]],nib(big?2.9:1.3,i*5),big?1:.7);}
      for(x=0,i=0;i<2;i++){var pts=[];for(x=-16;x<=P+16;x+=16)pts.push([x,i?H-38:38]);line(g,pts,function(t,k){return .5+.7*h((k%84)*3+i);},.6);}
      for(i=0;i<(o.hands||4);i++){x=(i+.2+.5*h(i*5))*P/(o.hands||4);var a=(h(i*9)-.5)*.5;line(g,[[x,H/2],[x+52*Math.cos(a),H/2+52*Math.sin(a)*.5],[x+104*Math.cos(a),H/2+104*Math.sin(a)*.5]],function(t){return t<.75?1.5+2*t:6.5*(1-t)*3.2;});line(g,[[x,H/2],[x-38,H/2-9*(h(i)<.5?-1:1)]],nib(3.6,i));around(g,x,function(c){c.fillStyle=INK;c.globalAlpha=1;c.beginPath();c.arc(0,H/2,7,0,TAU);c.fill();c.strokeStyle=PAPER;c.lineWidth=2.2;c.stroke();c.fillStyle=PAPER;});}
    },
    road:function(g){
      var i,x,n=12;g.fillStyle=PAPER;for(i=0;i<n;i++){x=i*P/n;line(g,[[x+8,H/2],[x+36,H/2+1],[x+66,H/2]],function(t){return 5.2*(t<.06||t>.94?.6:1)*(.85+.25*h(i+t*9));});}
      for(i=0;i<168;i++){x=i*P/168;[20,34,H-34,H-20].forEach(function(y,k){if(h(i*3+k)<.16)return;line(g,[[x,y-4],[x+6,y+4]],nib(1.7,i+k),.55+.35*h(i+k*5));});}
    },
    eye:function(g){
      var i,n=17,k;g.fillStyle=PAPER;for(i=0;i<60;i++){var x0=h(i*3.1)*P,y0=H*(.05+.9*h(i*7.9));line(g,[[x0,y0],[x0+50,y0+7*(h(i)-.5)],[x0+110+90*h(i*2),y0+12*(h(i)-.5)]],nib(1.2,i),.5);}
      for(i=0;i<n;i++){var x=(i+.4*h(i*3))*P/n,y=H*(.5+(h(i*7)-.5)*.46),r=15+17*h(i*5),open=.34+.34*h(i*11),a=(h(i*13)-.5)*.5;(function(x,y,r,open,a,i){around(g,x,function(c){c.translate(0,y);c.rotate(a);c.globalAlpha=1;c.fillStyle=INK;c.beginPath();c.moveTo(-r*1.35,0);c.quadraticCurveTo(0,-r*open*2.3,r*1.35,0);c.quadraticCurveTo(0,r*open*2,-r*1.35,0);c.fill();c.strokeStyle=PAPER;c.lineCap='round';
        c.lineWidth=3.2;c.beginPath();c.moveTo(-r*1.35,0);c.quadraticCurveTo(0,-r*open*2.3,r*1.35,0);c.stroke();c.lineWidth=1.6;c.beginPath();c.moveTo(r*1.35,0);c.quadraticCurveTo(0,r*open*2,-r*1.35,0);c.stroke();c.fillStyle=PAPER;c.beginPath();c.arc(0,0,r*open*.82,0,TAU);c.fill();c.fillStyle=INK;c.beginPath();c.ellipse(0,0,r*open*.2,r*open*.6,0,0,TAU);c.fill();c.fillStyle=PAPER;
        c.lineWidth=1.5;c.globalAlpha=.85;for(k=-2;k<=2;k++){c.beginPath();c.moveTo(k*r*.42,-r*open*(1.35-Math.abs(k)*.22));c.lineTo(k*r*.56,-r*open*(1.35-Math.abs(k)*.22)-r*.26);c.stroke();}});})(x,y,r,open,a,i);}
    },
    bricks:function(g){
      var r,x,w,rows=3,bh=H/rows,i=0;g.fillStyle=PAPER;
      for(r=0;r<rows;r++){x=r*31;while(x<P+r*31-30){i++;w=Math.min(54+h(i*3)*62,P+r*31-x);if(P+r*31-x-w<40)w=P+r*31-x;var y=r*bh;
        line(g,[[x+3,y+3],[x+w*.5,y+2+2*h(i)],[x+w-4,y+3]],nib(2.5,i));line(g,[[x+3,y+3],[x+2+2*h(i),y+bh*.5],[x+4,y+bh-3]],nib(2.1,i*3));line(g,[[x+5,y+bh-3],[x+w-5,y+bh-2]],nib(1,i*5),.6);
        for(var k=0;k<4;k++){var a=h(i*9+k),sx=x+8+a*(w-34),sy=y+7+h(i+k*7)*(bh-14);line(g,[[sx,sy],[sx+10+12*a,sy+(h(k+i)-.5)*5]],nib(1.1,k+i),.5);}
        if(h(i*17)<.24)line(g,[[x+w*.3,y+3],[x+w*.42,y+bh*.4],[x+w*.36,y+bh*.65],[x+w*.55,y+bh-3]],nib(1.9,i),.95);x+=w;}}
    }};
  function plain(g,pts,w,a){ // 제자리에만 그리는 선(감긴 물결처럼 이미 옮겨 놓은 판에서)
    var i,n=pts.length,L=[],R=[];for(i=0;i<n;i++){var p=pts[Math.max(0,i-1)],r=pts[Math.min(n-1,i+1)],nx=p[1]-r[1],ny=r[0]-p[0],d=Math.hypot(nx,ny)||1,q=w(i/(n-1),i);L.push([pts[i][0]+nx*q/d,pts[i][1]+ny*q/d]);R.push([pts[i][0]-nx*q/d,pts[i][1]-ny*q/d]);}
    g.globalAlpha=a;g.beginPath();L.forEach(function(p,i){g[i?'lineTo':'moveTo'](p[0],p[1]);});R.reverse().forEach(function(p){g.lineTo(p[0],p[1]);});g.closePath();g.fill();
  }
  // 위아래 끝은 띠의 거친 먹 가장자리에 스미게 지운다
  function bake(canvas,name){
    var t=THEMES[name],g,l;if(!t)return null;canvas.width=P;canvas.height=H;g=canvas.getContext('2d');if(!g)return null;g.lineJoin='round';
    DRAW[t[0]](g,t[1]);g.globalAlpha=1;g.globalCompositeOperation='destination-in';l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(.09,'rgba(0,0,0,.9)');l.addColorStop(.91,'rgba(0,0,0,.9)');l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,P,H);g.globalCompositeOperation='source-over';return canvas;
  }
  return {bake:bake,THEMES:THEMES,P:P,H:H};
});
