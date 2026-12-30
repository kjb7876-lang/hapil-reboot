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
  function skeleton(r,grown){
    var n=r.x.length,out={trunk:[],twigs:[],blooms:[],hits:[]};if(n<8)return out;
    var win=Math.max(3,Math.round(n/26)),xs=[],i,j,sum,w;
    for(i=0;i<=80;i++){var c=i/80*(n-1);sum=w=0;for(j=Math.max(0,Math.floor(c-win*2));j<=Math.min(n-1,c+win*2);j++){var q=Math.exp(-(j-c)*(j-c)/(2*win*win));sum+=r.x[j]*q;w+=q;}xs.push(sum/w);}
    var lo=Math.min.apply(null,xs),hi=Math.max.apply(null,xs),mid=(lo+hi)/2,span=Math.max(70,hi-lo),top=lerp(H-190,235,clamp(grown,.12,1));
    // 자취의 폭을 종이에 맞춰 편다: 조금만 움직인 판도 곧은 막대가 아니라 굽은 가지가 되게
    for(i=0;i<=80;i++){var t=i/80,lean=Math.sin(t*2.6+(r.stage%7))*70;out.trunk.push({x:W/2+(xs[i]-mid)/span*W*.42*(.25+.75*Math.min(1,t*2.2))+lean*(1-t*.4),y:lerp(H-190,top,t),t:t});}
    // 너무 눕지 않게: 가로로 간 만큼이 올라간 만큼의 1.15배를 넘으면 전체 폭을 줄인다
    var T=out.trunk,steep=0;for(i=8;i<=80;i++)steep=Math.max(steep,Math.abs(T[i].x-T[i-8].x)/Math.max(1,T[i-8].y-T[i].y));
    if(steep>1.15){var cx=T.reduce(function(a,b){return a+b.x;},0)/T.length;T.forEach(function(q){q.x=W/2+(cx-W/2)*.5+(q.x-cx)*1.15/steep;});}
    out.trunk=bend(T,9);
    var CL=22,g=new Array(CL).fill(0),lv=new Array(CL).fill(0);
    r.marks.forEach(function(m){var u=m.at/Math.max(1,n-1),k=Math.min(CL-1,Math.floor(u*CL));if(m.k==='g'){g[k]+=m.n;lv[k]=Math.max(lv[k],r.lv[m.at]||0);}else if(m.k==='b')out.blooms.push({t:u,n:m.n});else out.hits.push({t:u});});
    for(i=0;i<CL;i++)if(g[i]||i>2&&i%3===r.stage%3)out.twigs.push({t:clamp((i+.5)/CL,.08,.97),n:g[i],lv:lv[i],side:(xs[Math.min(80,Math.round((i+1)/CL*80))]>=xs[Math.round(i/CL*80)]?1:-1)*(i%3===2?-1:1)});
    return out;
  }
  // 매화 가지의 모난 마디: 꺾이는 자리만 남기고 그 사이는 곧게 잇는다
  function bend(p,eps){
    var keep=[0,p.length-1];(function cut(a,b){var m=0,at=-1,A=p[a],B=p[b],L=Math.hypot(B.x-A.x,B.y-A.y)||1;for(var i=a+1;i<b;i++){var d=Math.abs((B.x-A.x)*(A.y-p[i].y)-(A.x-p[i].x)*(B.y-A.y))/L;if(d>m){m=d;at=i;}}if(m>eps){keep.push(at);cut(a,at);cut(at,b);}})(0,p.length-1);
    return keep.sort(function(a,b){return a-b;}).map(function(i){return p[i];});
  }
  function along(p,t){for(var i=1;i<p.length;i++)if(p[i].t>=t){var a=p[i-1],b=p[i],u=(t-a.t)/Math.max(1e-6,b.t-a.t);return {x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),a:Math.atan2(b.y-a.y,b.x-a.x)};}var e=p[p.length-1],q=p[p.length-2]||e;return {x:e.x,y:e.y,a:Math.atan2(e.y-q.y,e.x-q.x)};}

  /* ── 붓: 갈라진 붓털 여러 올로 긋는다. 가장자리는 짙고 가운데는 비백(날아간 흰 자리)이 남는다 ── */
  function stroke(g,p,w0,w1,r,dry,tone){
    if(p.length<2)return;var len=0,i,k,pts=[];
    for(i=1;i<p.length;i++){var a=p[i-1],b=p[i],L=Math.hypot(b.x-a.x,b.y-a.y),c=Math.max(2,Math.round(L/9));for(k=0;k<c;k++){var u=k/c;pts.push({x:lerp(a.x,b.x,u)+(r()-.5)*2.2,y:lerp(a.y,b.y,u)+(r()-.5)*2.2,a:Math.atan2(b.y-a.y,b.x-a.x),s:len+L*u,knee:Math.min(u,1-u)*L});}len+=L;}
    pts.push({x:p[p.length-1].x,y:p[p.length-1].y,a:pts[pts.length-1].a,s:len,knee:0});
    for(i=1;i<pts.length-1;i++){var d=pts[i+1].a-pts[i-1].a;pts[i].n=pts[i-1].a+Math.atan2(Math.sin(d),Math.cos(d))/2;}pts[0].n=pts[0].a;pts[pts.length-1].n=pts[pts.length-1].a;
    function width(q){var t=q.s/len;return lerp(w0,w1,Math.pow(t,.72))*(1+.26*Math.exp(-q.knee/12))*(t>.96?.5+.5*(1-t)/.04:1);}
    var hairs=Math.max(4,Math.round(w0*.62));g.lineCap='round';g.lineJoin='round';
    g.beginPath();for(i=0;i<pts.length;i++){var h=width(pts[i])*.5;g.lineTo(pts[i].x-Math.sin(pts[i].n)*h,pts[i].y+Math.cos(pts[i].n)*h);}for(i=pts.length-1;i>=0;i--){h=width(pts[i])*.5;g.lineTo(pts[i].x+Math.sin(pts[i].n)*h,pts[i].y-Math.cos(pts[i].n)*h);}g.closePath();if(dry>.5){g.globalAlpha=1;g.fillStyle='#e9dcc4';g.fill();}g.globalAlpha=.5*tone;g.fillStyle='#4a403a';g.fill(); // 줄기는 종이빛을 먼저 깔아 뒤의 곁가지가 비치지 않게
    g.strokeStyle=INK;
    for(k=0;k<hairs;k++){var o=hairs>1?k/(hairs-1)*2-1:0,edge=Math.abs(o),wet=(.34+.62*edge*edge)*tone*(.75+r()*.4),phase=r()*40,gap=dry*(1.15-edge*.75),open=false;
      for(i=0;i<pts.length;i++){var q=pts[i],hw=width(q)*.5,z=Math.sin(q.s*.021+phase)+Math.sin(q.s*.053+phase*2.3)*.7+(r()-.5)*.5,off=z>1.35-gap*1.5&&q.s>w0*.5,x=q.x-Math.sin(q.n)*hw*o,y=q.y+Math.cos(q.n)*hw*o;
        if(off){if(open){g.stroke();open=false;}continue;}
        if(!open){g.beginPath();g.moveTo(x,y);open=true;g.globalAlpha=clamp(wet,0,1);g.lineWidth=Math.max(.8,hw*2/hairs*1.5);}else{g.lineTo(x,y);if(i%14===13){g.stroke();g.beginPath();g.moveTo(x,y);g.lineWidth=Math.max(.8,hw*2/hairs*1.5);}}}
      if(open)g.stroke();}
    g.globalAlpha=1;
  }
  function paper(g,r){
    var a=g.createLinearGradient(0,0,0,H);a.addColorStop(0,'#efe4cc');a.addColorStop(.5,'#f5ecd8');a.addColorStop(1,'#eadcc0');g.fillStyle=a;g.fillRect(0,0,W,H);
    g.lineCap='round';for(var i=0;i<520;i++){var x=r()*W,y=r()*H,l=8+r()*34,t=r()*TAU;g.globalAlpha=.05+r()*.07;g.strokeStyle=r()<.6?'#b9a47e':'#fffaf0';g.lineWidth=.6+r();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(t)*l*.5+(r()-.5)*9,y+Math.sin(t)*l*.5+(r()-.5)*9,x+Math.cos(t)*l,y+Math.sin(t)*l);g.stroke();}
    g.globalAlpha=1;
  }
  // 홍운탁월: 달은 그리지 않고 둘레의 구름을 칠해 드러낸다
  function moon(g,x,y,z,color,r,art){
    g.save();g.beginPath();g.rect(0,0,W,H);g.arc(x,y,z,0,TAU,true);g.clip();
    for(var i=0;i<16;i++){var a=i/16*TAU+r()*.3,d=z*(.95+r()*.5);art.stain(g,x+Math.cos(a)*d*1.15,y+Math.sin(a)*d*.8,r()*TAU,z*(1.5+r()*1.1),i%3?'#7d756d':color,.17);}
    g.restore();g.globalAlpha=.55;g.fillStyle='#fffaf0';g.beginPath();g.arc(x,y,z,0,TAU);g.fill();g.globalAlpha=1;
  }
  /* 그림 한 장. art: {flower(g,x,y,rot,size,alpha), side(g,x,y,rot,size,step), petal(g,x,y,rot,size), splash(g,x,y,rot,size,alpha), stain(g,x,y,rot,size,color,alpha)}, o: {tint, tint2, won, grown, title, lines[], cjk, font(px), rtl} */
  function paint(cv,r,art,o){
    cv.width=W;cv.height=H;var g=cv.getContext('2d'),k=skeleton(r,o.won?1:o.grown),R=seeded(r.stage*131+r.x.length*7+r.grazes*3+1),i,j;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';paper(g,R);if(k.trunk.length<2)return k;
    var tip=k.trunk[k.trunk.length-1],right=tip.x<W/2;
    // 색 바람: 색이 올랐던 만큼 뒤에 담채가 깔린다
    var tone=r.lv.reduce(function(a,b){return a+Math.min(4,b);},0)/Math.max(1,r.lv.length)/4;
    for(i=0;i<9;i++){var q=along(k.trunk,R()),z=320+R()*330;art.stain(g,clamp(q.x+(R()-.5)*460,60,W-60),q.y+(R()-.5)*170,R()*TAU,z,i%3===1?o.tint2:o.tint,(.1+.34*tone)*(.6+R()*.6));}
    k.blooms.forEach(function(b){var a=along(k.trunk,b.t);for(var i=0;i<3;i++)art.stain(g,a.x+(R()-.5)*120,a.y+(R()-.5)*120,R()*TAU,330+R()*170,i===1?o.tint2:o.tint,.36);});
    if(o.won)moon(g,right?W*.72:W*.28,300,112,o.tint2,R,art);
    function flat(x,y,z,squash,color,a){g.save();g.translate(x,y);g.scale(1,squash);art.stain(g,0,0,R()*TAU,z,color,a);g.restore();} // 땅에 누운 먹 자국
    for(i=0;i<7;i++)flat(W*(.02+.96*i/6),H-104+R()*26,420+R()*220,.2,'#5d534b',.13); // 옅게 가로로 퍼진 땅
    // 곁가지(줄기보다 먼저) → 줄기 → 꽃
    var buds=[];
    k.twigs.forEach(function(t,ix){
      var a=along(k.trunk,t.t),L=120+Math.min(1,Math.sqrt(t.n)/6)*170,side=t.side,dir=-Math.PI/2+side*(.62+R()*.5),p=[{x:a.x,y:a.y}],x=a.x,y=a.y,n=3+(t.n>8?1:0);
      if(x+Math.cos(dir)*L<46||x+Math.cos(dir)*L>W-46){side=-side;dir=-Math.PI/2+side*(.62+R()*.4);}
      for(j=0;j<n;j++){dir+=(j%2?-1:1)*side*(.16+R()*.3);x+=Math.cos(dir)*L/n;y+=Math.sin(dir)*L/n;p.push({x:clamp(x,34,W-34),y:Math.max(70,y)});}
      var w=lerp(17,7,t.t);stroke(g,p,w,2.2,R,.35,.92);
      if(t.n>4){var s=p[1+(n>3?1:0)],d2=dir-side*(1.1+R()*.4),e=L*.42,p2=[s,{x:s.x+Math.cos(d2)*e*.5,y:s.y+Math.sin(d2)*e*.5},{x:s.x+Math.cos(d2+.3*side)*e,y:s.y+Math.sin(d2+.3*side)*e}];stroke(g,p2,w*.6,1.6,R,.3,.88);for(j=0;j<Math.min(4,t.n/5);j++)buds.push({p:p2,u:.45+.55*(j+.5)/4,lv:t.lv,ix:ix+j});}
      if(!t.n){for(j=1;j<p.length;j++)buds.push({p:p,u:j/(p.length-1),lv:0,ix:2,bud:true});return;}
      var c=Math.min(10,2+Math.round(Math.sqrt(t.n)*1.7));for(j=0;j<c;j++)buds.push({p:p,u:.42+.6*(j+.3+R()*.4)/c,lv:t.lv,ix:ix+j});
    });
    var w0=46+Math.min(24,r.x.length/60),root=k.trunk[0],foot=[{x:root.x-(k.trunk[1].x-root.x)*.18,y:H-128}].concat(k.trunk);stroke(g,foot,w0*1.25,8,R,.62,1);
    for(i=0;i<8;i++)flat(root.x+(R()-.5)*170,H-126+R()*20,190+R()*200,.24,'#3a322d',.4); // 뿌리를 덮는 땅
    for(i=0;i<22;i++){var gx=root.x+(R()-.5)*(i<13?150:620),gy=H-122+R()*22,gh=16+R()*34,gl=(R()-.5)*30;g.globalAlpha=i<13?.8:.42;g.strokeStyle=INK;g.lineWidth=1.4+R()*1.6;g.lineCap='round';g.beginPath();g.moveTo(gx,gy);g.quadraticCurveTo(gx+gl*.2,gy-gh*.6,gx+gl,gy-gh);g.stroke();}g.globalAlpha=1; // 밑동의 풀
    for(i=0;i<26;i++){var m=along(k.trunk,Math.pow(R(),1.4)*.92),mz=3+R()*7;g.globalAlpha=.75;g.fillStyle=INK;g.beginPath();g.ellipse(m.x+(R()-.5)*w0*1.1,m.y,mz,mz*(.55+R()*.4),R()*3,0,TAU);g.fill();}g.globalAlpha=1; // 태점
    k.hits.forEach(function(h){var a=along(k.trunk,h.t);art.splash(g,a.x+(R()-.5)*60,a.y+(R()-.5)*30,R()*TAU,96+R()*50,.8);g.fillStyle=INK;for(var q=0;q<14;q++){var qa=R()*TAU,qd=46+R()*R()*110,qz=1.5+R()*R()*8;g.globalAlpha=.85;g.beginPath();g.ellipse(a.x+Math.cos(qa)*qd,a.y+Math.sin(qa)*qd,qz*(1+R()*.8),qz,qa,0,TAU);g.fill();}g.globalAlpha=1;for(var i=0;i<7;i++)art.petal(g,clamp(a.x+(R()-.5)*330,30,W-30),Math.min(H-104,a.y+60+R()*220),R()*TAU,20+R()*12,i);});
    // 꽃 없는 가지에는 봉오리만
    buds.forEach(function(b){var u=clamp(b.u,0,1)*(b.p.length-1),s=Math.min(b.p.length-2,Math.floor(u)),f=u-s,A=b.p[s],B=b.p[s+1],x=lerp(A.x,B.x,f)+(R()-.5)*20,y=lerp(A.y,B.y,f)+(R()-.5)*20,z=[34,44,54,62,72,82][b.lv]*(.82+R()*.36);if(b.bud)art.side(g,x,y,(R()-.5)*1.4,52,0);else if(b.ix%3===2)art.side(g,x,y,(R()-.5)*1.2,z*1.75,b.lv);else art.flower(g,x,y,R()*TAU,z,1);});
    k.blooms.forEach(function(b){var a=along(k.trunk,b.t),z=clamp(140+Math.sqrt(b.n)*13,140,290);art.flower(g,a.x+(R()<.5?-1:1)*z*.2,a.y,R()*TAU,z,1);for(var i=0;i<6;i++){var t=R()*TAU,d=z*(.62+R()*.5);art.petal(g,a.x+Math.cos(t)*d,Math.min(H-104,a.y+Math.sin(t)*d),t,22+R()*14,i);}});
    var falls=Math.min(26,Math.round(r.grazes/9));for(i=0;i<falls;i++)art.petal(g,30+R()*(W-60),H*(.52+R()*.39),R()*TAU,16+R()*12,i);
    sign(g,o,right,R);return k;
  }
  // 글과 낙관. 한·중·일은 세로로, 나머지는 가로로 쓴다
  function sign(g,o,right,R){
    var x=right?W-84:84,y=112,i,ch;g.fillStyle=INK;g.textBaseline='middle';g.textAlign='center';
    if(o.cjk){var s=o.title.replace(/\s+/g,' '),z=s.length>9?38:46;g.font=o.font(z);for(i=0;i<Math.min(15,s.length);i++){ch=s.charAt(i);if(ch===' '){y+=z*.45;continue;}g.globalAlpha=.94;g.fillText(ch,x,y);y+=z*1.12;}y+=6;}
    else{z=44;g.font=o.font(z);while(z>22&&g.measureText(o.title).width>W-150){z-=2;g.font=o.font(z);}g.textAlign=right?'right':'left';g.fillText(o.title,right?W-54:54,y);x=right?W-84:84;y+=58;}
    seal(g,x,y+26,58,o.seal,o);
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
