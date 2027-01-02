/* 보스 등장 컷인(12-25). 판이 어두워지고, 굵은 먹 획이 판을 가로지르고, 그 위로 보스의 초상이 획 밖까지 솟는다. 이름은 획의 아래쪽에 크게.
   예전에는 좁은 종이 띠 안에 전투 그림이 작게 잘려 있었고, 그림이 늦으면 이름만 남았다.
   초상은 보스 도록과 같은 52장(media/arcade-v43-ink/bosses, tools/build-boss-book-v43.py). 스테이지를 시작할 때 미리 받는다. 중간보스는 초상이 없어 전투 그림을 받아 작은 획에 세운다.
   시간은 엔진의 컷인 길이(ENTRANCE_CUTIN)를 그대로 쓰고, 여기서는 t(0~1)만 본다. */
(function(global){
  'use strict';
  var ART='media/arcade-v43-ink/bosses/',PAPER='#f4ecda',HANJI='#e6dbc2',INK='#14100f',shots={};
  var IN=.17,NAME=.2,OUT=.8; // 획이 다 그어지는 때 · 이름이 찍히는 때 · 걷히기 시작하는 때
  var FIRST={9:1,26:1,28:1}; // 처음 등장하는 모습이 도록의 초상(나중 모습)과 다른 스테이지(0부터)
  function file(stage){return ART+(stage<9?'0':'')+(stage+1)+(FIRST[stage]?'-first':'')+'.webp';}
  function load(stage){
    if(shots[stage]||!global.Image)return shots[stage]||null;
    var im=new global.Image();im.decoding='async';im.src=file(stage);shots={};shots[stage]=im;return im; // 한 번에 한 장만 들고 있는다
  }
  function shot(stage){var im=shots[stage];return im&&im.complete&&im.naturalWidth?im:null;}
  function clamp(v){return v<0?0:v>1?1:v;}
  function out(v){return 1-Math.pow(1-clamp(v),3);}
  function over(v){v=clamp(v)-1;return 1+2.2*v*v*v+1.2*v*v;} // 조금 지나쳤다 돌아온다
  /* 이름을 한 줄, 넘치면 두 줄로. 줄마다 너비 wide 안에 들게 글자를 줄인다 */
  function fit(c,name,font,big,wide){
    var rows=[name],size=big;
    function width(){c.font=font(size);return Math.max.apply(null,rows.map(function(r){return c.measureText(r).width;}));}
    while(width()>wide&&size>big*.72)size-=1;
    if(width()>wide){
      var at=-1,best=1e9;for(var i=1;i<name.length;i++)if(name[i]===' '&&Math.abs(i-name.length/2)<best){best=Math.abs(i-name.length/2);at=i;}
      if(at<0)at=Math.ceil(name.length/2);rows=[name.slice(0,at).trim(),name.slice(at).trim()];size=Math.round(big*.8);
      while(width()>wide&&size>14)size-=1;
    }
    return {rows:rows,size:size};
  }
  /* 획의 머리와 꼬리: 붓털이 제각각 먼저 닿고 늦게 떨어진다. 돌려 놓은 좌표에서 x0~x1 만 남긴다 */
  function hairs(c,x0,x1,tall,seed,ragged){
    var n=Math.round(tall/2.6),i,y;function r(q){var v=Math.sin((q+seed*11)*78.233)*43758.5453;return v-Math.floor(v);}
    c.beginPath();
    for(i=0;i<=n;i++){y=-tall+2*tall*i/n;c[i?'lineTo':'moveTo'](x0+ragged*(r(i)*.45+r(i>>2)*.55+r(i>>4)*.6),y);}
    for(i=n;i>=0;i--){y=-tall+2*tall*i/n;c.lineTo(x1-ragged*(r(i+600)*.45+r((i>>2)+600)*.55+r((i>>4)+600)*.6),y);}
    c.closePath();c.clip();
  }
  /* o: t, W, H, mid, stage(초상의 스테이지, 없으면 art 를 쓴다), art(c,높이) 발끝이 (0,0)인 전투 그림, name, role, place, font(크기) → CSS 글꼴, rtl
     본보스는 검은 획 위에 종이빛 초상, 중간보스와 초상을 못 받은 때는 종이 띠 위에 먹 그림 */
  function draw(c,o){
    var t=clamp(o.t),W=o.W,H=o.H,B=global.HapilInkBrush,F=global.HapilInkFx,Ink=global.HapilInk,main=!o.mid,im=main&&o.stage!=null?shot(o.stage):null,dark=main&&(!!im||!o.art),seed=(o.stage|0)+(main?0:7);
    var go=out(t/IN),leave=clamp((t-OUT)/(1-OUT)),band=main?212:150,cy=H*(main?.4:.38),tilt=-.13,rise=Math.tan(tilt),L=W*1.5,x0=-L/2-60+(L+130)*leave*leave,x1=-L/2+(L+40)*go;
    function turned(){c.translate(W/2,cy);c.rotate(tilt);}
    function wipe(){turned();hairs(c,x0,leave>0?L:x1,H,seed,54);c.rotate(-tilt);c.translate(-W/2,-cy);} // 획이 쓸고 지나간 자리에만 그린다
    c.save();if(Ink&&Ink.raw)Ink.raw(1);
    try{
      c.globalAlpha=shade(t,o.mid);c.fillStyle=INK;c.fillRect(-20,-20,W+40,H+40);c.globalAlpha=1;
      c.save();wipe();turned();
      c.fillStyle=dark?INK:HANJI;edge(c,-L/2-60,L/2+60,band/2,seed);c.fill();
      if(B&&B.ready())for(var k=0;k<2;k++){B.seg(c,-L/2,-band/2-2+k*5,L/2,-band/2-2+k*5,dark?12-k*5:7-k*4,{seed:k*5+seed,under:0});B.seg(c,-L/2,band/2+2-k*5,L/2,band/2+2-k*5,dark?12-k*5:7-k*4,{seed:k*7+seed+2,under:0});}
      streaks(c,L,band,dark?PAPER:INK,t,seed);
      c.restore();
      // 초상: 획 아래선에 발이 잠기고, 머리는 획 위로 나온다
      var pop=over((t-.07)/.2),px=W*(o.rtl?.34:.66)+(o.rtl?-1:1)*((1-pop)*150-t*12),foot=cy+band/2+(px-W/2)*rise+2,tall=main?348:318; // 중간보스도 머리가 띠 위로 크게 솟는다(1-2 27차 심사 구도: 226 높이는 지나가는 잡몹으로 읽혔다)
      if(t>.05){
        c.save();if(leave>0)wipe();c.beginPath();c.moveTo(-20,-20);c.lineTo(W+20,-20);c.lineTo(W+20,cy+band/2+(W/2+20)*rise-5);c.lineTo(-20,cy+band/2-(W/2+20)*rise-5);c.closePath();c.clip();c.globalAlpha=clamp((t-.05)/.05);
        if(!main){var hx=px,hy=foot-tall*.66,hr=tall*.52,hv=Math.min(1,(hy-2)/hr),hg=c.createRadialGradient(0,0,8,0,0,hr);hg.addColorStop(0,'rgba(243,235,215,.95)');hg.addColorStop(.45,'rgba(243,235,215,.72)');hg.addColorStop(1,'rgba(243,235,215,0)');c.save();c.translate(hx,hy);c.scale(1,hv);c.fillStyle=hg;c.fillRect(-hr,-hr,hr*2,hr*2);c.restore();} // 띠 밖으로 나온 머리와 어깨 뒤의 종이빛: 짙은 배경에 묻히지 않는다
        if(im){var fitH=tall,fitW=fitH*im.naturalWidth/im.naturalHeight,cap=W*.92;if(fitW>cap){fitH*=cap/fitW;fitW=cap;}var grow=1+.035*t;fitW*=grow;fitH*=grow;c.drawImage(im,px-fitW/2,foot+fitH*.1-fitH,fitW,fitH);}
        else if(o.art){c.translate(px,foot-tall*.4);if(!o.lite&&'filter' in c)c.filter='grayscale(1) contrast(1.25) brightness(.95)';if(Ink&&Ink.raw)Ink.raw(-1);try{o.art(c,tall);}finally{if(Ink&&Ink.raw)Ink.raw(1);}}
        c.restore();
      }
      // 이름: 먹이 튀며 한 번에 찍힌다
      var n=clamp((t-NAME)/.07),side=o.rtl?W-22:22;
      if(n>0){
        c.save();if(leave>0)wipe();
        var f=fit(c,o.name,o.font,main?46:32,W*(main?.8:.7)),lead=f.size*1.12,low=cy+band/2+(main?18:12)+.5*W*.36*.13,base=low-(f.rows.length-1)*lead,sign=o.rtl?-1:1;
        c.translate(side,base);c.rotate(tilt);var z=1+.6*Math.pow(1-n,2);c.scale(z,z);c.globalAlpha=Math.min(1,.3+n);
        c.textAlign=o.rtl?'right':'left';c.textBaseline='alphabetic';c.lineJoin='round';
        var wide=0;c.font=o.font(f.size);for(var i=0;i<f.rows.length;i++)wide=Math.max(wide,c.measureText(f.rows[i]).width);
        if(B&&B.ready()){var y0=-f.size*1.02,y1=(f.rows.length-1)*lead+f.size*.36,xa=sign>0?-30:-wide-30,xb=sign>0?wide+30:30;B.plate(c,xa,y0,xb,y1,{seed:seed+3});B.plate(c,xa+5,y0+3,xb-7,y1-2,{seed:seed+4});}
        c.font=o.font(f.size);c.strokeStyle=INK;c.lineWidth=5;c.fillStyle=PAPER;for(i=0;i<f.rows.length;i++){c.strokeText(f.rows[i],0,i*lead);c.fillText(f.rows[i],0,i*lead);}
        var small=o.place&&o.place!==o.name?o.role+' · '+o.place:o.role,soft=clamp((t-NAME-.06)/.08);
        if(soft>0){c.font=o.font(12);if(c.measureText(small).width>W*.52)small=o.role; // 긴 장소 이름은 초상을 가로지르므로 역할만 남긴다(장소는 스테이지 제목에 이미 나왔다)
          c.globalAlpha=soft;under(c,small,sign,-f.size*1.02-5,seed);}
        if(F&&F.finishReady&&F.finishReady()&&main&&t<NAME+.2){c.globalAlpha=1-clamp((t-NAME-.05)/.15);F.spray(c,sign*(wide+26),-f.size*.2,150,{rot:sign*1.25,dry:clamp((t-NAME)/.2)});}
        c.restore();
      }
    }finally{if(Ink&&Ink.raw)Ink.raw(-1);c.restore();}
  }
  /* 이름 위의 작은 글(역할·장소): 밝은 무기나 옷자락에 묻히지 않게 짧은 먹 자국을 깔고 종이빛으로 쓴다 */
  function under(c,text,s,y,seed){
    var B=global.HapilInkBrush,w=c.measureText(text).width;if(B&&B.ready())B.plate(c,s>0?-12:-w-14,y-13,s>0?w+14:12,y+6,{seed:seed+1});
    c.lineWidth=3;c.strokeStyle=INK;c.fillStyle=PAPER;c.strokeText(text,s*2,y);c.fillText(text,s*2,y);
  }
  /* 멈춘 그림: 이긴 결과 화면의 머리. 등장 때와 같은 획과 초상에 이름을 얹고, 봉인했으면 인주 낙관(封)을 찍는다 */
  function still(c,o){var Ink=global.HapilInk;if(Ink&&Ink.raw)Ink.raw(1);try{paint(c,o);}finally{if(Ink&&Ink.raw)Ink.raw(-1);}} // 수묵 변환층은 모든 캔버스의 색을 바꾸므로 비켜 둔다
  function paint(c,o){
    var im=shot(o.stage),B=global.HapilInkBrush,W=o.W,H=o.H,small=Math.min(1,H/300),band=168*small,cy=H*.6,tilt=-.1,L=W*1.5,seed=o.stage|0,s=o.rtl?-1:1;if(!im)return;
    c.save();c.translate(W/2,cy);c.rotate(tilt);if(o.loose)hairs(c,-W/2+4,W/2-4,H,seed,44); // 종이 한가운데 놓이는 가로 화면: 획의 양끝이 붓털로 풀린다
    c.fillStyle=INK;edge(c,-L/2,L/2,band/2,seed);c.fill();
    if(B&&B.ready())for(var k=0;k<2;k++){B.seg(c,-L/2,-band/2-2+k*5,L/2,-band/2-2+k*5,12-k*5,{seed:k*5+seed,under:0});B.seg(c,-L/2,band/2+2-k*5,L/2,band/2+2-k*5,12-k*5,{seed:k*7+seed+2,under:0});}
    streaks(c,L,band,PAPER,.4,seed);c.restore();
    var h=278*small,w=h*im.naturalWidth/im.naturalHeight,cap=W*.8;if(w>cap){h*=cap/w;w=cap;}var px=W*(o.rtl?.36:.64),foot=cy+band/2+(px-W/2)*Math.tan(tilt);
    c.save();c.beginPath();c.moveTo(0,-20);c.lineTo(W,-20);c.lineTo(W,cy+band/2+W/2*Math.tan(tilt)-4);c.lineTo(0,cy+band/2-W/2*Math.tan(tilt)-4);c.closePath();c.clip();c.drawImage(im,px-w/2,foot+h*.08-h,w,h);c.restore();
    var f=fit(c,o.name,o.font,34,W*.66),lead=f.size*1.12;c.save();c.translate(o.rtl?W-(o.loose?44:24):o.loose?44:24,cy+band/2+3-(f.rows.length-1)*lead);c.rotate(tilt);c.textAlign=o.rtl?'right':'left';c.textBaseline='alphabetic';c.lineJoin='round';
    c.font=o.font(f.size);var wide=0;f.rows.forEach(function(r){wide=Math.max(wide,c.measureText(r).width);});
    if(B&&B.ready())for(k=0;k<2;k++)B.plate(c,(s>0?-28:-wide-28)+k*5,-f.size*1.02+k*3,(s>0?wide+28:28)-k*7,(f.rows.length-1)*lead+f.size*.36-k*2,{seed:seed+3+k});
    c.strokeStyle=INK;c.lineWidth=5;c.fillStyle=PAPER;c.font=o.font(f.size);f.rows.forEach(function(r,i){c.strokeText(r,0,i*lead);c.fillText(r,0,i*lead);});
    c.font=o.font(12);var line=o.place&&o.place!==o.name?o.role+' \u00b7 '+o.place:o.role;if(c.measureText(line).width>W*.46)line=o.role;under(c,line,s,-f.size*1.02-5,seed);c.restore();
    if(o.seal){ // 낙관: 붉은 네모에 종이빛 封. 가장자리와 속이 조금씩 비어 손으로 찍은 자국으로 보인다
      c.save();c.translate(o.rtl?W-62:62,cy-band*.18);c.rotate(-.16);var q=31;c.globalAlpha=.94;c.fillStyle='#b23a2c';c.beginPath();for(k=0;k<40;k++){var e=k%10/10*2-1,v=Math.sin((k+seed)*12.99)*43758.5;v-=Math.floor(v);var m=q-v*2.2,d=k/10|0;c[k?'lineTo':'moveTo'](d===0?e*q:d===1?m:d===2?-e*q:-m,d===0?-m:d===1?e*q:d===2?m:-e*q);}c.closePath();c.fill();
      c.strokeStyle=PAPER;c.lineWidth=2;c.strokeRect(-q+5.5,-q+5.5,q*2-11,q*2-11);c.fillStyle=PAPER;c.font=o.font(38);c.textAlign='center';c.textBaseline='middle';c.fillText('封',0,2);
      c.fillStyle=INK;for(k=0;k<26;k++){var a=Math.sin((k+seed*3)*78.2)*43758.5,b=Math.sin((k+seed*3)*37.7)*9631.1;a-=Math.floor(a);b-=Math.floor(b);c.globalAlpha=.5;c.beginPath();c.arc((a-.5)*q*2,(b-.5)*q*2,.5+a*.8,0,7);c.fill();}
      c.restore();
    }
  }
  /* 마지막 스테이지까지 다 깬 판(12-26 최종 심사: 6스테이지를 깬 화면과 구도가 같아 긴 길의 끝으로 보이지 않았다).
     첫 화면에서 두 영웅 위를 덮고 있던 보스가 사라지고, 그 자리에 붓글씨 제호가 선다. 새 그림은 없다: 첫 화면 그림의 두 영웅과 제호. */
  var END=[[0,330,640,750],[1270,330,650,750]]; // 첫 화면 그림(1920×1080)에서 두 영웅의 자리
  function finale(c,o){var Ink=global.HapilInk;if(Ink&&Ink.raw)Ink.raw(1);try{end(c,o);}finally{if(Ink&&Ink.raw)Ink.raw(-1);}}
  function end(c,o){
    var W=o.W,H=o.H,h=H*.76;
    END.forEach(function(q,i){
      var w=h*q[2]/q[3],d=global.document.createElement('canvas'),k=2,g,x;d.width=Math.round(w*k);d.height=Math.round(h*k);g=d.getContext('2d');
      g.drawImage(o.art,q[0],q[1],q[2],q[3],0,0,d.width,d.height);g.globalCompositeOperation='destination-out';
      x=g.createLinearGradient(i?0:d.width,0,i?d.width*.34:d.width*.66,0);x.addColorStop(0,'#000');x.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=x;g.fillRect(0,0,d.width,d.height); // 안쪽은 빛으로 풀린다
      x=g.createLinearGradient(0,d.height*.03,0,d.height*.3);x.addColorStop(0,'#000');x.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=x;g.fillRect(0,0,d.width,d.height);
      x=g.createLinearGradient(0,d.height,0,d.height*.86);x.addColorStop(0,'#000');x.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=x;g.fillRect(0,0,d.width,d.height);
      if(o.loose){x=g.createLinearGradient(i?d.width:0,0,i?d.width*.8:d.width*.2,0);x.addColorStop(0,'#000');x.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=x;g.fillRect(0,0,d.width,d.height);}
      c.drawImage(d,i?W-w:0,H-h,w,h);
    });
    var lw=Math.min(W*.74,H*.4*o.logo.naturalWidth/o.logo.naturalHeight),lh=lw*o.logo.naturalHeight/o.logo.naturalWidth,ly=H*.07;
    c.drawImage(o.logo,(W-lw)/2,ly,lw,lh);
  }
  /* 획 속의 마른 결: 길이와 자리가 제각각인 가는 줄. 느리게 흘러 획이 아직 나가는 중으로 보인다 */
  function streaks(c,L,band,color,t,seed){
    c.save();c.fillStyle=color;for(var i=0;i<30;i++){var r=Math.sin((i+seed*5)*91.7)*43758.5453;r-=Math.floor(r);var q=Math.sin((i+seed*3)*37.1)*9631.13;q-=Math.floor(q);
      var y=(q-.5)*band*.94,len=50+190*r,x=((r*7.3+i*.37)%1)*L-L/2+t*(60+90*q);c.globalAlpha=.05+.1*q*r;c.beginPath();c.moveTo(x,y);c.lineTo(x+len*.8,y-.9-r);c.lineTo(x+len,y+.3);c.lineTo(x+len*.3,y+.7);c.closePath();c.fill();}
    c.restore();
  }
  /* 획의 몸: 두 옆선이 고정된 수열로 들쭉날쭉하다 */
  function edge(c,a,b,h,seed){
    var i,n=46,x,j;function r(q){var v=Math.sin((q+seed*13)*12.9898)*43758.5453;return v-Math.floor(v);}
    c.beginPath();for(i=0;i<=n;i++){x=a+(b-a)*i/n;c[i?'lineTo':'moveTo'](x,-h-2.5*r(i)-3*r((i>>3)+90));}
    for(i=n;i>=0;i--){x=a+(b-a)*i/n;c.lineTo(x,h+2.5*r(i+200)+3*r((i>>3)+300));}
    c.closePath();
  }
  function shade(t,mid){t=clamp(t);return (mid?.3:.5)*Math.min(1,t/.1)*(mid?1-clamp((t-OUT)/(1-OUT)):1);} // 본보스는 어둠이 걷히지 않은 채 실루엣이 들어선다(앱의 arrival) // 컷인이 판을 누르는 만큼. 여백도 같은 만큼 누른다(앱의 cutShade)
  var api={shade:shade,FIRST:FIRST,file:file,load:load,shot:shot,draw:draw,still:still,finale:finale,IN:IN,NAME:NAME,OUT:OUT,fit:fit};
  global.HapilBossCut=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
