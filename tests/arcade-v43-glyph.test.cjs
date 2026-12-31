'use strict';
// 붓글씨 대형(12-31): 잡몹이 날며 큰 글자를 쓴다. 규칙은 docs/v43/glyph-squads.md
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const A=require('../src/arcade-v43.js'),G=require('../src/arcade-glyph-v43.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function run(stage,{hero='memory',seed=11}={}){ // 사람 손처럼 천천히 따라가며 첫 잡몹 구간들을 돈다
  const s=A.createRun({ability:7,entranceAll:true,difficulty:'normal',seed,stage,stages:1,hero,compact:true,growth:true,pacing:true,rhythm:true,hue:true,glyph:true}),notes={},segs=[];
  for(let guard=0,aim=180;guard<60*40;guard++){
    let tx=180,by=-1;for(const m of s.mobs)if(m.y>by&&m.y<500&&m.y>20){by=m.y;tx=m.x;}if(guard%15===0)aim=tx;
    s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=s.tick+999;
    A.step(s,{dx:Math.max(-2.4,Math.min(2.4,aim-s.player.x)),dy:0,focus:false});
    if(s.glyph.squads.length&&!segs.includes(s.glyph.seg))segs.push(s.glyph.seg);
    for(const e of s.events)notes[e]=(notes[e]||0)+1;s.events.length=s.cancelled.length=s.pops.length=0;
  }
  return {s,notes,segs};
}
test('every character is a known one, has no crossing plus or cross sign on its own, and every stroke stays inside the field above the hero',()=>{
  assert.equal(G.STAGE.length,A.STAGES.length);
  for(const row of G.STAGE)for(const ch of Array.from(row))assert(G.CHARS[ch],ch);
  for(const bad of ['十','七','士','土','干','千','午','牛','木','中','甲','申','田','車','大','太','天'])assert(!G.CHARS[bad],bad+' looks like a cross');
  const P={};for(const ch of Object.keys(G.CHARS))G.CHARS[ch].forEach((_,k)=>{const T=G.table(ch,k);assert(T.to>T.from&&T.len>T.to,ch+k);
    for(let d=T.from;d<=T.to;d+=6){G.at(T,d,P);assert(P.x>8&&P.x<A.WIDTH-8&&P.y>20&&P.y<400,ch+k+' '+Math.round(P.x)+','+Math.round(P.y));}
    G.at(T,0,P);assert(P.y<0||P.x<0||P.x>A.WIDTH,ch+k+' starts off screen');G.at(T,T.len,P);assert(P.x<0||P.x>A.WIDTH||P.y<0,ch+k+' leaves by a side, never down onto the hero');});
});
test('a plan uses exactly the foes of the script: none added, none lost',()=>{
  const cast=[];for(let i=0;i<23;i++)cast.push({t:i*9,kind:i%3?'a':'b',x:100,y:-20,o:{}});cast.push({t:50,kind:'boss',elite:true,x:180,y:-20,o:{}});
  for(let st=0;st<A.STAGES.length;st++)for(let w=0;w<4;w++){const p=G.plan(st,w,cast,900);assert(p);let n=0;p.list.forEach(q=>{n+=q.cast.length;assert(q.cast.length>=3);});assert.equal(n,23,st+':'+w);assert.equal(p.elites.length,1);}
  assert.equal(G.plan(0,0,cast.slice(0,2),900),null,'too few foes keep the old entrance');
});
test('without glyph:true nothing changes, and with it the same seed writes the same run',()=>{
  const plain=A.createRun({stage:0,stages:1,seed:5});assert(!plain.glyph);
  const a=run(0),b=run(0);assert.equal(a.s.score,b.s.score);assert.equal(a.s.kills,b.s.kills);assert(a.segs.length>=1);assert(a.notes.stroke>0,'strokes are won in ordinary play');
  const copy=JSON.parse(JSON.stringify(a.s.glyph));assert.deepEqual(Object.keys(copy).sort(),Object.keys(a.s.glyph).sort(),'plain data that can be copied');
});
test('killing a whole squad wins its stroke: score rises, and a missed one gives nothing',()=>{
  const s={glyph:G.create(),hero:'memory',score:0,tick:9,mobs:[],stage:'wave'},cast=[],log=[],tools={gain(){},note(_,k){log.push(k);},item(){log.push('item');}};
  for(let i=0;i<9;i++)cast.push({t:i,kind:'a',x:0,y:-20,o:{}});
  G.begin(s,3,0,1,cast,600);const g=s.glyph,make=()=>{const m={x:0,y:-20,r:9,hp:4,kind:'a',shots:0};s.mobs.push(m);return m;};
  for(let w=0;w<600;w++){s.tick++;G.step(s,w,600,60,make);}
  assert(g.squads.every(q=>q.state!==0));assert.equal(s.mobs.length,9);
  const first=s.mobs.filter(m=>m.sq===0),rest=s.mobs.filter(m=>m.sq!==0);
  first.forEach((m,i)=>{assert.equal(s.score,0);G.drop(s,m,true,tools);});assert.equal(g.squads[0].state,2);assert(s.score>=1000);assert.deepEqual(log,['stroke']);
  const had=s.score;rest.forEach(m=>G.drop(s,m,false,tools));assert.equal(s.score,had);assert(!log.includes('glyph'));assert.equal(g.run,0);
});
test('a foe that survives its stroke comes back to write it again instead of leaving alive',()=>{
  const m={d:900,shots:2,sq:0,r:9,off:0,x:0,y:0},s={glyph:G.create()};G.begin(s,1,0,1,Array.from({length:9},(_,i)=>({t:i,kind:'a',x:0,y:0,o:{}})),600);
  assert.equal(G.again(s,m),true);assert(m.d<0);assert.equal(G.again(s,m),false,'only once');
});
test('the drawing layers follow the frame-cost rules: one picture on the field, no multiply, light under foes and bullets',()=>{
  const glyph=read('src/ink-glyph-v43.js'),light=read('src/ink-light-v43.js'),app=read('src/arcade-app-v43.js'),page=read('arcade.html');
  assert(!/multiply|'lighter'/.test(glyph.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'')));assert(!/multiply|'lighter'/.test(light));
  assert(!/#c23|#b83|#a72c/i.test(glyph),'the red of danger and help is not used');
  const scene=/function scenery\(s\)\{[^\n]*/.exec(app)[0];assert(scene.indexOf('drawBackground(s);')>0&&scene.indexOf('drawBackground(s);')<scene.indexOf('drawPartLight(s);'),'the light lies on the ground picture');
  const order=['drawScenery(s);','GlyphInk.draw(','drawMobs(s);','drawBullets(s);'].map(q=>app.lastIndexOf(q));assert(order.every((v,i)=>v>0&&(!i||v>order[i-1])),String(order));
  const at=f=>page.indexOf('src/'+f+'?v=');assert(at('arcade-glyph-v43.js')>0&&at('arcade-glyph-v43.js')<at('arcade-v43.js'));for(const f of ['ink-glyph-v43.js','ink-light-v43.js'])assert(at(f)>at('ink-v43.js')&&at(f)<at('arcade-app-v43.js'));
});
test('the brush sheet and the painter agree on where every stroke picture lies',()=>{
  const py=read('tools/build-glyph-brush-v43.py'),js=read('src/ink-glyph-v43.js'),nums=t=>t.match(/\d+/g).map(Number);
  const layout=/^LAYOUT\s*=\s*\{([\s\S]*?)\n?\}/m.exec(py),cell=/CELL=\{dry:(\[\[.*?\]\]),wet:(\[\[.*?\]\]),tip:(\[\[.*?\]\])\}/.exec(js);assert(layout&&cell);
  for(const [i,k] of ['dry','wet','tip'].entries()){const row=new RegExp("'"+k+"'\\s*:\\s*(\\[.*\\])").exec(layout[1]);assert(row,k);assert.deepEqual(nums(row[1]),nums(cell[i+1]),k);}
});
test('the seventh-level character is written stroke by stroke with the same brush and stays inside the field',()=>{
  const hero=read('src/hero-memory-v43.js'),list=JSON.parse(/var MEMORY=(\[\[.*?\]\]),WRITE_A/.exec(hero)[1]);assert.equal(list.length,16,'憶 has sixteen strokes');
  const P={};for(const raw of list){const T=G.path(raw,180-116,640*.42-118,232);assert(T.to>10&&T.from===0&&T.len===T.to);for(let d=0;d<=T.to;d+=4){G.at(T,d,P);assert(P.x>40&&P.x<A.WIDTH-40&&P.y>130&&P.y<400);}}
});
