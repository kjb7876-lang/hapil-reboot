/* PC 양옆의 옆벽(12-31 3차 심사: 판 밖이 회색으로 흐려 창문 속 그림 같고, 판 끝의 검은 세로줄이 상자처럼 보였다).
 *  - 판 안의 벽과 같은 근경 그림을 크게 이어 세우고 바깥으로 갈수록 종이에 스미게 한다. 판보다 조금 빠르게 흘러 앞에 선 벽으로 읽힌다.
 *  - 판의 세로 끝은 곧은 테두리 대신 붓으로 그은 먹선 하나. 바깥쪽 가장자리만 털이 갈라진다.
 *  - 벽 너머는 먼 산수(tools/build-side-peaks-v43.py). 그 부의 가장 깊은 색 종이에 은색 선으로 뜬다(1-2 18차 심사). 밝은 종이색이면 판과 밝기를 다투고 잿빛으로 죽었다.
 *  - 그림은 스테이지가 바뀔 때 한 번만 굽고, 매 프레임에는 자리(transform)와 투명도만 바꾼다. 휴대폰 세로 화면과 가벼운 그림(lite)에서는 아무것도 하지 않는다. */
(function(global){
  'use strict';
  var ZOOM=1.72,ART_W=84,ART_H=336,LAP=.9,SIZES=[1,.8,1.18],DRIFT=.62,EDGE=30,FAR_A=.42,box=null,now=null,past=null,edgeKey='',edges=[],fars=null,farKey='',PEAKS='media/arcade-v43-ink/side-peaks.webp',PEAK_W=640,PEAK_H=1000;
  /* 감지(쪽물 들인 짙은 종이)에 은니로 그은 산수(1-2 18차 심사 네 분야: 양옆이 잿빛으로 바래 죽어 보인다). 판 밖은 그 부의 가장 깊은 색으로 가라앉고 선만 달빛처럼 뜬다 → 화면에서 가장 밝은 곳은 늘 판이다 */
  function deep(t){return (t||'27,23,48').split(',').map(function(v){return Math.round(+v*.95+10);}).join();}
  function raw(k){var I=global.HapilInk;if(I&&I.raw)I.raw(k);}
  function make(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function holder(){
    if(box)return box;var bleed=document.getElementById('arcade-bleed');if(!bleed||!bleed.parentNode)return null;
    box=document.createElement('div');box.id='arcade-wings';box.setAttribute('aria-hidden','true');bleed.parentNode.insertBefore(box,document.getElementById('arcade-mood')||bleed.nextSibling);return box;
  }
  /* 근경 그림에 그려진 등의 자리 [가로, 세로(그림 폭과 높이에 대한 몫), 세기]. 판 안(fgTiles)과 판 밖의 벽이 같은 표를 본다 */
  var LAMPS={'2l':[[.14,.275,.8],[.28,.245,.9]],'4l':[[.66,.41,.7]],'5r':[[.73,.23,.85]],'6l':[[.71,.417,1]],'7l':[[.71,.317,1],[.725,.65,1],[.26,.33,.5],[.24,.7,.5]]};
  /* 등불 한 점: 흰 불씨에서 등황빛으로 번진다. 붉은 주색과 섞이지 않는 노란 쪽이다 */
  function lamp(n){var c=make(n,n),g=c.getContext('2d'),q=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);raw(1);[[0,'255,250,228',.98],[.07,'255,240,196',.9],[.16,'255,222,150',.52],[.4,'250,204,126',.24],[.7,'246,196,120',.08],[1,'246,196,120',0]].forEach(function(e){q.addColorStop(e[0],'rgba('+e[1]+','+e[2]+')');});g.fillStyle=q;g.fillRect(0,0,n,n);raw(-1);return c;}
  /* 벽 한 짝. right: 판의 오른쪽 벽. 그림의 빽빽한 쪽이 판에 붙고, 바깥은 스러진다 */
  function wall(im,dense,right,k,tall,dpr,seed,lamps){
    var w=ART_W*ZOOM*k*1.18,h=ART_H*ZOOM*k,turn=(seed||0)%SIZES.length,lap=0,c,g,y,q,n,z,flip=(dense==='l')!==right,lit=[]; // 왼쪽 원화는 왼쪽이 빽빽하다. 오른쪽 벽은 왼쪽 끝이 판에 붙는다
    SIZES.forEach(function(z){lap+=h*LAP*z;});c=make(w*dpr,(tall+lap)*dpr);g=c.getContext('2d');
    raw(1);g.scale(dpr,dpr);g.imageSmoothingQuality='high';if(flip){g.translate(w,0);g.scale(-1,1);}
    /* 판 밖은 판보다 한 걸음 뒤다: 색을 반쯤 빼고 밝기 차이를 눌러 눈이 판에 머물게 한다. 세 토막의 크기와 자리를 달리해 같은 탑이 줄지어 서지 않는다 */
    g.filter='saturate(.6) contrast(1) brightness(.8)';
    for(y=-lap,n=0;y<tall+lap;n++){z=SIZES[(n+turn)%SIZES.length];g.drawImage(im,dense==='l'?0:w-w/1.18*z,y,w/1.18*z,h*z);if(lamps)lamps.forEach(function(e){lit.push([(dense==='l'?0:w-w/1.18*z)+e[0]*w/1.18*z,y+e[1]*h*z,e[2]*z]);});y+=h*LAP*z;}
    g.filter='none';if(lit.length){var fire=lamp(256);lit.forEach(function(e){var R=w*.62*e[2];g.globalAlpha=Math.min(1,.95*e[2]);g.drawImage(fire,e[0]-R,e[1]-R,R*2,R*2);});g.globalAlpha=1;fire.width=fire.height=0;}if(flip){g.scale(-1,1);g.translate(-w,0);}
    q=g.createLinearGradient(right?0:w,0,right?w:0,0);[[0,.86],[.3,.74],[.62,.42],[.86,.12],[1,0]].forEach(function(p){q.addColorStop(p[0],'rgba(0,0,0,'+p[1]+')');});
    g.globalCompositeOperation='destination-in';g.fillStyle=q;g.fillRect(0,0,w,tall+lap);raw(-1);
    c.style.cssText='position:absolute;top:0;width:'+w.toFixed(1)+'px;height:'+(tall+lap).toFixed(1)+'px;will-change:transform';return {el:c,w:w,lap:lap,right:right};
  }
  function edgeTone(t){return deep(t).split(',').map(function(v){return Math.round(+v*.5);}).join();}
  /* 판 끝의 그늘: 찢긴 종이 밑에 깔린 어둠. 안쪽은 판에 가려지고, 바깥쪽은 털처럼 갈라진다 */
  function noiseOf(k){function r(i,j){var q=Math.sin(i*127.1+j*311.7+k)*43758.5453;return q-Math.floor(q);}return function(px,py){var i=Math.floor(px),j=Math.floor(py),s=px-i,t=py-j;s=s*s*(3-2*s);t=t*t*(3-2*t);return (r(i,j)*(1-s)+r(i+1,j)*s)*(1-t)+(r(i,j+1)*(1-s)+r(i+1,j+1)*s)*t;};}
  function stroke(tall,right,dpr,tone){
    var w=Math.round(EDGE*dpr),h=Math.max(1,Math.round(tall*dpr)),c=make(w,h),g=c.getContext('2d'),im,D,x,y,d,thick,hair,a,o,n=noiseOf(right?41:7),t=tone.split(',');
    raw(1);im=g.createImageData(w,h);D=im.data;
    for(y=0;y<h;y++){thick=.8+3.4*n(1,y/dpr/70)*n(3,y/dpr/31)+1.2*n(5,y/dpr/9);
      for(x=0;x<w;x++){d=(right?x:w-1-x)/dpr;hair=n(d*1.25+40,y/dpr/46);a=d<thick?1:Math.max(0,1-(d-thick)/(1.5+15*hair*hair*hair));a*=d<thick?.9:.6*(hair>.42?1:.35);o=(y*w+x)*4;D[o]=+t[0];D[o+1]=+t[1];D[o+2]=+t[2];D[o+3]=255*Math.max(0,Math.min(1,a));}}
    g.putImageData(im,0,0);raw(-1);c.style.cssText='position:absolute;width:'+EDGE+'px;height:'+tall+'px';return c;
  }
  /* 찢은 한지의 끝 한 폭(w×h 칸, k배): 바깥은 판 밖의 어둠, 그 안쪽에 일어난 흰 섬유, 다시 옅은 그늘 */
  function deckle(w,h,k,tone,right){
    var cw=Math.ceil(w*k),ch=Math.ceil(h*k),c=make(cw,ch),g=c.getContext('2d'),im=g.createImageData(cw,ch),D=im.data,n=noiseOf(right?83:19),t=tone.split(',').map(Number),x,y,v,d,e,a,f,o,m;
    for(y=0;y<ch;y++){v=y/k;e=.8+5.2*n(2,v/64)*n(7,v/23)+1.7*n(11,v/8)+.9*n(17,v/2.3);f=1.1+2.2*n(23,v/13);
      for(x=0;x<cw;x++){d=(right?cw-1-x:x)/k-e;o=(y*cw+x)*4;
        if(d<0){a=1;m=0;}else if(d<f){a=.9-.5*d/f;a*=.72+.5*n(d*2.2+30,v/1.7);m=1;}else{a=.2*Math.max(0,1-(d-f)/5);m=0;}
        D[o]=m?250:t[0];D[o+1]=m?244:t[1];D[o+2]=m?230:t[2];D[o+3]=255*Math.max(0,Math.min(1,a));}}
    g.putImageData(im,0,0);return c;
  }
  /* 먼 산수 두 폭: 판 바깥을 다 덮는 가만한 그림이라 자리와 색이 바뀔 때만 손댄다 */
  var VIEWS=[[1,0,0,.5],[1.34,1,0,.86],[1.16,0,1,.2],[1.5,1,1,.55],[1.22,1,0,.1],[1.42,0,1,.9]]; // [크기, 왼쪽과 오른쪽 폭 바꾸기, 좌우 뒤집기, 세로 자리]: 산은 한 장이지만 스테이지마다 다른 자락을 본다(1-1 9차 심사: 어느 스테이지나 같은 산)
  function far(r,vw,vh,tone,stage){
    var v=VIEWS[(stage||0)%VIEWS.length],key=[Math.round(r.left),Math.round(r.right),vw,vh,tone].join(),moved=fars&&fars.view!==v,i;if(key===farKey&&fars&&!moved)return;farKey=key;
    if(!fars){fars=[0,1].map(function(){var d=document.createElement('div');d.className='wing-far';d.style.cssText='position:absolute;top:0;background-repeat:no-repeat;filter:invert(1) sepia(.3) brightness(.78);transition:background-color .9s linear,opacity .4s linear';d.style.opacity=FAR_A;box.insertBefore(d,box.firstChild);return d;});fars.view=v;}
    box.style.transition='background-color .9s linear';box.style.backgroundColor='rgb('+tone+')';
    if(moved){fars.view=v;clearTimeout(fars.wait);for(i=0;i<2;i++)fars[i].style.opacity=0;fars.wait=setTimeout(function(){lay(r,vw,vh,v);for(var n=0;n<2;n++)fars[n].style.opacity=FAR_A;},420);}else if(fars[0].style.opacity!=='0')lay(r,vw,vh,v); // 산을 바꿀 때는 한 번 안개에 잠겼다가 나온다
  }
  function lay(r,vw,vh,v){
    for(var i=0,w,k,e,half,turn;i<2;i++){e=fars[i];w=Math.ceil(i?vw-r.right:r.left)+2;k=Math.max(w/PEAK_W,vh*1.06/PEAK_H)*v[0];half=v[1]?!i:!!i;turn=!!v[2]!==!!v[1];e.style.left=(i?r.right-2:0).toFixed(1)+'px';e.style.width=w+'px';e.style.height=Math.ceil(vh*1.06)+'px';e.style.transform=turn?'scaleX(-1)':'none';e.style.webkitMaskImage=e.style.maskImage='linear-gradient(#000 26%,rgba(0,0,0,.5) 46%,rgba(0,0,0,.12) 66%)'; /* 산은 먼 하늘 쪽에만: 아래까지 겹겹이 내려오면 벽지가 된다 */
      e.style.backgroundImage='url("'+PEAKS+'")';e.style.backgroundSize=(PEAK_W*2*k).toFixed(1)+'px '+(PEAK_H*k).toFixed(1)+'px';e.style.backgroundPosition=((half?-PEAK_W*k:0)+(turn===!!i?w-PEAK_W*k:0)).toFixed(1)+'px '+((vh*1.06-PEAK_H*k)*v[3]).toFixed(1)+'px';}
  }
  /* 그곳의 물건이 산자락에 선다(1-1 6차 심사: 어느 스테이지나 같은 잿빛 산이었다): 스테이지의 큰 풍경 그림에서 떼어 둔 물건을 먼 것과 가까운 것 둘씩, 그 부의 물감 번짐과 함께 한 장에 굽는다. 스테이지가 바뀔 때 한 번만 굽고 서서히 바꿔 든다. */
  var scenes=[],sceneKey='';
  function scene(r,vw,vh,o){
    var L=o.land,key=o.stage+(L?'+':'-')+[Math.round(r.left),Math.round(r.right),vw,vh].join();if(key===sceneKey)return;sceneKey=key;
    var old=scenes;scenes=[];old.forEach(function(c){c.style.opacity=0;setTimeout(function(){if(c.parentNode)c.parentNode.removeChild(c);c.width=c.height=0;},1000);});
    if(!L)return;
    [0,1].forEach(function(i){
      var w=Math.ceil(i?vw-r.right:r.left),D=.8,c=make(w*D,vh*D),g=c.getContext('2d'),sd=o.stage*3+i*7,rnd=function(n){var v=Math.sin((n+sd)*78.233)*43758.5453;return v-Math.floor(v);},out=function(f){return i?w*(1-f):w*f;},q,n,x,y,R,im,h,z;
      raw(1);g.scale(D,D);g.imageSmoothingQuality='high';
      for(n=0;n<4;n++){x=out(.08+.6*rnd(n));y=vh*(.16+.25*n+.08*rnd(n+9));R=vh*(.2+.12*rnd(n+4));q=g.createRadialGradient(x,y,R*.1,x,y,R);q.addColorStop(0,o.dyes[n%2]);q.addColorStop(1,o.dyes[n%2]+'00');g.globalAlpha=.2;g.fillStyle=q;g.fillRect(x-R,y-R,R*2,R*2);}
      if(o.vista){ /* 판 안의 그 풍경이 판 밖으로 이어진다(1-2 16차 심사 구도·공간·UX: 어느 스테이지나 같은 산줄기가 일곱 겹 되풀이돼 벽지로 보였다). 왼쪽에는 왼쪽 자락, 오른쪽에는 오른쪽 자락이 선다 */
        h=300;z=Math.max(w/h,vh*.78/400);y=vh*.97-400*z;var low=make(w*D,400*z*D),b=low.getContext('2d');b.scale(D,D);b.imageSmoothingQuality='high';var big=o.vista.width/480;b.drawImage(o.vista,(i?480-h:0)*big,0,h*big,400*big,i?w-h*z:0,0,h*z,400*z);
        b.globalCompositeOperation='destination-in';q=b.createLinearGradient(0,0,0,400*z);[[0,0],[.1,.5],[.3,.9],[.62,.8],[.9,0]].forEach(function(p){q.addColorStop(p[0],'rgba(0,0,0,'+p[1]+')');});b.fillStyle=q;b.fillRect(0,0,w,400*z);
        var body=make(low.width,low.height),m=body.getContext('2d');for(n=0;n<3;n++)m.drawImage(low,0,0);m.globalCompositeOperation='source-in';m.fillStyle='rgb('+o.tone+')';m.fillRect(0,0,body.width,body.height); // 뒤의 산줄기가 꿰뚫어 보이지 않게 종이색 몸을 먼저 깐다
        g.globalAlpha=.9;g.drawImage(body,0,y,w,400*z);g.globalAlpha=.64;g.filter='invert(1) sepia(.35) brightness(.74)';g.drawImage(low,0,y,w,400*z);g.filter='none';low.width=low.height=body.width=body.height=0;g.globalAlpha=1;}
      g.filter='saturate(.7) contrast(1.05) brightness(.86)';
      function stand(art,cx,base,tall,a){z=tall/art.height;h=art.width*z;g.globalAlpha=a;g.save();g.translate(cx,base-tall);if((o.stage+i)%2)g.scale(-1,1);var u=make(art.width,art.height),b=u.getContext('2d');b.drawImage(art,0,0);b.drawImage(art,0,0);b.globalCompositeOperation='source-in';b.fillStyle='rgb('+o.tone+')';b.fillRect(0,0,u.width,u.height);g.globalAlpha=1;g.drawImage(u,-h/2,0,h,tall); /* 뒤의 산줄기가 물건을 꿰뚫어 보이지 않게 종이색 몸을 먼저 깐다 */ g.globalAlpha=a;g.drawImage(art,-h/2,0,h,tall);g.restore();u.width=u.height=0;}
      im=L[(o.stage+i+1)%L.length];if(!o.vista)stand(im,out(.36+.08*rnd(5)),vh*1.04,vh*(.5+.08*rnd(3)),.84); // 한쪽에 하나만, 화면 아래 끝에서 올라선다: 산 중턱에 세웠더니 허공에 떠 보였다(1-1 10차 심사 네 분야)
      g.filter='none';g.globalAlpha=1;q=g.createLinearGradient(0,vh*.74,0,vh);q.addColorStop(0,'rgba('+o.tone+',0)');q.addColorStop(1,'rgba('+o.tone+',.72)');g.fillStyle=q;g.fillRect(0,vh*.74,w,vh*.26);raw(-1);
      c.className='wing-scene';c.style.cssText='position:absolute;top:0;left:'+(i?r.right:0).toFixed(1)+'px;width:'+w+'px;height:'+vh+'px;opacity:0;transition:opacity .9s linear';box.insertBefore(c,fars[0].nextSibling);scenes.push(c);
      (global.requestAnimationFrame||setTimeout)(function(){c.style.opacity=1;});
    });
  }
  /* 판의 긴장이 양옆에도 번진다(1-1 10차 심사: 스테이지 내내 같은 그림): 보스가 서면 그 부의 가장 깊은 색이 위아래에서 내려앉고 산이 천천히 멀어진다. 투명도와 자리만 바꾼다 */
  var mood=null,shade=null,moodTone='',moodNow=-1;
  function feel(o){
    var v=Math.max(0,Math.min(1,o.mood||0)),t=o.night||'27,23,48',i;if(!mood){mood=document.createElement('div');mood.className='wing-mood';mood.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;transition:opacity 1.6s ease-in-out';}
    if(!mood.parentNode&&fars)box.insertBefore(mood,now?now.walls[0].el:edges[0]||null);
    /* 바깥으로 갈수록 그늘진다(1-2 14차 심사 구도·공간·조명: 양옆 산수가 판보다 밝고 또렷해 눈이 밖으로 샌다). 판에 가린 가운데는 옅어도 된다 */
    if(!shade){shade=document.createElement('div');shade.className='wing-shade';shade.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;background-image:linear-gradient(90deg,rgba(12,10,18,.5),rgba(12,10,18,.16) 18%,rgba(12,10,18,0) 34%,rgba(12,10,18,0) 66%,rgba(12,10,18,.16) 82%,rgba(12,10,18,.5))';}
    if(!shade.parentNode&&mood.parentNode)box.insertBefore(shade,mood);
    if(moodTone!==t){moodTone=t;mood.style.backgroundImage='linear-gradient(180deg,rgba('+t+',.74),rgba('+t+',.34) 46%,rgba('+t+',.66))';}
    if(moodNow!==v){moodNow=v;mood.style.opacity=v;for(i=0;fars&&i<2;i++){fars[i].style.transition='background-color .9s linear,opacity .4s linear,translate 9s ease-in-out';fars[i].style.translate='0 '+(-5*v).toFixed(1)+'%';}}
  }
  function drop(G){if(!G)return;G.walls.forEach(function(q){if(q.el.parentNode)q.el.parentNode.removeChild(q.el);q.el.width=q.el.height=0;});}
  function hide(){if(box&&box.style.display!=='none')box.style.display='none';}
  /* o: {rect: 판의 화면 자리, k: 판 1칸의 화면 px, arts:[왼쪽 그림, 오른쪽 그림], dense:['l'|'r',…], key: 스테이지 열쇠, tick, ghost: 앞 무대가 남은 만큼(0~1), calm: 0~1 물러섬} */
  function frame(o){
    var r=o.rect,vw=global.innerWidth,vh=global.innerHeight,room=Math.min(r.left,vw-r.right);if(!holder())return false;if(room<48||!o.arts[0]||!o.arts[1]){hide();return false;}
    if(box.style.display)box.style.display='';
    o.tone=deep(o.night);far(r,vw,vh,o.tone,o.stage);if(o.dyes)scene(r,vw,vh,o);
    var dpr=Math.min(1.5,global.devicePixelRatio||1),place=[Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.height),vh,dpr].join(),shore=edgeTone(o.night),key=o.key+'@'+place,i,q,off,G;
    if(edgeKey!==place+shore){edgeKey=place+shore;edges.forEach(function(e){if(e.parentNode)e.parentNode.removeChild(e);e.width=e.height=0;});edges=[stroke(r.height,false,dpr,shore),stroke(r.height,true,dpr,shore)];edges[0].style.left=(r.left-EDGE).toFixed(1)+'px';edges[1].style.left=r.right.toFixed(1)+'px';edges.forEach(function(e){e.style.top=r.top.toFixed(1)+'px';e.style.zIndex=2;box.appendChild(e);});}
    if(!now||now.key!==key){
      drop(past);past=null;if(now&&o.ghost>0&&now.place===place)past=now;else drop(now);
      now={key:key,place:place,walls:[wall(o.arts[0],o.dense[0],false,o.k,vh,dpr,o.seed,o.lamps&&o.lamps[0]),wall(o.arts[1],o.dense[1],true,o.k,vh,dpr,(o.seed||0)+1,o.lamps&&o.lamps[1])]};
      now.walls[0].el.style.left=(r.left-now.walls[0].w).toFixed(1)+'px';now.walls[1].el.style.left=r.right.toFixed(1)+'px';now.walls.forEach(function(w){box.insertBefore(w.el,past?past.walls[0].el:edges[0]);});
    }
    feel(o);if(past&&!(o.ghost>0)){drop(past);past=null;}
    for(i=0;i<2;i++){G=i?past:now;if(!G)continue;q=(i?o.ghost:1)*(o.calm===undefined?1:o.calm);
      G.walls.forEach(function(w,j){off=(o.tick*DRIFT*o.k+j*w.lap*.47)%w.lap;w.el.style.transform='translate3d(0,'+(off-w.lap).toFixed(2)+'px,0)';if(w.a!==q){w.a=q;w.el.style.opacity=q;}});}
    return true;
  }
  global.HapilInkWings={frame:frame,hide:hide,edge:edgeTone,deckle:deckle,LAMPS:LAMPS,lamp:lamp};
})(window);
