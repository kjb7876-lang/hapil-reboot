'use strict';
/* 사용자 12-16 "전투화면에 집중하게 나머지요소는 최소화해야해": 닷츠 v6 최소 HUD.
   전투 중 화면 밖 글자는 보스 체력 줄(보스전에만)·목숨·필살 수만 남기고, PC 양옆 패널·점수·조작법·스펠 목록·초상은 없앤다.
   하트 픽업과 인주색 도움 예고는 그대로 둔다. */
const test=require('node:test'),assert=require('node:assert/strict');
const h=require('./helpers/arcade-v43.cjs');
const app=h.read('src/arcade-app-v43.js'),page=h.read('arcade.html');
const body=name=>{const i=app.indexOf('  function '+name+'(');assert(i>=0,name);let d=0,j=app.indexOf('{',i);for(;j<app.length;j++){if(app[j]==='{')d++;else if(app[j]==='}'&&--d===0)break;}return app.slice(i,j+1);};

test('minimal HUD: both HUD boxes are small pills, not side panels',()=>{
 assert.match(page,/id="arcade-hud-high" class="hudx minimal-hud"/);assert.match(page,/id="arcade-hud-low" class="hudx minimal-hud"/);
 assert.match(page,/\.hudx\.minimal-hud,html\.ink \.hudx\.minimal-hud\{[^}]*height:30px/);
 assert(!/PANEL_W/.test(app),'no side panel width');assert(!/function mobileHud\(/.test(app),'no separate phone readout block');
});
test('minimal HUD: the top pill shows only the boss HP bar, and only while a boss card is live',()=>{
 const dom=body('domHud');
 assert.match(dom,/hi\.hidden=!card/);assert.match(dom,/class="hud-boss-meter" role="progressbar"/);
 assert.match(dom,/localText\('마지막 공격'\)/);
 for(const gone of ['class="score"','class="spell"','class="route"','class="cards"','class="keys"','class="portrait"','GRAZE','STAGE'])assert(!dom.includes(gone),gone+' removed');
});
test('minimal HUD: the corner pill shows lives, and bombs only where no bomb button carries the count',()=>{
 const dom=body('domHud'),place=body('placeHud');
 assert.match(dom,/class="hud-life" role="img"/);assert.match(dom,/var bomb=hudBombBadge\?'':/);
 assert.match(place,/hudBombBadge=compact\|\|coarse\|\|hudOut==='inline'/);
});
test('minimal HUD: the field itself draws no score, graze or stock text',()=>{
 const hud=body('drawHud');
 for(const gone of ['pad(s.score)','GRAZE','stockLevels(','Spirit.drawHud(','namePlate('])assert(!hud.includes(gone),gone+' not drawn in the field');
 assert.match(hud,/domHud\(s\)/);assert.match(hud,/drawToast\(\)/,'save and notice toasts stay');
});
test('minimal HUD: the pause button stays a 44px target and floor warnings sit under it',()=>{
 assert.match(page,/#arcade-stage\[data-mode="playing"\] #arcade-pause-button\{z-index:4;min-width:44px;min-height:44px\}/);
 assert.match(body('beatsY'),/arcade-pause-button/);
});
test('minimal HUD: a hit makes the life mark jump, on a phone with torn paper behind it, and it does not replay after a pause',()=>{
 const css=h.read('src/arcade-ui-hand-v43.css');
 assert.match(app,/e==='hurt'\)\{noteSpell\(s\);lifeBeat\(\);/);assert.match(body('domHud'),/removeAttribute\('data-beat'\)/);
 const got=[],beat=new Function('$','var lifeTurn=0;'+/function lifeBeat\(\)\{[^\n]*\}/.exec(app)[0]+';return lifeBeat;')(()=>({setAttribute:(k,v)=>got.push(k+v)}));beat();beat();beat();
 assert.deepEqual(got,['data-beata','data-beatb','data-beata'],'two hits in a row both play');
 for(const n of ['a','b'])assert(css.includes('[data-at="mobile"][data-beat="'+n+'"]::before{animation:lifePaper'+n.toUpperCase()+' '),n);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{html\.ink #arcade-hud-low\[data-beat\]\{animation:none\}\}/);
});
test('minimal HUD: the boss HP bar steps back while bullets pass under it',()=>{
 const el={hidden:false,at:{},n:0,setAttribute(k,v){this.at[k]=v;this.n++;}};
 const make=(out,e)=>new Function('$','W','hudOut','var hudUnder=0;'+body('hudClear')+'return hudClear;')(()=>e,360,out),clear=make('inline',el);
 const run=(x,y)=>({n:x===undefined?0:1,bx:[x],by:[y]});
 clear(run(180,300));assert.equal(el.n,0,'nothing near: untouched');
 clear(run(180,20));assert.equal(el.at['data-under'],'1');
 for(let i=0;i<10;i++)clear(run());assert.equal(el.at['data-under'],'1','no flicker between bullets');
 for(let i=0;i<10;i++)clear(run());assert.equal(el.at['data-under'],'0');assert.equal(el.n,2,'written only when it changes');
 clear(run(20,20));assert.equal(el.at['data-under'],'0','bullets beside the bar do not matter');
 // 휴대폰은 줄이 판 밖 띠에 있다: 밑으로 지나는 탄이 없으니 흐려지지 않는다(까닭 없는 회색, 심사 12-31)
 const phone={hidden:false,n:0,setAttribute(){this.n++;}};make('mobile',phone)(run(180,20));assert.equal(phone.n,0,'on phones the bar sits outside the board and never fades');
});

test('the bloom flower steps back while a bullet or the hero is under it, and is measured only once per bloom',()=>{
  const el={hidden:false,at:{},n:0,setAttribute(k,v){this.at[k]=v;this.n++;},getBoundingClientRect(){return {left:280,top:560,right:350,bottom:630,width:70,height:70};}};
  let measured=0;const canvas={getBoundingClientRect(){measured++;return {left:0,top:0,width:360,height:640};}};
  const step=new Function('$','W','canvas','compact','var hudUnder=0,bloomBox=null,bloomWait=0,bloomUnder=0;'+body('bloomClear')+'return bloomClear;')(()=>el,360,canvas,true);
  const run=(x,y,ready=true,px=180,py=500)=>({n:x===undefined?0:1,bx:[x],by:[y],player:{x:px,y:py},hue:{ready}});
  step(run(300,600,false));assert.equal(el.n,0,'no flower, nothing written');
  for(let i=0;i<40;i++)step(run());assert.equal(el.n,0,'nothing under it: full ink');assert.equal(measured,1,'layout is read once');
  step(run(300,600));assert.equal(el.at['data-under'],'1');
  for(let i=0;i<10;i++)step(run());assert.equal(el.at['data-under'],'1','no flicker between bullets');
  for(let i=0;i<10;i++)step(run());assert.equal(el.at['data-under'],'0');
  step(run(undefined,undefined,true,320,600));assert.equal(el.at['data-under'],'1','the hero is never hidden either');
  step(run(undefined,undefined,false));assert.equal(el.at['data-under'],'0','spent: the next flower opens in full ink');
});
