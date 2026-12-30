/* 한 폭의 그림(12-30): 한 판의 움직임이 매화 가지가 된다.
 *  · 내가 좌우로 움직인 자취가 아래에서 위로 자라는 줄기가 되고, 탄을 스친 곳마다 곁가지에 꽃이 핀다. 만개한 순간은 큰 꽃송이로 남는다.
 *  · 맞은 자리에는 먹이 튀고 꽃잎이 진다. 쓰러지면 가지가 거기서 멈추고, 깨면 달이 뜬다.
 *  · 적는 일은 가볍다(6틱마다 자리 하나). 그리는 것은 결과 화면에서 한 번뿐이다. 판정·점수와 무관하다. */
(function(root){
  'use strict';
  var EVERY=6,LIMIT=6000,W=900,H=1350,INK='#1f1a18',TAU=Math.PI*2;
  var rec=null;
  function begin(s){rec={run:s,stage:s.stageIndex,seg:s.seg,hero:s.hero,x:[],lv:[],marks:[],graze:s.graze,v:s.hue?s.hue.v:0,gain:0,bloom:null,grazes:0,hits:0,blooms:0};}
  // 화면이 한 틱마다 부른다. 스테이지가 바뀌면 새 종이를 편다.
  function tick(s){
    if(!s||!s.player)return;if(!rec||rec.run!==s||rec.stage!==s.stageIndex)begin(s);
    if(s.stage==='won'||s.stage==='lost'||s.stage==='break'&&!s.boss.present)return;
    var h=s.hue,on=!!h&&s.tick<h.until;if(rec.bloom){if(on)rec.bloom.n=Math.max(rec.bloom.n,h.eaten|0);else rec.bloom=null;}
    if(s.tick%EVERY||rec.x.length>=LIMIT)return;
    rec.x.push(Math.round(s.player.x));rec.lv.push(on?5:h?h.lv:0);
    // 꽃 한 송이 = 스침 한 번, 또는 색이 7만큼 오른 것(몹을 물리치거나 하트를 먹어 오른 색도 꽃이 된다)
    var g=s.graze-rec.graze,d=h?h.v-rec.v:0;rec.graze=s.graze;rec.v=h?h.v:0;if(d>0&&d<60)rec.gain+=d;if(g>0)rec.grazes+=g;
    var c=Math.floor(rec.gain/7);rec.gain-=c*7;c=Math.max(g,c);if(c>0)rec.marks.push({k:'g',at:rec.x.length-1,n:c});
  }
  function onEvent(e,s){
    if(!rec||rec.run!==s)return;var at=Math.max(0,rec.x.length-1);
    if(e==='hurt'){rec.hits++;rec.marks.push({k:'h',at:at,n:1});}
    else if(e==='hueBloom'){rec.blooms++;rec.marks.push(rec.bloom={k:'b',at:at,n:1});}
  }
  function seeded(n){var x=(n*2654435761+97)>>>0;return function(){x=(Math.imul(x,1664525)+1013904223)>>>0;return ((x>>>8)&65535)/65536;};}
  function lerp(a,b,t){return a+(b-a)*t;}
  function clamp(v,a,b){return v<a?a:v>b?b:v;}

  /* ── 기록에서 가지의 뼈대를 뽑는다(그림 없이도 검사할 수 있게 따로 둔다) ── */
  // 스테이지마다 다른 짜임: 곧게 선 나무, 왼쪽 구석에서 기운 나무, 큰 달 아래 낮은 나무, 오른쪽 구석에서 기운 나무
  var PLAN=[[.46,0,0],[.29,.34,0],[.55,-.05,90],[.7,-.33,0]];
  function skeleton(r,grown,ceil){
    var n=r.x.length,L=PLAN[r.stage%4],out={trunk:[],twigs:[],blooms:[],hits:[],home:W*(L[0]+.03*(r.stage*3%3-1))};if(n<8)return out;
    var win=Math.max(3,Math.round(n/26)),xs=[],i,j,sum,w;
    for(i=0;i<=80;i++){var c=i/80*(n-1);sum=w=0;for(j=Math.max(0,Math.floor(c-win*2));j<=Math.min(n-1,c+win*2);j++){var q=Math.exp(-(j-c)*(j-c)/(2*win*win));sum+=r.x[j]*q;w+=q;}xs.push(sum/w);}
    var lo=Math.min.apply(null,xs),hi=Math.max.apply(null,xs),mid=(lo+hi)/2,span=Math.max(70,hi-lo),top=lerp(H-190,Math.max(ceil||0,235+L[2]),clamp(grown,.12,1));
    // 자취의 폭을 종이에 맞춰 편다: 조금만 움직인 판도 곧은 막대가 아니라 굽은 가지가 되게
    for(i=0;i<=80;i++){var t=i/80,lean=Math.sin(t*2.6+(r.stage%7))*70;out.trunk.push({x:out.home+L[1]*W*Math.pow(t,1.15)*clamp(grown,.4,1)+(xs[i]-mid)/span*W*(L[1]>.1||L[1]<-.1?.3:.42)*(.25+.75*Math.min(1,t*2.2))+lean*(1-t*.4),y:lerp(H-190,top,t),t:t});}
    // 너무 눕지 않게: 가로로 간 만큼이 올라간 만큼의 1.15배를 넘으면 전체 폭을 줄인다
    var T=out.trunk,steep=0;for(i=8;i<=80;i++)steep=Math.max(steep,Math.abs(T[i].x-T[i-8].x)/Math.max(1,T[i-8].y-T[i].y));
    if(steep>1.15){var cx=T.reduce(function(a,b){return a+b.x;},0)/T.length;T.forEach(function(q){q.x=out.home+(cx-out.home)*.5+(q.x-cx)*1.15/steep;});}
    T.forEach(function(q){q.x=clamp(q.x,96,W-96);});out.trunk=round(bend(T,9));
    var CL=Math.max(9,Math.round(22*clamp(grown,.3,1))),g=new Array(CL).fill(0),lv=new Array(CL).fill(0);
    r.marks.forEach(function(m){var u=m.at/Math.max(1,n-1),k=Math.min(CL-1,Math.floor(u*CL));if(m.k==='g'){g[k]+=m.n;lv[k]=Math.max(lv[k],r.lv[m.at]||0);}else if(m.k==='b')out.blooms.push({t:u,n:m.n});else out.hits.push({t:u});});
    for(i=0;i<CL;i++)if(g[i]||i>2&&i%3===r.stage%3)out.twigs.push({t:clamp((i+.5)/CL,.08,.97),n:g[i],lv:lv[i],side:(xs[Math.min(80,Math.round((i+1)/CL*80))]>=xs[Math.round(i/CL*80)]?1:-1)*(i%3===2?-1:1)});
    return out;
  }
  // 매화 가지의 모난 마디: 꺾이는 자리만 남기고 그 사이는 곧게 잇는다
  function bend(p,eps){
    var keep=[0,p.length-1];(function cut(a,b){var m=0,at=-1,A=p[a],B=p[b],L=Math.hypot(B.x-A.x,B.y-A.y)||1;for(var i=a+1;i<b;i++){var d=Math.abs((B.x-A.x)*(A.y-p[i].y)-(A.x-p[i].x)*(B.y-A.y))/L;if(d>m){m=d;at=i;}}if(m>eps){keep.push(at);cut(a,at);cut(at,b);}})(0,p.length-1);
    return keep.sort(function(a,b){return a-b;}).map(function(i){return p[i];});
  }
  // 마디를 둥글린다: 꺾이는 자리 앞뒤를 짧은 활로 잇는다(각목을 이은 듯한 모서리를 없앤다)
  function round(p){var out=[p[0]],i;for(i=1;i<p.length-1;i++){var a=p[i-1],b=p[i],c=p[i+1];[[a,.24],[a,.09],[c,.09],[c,.24]].forEach(function(q){var u=q[1];out.push({x:lerp(b.x,q[0].x,u),y:lerp(b.y,q[0].y,u),t:lerp(b.t,q[0].t,u)});});}out.push(p[p.length-1]);return out;}
  function along(p,t){for(var i=1;i<p.length;i++)if(p[i].t>=t){var a=p[i-1],b=p[i],u=(t-a.t)/Math.max(1e-6,b.t-a.t);return {x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),a:Math.atan2(b.y-a.y,b.x-a.x)};}var e=p[p.length-1],q=p[p.length-2]||e;return {x:e.x,y:e.y,a:Math.atan2(e.y-q.y,e.x-q.x)};}

  /* ── 붓: 갈라진 붓털 여러 올로 긋는다. 가장자리는 짙고 가운데는 비백(날아간 흰 자리)이 남는다 ── */
  function stroke(g,p,w0,w1,r,dry,tone,blunt){
    if(p.length<2)return;var len=0,i,k,pts=[];
    for(i=1;i<p.length;i++){var a=p[i-1],b=p[i],L=Math.hypot(b.x-a.x,b.y-a.y),c=Math.max(2,Math.round(L/9));for(k=0;k<c;k++){var u=k/c;pts.push({x:lerp(a.x,b.x,u)+(r()-.5)*2.2,y:lerp(a.y,b.y,u)+(r()-.5)*2.2,a:Math.atan2(b.y-a.y,b.x-a.x),s:len+L*u,knee:Math.min(u,1-u)*L});}len+=L;}
    pts.push({x:p[p.length-1].x,y:p[p.length-1].y,a:pts[pts.length-1].a,s:len,knee:0});
    for(i=1;i<pts.length-1;i++){var d=pts[i+1].a-pts[i-1].a;pts[i].n=pts[i-1].a+Math.atan2(Math.sin(d),Math.cos(d))/2;}pts[0].n=pts[0].a;pts[pts.length-1].n=pts[pts.length-1].a;
    function width(q){var t=q.s/len;return lerp(w0,w1,Math.pow(t,.72))*(1+.26*Math.exp(-q.knee/12))*(t>.96&&!blunt?.5+.5*(1-t)/.04:1);}
    var hairs=Math.max(4,Math.round(w0*.62));g.lineCap='round';g.lineJoin='round';
    g.beginPath();for(i=0;i<pts.length;i++){var h=width(pts[i])*.5;g.lineTo(pts[i].x-Math.sin(pts[i].n)*h,pts[i].y+Math.cos(pts[i].n)*h);}for(i=pts.length-1;i>=0;i--){h=width(pts[i])*.5;g.lineTo(pts[i].x+Math.sin(pts[i].n)*h,pts[i].y-Math.cos(pts[i].n)*h);}g.closePath();if(dry>.5){g.globalAlpha=1;g.fillStyle='#e9dcc4';g.fill();}g.globalAlpha=.5*tone;g.fillStyle='#4a403a';g.fill(); // 줄기는 종이빛을 먼저 깔아 뒤의 곁가지가 비치지 않게
    g.strokeStyle=INK;
    for(k=0;k<hairs;k++){var o=hairs>1?k/(hairs-1)*2-1:0,edge=Math.abs(o),wet=(.34+.62*edge*edge)*tone*(.75+r()*.4),phase=r()*40,gap=dry*(1.15-edge*.75),from=w0*(.3+r()*3.2),open=false;
      for(i=0;i<pts.length;i++){var q=pts[i],hw=width(q)*.5,z=Math.sin(q.s*.021+phase)+Math.sin(q.s*.053+phase*2.3)*.7+(r()-.5)*.5,off=z>1.35-gap*1.5&&q.s>from,x=q.x-Math.sin(q.n)*hw*o,y=q.y+Math.cos(q.n)*hw*o;
        if(off){if(open){g.stroke();open=false;}continue;}
        if(!open){g.beginPath();g.moveTo(x,y);open=true;g.globalAlpha=clamp(wet,0,1);g.lineWidth=Math.max(.8,hw*2/hairs*1.5);}else{g.lineTo(x,y);if((i+k*5)%14===13){g.stroke();g.beginPath();g.moveTo(x,y);g.lineWidth=Math.max(.8,hw*2/hairs*1.5);}}}
      if(open)g.stroke();}
    g.globalAlpha=1;
  }
  function paper(g,r,won){
    var a=g.createLinearGradient(0,0,0,H);(won?[[0,'#efe4cc'],[.5,'#f5ecd8'],[1,'#eadcc0']]:[[0,'#9d95a0'],[.34,'#bfb0ab'],[.66,'#dcbf9f'],[.8,'#e6c29a'],[.88,'#cdb193'],[1,'#b9a48a']]).forEach(function(q){a.addColorStop(q[0],q[1]);});g.fillStyle=a;g.fillRect(0,0,W,H);
    g.lineCap='round';for(var i=0;i<520;i++){var x=r()*W,y=r()*H,l=8+r()*34,t=r()*TAU;g.globalAlpha=.05+r()*.07;g.strokeStyle=r()<.6?'#b9a47e':'#fffaf0';g.lineWidth=.6+r();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(t)*l*.5+(r()-.5)*9,y+Math.sin(t)*l*.5+(r()-.5)*9,x+Math.cos(t)*l,y+Math.sin(t)*l);g.stroke();}
    g.globalAlpha=1;
  }
  /* 먼 풍경: 부마다 다른 실루엣 두 겹. 작은 판에 그려 크게 늘리면 가장자리가 물에 풀린 듯 부드러워진다 */
  var FAR=['ruin','roof','tower','peak','gate','ruin','city','dream'];
  function far(g,kind,R,color){
    var S=5,w=Math.ceil(W/S),h=Math.ceil(H/S);
    for(var k=0;k<2;k++){
      var d=document.createElement('canvas');d.width=w;d.height=h;var c=d.getContext('2d');
      var base=h*(k?.79:.7),tall=h*(k?.15:.2),x=-8,p=[],s=R()*9,i;
      if(kind==='peak'||kind==='dream')for(i=0;i<=w+8;i+=2){var v=kind==='peak'?Math.pow(Math.abs(Math.sin(i*.034+s)),2.2)*.75+Math.abs(Math.sin(i*.093+s*2))*.25:.42+.3*Math.sin(i*.03+s)+.12*Math.sin(i*.071+s*3);p.push([i,base-tall*v*(kind==='dream'?.8:1.15)]);}
      else while(x<w+10){var z=kind==='roof'?26+R()*18:kind==='city'?9+R()*12:kind==='tower'?4+R()*7:kind==='gate'?16+R()*14:10+R()*16,u=base-tall*(.25+R()*.75),gap=2+R()*(kind==='city'?3:kind==='roof'?6:14);
        if(kind==='roof'){u=base-tall*(.2+R()*.4);p.push([x+3,base],[x+3,u+4],[x-2,u+3],[x+z*.25,u-1],[x+z*.32,u-4],[x+z*.68,u-4],[x+z*.75,u-1],[x+z+2,u+3],[x+z-3,u+4],[x+z-3,base]);} // 추녀가 들린 기와지붕
        else if(kind==='gate')p.push([x,base],[x,u],[x-2,u-1],[x-2,u-3],[x+z+2,u-3],[x+z+2,u-1],[x+z,u],[x+z,base],[x+z-2,base],[x+z-2,u+4],[x+2,u+4],[x+2,base]); // 기둥 둘에 들보를 얹은 문
        else if(kind==='ruin'){var br=R();p.push([x,base],[x,u+br*5],[x+z*.3,u+2],[x+z*.36,u-tall*.16*br],[x+z*.6,u+1],[x+z*.8,u+6*R()],[x+z,u+3+R()*8],[x+z,base]);} // 허물어진 성벽
        else p.push([x,base],[x,u],[x+z*(kind==='tower'?.5:.1),u-(kind==='tower'?6:0)],[x+z,u],[x+z,base]);
        x+=z+gap;}
      c.beginPath();c.moveTo(-10,h);p.forEach(function(q){c.lineTo(q[0],q[1]);});c.lineTo(w+10,h);c.closePath();
      var m=c.createLinearGradient(0,base-tall*1.2,0,base+h*.03);m.addColorStop(0,k?'rgba(74,66,60,.24)':'rgba(96,90,86,.15)');m.addColorStop(.75,k?'rgba(74,66,60,.08)':'rgba(96,90,86,.04)');m.addColorStop(1,'rgba(96,90,86,0)');c.fillStyle=m;c.fill();
      c.globalCompositeOperation='destination-out';for(i=0;i<13;i++){var fx=(i+R()*.8-.4)/12*w,fz=tall*(.42+R()*.5),fy=base-tall*(R()*.3-.12),e=c.createRadialGradient(fx,fy,0,fx,fy,fz);e.addColorStop(0,'rgba(0,0,0,.95)');e.addColorStop(.45,'rgba(0,0,0,.6)');e.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=e;c.fillRect(fx-fz,fy-fz,fz*2,fz*2);}
      c.clearRect(0,base+tall*.02,w,h);
      g.drawImage(d,0,0,w*S,h*S);
    }
  }
  // 홍운탁월: 달은 그리지 않고 둘레의 구름을 칠해 드러낸다. 크기·높이·차고 기움은 스테이지마다 다르다
  function moonOf(r,right,row){var k=r.stage*7+3,z=r.stage%4===2?172:[92,120,76,138,104][k%5],y=[270,330,240,380,300,350,255][k%7],x=Math.min(W*(.74-.06*(k%3)/2),W-178-z);return {x:right?x:W-x,y:Math.max(y,z+(row?232:96)),z:z,phase:[0,0,.34,0,-.3,0,.6][r.stage%7]};}
  function moon(g,m,color,R,art){
    var ring=document.createElement('canvas');ring.width=W;ring.height=700;var c=ring.getContext('2d'),i;
    for(i=0;i<7;i++){var a=i/7*TAU+R()*.5;art.wash(c,m.x+Math.cos(a)*m.z*.55,m.y+Math.sin(a)*m.z*.4,R()*TAU,m.z*(3.1+R()*1.2),i%3?'#7d756d':color,.2);}
    // 달 자리를 도려낸다. 테두리는 2~3화소로 풀어 붓이 멈춘 자리처럼
    function hole(x,y,z){var e=c.createRadialGradient(x,y,z*.955,x,y,z*1.015);e.addColorStop(0,'rgba(0,0,0,1)');e.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=e;c.beginPath();c.arc(x,y,z*1.03,0,TAU);c.fill();}
    c.globalCompositeOperation='destination-out';hole(m.x,m.y,m.z);c.globalCompositeOperation='source-over';
    if(m.phase){c.save();c.beginPath();c.arc(m.x,m.y,m.z*.985,0,TAU);c.clip();c.beginPath();c.rect(0,0,W,700);c.arc(m.x+m.z*m.phase*1.1,m.y-m.z*.12,m.z*.98,0,TAU,true);c.fillStyle='rgba(112,102,94,.2)';c.fill('evenodd');c.restore();} // 기운 달
    g.drawImage(ring,0,0);
    var glow=g.createRadialGradient(m.x,m.y,0,m.x,m.y,m.z);glow.addColorStop(0,'rgba(255,251,241,.62)');glow.addColorStop(.93,'rgba(255,250,240,.55)');glow.addColorStop(1,'rgba(255,250,240,0)');g.fillStyle=glow;g.beginPath();g.arc(m.x,m.y,m.z,0,TAU);g.fill();
    for(i=0;i<3;i++)art.wash(g,m.x+(R()-.5)*m.z*.9,m.y+(R()-.5)*m.z*.9,R()*TAU,m.z*(.5+R()*.4),'#b9ae9c',.12); // 달 속의 옅은 그늘
  }
  // 저무는 해: 쓰러진 판의 지평선에 반쯤 걸린다
  function dusk(g,sun){var x=sun.x,y=sun.y,z=sun.z,e=g.createRadialGradient(x,y,z*.6,x,y,430);e.addColorStop(0,'rgba(255,224,178,.7)');e.addColorStop(1,'rgba(255,214,164,0)');g.fillStyle=e;g.fillRect(x-430,y-430,860,860);e=g.createRadialGradient(x,y,z*.9,x,y,z*1.03);e.addColorStop(0,'rgba(255,236,204,.95)');e.addColorStop(1,'rgba(255,236,204,0)');g.fillStyle=e;g.beginPath();g.arc(x,y,z*1.05,0,TAU);g.fill();}
  // 부러진 끝: 찢긴 속살이 드러나고, 꺾인 윗동은 껍질 한 줄에 매달린다
  function snapped(g,tip,w,wind,R,art){
    var x=tip.x+wind*w*.34,y=tip.y,j,p=[{x:x-wind*w*.2,y:y+6},{x:x+wind*w*.75,y:y-w*.12},{x:x+wind*(w*1.35+16),y:y+w*.9},{x:x+wind*(w*1.5+26),y:y+w*1.5+66},{x:x+wind*(w*1.3+48),y:y+w*1.5+150}];
    p.forEach(function(q){q.x=clamp(q.x,40,W-40);});
    [[.46,1,74],[.66,-1,62],[.84,1,54]].forEach(function(v){var s=Math.min(3,Math.floor(v[0]*4)),f=v[0]*4-s,A=p[s],B=p[s+1],bx=lerp(A.x,B.x,f),by=lerp(A.y,B.y,f),q=[{x:bx,y:by},{x:bx+v[1]*wind*v[2]*.5,y:by+v[2]*.28},{x:bx+v[1]*wind*v[2]*.7,y:by+v[2]*.85}];stroke(g,q,7,1.6,R,.3,.9);art.side(g,q[2].x,q[2].y,Math.PI+(R()-.5)*.8,50,0);art.side(g,q[1].x,q[1].y,Math.PI*.8,42,0);});
    stroke(g,p,w*.74,4,R,.45,1);
    g.save();g.translate(tip.x,tip.y);g.rotate(tip.a+Math.PI/2);var n=11,h=[];for(j=0;j<=n;j++){var u=j/n,side=wind>0?1-u:u;h.push([(u-.5)*w*.94+(j%n?(R()-.5)*w*.07:0),-w*(.02+Math.pow(side,1.5)*.95)*(j%2?.35+R()*.4:.75+R()*.6)]);}
    g.beginPath();g.moveTo(-w*.5,w*.26);h.forEach(function(q){g.lineTo(q[0],q[1]);});g.lineTo(w*.5,w*.26);g.quadraticCurveTo(0,w*.62,-w*.5,w*.26);g.closePath();var e=g.createLinearGradient(0,-w,0,w*.5);e.addColorStop(0,'#efe0c6');e.addColorStop(.55,'#cbb08c');e.addColorStop(1,'#5b483a');g.fillStyle=e;g.fill();g.strokeStyle=INK;g.lineJoin='round';g.lineWidth=1.8;g.globalAlpha=.85;g.stroke();
    g.lineWidth=1.3;g.globalAlpha=.55;g.strokeStyle='#5f432c';for(j=1;j<n;j++){g.beginPath();g.moveTo(h[j][0],h[j][1]+5);g.lineTo(h[j][0]*.94,w*.28);g.stroke();}
    g.restore();g.globalAlpha=1;
  }
  // 달을 보는 쪽 줄기에 옅은 달빛, 등진 쪽에 그늘
  function rim(g,p,w0,mo,R){var i,a,b,hw,s;g.lineCap='round';for(i=16;i<97;i++){a=along(p,i/100);b=along(p,(i+1.1)/100);hw=lerp(w0,8,Math.pow(i/100,.72))*.5;s=(-Math.sin(a.a)*(mo.x-a.x)+Math.cos(a.a)*(mo.y-a.y))>0?1:-1;var near=Math.exp(-Math.hypot(mo.x-a.x,mo.y-a.y)/430);
    g.strokeStyle='#120e0d';g.globalAlpha=.2;g.lineWidth=hw*.62;g.beginPath();g.moveTo(a.x+Math.sin(a.a)*hw*s*.62,a.y-Math.cos(a.a)*hw*s*.62);g.lineTo(b.x+Math.sin(b.a)*hw*s*.62,b.y-Math.cos(b.a)*hw*s*.62);g.stroke();
    if(R()<.14)continue;g.strokeStyle='#fff1d2';g.globalAlpha=.1+.75*near;g.lineWidth=1.4+hw*.16;g.beginPath();g.moveTo(a.x-Math.sin(a.a)*hw*s*.8,a.y+Math.cos(a.a)*hw*s*.8);g.lineTo(b.x-Math.sin(b.a)*hw*s*.8,b.y+Math.cos(b.a)*hw*s*.8);g.stroke();}g.globalAlpha=1;}
  /* 그림 한 장. art: {flower(g,x,y,rot,size,alpha,tilt), side(g,x,y,rot,size,step), petal(g,x,y,rot,size,step,alpha), splash(g,x,y,rot,size,alpha,big), wash(g,x,y,rot,size,color,alpha)}, o: {part, tint, tint2, won, grown, small, title, lines[], cjk, font(px), rtl} */
  function paint(cv,r,art,o){
    cv.width=W;cv.height=H;var g=cv.getContext('2d'),k=skeleton(r,o.won?1:o.grown,o.cjk?0:300),R=seeded(r.stage*131+r.x.length*7+r.grazes*3+1),i,j;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';paper(g,R,o.won);if(k.trunk.length<2)return k;
    var tip=k.trunk[k.trunk.length-1],right=tip.x<W/2,wind=right?1:-1,mo=o.won?moonOf(r,right,!o.cjk):null;
    var sun=mo||{x:right?W*.78:W*.22,y:H*.735,z:88};
    function clear(x,y,m){return Math.hypot(x-sun.x,y-sun.y)>sun.z+m;} // 달 위에는 먹도 짙은 색도 올리지 않는다
    if(!mo)dusk(g,sun);
    far(g,FAR[(o.part|0)%8],R,o.tint);
    // 색 바람: 색이 올랐던 만큼 뒤에 담채가 깔린다
    var tone=r.lv.reduce(function(a,b){return a+Math.min(4,b);},0)/Math.max(1,r.lv.length)/4;
    if(mo)moon(g,mo,o.tint2,R,art);
    for(i=0;i<9;i++){var q=along(k.trunk,.08+R()*.86),z=380+R()*340,wx=clamp(q.x+(R()-.5)*430,70,W-70),wy=q.y+(R()-.5)*150;if(clear(wx,wy,z*.2))art.wash(g,wx,wy,R()*TAU,z,i%3===1?o.tint2:o.tint,(.15+.3*tone)*(.55+R()*.6));}
    // 만개한 꽃은 줄기를 가리지 않게 옆으로 비켜 짧은 가지에 단다
    var big=k.blooms.map(function(b){var a=along(k.trunk,b.t),z=clamp(140+Math.sqrt(b.n)*13,140,280)*(o.won?1:.78),next=along(k.trunk,Math.min(1,b.t+.08)),s=next.x>a.x?-1:1;if(a.x+s*z*.8<40||a.x+s*z*.8>W-40)s=-s;var x=a.x+s*z*.56,y=a.y-z*(.1+R()*.14);if(!clear(x,y,z*.3)){s=-s;x=a.x+s*z*.56;}return {a:a,x:clamp(x,z*.45,W-z*.45),y:y,z:z,s:s,rot:s*(.26+R()*.35)};});
    big.forEach(function(b){for(var i=0;i<3;i++)art.wash(g,b.x+(R()-.5)*90,b.y+(R()-.5)*90,R()*TAU,b.z*(1.9+R()*.8),i===1?o.tint2:o.tint,.32);});
    function flat(x,y,z,squash,color,a){g.save();g.translate(x,y);g.scale(1,squash);art.wash(g,0,0,R()*TAU,z,color,a);g.restore();} // 땅에 누운 먹 자국
    for(i=0;i<4;i++)flat(W*(.05+.9*i/3),H-196+R()*44,520+R()*240,.2,'#6d635a',.1); // 먼 풍경과 발밑 사이의 낮은 둔덕
    for(i=0;i<7;i++)flat(W*(.02+.96*i/6),H-112+R()*24,460+R()*260,.17,'#5d534b',.17); // 옅게 가로로 퍼진 땅
    // 곁가지(줄기보다 먼저) → 줄기 → 꽃
    var buds=[];
    k.twigs.forEach(function(t,ix){
      var a=along(k.trunk,t.t),L=120+Math.min(1,Math.sqrt(t.n)/6)*170,side=t.side;
      big.forEach(function(b){if(Math.abs(b.a.y-a.y)<b.z*.62)side=-b.s;}); // 큰 꽃이 달린 쪽은 비운다
      var dir=-Math.PI/2+side*(.62+R()*.5),p=[{x:a.x,y:a.y}],x=a.x,y=a.y,n=3+(t.n>8?1:0);
      if(x+Math.cos(dir)*L<46||x+Math.cos(dir)*L>W-46){side=-side;dir=-Math.PI/2+side*(.62+R()*.4);}
      for(j=0;j<n;j++){dir+=(j%2?-1:1)*side*(.16+R()*.3);x+=Math.cos(dir)*L/n+wind*j*2.2;y+=Math.sin(dir)*L/n;p.push({x:clamp(x,34,W-34),y:Math.max(70,y)});}
      var w=lerp(17,7,t.t);stroke(g,p,w,2.2,R,.35,.92);
      if(t.n>4){var s=p[1+(n>3?1:0)],d2=dir-side*(1.1+R()*.4),e=L*.42,p2=[s,{x:s.x+Math.cos(d2)*e*.5,y:s.y+Math.sin(d2)*e*.5},{x:s.x+Math.cos(d2+.3*side)*e,y:s.y+Math.sin(d2+.3*side)*e}];stroke(g,p2,w*.6,1.6,R,.3,.88);for(j=0;j<Math.min(4,t.n/5);j++)buds.push({p:p2,u:.45+.55*(j+.5)/4,lv:t.lv,ix:ix+j});}
      var pale=!o.won&&t.t>.55;if(!t.n||pale&&ix%2){for(j=1;j<p.length;j++)buds.push({p:p,u:j/(p.length-1),lv:0,ix:2,bud:true});return;}
      var c=Math.min(pale?3:8,2+Math.round(Math.sqrt(t.n)*1.4));for(j=0;j<c;j++)buds.push({p:p,u:.42+.58*(j+.3+R()*.4)/c,lv:pale?Math.min(1,t.lv):t.lv,ix:ix+j});
    });
    big.forEach(function(b){stroke(g,[{x:b.a.x,y:b.a.y+18},{x:lerp(b.a.x,b.x,.45),y:lerp(b.a.y+18,b.y,.3)},{x:b.x,y:b.y}],13,6,R,.3,.95);}); // 큰 꽃의 꽃자루
    var w0=46+Math.min(24,r.x.length/7),root=k.trunk[0],foot=[{x:root.x-(k.trunk[1].x-root.x)*.18,y:H-124}].concat(k.trunk);
    [[-1,1],[1,.86],[-.34,.6],[.45,.5]].forEach(function(v){var s=v[0],l=w0*(1.05+R()*.5);stroke(g,[{x:root.x+s*w0*.12,y:H-176-14*v[1]},{x:root.x+s*w0*.52,y:H-136},{x:root.x+s*(w0*.5+l*.62),y:H-117+R()*9}],w0*.6*v[1],3,R,.4,.95);}); // 땅을 움켜쥔 뿌리
    var wt=w0*.62;if(!o.won){tip.a=along(k.trunk,1).a;art.wash(g,tip.x,tip.y-10,R()*TAU,300,'#5a4d48',.3);}
    stroke(g,foot,w0*1.2,o.won?8:wt,R,.62,1,!o.won);if(mo)rim(g,k.trunk,w0*1.2,mo,R);else snapped(g,tip,wt,wind,R,art);
    for(i=0;i<8;i++)flat(root.x+(R()-.5)*190+(mo?(mo.x<root.x?46:-46):0),H-120+R()*16,230+R()*220,.17,'#3a322d',.33); // 뿌리를 덮는 땅
    for(i=0;i<9;i++){var tx=i<4?root.x+(R()-.5)*w0*4.6:R()*W,ty=H-114+R()*20,tn=3+Math.floor(R()*4);for(j=0;j<tn;j++){var gh=(i<4?20:14)+R()*30,gl=wind*(8+R()*20)+(j-tn/2)*7,gx=tx+(j-tn/2)*4;g.globalAlpha=i<4?.78:.4;g.strokeStyle=INK;g.lineWidth=1.3+R()*1.5;g.lineCap='round';g.beginPath();g.moveTo(gx,ty);g.quadraticCurveTo(gx+gl*.15,ty-gh*.65,gx+gl,ty-gh);g.stroke();}}g.globalAlpha=1; // 바람에 누운 풀포기
    for(i=0;i<14;i++){var mt=along(k.trunk,Math.pow(R(),1.4)*.92),mz=3+R()*5;g.globalAlpha=.7;g.fillStyle=INK;g.beginPath();g.ellipse(mt.x+(R()<.5?-1:1)*w0*.5*(1-mt.y/H*.1),mt.y,mz,mz*(.55+R()*.4),R()*3,0,TAU);g.fill();}g.globalAlpha=1; // 태점: 줄기 가장자리에만
    // 맞은 자리: 옆에서 날아와 부딪힌 먹. 가까운 상처는 한 자리로 모으고 여섯 곳까지만 짙게
    var wounds=[];k.hits.forEach(function(h){var l=wounds[wounds.length-1];if(l&&h.t-l.t<.11)l.n++;else wounds.push({t:h.t,n:1});});
    var worst=wounds.reduce(function(a,b){return b.n>a.n?b:a;},{n:0});if(!o.won)wounds=wounds.filter(function(h){return h.t<.84;}); // 부러진 끝은 먹으로 덮지 않는다
    function spot(x,y,z,a,big,st){g.save();g.translate(x,y);g.rotate((R()-.5)*1.2);g.scale(st,1/st);art.splash(g,0,0,R()*TAU,z,a,big);g.restore();}
    wounds.forEach(function(h,ix){var a=along(k.trunk,h.t),s=ix%2?1:-1,z=(78+Math.min(4,h.n)*16)*(h===worst?1.3:.5+R()*.4),x=a.x+s*z*.5,y=a.y+(R()-.5)*24;if(!clear(x,y,z*1.35)){s=-s;x=a.x+s*z*.5;if(!clear(x,y,z*1.35))z*=.5;}
      if(clear(x,y,z*.4)){art.wash(g,x+s*16,y,R()*TAU,z*1.9,'#4a423c',.2);if(h===worst)spot(x+s*z*.3,y-6,z*1.5,.17,true,1.15+R()*.3);spot(x,y,z*.8,h===worst?.82:.3+R()*.35,false,1.1+R()*.45);if(h.n>1)spot(x+s*z*.7,y+z*.35,z*.3,.5,false,1.2);}
      for(var i=0;i<6;i++){var d=R();art.petal(g,clamp(a.x+wind*(30+d*260)+(R()-.5)*90,30,W-30),Math.min(H-128,a.y+50+d*230+R()*40),R()*TAU,24-d*9,i,.95-d*.35);}});
    // 꽃 없는 가지에는 봉오리만
    buds.forEach(function(b){var u=clamp(b.u,0,1)*(b.p.length-1),s=Math.min(b.p.length-2,Math.floor(u)),f=u-s,A=b.p[s],B=b.p[s+1],x=lerp(A.x,B.x,f)+(R()-.5)*14,y=lerp(A.y,B.y,f)+(R()-.5)*14,z=[34,44,54,62,72,82][b.lv]*(.82+R()*.36);if(b.bud)art.side(g,x,y,(R()-.5)*1.4,52,0);else if(b.ix%3===2)art.side(g,x,y,(R()-.5)*1.2,z*1.75,b.lv);else art.flower(g,x,y,R()*TAU,z,1,b.ix%3?.78:1);});
    // 만개: 비스듬히 핀 큰 꽃에서 꽃잎이 바람을 타고 휘돌아 나간다
    big.forEach(function(b){art.flower(g,b.x,b.y,b.rot,b.z,1,.88);for(var i=0;i<13;i++){var u=(i+R())/13,t=-Math.PI*.35+wind*u*2.4+(wind<0?Math.PI*1.7:0),d=b.z*(.55+u*1.25);art.petal(g,clamp(b.x+Math.cos(t)*d+wind*u*70,26,W-26),Math.min(H-128,b.y+Math.sin(t)*d*.8),t+R(),32-u*15,i,1-u*.45);}for(i=0;i<3;i++)art.petal(g,clamp(b.x+wind*(b.z*(.7+i*.42)+R()*40),40,W-40),Math.min(H-150,b.y+b.z*(.5+R()*.5)-i*30),R()*TAU,50+R()*16,i+2,.5);});
    var falls=Math.min(24,Math.round(r.grazes/3));for(i=0;i<falls;i++){var fu=(i+R())/falls,fx=root.x+wind*(fu*W*.62-60)+(R()-.5)*90;art.petal(g,(fx%W+W)%W,H*(.86-.3*Math.sin(fu*2.6)*R())-34,R()*TAU,17+R()*11,i,.9);}
    if(!o.won){for(i=0;i<4;i++)art.petal(g,clamp(tip.x-wind*(20+i*18)+wind*i*70,30,W-30),tip.y+40+i*i*30,R()*TAU,30-i*3,i,1-i*.14);for(i=0;i<34;i++){g.save();g.translate(clamp(root.x+(R()-.5)*(R()+.25)*760,20,W-20),H-120+R()*26);g.scale(1,.45);art.petal(g,0,0,R()*TAU,20+R()*13,i,.9);g.restore();}} // 땅에 쌓인 꽃잎
    k.root=root;k.top=Math.min.apply(null,k.trunk.map(function(q){return q.y;}));
    k.tip=tip;if(!o.bare)sign(g,o,right,R);return k;
  }
  // 글과 낙관. 한·중·일은 세로로, 나머지는 가로로 쓴다
  function sign(g,o,right,R){
    var x=right?W-84:84,y=112,i,ch,z;if(o.small){x=right?W-104:104;y=120;}g.fillStyle=INK;g.textBaseline='middle';g.textAlign='center';
    if(o.cjk){var s=o.title.replace(/\s+/g,' ');z=(s.length>9?38:46)*(o.small?1.5:1);if(o.small&&s.length*z*1.1>H*.62)z=H*.62/s.length/1.1;g.font=o.font(z);for(i=0;i<Math.min(15,s.length);i++){ch=s.charAt(i);if(ch===' '){y+=z*.45;continue;}g.globalAlpha=.94;g.fillText(ch,x,y);y+=z*1.12;}y+=6;}
    else{z=o.small?64:44;g.font=o.font(z);while(z>22&&g.measureText(o.title).width>W-150){z-=2;g.font=o.font(z);}g.textAlign=right?'right':'left';g.fillText(o.title,right?W-54:54,y);x=right?W-84:84;y+=58;}
    seal(g,x,y+(o.small?40:26),o.small?88:58,o.seal,o);if(o.small)return;
    g.globalAlpha=.86;g.fillStyle=INK;g.textAlign='center';z=27;g.font=o.font(z);var line=o.lines.join('   ');while(z>15&&g.measureText(line).width>W-90){z--;g.font=o.font(z);}g.fillText(line,W/2,H-56);g.globalAlpha=1;
  }
  function seal(g,x,y,z,text,o){g.save();g.translate(x,y);g.rotate(-.03);g.globalAlpha=.92;g.fillStyle='#b3261b';g.beginPath();g.moveTo(-z/2+2,-z/2);g.lineTo(z/2-1,-z/2+1);g.lineTo(z/2,z/2-2);g.lineTo(-z/2+1,z/2);g.closePath();g.fill();g.fillStyle='#f6ecd8';g.textAlign='center';g.textBaseline='middle';g.font=o.font(Math.round(z*.44));if(text.length===4){[0,1,2,3].forEach(function(i){g.fillText(text.charAt(i),i<2?z*.22:-z*.22,(i%2?1:-1)*z*.22);});}else g.fillText(text,0,2);g.restore();g.globalAlpha=1;}
  /* ── 화첩: 스테이지마다 가장 활짝 핀 그림의 '기록'만 줄여서 적는다(그림 파일이 아니다. 한 폭 1KB 안팎). 볼 때마다 다시 그린다 ── */
  var KEY='hapil-arcade-scrolls-v1',POINTS=140;
  function squeeze(r){ // 자취를 140점으로 줄인다: x 는 두 글자(36진), 색 단계는 한 글자
    var n=r.x.length,m=Math.min(n,POINTS),x='',lv='',i,j,marks={},out=[];if(n<8)return null;
    for(i=0;i<m;i++){var a=Math.floor(i*n/m),b=Math.max(a+1,Math.floor((i+1)*n/m)),s=0,l=0;for(j=a;j<b;j++){s+=r.x[j];l=Math.max(l,r.lv[j]);}x+=('0'+clamp(Math.round(s/(b-a)),0,1295).toString(36)).slice(-2);lv+=l;}
    r.marks.forEach(function(q){var at=Math.min(m-1,Math.floor(q.at*m/n)),k=q.k+at;if(marks[k])marks[k][2]+=q.n;else out.push(marks[k]=[q.k,at,q.n]);});
    return {x:x,l:lv,m:out,c:[r.grazes,r.hits,r.blooms],h:r.hero};
  }
  function spread(stage,p){
    if(!p||typeof p.x!=='string'||typeof p.l!=='string'||!Array.isArray(p.m)||!Array.isArray(p.c)||!/^([0-9a-z]{2}){8,200}$/.test(p.x)||!/^[0-5]{8,200}$/.test(p.l)||p.l.length*2!==p.x.length)return null;
    var x=[],i,n=p.l.length;for(i=0;i<n;i++)x.push(clamp(parseInt(p.x.substr(i*2,2),36),0,360));
    var marks=p.m.filter(function(q){return Array.isArray(q)&&/^[gbh]$/.test(q[0])&&q[1]>=0&&q[1]<n&&q[2]>0&&isFinite(q[2]);}).slice(0,600).map(function(q){return {k:q[0],at:q[1]|0,n:Math.min(9999,q[2]|0)};});
    return {stage:stage,hero:p.h==='seoha'?'seoha':'memory',x:x,lv:p.l.split('').map(Number),marks:marks,grazes:p.c[0]|0,hits:p.c[1]|0,blooms:p.c[2]|0,score:Math.max(0,+p.s||0)};
  }
  function worth(r){var f=0;r.marks.forEach(function(m){if(m.k==='g')f+=m.n;});return f+r.blooms*20-r.hits*10;}
  function read(store){var v=null;try{v=JSON.parse(store.getItem(KEY));}catch(e){}return v&&v.v===1&&v.list&&typeof v.list==='object'&&!Array.isArray(v.list)?v:{v:1,list:{}};}
  // 깬 판만, 전보다 활짝 핀 그림만 남긴다. 저장 공간이 없으면 조용히 넘어간다(판은 그대로 이어진다).
  function keep(store,r,score){
    var p=r&&squeeze(r);if(!p||!store)return false;p.s=Math.max(0,score|0);var book=read(store),old=spread(r.stage,book.list[r.stage]);
    if(old&&worth(old)>=worth(r))return false;book.list[r.stage]=p;try{store.setItem(KEY,JSON.stringify(book));return true;}catch(e){return false;}
  }
  function album(store){var book=read(store),out=[];Object.keys(book.list).forEach(function(k){var i=+k,r=Number.isInteger(i)&&i>=0&&i<200?spread(i,book.list[k]):null;if(r)out.push(r);});return out.sort(function(a,b){return a.stage-b.stage;});}
  /* 그림 파일로 내보내기. how: 'save' 내려받기 | 'share' 보내기 창. 돌려주는 값: 'saved' | 'cancel' | 'fail' */
  function canShare(){var n=root.navigator||{};try{return !!(n.canShare&&n.share&&root.File&&n.canShare({files:[new root.File(['x'],'x.png',{type:'image/png'})]}));}catch(e){return false;}}
  function send(cv,name,how){return new Promise(function(done){cv.toBlob(function(b){
    if(!b){done('fail');return;}
    if(how==='share'){try{root.navigator.share({files:[new root.File([b],name,{type:'image/png'})]}).then(function(){done('saved');},function(e){done(e&&e.name==='AbortError'?'cancel':'fail');});}catch(e){done('fail');}return;}
    try{var url=root.URL.createObjectURL(b),a=root.document.createElement('a');a.href=url;a.download=name;a.hidden=true;root.document.body.appendChild(a);a.click();a.remove();setTimeout(function(){root.URL.revokeObjectURL(url);},60000);done('saved');}catch(e){done('fail');}
  },'image/png');}).catch(function(){return 'fail';});}
  root.HapilScroll={KEY:KEY,squeeze:squeeze,spread:spread,worth:worth,keep:keep,album:album,canShare:canShare,send:send,W:W,H:H,EVERY:EVERY,begin:begin,tick:tick,onEvent:onEvent,record:function(){return rec;},skeleton:skeleton,paint:paint,clear:function(){rec=null;}};
  if(typeof module==='object'&&module.exports)module.exports=root.HapilScroll;
})(typeof window!=='undefined'?window:globalThis);
