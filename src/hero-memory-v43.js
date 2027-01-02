/* 기억사수·윤서하(세로판 영웅) 성장형 공격·필살기·시간 둔화 그리기.
 *  "스토리월드 기억사수기반으로 영웅 패시브공격 성장형+폭탄필살기도 성장형이펙트나오게 각 7단계", "이펙트가져와서 수묵화풍으로 개선가공",
 *  "지금영웅 구름에 수묵화풍시계그림넣어서 일반 가속 둔화에 따라 시계가 빨리돌고 늦게돌게끔 … 영웅공격가속 및 영웅주변적탄환 속도느려짐 … 7단계로".
 *  그림 원천: m0 StoryWorld 기억사수 이펙트 시트(Dots 제작·사용자 승인) → tools/build-hero-fx-v43.py 가 줄인 원색판과 수묵판을 media/arcade-v43-hero/ 에 굽는다.
 *   shard 결정탄 비행 8칸 · shatter 결정 파편 터짐 6칸 · bolt 기억 번개 8칸 · burst 궁극 폭발 12칸.
 *  플레이어 공격은 기본 인주색이며 설정에서 끌 수 있다. 영웅을 감싸는 원 고리는 그리지 않는다(둔화는 흩날리는 먹 붓끝으로). 십자가 없음.
 *  판정·피해는 엔진(arcade-v43.js)이 정한다. 이 파일은 그림만. */
(function(global){'use strict';
  function localText(source,params){
    if(global.HapilI18n&&global.HapilI18n.text)return global.HapilI18n.text(source,params);
    return params?source.replace(/\{(\w+)\}/g,function(key,k){return params[k]===undefined?key:params[k];}):source;
  }
  var TAU=Math.PI*2,DIR='media/arcade-v43-hero/';
  var SHEETS={shard:{frames:8,cell:96,fps:14},shatter:{frames:6,cell:128,fps:16},bolt:{frames:8,cell:192,fps:26,ox:24},burst:{frames:12,cell:192,fps:16}};
  var img={},redAtlases={},inkRed=true,RED_INK='#a8382a',RED_DARK='#842c22',RED_LIGHT='#ce7360',inkOn=function(){return !!(global.HapilInk&&global.HapilInk.on);};
  function load(){Object.keys(SHEETS).concat(['cutin']).forEach(function(k){var i=new Image();i.src=k==='cutin'&&inkOn()?'media/arcade-v43-ink/portraits/memory-portrait.webp':DIR+k+(inkOn()?'-ink':'')+'.webp';img[k]=i;}); // 기억사수의 컷인도 영웅 고르기의 상반신 초상을 쓴다: 옛 컷인은 네 가지 회색으로 뭉갠 그림이라 얼굴이 깨져 보였다(1-1 11차 심사)
    ['seoha','seoha-b'].forEach(function(id){var portrait=new Image(),H=global.HapilArcadeHeroes;portrait.src=H?H.get(id).cutin:'media/arcade-v43-heroes/seoha-portrait'+(id==='seoha-b'?'-v2':'')+'.webp';img[cutinKey(id)]=portrait;});
  }
  function isSeoha(id){return id==='seoha'||id==='seoha-b';}
  function heroId(s){return s&&(s.union?'seoha-b':isSeoha(s.hero)?s.hero:'memory')||'memory';}
  function unionOffset(){return global.HapilArcade&&global.HapilArcade.UNION_OFFSET||10;}
  function cutinKey(id){return id==='seoha-b'?'seohaBCutin':id==='seoha'?'seohaCutin':'cutin';}
  function heroProfile(s){var A=global.HapilArcade,H=global.HapilArcadeHeroes,p=A&&A.heroProfile?A.heroProfile(s):null;return p||(H&&H.get?H.get(heroId(s)):{name:isSeoha(heroId(s))?'윤서하':'기억사수',attackName:isSeoha(heroId(s))?'시간검 공격':'기억 공격',bombNames:[]});}
  function heroBombName(s,lv){var A=global.HapilArcade,p=heroProfile(s);return A&&A.bombName?A.bombName(s,lv):p.bombNames&&p.bombNames[lv]||A&&A.BOMB_NAMES&&A.BOMB_NAMES[lv]||'';}
  function timeColor(brass){return inkOn()?(brass?'#625e52':'#282b29'):(brass?'#c39b58':'#59bab6');}
  var FAR=240; // 판 전체를 덮는 색은 휴대폰의 위아래 여백까지 칠한다(beyond 가 같은 장을 이어 쓴다)
  function setInkRed(v){inkRed=!!v;}
  function timeAttackColor(brass){return inkRed?(brass?RED_LIGHT:RED_INK):timeColor(brass);}
  // 구운 먹 효과 그림(src/ink-fx-v43.js)과 붓(src/ink-brush-v43.js). 원색판이거나 아직 못 받았으면 아래 선 그림을 그대로 쓴다.
  var Kit=global.HapilInkFx||null,Brush=global.HapilInkBrush||null;
  function kit(){return Kit&&inkOn()&&Kit.ready()?Kit:null;}
  /* 담묵(12-31 심사 일곱 명 중 여섯 "필살의 붉은 뭉침이 위험 예고와 섞인다"): 필살의 무대(시계판·톱니·연기)는 옅은 먹, 붉은 인주는 때리는 바늘과 광선에만 */
  var WASH='#7f776b';
  function washTone(){return inkRed?WASH:null;}
  /* 적의 붉은 예고가 떠 있는 동안 늘 쏘는 탄도 옅은 먹으로 식는다(1-2 17차 심사 네 분야: 붉은 탄이 붉은 예고 위를 지나면 어디가 맞을 자리인지 안 읽힌다). 필살의 결이 식는 것과 같은 말이다. 예고가 잇따를 때 깜빡이지 않게 마지막 예고 뒤 0.35초를 더 식어 있는다 */
  var shotCool=false,shooting=false,redNow=false,redTill=0,SHOT_STORM=.58; // SHOT_STORM: 내 필살이 깔린 동안 늘 쏘는 탄이 옅어지는 몫
  function kitTone(brass,neutral){return inkRed&&!neutral?(shooting&&shotCool?WASH:brass?RED_LIGHT:RED_INK):null;}
  // 윤서하의 시간 기구는 시각 연출이다. 피해·성장·둔화 수치는 공유 엔진을 그대로 따른다.
  function clockwork(g,x,y,r,angle,alpha,teeth,attack){
    var K=kit();if(K){K.put(g,'gear',x,y,r*2.15,{rot:angle,alpha:alpha,tone:kitTone(false,!attack)});return;}
    g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=alpha;g.strokeStyle=attack?timeAttackColor(true):timeColor(true);g.lineWidth=1.4;g.lineCap='round';
    g.beginPath();for(var i=0;i<teeth;i++){var a=TAU*i/teeth,c=Math.cos(a),v=Math.sin(a);g.moveTo(c*r*.72,v*r*.72);g.lineTo(c*r,v*r);g.lineTo(Math.cos(a+.12)*r,Math.sin(a+.12)*r);}g.stroke(); // 서로 떨어진 톱니: 닫힌 고리로 탄을 가리지 않는다
    g.strokeStyle=attack?timeAttackColor(false):timeColor(false);g.lineWidth=1.7;g.beginPath();g.moveTo(-r*.2,r*.25);g.lineTo(0,0);g.lineTo(r*.65,-r*.25);g.moveTo(0,0);g.lineTo(-r*.12,-r*.52);g.stroke();g.restore();
  }
  function timeNeedle(g,x,y,angle,len,alpha,lv,neutral){
    var K=kit();if(K){K.put(g,'needle',x,y,len*1.3,{mid:true,wide:1.35,rot:angle,alpha:Math.min(1,alpha*1.25)*fxDim,tone:kitTone(false,neutral),rim:neutral?0:.5});return;}
    g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=alpha*fxDim;g.fillStyle=neutral?timeColor(false):timeAttackColor(false);var w=1.2+lv*.17;
    g.beginPath();g.moveTo(0,-len*.6);g.lineTo(w,len*.18);g.lineTo(0,len*.35);g.lineTo(-w,len*.18);g.closePath();g.fill();
    if(lv>=3){g.strokeStyle=neutral?timeColor(true):timeAttackColor(true);g.lineWidth=1.2;g.beginPath();g.moveTo(-w*1.8,len*.1);g.lineTo(w*1.8,len*.1);g.moveTo(0,len*.1);g.lineTo(w*1.4,-len*.12);g.stroke();}g.restore();
  }
  // 컷인 제목·성장 글자용 명조 조각(tools/build-cutin-font-v43.py, Noto Serif KR OFL). 캔버스 글자는 글꼴을 스스로 불러오지 않으므로 미리 읽는다.
  // 기기에 한글 명조가 없으면(아이폰·헤드리스) 고딕으로 떨어지던 문제(11-16 실검증). 못 읽으면 아래 글꼴 줄의 다음 글꼴을 쓴다.
  var SERIF='"HapilSerif","Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",serif';
  try{if(global.FontFace&&global.document&&global.document.fonts){var face=new global.FontFace('HapilSerif','url(media/fonts/hapil-serif-v43.woff2) format("woff2")',{weight:'100 900'});global.document.fonts.add(face);face.load().catch(function(){});
    /* 화면 글꼴은 모두 "Noto Serif KR" 로 시작하는데 휴대폰에는 한글 명조가 거의 없어 스펠 이름과 메뉴가 고딕으로 떨어졌다(12-31). 게임이 쓰는 한글만 담은 조각을 같은 이름으로 싣는다.
       한글·숫자·문장부호에만 건다: 다른 언어의 글자는 저마다 제 글꼴로 이어진다. 굽기: tools/build-field-font-v43.py */
    [['500','100 599'],['700','600 900']].forEach(function(w){var kr=new global.FontFace('Noto Serif KR','url(media/fonts/hapil-serif-kr-'+w[0]+'.woff2) format("woff2")',{weight:w[1],display:'swap',unicodeRange:'U+AC00-D7A3, U+20-40, U+5B-60, U+7B-7E, U+B7, U+D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2026'});global.document.fonts.add(kr);kr.load().catch(function(){});});}}catch(e){}
  function ready(k){var i=img[k];return i&&i.complete&&i.naturalWidth>0;}
  function raw(d){if(global.HapilInk&&global.HapilInk.raw)global.HapilInk.raw(d);} // 수묵판은 이미 구운 먹 그림이라 색 바꾸기를 건너뛴다
  // Build one tinted copy per attack atlas. Source-atop keeps the texture and alpha of the original frames.
  function attackAtlas(k){
    if(!inkRed)return img[k];
    if(!redAtlases[k]){
      var src=img[k],canvas=global.document.createElement('canvas');
      canvas.width=src.naturalWidth;canvas.height=src.naturalHeight;
      var g=canvas.getContext('2d');
      g.drawImage(src,0,0);
      g.globalCompositeOperation='source-atop';
      g.globalAlpha=.7;
      g.fillStyle=RED_INK;
      g.fillRect(0,0,canvas.width,canvas.height);
      redAtlases[k]=canvas;
    }
    return redAtlases[k];
  }
  // 시트 한 칸: 칸 가운데(또는 ox)를 (x,y)에, 진행 방향 ang(시트는 오른쪽을 향함), 칸 한 변 size
  function cell(g,k,f,x,y,ang,size,alpha,stretch,ox){
    if(!ready(k))return;var S=SHEETS[k],c=S.cell,fi=Math.max(0,Math.min(S.frames-1,f|0));
    g.save();g.translate(x,y);if(ang)g.rotate(ang);g.globalAlpha=alpha*(bombing?1:fxDim);
    var sx=(stretch||1),o=(ox===undefined?c/2:ox);
    g.drawImage(attackAtlas(k),fi*c,0,c,c,-o*size/c*sx,-size/2,size*sx,size);g.restore();
  }
  /* 기억사수 레이저는 모두 프레임 애니메이션(사용자 11-20 "기억사수 레이져나가는거 다 프레임애니메이션 사용하게해"):
   *  Dots 기억사수 번개 시트(bolt 8칸: 0 섬광 → 1 갈래 → 2~4 곧은 광선 → 5 착탄 → 6~7 사라짐)를 길이에 맞춰 늘여 그린다.
   *  한 번 쏘고 끝나는 광선은 u(0~1)로 8칸을 한 번 돌고, 계속 켜 있는 광선은 2~4칸을 돌린다. 시트를 아직 못 읽었으면 false(부른 쪽이 붓 획으로 대신 그림). */
  var BOLT_SPAN=1-2*24/192,BOLT_BAND=.12,BOLT_TILE=2.6;
  /* 심사(11-20) 반영: 한 장을 길게 늘이면 번개 결이 뭉개지므로 시트 비율(최대 2.6배)대로 마디를 이어 붙이고,
   *  영웅에서 멀어질수록 옅게(끝 60%) 해 적탄·하트가 묻히지 않게 한다. zig>0 이면 마디를 엇갈려 꺾어 번개 꺾임을 살린다.
   *  root(0~1)는 첫 마디 농도 — 부채꼴 뿌리에 빔이 몰려 먹 덩어리가 되는 것을 막는다. */
  function boltBeam(g,x,y,ang,len,w,alpha,u,t,zig,root){
    if(!ready('bolt')||len<4)return false;var S=SHEETS.bolt,f=u===null?2+Math.floor(t*S.fps)%3:Math.min(S.frames-1,Math.floor(u*S.frames)),size=Math.max(24,w/BOLT_BAND);
    var seg=size*BOLT_SPAN*BOLT_TILE,n=Math.max(1,Math.ceil(len/seg)),step=len/n,ca=Math.cos(ang),sa=Math.sin(ang),px=x,py=y,amp=zig?Math.min(step*.45,w*2.2):0;
    for(var i=0;i<n;i++){
      var e=(i+1)/n,side=(i===n-1)?0:((i&1)?-1:1)*amp*(.6+.4*Math.abs(Math.sin(i*2.3+(t||0)*9))),
          ex=x+ca*len*e-sa*side,ey=y+sa*len*e+ca*side,dx=ex-px,dy=ey-py,sl=Math.sqrt(dx*dx+dy*dy),
          fi=u===null?2+(f-2+i*2+(i>>1))%3:(i===0?f:Math.max(f,Math.min(4,f+(i*2+(i>>1))%3))),a=alpha*(1-.4*(i/n))*(i===0&&root!==undefined?Math.max(.35,root):1);
      cell(g,'bolt',fi,px,py,Math.atan2(dy,dx),size*(i&&zig!==1?.86+.3*rnd(i*3.7+(x|0)):1),a,(sl*(i<n-1?1.13:1)+size*.06)/(size*BOLT_SPAN),S.ox);px=ex;py=ey;
    }
    return true;
  }
  function blend(g){g.globalCompositeOperation=inkOn()||inkRed?'source-over':'lighter';}

  /* ── 패시브 공격: 1~2단계는 붓끝 먹줄기, 3단계부터 기억 결정탄(단계마다 커진다) ── */
  var SHARD_SIZE=[0,0,0,22,24,26,28,31];
  function stroke(g,x,y,len,wid,alpha){ // 붓 한 획: 머리 짙고 꼬리 가늘게
    g.globalAlpha=alpha*fxDim;g.fillStyle=inkRed?RED_INK:inkOn()?'rgba(36,32,32,1)':'#ffd9a0';g.beginPath();g.moveTo(x,y-len*.5);g.quadraticCurveTo(x+wid,y-len*.2,x+wid*.3,y+len*.5);g.lineTo(x-wid*.3,y+len*.5);g.quadraticCurveTo(x-wid,y-len*.2,x,y-len*.5);g.fill();
  }
  /* 탄이 몰리는 순간 아군 검기를 옅게(외부 심사 11-20 "탄이 몰리는 화면에서 적탄과 피격점을 먼저 보이게 … 아군 검기의 농도를 낮추는 편"): 앱이 프레임마다 0.45~1을 넣는다. 필살기는 그대로 */
  var fxDim=1,bombing=false;function setDim(v){fxDim=Math.max(.3,Math.min(1,+v||1));}
  /* 영웅 탄은 손끝에서 짙고 멀리 갈수록 옅다(12-24). 총구의 힘은 살리고, 보스 둘레에서는 적 탄이 먼저 보인다 */
  var SHOT_FAR=.62;
  function shotFade(s,y){var p=s.player;return p?1-(1-SHOT_FAR)*Math.max(0,Math.min(1,(p.y-y-60)/300)):1;}
  /* 붉은 예고가 선 줄에서는 영웅 탄이 옅어진다(12-31 심사: 영웅이 선 줄의 예고를 탄 기둥이 덮어 가장 급한 예고가 가장 안 보였다) */
  var lanes=[];
  function findLanes(s){lanes.length=0;for(var i=0,l=s.lasers||[];i<l.length&&lanes.length<12;i++){var q=l[i];if(q.age<q.warn&&Math.abs(Math.cos(q.angle))<.2)lanes.push(q.x-q.width*.5-7,q.x+q.width*.5+7);}}
  function laneFade(x){for(var i=0;i<lanes.length;i+=2)if(x>lanes[i]&&x<lanes[i+1])return .4;return 1;}
  /* 나란히 나가는 탄은 가운데가 앞서는 화살 대열로 그린다(12-31): 같은 높이로 늘어서면 레벨이 오를수록 울타리처럼 보였다. 맞는 자리는 엔진 그대로이고 그림만 최대 VEE_MAX 만큼 뒤로 처진다. */
  var VEE=.5,VEE_MAX=11,rowSum=new Float32Array(1600),rowN=new Uint8Array(1600);
  function rowOf(s,i){var y=Math.round(s.sy[i])+60;return y<0||y>=800?-1:y+(s.union&&s.memoryShots&&s.memoryShots[i]?800:0);}
  function inRow(s,i){return !s.shoming[i]&&!(s.skind&&s.skind[i]);}
  function findRows(s){rowSum.fill(0);rowN.fill(0);for(var i=0;i<s.sn;i++)if(inRow(s,i)){var r=rowOf(s,i);if(r>=0&&rowN[r]<250){rowSum[r]+=s.sx[i];rowN[r]++;}}}
  function veeLag(s,i){if(!inRow(s,i))return 0;var r=rowOf(s,i);return r<0||rowN[r]<3?0:Math.min(VEE_MAX,Math.abs(s.sx[i]-rowSum[r]/rowN[r])*VEE);}
  function shots(g,s,t){
    var full=fxDim,storm=stormLevel(t);findLanes(s);findRows(s);if(redNow||redTill>t+1)redTill=redNow?t+.35:0;shotCool=t<redTill;shooting=true;try{paintShots(g,s,t,full*(1-SHOT_STORM*storm));}finally{shooting=false;fxDim=full;}
  }
  function paintShots(g,s,t,full){
    var lv=s.power||1,i,ink=inkOn(),big=SHARD_SIZE[lv],shardOk=lv>=3&&ready('shard'),f=Math.floor(t*SHEETS.shard.fps),seoha=isSeoha(heroId(s));
    raw(1);g.save();blend(g);
    if(seoha){for(i=0;i<s.sn;i++){
      if(s.union&&s.memoryShots[i])continue;fxDim=full*shotFade(s,s.sy[i])*(lanes.length?laneFade(s.sx[i]):1);
      // 초능력 중 쏜 느린 탄(엔진 sspd < 15): 지나온 자리에 옅은 잔상 바늘 두 개를 남겨 '시간이 늦춰진 탄'으로 읽히게 하고(심사 4차), 느린 시간탄은 더 크고 진하게 채운다
      var slowShot=s.sspd&&s.sspd[i]>0&&s.sspd[i]<13.5,an=Math.atan2(s.svx?s.svx[i]:0,s.sspd&&s.sspd[i]>0?s.sspd[i]:15);
      if(s.skind&&s.skind[i]===2){if(slowShot){bombClock(g,s.sx[i],s.sy[i]+24,13,t*3,.35,.2,lv);bombClock(g,s.sx[i],s.sy[i],19,t*3,1,.55,lv);}else bombClock(g,s.sx[i],s.sy[i],15,t*9,1,.25,lv);continue;}
      var nl=s.shoming[i]?18:25+lv,na=ink?.62:s.shoming[i]?.4:.58;
      if(slowShot){timeNeedle(g,s.sx[i]-(s.svx?s.svx[i]:0)*4,s.sy[i]+16,an,nl*.8,na*.5,lv);timeNeedle(g,s.sx[i]-(s.svx?s.svx[i]:0)*8,s.sy[i]+30,an,nl*.6,na*.18,lv);}
      timeNeedle(g,s.sx[i],s.sy[i]+veeLag(s,i),an,nl,na,lv);}
      if(!s.union){g.restore();raw(-1);return;}}
    var fr=Math.floor(t*30);fxDim=full;
    if(s.sn&&s.player&&fr%4<2)muzzle(g,s.player.x+(s.union?unionOffset():0),s.player.y-24,fr,lv);
    var lockOn=!!(s.player&&s.player.focus);
    for(i=0;i<s.sn;i++){
      if(s.union&&!s.memoryShots[i])continue;fxDim=full*shotFade(s,s.sy[i])*(lanes.length?laneFade(s.sx[i]):1);
      var x=s.sx[i],y=s.sy[i]+veeLag(s,i),vx=s.svx?s.svx[i]:0,ang=-Math.PI/2+Math.atan2(vx,15),kind=s.skind?s.skind[i]:0;
      if(kind===1){chargedDart(g,x,y,Math.atan2(vx,15),lv,fr+i*7);continue;}
      if(!s.shoming[i]&&lockOn){g.globalAlpha=.45*fxDim;g.fillStyle=boltInk();wedge(g,x-vx*3.2,y+30,x,y+4,.6,3,(i*13+fr)|0,1.2,2);} // 초능력 유도 꼬리: 휘어 든 길이 보이게(심사 6.56 '초능력 중 화력이 줄어 보임')
      if(!s.shoming[i]){sparkDart(g,x,y,Math.atan2(vx,15),lv,fr+i*7,vx!==0);continue;} // 주포: 먹 번개 다트(사용자 11-20 "롤제리 느낌")
      if(shardOk){var z=s.shoming[i]?big*.7:big;cell(g,'shard',f+i,x,y,ang,z,ink?(s.shoming[i]?.6:vx?.75:.9):(s.shoming[i]?.3:vx?.4:.5));} // 색판은 적 탄보다 한 단계 옅게(심사 1차). 수묵판 시트는 이미 회색이라 옅게 그리면 한지에 묻혀 안 보였다(11-16 실검증)
      else{var sk=kit();if(sk){sk.put(g,'lance',x,y,s.shoming[i]?27:34+lv*2,{rot:Math.atan2(vx,15),flip:!!(i&1),wide:.8,alpha:fxDim*(s.shoming[i]?.62:.75),tone:kitTone(false),rim:.4});continue;} // 유도탄도 마른 붓 화살로(매끈한 알약 모양이었다)
        g.save();g.translate(x,y);g.rotate(Math.atan2(vx,15));stroke(g,0,0,s.shoming[i]?16:24+lv*2,s.shoming[i]?3:4+lv*.6,.5);g.restore();}
    }
    g.restore();raw(-1);
  }

  /* ── 전기 연사 손맛(사용자 11-20 "기억사수 모든공격 롤제리 느낌나게"): 원작 그림을 쓰지 않고 먹 번개·붓 획 전류로 다시 그린다.
   *  주포 = 짧게 꺾인 먹 번개 다트(칸마다 모양이 바뀌어 지지직 튄다), 충전탄 = 굵은 붓 획 전류 + 먹 구슬 머리 + 갈필 꼬리,
   *  맞은 자리 = 3~5갈래 짧은 번개 튐, 충전탄이 옆 적에 튀긴 몫 = 두 적을 잇는 번개 줄기. 닷츠 시트(CX-0154HM)가 오면 바꿔 끼울 임시 그림. ── */
  function boltInk(){return inkRed?RED_INK:inkOn()?'#3a3632':'#dff8ff';} // 중먹: 적 탄(진회색 구슬)보다 한 단계 옅게(심사 1차 "명도 서열 뒤집힘")
  function boltDeep(){return inkRed?RED_DARK:inkOn()?'#1f1c1b':'#ffffff';} // 농묵: 충전탄·연쇄 줄기만
  function boltCore(){return inkRed?RED_LIGHT:inkOn()?'#8a857c':'#ffffff';}
  function rnd(n){var x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x);}
  function zig(g,x0,y0,x1,y1,seed,amp,n){ // 꺾인 선 하나(번개 줄기). seed 가 바뀌면 꺾임이 바뀐다
    var dx=x1-x0,dy=y1-y0,d=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/d,ny=dx/d,i;n=n||Math.max(2,Math.round(d/7));
    g.beginPath();g.moveTo(x0,y0);for(i=1;i<n;i++){var u=i/n,o=(rnd(seed+i*3.1)-.5)*2*amp;g.lineTo(x0+dx*u+nx*o,y0+dy*u+ny*o);}g.lineTo(x1,y1);g.stroke();
  }
  // Each path draws its near edge immediately. Keep the far edge to trace back before filling.
  var farEdge=[];
  function fillBoltPath(g,last){
    for(var i=last*2;i>=0;i-=2)g.lineTo(farEdge[i],farEdge[i+1]);
    g.closePath();g.fill();
  }
  function wedge(g,x0,y0,x1,y1,w0,w1,seed,amp,n){ // 뿌리 굵고 끝 가는 채운 붓 획(꺾임 포함): 갈필 쐐기
    var dx=x1-x0,dy=y1-y0,d=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/d,ny=dx/d;n=n||3;
    g.beginPath();
    for(var k=0;k<=n;k++){
      var u=k/n,o=k===0||k===n?0:(rnd(seed+k*2.3)-.5)*2*amp,w=(w0+(w1-w0)*u)*.5;
      var cx=x0+dx*u+nx*o,cy=y0+dy*u+ny*o;
      if(k===0)g.moveTo(cx+nx*w,cy+ny*w);else g.lineTo(cx+nx*w,cy+ny*w);
      farEdge[k*2]=cx-nx*w;farEdge[k*2+1]=cy-ny*w;
    }
    fillBoltPath(g,n);
  }
  function boltShape(g,len,w,amp,seed,n){ // 채운 번개 한 줄기: 꼬리(+y)는 가늘게, 머리(-y) 바로 뒤가 가장 굵고 끝은 뾰족하다. 꺾임은 번갈아 좌우로 날카롭게
    g.beginPath();
    for(var k=0;k<=n;k++){
      var u=k/n,y=len*.5-len*u,x=k===0||k===n?0:(k%2?1:-1)*amp*(.55+rnd(seed+k*1.7)*.45);
      var hw=k===n?0:w*(.18+.82*Math.min(1,u*1.25));
      if(k===0)g.moveTo(x-hw,y);else g.lineTo(x-hw,y);
      farEdge[k*2]=x+hw;farEdge[k*2+1]=y;
    }
    fillBoltPath(g,n);
  }
  function sparkDart(g,x,y,rot,lv,seed,outer){
    var K=kit();if(K){K.put(g,'bolt',x,y,25+lv*1.7,{rot:rot,flip:!!((seed>>2)&1),wide:.92+.16*rnd(seed>>2),alpha:fxDim*(outer&&lv>=5?.5:.74),tone:kitTone(false),rim:.45});return;}
    var len=19+lv*1.5,a=fxDim*(outer&&lv>=5?.34:.5);g.save();g.translate(x,y);g.rotate(rot);g.lineCap='round';g.lineJoin='round';
    g.globalAlpha=a;g.fillStyle=boltInk();boltShape(g,len,1.5+lv*.08,3.6,seed>>2,4);
    g.globalAlpha=a*.8;g.fillStyle=boltCore();boltShape(g,len*.65,.45,3.6*.65,seed>>2,4);
    if((seed&3)!==3){var by=-len*.1+(rnd(seed+9)-.5)*len*.5,sd=rnd(seed+4)>.5?1:-1;g.globalAlpha=a;g.strokeStyle=boltInk();g.lineWidth=1;zig(g,sd*2,by,sd*(5+lv*.6),by-4,seed+17,1.4,2);} // 잔전류: 칸마다 다른 자리에서 튄다
    g.restore();
  }
  function chargedDart(g,x,y,rot,lv,seed){ // 일반 탄의 1.6배 길이·2배 폭, 이 탄만 농묵(심사 1차)
    var K=kit();if(K){K.put(g,'lance',x,y,52+lv*2.6,{rot:rot,flip:!!(seed&1),wide:1.25,alpha:fxDim*.95,tone:inkRed?RED_DARK:null,rim:.6});K.put(g,'bolt',x,y+4,30+lv*1.6,{rot:rot,flip:!!((seed>>2)&1),wide:1.1,alpha:fxDim*.8,tone:kitTone(false)});return;}
    var len=(19+lv*1.5)*1.6,a=fxDim*.85,k;g.save();g.translate(x,y);g.rotate(rot);g.lineCap='round';g.lineJoin='round';
    g.globalAlpha=a*.55;g.fillStyle=boltDeep();for(k=0;k<4;k++){var ox=(k-1.5)*1.9;wedge(g,ox,len*.36,ox*.5+(rnd(seed+k)-.5)*3,len*.36+20+rnd(seed*.3+k)*9,1.6,.2,seed+k*5,.8,2);} // 갈필 꼬리 24~30px: 갈라진 마른 붓털
    g.globalAlpha=a;g.fillStyle=boltDeep();boltShape(g,len,(1.5+lv*.08)*2,4.6,seed>>2,5);
    g.globalAlpha=a*.7;g.fillStyle=boltCore();boltShape(g,len*.68,1,4.6*.68,seed>>2,5);
    g.globalAlpha=a*.8;g.fillStyle=boltDeep();var sd=(seed>>3)%2?1:-1,by=-len*.05;wedge(g,sd*3,by,sd*(10+rnd(seed)*4),by+7,1.6,.3,seed+11,1.4,2); // 뒤로 흘러내리는 잔전류 한 가닥
    g.restore();
  }
  function muzzle(g,x,y,seed,lv){ // 총구 잔전기: 짧은 갈필 2~3획, 두 칸에 한 번만
    var K=kit();if(K){K.put(g,'burst',x,y-3,17+lv*1.4,{rot:rnd(seed)*TAU,alpha:.62*fxDim,tone:kitTone(false)});return;}
    g.save();g.globalAlpha=.7*fxDim;g.fillStyle=boltInk();var n=2+(seed&1);
    for(var k=0;k<n;k++){var sd=k%2?1:-1,ln=10+rnd(seed+k)*4,an=-Math.PI/2+sd*(.45+rnd(seed*3+k)*.5);wedge(g,x+sd*2,y,x+sd*2+Math.cos(an)*ln,y+Math.sin(an)*ln,2,.3,seed+k*7,1.6,3);}
    g.restore();
  }
  var hitSparks=[],hitArcs=[],chainArcs=[],chainAnchors=[],hitBooms=[],TB_FUSE=42;
  var bossHits=0,bossBig=-1,bossSide=1;
  function takeHits(s,t){
    var z=s.shotHits;if(!z||!z.length)return;var hero=heroId(s);
    for(var i=0;i+4<z.length;i+=5){var k=z[i+2];
      if(k===3){if(hitArcs.length<10)hitArcs.push({x0:z[i],y0:z[i+1],x1:z[i+3],y1:z[i+4],t0:t,seed:(z[i]*3+z[i+4])|0});}
      else if(k===5){if(chainArcs.length<18)chainArcs.push({x0:z[i],y0:z[i+1],x1:z[i+3],y1:z[i+4],t0:t,seed:(z[i]*3+z[i+4])|0});if(hitSparks.length<28)hitSparks.push({x:z[i+3],y:z[i+4],t0:t,big:false,hero:s.union?'memory':hero,seed:(z[i+3]*7+z[i+4])|0,turn:rnd(z[i+3])*TAU});}
      else if(k===6){if(chainAnchors.length<8)chainAnchors.push({x:z[i],y:z[i+1],t0:t,seed:(z[i]*5+z[i+1])|0});}
      else if(k===4){if(hitBooms.length<10)hitBooms.push({x:z[i],y:z[i+1],t0:t,seed:(z[i]*5+z[i+1])|0});}
      else if(hitSparks.length<28){ // 보스는 같은 가슴 한 점만 계속 맞아 붉은 얼룩이 몸을 덮었다(12-31 심사) → 작은 타격은 몸 이곳저곳으로 흩고 셋 중 하나만 그린다
        var bo=s.boss,sm=k!==1&&bo&&bo.present&&Math.abs(z[i]-bo.x)<70&&Math.abs(z[i+1]-bo.y)<90,hx=z[i],hy=z[i+1];if(sm){if(++bossHits%4)continue;var sideways=rnd(bossHits*1.7)-.5;hx=bo.x+(sideways<0?-1:1)*(16+Math.abs(sideways)*64);hy=bo.y+44-rnd(bossHits*2.3+4)*62;} // 얼굴과 가슴 가운데는 비운다: 몸 양옆 윤곽과 발치에서만 튄다(12-31 2차 심사)
        // 큰 타격도 보스에게는 한자리에 겹쳐 쌓이지 않는다(1-1 5차 심사): 앞의 튐이 막 피어난 동안은 건너뛰고, 다음 것은 몸 반대편으로 옮긴다
        if(k===1&&bo&&bo.present&&Math.abs(z[i]-bo.x)<70&&Math.abs(z[i+1]-bo.y)<90){if(t-bossBig<.15&&t>=bossBig)continue;bossBig=t;bossSide=-bossSide;hx=bo.x+bossSide*(20+rnd(t*31)*26);hy=z[i+1]+(rnd(t*17+3)-.35)*44;}
        hitSparks.push({x:hx,y:hy,t0:t,big:k===1,soft:sm,hero:s.union&&(k===1||k===7)?'memory':hero,seed:(hx*7+hy*3+i)|0,turn:rnd(hx+hy)*TAU});}}
    z.length=0;
  }
  function drawHits(g,t){ // 피격 튐: 비대칭 세 갈래(별·＊ 모양 금지), 연쇄 줄기: 3→1px 로 가늘어지는 한 획 + 잔가지 하나
    var i,k,K=kit();g.save();g.lineCap='round';g.lineJoin='round';
    for(i=hitSparks.length-1;i>=0;i--){var p=hitSparks[i],life=p.big?.26:p.soft?.15:.2,u=(t-p.t0)/life;if(u>=1||u<0){if(u>=1)hitSparks.splice(i,1);continue;}
      if(K){var grow=.6+.4*Math.min(1,u*2.6),fade=u<.45?1:1-(u-.45)/.55; // 맞은 자리에 먹이 튄다: 큰 타격은 사방으로 뻗는 먹 튐, 작은 타격은 방울 달린 얼룩
        if(K.spray&&K.finishReady()){ // 탄이 가던 쪽(위)으로 튀는 갈필. 둥근 꽃 모양 얼룩이 같은 자리에 쌓이지 않게 기울기와 크기를 흩는다
          K.spray(g,p.x,p.y+3,(p.big?78:p.soft?30+(p.seed&3)*4:50+(p.seed&3)*7)*(.55+.45*Math.min(1,u*3)),{rot:(rnd(p.seed)-.5)*(p.big?.5:1.1),flip:!!(p.seed&1),alpha:fade*(p.soft?.62:.92)*fxDim,dry:Math.max(0,(u-.3)/.5),tone:p.big&&inkRed?RED_DARK:kitTone(false)});
          if(p.big)K.put(g,'splat',p.x,p.y,24*grow,{rot:p.turn+1,alpha:fade*fxDim,tone:kitTone(false),rim:.5});
        }else if(p.big){K.put(g,'burst',p.x,p.y,46*grow,{rot:p.turn,alpha:fade*.95*fxDim,tone:inkRed?RED_DARK:null});K.put(g,'splat',p.x,p.y,24*grow,{rot:p.turn+1,alpha:fade*fxDim,tone:kitTone(false),rim:.5});}
        else K.put(g,(p.seed&3)===1?'burst':'splat',p.x,p.y,((p.seed&3)===1?30:23+(p.seed&3)*2)*grow,{rot:p.turn,flip:!!(p.seed&1),alpha:fade*.88*fxDim,tone:kitTone(false),rim:.45});
        continue;}
      g.globalAlpha=(1-u)*.85*fxDim;g.fillStyle=isSeoha(p.hero)?timeAttackColor(false):boltDeep();var gaps=[0,1.15+rnd(p.seed)*.5,2.7+rnd(p.seed+1)*.6];
      for(k=0;k<3;k++){var a=p.turn+gaps[k],ln=(p.big?11:8)+rnd(p.seed+k*3)*4,r0=2+u*4,r1=r0+ln*(.6+u*.5);wedge(g,p.x+Math.cos(a)*r0,p.y+Math.sin(a)*r0,p.x+Math.cos(a)*r1,p.y+Math.sin(a)*r1,p.big?2.6:2,.3,p.seed+k*5,isSeoha(p.hero)?0:1.4,2);}}
    for(i=hitArcs.length-1;i>=0;i--){var c=hitArcs[i],age=t-c.t0,v=age<.12?0:(age-.12)/.1;if(v>=1){hitArcs.splice(i,1);continue;}var sd2=Math.floor(age*45);
      var cdx=c.x1-c.x0,cdy=c.y1-c.y0;if(boltBeam(g,c.x0,c.y0,Math.atan2(cdy,cdx),Math.sqrt(cdx*cdx+cdy*cdy),5,.9,Math.min(.99,age/.22),t,1))continue;
      g.globalAlpha=(1-v)*.92*fxDim;g.fillStyle=boltDeep();wedge(g,c.x0,c.y0,c.x1,c.y1,3.2,1.2,c.seed+sd2,2.6,Math.max(3,Math.round(Math.hypot(c.x1-c.x0,c.y1-c.y0)/12)));
      var mx=(c.x0+c.x1)/2,my=(c.y0+c.y1)/2;wedge(g,mx,my,mx+(rnd(c.seed)-.5)*16,my-6-rnd(c.seed+1)*8,1.6,.2,c.seed+3,1.5,2);}
    // 초능력 연쇄 번개(사용자 11-20 "약한 연쇄 체인라이트닝"): 같은 번개 시트(bolt)를 충전 줄기보다 조금 가늘고 옅게, 짧게(0.22초). 꺾임 있음.
    for(i=chainAnchors.length-1;i>=0;i--){var an=chainAnchors[i],aa=t-an.t0,au=aa/.24;if(au>=1||au<0){if(au>=1||aa<-1)chainAnchors.splice(i,1);continue;} // 연쇄 시작 앵커: 첫 타격점의 먹 번짐 + 한지 테(심사 6.56 "시작이 안 읽힘")
      var ar=(8+au*7);if(inkOn()){g.globalAlpha=(1-au)*.55*fxDim;g.fillStyle='#f3ecdc';g.beginPath();g.arc(an.x,an.y,ar+3.5,0,TAU);g.fill();}
      g.globalAlpha=(1-au)*.85*fxDim;g.fillStyle=boltDeep();g.beginPath();for(k=0;k<9;k++){var aq=TAU*k/9+rnd(an.seed+k*5)*.5,rq=ar*(.75+rnd(an.seed+k)*.35);if(k)g.lineTo(an.x+Math.cos(aq)*rq,an.y+Math.sin(aq)*rq);else g.moveTo(an.x+Math.cos(aq)*rq,an.y+Math.sin(aq)*rq);}g.closePath();g.fill();
      if(inkOn()){g.globalAlpha=(1-au)*.8*fxDim;g.fillStyle='#fbf8f0';g.beginPath();g.arc(an.x,an.y,ar*.3,0,TAU);g.fill();}}
    for(i=chainArcs.length-1;i>=0;i--){var e=chainArcs[i],ea=t-e.t0;if(ea>=.26||ea<0){if(ea>=.26||ea<-1)chainArcs.splice(i,1);continue;}
      // 심사 7.10·6.56 "직선 철사 같다·빛이 없다": 한 마디를 세 토막(두 번 비스듬히 꺾임)으로, 뿌리 굵고 끝 갈라짐. 한지 밑선은 좁게, 가운데에 한지보다 밝은 심선, 꺾인 자리마다 잔가지.
      var edx=e.x1-e.x0,edy=e.y1-e.y0,el=Math.sqrt(edx*edx+edy*edy)||1,nx=-edy/el,ny=edx/el,sg=rnd(e.seed)<.5?-1:1,fade=1-ea/.26,
          o1=sg*el*(.12+rnd(e.seed+2)*.08),o2=-sg*el*(.07+rnd(e.seed+3)*.06),u1=.3+rnd(e.seed+4)*.1,u2=.64+rnd(e.seed+6)*.1,
          P=[e.x0,e.y0,e.x0+edx*u1+nx*o1,e.y0+edy*u1+ny*o1,e.x0+edx*u2+nx*o2,e.y0+edy*u2+ny*o2,e.x1,e.y1],Wd=[5.6,3.6,2.2,.8];
      for(k=0;k<3;k++){var ax=P[k*2],ay=P[k*2+1],bx=P[k*2+2],by=P[k*2+3],qdx=bx-ax,qdy=by-ay,ql=Math.sqrt(qdx*qdx+qdy*qdy)||1,ext=k<2?3:0,ex2=bx+qdx/ql*ext,ey2=by+qdy/ql*ext;
        if(inkOn()){g.globalAlpha=fade*.5*fxDim;g.fillStyle='#f3ecdc';wedge(g,ax,ay,ex2,ey2,Wd[k]+2.2,Wd[k+1]+1.2,e.seed+k*9,1.2,2);} // 좁은 한지 밑선
        if(!boltBeam(g,ax,ay,Math.atan2(qdy,qdx),ql+ext,Wd[k],.9*fxDim,Math.min(.99,ea/.26),t,1,k===0?1:undefined)){g.globalAlpha=fade*.85*fxDim;g.fillStyle=boltDeep();wedge(g,ax,ay,ex2,ey2,Wd[k]*.6,Wd[k+1]*.5,e.seed+k*9,1.2,2);}
        if(inkOn()&&ea<.16){g.globalAlpha=(1-ea/.16)*.8*fxDim;g.fillStyle='#fbf8f0';wedge(g,ax,ay,bx,by,Math.max(.6,Wd[k]*.28),Math.max(.3,Wd[k+1]*.22),e.seed+k*9,0,1);} // 밝은 심선(빛)
        if(k<2){g.globalAlpha=fade*.85*fxDim;g.fillStyle=boltDeep();var ba=Math.atan2(qdy,qdx)+(k?-1:1)*sg*.8,bl=8+el*.1;wedge(g,bx,by,bx+Math.cos(ba)*bl,by+Math.sin(ba)*bl,2.6,.2,e.seed+5+k,1.6,2);}} // 꺾인 자리 잔가지
      g.globalAlpha=fade*.7*fxDim;g.fillStyle=boltDeep();var ta=Math.atan2(edy,edx);for(k=-1;k<=1;k+=2)wedge(g,e.x1,e.y1,e.x1+Math.cos(ta+k*.55)*7,e.y1+Math.sin(ta+k*.55)*7,1.6,.1,e.seed+11+k,.8,1);} // 끝 갈라짐
    g.restore();
  }
  /* 윤서하 시간탄(사용자 11-20 "서하는 공격중에 시간탄섞어서 적에게 … 시간폭탄"): 작은 수묵 회중시계. 붙으면 테 여덟 칸이 하나씩 짙고 굵어지며 째깍이고, 마지막 두 칸에서 맥동, 다 차면 깨진다.
   *  테는 끊긴 붓 획 여덟 조각에 위쪽(용두 자리)을 열어 둔다(닫힌 고리 아님). 바늘은 하나. 어두운 배경에서도 읽히게 한지색 번짐을 바깥에 둔다. */
  function bombClock(g,x,y,r,ang,alpha,fill,lv){
    var K=kit();if(K){ // 새긴 회중시계: 도화선이 타는 만큼 판이 위에서부터 붉은 먹으로 차오른다
      K.clock(g,x,y,r*1.12,ang,-Math.PI/2+fill*TAU,{alpha:alpha*fxDim,tone:kitTone(false),plate:.8});
      if(fill>.02){g.save();g.globalAlpha=alpha*.42*fxDim;g.fillStyle=timeAttackColor(false);g.beginPath();g.moveTo(x,y);g.arc(x,y,r*.7,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,fill));g.closePath();g.fill();g.restore();}
      return;}
    var i,n=8,on=Math.floor(fill*n+1e-6),open=.3;g.save();g.translate(x,y);g.lineCap='round';
    if(inkOn()){g.globalAlpha=alpha*.5*fxDim;g.strokeStyle='#f3ecdc';g.lineWidth=4.5;g.beginPath();g.arc(0,0,r+.5,-Math.PI/2+open,TAU-Math.PI/2-open);g.stroke();} // 한지 번짐 테(어두운 배경용)
    g.globalAlpha=alpha*.18*fxDim;g.fillStyle=timeAttackColor(true);g.beginPath();g.arc(0,0,r*.8,0,TAU);g.fill();
    for(i=0;i<n;i++){var a0=-Math.PI/2+open+(TAU-2*open)*i/n+.05,a1=-Math.PI/2+open+(TAU-2*open)*(i+1)/n-.12,lit=i<on;g.globalAlpha=alpha*(lit?1:.7)*fxDim;g.strokeStyle=lit?timeAttackColor(false):timeAttackColor(true);g.lineWidth=lit?2+1.5*fill:1.8;g.beginPath();g.arc(0,0,r,a0,a1);g.stroke();}
    g.globalAlpha=alpha*fxDim;g.strokeStyle=timeAttackColor(false);g.lineWidth=2.6;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(ang)*r*.78,Math.sin(ang)*r*.78);g.stroke();
    g.fillStyle=timeAttackColor(false);g.beginPath();g.arc(0,0,1.8,0,TAU);g.fill();
    g.fillRect(-2,-r-6,4,6);g.strokeStyle=timeAttackColor(true);g.lineWidth=1.4;g.beginPath();g.moveTo(-r*.25,-r-6);g.lineTo(r*.25,-r-6);g.stroke(); // 용두(4×6 꼭지)
    g.restore();
  }
  function drawTimeBombs(g,s,t){
    var tb=s.tbombs,i;if(!tb||!tb.length)return;var F=global.HapilArcade&&global.HapilArcade.TIMEBOMB_FUSE||TB_FUSE;
    for(i=0;i<tb.length;i++){var b=tb[i],u=Math.min(1,b.age/F),beat=u>.74&&(b.age%6)<2?1.15:1;bombClock(g,b.x,b.y,14*beat,-Math.PI/2+b.age*.55+.3,.95,u,7);}
  }
  function drawBooms(g,t){ // 파열: 불규칙 먹 얼룩 + 비대칭 쐐기 갈필 5~7개 + 포물선으로 흩어지는 톱니 조각 3~4개(대칭·별 모양 금지)
    var K=kit();
    for(var i=hitBooms.length-1;i>=0;i--){var o=hitBooms[i],age=t-o.t0,u=age/.5;if(u>=1){hitBooms.splice(i,1);continue;}var k,e=1-Math.pow(1-u,2),R=(global.HapilArcade&&global.HapilArcade.TIMEBOMB_R||52);
      if(K){var bf=u<.3?1:1-(u-.3)/.7; // 새긴 시계가 깨진다: 먹 튐 한 번 + 톱니·바늘·파편이 포물선으로 흩어진다
        K.put(g,'burst',o.x,o.y,R*(1.05+.75*e),{rot:rnd(o.seed)*TAU,alpha:bf*.95*fxDim,tone:kitTone(false)});
        if(u<.35)K.put(g,'splat',o.x,o.y,R*(.55+u),{rot:rnd(o.seed+4)*TAU,alpha:fxDim,tone:inkRed?RED_DARK:null,rim:.6});
        for(k=0;k<6;k++){var fa=(k+rnd(o.seed+k*7)*.7)*TAU/6,fs=R*(.45+rnd(o.seed+k*3)*.6)*e,fx=o.x+Math.cos(fa)*fs,fy=o.y+Math.sin(fa)*fs+30*u*u;
          if(k<2)K.put(g,'gear',fx,fy,15-k*4,{rot:u*7+k,alpha:bf*fxDim,tone:kitTone(false)});else if(k===2)K.put(g,'hour',fx,fy,18,{mid:true,rot:u*11+k,alpha:bf*fxDim,tone:kitTone(false)});else K.put(g,'shard'+(k%5),fx,fy,10+k,{rot:u*8+k*2,alpha:bf*fxDim,tone:kitTone(false)});}
        continue;}
      g.save();g.lineCap='round';
      var bl=Math.max(0,.7*(1-age/.25));if(bl>0){g.globalAlpha=bl*fxDim;g.fillStyle=timeAttackColor(false);g.beginPath();for(k=0;k<9;k++){var a=TAU*k/9+rnd(o.seed+k*5)*.5,rr=(9+rnd(o.seed+k)*3)*(1+u*.6);if(k)g.lineTo(o.x+Math.cos(a)*rr,o.y+Math.sin(a)*rr);else g.moveTo(o.x+Math.cos(a)*rr,o.y+Math.sin(a)*rr);}g.closePath();g.fill();} // 먹 얼룩 지름 18~22
      var n=5+Math.floor(rnd(o.seed)*3),acc=rnd(o.seed+2)*TAU;g.globalAlpha=(1-u)*.9*fxDim;g.fillStyle=timeAttackColor(false);
      for(k=0;k<n;k++){acc+=TAU/n*(.6+rnd(o.seed+k*2)*.8);var ln=R*.45*(.5+rnd(o.seed+k*7)*.9)*(.4+e*.6),r0=R*.12+e*R*.25;wedge(g,o.x+Math.cos(acc)*r0,o.y+Math.sin(acc)*r0,o.x+Math.cos(acc)*(r0+ln),o.y+Math.sin(acc)*(r0+ln),4*(1-u*.5),.6,o.seed+k*9,2,3);}
      g.fillStyle=timeAttackColor(true);for(k=0;k<3+(o.seed&1);k++){var c2=rnd(o.seed+k*7)*TAU,sp=R*(.5+rnd(o.seed+k*3)*.5),gx=o.x+Math.cos(c2)*sp*e,gy=o.y+Math.sin(c2)*sp*e+28*u*u;clockwork(g,gx,gy,7,u*7+k,(1-u)*.95*fxDim,5,true);} // 톱니 조각: 포물선으로 떨어지며 돈다
      g.restore();}
  }

  /* ── 기억 번개(5단계부터): 영웅→적으로 번개 시트를 늘여 그리고, 맞은 자리에 결정 파편이 터진다 ── */
  var zaps=[],pops=[],texts=[],bombs=[],quake=0;
  function takeZaps(z,t,hero){
    if(!z||!z.length)return;
    for(var i=0;i+4<z.length;i+=5){if(zaps.length<12)zaps.push({x0:z[i],y0:z[i+1],x1:z[i+2],y1:z[i+3],lv:z[i+4],t0:t,hero:hero});if(pops.length<30)pops.push({x:z[i+2],y:z[i+3],t0:t,size:56+z[i+4]*6,hero:hero});}
    z.length=0;
  }
  function drawZaps(g,t){
    for(var i=zaps.length-1;i>=0;i--){var z=zaps[i],f=(t-z.t0)*SHEETS.bolt.fps;if(f>=SHEETS.bolt.frames){zaps.splice(i,1);continue;}
      var dx=z.x1-z.x0,dy=z.y1-z.y0,d=Math.sqrt(dx*dx+dy*dy)||1,size=36+z.lv*4,len=size*(1-24*2/192);
      if(isSeoha(z.hero)){var a=1-f/SHEETS.bolt.frames;g.save();g.globalAlpha=a*.42;g.strokeStyle=timeAttackColor(false);g.lineWidth=1.2;g.beginPath();for(var j=0;j<6;j++){var u=j/6,v=(j+.55)/6;g.moveTo(z.x0+dx*u,z.y0+dy*u);g.lineTo(z.x0+dx*v,z.y0+dy*v);}g.stroke();g.restore();clockwork(g,z.x1,z.y1,9+z.lv,t*3,a*.55,7,true);}
      else cell(g,'bolt',f,z.x0,z.y0,Math.atan2(dy,dx),size,.7,d/len,SHEETS.bolt.ox);} // 가늘고 짧게: 적 광선으로 오인되지 않게(심사 1차)
  }
  /* ── 저속 간이 필살(사용자 11-17). 기억사수=인과의 역전: 적을 쫓는 먹빛 번개 선이 튀며 이어진다. 윤서하=시간차 공격: 시계가 돌고 잠시 뒤 굵은 시간검이 적을 쫓는다.
   *  피해는 엔진(s.skillFx 선분, s.fsSwords 검)이 정하고, 여기서는 그리기만 한다. 탄을 가리지 않게 가늘게, 0.3초 안에 사라진다. ── */
  var skillBolts=[],lastSkillLabel=-9;
  function takeSkillFx(s,t){
    var z=s.skillFx;if(!z||!z.length)return;
    for(var i=0;i+4<z.length;i+=5){if(z[i+4]<0){if(pops.length<30)pops.push({x:z[i+2],y:z[i+3],t0:t,size:46,hero:heroId(s)});}else if(skillBolts.length<24)skillBolts.push({x0:z[i],y0:z[i+1],x1:z[i+2],y1:z[i+3],hop:z[i+4],t0:t+z[i+4]*.06,seed:(z[i]*7+z[i+3]*3)|0});}
    z.length=0;
  }
  function jag(g,x0,y0,x1,y1,seed,w){
    var dx=x1-x0,dy=y1-y0,d=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/d,ny=dx/d,n=Math.max(3,Math.round(d/22)),i;
    g.beginPath();g.moveTo(x0,y0);for(i=1;i<n;i++){var u=i/n,o=(((seed+i*37)%11)-5)*w*.55;g.lineTo(x0+dx*u+nx*o,y0+dy*u+ny*o);}g.lineTo(x1,y1);g.stroke();
  }
  function drawBolts(g,t){
    for(var i=skillBolts.length-1;i>=0;i--){var b=skillBolts[i],age=t-b.t0;if(age>.32){skillBolts.splice(i,1);continue;}if(age<0)continue;
      var rdx=b.x1-b.x0,rdy=b.y1-b.y0;if(boltBeam(g,b.x0,b.y0,Math.atan2(rdy,rdx),Math.sqrt(rdx*rdx+rdy*rdy),5.5-b.hop*.6,.85,age/.32,t,1))continue;
      var a=1-age/.32;g.save();g.lineCap='round';g.globalAlpha=a*.8;g.strokeStyle=inkRed?RED_DARK:inkOn()?'#262322':'#dff8ff';g.lineWidth=2.6-b.hop*.25;jag(g,b.x0,b.y0,b.x1,b.y1,b.seed,9);
      g.globalAlpha=a*.55;g.strokeStyle=inkRed?RED_LIGHT:inkOn()?'#7c7872':'#ffffff';g.lineWidth=1;jag(g,b.x0,b.y0,b.x1,b.y1,b.seed+5,9);g.restore();}
  }
  function drawSwords(g,s,t){
    var sw=s.fsSwords;if(!sw||!sw.length)return;
    for(var i=0;i<sw.length;i++){var w=sw[i],delay=global.HapilArcade&&global.HapilArcade.SWORD_DELAY||20;
      if(w.age<delay){var u=w.age/delay;clockwork(g,s.player.x+(w.offset||0),s.player.y-30,16+u*10,-t*9,.7*(1-u*.25),8,true);continue;}
      var back=Math.max(0,Math.min(1,(w.age-delay)/4));timeNeedle(g,w.x,w.y,w.ang+Math.PI/2,46,.92*back,7);
      for(var k=1;k<=3;k++)timeNeedle(g,w.x-Math.cos(w.ang)*k*11,w.y-Math.sin(w.ang)*k*11,w.ang+Math.PI/2,40,.22/k*back,5);}
  }
  function drawSkill(g,s,t){takeSkillFx(s,t);if(!skillBolts.length&&!(s.fsSwords&&s.fsSwords.length))return;raw(1);g.save();drawBolts(g,t);drawSwords(g,s,t);g.restore();raw(-1);}
  function drawPops(g,t){
    for(var i=pops.length-1;i>=0;i--){var p=pops[i],f=(t-p.t0)*SHEETS.shatter.fps;if(f<0)continue;if(f>=SHEETS.shatter.frames){pops.splice(i,1);continue;}if(isSeoha(p.hero))clockwork(g,p.x,p.y,p.size*(.14+.09*f/SHEETS.shatter.frames),(p.rot||0)+f*.13,(1-f/SHEETS.shatter.frames)*.62,7,true);else{var PK=kit();if(PK&&p.size>=66)splash(g,PK,p.x,p.y,p.size*.6,f/SHEETS.shatter.frames,p.rot||0,.3*(1-.6*giveWay));else cell(g,'shatter',f,p.x,p.y,p.rot||0,p.size,.8);}} // 전장에 흩는 큰 튐은 담묵, 맞은 자리의 작은 튐만 인주
  }

  /* ── 필살기 7단계. 단계가 오를수록 겹이 늘어난다(앞 단계 연출은 모두 포함):
   *  1 기억 섬광: 영웅 앞 궁극 폭발 한 번 · 2 기억 파편: 화면 위쪽 결정 파편 터짐 · 3 잔상 폭우: 아래에서 위로 결정탄 소나기
   *  4 회상 뇌격: 과녁(보스·몹)마다 번개 · 5 망각의 붕괴: 보스(또는 화면 가운데)에 큰 폭발 + 화면 먹물 번짐
   *  6 기억 범람: 화면을 가로지르는 연쇄 폭발 + 과녁마다 파편 · 7 기억 해방: 큰 붓글씨 '憶'(기억할 억)과 화면을 덮는 폭발 ── */
  var EARLY_BURST=230,EARLY_SIDE=180,EARLY_WASH=.75,EARLY_PULSE=140,EARLY_AFTER=.85;
  function bomb(b,t,W,H,s){
    if(!b)return;
    var duo=!!b.union;
    if(duo||isSeoha(b.hero||heroId(s))){timeBomb(b,s,t,W,H);if(!duo)return;}
    var offset=duo?unionOffset():0,lv=b.level,cx=b.x+offset,cy=Math.max(120,b.y-90),i,tg=b.targets||[],main=tg.length?[tg[0],tg[1]]:[W/2,H*.32];
    bombs.push({lv:lv,t0:t,tick:s&&s.tick,name:b.name,x:cx,y:b.y,offset:offset,targets:tg.slice(0,24),hits:[],duo:duo,auto:!!b.auto});
    bombs[bombs.length-1].bursts=[{x:cx,y:cy,t0:t,size:Math.max(EARLY_BURST,150+lv*22)}]; // 사용자 11-19 "영웅들 초반에도 필살기 이펙트를 강화해서 필살기 같아보이게": 1단계부터 큰 폭발
    var B=bombs[bombs.length-1].bursts;
    for(i=0;i<(duo?2:3+(lv>>1));i++)pops.push({x:40+((i*97+lv*31)%(W-80)),y:70+((i*53)%Math.round(H*.45)),t0:t+.08+i*.05,size:70+lv*10,rot:i});
    {B.rain=[];for(i=0;i<(duo?8:12+lv*2);i++)B.rain.push({x:12+((i*61)%(W-24)),d:(i*37%17)/17*.5+(lv<5?EARLY_AFTER:0),v:.9+(i%5)*.12});}
    if(lv>=4)for(i=0;i+1<tg.length&&i<16;i+=2)zaps.push({x0:cx,y0:b.y-20,x1:tg[i],y1:tg[i+1],lv:lv,t0:t+.12+i*.02});
    if(lv<6)for(i=0;i<2;i++)B.push({x:W*(.25+.5*i),y:H*(.24+.06*i),t0:t+.22+i*.14,size:EARLY_SIDE+lv*8}); // 낮은 단계도 화면 위쪽 양옆이 함께 터진다(6단계부터는 연쇄 폭발 셋이 대신)
    if(lv<5){B.push({x:main[0],y:main[1],t0:t+EARLY_AFTER,size:250+lv*12});for(i=0;i<2;i++)B.push({x:W*(.22+.56*i),y:H*(.2+.08*i),t0:t+EARLY_AFTER+.12+i*.1,size:200+lv*8});for(i=0;i<5+lv;i++)pops.push({x:30+((i*113+lv*17)%(W-60)),y:80+((i*67)%Math.round(H*.4)),t0:t+EARLY_AFTER+.05+i*.06,size:80+lv*8,rot:i});} // 낮은 단계 필살은 폭발이 컷씬(0.95초)에 가려 끝나 버렸다: 컷씬이 걷힐 즈음 한 번 더 크게 터진다
    if(lv>=5)B.push({x:main[0],y:main[1],t0:t+.35,size:260+lv*30});
    if(lv>=6){for(i=0;i<3;i++)B.push({x:W*(.2+.3*i),y:H*(.22+.14*((i+1)%2)),t0:t+.55+i*.15,size:200+lv*16});for(i=0;i+1<tg.length&&i<24;i+=2)pops.push({x:tg[i],y:tg[i+1],t0:t+.4,size:90});}
    if(lv>=7)B.push({x:W/2,y:H*.42,t0:t+1.05,size:240}); // 7단계는 큰 덩어리 대신 憶 획이 그어지는 박자(심사 1차: 5단계와 구분)
    quake=8+lv*1.6;
    if(b.auto){autoWord(b,t,lv);return;}
    if(duo&&ready('cutin')&&ready(cutinKey('seoha-b')))cut={t0:t,lv:lv,name:b.name,auto:!!b.auto,hero:'seoha-b',union:true,at:cutAt(s,H),label:unionText('unionName','윤서하 · 기억사수')};
    else if(!duo&&ready('cutin'))cut={t0:t,lv:lv,name:b.name,auto:!!b.auto,at:cutAt(s,H),flip:cutFlip(s,b)};else texts.push({text:b.name.split(' · ').map(function(name){return localText(name);}).join(' · '),sub:localText('필살 Lv.{n}',{n:lv}),t0:t,x:b.x,y:b.y-70,big:true});
  }
  /* 자동 필살(피격 직전)은 띠를 펴지 않는다(12-31 심사): 실수한 순간이 가장 큰 연출이 되고, 띠가 피할 탄과 보스를 가렸다. 영웅 머리 위 짧은 글로만 알린다 */
  function autoWord(b,t,lv){texts.push({text:localText('자동 필살 Lv.{n}',{n:lv}),t0:t,x:b.x,y:b.y,follow:true});}
  function timeBomb(b,s,t,W,H){
    var lv=b.level,targets=b.targets||[],x=targets.length>=2?targets[0]:W/2,y=targets.length>=2?targets[1]:H*.32;
    bombs.push({hero:b.hero||heroId(s),lv:lv,t0:t,tick:s&&s.tick,x:Math.max(35,Math.min(W-35,x)),y:Math.max(75,Math.min(380,y)),px:b.x,py:b.y,kicks:[],strikes:[],name:b.name||heroBombName(s,lv),duo:!!b.union,auto:!!b.auto});
    if(b.union)return;
    quake=7+lv*1.4;
    if(b.auto){autoWord(b,t,lv);return;}
    if(ready(cutinKey(heroId(s))))cut={t0:t,lv:lv,name:b.name||heroBombName(s,lv),auto:!!b.auto,hero:heroId(s),at:cutAt(s,H),flip:cutFlip(s,b),label:heroProfile(s).name};
    else texts.push({text:b.name||heroBombName(s,lv),sub:localText(heroProfile(s).name)+' · '+localText('필살 Lv.{n}',{n:lv}),t0:t,x:b.x,y:b.y-70,big:true});
  }
  /* ── 윤서하 필살 '시계 폭풍'(사용자 11-20 "시계들이 맵안에서 막 돌아가는게 몇초간 지속 맵전역에 피해 입히는 이펙트까지"):
   *  화면 곳곳에 수묵 시계가 피어나 바늘이 미친 듯 돌고(잔상 셋), 화면 가운데 축의 큰 시곗바늘이 전장 전체를 쓸고 지나간다.
   *  피해 박자(bombPulse 7번)마다 모든 시계가 한 칸 튀고 과녁마다 바늘 셋이 꽂히며 화면이 한 번 먹빛으로 숨 쉰다. 약 3초.
   *  단계: 시계 수 7+2·lv, 2단계부터 시곗바늘 비, 3단계부터 큰 시계 바깥 톱니, 4단계부터 반대로 도는 둘째 큰 바늘, 5단계부터 큰 시계 둘, 6단계는 끝에 시계마다 바늘이 튀어 흩어짐, 7단계는 전장을 두른 큰 시각 눈금과 셋째 바늘. 색은 시간 두 색(먹·놋)만, 닫힌 고리 없음 */
  var STORM_LIFE=2.45,SWEEP_START=.3,SWEEP_TURN=1.3; // 무적(BOMB_TICKS 2.5초)이 풀리기 전에 걷힌다(심사 1차). 큰 바늘은 마지막 피해 박자(STRIKE_AT)에 열두 시에서 멈춘다
  function hash01(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
  /* 필살 마무리 한 방(12-24 1차 심사 "필살기가 옅어지기만 하고 끝난다"): 마지막 피해 박자(엔진 96틱 = 1.6초)에 전장을 가르는 한 획이 떨어지고 먹이 튄다.
   *  서하는 세 바늘이 열두 시에 모여 멈추는 순간 비스듬한 한 획, 기억사수는 과녁을 꿰뚫는 굵은 한 획. 적 탄 아래 층이라 새로 나온 탄은 가리지 않는다 */
  var STRIKE_AT=1.6,STRIKE_LIFE=.66,GATHER=.17,LAST_PULSE=7,REACH=.05; // REACH: 붓이 과녁에 닿기까지. 마지막 박자보다 이만큼 먼저 떠나야 닿는 순간과 멈춤이 같은 프레임이다
  /* 필살 연출의 시계(12-25): 마지막 피해 박자가 오기 전까지는 판의 틱을 따른다. 박자마다 시간이 잠깐 느려지므로 실제 시간으로 재면 마지막 한 획이 멈춤·진동보다 0.4초 먼저 떨어졌다.
   *  마지막 박자부터는 실제 시간으로 간다: 판이 멈춘 바로 그 순간에 획이 그어진다. 틱을 모르는 그림판(미리보기)은 예전처럼 실제 시간 */
  function bombAge(o,s,t){
    if(typeof o.struck==='number')return STRIKE_AT+Math.max(0,t-o.struck);
    return s&&typeof s.tick==='number'&&typeof o.tick==='number'?Math.max(0,(s.tick-o.tick)/60):t-o.t0;
  }
  function bigCut(g,x,y,ang,len,w,head,tail,tone,seed,o){ // (x,y)에서 ang 쪽으로 긋는 붓 한 획. head(0~1)까지 그어지고 tail 부터 마른다. 가닥마다 시작·끝·굵기가 달라 끝이 갈라진다
    var n=30,steps=14,ts=o&&o.from||.34,te=o&&o.to||.62,grow=o&&o.grow||0,i,j,k,v,a,b,t,p,q,th,c,m=Math.abs;if(!(head>0)||tail>=1)return;
    var ra=ts>.1?1:.2,rb=te>.1?1:.15;g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=tone;
    for(i=0;i<n;i++){
      // 붓털은 서너 가닥씩 뭉쳐 움직인다: 끝자리는 뭉치(j)가 정하고 가닥은 조금만 어긋난다(고르게 벌어지면 빗살로 보인다)
      j=Math.floor(i/3.2);v=(i+.5+(rnd(seed+i*2.3)-.5)*1.5)/n*2-1;a=Math.max((.01+.1*(.7*rnd(seed+j*1.7)+.3*rnd(seed+i*1.3))*(.3+m(v)))*ra,tail*(.7+.45*rnd(seed+j*5.3)+.15*rnd(seed+i)));
      b=Math.min(head*(1-.05*rnd(seed+i)),1-(.03+(.42*rnd(seed+j*3.1)+.1*rnd(seed+i*3.7))*(.25+m(v)))*rb);if(b-a<.02)continue;
      th=w/n*(.45+2.1*Math.pow(rnd(seed+i*11),1.6));g.beginPath();
      for(k=0;k<=steps;k++){t=a+(b-a)*k/steps;p=Math.min(1,Math.pow(t/ts,.55))*Math.min(1,Math.pow((1-t)/te,.6));q=Math.min(1,(k+.15)/2,(steps-k+.1)/5)*(th*.5+grow);c=v*w*.5*p+Math.sin(t*9+i*1.9)*w*.012;farEdge[k*2]=t*len;farEdge[k*2+1]=c+q;if(k)g.lineTo(t*len,c-q);else g.moveTo(t*len,c-q);}
      fillBoltPath(g,steps);
    }
    if(!grow&&inkOn()){ // 갈필: 마른 붓이 남긴 흰 결. 끝으로 갈수록 많다
      g.fillStyle='#efe6d0';for(i=0;i<16;i++){v=rnd(seed+i*7.3)*1.7-.85;a=Math.max(tail,.16+.62*Math.pow(rnd(seed+i*2.9),.7));b=Math.min(head,a+.08+.26*rnd(seed+i*4.7));if(b-a<.03)continue;p=Math.min(1,Math.pow(a/ts,.55))*Math.min(1,Math.pow((1-Math.min(.98,b))/te,.6));c=v*w*.5*p;q=.5+1.1*rnd(seed+i*9.1);
        g.beginPath();g.moveTo(a*len,c);g.lineTo((a+(b-a)*.4)*len,c-q);g.lineTo(b*len,c+q*.3);g.lineTo((a+(b-a)*.5)*len,c+q);g.closePath();g.fill();}}
    g.restore();
  }
  /* 필살기 동안 영웅의 몸짓(12-31 4차 심사: 큰 획은 날아가는데 영웅은 서 있기만 했다). 그림판의 기운 칸과 기울기·눌림만으로 만든다. 판정점은 움직이지 않는다.
     서하: 박자마다 몸을 좌우로 틀고, 마지막에는 시침을 뒤로 당겼다가 휘두르고 멈췄다 돌아온다. 기억사수: 무릎을 굽혀 버티고, 쏠 때마다 밀리고, 마지막 한 발에 크게 밀려난다.
     u: 마지막 한 획이 꽂힌 때부터의 시간(그 전은 음수), kick: 마지막 박자 뒤 시간. 앱은 보스를 벨 때도 같은 몸짓을 쓴다 */
  var POSE={rot:0,dx:0,dy:0,sx:1,sy:1,lean:0,arc:0};
  function poseAt(seoha,u,kick,n){
    var o=POSE,e,r;o.rot=o.dx=o.dy=o.lean=o.arc=o.arm=0;o.sx=o.sy=1;
    function mix(a,b,k){return a+(b-a)*k;}
    if(u<-.32||u===null){if(kick<.24){e=Math.pow(1-kick/.24,2);if(seoha){o.lean=n%2?1:-1;o.rot=o.lean*.15*e;o.dy=-4*e;o.arm=(n%2?-2.5:-1.5)*e;if(e<.12)o.lean=0;}else{o.dy=6*e;o.sy=1-.06*e;o.sx=1+.04*e;}}return o;}
    if(u<-.05){e=(u+.32)/.27;e=e*e*(3-2*e);if(seoha){o.rot=-.27*e;o.dx=-4*e;o.dy=6*e;o.sy=1-.06*e;o.arm=1.05*e;o.lean=e>.25?-1:0;}else{o.dy=8*e;o.sy=1-.13*e;o.sx=1+.09*e;}return o;}
    if(u<.2){e=Math.min(1,(u+.05)/.11);e=1-Math.pow(1-e,3);if(seoha){o.rot=mix(-.27,.34,e);o.dx=mix(-4,5,e);o.dy=mix(6,-11,e);o.sy=mix(.94,1.05,e);o.arm=mix(1.05,-2.85,e);o.lean=e>.4?1:-1;o.arc=u;}else{o.dy=mix(8,17,e);o.sy=mix(.87,.93,e);o.sx=mix(1.09,1.04,e);o.rot=-.07*e;o.arc=u;}return o;}
    r=(u-.2)/.42;if(seoha&&u<.95){e=(u-.2)/.75;o.arm=-2.85*(1-e*e*(3-2*e));}if(r<1){e=Math.pow(1-r,2)*Math.cos(r*4.2);if(seoha){o.rot=.34*e;o.dx=5*e;o.dy=-11*e;o.lean=r<.3?1:0;}else{o.dy=17*e;o.sy=1-.07*e;o.rot=-.07*e;}}
    return o;
  }
  function poseBeat(s,t){ // 지금 펼친 필살의 박자 {u, kick, n}. 없으면 null
    for(var i=bombs.length-1;i>=0;i--){var b=bombs[i],l=b.kicks&&b.kicks.length?b.kicks:null,h=!l&&b.hits&&b.hits.length?b.hits:null,age=bombAge(b,s,t);if(age<0||age>STORM_LIFE)continue;return {u:age-STRIKE_AT,kick:Math.max(0,t-(l?l[l.length-1]:h?h[h.length-1].t:-9)),n:l?l.length:h?h.length:0};}
    return null;
  }
  function strikeFade(u){var hold=.34-.14*giveWay;return u<hold?1:Math.max(0,1-(u-hold)/(.3-.12*giveWay));} // 예고가 떠 있으면 마지막 획의 마른 여운이 더 빨리 걷힌다
  function strikeHead(u){return u>=0?1:Math.max(.05,1+u/REACH*.8);}
  /* 겨눈 자리: 보스가 있으면 보스, 없으면 마지막으로 맞은 적. 떠난 뒤에는 바꾸지 않는다. 얼굴이 아니라 가슴 아래를 지난다(1-2 14차 심사 구도) */
  function strikeAim(o,s,x,y){if(!o.aim){var b=s&&s.boss;o.aim=b&&b.present&&!(b.hp<=0)?[b.x,b.y+(b.mid?8:20)]:[x,y];}return o.aim;}
  var strikeAtNow=null; // 마지막 한 획이 꽂힌 자리와 그 뒤 지난 시간 {x,y,u}. 앱의 절정 한 컷(drawClimax)이 읽는다
  var strikeShown=0; // 이번 프레임에 그린 마지막 한 획의 짙기(0~1). 앱이 보스 잔상을 그만큼 물린다
  var strikeLater=null; // 마지막 한 획은 레이저 묶음의 옅기 상한(STORM_CAP) 밖에서 온전한 먹으로 그린다
  function inkLater(g,go){if(strikeLater)strikeLater.push(go);else go(g);}
  function finishKit(){var K=kit();return K&&K.finishReady&&K.finishReady()&&inkOn()?K:null;}
  /* 줄기의 밑동: 손끝에서 먹이 터져 나온 자리를 얹는다. 획의 끝이 곧게 잘린 채 영웅 머리 위에 떠 있었다(1-2 26차 심사 VFX) */
  function strikeRoot(c,K,x,y,ang,fat,u,cold){
    var o=Math.min(1,Math.max(.25,(u+.08)/.1)),dry=Math.max(0,(u-.2)/.26),tone=inkRed&&!cold?RED_INK:null,z=Math.min(1.5,fat);
    K.splash(c,x+Math.cos(ang)*6,y+Math.sin(ang)*6,104*z*(.6+.4*o),{rot:ang+Math.PI/2,dry:dry,tone:tone,alpha:.95});K.clump(c,x+Math.cos(ang)*4,y+Math.sin(ang)*4,54*z*(.7+.3*o),{rot:2.1,dry:dry,tone:tone});
  }
  function strikeInk(g,name,x0,y0,x1,y1,fat,u){ // 구운 붓 획이 있으면 그것으로: 단숨에 그어지고, 한 번 뒤집혀 번쩍이고(번개), 갈라지며 마른다
    var K=finishKit(),bolt=name==='bolt',flash=bolt&&u>.075&&u<.125;if(!K)return false;
    if(u<=0||!strikeCut.on){strikeCut.on=true;strikeCut.cold=giveWay>.28;}if(u>=STRIKE_LIFE-.04)strikeCut.on=false; // 적의 붉은 예고가 떠 있을 때 긋는 마지막 획은 먹빛이다: 같은 붉은색이 예고를 덮어 어디가 맞을 자리인지 안 읽혔다(1-2 22차 심사 UX). 맞은 자리만 인주로 튄다
    var cold=strikeCut.cold;
    inkLater(g,function(c){c.save();c.globalAlpha=strikeFade(u)*(1-(cold?.3:.42)*giveWay);K.finish(c,name,x0,y0,x1,y1,{head:strikeHead(u),dry:(u-.17)/.24,fat:fat*(u<0?.86:u<.06?1.14-u*2.3:1-Math.max(0,u-.2)*.4),flip:flash,gray:!inkRed||cold,blood:inkRed&&!cold});if(bolt)strikeRoot(c,K,x0,y0,Math.atan2(y1-y0,x1-x0),fat,u,cold);c.restore();});return true;
  }
  /* 맞은 자리(12-25 심사 "번개가 보스를 맞힌 느낌이 없다"): 번개는 과녁에서 먹 불꽃이 터지고 속에 인주가 한 번 비친다. 시침 베기는 획이 나간 쪽으로 먹이 뿜는다 */
  function strikeHit(g,x,y,ang,u,size,cutting,after){ // after: 둘째 획. 절정의 한 컷(바탕이 비는 순간)은 첫 획만 갖는다
    if(u>=0&&!after)strikeAtNow={x:x,y:y,u:u,cut:!!cutting};
    var K=finishKit();if(!K||u<.02)return;var k=u-.02,e=1-Math.pow(1-Math.min(1,k/.13),3),dry=Math.max(0,(k-.12)/.26);
    inkLater(g,function(c){c.save();c.globalAlpha=strikeFade(u);
      if(cutting){K.splash(c,x,y,size*(.46+.56*e+.2*k),{rot:ang+Math.PI/2,dry:dry,tone:inkRed?RED_INK:null});K.splash(c,x,y,size*(.32+.36*e+.2*k),{rot:ang-Math.PI/2+.35,flip:true,dry:dry,tone:inkRed?RED_INK:null});}
      else{K.bloom(c,x,y,size*(.38+.5*e+.22*k),{rot:ang*3+1,dry:dry,tone:inkRed?RED_INK:null});if(k<.2)K.bloom(c,x,y,size*(.24+.26*e),{rot:ang*3+2.2,tone:inkRed?'#f6dcc6':null,alpha:1-k/.2,flip:true});}
      c.restore();});
  }
  function strikeGather(g,x,y,k,size){ // 쏘기 직전: 먹이 총구로 빨려 들며 짙어진다
    var K=kit();if(K)inkLater(g,function(c){c.save();c.globalAlpha=1;K.put(c,'burst',x,y,size*(1.2-.92*k*k),{rot:k*2.4,alpha:.2+.75*k,tone:kitTone(false)});c.restore();});
  }
  function strikeCut(g,x,y,ang,len,w,u,seed){strikeShow(u); // 흰 금이 먼저 지나가고, 먹이 따라 그어지고, 꼬리부터 마른다. 획은 인주색 예고 띠와 헷갈리지 않게 농묵으로
    if(strikeInk(g,'slash',x,y,x+Math.cos(ang)*len,y+Math.sin(ang)*len,w/82,u))return;
    var tail=Math.max(0,(u-.2)/.44),a=strikeFade(u);
    if(inkOn()){g.globalAlpha=.9*a;bigCut(g,x,y,ang,len,w,Math.min(1,u/.04),tail,'#fbf6e8',seed,{grow:2.4});}
    g.globalAlpha=a;bigCut(g,x,y,ang,len,w,Math.min(1,u/.075),tail,'#1c1816',seed);
  }
  /* 큰 먹 번개: 먹 그림 시트(time)의 번개를 외곽선으로 딴 것(천분율, x 는 굵은 머리 0 에서 뾰족한 끝 1000, y 는 옆). 화면을 가로지르게 키워도 붓 가장자리가 뭉개지지 않는다 */
  var BOLT_PTS=[-14,-89,-4,-79,-9,-70,-1,-66,12,-50,12,-47,4,-45,2,-38,8,-28,5,-24,12,-9,9,-4,12,10,29,24,26,31,14,33,20,37,12,42,15,52,10,60,11,88,25,94,40,107,66,108,72,118,84,115,86,121,96,125,100,123,89,118,92,116,166,132,174,124,271,136,281,127,269,119,250,113,253,106,247,102,250,100,306,111,323,119,468,139,469,135,444,124,425,104,414,84,424,84,422,79,397,50,395,40,379,19,380,14,390,15,424,26,453,29,486,40,509,58,538,92,546,126,551,131,621,174,632,213,642,229,671,248,688,253,704,266,693,248,671,237,649,214,649,192,644,182,699,188,713,186,737,174,751,174,803,192,805,191,802,185,780,171,743,162,699,177,634,158,620,143,601,135,567,111,565,86,529,43,576,52,586,46,599,57,625,58,645,65,707,75,716,72,719,64,698,29,694,3,863,21,870,18,860,10,855,-7,936,8,1001,2,833,-32,825,-29,826,-12,818,-11,682,-57,669,-51,637,-62,627,-59,639,-3,645,6,643,14,517,-24,458,-37,434,-46,455,-46,435,-57,344,-88,335,-84,293,-97,280,-104,279,-116,284,-130,302,-150,331,-154,355,-167,370,-197,382,-205,376,-214,387,-230,386,-237,360,-217,342,-180,331,-173,297,-171,276,-154,272,-154,250,-181,217,-193,208,-207,206,-220,203,-220,202,-202,197,-200,200,-190,211,-180,240,-164,259,-136,256,-111,242,-111,240,-108,262,-65,275,-50,274,-40,286,-31,301,10,195,-26,134,-40,-12,-93],BOLT_GRAIN=[[0.015,-0.004,0.415,0.071,0.075,0.052],[0.366,-0.037,0.702,0.035,0.045,0.032],[0.657,-0.031,0.853,-0.008,0.03,0.02]];
  function strikeShow(u){strikeShown=Math.max(strikeShown,u<0?.6:strikeFade(u));}
  function strikeBolt(g,x,y,tx,ty,w,u,seed){strikeShow(u); // 손끝에서 뻗어 과녁을 덮치고, 한 번 뒤집혀 번쩍인 뒤 가늘어지며 꺼진다
    var ax=tx-x,ay=ty-y,far=Math.hypot(ax,ay)||1,out=Math.max(360,far/.663); // 번개 그림은 시작에서 3분의 2 자리가 가장 굵다: 그 자리가 과녁에 놓이고, 뚫고 나간 끝은 가늘게 빠진다
    if(strikeInk(g,'bolt',x,y,x+ax/far*out,y+ay/far*out,w/280,u))return;
    var L=Math.hypot(tx-x,ty-y)*1.24+60,a=strikeFade(u),head=Math.min(1,.2+u/.06),thin=u<.2?1:Math.max(.12,1-(u-.2)/.42),side=u>.055&&u<.115?-1:1,i,k,t,q,B,c,wide=w*thin*side,z=BOLT_PTS;
    g.save();g.translate(x,y);g.rotate(Math.atan2(ty-y,tx-x));g.scale(L*head,wide);g.beginPath();
    for(i=0;i<z.length;i+=2)if(i)g.lineTo(1-z[i]/1000,z[i+1]/1000);else g.moveTo(1-z[i]/1000,z[i+1]/1000);g.closePath();
    g.save();g.scale(1/(L*head),1/wide);g.lineJoin='round';if(inkOn()){g.globalAlpha=.92*a;g.strokeStyle='#fbf6e8';g.lineWidth=5.5;g.stroke();}g.restore();
    g.globalAlpha=a;g.fillStyle='#1c1816';g.fill();
    if(inkOn()){g.fillStyle='#efe6d0';g.globalAlpha=a*.85;for(k=0;k<3;k++){B=BOLT_GRAIN[k];for(i=0;i<8-k*2;i++){t=.06+.72*rnd(seed+k*7+i*3.1);q=Math.min(.97,t+.08+.2*rnd(seed+i*5.9+k));c=rnd(seed+k*3+i*1.9)*1.5-.75; // 갈필: 먹이 마른 자리로 비치는 흰 결
      var x0=1-(B[0]+(B[2]-B[0])*t),y0=B[1]+(B[3]-B[1])*t+c*(B[4]+(B[5]-B[4])*t),x1=1-(B[0]+(B[2]-B[0])*q),y1=B[1]+(B[3]-B[1])*q+c*(B[4]+(B[5]-B[4])*q),h=(.6+1.3*rnd(seed+i*9.1+k))/w;
      g.beginPath();g.moveTo(x0,y0);g.lineTo(x0*.6+x1*.4,y0*.6+y1*.4-h);g.lineTo(x1,y1);g.lineTo(x0*.5+x1*.5,y0*.5+y1*.5+h);g.closePath();g.fill();}}}
    g.restore();
  }
  function burstOut(g,K,x,y,u,size,lv,tone,seed,part){ // 맞은 자리: 먹 구름이 터지고 조각이 밖으로 날아간다. 방울 튐은 쓰지 않는다(적의 먹 방울 탄과 헷갈린다)
    var out=1-Math.pow(1-Math.min(1,u/.34),3),a=u<.16?1:Math.max(0,1-(u-.16)/.48),k,n=9+lv,q,r;
    for(k=0;k<4;k++){q=seed+k*1.62;r=size*.26*out;K.put(g,'smoke',x+Math.cos(q)*r,y+Math.sin(q)*r,size*(.34+.42*out),{mid:true,rot:q*2+u*1.4*(k%2?1:-1),flip:!!(k%2),alpha:a*.6});}
    for(k=0;k<n;k++){q=TAU*(k+.7*rnd(seed+k))/n;r=size*(.16+(.6+.55*rnd(seed+k*3))*out);
      if(k%2)K.put(g,'shard'+k%5,x+Math.cos(q)*r,y+Math.sin(q)*r+110*u*u,14+13*rnd(seed+k*7)+lv,{mid:true,rot:q+u*9*(k%4>1?1:-1),alpha:a,tone:tone});
      else K.put(g,part,x+Math.cos(q)*r,y+Math.sin(q)*r,(part==='bolt'?58:40)+lv*3+16*rnd(seed+k*5),{mid:true,rot:q+Math.PI/2,flip:!!(k%4),alpha:a,tone:tone});}
  }
  function stormClocks(o,W,H){
    var lv=o.lv,n=(o.duo?2:3)+Math.ceil(lv*(o.duo?.3:.42)),list=[],i,k,px=o.px,py=o.py,bx=o.bossAt?o.bossAt[0]:-999,by=o.bossAt?o.bossAt[1]:-999; // 큰 것 하나가 주인공이고 나머지는 작고 옅다(12-31 심사: 같은 농도의 시계 열몇 개가 뿌옇게 쌓였다). 보스 몸 앞에는 세우지 않는다
    for(i=0;i<n;i++){var x,y,tries=0;do{k=i*7.31+tries*3.7+lv;x=18+hash01(k)*(W-36);y=40+hash01(k+.5)*(H*.84-40);tries++;}while(tries<14&&(Math.abs(x-px)<70&&Math.abs(y-py)<90||Math.abs(x-bx)<86&&Math.abs(y-by)<92||list.some(function(c){return Math.abs(c.x-x)<44&&Math.abs(c.y-y)<44;})));
      list.push({x:x,y:y,r:(i<1?52+lv*4:i<3?24+lv*1.5:14+hash01(k+.9)*9+lv),dim:i<1?1:i<3?.62:.44,born:.18+i*(.42/n),dir:i%2?1:-1,ph:hash01(k+.3)*TAU,sp:7+hash01(k+.7)*5+lv*.8});}
    return list;
  }
  function clockFace(g,c,age,kick,fade,lv){
    var a0=age-c.born;if(a0<0)return;var grow=Math.min(1,a0/.22),pop=1-Math.pow(1-grow,3),end=age>STORM_LIFE-.5?(age-(STORM_LIFE-.5))/.5:0;
    var r=c.r*(.35+.65*pop)*(1+.16*kick+.25*end),al=fade*(1-end)*Math.min(1,a0/.12),spin=c.dir*(a0*c.sp+a0*a0*1.6)+c.ph+kick*.55*c.dir,i;
    g.save();g.translate(c.x,c.y);
    g.globalAlpha=al*.2;g.fillStyle=timeAttackColor(false);g.beginPath();g.arc(0,0,r*.92,0,TAU);g.fill(); // 옅은 먹 시계판(채움만, 테두리 고리 없음)
    g.globalAlpha=al;g.strokeStyle=timeAttackColor(true);g.lineCap='round';g.lineWidth=1.4+r*.045;g.beginPath(); // 열두 시각 눈금: 떨어진 짧은 획
    for(i=0;i<12;i++){var u=TAU*i/12+spin*.08,q=i%3===0?.68:.8;g.moveTo(Math.cos(u)*r*q,Math.sin(u)*r*q);g.lineTo(Math.cos(u)*r*.94,Math.sin(u)*r*.94);}g.stroke();
    g.strokeStyle=timeAttackColor(false);for(i=3;i>=0;i--){var back=i*.16*c.dir,mm=spin-back,hh=spin*.25-back*.25;g.globalAlpha=al*(i?.28/i:.95);g.lineWidth=(i?1.6:2.8)+r*.045; // 바늘 둘과 지나간 자리 잔상 셋
      g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(mm)*r*.86,Math.sin(mm)*r*.86);g.moveTo(0,0);g.lineTo(Math.cos(hh)*r*.52,Math.sin(hh)*r*.52);g.stroke();}
    g.globalAlpha=al;g.fillStyle=timeAttackColor(true);g.beginPath();g.arc(0,0,1.6+r*.05,0,TAU);g.fill();
    g.restore();
    if(lv>=3&&r>22)clockwork(g,c.x,c.y,r*1.12,-spin*.3,al*.5,10+lv,true); // 3단계부터 큰 시계는 톱니가 바깥에서 거꾸로 돈다
  }
  function bigHand(g,cx,cy,ang,len,width,alpha,trail){
    g.save();g.translate(cx,cy);g.fillStyle=timeAttackColor(false);
    if(trail>0){g.globalAlpha=alpha*.11;g.beginPath();g.moveTo(0,0);g.arc(0,0,len,ang-trail,ang,false);g.closePath();g.fill();g.globalAlpha=alpha*.07;g.beginPath();g.moveTo(0,0);g.arc(0,0,len,ang-trail*1.9,ang-trail,false);g.closePath();g.fill();} // 쓸고 지나간 부채꼴 먹 자국
    g.rotate(ang);g.globalAlpha=Math.min(1,alpha*1.5);g.beginPath();g.moveTo(-len*.08,0);g.lineTo(0,-width);g.lineTo(len*.97,-width*.18);g.lineTo(len,0);g.lineTo(len*.97,width*.18);g.lineTo(0,width);g.closePath();g.fill(); // 끝이 가는 큰 시곗바늘
    g.fillStyle=timeAttackColor(true);g.globalAlpha=alpha*.9;g.beginPath();g.moveTo(len*.18,-width*.55);g.lineTo(len*.26,0);g.lineTo(len*.18,width*.55);g.lineTo(len*.1,0);g.closePath();g.fill();g.restore();
  }
  /* 시계 폭풍의 원화판(12-24): 새긴 시계가 전장 곳곳에서 돌고, 큰 바늘이 갈필 자국을 끌며 전장을 쓴다. 박자·자리·단계는 아래 선 그림판과 같다.
   *  앱이 적 탄 아래 층에 그린다(drawUnder) */
  function trailOf(g,cx,cy,len,a0,a1,alpha,seed){alpha*=1-.85*giveWay; // 큰 바늘이 지나간 자리: 바늘 길이를 따라 성기게 끌린 마른 붓털. 가닥마다 길이·굵기가 다르고 꼬리로 갈수록 가늘다
    var span=a1-a0,n=16,k,j;if(Math.abs(span)*len<24)return;
    g.save();g.strokeStyle=timeAttackColor(false);g.lineCap='round';
    for(k=0;k<n;k++){
      var R=len*(.26+.7*(k+.8*rnd(seed+k))/n),reach=span*(.3+.7*rnd(seed*3+k*1.7)),w=(1.2+3.4*rnd(seed+k*5.3))*(.6+.4*R/len);
      g.globalAlpha=alpha*(.4+.6*rnd(seed+k*2.1));
      for(j=1;j<=3;j++){g.lineWidth=w*j/3;g.beginPath();g.arc(cx,cy,R,a1-reach*(1-(j-1)*.3),a1-reach*(1-j*.3)*(j<3?1:0),span<0);g.stroke();}
    }
    g.restore();
  }
  /* 서하의 마지막 한 획이 가르는 쪽(1-2 20차 심사 연출: 필살을 몇 번 써도 늘 같은 각도였다): 쓸 때마다 가파르게, 누워서, 반대쪽에서 벤다. 같은 필살 안에서는 바뀌지 않는다 */
  var CUTS=[[-.608,.794],[.66,.751],[-.86,.51],[.37,.929],[-.33,.944],[.84,.543]],cutTurn=-1;
  function cutWay(o){if(!o.cutWay)o.cutWay=CUTS[(cutTurn=(cutTurn+1)%CUTS.length)];return o.cutWay;}
  var NEEDLE=430,RIM='#fbf6e8';
  function bigNeedle(g,K,cx,cy,a,v,alpha,lv,boss){
    var i,fat=1.5+lv*.07,F=finishKit(),d,ba,u,x,y,base=g.globalAlpha;if(!(alpha>.02))return;
    g.save();raw(1);
    for(i=4;i>0;i--){d=a-v*.085*i;if(v*i<.1)continue;K.hand(g,cx,cy,d,NEEDLE-5*i,{fat:fat*(1-.07*i),alpha:alpha*(.46-.1*i)});} // 지나온 잔상 넷: 뒤로 갈수록 가늘고 옅다
    if(F&&v>.3)for(i=0;i<2;i++){d=a-v*(.42+.2*i);F.finish(g,'slash',cx+Math.cos(d)*60,cy+Math.sin(d)*60,cx+Math.cos(d)*(NEEDLE-40*i),cy+Math.sin(d)*(NEEDLE-40*i),{head:1,dry:.7,fat:1.1-.3*i,alpha:alpha*(.5-.2*i),gray:true,flip:i%2>0,back:true,wake:true});}
    for(i=0;i<6;i++)K.hand(g,cx+Math.cos(i*TAU/6)*2.3,cy+Math.sin(i*TAU/6)*2.3,a,NEEDLE,{fat:fat,tone:RIM,alpha:alpha});K.hand(g,cx,cy,a,NEEDLE,{fat:fat,alpha:alpha});
    if(boss&&F){x=boss[0];y=boss[1];d=Math.hypot(x-cx,y-cy);ba=Math.atan2(y-cy,x-cx);u=d<34?2:((a-ba)%TAU+TAU)%TAU/.95;
      if(u<1&&v>.15){g.globalAlpha=base;F.splash(g,x,y,150*(.5+.6*(1-Math.pow(1-u,3))),{rot:ba+Math.PI,dry:u*1.2,alpha:alpha*(1-u*u)});F.clump(g,x,y,96*(.5+.5*u),{rot:ba*2,dry:u,tone:inkRed?RED_INK:null,alpha:alpha*(1-u)});}}
    raw(-1);g.restore();
  }
  function paintStorm(g,K,o,age,W,H,t,S){
    var lv=o.lv,cx=W/2,cy=H*.4,tone=kitTone(false),deep=inkRed?RED_DARK:null,i,k,c,out=Math.max(0,Math.min(1,(S.hit-.14)/.6)),still=S.hit>0?Math.sin(S.hit*62)*.045*Math.exp(-S.hit*8):0; // 열두 시를 친 바늘이 부르르 떨다 멈춘다
    if(lv>=3)for(i=0;i<Math.min(o.duo?1:2,lv-2);i++){ // 3단계부터 화면 가장자리에서 큰 톱니가 맞물려 돈다
      var side=i%2?1:-1,gr=62+lv*5-i*6;K.put(g,'gear',side<0?-6:W+6,H*(.2+.17*i),gr*2,{rot:side*age*(1.5+i*.3)*(1+S.kick*.3),alpha:.3*S.fade*S.end,tone:washTone()});}
    if(age>SWEEP_START){
      var a=-Math.PI/2+S.ease*TAU+still,b=-Math.PI/2-S.ease*TAU-still,d=Math.PI/2+S.ease*TAU*1.5+still,v=Math.min(1.25,S.speed);
      if(lv>=7&&Brush&&Brush.ready()){g.save();g.globalAlpha*=.6*S.end;for(i=0;i<12;i++){var u=TAU*i/12-Math.PI/2-S.ease*.5,q0=i%3?190:178,q1=i%3?214:236;Brush.seg(g,cx+Math.cos(u)*q0,cy+Math.sin(u)*q0,cx+Math.cos(u)*q1,cy+Math.sin(u)*q1,i%3?5:9,{tone:'red',seed:i,under:0,one:true});}g.restore();} // 7단계: 전장을 두른 큰 시각 눈금(붓으로 찍은 열두 획)
      trailOf(g,cx,cy,430,a-v,a,.62*S.end,1);
      // 큰 바늘(1-3, 24차 심사 VFX "시계 폭풍 가운데 토막이 약하다"): 반투명한 붉은 막대 대신 한지 테를 두른 짙은 먹 바늘. 지나온 자리에 마른 잔상 셋이 남고, 보스를 쓸고 지날 때마다 그 몸에서 먹이 튄다
      var big=function(u){bigNeedle(u,K,cx,cy,a,v,S.end,lv,o.bossAt);};if(rayLater)rayLater.push(big);else big(g);
      if(lv>=4)K.hand(g,cx,cy,b,300,{fat:1.05+lv*.04,tone:washTone(),alpha:.9*S.end});
      if(lv>=7&&!o.duo)K.hand(g,cx,cy,d,205,{fat:.95,tone:tone,alpha:.9*S.end});
    }
    for(i=0;i<o.clocks.length;i++){c=o.clocks[i];var a0=age-c.born;if(a0<0)continue;
      var grow=Math.min(1,a0/.2),pop=1-Math.pow(1-grow,3)*(1-grow*.6),r=c.r*(.3+.7*pop)*(1+.14*S.kick),spin=c.dir*(a0*c.sp+a0*a0*1.6)+c.ph+S.kick*.55*c.dir,al=S.fade*Math.min(1,a0/.1)*(c.dim||1),stop=S.hit>0;if(stop)spin=-Math.PI/2+still*3; // 마지막 박자에 모든 시계가 한꺼번에 열두 시를 친다
      if(a0<.22)K.put(g,'burst',c.x,c.y,c.r*(1.6+a0*6),{rot:c.ph,alpha:al*(1-a0/.22)*.7,tone:washTone()}); // 먹 방울이 떨어진 자리에서 시계가 피어난다
      if(out>0){ // 끝: 시계가 깨져 바늘과 파편이 흩어진다(6단계부터 더 멀리, 더 많이)
        var far=(lv>=6?78:46)*out,parts=lv>=6?6:4,left=1-out;
        K.clock(g,c.x,c.y,r*(1+.2*out),spin,spin,{alpha:al*left*left,tone:washTone(),plate:.4});
        for(k=0;k<parts;k++){var ja=k*TAU/parts+c.ph,jx=c.x+Math.cos(ja)*(r*.5+far),jy=c.y+Math.sin(ja)*(r*.5+far)+26*out*out;
          K.put(g,k%2?'shard'+((k+i)%5):'hour',jx,jy,k%2?9+c.r*.16:12+c.r*.3,{mid:true,rot:ja+out*5*(k%2?1:-1),alpha:left,tone:k%2?washTone():tone});}
        continue;}
      if(lv>=3&&c.r>30)K.put(g,'gear',c.x,c.y,r*2.36,{rot:-spin*.18,alpha:al*.5,tone:washTone()}); // 큰 시계 뒤에서 거꾸로 도는 톱니
      if(!i&&rayLater&&giveWay>.3)(function(c,r,spin,al){rayLater.push(function(u){K.clock(u,c.x,c.y,r,spin,spin*.25,{alpha:al*Math.min(1,giveWay*1.4),plate:.5});});})(c,r,spin,al); // 가장 큰 시계 하나도
      K.clock(g,c.x,c.y,r,spin,stop?spin:spin*.25,{alpha:al,tone:washTone(),blur:stop?0:.2*c.dir,plate:.5,turn:stop?0:-spin*.03});K.put(g,'minute',c.x,c.y,r*.93,{tone:tone,rot:spin+Math.PI/2,alpha:al}); // 도는 긴 바늘 하나만 인주색
    }
    if(lv>=2&&age>.3&&age<STORM_LIFE-.3)for(i=0;i<(o.duo?2:3)+lv*(o.duo?.4:.8);i++){var rx=20+hash01(i*3.3+lv)*(W-40),rt=(age*(.55+hash01(i+.2)*.4)+hash01(i*1.7))%1,ry=-20+rt*(H*.78); // 2단계부터 시곗바늘 비
      K.put(g,i%3?'minute':'hour',rx,ry,(i%3?30:24)+lv*2,{mid:true,rot:Math.PI,alpha:Math.sin(Math.PI*rt)*.85*S.end,tone:tone});}
    for(i=0;i<o.strikes.length;i++){var st=o.strikes[i],sa=t-st.t;if(sa<0||sa>.42)continue;var su=sa/.42,hit=sa>.09; // 과녁마다 바늘 셋이 꽂히고 먹이 튄다
      for(k=0;k<3;k++){var sr=st.r+k*2.09,sd=hit?9:9+(.09-sa)*520;K.put(g,'hour',st.x+Math.cos(sr)*sd,st.y+Math.sin(sr)*sd,30+lv*2.4,{rot:sr-Math.PI/2,alpha:(1-su)*1,tone:deep});}
      if(hit){var sz=Math.min(1,(sa-.09)*9);K.put(g,'burst',st.x,st.y,(44+lv*1.6)*(.6+.75*sz),{rot:st.r*1.7,alpha:(1-su)*.72,tone:tone});if(sa<.17)K.put(g,'burst',st.x,st.y,(26+lv)*(.7+.5*sz),{rot:st.r*2.9,flip:true,alpha:.95*(1-(sa-.09)/.08),tone:RIM});}} // 꽂히는 순간 속이 희게 한 번 번쩍이고 먹이 크게 튄다(1-2 28차 심사 VFX "시곗바늘 타격이 약하다")
    if(S.hit>=-REACH&&S.hit<STRIKE_LIFE){ // 오른쪽 위에서 왼쪽 아래로, 마지막으로 바늘이 꽂힌 과녁을 지나 전장을 가르는 한 획
      var su2=S.hit,aim=null,way=cutWay(o),ux=way[0],uy=way[1];for(i=o.strikes.length-1;i>=0;i--)if(!aim||o.strikes[i].t>=aim.t)aim=o.strikes[i];
      aim=strikeAim(o,S.state,aim?aim.x:o.x,aim?aim.y:o.y);var ax=aim[0],ay=aim[1],t0=Math.max(96,Math.min(ux<0?(W-10-ax)/-ux:(ax-10)/ux,(ay-12)/uy)),t1=Math.min(ux<0?(ax+36)/-ux:(W+36-ax)/ux,(H+20-ay)/uy); // 붓을 누른 머리가 판 안에서 보이게(밖에서 시작하면 나란한 띠로만 보인다)
      if(su2>=0)burstOut(g,K,ax,ay,su2,200+lv*16,lv,tone,.7,'hour');strikeHit(g,ax,ay,Math.atan2(uy,ux),su2,170+lv*13,true);strikeCut(g,ax-ux*t0,ay-uy*t0,Math.atan2(uy,ux),t0+t1,72+lv*6,su2,3);
      /* 단계가 오르면 마지막 한 획에 되벤 획이 따라붙는다: 4단계부터 둘, 6단계부터 셋(1-2 28차 심사 연출 "단계가 달라도 서하의 필살이 같다"). 나중 획일수록 가늘고 짧다 */
      for(i=1;i<(lv>=6?3:lv>=4?2:1);i++){var su3=su2-.085*i,wa=Math.atan2(uy,ux)+(i%2?.64:-.46)*(ux<0?-1:1),wl=(i>1?210:270)+lv*6;if(su3<0||su3>=STRIKE_LIFE-.06)continue;echoCut(g,ax-Math.cos(wa)*wl*.52,ay-Math.sin(wa)*wl*.52,wa,wl,(i>1?34:44)+lv*3,su3,i%2>0);}}
  }
  function echoCut(g,x,y,ang,len,w,u,flip){var K=finishKit();if(!K)return;inkLater(g,function(c){c.save();c.globalAlpha=strikeFade(u+.06)*(1-.4*giveWay);K.finish(c,'slash',x,y,x+Math.cos(ang)*len,y+Math.sin(ang)*len,{head:Math.min(1,.35+u/.05),dry:Math.max(0,(u-.12)/.24),fat:w/82*(u<.05?1.2-u*4:1),flip:flip,gray:true});c.restore();});}
  function drawTimeBomb(g,o,age,W,H,t,s){
    if(age>STORM_LIFE)return;var lv=o.lv,fade=age<.15?age/.15:1,i,kick=0,cx=W/2,cy=H*.4;
    if(!o.clocks){o.bossAt=s&&s.boss&&s.boss.present?[s.boss.x,s.boss.y]:null;o.clocks=stormClocks(o,W,H);}
    for(i=0;i<o.kicks.length;i++){var ka=t-o.kicks[i];if(ka>=0&&ka<.25)kick=Math.max(kick,1-ka/.25);}
    raw(1);g.save();g.globalCompositeOperation='source-over';
    if(kick>0){g.globalAlpha=kick*(inkOn()?.05:.12)*(o.kicks.length>=7?1.5:1);g.fillStyle=timeColor(false);g.fillRect(-12,-FAR,W+24,H+FAR*2);} // 피해 박자마다 전장이 한 번 먹빛으로 숨 쉰다
    var sw=Math.max(0,age-SWEEP_START),endA=age>STORM_LIFE-.45?Math.max(0,(STORM_LIFE-age)/.45):1,sweep=Math.min(1,sw/SWEEP_TURN),ease=Math.pow(sweep,1.8),hit=age-STRIKE_AT;
    g.globalAlpha=1;var K=kit();if(K){paintStorm(g,K,o,age,W,H,t,{kick:kick,fade:fade,end:endA,ease:ease,hit:hit,state:s,speed:Math.max(.02,1.25*Math.pow(sweep,.8)*(hit>0?Math.max(0,1-hit/.16):1))});g.restore();raw(-1);return;}
    if(age>SWEEP_START){
      if(lv>=7){g.globalAlpha=.55*endA;g.strokeStyle=timeAttackColor(true);g.lineWidth=3;g.lineCap='round';g.beginPath();for(i=0;i<12;i++){var u=TAU*i/12-Math.PI/2;g.moveTo(cx+Math.cos(u)*196,cy+Math.sin(u)*196);g.lineTo(cx+Math.cos(u)*(i%3?222:246),cy+Math.sin(u)*(i%3?222:246));}g.stroke();} // 7단계: 전장을 두른 큰 시각 눈금(떨어진 획)
      bigHand(g,cx,cy,-Math.PI/2+ease*TAU,430,7+lv*.9,.5*endA,.55);
      if(lv>=4)bigHand(g,cx,cy,-Math.PI/2-ease*TAU*.85,300,5+lv*.6,.42*endA,.4);
      if(lv>=7)bigHand(g,cx,cy,Math.PI/2+ease*TAU*1.38,200,4,.4*endA,.3);
      g.globalAlpha=.8*endA;g.fillStyle=timeAttackColor(true);g.beginPath();g.arc(cx,cy,5+lv*.5,0,TAU);g.fill();
    }
    for(i=0;i<o.clocks.length;i++)clockFace(g,o.clocks[i],age,kick,fade,lv);
    if(lv>=2&&age>.3&&age<STORM_LIFE-.3)for(i=0;i<4+lv*3;i++){var rx=20+hash01(i*3.3+lv)*(W-40),rt=(age*(.55+hash01(i+.2)*.4)+hash01(i*1.7))%1,ry=-20+rt*(H*.78);timeNeedle(g,rx,ry,Math.PI,16+lv*1.5,Math.sin(Math.PI*rt)*.55*endA,lv);} // 2단계부터 시곗바늘 비가 전장에 쏟아진다(단계마다 늘어남)
    if(lv>=6&&age>STORM_LIFE-.55)for(i=0;i<o.clocks.length;i++){var c=o.clocks[i],ea=(age-(STORM_LIFE-.55))/.55;for(var j=0;j<5;j++){var ja=j*1.2566+c.ph;timeNeedle(g,c.x+Math.cos(ja)*(c.r+ea*60),c.y+Math.sin(ja)*(c.r+ea*60),ja+Math.PI/2,12+lv,(1-ea)*.7,lv);}} // 6단계부터 마지막에 시계마다 바늘 다섯이 튀어 흩어진다
    for(i=0;i<o.strikes.length;i++){var st=o.strikes[i],sa=t-st.t;if(sa<0||sa>.4)continue;for(var k=0;k<3;k++)timeNeedle(g,st.x+Math.cos(st.r+k*2.09)*(26-sa*40),st.y+Math.sin(st.r+k*2.09)*(26-sa*40),st.r+k*2.09-Math.PI/2,22+lv*2,(1-sa/.4)*.9,lv);} // 과녁마다 바늘 셋이 꽂힌다
    g.restore();raw(-1);
  }
  /* ── 기억사수 필살 '기억 난사'(사용자 11-20 "기억사수는 레이져난사 몇초간 - 레벨업할수록 더 화려해지게"): 컷씬이 걷힐 즈음부터 약 2.3초 동안 영웅에서 레이저가 쏟아진다.
   *  1 한 줄씩 흩뿌림 · 2 양손 두 줄 · 3 줄 끝 결정 파편 · 4 피해 박자마다 과녁 전부에 일제 사격 · 5 부채꼴로 쓸어 대는 다섯 줄 · 6 화면 양옆에서 엇갈려 쏘는 잔상 사수 · 7 한가운데 큰 기둥 레이저.
   *  수묵판은 먹 심지 + 한지색 테(빛 대신 먹), 원색판은 하늘빛 더하기. 피해는 엔진 bombPulse 그대로 */
  var LASER_START=.42,LASER_END=2.3; // 1.6초의 마지막 한 방 뒤에는 남은 줄기만 잦아든다
  function beamShape(g,x,y,ang,len,w,a){ // 붓으로 그은 광선: 뿌리 짙고 끝으로 갈수록 옅어진다(막대처럼 보이지 않게)
    var ink=inkOn(),gr;g.save();g.translate(x,y);g.rotate(ang);
    gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,ink?'rgba(255,253,246,.75)':'rgba(70,190,255,.5)');gr.addColorStop(.55,ink?'rgba(255,253,246,.45)':'rgba(70,190,255,.3)');gr.addColorStop(1,ink?'rgba(255,253,246,0)':'rgba(70,190,255,0)');
    g.globalAlpha=a;g.fillStyle=gr;g.beginPath();g.moveTo(0,-w*.6-3);g.lineTo(len,-w*1.4-5);g.lineTo(len,w*1.4+5);g.lineTo(0,w*.6+3);g.closePath();g.fill(); // 테: 한지색(수묵) 또는 푸른 번짐
    gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,inkRed?RED_INK:ink?'rgba(30,26,24,1)':'rgba(200,250,255,1)');gr.addColorStop(.6,inkRed?RED_INK+'bf':ink?'rgba(30,26,24,.75)':'rgba(200,250,255,.7)');gr.addColorStop(1,inkRed?RED_INK+'00':ink?'rgba(30,26,24,0)':'rgba(200,250,255,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(-2,0);g.lineTo(8,-w*.55);g.lineTo(len*.5,-w*.7);g.lineTo(len,-w*.25);g.lineTo(len,w*.25);g.lineTo(len*.5,w*.7);g.lineTo(8,w*.55);g.closePath();g.fill(); // 심지: 붓 획
    if(w>3){g.globalAlpha=a*.85;g.fillStyle=ink?'rgba(255,253,246,1)':'rgba(255,255,255,1)';g.fillRect(10,-w*.13,len*.55,w*.26);} // 가운데 흰 결(빛줄기로 읽히게)
    g.restore();
  }
  /* 광선 한 줄기를 마른 붓 획으로: 단숨에 뻗고(첫 5분의 1), 마르며 가늘어진다. u 가 없으면 이어지는 줄기(살짝 떨린다). 예고에 길을 비켜 먹빛으로 식을 때는 마른 획으로: 젖은 획을 한 색으로 물들이면 납작한 회색 막대가 된다 */
  var rayThin=1; // 지금 그리는 묶음을 얼마나 옅게(한 순간에 진한 획은 하나)
  function rayBeam(g,x,y,ang,len,w,a,u,t,i){
    var K=finishKit(),f=Math.floor(t*16)+i,one=u!==null;if(!K||!K.ray||!inkRed)return boltBeam(g,x,y,ang,len,w*1.4,a,u,t,0,1);
    if(rayLater){rayLater.push([x,y,ang,len,w,a,u,t,i,rayThin]);return true;} // 식히는 막(cool)은 속의 밝은 결까지 한 색으로 덮어 납작한 회색 막대를 만든다 → 그 뒤에 먹으로 식은 결을 그린다
    return K.ray(g,x,y,ang,len,w*2.1*(one?u<.2?1.15:1.15-.75*(u-.2):.92+.16*rnd(f*3.1)),{head:one?.35+.65*Math.min(1,u/.2):1,dry:Math.max(one?(u-.3)/.5:.12+.16*(f%2),giveWay*.55),cold:giveWay*.94,alpha:rayThin*(one?u<.55?1:1-(u-.55)/.45*.85:Math.min(1,a*1.1)),flip:!!(f&1)});
  }
  function laserVolley(o,age,s,W,H){ // 지금 화면에 살아 있는 레이저 목록(시간으로 계산: 상태를 쌓지 않는다)
    var lv=o.lv,out=[],px=s&&s.player?s.player.x+(o.offset||0):o.x,py=s&&s.player?s.player.y:o.y,gap=.16-lv*.006,life=.2+lv*.01,per=o.duo?2:2+Math.floor(lv/3),i,k,tg=o.targets||[];
    if(age<LASER_START||age>LASER_END+life||age>STRIKE_AT-.11&&(o.duo||age<STRIKE_AT+.24))return out; // 마지막 한 방 앞뒤는 숨을 멈춘다: 그 순간 한 획만 보인다. 둘이 함께 쓰는 필살은 그 뒤로 시침과 번개가 차례로 그어지므로 줄기는 다시 쏘지 않는다
    var first=Math.max(0,Math.floor((age-LASER_START-life)/gap)),last=Math.floor((Math.min(age,LASER_END)-LASER_START)/gap);
    for(k=first;k<=last;k++){var ba=age-(LASER_START+k*gap);if(ba<0||ba>life)continue;
      for(i=0;i<per;i++){var seed=k*13+i*5+lv,side=lv>=2?(i%2?1:-1):0,ox=px+side*13,oy=py-22,ang,tx;
        if(tg.length>=2&&(i+k)%3===0){tx=((k+i)*2)%(tg.length-(tg.length%2));ang=Math.atan2(tg[tx+1]-oy,tg[tx]-ox);}else ang=-Math.PI/2+(hash01(seed)-.5)*(.7+lv*.12);
        out.push({x:ox,y:oy,ang:ang,len:560+hash01(seed+.4)*200,w:6+lv*.5,a:(1-ba/life)*(lv>=7&&age>1&&age<2.3?.6:1)*(lv>=6?.85:1),born:ba,hitAt:tg.length>=2&&(i+k)%3===0?[tg[tx],tg[tx+1]]:null});}}
    if(lv>=5&&!o.duo&&age>.6&&age<LASER_END-.1)for(i=0;i<3;i++){var sweep=Math.sin((age-.6)*3.2)*.55;out.push({x:px,y:py-16,ang:-Math.PI/2+sweep+(i-1)*.24,len:760,w:4+lv*.5,a:.85,born:1});}
    if(lv>=6&&!o.duo&&age>.8&&age<LASER_END-.15)for(i=0;i<2;i++){var sx=i?W-8:8,sy=H*.58+Math.sin(age*5+i)*30,tilt=(i?-1:1)*(.45+.15*Math.sin(age*4.3+i*1.7));out.push({x:sx,y:sy,ang:-Math.PI/2+tilt,len:760,w:4+lv*.3,a:.8,born:1,side:true});}
    if(lv>=7&&age>1&&age<2.35){var col=Math.min(1,(age-1)/.15)*Math.min(1,(2.35-age)/.25);out.push({x:px,y:py-20,ang:-Math.PI/2,len:760,w:(22+Math.sin(age*40)*3)*col,a:.92*col,born:1,core:true});}
    return out;
  }
  /* 한 순간에 진한 획은 하나(1-2 14차 심사: 여섯 위원이 46스테이지에서 광선·번개·시침이 같은 진하기로 겹쳐 보스가 안 보인다고 짚었다). 둘이 함께 쓰는 필살은 시침이 먼저 가르고 번개는 DUO_LATE 뒤에 꽂힌다. 혼자 쓸 때도 마지막 한 방 뒤에 남은 줄기는 옅은 여운이다 */
  var DUO_LATE=.5;
  function drawLaserStorm(g,o,age,W,H,s,t){
    var list=laserVolley(o,age,s,W,H),lv=o.lv,i,fin=age-STRIKE_AT-(o.duo?DUO_LATE:0),thin=age>STRIKE_AT?.42:o.duo?.62:1;if(!list.length&&!o.hits.length)return;
    raw(1);g.save();blend(g);rayThin=thin;
    for(i=0;i<list.length;i++){var b=list[i],once=b.born<1&&!b.side&&!b.core;if(!rayBeam(g,b.x,b.y,b.ang,b.len,b.w*(1+.55*swellOf(age)),b.a,once?Math.min(.99,b.born/(.2+lv*.012)):null,t+i*.07,i))beamShape(g,b.x,b.y,b.ang,b.len,b.w,b.a*thin);if(b.born<.05&&!b.side){var K=kit();if(K)K.put(g,'burst',b.x,b.y,b.w*6.5,{rot:b.ang*7+i,alpha:.95*thin,tone:kitTone(false)});else{g.globalAlpha=.7*thin;g.fillStyle=inkRed?RED_INK:inkOn()?'rgba(30,26,24,1)':'rgba(220,255,255,1)';g.beginPath();g.ellipse(b.x,b.y,b.w*1.6,b.w*1.1,0,0,TAU);g.fill();}}
      if(lv>=3&&b.hitAt&&b.born<.08)cell(g,'shatter',Math.floor(b.born*60),b.hitAt[0],b.hitAt[1],b.ang,58+lv*6,.9);}
    rayThin=1;if(!(finishKit()&&age-STRIKE_AT>=-REACH))for(i=0;i<o.hits.length;i++){var h=o.hits[i],ha=t-h.t;if(ha<0||ha>.32)continue;var hx=s&&s.player?s.player.x+(o.offset||0):o.x,hy=(s&&s.player?s.player.y:o.y)-16;
      for(var k=0;k+1<h.tg.length&&k<(lv>=4?16:4);k+=2){var ang=Math.atan2(h.tg[k+1]-hy,h.tg[k]-hx),len=Math.sqrt(Math.pow(h.tg[k]-hx,2)+Math.pow(h.tg[k+1]-hy,2));if(!rayBeam(g,hx,hy,ang,len*1.5,4+lv*.7,1,Math.min(.99,ha/.32),t,k))beamShape(g,hx,hy,ang,len,4+lv*.7,(1-ha/.32));cell(g,'shatter',Math.floor(ha*18),h.tg[k],h.tg[k+1],ang,70+lv*8,.85*(1-ha/.32));}} // 피해 박자: 과녁마다 굵은 일제 사격(4단계부터 전부). 마지막 박자는 큰 번개 하나에 맡긴다(붉은 튐이 먹 그림자가 된 보스를 덮지 않게)
    var fk=kit();if(fk&&fin>-GATHER&&fin<0&&s&&s.player)strikeGather(g,s.player.x+(o.offset||0),s.player.y-26,1+fin/GATHER,104+lv*6);
    if(fk&&fin>=-REACH&&fin<STRIKE_LIFE&&s&&s.player){
      var last=o.hits[o.hits.length-1],at=o.shot;if(!at){var fx=s.player.x+(o.offset||0),fy=s.player.y-26,aim=last&&last.tg.length>1;at=strikeAim(o,s,aim?last.tg[0]:fx,aim?last.tg[1]:130);at=o.shot=[fx,fy,at[0],Math.min(at[1],fy-90)];} // 과녁이 없으면 곧장 위로. 한번 그은 획은 영웅이 움직여도 제자리에 남는다
      if(fin>=0)burstOut(g,fk,at[2],at[3],fin,170+lv*16,lv,kitTone(false),2.3,'bolt');strikeHit(g,at[2],at[3],Math.atan2(at[3]-at[1],at[2]-at[0]),fin,212+lv*15,false,o.duo);strikeBolt(g,at[0],at[1],at[2],at[3],330+lv*26,fin,9);
      if(fin>=0&&fin<.4&&!finishKit())boltBeam(g,at[0],at[1],Math.atan2(at[3]-at[1],at[2]-at[0]),Math.hypot(at[2]-at[0],at[3]-at[1]),13+lv*1.5,1-fin/.4,null,t,1);}
    g.restore();raw(-1);
  }
  /* 큰 먹 폭발: 시트 한 칸(192px)을 두세 배로 늘이면 붉은 원반으로 뭉개졌다(12-24). 원화 먹 튐을 터지듯 키우며 그린다 */
  function splash(g,K,x,y,size,u,rot,alpha){
    var e=1-Math.pow(1-u,3),fade=u<.35?1:1-(u-.35)/.65;
    K.put(g,'burst',x,y,size*(.42+.5*e),{rot:rot,alpha:alpha*fade,tone:washTone()});
    if(u<.5)K.put(g,'splat',x,y,size*(.2+.25*e),{rot:rot*1.7+1,alpha:alpha*(1-u*2)*1.2,tone:washTone()});
  }
  /* 자동 필살에는 컷인이 없어 첫 박자(0~0.4초)가 비어 있었다(1-2 28차 심사 연출): 막아 낸 순간 영웅 몸에서 먹이 위로 한 번 터져 나온다 */
  function release(g,o,age,s){
    var F=finishKit(),p=s&&s.player,x=p?p.x:o.x,y=(p?p.y:o.y)-16,e=1-Math.pow(1-Math.min(1,age/.14),3),dry=Math.max(0,(age-.14)/.3);if(!F||!(age>=0))return;
    raw(1);g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;F.splash(g,x,y-10*e,90+130*e,{rot:0,dry:dry,alpha:.9*(1-Math.max(0,(age-.24)/.22))});F.bloom(g,x,y,60+70*e,{rot:1.7,dry:dry,tone:inkRed?RED_INK:null,alpha:.8*(1-Math.max(0,(age-.16)/.24))});g.restore();raw(-1);
  }
  function drawBombs(g,t,W,H,s){
    for(var n=bombs.length-1;n>=0;n--){var o=bombs[n],age=o.age=bombAge(o,s,t),B=o.bursts,i;if(age>3.2){bombs.splice(n,1);continue;}
      if(o.auto&&age<.46)release(g,o,age,s);
      if(isSeoha(o.hero)){drawTimeBomb(g,o,age,W,H,t,s);continue;}
      drawLaserStorm(g,o,age,W,H,s,t);
      if(o.lv>=7&&age<2.8){if(glyphLater)glyphLater.push([age,o]);else drawMemoryGlyph(g,age,W,H,o);}
      // 화면에 먹물이 번졌다 걷힌다(빛 대신 먹). 4단계까지는 조금 옅게(11-19부터 모든 단계)
      if(age<1.1&&!inkOn()){var k=(age<.2?age/.2:1-(age-.2)/.9)*(o.lv>=5?1:EARLY_WASH),gg=g.createRadialGradient(W/2,H*.4,40,W/2,H*.4,H*.8);
        raw(1);g.save();g.globalCompositeOperation='source-over';var a=(inkOn()?.16:.14)*k;gg.addColorStop(0,inkOn()?'rgba(30,26,24,'+a*.4+')':'rgba(120,240,255,'+a*.5+')');gg.addColorStop(1,inkOn()?'rgba(30,26,24,'+a+')':'rgba(10,30,40,'+a+')');g.fillStyle=gg;g.fillRect(-12,-FAR,W+24,H+FAR*2);g.restore();raw(-1);}
      raw(1);g.save();blend(g);
      for(i=0;i<B.length;i++){var b=B[i],f=(t-b.t0)*SHEETS.burst.fps;if(f<0||f>=10||inkOn()&&i>(o.duo?0:1))continue;var fa=(b.size>250?.2:.3)*(f<8?1:1-(f-8)/2),K=kit();if(K)splash(g,K,b.x,b.y,b.size*.7,f/10,i*.7+b.x,(o.duo?.2:.3)*(1-.5*giveWay));else cell(g,'burst',f,b.x,b.y,i*.7,b.size,fa);} // 마지막 두 칸(옅은 고리처럼 남는 잔상)은 쓰지 않고 8~9칸에서 걷는다. 큰 폭발은 옅게 겹쳐 보스·탄을 오래 가리지 않게(심사 1차)
      if(B.rain)for(i=0;i<B.rain.length;i++){var r=B.rain[i],ra=age-r.d;if(ra<0||ra>1.1)continue;var ry=H+30-ra*r.v*H*1.1;cell(g,'shard',Math.floor(t*14)+i,r.x,ry,-Math.PI/2,34+o.lv*3,.85*(1-ra/1.1));}
      g.restore();raw(-1);
    }
  }
  /* 7단계 憶: 붓으로 쓴 글자. 한 번 구워 두고(갈필 결을 지운 자국), 왼쪽 위에서 오른쪽 아래로 획이 그어지듯 드러났다가 번지며 걷힌다. 화면 폭 62% 안에 온전히 */
  var glyph=null;
  function buildGlyph(){
    var S=300,c=document.createElement('canvas');c.width=c.height=S;var q=c.getContext('2d'),i;raw(1);
    q.fillStyle=inkRed?'#4a1a14':inkOn()?'rgb(30,26,24)':'rgb(170,250,255)';q.font='900 '+Math.round(S*.86)+'px '+SERIF;q.textAlign='center';q.textBaseline='middle';
    for(i=0;i<3;i++){q.globalAlpha=i?.35:1;q.fillText('憶',S/2+(i?(i-1.5)*3:0),S/2+(i?(i-1.5)*2:0));} // 겹쳐 쓴 먹 번짐
    q.globalCompositeOperation='destination-out';var sd=7;function rr(){sd=(sd*16807)%2147483647;return sd/2147483647;}
    for(i=0;i<110;i++){var y=rr()*S,x=rr()*S,w=8+rr()*40;q.globalAlpha=.35+rr()*.5;q.fillRect(x,y,w,.8+rr()*1.4);} // 갈필: 마른 붓이 남긴 흰 결
    raw(-1);return c;
  }
  /* 憶 의 획 열여섯(100×100 칸, 붓글씨 순서). 잡몹 편대가 쓰는 글자와 같은 붓으로 한 획씩 쓰고, 마지막 번개가 글자를 가르며 흩는다(12-31 심사: 활자를 비스듬히 드러낸 것이 붉은 얼룩으로 보였다) */
  var MEMORY=[[11,34,5,54],[27,28,35,42],[20,4,20,96],[66,0,71,10],[46,15,93,14],[56,21,60,31],[82,20,75,31],[38,36,99,35],[51,44,51,70],[51,44,87,44,87,71],[54,56,84,56],[54,68,84,68],[46,78,38,95],[57,76,59,92,70,97,85,95,86,86],[67,75,73,86],[88,74,98,90]],WRITE_A=.72,WRITE_B=1.42;
  function writeMemory(g,o,age,W,H){
    var I=global.HapilInkGlyph,off=age>=STRIKE_AT-REACH?clampU((age-STRIKE_AT+REACH)/.42):0;if(!inkOn()||!I||!I.scribe||!global.HapilGlyph||!global.HapilGlyph.path)return false;
    if(off>=1){if(o.pen){o.pen.free();o.pen=null;}return true;}if(age<WRITE_A)return true;
    if(!o.pen)o.pen=I.scribe(MEMORY,W/2-116,H*.42-118,232,.46,inkRed?RED_DARK:'#1e1a18',inkRed?RED_INK:'#3a322d');
    raw(1);g.save();g.globalCompositeOperation='source-over';if(off>0){var k=1+.12*off;g.translate(W/2,H*.42);g.scale(k,k);g.translate(-W/2,-H*.42);}o.pen.draw(g,(age-WRITE_A)/(WRITE_B-WRITE_A),.72*(1-off));g.restore();raw(-1);return true;
  }
  function clampU(v){return v<0?0:v>1?1:v;}
  function drawMemoryGlyph(g,age,W,H,o){
    if(o&&writeMemory(g,o,age,W,H))return;
    if(!glyph||glyph.red!==inkRed){glyph=buildGlyph();glyph.red=inkRed;} /* 붉은 먹 설정이면 憶 도 짙은 붉은 갈색(회색 적 탄과 같은 색이 되지 않게, 심사 1차) */var size=W*.62,x=W/2-size/2,y=H*.42-size/2,reveal=Math.min(1,Math.max(0,(age-.15)/.75)),fade=age<1.6?1:1-(age-1.6)/.8;if(reveal<=0||fade<=0)return;
    raw(1);g.save();g.globalCompositeOperation='source-over';g.globalAlpha=.42*fade;g.beginPath();var d=reveal*2.1*size;g.moveTo(x-20,y-20);g.lineTo(x-20+d,y-20);g.lineTo(x-20,y-20+d);g.closePath();g.clip();g.drawImage(glyph,x,y,size,size);g.restore();raw(-1);
  }
  /* ── 필살기 컷씬(사용자 11-16 "필살기사용시 영웅 짧은컷씬도 간지나게", "수묵화풍"): 0.95초.
   *  비스듬한 한지 띠가 오른쪽에서 붓으로 쓸듯 열리고, 그 안에 먹으로 그린 기억사수 초상(m0 초상을 수묵으로 구움)이 천천히 밀려 들어온다.
   *  눈매에 한지빛 섬광 한 줄, 띠 위아래는 마른 붓 테두리, 띠 안을 가로지르는 먹 속도선. 필살 이름은 붓글씨처럼 굵게. 단계가 높을수록 띠가 두껍고 속도선이 많다.
   *  7단계는 띠가 두 겹. 색은 먹 농담만(인주색 없음). 판정·시간은 멈추지 않는다(필살기 무적 2.5초 안에서 끝난다). ── */
  var cut=null,CUT_LIFE=.95,CUT_HUSH=.22;
  // 이름 띠는 적과 영웅 사이의 빈 자리에 놓는다(1-1 12차 심사 연출·UX: 가운데 띠가 첫 타격을 맞는 보스를 통째로 가렸다)
  function cutAt(s,H){var b=s&&s.boss,foot=b&&b.present?b.y+92:H*.3,top=(s&&s.player?s.player.y:H*.85)-52;return Math.max(H*.4,Math.min(H*.64,Math.max((foot+top)/2,foot+46)));}
  function brushEdge(g,x0,x1,y,thick,seed){ // 마른 붓 테두리: 굵기가 출렁이고 끝이 갈라진다
    var n=26,i,sd=seed;function rr(){sd=(sd*16807)%2147483647;return sd/2147483647;}
    g.beginPath();g.moveTo(x0,y);for(i=1;i<=n;i++){var x=x0+(x1-x0)*i/n;g.lineTo(x,y-thick*(.35+rr()*.65));}for(i=n;i>=0;i--){var x2=x0+(x1-x0)*i/n;g.lineTo(x2,y+thick*(.2+rr()*.5));}g.closePath();g.fill();
    g.save();g.globalAlpha*=.55;for(i=0;i<5;i++){var yy=y+(rr()-.5)*thick*1.6,xa=x0+rr()*(x1-x0)*.3;g.fillRect(xa,yy,(x1-x0)*(.25+rr()*.5),.8+rr()*1.2);}g.restore(); // 갈라진 붓털 자국
  }
  var cutImages={};
  function cutPortrait(hero){ // 초상 가장자리를 먹 번짐처럼 녹인다: 왼쪽·아래로 갈수록 투명(네모 경계가 띠에 비치지 않게, 심사 1차)
    var seoha=isSeoha(hero),key=cutinKey(hero);if(cutImages[key])return cutImages[key];var im=img[key],w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,c=document.createElement('canvas');if(seoha&&h>w*1.3)h=Math.round(w*1.05);c.width=w;c.height=h;var x=c.getContext('2d');
    if(inkOn())x.filter=seoha?'grayscale(1)':'grayscale(1) contrast(1.12)';x.drawImage(im,0,0);x.filter='none';x.globalCompositeOperation='destination-in';var gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.3,'rgba(0,0,0,.55)');gr.addColorStop(.48,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,1)');x.fillStyle=gr;x.fillRect(0,0,w,h);
    var gv=x.createLinearGradient(0,0,0,h);gv.addColorStop(0,'rgba(0,0,0,1)');gv.addColorStop(.8,'rgba(0,0,0,1)');gv.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gv;x.fillRect(0,0,w,h);
    var sd=1116;function rr(){sd=(sd*16807)%2147483647;return sd/2147483647;}x.fillStyle='rgba(0,0,0,1)';x.globalCompositeOperation='destination-out'; // 왼쪽 가장자리에 마른 붓털 결
    for(var i=0;i<26;i++){var yy=rr()*h,ww=w*(.12+rr()*.22);x.globalAlpha=.25+rr()*.5;x.fillRect(0,yy,ww,1.5+rr()*4);}
    cutImages[key]=c;return c;
  }
  function speedStroke(g,x0,x1,y,th){ // 갈필 속도선: 가운데가 굵고 양끝이 가늘게 빠진다
    var n=8,i;g.beginPath();g.moveTo(x0,y);for(i=1;i<n;i++){var u=i/n,w=th*Math.sin(Math.PI*u)*(.7+.3*Math.sin(i*2.7+y));g.lineTo(x0+(x1-x0)*u,y-w);}g.lineTo(x1,y);for(i=n-1;i>0;i--){var u2=i/n;g.lineTo(x0+(x1-x0)*u2,y+th*Math.sin(Math.PI*u2)*.45);}g.closePath();g.fill();
  }
  /* 컷인이 늘 오른쪽에서만 열려 여덟 번째에는 같은 도장으로 보였다(24차 심사 구도·연출): 부를 때마다 좌우가 번갈아 열리고, 스테이지마다 첫 방향이 다르다 */
  var cutTurn=0;function cutFlip(s,b){return b.auto?false:((s.stageIndex|0)+(cutTurn++))%2===1;}
  function drawCutin(g,t,W,H){
    if(!cut)return false;var age=t-cut.t0;if(age>CUT_LIFE||age<0){cut=null;return false;}
    var lv=cut.lv,ink=inkOn(),seoha=isSeoha(cut.hero),portrait=cutPortrait(cut.hero),open=Math.min(1,age/.13),close=age>CUT_LIFE-.16?(age-(CUT_LIFE-.16))/.16:0,ease=1-Math.pow(1-open,3);
    var auto=!!cut.auto,bandH=auto?64+lv*4:118+lv*9,cy=auto?H*.12:cut.at||H*.4,ang=auto?-.08:-.11,i,subY=bandH*.5-(auto?12:22); // 자동 필살(피격 직전)은 영웅이 탄을 읽어야 하는 순간이라 화면 위쪽 좁은 띠로만(11-18 심사: 가운데를 가림)
    raw(1);g.save();g.globalCompositeOperation='source-over';
    if(!auto){g.globalAlpha=CUT_HUSH*(1-close)*Math.min(1,age/.08);g.fillStyle=ink?'rgb(30,26,24)':'rgb(4,10,20)';g.fillRect(-12,-12,W+24,H+24);} // 화면을 한 겹 누른다(자동 필살은 누르지 않는다)
    g.translate(W/2,cy-close*40);if(cut.flip)g.scale(-1,1);g.rotate(ang);g.globalAlpha=1-close;
    var L=W*1.5,x0=L/2-L*ease; // 오른쪽에서 열린다
    if(lv>=7){g.fillStyle=ink?'rgba(244,236,218,.38)':'rgba(10,22,40,.4)';g.fillRect(x0,-bandH*.5-22,L,bandH+44);g.fillStyle=ink?'rgba(30,26,24,.85)':seoha?'rgba(195,155,88,.7)':'rgba(120,230,255,.7)';brushEdge(g,x0,L/2,-bandH*.5-22,7,lv*97+3);brushEdge(g,x0,L/2,bandH*.5+22,7,lv*31+5);} // 7단계: 바깥에 한 겹 더
    g.save();g.beginPath();g.rect(x0,-bandH/2,L,bandH);g.clip();
    g.fillStyle=ink?'rgb(244,236,218)':seoha?'rgba(9,25,28,.94)':'rgba(10,22,40,.92)';g.fillRect(-L/2,-bandH/2,L,bandH); // 한지 띠
    g.fillStyle=ink?'rgb(30,26,24)':seoha?timeColor(false):'rgba(140,235,255,1)'; // 먹 속도선(갈필 획). 부제 줄은 비운다
    for(i=0;i<4+lv*3;i++){var sy=-bandH/2+((i*37.7)%bandH);if(Math.abs(sy-subY)<9)continue;var sl=60+((i*53)%120),sx=L/2-((age*900*(1+(i%3)*.4)+i*71)%(L+sl));g.globalAlpha=(1-close)*.45;speedStroke(g,sx,sx+sl,sy,.8+((i*13)%5)*.45);}
    g.globalAlpha=1-close;var ph=bandH*1.65,pw=ph*portrait.width/portrait.height,px=W*(seoha?.275:.3)+lv*2-age*22+(1-ease)*80,top=-bandH*.56; // 초상: 띠 오른쪽, 두건·얼굴·총이 띠 안에 든다(제목과 겹치지 않게)
    if(ink)g.globalCompositeOperation='multiply';
    if(cut.union){
      var partner=cutPortrait('memory'),compH=bandH*1.3,compW=compH*partner.width/partner.height,entry=(1-ease)*70-age*9;
      g.drawImage(partner,W*.12+entry-compW*.44,top+bandH*.09,compW,compH);
      px=W*.37+entry;pw*=.77;ph*=.77;
    }
    g.drawImage(portrait,px-pw/2,top,pw,ph);if(ink){g.globalAlpha=(.4+lv*.06)*(1-close);g.drawImage(portrait,px-pw/2,top,pw,ph);g.globalAlpha=1-close;}g.globalCompositeOperation='source-over'; // 먹(곱하기)으로 얹어 흰 데는 한지에 스며들고 먹만 남는다
    var ex=px-pw/2+pw*(ink?318/512:205/384),ey=top+ph*(ink?178/512:108/512),gl=Math.max(0,1-Math.abs(age-.32)/.14); // 눈매 섬광
    if(seoha){clockwork(g,-W*.25,-bandH*.22,19+lv,-age*2,.48*(1-close),7);clockwork(g,W*.07,bandH*.26,11+lv,age*3,.38*(1-close),8);}
    if(gl>0&&!seoha){g.globalAlpha=gl*(1-close);g.fillStyle=ink?'rgb(255,253,246)':'rgb(200,250,255)';g.beginPath();g.ellipse(ex,ey,26*gl+4,1.6,-.12,0,TAU);g.fill();}
    g.restore();
    g.fillStyle=ink?'rgb(30,26,24)':seoha?timeColor(true):'rgba(140,235,255,1)';g.globalAlpha=1-close;brushEdge(g,x0,L/2,-bandH/2,5+lv*.6,lv*13+1);brushEdge(g,x0,L/2,bandH/2,5+lv*.6,lv*7+2); // 띠 위아래 붓 테두리
    // 필살 이름: 띠 왼쪽에 굵은 붓글씨, 아래에 작게 단계
    var flip=cut.flip?-1:1,tx=(-W*.36+(1-ease)*60)*flip;if(flip<0)g.scale(-1,1);g.globalAlpha=(1-close)*Math.min(1,Math.max(0,(age-.08)/.12));g.textAlign=flip<0?'right':'left';g.textBaseline='middle';
    var fs=cut.union?(auto?16:24):(auto?17+lv:27+lv);
    g.font='700 '+fs+'px '+SERIF;
    var titles=(cut.union?cut.name.split(' · '):[cut.name]).map(function(name){return localText(name);});
    if(g.measureText){var tw=Math.max.apply(null,titles.map(function(name){return g.measureText(name).width;}));if(tw>W*.63)g.font='700 '+Math.max(12,Math.floor(fs*W*.63/tw))+'px '+SERIF;}
    g.lineWidth=cut.union?3:5;g.strokeStyle=ink?'rgba(244,236,218,.95)':'rgba(0,0,0,.8)';g.fillStyle=ink?'rgb(30,26,24)':'#dff8ff';
    for(var j=0;j<titles.length;j++){var ny=cut.union?(auto?-18+j*19:-23+j*30):auto?-4:-6;g.strokeText(titles[j],tx,ny,W*.67);g.fillText(titles[j],tx,ny,W*.67);}
    g.font='700 '+(auto?11:13)+'px '+SERIF;g.lineWidth=3;var sub=(seoha?localText(cut.label||'윤서하'):localText(cut.auto?'피격 직전':'기억사수'))+' · '+localText(cut.auto?'자동 필살 Lv.{n}':'필살 Lv.{n}',{n:lv});g.strokeText(sub,tx+2*flip,subY,W*.82);g.fillText(sub,tx+2*flip,subY,W*.82);
    g.restore();raw(-1);return true;
  }
  function unionText(key,fallback){return global.HapilI18n?global.HapilI18n.t(key):fallback;}
  function onEvent(e,s,t){
    if(e==='unionAwakening'){
      texts=texts.filter(function(o){return !o.growth;});
      texts.push({text:unionText('unionAwakening','두 기억이 하나로'),sub:unionText('unionName','윤서하 · 기억사수'),t0:t,x:s.player.x,y:s.player.y-93,big:true});
    }
    else if(e==='powerUp')texts.push({text:localText(heroProfile(s).attackName)+' Lv.'+s.power,sub:[global.HapilCues&&global.HapilCues.gainText?global.HapilCues.gainText(s.power):'',s.power>=5?localText(isSeoha(heroId(s))?'시계바늘 연쇄':'기억 번개'):''].filter(Boolean).join(' · '),t0:t,x:s.player.x,y:s.player.y-72,growth:true});
    else if(e==='bombLevelUp')texts.push({text:localText('필살 Lv.{n}',{n:s.bombLevel}),sub:heroBombName(s,s.bombLevel).split(' · ').map(function(name){return localText(name);}).join(' · '),t0:t,x:s.player.x,y:s.player.y-72,growth:true});
    else if(e==='focusSkill'){if(t-lastSkillLabel>2.4){lastSkillLabel=t;texts.push({text:s.fsLast&&s.fsLast.kind==='union'?localText('시간차 공격')+' · '+localText('인과의 역전'):s.fsLast&&s.fsLast.kind==='sword'?'시간차 공격':'인과의 역전',sub:'',t0:t,x:s.player.x,y:s.player.y-34});}}
    else if(e==='bomb')bomb(s.lastBomb,t,360,640,s);
    else if(e==='bombPulse'){
      var pi=s.pulseInfo;
      if(pi){
        pulseFx(pi,s.bombLevel||1,t,heroId(s));
        if(pi.union)pulseFx(pi,s.bombLevel||1,t,'memory');
        var count=pi.union?2:1;
        for(var i=Math.max(0,bombs.length-count);i<bombs.length;i++)showPulse(bombs[i],pi,t);
      }
    }
    else if(e==='distort'){var side=(s.distorts%2)?1:-1;warps.push({x:s.player.x,y:s.player.y,t0:t,side:side,hero:heroId(s)});if(warps.length>4)warps.shift();hand+=TAU*1.25;texts.push({text:'시공 왜곡',sub:'',t0:t,x:s.player.x-side*44,y:s.player.y-22});}
  }
  function showPulse(b,pi,t){
    if(pi.index>=LAST_PULSE)b.struck=t;
    var fx=60+((pi.index*127)%240),fy=120+((pi.index*71)%240);
    if(b.kicks){
      b.kicks.push(t);
      for(var q=0;q+1<pi.targets.length&&q<16;q+=2)b.strikes.push({x:pi.targets[q],y:Math.min(470,pi.targets[q+1]),t:t,r:q+pi.index});
      if(!pi.targets.length)b.strikes.push({x:fx,y:fy,t:t,r:pi.index});
    }else if(b.hits)b.hits.push({t:t,tg:pi.targets.length?pi.targets.slice(0,16):[fx,fy]});
  }
  /* ── 시공간 왜곡: 탄이 빗겨 간 자리. 한쪽(탄이 온 쪽)으로 휘어 바깥 아래로 빠져나가는 붓 획 서너 개와 엷은 잔상(닫힌 고리 없이, 0.5초. 심사 1차: 좌우 대칭 획이 렌즈 꼴 고리로 읽힘 → 한쪽 흐름으로) ── */
  var warps=[],WARP_LIFE=.5;
  function taper(g,x0,y0,cx,cy,x1,y1,w){ // 끝이 가는 붓 획(채운 모양): 2차 곡선을 따라 가운데가 굵다
    var n=14,i,L=[],R=[];for(i=0;i<=n;i++){var u=i/n,v=1-u,x=v*v*x0+2*v*u*cx+u*u*x1,y=v*v*y0+2*v*u*cy+u*u*y1,dx=2*v*(cx-x0)+2*u*(x1-cx),dy=2*v*(cy-y0)+2*u*(y1-cy),d=Math.sqrt(dx*dx+dy*dy)||1,ww=w*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.15)),.8)*(u<.5?1:1-(u-.5)*.6);L.push(x-dy/d*ww,y+dx/d*ww);R.push(x+dy/d*ww,y-dx/d*ww);}
    g.beginPath();g.moveTo(L[0],L[1]);for(i=2;i<L.length;i+=2)g.lineTo(L[i],L[i+1]);for(i=R.length-2;i>=0;i-=2)g.lineTo(R[i],R[i+1]);g.closePath();g.fill();
  }
  function drawWarps(g,t){
    for(var i=warps.length-1;i>=0;i--){var w=warps[i],age=t-w.t0;if(age>WARP_LIFE||age<0){warps.splice(i,1);continue;}
      var u=age/WARP_LIFE,a=age<.15?1:Math.max(0,1-(age-.15)/(WARP_LIFE-.15)),ink=inkOn(),side=w.side,k,pass;
      raw(1);g.save();g.globalCompositeOperation='source-over';
      if(isSeoha(w.hero)){for(k=0;k<4;k++)timeNeedle(g,w.x+side*(16+k*8+u*20),w.y-25+k*15,-side*.4,14-k, a*.45,3,true);clockwork(g,w.x-side*18,w.y-8,8+u*4,-side*u*2,a*.45,7);g.restore();raw(-1);continue;}
      var strokes=[[side,0],[side,1],[side,2],[-side,0]]; // 탄이 온 쪽 세 획, 반대쪽 한 획(어긋나게)
      for(pass=0;pass<2;pass++)for(k=0;k<strokes.length;k++){var sd=strokes[k][0],j=strokes[k][1],far=sd!==side,wid=(far?2.6:4.6-j*.7)*(1-u*.35);
        var x0=w.x+sd*(5+j*5)+(far?sd*3:0),y0=w.y-36-j*7+(far?12:0),cx=w.x+sd*(26+j*6+u*6),cy=w.y-2+j*3,x1=w.x+sd*(34+j*7+u*28),y1=w.y+20+j*6+u*10;
        if(pass===0){g.globalAlpha=a*.5;g.fillStyle=ink?'rgba(255,253,246,1)':'rgba(0,10,20,1)';taper(g,x0,y0,cx,cy,x1,y1,wid+1.6);} // 한지색 밑칠로 얼룩 배경에서 떼어 낸다
        else{g.globalAlpha=a*(far?.7:1-j*.15);g.fillStyle=ink?'rgba(30,26,24,1)':'rgba(170,240,255,1)';taper(g,x0,y0,cx,cy,x1,y1,wid);}}
      g.globalAlpha=a*.6;g.fillStyle=ink?'rgba(30,26,24,1)':'rgba(170,240,255,1)';
      for(k=0;k<3;k++){var gx=w.x-side*(7+k*7)*(.6+u),gy=w.y-2-k*3;g.beginPath();g.ellipse(gx,gy,4.6-k*.9,8-k*1.4,0,0,TAU);g.fill();} // 반대쪽으로 밀린 잔상 세 점(영웅이 비켜 선 자리)
      g.restore();raw(-1);}
  }
  /* ── 필살기 7연타: 컷씬 뒤 일곱 번, 과녁(없으면 화면 위쪽을 훑으며) 먹 폭발이 터진다 ── */
  var pulseBursts=[];
  function pulseFx(pi,lv,t,hero){
    var tg=pi.targets,i=pi.index-1,x,y,vary=.85+((i*37)%7)/7*.3;
    if(tg.length>=2){var k=(i*2)%(tg.length-(tg.length%2||0)||2);x=tg[k];y=tg[k+1];}else{x=60+((i*127)%240);y=120+((i*71)%240);}
    y=Math.min(y,450); // 영웅·탄 구역(아래쪽)에는 터지지 않게(심사 1차)
    if(pulseBursts.length<14)pulseBursts.push({x:x,y:y,t0:t,size:(EARLY_PULSE+lv*8+(i===6?30:0))*vary,rot:i*1.3+vary,hero:hero});
    if(pops.length<30)pops.push({x:x,y:y,t0:t,size:60+lv*6,rot:i,hero:hero});
    quake=Math.max(quake,i===6?7+lv*.5:1.2+i*.12);
  }
  function drawPulses(g,t){
    if(!pulseBursts.length)return;raw(1);g.save();blend(g);
    for(var i=pulseBursts.length-1;i>=0;i--){var b=pulseBursts[i],f=(t-b.t0)*SHEETS.burst.fps;if(f>=10){pulseBursts.splice(i,1);continue;}if(f<0)continue;if(isSeoha(b.hero)){
        var K=kit(),pf=f<5?1:1-(f-5)/5;
        if(K){K.put(g,'slash',b.x,b.y,b.size*(.6+.05*f),{rot:b.rot*2+f*.22,alpha:pf*.9,tone:inkRed?RED_DARK:null});K.put(g,'gear',b.x,b.y,b.size*.24,{rot:-f*.3,alpha:pf*.9,tone:kitTone(false)});}
        else{clockwork(g,b.x,b.y,b.size*.28,b.rot+f*.18,(1-f/10)*.62,10,true);timeNeedle(g,b.x,b.y,b.rot,b.size*.5,(1-f/10)*.55,7);}}else{var M=kit();if(M){if(inkRed)M.put(g,'burst',b.x,b.y,b.size*(.3+.36*(1-Math.pow(1-f/10,3))),{rot:b.rot,alpha:.72*(f<3?1:1-(f-3)/7)*(1-.65*giveWay),tone:RED_INK});else splash(g,M,b.x,b.y,b.size*.7,f/10,b.rot,.5);}else cell(g,'burst',f,b.x,b.y,b.rot,b.size,(f<3?.8:f<8?.62:.62*(1-(f-8)/2)));}}
    g.restore();raw(-1);
  }
  /* 영웅 곁에 뜨는 작은 글 밑의 한지 한 조각(1-1 12차 준비: 바위와 먹 공격 위에서 '자동 필살 Lv.5' 가 읽히지 않았다) */
  function wordStrip(g,x,y,w,sub){
    var l=x-w/2-8,r=x+w/2+9;g.save();g.fillStyle='rgba(246,239,222,.84)';g.beginPath();g.moveTo(l+2,y-8.5);g.lineTo(x-w*.1,y-9.6);g.lineTo(r-3,y-8.8);g.lineTo(r,y-2);g.lineTo(r-2.4,y+3);g.lineTo(r-.6,y+8.2);g.lineTo(x+w*.16,y+9.4);g.lineTo(l+1,y+8.4);g.lineTo(l-1.6,y+1.5);g.lineTo(l+1.4,y-3);g.closePath();g.fill();
    if(sub){g.globalAlpha*=.7;g.fillRect(x-w*.55,y+8,w*1.1,15);}g.restore();
  }
  function wording(t){for(var i=0;i<texts.length;i++)if((texts[i].shown||texts[i].follow)&&t-texts[i].t0<1)return true;return false;} // 영웅 곁에 글이 떠 있나: 그동안 점수 글은 비켜 준다(1-2 16차 심사 UX)
  /* 글은 한 번에 하나만(1-2 23차 심사 UX "필살 Lv.4, 자동 필살 Lv.4, 무자비 낙하가 한꺼번에 뜬다"): 성장을 알리는 글은 급하지 않으니, 피할 것이나 다른 글이 있는 동안 기다렸다가 잠잠해지면 뜬다*/
  function waits(o,t,busy){if(!o.growth||o.shown)return false;if(o.born===undefined)o.born=t;if(busy||texts.some(function(q){return q!==o&&(!q.growth||q.shown);})){o.t0=t-o.born>24?-99:t;return true;}o.shown=true;o.t0=t;return false;} // 1-3: 여섯 초가 지나면 싸움 한가운데에 끼어들던 것을, 끝내 틈이 없으면 말없이 지운다(공격이 세진 것은 탄이 말한다)
  function drawTexts(g,t,above,busy){ // above: 판 아래에 보스 신호 띠가 떠 있으면 글을 영웅 머리 위로 옮긴다
    drawCutin(g,t,360,640);
    var rows=[];for(var i=texts.length-1;i>=0;i--){var o=texts[i];if(waits(o,t,busy)){if(o.t0<0)texts.splice(i,1);continue;}var age=t-o.t0,life=o.big?1.6:1.1;if(age>life){texts.splice(i,1);continue;}
      if(o.cut===undefined&&(above&&(o.follow||o.growth)||o.growth&&busy&&age>.5))o.cut=t;if(t-o.cut>.16){texts.splice(i,1);continue;} // 행동 지시나 새 공격이 뜨면 자리를 내준다
      
      var a=(age<.12?age/.12:1-Math.max(0,age-life*.6)/(life*.4))*(o.cut===undefined?1:1-(t-o.cut)/.16),y=o.y-age*16,x=Math.max(70,Math.min(290,o.x));if(o.follow&&heroAt){x=Math.max(70,Math.min(290,heroAt[0]));y=heroAt[1]<560&&!(above&&heroAt[1]>500)?heroAt[1]+62:heroAt[1]-78;}else if(o.growth&&heroAt){x=Math.max(70,Math.min(290,heroAt[0]));y=Math.max(96,heroAt[1]-72-age*10);} // 성장 글은 늘 머리 위에서 따라온다(15차: 글 조각이 영웅 머리를 덮었다). 자동 필살 글은 영웅을 따라다닌다(제자리에 두면 움직인 영웅이 덮었다)
      var up=o.big?19:13,down=o.sub?20:5;rows.forEach(function(r){if(Math.abs(r[0]-x)<150&&y+down>r[1]&&y-up<r[2])y=r[1]-down;});rows.push([x,y-up,y+down]); // 한꺼번에 뜬 글(필살과 공격이 같이 오를 때)은 겹치지 않게 위로 쌓는다. 새 글일수록 제자리다
      raw(1);g.save();g.globalAlpha=a;g.textAlign='center';g.font=(o.big?'700 20px ':'700 13px ')+SERIF;g.lineWidth=3;g.strokeStyle='rgba(255,253,246,.9)';g.fillStyle='rgba(30,26,24,1)';
      if(!inkOn()){g.strokeStyle='rgba(0,0,0,.7)';g.fillStyle='#bff6ff';}var line=localText(o.text),width=Math.min(x,360-x)*2-8;if(inkOn()&&!o.big)wordStrip(g,x,y-4.5,Math.min(width,g.measureText(line).width),o.sub);g.strokeText(line,x,y,width);g.fillText(line,x,y,width);
      if(o.sub){g.font='600 11px '+SERIF;var sub=localText(o.sub);g.strokeText(sub,x,y+15,width);g.fillText(sub,x,y+15,width);}g.restore();raw(-1);}
  }

  /* ── 구름 위 시계: 바늘은 보통 6초에 한 바퀴, 가속 4배, 둔화(저속) 4분의 1. 테두리 눈금 7개가 공격 단계만큼 짙어진다 ── */
  var hand=0,lastT=0;
  var RATE={normal:TAU/6,haste:TAU/1.5,slow:TAU/24};
  function clock(g,s,t,opacity){
    opacity=typeof opacity==='number'?Math.max(0,Math.min(1,opacity)):1;
    var dt=Math.max(0,Math.min(.1,t-lastT));lastT=t;var st=global.HapilArcade&&global.HapilArcade.clockState?global.HapilArcade.clockState(s):'normal';hand+=RATE[st]*dt;
    var p=s.player,x=p.x,y=p.y+23,r=11,lv=s.power||1,i,ink=inkOn();
    raw(1);g.save();g.globalCompositeOperation='source-over';g.globalAlpha=(s.tick<p.invulnerableUntil&&Math.floor(s.tick/4)%2&&!(ink&&poseBeat(s,t))?.45:1)*opacity;
    var K=kit(),seoha=isSeoha(heroId(s));if(K){ // 새긴 회중시계. 윤서하는 태엽 톱니가 뒤에서 거꾸로 돌고, 기억사수는 공격 단계만큼 판 둘레에 먹점이 찬다
      if(seoha)K.put(g,'gear',x,y,(r+4.5)*2,{rot:-hand*.35,alpha:.9});
      else{g.fillStyle='rgba(30,26,24,1)';for(i=0;i<lv;i++){var da=-Math.PI/2+i*TAU/7;g.beginPath();g.arc(x+Math.cos(da)*(r+4.6),y+Math.sin(da)*(r+4.6),1.5,0,TAU);g.fill();}}
      K.clock(g,x,y,r+1.5,hand-Math.PI/2,hand/12-Math.PI/2,{plate:1.1});
      g.restore();raw(-1);return;}
    if(isSeoha(heroId(s))){clockwork(g,x,y,r+3,hand*.2,.75*g.globalAlpha,12);g.strokeStyle=timeColor(false);g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(hand-Math.PI/2)*r*.75,y+Math.sin(hand-Math.PI/2)*r*.75);g.stroke();g.restore();raw(-1);return;}
    g.fillStyle=ink?'#fffdf6':'rgba(230,250,255,.92)';g.beginPath();g.ellipse(x,y,r,r*.92,0,0,TAU);g.fill(); // 시계판(구름 앞에 얹힌 작은 판)
    g.strokeStyle=ink?'rgba(30,26,24,.9)':'#1c3a48';g.lineWidth=1.5;g.lineCap='round';
    g.beginPath();for(i=0;i<14;i++){var a=-1.2+i*.2,rr=r*(1+((i*7)%3-1)*.03);if(i)g.lineTo(x+Math.cos(a*2.2)*rr,y+Math.sin(a*2.2)*rr*.92);else g.moveTo(x+Math.cos(a*2.2)*rr,y+Math.sin(a*2.2)*rr*.92);}g.stroke(); // 붓으로 그은 테(끊긴 데가 있다)
    for(i=0;i<7;i++){var ta=-Math.PI/2+i*TAU/7,on=i<lv;g.strokeStyle=on?(ink?'rgba(30,26,24,1)':'#0f7f9a'):(ink?'rgba(30,26,24,.22)':'rgba(30,60,70,.3)');g.lineWidth=on?2.4:1;
      g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x+Math.cos(ta)*(r+3.2),y+Math.sin(ta)*(r+3.2)*.92,on?1.5:1,0,TAU);g.fill();} // 눈금 일곱: 공격 단계. 판 바깥 먹점으로 빼 바늘을 가리지 않게(심사 2차)
    g.strokeStyle=ink?'rgba(30,26,24,1)':'#0b2a33';g.lineWidth=2.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(hand-Math.PI/2)*r*.72,y+Math.sin(hand-Math.PI/2)*r*.72*.92);g.stroke(); // 긴 바늘
    g.lineWidth=2.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(hand/12-Math.PI/2)*r*.45,y+Math.sin(hand/12-Math.PI/2)*r*.45*.92);g.stroke(); // 짧은 바늘
    g.fillStyle=ink?'rgba(30,26,24,1)':'#0b2a33';g.beginPath();g.arc(x,y,1.2,0,TAU);g.fill();
    g.restore();raw(-1);
  }
  /* ── 시간 둔화: 원 고리 대신 영웅 둘레를 맴도는 먹 붓끝 몇 점(단계만큼 늘고 멀리 간다). 맴도는 빠르기도 시계를 따른다 ── */
  function field(g,s,t,opacity){
    opacity=typeof opacity==='number'?Math.max(0,Math.min(1,opacity)):1;
    var A=global.HapilArcade;if(!A||!A.slowField)return;var f=A.slowField(s),R=f[0],k=f[1],p=s.player,n=2+(s.power||1),i,ink=inkOn();
    raw(1);g.save();g.globalCompositeOperation='source-over';g.lineCap='round';
    for(i=0;i<n*2;i++){var u=((t*(.18+k*.1)+i*.381966)%1),ph=i*2.39996+hand*.35+Math.sin(i*1.7)*.5,rr=R*(.25+.75*((i*.618034+u*.5)%1)),x=p.x+Math.cos(ph)*rr,y=p.y+Math.sin(ph)*rr*.9;
      if(isSeoha(heroId(s))){g.globalAlpha=Math.sin(Math.PI*u)*(.18+k*.4)*opacity;g.strokeStyle=timeColor(i%3===0);g.lineWidth=1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(ph)*4,y+Math.sin(ph)*4);g.stroke();continue;}
      // 튄 먹물 방울: 영웅 곁에서 생겨 마르며 사라진다(선을 긋지 않아 둘레 고리로 읽히지 않는다, 심사 1차). 크기·자리를 들쭉날쭉하게
      g.globalAlpha=Math.min(1,Math.sin(Math.PI*u)*(.3+k*1.1))*opacity;g.fillStyle=ink?'rgba(30,26,24,1)':'rgba(170,240,255,1)';var dr=(.7+k*2.6)*(.5+((i*.4142)%1));
      g.beginPath();g.ellipse(x,y,dr,dr*(.7+.3*((i*.31)%1)),ph,0,TAU);g.fill();if(i%3===0){g.beginPath();g.arc(x+Math.cos(ph)*dr*2.2,y+Math.sin(ph)*dr*2.2,dr*.45,0,TAU);g.fill();}}
    g.restore();raw(-1);
  }
  /* 필살기는 적 탄 아래 층에 그린다(사용자 11-26 "보기좋게 개선해": 후반 붉은 레이저 부채와 憶 이 적 탄을 가렸다. 12-24 부터 윤서하의 시계 폭풍과 박자마다 터지는 먹도 같다).
   *  앱이 drawBullets 앞에서 drawUnder 를 부르면 그 프레임은 draw 가 필살기를 다시 그리지 않는다. 부르지 않는 앱은 예전처럼 draw 가 전부 그린다. */
  var underAt=null;
  var under=null,STORM_CAP=.92,STORM_LOW=.86,STORM_RISE=.1,rayLater=null,glyphLater=null; // 憶 은 상한 층 밖에서 제 농도로 그린다(글자가 붉은 줄기에 묻히지 않게)
  function stormLevel(t,auto){var k=0;for(var n=0;n<bombs.length;n++){var o=bombs[n],a=typeof o.age==='number'?o.age:t-o.t0,life=isSeoha(o.hero)?STORM_LIFE:2.9;if(a<0||a>life)continue;k=Math.max(k,(a<.3?a/.3:a>life-.4?(life-a)/.4:1)*(auto&&o.auto?auto:1));}return k;} // 필살기가 화면에 얼마나 깔렸나(0~1): 앱이 적 탄 한지 테두리 세기로 쓴다
  /* 필살의 진하기(12-31 심사 일곱 명 중 여섯 "붉은 안개에 보스와 탄이 묻힌다"): 터지는 0.3초는 진하게, 그 뒤로는 옅은 결만 남긴다. 마지막 한 획은 이 층 밖에서 온전한 먹으로 그려 절정이 산다 */
  var giveWay=0; // 적의 예고가 떠 있는 정도(0~1). 앱이 yieldTo 로 알린다. 예고 동안 붉은 결은 절반으로 옅어지고 바늘이 끌고 간 자국은 걷힌다(12-31 4차 심사)
  /* 부른 필살이 도는 동안 영웅은 다치지 않는다: 그동안만은 예고에 길을 덜 비켜 필살이 제 색을 낸다(1-2 19차 심사 VFX·조명: 붉은 벽이 선 22스테이지에서는 같은 필살이 잿빛이었다). 무적이 끝나기 전에 다시 비킨다 */
  var ownHold=0;
  function yieldTo(v,red,safe){for(var n=0,own=false;n<bombs.length;n++)if(!bombs[n].auto)own=true;ownHold+=((safe&&own?1:0)-ownHold)*.12;giveWay=Math.max(0,Math.min(1,+v||0))*(1-.68*ownHold);redNow=!!red;}
  function stormCap(t){for(var n=0,own=!bombs.length;n<bombs.length;n++)if(!bombs[n].auto)own=true;return stormFull(t)*(1-.45*giveWay)*(own?1:.94-(.94-AUTO_THIN)*giveWay);}
  var AUTO_THIN=.74; // 맞기 직전 저절로 나간 필살: 부르지 않았으니 보스의 큰 공격과 예고가 앞선다(1-2 13차 심사)
  function stormFull(t){var v=pulseBursts.length?.5:STORM_LOW;for(var n=0;n<bombs.length;n++){var a=typeof bombs[n].age==='number'?bombs[n].age:t-bombs[n].t0;v=Math.max(v,STORM_CAP-(STORM_CAP-STORM_LOW)*Math.max(0,Math.min(1,(a-.3)/.35))+STORM_RISE*swellOf(a));}return v;}
  function swellOf(a){a=Math.max(0,Math.min(1,(a-.7)/.8));return a*a*(3-2*a);} // 필살의 가운데 토막: 마지막 한 획을 향해 점점 짙고 굵어진다(12-31 4차 심사: 가운데가 가늘어 처져 보였다)
  /* 위험 예고가 필살에 묻히지 않게(12-31 3차 심사): 곧 켜질 광선의 길 안과 영웅 몸 둘레에서는 필살의 획을 옅은 결만 남기고 걷는다. 판정과 피해는 그대로다 */
  var LANE_THIN=.68,HERO_THIN=.6;
  function thin(u,s){
    var L=s&&s.lasers||[],p=s&&s.player,i,l,c,e,w,k,q;u.save();u.globalCompositeOperation='destination-out';u.fillStyle='#000';
    for(i=0;i<L.length&&i<24;i++){l=L[i];if(!(l.age<l.warn)||!(l.width>7))continue;c=Math.cos(l.angle);e=Math.sin(l.angle);w=l.width/2+3;q=l.full?-900:0;k=Math.min(1,l.age/8);u.globalAlpha=LANE_THIN*k;
      u.beginPath();u.moveTo(l.x+c*q-e*w,l.y+e*q+c*w);u.lineTo(l.x+c*900-e*w,l.y+e*900+c*w);u.lineTo(l.x+c*900+e*w,l.y+e*900-c*w);u.lineTo(l.x+c*q+e*w,l.y+e*q-c*w);u.closePath();u.fill();}
    if(p&&u.createRadialGradient){u.globalAlpha=1;var g=u.createRadialGradient(p.x,p.y+6,10,p.x,p.y+6,62);g.addColorStop(0,'rgba(0,0,0,'+HERO_THIN+')');g.addColorStop(.45,'rgba(0,0,0,'+HERO_THIN*.8+')');g.addColorStop(1,'rgba(0,0,0,0)');u.fillStyle=g;u.fillRect(p.x-64,p.y-58,128,128);}
    u.restore();
  }
  /* 붉은색은 한 번에 한 가지 뜻만(1-1 5차 심사: 필살의 붉은 획과 붉은 예고가 섞여 어디가 위험한지 헷갈린다): 적의 예고가 떠 있는 동안 필살의 결은 옅은 먹으로 식고, 붉은색은 예고와 마지막 한 획만 쓴다 */
  var COOL=.86;
  function cool(u){if(giveWay<.02)return;u.save();u.setTransform(1,0,0,1,0,0);u.globalCompositeOperation='source-atop';u.globalAlpha=COOL*giveWay;u.fillStyle=WASH;u.fillRect(0,0,u.canvas.width,u.canvas.height);u.restore();}
  var last=null; // 방금 그린 필살 한 장: 판 위아래 여백과 끝자락 띠가 같은 장을 이어 쓴다(beyond)
  function drawUnder(g,s,t,room,hold){underAt=t;last=null;strikeShown=0;strikeAtNow=null;if(!bombs.length&&!pulseBursts.length)return;bombing=true;
    var cv=g.canvas,ok=false;try{if(cv&&cv.width&&typeof document!=='undefined'){if(!under)under=document.createElement('canvas');var tr=g.getTransform(),up=Math.ceil((room?room[0]:0)*tr.a),high=cv.height+up+Math.ceil((room?room[1]:0)*tr.a);if(under.width!==cv.width||under.height!==high){under.width=cv.width;under.height=high;}var u=under.getContext('2d');u.setTransform(1,0,0,1,0,0);u.clearRect(0,0,under.width,under.height);u.setTransform(tr.a,tr.b,tr.c,tr.d,tr.e,tr.f+up);glyphLater=[];strikeLater=[];rayLater=[];try{drawBombs(u,t,360,640,s);drawPulses(u,t);}finally{var gl=glyphLater,sl=strikeLater,rl=rayLater;glyphLater=strikeLater=rayLater=null;}cool(u);u.globalAlpha=1;rl.forEach(function(q){if(typeof q==='function'){q(u);return;}rayThin=q[9];rayBeam(u,q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],q[8]);});thin(u,s);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=stormCap(t);g.globalCompositeOperation='source-over';g.drawImage(under,0,-up);g.restore();last={t:t,up:up,cap:stormCap(t),strikes:sl,held:!!hold};for(var gi=0;gi<gl.length;gi++)drawMemoryGlyph(g,gl[gi][0],360,640,gl[gi][1]);if(!hold)for(gi=0;gi<sl.length;gi++)sl[gi](g);ok=true;}}catch(e){}
    if(!ok){drawBombs(g,t,360,640,s);drawPulses(g,t);} // 겹친 레이저가 불투명한 붉은 판이 되지 않게 한 장으로 모아 .72 로 한 번 얹는다(심사 1차: 붉은 덮개 상한)
    bombing=false;}
  function beyond(g,e,f,t){ // 판 밖으로 나간 광선과 시곗바늘이 판 끝에서 뭉툭하게 끊기지 않게 같은 장을 이어 얹는다(1-1 7차 심사). e, f 는 이 그림판에서 판의 왼쪽 위 자리(픽셀)
    if(!last||last.t!==t||!under)return;g.save();g.setTransform(1,0,0,1,e,f);g.globalAlpha=last.cap;g.globalCompositeOperation='source-over';g.drawImage(under,0,-last.up);g.restore();if(!last.held)strikes(g,t);}
  function strikes(g,t){if(last&&last.t===t)for(var i=0;i<last.strikes.length;i++)last.strikes[i](g);} // 마지막 한 획만. 절정의 한 컷에서는 앱이 다른 공격까지 다 그린 뒤 맨 위에 부른다
  var heroAt=null;
  function draw(g,s,t){if(s.player)heroAt=[s.player.x,s.player.y];takeZaps(s.zaps,t,heroId(s));takeZaps(s.memoryZaps,t,'memory');takeHits(s,t);raw(1);g.save();blend(g);drawZaps(g,t);drawPops(g,t);drawHits(g,t);g.restore();g.save();drawTimeBombs(g,s,t);drawBooms(g,t);g.restore();raw(-1);drawSkill(g,s,t);bombing=true;if(underAt!==t){drawBombs(g,t,360,640,s);drawPulses(g,t);}drawWarps(g,t);bombing=false;}
  function cutting(t){return !!(cut&&t>=cut.t0&&t-cut.t0<=CUT_LIFE);}
  function hush(t){if(!cut||cut.auto)return 0;var age=t-cut.t0,close=Math.max(0,(age-(CUT_LIFE-.16))/.16);return age<0||close>=1?0:CUT_HUSH*(1-close)*Math.min(1,age/.08);} // 필살 이름이 뜬 동안 판을 누르는 진하기: 앱이 판 밖 여백도 같은 만큼 누른다
  function shake(){var q=quake;quake=0;return q;}
  function reset(){hitSparks.length=0;hitArcs.length=0;chainArcs.length=0;chainAnchors.length=0;hitBooms.length=0;skillBolts.length=0;lastSkillLabel=-9;zaps.length=0;pops.length=0;texts.length=0;bombs.length=0;quake=0;cut=null;warps.length=0;pulseBursts.length=0;}
  function hudLine(s){var lv=s.power||1,bl=s.bombLevel||1;return {attack:lv,bomb:bl};}
  load();
  global.HapilHeroFx={wording:wording,drawUnder:drawUnder,beyond:beyond,strikes:strikes,strikeLevel:function(){return strikeShown;},strikeAt:function(){if(strikeAtNow){strikeAtNow.auto=true;for(var i=0;i<bombs.length;i++)if(!bombs[i].auto)strikeAtNow.auto=false;}return strikeAtNow;},cutting:cutting,hush:hush,yieldTo:yieldTo,poseBeat:poseBeat,poseAt:poseAt,stormLevel:stormLevel,setDim:setDim,setInkRed:setInkRed,shots:shots,draw:draw,drawTexts:drawTexts,clock:clock,field:field,onEvent:onEvent,shake:shake,reset:reset,hudLine:hudLine,SHEETS:SHEETS,
    debug:function(){return {cut:!!cut,cutHero:cut?cut.hero||'memory':null,cutName:cut?cut.name:null,warps:warps.length,zaps:zaps.length,pops:pops.length,bombs:bombs.length,texts:texts.length,ready:Object.keys(SHEETS).filter(ready)};}};
})(window);
