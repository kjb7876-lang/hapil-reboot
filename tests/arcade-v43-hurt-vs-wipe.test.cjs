'use strict';
// 피격과 탄 지우기 구분(사용자 11-15 "맞았을때 랑 탄없앨때 차이가나게 비슷해서 헷갈림").
// 피격: 인주색(붉은) 테두리 번쩍임·영웅 둘레 금 간 고리·크게 흔들림·탄은 영웅에서 바깥으로 튀며 붉게 사라짐·둔탁하고 낮은 소리.
// 탄 지우기(패턴 깨기·잡몹 구간 끝): 한지빛 섬광·먹 흩어짐·흔들림은 작게·맑고 높은 소리.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8'),audio=fs.readFileSync(path.join(root,'src/audio-v37.js'),'utf8');
const recipe=name=>{const m=new RegExp(name+':function\\(d,l(?:,c)?\\)\\{([^\\n]*)\\},').exec(audio);assert(m,name+' recipe');return m[1];};
const tones=body=>[...body.matchAll(/tone\(d,'(\w+)',([\d.]+)/g)].map(x=>+x[2]);
test('the hurt sound is low and dull, with no bright sweep',()=>{
  const b=recipe('hurt');assert(tones(b).every(f=>f<=400),'hurt tones start low: '+tones(b));assert(!/highpass/.test(b),'no hiss on a hit');
});
test('the wipe sound is clear and high, with no low boom',()=>{
  const b=recipe('phaseBreak');assert(tones(b).every(f=>f>=500),'wipe tones are high: '+tones(b));assert(!/lowpass/.test(b),'no low rumble');
});
test('a hit paints a vermilion edge and a cracked ring around the hero, kept vermilion under the ink style',()=>{
  const m=/if\(hurtFlash>0\)\{([^\n]*)/.exec(app);assert(m,'hurt overlay');
  assert(/Ink\.raw\(1\)/.test(m[1])&&/Ink\.raw\(-1\)/.test(m[1]),'not remapped to ink');
  assert(/hurtRing/.test(m[1]),'a ring cracks around the hero');
  assert(!/255,252,244/.test(m[1]),'no paper flash on a hit');
});
test('on a hit the cleared bullets burst outward in vermilion; a wipe keeps the ink scatter and shakes little',()=>{
  assert(/hurtNow/.test(app),'consume knows a hit happened this frame');
  const brk=/else if\(e==='break'\)\{([^\n]*?)\}\n/.exec(app);assert(brk,'break handler');
  const sh=/shake=(\d+)/.exec(brk[1]);assert(sh&&+sh[1]<=4,'a wipe shakes little: '+(sh&&sh[1]));
  const hurt=/else if\(e==='hurt'\)\{([^\n]*?)\}\n/.exec(app);assert(hurt,'hurt handler');
  const hs=/shake=(\d+)/.exec(hurt[1]);assert(hs&&+hs[1]>=14,'a hit shakes hard');
});
/* 맞은 순간 판 밖 여백도 함께 어두워진다. 영웅 둘레의 빛 웅덩이가 판 끝에서 잘리지 않으려면 여백(CSS)과 판(캔버스)이 같은 중심·같은 거리로 어두워져야 한다 */
test('the page margin darkens around the same point as the field, and clears afterwards',()=>{
  const body=/  var MOOD_LIGHT=[\s\S]*?\n  function drawMood\([\s\S]*?\n  \}\n/.exec(app)[0],edge=/var RED_EDGE=(\[\[.*?\]\]),/.exec(app)[1];
  const vw=390,vh=844,W=360,H=640,box={left:0,top:75,width:390,height:693.3},el={style:{}},plain=[{width:36,height:4},{width:36,height:4}],field={},tinted=[{width:36,height:4},{width:36,height:4}],seams=[[{},0,0,W,16,plain[0],0,0,0,tinted[0]],[{},0,H-16,W,16,plain[1],0,0,0,tinted[1]]];let dye=0;
  const g=()=>({fills:[],laid:[],createRadialGradient(...a){return {at:a,stops:[],addColorStop(p,c){this.stops.push([p,c]);}};},setTransform(){},drawImage(im){this.laid.push([im,this.globalCompositeOperation,this.globalAlpha]);},fillRect(){this.fills.push([this.fillStyle,this.globalCompositeOperation,this.globalAlpha]);},save(){},restore(){}}),made=[];
  const frame={style:{}},run=(compact,s)=>new Function('canvas','hudOut','global','$','compact','screenBox','state','Ink','offscreen','seams','ctx','HURT_DARK','RED_EDGE','Hue','wingsOn',body+';return {mood:drawMood,hush:n=>{moodHush=n;},wings:on=>{wingsOn=on;moodKey="?";}};')({parentNode:frame},compact?'mobile':'side',
    {innerWidth:vw,innerHeight:vh},()=>el,compact,{x:(vw/2-box.left)*W/box.width,y:(vh/2-box.top)*H/box.height,rx:vw*.56*W/box.width,ry:vh*.56*H/box.height},s,{raw(){}},(w,h)=>{const c={width:w,height:h,c:g(),getContext(){return this.c;}};made.push(c);return c;},seams,field.g=g(),.68,JSON.parse(edge.replace(/([\[,])\./g,'$10.')),{strength:()=>dye},false);
  const s={player:{x:120,y:560}},phone=run(true,s),mood=phone.mood;mood(0,1,.5,true);
  assert.equal(el.style.opacity,1);assert.equal(el.style.backgroundColor,'transparent');
  const spot=/radial-gradient\(circle ([\d.]+)px at ([\d.]+)px ([\d.]+)px,(.*)\)$/.exec(el.style.backgroundImage),k=box.width/W;assert(spot,el.style.backgroundImage);
  assert(Math.abs(+spot[2]-(box.left+120*k))<.6&&Math.abs(+spot[3]-(box.top+560*k))<.6,'빛 웅덩이가 화면 속 영웅 자리에 있다 '+spot[2]+','+spot[3]);
  assert(Math.abs(+spot[1]-330*k)<.6);assert(/rgba\(18,16,20,0\.000\) 13\.9%/.test(spot[4])&&/rgba\(18,16,20,0\.680\) 100\.0%/.test(spot[4]),spot[4]);
  const [shade,how,much]=made[0].c.fills.at(-1);assert.deepEqual(shade.at,[120,560,46,120,560,330],'판 끝 띠도 같은 중심');assert.equal(shade.stops.at(-1)[1],'rgba(18,16,20,0.68)');
  // 띠는 여백 그림에 덮는 색을 먼저 섞고 한 번에 얹는다. 그림과 색을 따로 얹으면 옅어지는 자리에 어두운 가로줄이 남는다
  assert.deepEqual([how,much],['source-atop',1]);assert.deepEqual(made[0].c.laid.map(l=>[l[0],l[1]]),[[plain[0],'copy']]);assert.deepEqual(field.g.laid.map(l=>l[0]),made.slice(0,2),'띠마다 한 번씩만');
  const n=made.length;s.player.x=140;mood(0,.5,0,true);assert.equal(made.length,n,'맞은 동안 새 판을 만들지 않고 고쳐 쓴다');assert.equal(made[0].c.fills.at(-1)[2],.5);
  const laid=field.g.laid.length;mood(0,0,0,false);assert.equal(el.style.opacity,0,'끝나면 여백이 제 밝기로 돌아온다');assert.equal(field.g.laid.length,laid,'평소에는 얹지 않는다');
  assert(/if\(!washed\)drawSeams\(\);drawHud\(s\);/.test(app),'덮인 순간에는 평소의 띠를 겹쳐 얹지 않는다');
  // 물든 여백은 덮이는 순간에도 물든 채다(12-31 3차 심사: 필살기 순간마다 판 끝 띠만 색이 빠졌다)
  dye=.6;made[0].c.laid.length=0;mood(0,.25,0,true);assert.deepEqual(made[0].c.laid,[[plain[0],'copy',1],[tinted[0],'source-atop',.6]]);dye=0;mood(0,0,0,false);
  const side=run(false,s),pc=side.mood;pc(0,1,0,true);assert.match(el.style.backgroundColor,/^#121014ad$/);assert.equal(el.style.backgroundImage,'none');
  // PC 의 액자: 맞으면 인주색이 액자 밖까지 번지고, 판이 빛으로 비면 둘레의 검은 그림자도 걷히고, 끝나면 제 모습으로 돌아온다
  const still=()=>frame.style.boxShadow;pc(0,0,0,false);const rest=still();assert.match(rest,/rgba\(0,0,0,0\.80\)$/);assert(!/178,52,40/.test(rest));
  pc(0,1,1,true);assert.match(still(),/rgba\(178,52,40,0\.72\)/);pc(1,0,0,true);assert.match(still(),/rgba\(0,0,0,0\.00\)$/);pc(0,0,0,false);assert.equal(still(),rest);
  // 양옆 벽이 서면 금빛 액자 선은 사라지고 그림자만 남는다. 맞은 순간의 인주색은 그대로 번진다
  side.wings(true);pc(0,0,0,false);assert(!/214,180,120/.test(still()),still());pc(0,1,1,true);assert.match(still(),/rgba\(178,52,40,0\.72\)/);
  // 필살 이름이 떠 판을 한 겹 누르는 동안 여백도 같은 색으로 같은 만큼 눌린다. 더 큰 순간(맞음·격파)이 오면 그쪽을 따른다
  phone.hush(.25);mood(0,0,0,true);assert.equal(el.style.backgroundColor,'#1e1a1840');assert.equal(el.style.backgroundImage,'none');mood(1,0,0,true);assert.match(el.style.backgroundColor,/^#f2e9d6ff$/);phone.hush(0);mood(0,0,0,false);assert.equal(el.style.opacity,0);
  assert(/q\.fillStyle=spotShade\(q,p\.x,p\.y\)/.test(app),'판 안의 어둠도 같은 함수');
});
