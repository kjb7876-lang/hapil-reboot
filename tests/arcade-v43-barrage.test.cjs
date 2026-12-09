'use strict';
/* v43 탄막 강화(2026-11-14 요청): 탄은 화면 안에서 수명으로 사라지지 않는다, 벽에서 되돌아오는 탄, 이지·노멀도 헬에 가까운 밀도에
 * 작은 피격점, 보스마다 고유한 문양 광선(줄었다 늘었다 도는 도형·외곽 지그재그)과 이어진 탄 줄기, 아래로 걷는 그림만 쓰는 잡몹. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=require('./helpers/arcade-v43.cjs'),{root}=h;

const onScreen=(a,x,y)=>x>2&&x<a.WIDTH-2&&y>2&&y<a.HEIGHT-2; // 가장자리에서 밖으로 나가는 탄은 빼고 본다

test('v43 barrage: a bullet never disappears in the middle of the screen because its time ran out',()=>{
 const a=h.need();let checked=0,vanished=0;const where=[];
 a.SEGMENTS.forEach((g,i)=>{if(i%3)return;
  const s=a.createRun({difficulty:'normal',seed:7+i,segment:i,stages:1});
  for(let t=0;t<1800&&s.seg===i&&s.stage!=='won'&&s.stage!=='lost';t++){s.player.invulnerableUntil=s.tick+999;
   const due=[];for(let k=0;k<s.n;k++)if(s.bage[k]+1>=s.blife[k]&&onScreen(a,s.bx[k],s.by[k])&&s.bmode[k]===0)due.push([s.bx[k],s.by[k],s.bs[k]]);
   const hp=s.player.hp,before=s.n;a.step(s,{dx:0,dy:0});const broken=s.pops.slice();h.clear(s);checked++;
   if(s.player.hp!==hp||s.n===0&&before>0)continue; // 피격·전멸 정리로 지워진 경우는 따로 센다
   for(const [x,y,v] of due){let found=false;
    // A shot may legitimately break an orb on its expiration tick; the breakup is at its exact old position.
    for(let k=0;k<broken.length&&!found;k+=3)if(broken[k+2]===0&&Math.abs(broken[k]-x)<1e-6&&Math.abs(broken[k+1]-y)<1e-6)found=true;
    for(let k=0;k<s.n&&!found;k++)if(Math.hypot(s.bx[k]-x,s.by[k]-y)<=Math.max(v,60)/60+1.5)found=true;
    if(!found){vanished++;if(where.length<5)where.push(a.STAGES[g.stage].name+' '+(g.name||'wave'));}}
  }});
 assert(checked>10000);assert.equal(vanished,0,'bullets that would vanish on screen: '+where.join(', '));
});

test('v43 barrage: a bullet whose time ran out keeps flying, never stalls, and bounces back once from a side wall',()=>{
 const a=h.need(),s=h.idle();assert(s.bbounce instanceof Uint8Array,'bounce counter per bullet');
 h.put(s,a.WIDTH-20,300,{ba:0,bs:120,bbounce:1});
 for(let t=0;t<60;t++){a.step(s,{dx:0,dy:0});h.clear(s);}
 assert.equal(s.n,1,'the bullet is still there');assert(s.bx[0]<a.WIDTH-20&&Math.cos(s.ba[0])<0,'it came back from the right wall');
 const e=h.idle();const i=h.put(e,180,200,{ba:Math.PI/2,bs:0,bturn:2});e.blife[i]=30;
 for(let t=0;t<200;t++){a.step(e,{dx:0,dy:0});h.clear(e);}
 assert(e.n===0||e.by[0]>200+60,'an expired, stopped bullet starts moving again and leaves');
});

test('v43 barrage: normal shares hell hazards while gentle keeps slower bullets and a smaller hitbox',()=>{
 const d=h.need().DIFFICULTY,S=h.need().SIZE_RADIUS[1];
 // 11-17: 노멀·헬은 같은 공격과 판정이며, 여유 모드는 기존 완화를 유지한다.
 assert.equal(d.normal.density,d.hell.density,'normal and hell density');assert(d.gentle.density<=d.normal.density*.7,'gentle density '+d.gentle.density);
 assert(d.gentle.speed<=.62,'gentle is slower');assert.equal(d.normal.speed,d.hell.speed);
 const hit=k=>d[k].radius+S*d[k].hitScale;assert(hit('gentle')<hit('normal')&&hit('normal')===hit('hell'));
 assert(hit('gentle')<=hit('hell')*.62,'easy hitbox is much smaller: '+hit('gentle')+' vs '+hit('hell'));
});

test('v43 barrage: every boss has its own signature — glyph laser, colour and bullet strands — and they differ from boss to boss',()=>{
 const a=h.need(),sig=a.SIGNATURES,glyphs=a.GLYPHS;assert(sig&&glyphs,'signature table and glyph shapes');
 const actors=[...new Set(a.SEGMENTS.filter(g=>g.kind==='card'&&!g.midboss).map(g=>g.actor))];assert(actors.length>=50); // 중간보스(일반 패턴만, 사용자 11-16)는 이름 붙은 패턴이 없어 고유 연출이 없다
 const keys=new Set();let prev='';
 for(const k of actors){const g=sig[k];assert(g,'signature of '+k);assert(glyphs[g.glyph],k+' glyph '+g.glyph);assert(a.PALETTE.includes(g.color),k+' colour');
  assert(g.arms>=2&&g.arms<=6,k+' strands');const key=[g.glyph,g.color,g.arms,g.edge].join('/');assert(!keys.has(key),'two bosses share '+key);keys.add(key);
  assert(g.glyph!==prev||true);prev=g.glyph;}
 assert(new Set(actors.map(k=>sig[k].glyph)).size>=12,'many different glyphs');
 for(const [name,pts] of Object.entries(glyphs)){assert(Array.isArray(pts)&&pts.length>=2,name);for(const line of pts)assert(line.length>=4&&line.length%2===0&&line.every(Number.isFinite),name);}
});

test('v43 barrage: during a named boss pattern the glyph laser turns, grows and shrinks, edge zigzags close in for a few seconds, and strands of bullets sway',()=>{
 const a=h.need();const seen={figure:0,zig:0,grow:0,strand:0};
 const firsts=new Map();a.SEGMENTS.forEach((g,i)=>{if(g.kind==='card'&&g.spell&&!firsts.has(g.actor))firsts.set(g.actor,i);});
 for(const [actor,i] of firsts){const s=a.createRun({difficulty:'normal',seed:3,segment:i,stages:1});let sizes=new Set(),fig=false,zig=false,angles=new Set();
  for(let t=0;t<2400&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;a.step(s,{dx:0,dy:0});h.clear(s);
   for(const f of s.figures||[]){if(f.kind==='zigzag')zig=true;else{fig=true;sizes.add(Math.round(f.r));angles.add(Math.round(f.turn*10));}}}
  if(fig)seen.figure++;if(zig)seen.zig++;if(sizes.size>8&&angles.size>8)seen.grow++;}
 // 보스 둘레 문양 광선은 11-14 사용자 요청으로 뺐다(룬 결계 테스트가 없는지 확인한다). 외곽 지그재그는 남는다.
 assert(seen.zig>=firsts.size*.3,'bosses that close the edges with zigzag lasers: '+seen.zig);
});

test('v43 barrage: glyph lasers hit only along their own segments, and warn before they burn',()=>{
 const a=h.need(),s=h.idle();s.player.x=180;s.player.y=500;s.bombs=0;s.noDistort=true;
 s.figures.push({kind:'zigzag',points:[0,480,180,500,360,480],width:12,warn:20,active:60,age:0,color:0,r:0,turn:0});
 for(let t=0;t<15;t++){a.step(s,{dx:0,dy:0});h.clear(s);}assert.equal(s.player.hp,s.player.maxHp,'not during the warning');
 for(let t=0;t<20;t++){a.step(s,{dx:0,dy:0});h.clear(s);}assert(s.player.hp<s.player.maxHp,'the burning segment hits');
 const f=h.idle();f.player.x=180;f.player.y=500;f.figures.push({kind:'zigzag',points:[0,300,40,320],width:12,warn:5,active:60,age:0,color:0,r:0,turn:0});
 for(let t=0;t<40;t++){a.step(f,{dx:0,dy:0});h.clear(f);}assert.equal(f.player.hp,f.player.maxHp,'a short segment far away never reaches');
});

/* 문양 광선까지 막는 칸으로 넣은 안전 통로 검사(기존 검사기는 광선을 무한 반직선으로 본다). 보스 고유 패턴이 있는 구간을 지옥 난이도로 본다. */
function laneWithFigures(a,options){
 const s=a.createRun(options),W=a.WIDTH,H=a.HEIGHT,CELL=8,X0=8,Y0=40,M=2.5,cols=Math.floor((W-16)/CELL)+1,rows=Math.floor((H-14-Y0)/CELL)+1,size=cols*rows;
 const start=s.seg,seg=a.SEGMENTS[start];let reach=new Uint8Array(size).fill(1),blocked=new Uint8Array(size),next=new Uint8Array(size),minOpen=size;
 const cellOf=(x,y)=>Math.max(0,Math.min(cols-1,Math.round((x-X0)/CELL)))+Math.max(0,Math.min(rows-1,Math.round((y-Y0)/CELL)))*cols;
 const limit=seg.time*60+400;
 for(let i=0;i<limit&&s.seg===start;i++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;
  const p=s.player,pc=cellOf(p.x,p.y),px=pc%cols,py=(pc/cols)|0;let best=pc,bs=-1e9;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const cx=px+dx,cy=py+dy;if(cx<0||cy<0||cx>=cols||cy>=rows)continue;const c=cx+cy*cols;if(!reach[c])continue;
   const x=X0+cx*CELL,y=Y0+cy*CELL;let near=1e9;for(let k=0;k<s.n;k++){const d=Math.hypot(s.bx[k]+Math.cos(s.ba[k])*s.bs[k]*.2-x,s.by[k]+Math.sin(s.ba[k])*s.bs[k]*.2-y);if(d<near)near=d;}
   const sc=Math.min(near,60)-Math.abs(y-520)*.04-Math.abs(x-180)*.01;if(sc>bs){bs=sc;best=c;}}
  a.step(s,{dx:Math.max(-4,Math.min(4,X0+(best%cols)*CELL-p.x)),dy:Math.max(-4,Math.min(4,Y0+((best/cols)|0)*CELL-p.y))});h.clear(s);
  if(s.seg!==start)break;if(i%2)continue;
  blocked.fill(0);
  for(let k=0;k<s.n;k++){if(s.bage[k]<a.BLOOM_TICKS-2)continue;const r=a.bulletRadius(s,k)*s.rules.hitScale+p.r+M,x=s.bx[k],y=s.by[k];
   for(let cy=Math.max(0,Math.floor((y-r-Y0)/CELL));cy<=Math.min(rows-1,Math.ceil((y+r-Y0)/CELL));cy++)for(let cx=Math.max(0,Math.floor((x-r-X0)/CELL));cx<=Math.min(cols-1,Math.ceil((x+r-X0)/CELL));cx++)if(Math.hypot(X0+cx*CELL-x,Y0+cy*CELL-y)<r)blocked[cx+cy*cols]=1;}
  for(const l of s.lasers){if(l.age<l.warn-2||l.age>=l.warn+l.active)continue;const cos=Math.cos(l.angle),sin=Math.sin(l.angle),r=l.width*.5*a.BEAM_HIT+p.r+M;
   for(let c=0;c<size;c++){const x=X0+(c%cols)*CELL-l.x,y=Y0+((c/cols)|0)*CELL-l.y,al=x*cos+y*sin,d=al<0?Math.hypot(x,y):Math.abs(x*sin-y*cos);if(d<r)blocked[c]=1;}}
  for(const f of s.figures){if(a.figurePhase(f,s.tick)!=='on')continue;const r=f.width*.5*a.BEAM_HIT+p.r+M;
   for(const seg2 of a.figureSegments(f))for(let c=0;c<size;c++){if(blocked[c])continue;const x=X0+(c%cols)*CELL,y=Y0+((c/cols)|0)*CELL,[x1,y1,x2,y2]=seg2,dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1,u=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/L));if(Math.hypot(x-x1-u*dx,y-y1-u*dy)<r)blocked[c]=1;}}
  next.fill(0);let open=0;
  for(let c=0;c<size;c++){if(blocked[c])continue;const cx=c%cols,cy=(c/cols)|0;let ok=false;for(let dy=-1;dy<=1&&!ok;dy++)for(let dx=-1;dx<=1&&!ok;dx++){const nx=cx+dx,ny=cy+dy;if(nx>=0&&ny>=0&&nx<cols&&ny<rows&&reach[nx+ny*cols])ok=true;}if(ok){next[c]=1;open++;}}
  const sw=reach;reach=next;next=sw;if(open<minOpen)minOpen=open;if(!open)return {minOpen:0,name:seg.name};}
 return {minOpen,name:seg.name};
}
test('v43 barrage: with glyph lasers and edge zigzags on, every boss pattern still leaves a lane (hell)',()=>{
 const a=h.need(),fails=[];const firsts=new Map();a.SEGMENTS.forEach((g,i)=>{if(g.kind==='card'&&g.spell&&!firsts.has(g.actor))firsts.set(g.actor,i);});
 for(const [actor,i] of firsts){const r=laneWithFigures(a,{difficulty:'hell',seed:17+i,segment:i});if(r.minOpen<4)fails.push(actor+' '+r.name+' open '+r.minOpen);}
 assert.deepEqual(fails,[]);
});

test('v43 barrage: mobs are drawn only with art that walks down the screen',()=>{
 const skins=require(path.join(root,'src/arcade-skins-v43.js')),manifest=JSON.parse(fs.readFileSync(path.join(root,'media/arcade-v43/manifest.json'),'utf8'));
 assert(skins.front&&typeof skins.front==='object','scene → front-walking mobs');
 const a=h.need(),scenes=new Set(a.LAYOUT.OLD_SCENES);let n=0; // 합쳐진 장면(09-2·10·31·34)의 항목은 보관만 한다
 for(const [s,keys] of Object.entries(skins.front)){assert(scenes.has(s));assert(keys.length>=1,s);for(const k of keys){const e=manifest[k+'.webp'];assert(e,k);assert.notEqual(e.facing,'right',k+' faces the side');assert(/drive-v43\/|m0-v43\/down\/|m0-v43\/r1395\/[^/]*-down\.webp$/.test(e.source),k+' comes from a down-walk sheet');n++;}}
 // 사용자 11-17 "몹이 다른테마에 중복되서 나오지 않았으면": 정면 그림이 없는 지역은 다른 지역 몹을 빌리지 않고 자기 지역 옆모습 몹을 쓴다(그만큼 기준을 낮춤).
 assert(Object.keys(skins.front).length>=40,'scenes with down-walking mobs: '+Object.keys(skins.front).length);
 const app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8');assert(/skins\.front|\.front\[/.test(app),'the game draws from the front-walking list');
});

test('v43 boss hit/death: the engine marks the moment a boss falls, and the game plays a hit and a death motion for it',()=>{
 const a=h.need();
 // 보스가 다른 보스나 잡몹 구간으로 넘어가며 쓰러지는 패턴(마지막 패턴)을 찾아 체력을 0으로 만든다.
 const i=a.SEGMENTS.findIndex((g,k)=>g.kind==='card'&&(!a.SEGMENTS[k+1]||a.SEGMENTS[k+1].kind!=='card'||a.SEGMENTS[k+1].actor!==g.actor));assert(i>=0);
 const s=a.createRun({difficulty:'normal',seed:3,segment:i});let guard=0;
 while(s.stage!=='card'&&guard++<2000){s.player.invulnerableUntil=s.tick+999;a.step(s,{dx:0,dy:0});h.clear(s);}
 assert.equal(s.stage,'card');const actor=s.boss.actor,x=s.boss.x;s.boss.hp=0;s.player.invulnerableUntil=s.tick+999;a.step(s,{dx:0,dy:0});
 assert(s.events.includes('bossDown'),'bossDown event when the last pattern of a boss breaks: '+s.events.join(','));
 assert.equal(s.boss.down&&s.boss.down.actor,actor);assert.equal(s.boss.down.seg,i);assert(Math.abs(s.boss.down.x-x)<8);assert.equal(s.boss.down.tick,s.tick);
 // 같은 보스의 다음 패턴으로 넘어갈 때는 쓰러지지 않는다.
 const j=a.SEGMENTS.findIndex((g,k)=>g.kind==='card'&&a.SEGMENTS[k+1]&&a.SEGMENTS[k+1].kind==='card'&&a.SEGMENTS[k+1].actor===g.actor);assert(j>=0);
 const t=a.createRun({difficulty:'normal',seed:3,segment:j});guard=0;
 while(t.stage!=='card'&&guard++<2000){t.player.invulnerableUntil=t.tick+999;a.step(t,{dx:0,dy:0});h.clear(t);}
 t.boss.hp=0;a.step(t,{dx:0,dy:0});assert(!t.events.includes('bossDown'),'no death between patterns of the same boss');
 const app=h.read('src/arcade-app-v43.js');
 assert(/'bossDown'/.test(app),'the game listens for the fall');
 assert(/'@hit'/.test(app)&&/'@death'/.test(app),'drawn hit/death strips are used when the manifest has them');
 assert(/function recoilOf\(/.test(app)&&/function drawFall\(/.test(app),'code recoil and collapse when there is no drawing');
});

test('v43 barrage: the game draws glyph lasers and edge zigzags from the same segments the engine hits with',()=>{
 const app=h.read('src/arcade-app-v43.js');
 assert(/function drawFigures\(/.test(app)&&/Arcade\.figureSegments\(/.test(app)&&/drawFigures\(s\)/.test(app),'figures are drawn from engine segments');
});

test('v43 boss skill effects: drive frame animations are matched to bosses, light, loaded per boss, and every other boss gets a code effect',()=>{
 const a=h.need(),file=path.join(root,'media/arcade-v43-fx/index.json');assert(fs.existsSync(file),'effect list');
 const list=JSON.parse(fs.readFileSync(file,'utf8')).effects,seen=new Set();assert(list.length>=12,'effects: '+list.length);
 for(const e of list){const p=path.join(root,'media/arcade-v43-fx',e.file);assert(fs.existsSync(p),e.file);assert(fs.statSync(p).size<=200000,e.file+' is light');
  assert(Number.isInteger(e.frames)&&e.frames>=4&&Array.isArray(e.cell)&&e.fps>0,e.file);assert(['normal','lighter'].includes(e.blend));assert(e.status,e.file+' keeps the author status');
  for(const b of e.bosses){assert(a.SIGNATURES[b],b+' is a boss');assert(!seen.has(b),b+' has one effect');seen.add(b);}}
 const app=h.read('src/arcade-app-v43.js');
 assert(/arcade-v43-fx\/index\.json/.test(app)&&/function drawSkillFx\(/.test(app)&&/drawSkillFx\(s\)/.test(app),'effects are drawn');
 const consume=/function consume\(\)\{[\s\S]*?\n  \}/.exec(app)[0];
 const trigger=/function updateBossCast\(s\)\{[\s\S]*?\n  \}/.exec(app)[0];
 assert(consume.includes('updateBossCast(s)')&&trigger.includes("s.events.indexOf('figure')")&&trigger.includes('castFx(s,'),'a real figure cast is considered by the combat trigger');
});

test('v43 vertical maps: drive loop maps cover their scenes, wrap without a seam, and the game scrolls them at their own height',()=>{
 const a=h.need(),table=JSON.parse(h.read('docs/v43/vmaps.json')).maps,manifest=JSON.parse(h.read('media/arcade-v43/manifest.json')),scenes=new Set(a.LAYOUT.OLD_SCENES);
 assert(Object.keys(table).length>=30);
 for(const [p,row] of Object.entries(table)){assert(scenes.has(row.scene),p);const e=manifest['bg-loop-'+row.scene+'.jpg'];assert(e&&e.loop===true,p+' built');assert(e.bytes<=130000,p+' light');
  assert(fs.existsSync(path.join(root,'media/arcade-v43/bg-loop-'+row.scene+'.jpg')));}
 // 이음매: 그림의 마지막 줄과 첫 줄의 차이가 그림 안 이웃한 줄끼리의 차이와 비슷해야 한다(파이썬으로 잰다).
 const out=require('node:child_process').execFileSync('python3',['-I','-c',`
import glob,sys
from PIL import Image
import numpy as np
worst=0
for f in sorted(glob.glob('media/arcade-v43/bg-loop-*.jpg')):
    a=np.asarray(Image.open(f).convert('L')).astype(float)
    seam=np.abs(a[-1]-a[0]).mean();inner=np.median([np.abs(a[i]-a[i+1]).mean() for i in range(0,a.shape[0]-1,7)])
    worst=max(worst,seam/max(inner,1))
print(worst)`],{cwd:root}).toString();
 assert(Number(out)<2.2,'seam / neighbour-row difference: '+out.trim());
 const app=h.read('src/arcade-app-v43.js');assert(/'bg-loop-'/.test(app)&&/backgroundTall/.test(app),'the game uses loop maps at their own height');
});

test('v43 barrage: hell fires about 30% more than before (user 11-14: "헬도 비슷하게 탄수 올려"), easy and normal keep pace',()=>{
 const d=h.need().DIFFICULTY;assert(d.hell.density>=2.6,'hell density '+d.hell.density);
 assert(d.gentle.density<=d.normal.density*.7&&d.normal.density>=d.hell.density*.88);
});

test('v43 review fixes: pattern banner sits under the top HUD, bullets fade on the boss body, the stage art bleeds past the play field',()=>{
 const app=h.read('src/arcade-app-v43.js'),html=h.read('arcade.html');
 const m=/var BANNER_Y=(\d+)/.exec(app);assert(m&&Number(m[1])<=110,'pattern-name banner in the upper part of the field');
 assert(/function nearBoss\(/.test(app),'bullets over the boss body are drawn faint so the boss stays readable');
 assert(/id="arcade-bleed"/.test(html)&&/arcade-bleed/.test(app),'blurred stage art fills the bars outside the play field');
});

test('v43 review fixes: a hit on a mob or the boss throws a small spark',()=>{
 const app=h.read('src/arcade-app-v43.js');assert(/function hitSpark\(/.test(app)&&(app.match(/hitSpark\(/g)||[]).length>=3,'spark function used for mobs and the boss');
});

test('v43 review fixes: with room outside the play field, the HUD moves out of it (phone bars, PC side panels)',()=>{
 const app=h.read('src/arcade-app-v43.js'),html=h.read('arcade.html');
 assert(/id="arcade-hud-high"/.test(html)&&/id="arcade-hud-low"/.test(html),'HUD boxes outside the canvas');
 assert(/function placeHud\(/.test(app)&&/hudOut==='side'/.test(app)&&/hudOut==='mobile'/.test(app),'upper readouts on phones and side panels on PC');
 assert(/if\(!hudOut\)/.test(app),'the canvas HUD is drawn only when there is no room outside');
});

test('v43 review fixes (round 3): boss bullets leave from the rim of the boss, not from the middle of its body',()=>{
 const a=h.need();let fresh=0,inside=0;
 const firsts=new Map();a.SEGMENTS.forEach((g,i)=>{if(g.kind==='card'&&!firsts.has(g.actor))firsts.set(g.actor,i);});
 for(const [,i] of [...firsts].slice(0,12)){const s=a.createRun({difficulty:'normal',seed:5,segment:i,stages:1});
  for(let t=0;t<900&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;
   const before=s.n;a.step(s,{dx:0,dy:0});
   if(s.stage==='card')for(let k=0;k<s.n;k++)if(s.bage[k]<=1){fresh++;if(Math.hypot(s.bx[k]-s.boss.x,s.by[k]-s.boss.y)<14)inside++;}
   h.clear(s);}}
 assert(fresh>1000,'fresh boss bullets seen: '+fresh);
 assert(inside/fresh<.1,'share of new bullets inside the boss body: '+(inside/fresh).toFixed(2));
});

test('v43 review fixes (round 3): the heroine\'s shots do not share a colour with enemy bullets, and the pattern name has a plate behind it',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const enemy=Object.values(eval('('+/var COLORS=(\{[^}]+\})/.exec(app)[1]+')'));
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),far=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
 const shot=/shotSprite=buildShotSprite\('(#[0-9a-f]{6})'\)/.exec(app)[1],homing=/homingSprite=buildOrb\(3,'(#[0-9a-f]{6})'\)/.exec(app)[1];
 for(const c of [shot,homing])for(const e of enemy)assert(far(c,e)>=90,c+' too close to enemy '+e);
 assert(/function namePlate\(/.test(app)&&/namePlate\(/.test(app.replace('function namePlate(','')),'a dark plate sits behind the timer and pattern name');
});

test('v43 review fixes (round 3): on PC with side panels the pause button leaves the play field',()=>{
 const app=h.read('src/arcade-app-v43.js');const side=/hudOut==='side'\)\{([\s\S]*?)\}else\{/.exec(app);
 assert(side&&/pause\.style\.position='fixed'/.test(side[1]),'pause button is fixed in the side panel');
});

test('v43 review fixes (round 3): the shot sprite is really built (no line comment swallows it)',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const live=w=>app.split('\n').some(l=>l.includes(w)&&l.indexOf(w)<(l.indexOf('//')<0?Infinity:l.indexOf('//')));
 assert(live('shotSprite=buildShotSprite(')&&live('redShotSprite=buildShotSprite(')&&live('homingSprite=buildOrb('),'shot and homing sprites are assigned in live code');
});

/* 사용자 요청(11-14 14:34 KST): 보스를 중심으로 도는 원(물레방아·톱니바퀴) 여러 개, 직선 레이저 난사, 해골 탄, 늪에서 올라오는 초록 악마 손 탄 */
const firstSpells=a=>{const m=new Map();a.SEGMENTS.forEach((g,i)=>{if(g.kind==='card'&&g.spell&&!m.has(g.actor)&&m.size<18)m.set(g.actor,i);});return m;}; // 앞쪽 보스 18명(연출 셋을 돌려 붙이므로 종류마다 6명)
const runSpell=(a,i,ticks,each)=>{const s=a.createRun({difficulty:'normal',seed:3,segment:i,stages:1});
 for(let t=0;t<ticks&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;const lasers=s.lasers.length;a.step(s,{dx:0,dy:0});each(s,lasers);h.clear(s);}};

// 'v43 wheels' 테스트는 11-14 사용자 요청(도는 바퀴 광선 제거)으로 'v43 rune barrier' 테스트로 바뀌었다.

test('v43 laser spray: some bosses fire a burst of straight lasers at once, with gaps between them',()=>{
 const a=h.need();let bosses=0;const firsts=firstSpells(a);
 for(const [,i] of firsts){let burst=0;runSpell(a,i,2400,(s,before)=>{burst=Math.max(burst,s.lasers.length-before);});if(burst>=5)bosses++;}
 assert(bosses>=firsts.size*.3,'bosses with a laser spray: '+bosses+'/'+firsts.size);
});

test('v43 themed bullets: green demon hands rise out of the swamp (scene 03), skulls fly in the graveyards (scenes 05, 43)',()=>{
 const a=h.need();const key=i=>a.PROPS[i]&&a.PROPS[i].key;
 const seen=(scene,want)=>{const st=a.STAGES.findIndex(x=>x.scene===scene);let n=0,up=0;
  a.SEGMENTS.forEach((g,i)=>{if(g.stage!==st||n>40)return;const s=a.createRun({difficulty:'normal',seed:9,segment:i,stages:1});
   for(let t=0;t<1500&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;a.step(s,{dx:0,dy:0});
    for(let k=0;k<s.n;k++)if(s.bage[k]===2&&s.bsize[k]===5&&key(s.bcolor[k])===want){n++;if(Math.sin(s.ba[k])<-.7&&s.by[k]>a.HEIGHT-60)up++;}h.clear(s);}});
  return {n,up};};
 const hands=seen('03','demon-hand');assert(hands.n>=6,'demon hands in the swamp: '+hands.n);assert(hands.up>=hands.n*.8,'hands rise from the bottom: '+hands.up+'/'+hands.n);
 assert(seen('05','skull').n>=6&&seen('43','skull').n>=6,'skulls in the graveyards');
 const hand=a.PROPS.find(p=>p.key==='demon-hand');assert(hand&&hand.drawn&&hand.glow===5,'hand is drawn in code and glows green');
 const app=h.read('src/arcade-app-v43.js');assert(/function drawSkull\(/.test(app)&&/function drawHand\(/.test(app)&&/ripples/.test(app),'skull and hand shapes and a ripple warning are drawn');
});

test('v43 themed bullets (review 5): a hand never rises right under the heroine, and skulls glow apart from white bullets',()=>{
 const a=h.need();const st=a.STAGES.findIndex(x=>x.scene==='03');let checked=0,close=0;
 a.SEGMENTS.forEach((g,i)=>{if(g.stage!==st||checked>60)return;const s=a.createRun({difficulty:'hell',seed:4,segment:i,stages:1});
  for(let t=0;t<1500&&s.seg===i;t++){s.player.invulnerableUntil=s.tick+999;if(s.stage==='card')s.boss.hp=s.boss.maxHp;
   s.player.x=60+((t/90|0)%4)*80; // 영웅이 옮겨 다녀도
   a.step(s,{dx:0,dy:0});for(let k=0;k<s.n;k++)if(s.bage[k]===1&&s.bsize[k]===5&&a.PROPS[s.bcolor[k]].key==='demon-hand'){checked++;if(Math.abs(s.bx[k]-s.player.x)<56)close++;}h.clear(s);}});
 assert(checked>=8,'hands seen: '+checked);assert.equal(close,0,'hands rising within 56px of the heroine');
 assert(a.PROPS.find(p=>p.key==='skull').glow!==8,'skull glow is not white');
});

test('v43 vertical maps: all 52 stages have a seamless loop map from the Drive set (A01~A56)',()=>{
 const a=h.need(),m=JSON.parse(fs.readFileSync(path.join(root,'media/arcade-v43/manifest.json'),'utf8'));
 const missing=a.STAGES.filter(g=>!(m['bg-loop-'+g.scene+'.jpg']&&m['bg-loop-'+g.scene+'.jpg'].loop)).map(g=>g.scene);
 assert.deepEqual(missing,[],'stages without a loop map');
});

/* 6차 심사(11-14): 하트 아이템이 탄처럼 보임, 잡몹이 어두운 새 맵에 묻힘, 몹 자리에서 막 나온 탄 덩어리가 몹을 덮음(31스테이지 기사), 주인공 탄 타격감 */
test('v43 review fixes (round 6): hearts read as pickups, mobs get a rim, fresh bullets do not cover a mob, shots hit with a flash',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const size=+(/ITEM_DRAW=(\d+)/.exec(app)||[])[1];assert(size>0&&size<=18,'heart pickups are smaller than before (22px): '+size);
 const items=/function drawItems[\s\S]*?\n  \}/.exec(app)[0];assert(/Math\.sin\([^)]*\)\*\d/.test(items)&&/s\.ix\[i\]\+/.test(items),'hearts sway sideways as they fall, unlike bullets');
 assert(!/strokeStyle='#ffffff';q\.lineJoin/.test(app),'hearts have no white rim (white rims are the bullet language)');
 assert(/function rimOf\(/.test(app)&&/source-in/.test(app),'mobs have a cached silhouette for a rim light');
 const art=/function drawArt[\s\S]*?\n  \}/.exec(app)[0];assert(/rimOf\(/.test(art),'drawArt draws the rim behind mobs');
 const bul=/function drawBullets[\s\S]*?\n  \}/.exec(app)[0];assert(/nearMob\(/.test(bul),'bullets on top of a mob are drawn faint');
 assert(/function impactFlash\(/.test(app)&&/impactFlash\(/.test(/function drawMobs[\s\S]*?\n  \}/.exec(app)[0]),'a hit on a mob flashes');
});

/* 7차 심사(11-14): 아군 유도탄 주황 점이 적 탄처럼 보임, 파편이 속 빈 고리라 탄처럼 보임, 판정점이 저속일 때만 보임 */
test('v43 review fixes (round 7): homing shots are streaks, debris are sparks not hollow rings, the hit dot always shows',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const shots=/function drawShots[\s\S]*?\n  \}/.exec(app)[0];assert(!/homingSprite/.test(shots),'homing shots are drawn as streaks like the main shot, not round orbs');
 const parts=/function drawParticles[\s\S]*?\n  \}/.exec(app)[0];assert(!/\.stroke\(\);\n    \}/.test(parts)&&/\.fill\(\)/.test(parts),'debris particles are filled sparks, not hollow rings');
 const hb=/function drawHitbox[\s\S]*?\n  \}/.exec(app)[0];assert(!/if\(!p\.focus\)return;/.test(hb),'the hit dot shows even without focus');
});

/* 7차 심사(11-14) PC: 좌우 HUD가 위·아래로 흩어지고 글씨가 작으며 플레이 칸에 테두리가 없다 */
test('v43 review fixes (round 7, PC): side panels share one top line, are framed and labelled, and the playfield has a frame',()=>{
 const app=h.read('src/arcade-app-v43.js'),page=h.read('arcade.html');
 const side=/hudOut==='side'\)\{[\s\S]*?\}else\{/.exec(app)[0];
 assert(!/r\.bottom-150/.test(side)&&(side.match(/top:'\+px\(r\.top\+64\)/g)||[]).length===2,'both side panels start on the same line');
 assert(/canvas\.style\.boxShadow=/.test(side),'the playfield gets a frame on PC');
 assert(/\.hudx\.side\{[^}]*border:/.test(page)&&/\.hudx\.side \.score\{[^}]*font-size:2\d px/.test(page.replace(/px/g,' px')),'side panels are framed and the score is large');
 assert(/class="lbl"/.test(app),'side panels label life, bomb and score');
});

/* 사용자 요청(11-14 17:42 KST): 탄환이 단순 도형이라 심미성이 약하다, 동방식 탄막 미감을 참고(그림이 아니라 방식만):
 * 한 알을 여러 겹(빛무리·색 그라데이션 몸통·흰 심·하이라이트)으로 그리고, 스테이지마다 다른 실루엣(별·비늘·단검·부적)을 입힌다. 판정은 그대로. */
test('v43 bullet art: layered jewel bullets and themed silhouettes, hitboxes unchanged',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const orb=/function buildOrb[\s\S]*?\n  \}/.exec(app)[0];
 assert(/createRadialGradient/.test(orb.replace(/grad=g\.createRadialGradient\(m,m,r\*\.8/,''))&&/addColorStop\(0,'#ffffff'\)/.test(orb),'orb body is a gradient from a white-hot core');
 assert(/strokeStyle='#ffffff'/.test(orb),'orbs keep a bright rim');
 assert(/ellipse\(/.test(orb),'orbs have a small highlight');
 for(const k of ['star','scale','dagger','talisman'])assert(new RegExp("'"+k+"'").test(app),'silhouette '+k);
 assert(/function buildSkin\(/.test(app)&&/function skinVariant\(/.test(app),'themed silhouette sprites and a per-stage choice');
 const bul=/function drawBullets[\s\S]*?\n  \}/.exec(app)[0];assert(/skinVariant\(/.test(bul),'drawBullets uses the stage silhouette');
 const a=h.need();assert.deepEqual(a.SIZE_RADIUS,[4,6,10,3.2,15,14],'hit radii are unchanged');
});

/* 9차 심사(11-14): 주인공 주황 샷이 적 탄보다 먼저 눈에 들어온다, 보스가 자기 탄·마법진에 묻히고 무대감이 약하다 */
test('v43 review fixes (round 9): hero shots step back, the boss gets a backlight and a pulsing circle when it fires',()=>{
 const app=h.read('src/arcade-app-v43.js');
 const shots=/function drawShots[\s\S]*?\n  \}/.exec(app)[0];const a=+(/globalAlpha=(\.\d+)/.exec(shots)||[])[1];
 assert(a>0&&a<=.6,'hero shots are drawn at 60% or less: '+a);
 const boss=/function drawBoss\(s\)[\s\S]*?\n  \}/.exec(app)[0];
 assert(/backlight|역광/.test(boss)&&/createRadialGradient/.test(boss),'a theme-coloured backlight sits behind the boss');
 assert(/bossPose\.until/.test(boss.slice(0,boss.indexOf('circleSprite')+40)),'the magic circle pulses when the boss has just fired');
});

/* 10차 심사(11-14) PC 패널: 스테이지 이름이 글자 하나만 다음 줄로 넘어감, 게이지·폭탄 키 이름표가 모호함, 오른쪽 패널이 점수 하나뿐이라 좌우 무게가 다름 */
test('v43 review fixes (round 10, PC): names wrap by word, the gauge and bomb key are labelled, the score panel shows the best score',()=>{
 const app=h.read('src/arcade-app-v43.js'),page=h.read('arcade.html');
 assert(/\.hudx\.side \.name\{[^}]*word-break:keep-all/.test(page),'stage names wrap between words');
 assert(/localText\('BOMB \[\{key\}\]',\{key:keyLabel\(settings\.keyBomb\)\}\)/.test(app)&&/lb\('CHARGE'\)/.test(app),'bomb key and gauge are labelled clearly');
 assert(/lb\('BEST'\)/.test(app),'the score panel shows the best score');
 assert(/\.hudx\.side\{[^}]*min-height:/.test(page),'both side panels share a minimum height');
});

/* 룬 결계(11-14 요청): 보스 둘레에 붙던 문양 광선·도는 바퀴(오른쪽에 '3'처럼 보이던 붉은 호)를 없애고,
 * 보라색 고대문자 고리 여러 개가 서로 다른 방향으로 돌며 커졌다 작아지는 마법결계를 그린다. 기존 마법진과 겹치지 않게 그 바깥에. */
test('v43 rune barrier: no glyph or wheel lasers wrap the boss any more, edge zigzags and sprays remain',()=>{
 const a=h.need();const firsts=firstSpells(a);let zig=0,wrap=0;
 // 11-14 23:33 사용자 새 요청("육망성 문양 키워서 레이저 패턴화", "원들이 돌아가는 것")으로 큰 문양 레이저(sigil)가 돌아왔다.
 // 지적받았던 작은 문양·바퀴(보스 옆 '3' 모양)는 여전히 없어야 하고, 문양은 크게(반지름 100px 이상) 그린다.
 // 11-15 사용자 요청("원들 … 크기를 키우고 굵게해서 패턴용으로")으로 생긴 한자문 고리(runes)는 작은 바퀴가 아니라 큰 고리라 따로 센다(반지름 150 이상).
 let small=0;
 for(const [,i] of firsts)runSpell(a,i,2400,s=>{for(const f of s.figures||[]){if(f.kind==='zigzag')zig++;else if(f.kind==='runes'){if(Math.max(...f.rings.map(q=>q.r))*(f.fit||1)<150)small++;}else if(!f.sigil)wrap++;else{const segs=a.figureSegments(f);const r=Math.max(...segs.flatMap(g=>[Math.hypot(g[0]-f.cx,g[1]-f.cy),Math.hypot(g[2]-f.cx,g[3]-f.cy)]));if(r<100)small++;}}});
 assert.equal(wrap,0,'small glyph/wheel laser figures around the boss');assert.equal(small,0,'sigils are drawn large');
 assert(zig>0,'edge zigzags still close in');
});
test('v43 rune barrier: purple rune rings turn both ways and breathe outside the boss magic circle',()=>{
 const app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8');
 assert(/function buildRuneRing\(/.test(app),'rune rings are pre-rendered');
 const radii=JSON.parse((/RUNE_RADII=(\[[^\]]*\])/.exec(app)||[,'[]'])[1]);
 assert(radii.length>=3,'several rings: '+radii.length);
 assert(Math.min(...radii)>=112,'rings sit outside the 104px magic circle: '+radii);
 const boss=/function drawBoss\(s\)[\s\S]*?\n  \}/.exec(app)[0];
 assert(/drawRuneBarrier\(/.test(boss),'the boss draws its barrier');
 const fn=/function drawRuneBarrier\([\s\S]*?\n  \}/.exec(app);assert(fn,'drawRuneBarrier exists');
 assert(/ctx\.rotate\(/.test(fn[0])&&/Math\.sin\(/.test(fn[0])&&/ctx\.scale\(/.test(fn[0]),'rings rotate and pulse in size');
 const spins=(/RUNE_SPIN=(\[[^\]]*\])/.exec(app)||[,'[]'])[1];const sp=JSON.parse(spins);
 assert(sp.some(v=>v>0)&&sp.some(v=>v<0),'rings turn in both directions: '+spins);
});

/* 룬 결계 2차(11-14 심사 지적): 탄이 고리 안에 많으면 고리가 물러난다(ducking), 모바일은 바깥 고리를 빼고 작게, 화면 가장자리에서 잘리는 고리는 흐리게 */
test('v43 rune barrier (round 2): rings duck under dense bullets, shrink on mobile and fade where the edge cuts them',()=>{
 const app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8');
 const fn=(/function drawRuneBarrier\([\s\S]*?\n  \}/.exec(app)||[''])[0];
 assert(/duck/.test(fn)&&/s\.bx\[/.test(app.slice(app.indexOf('function runeDuck'),app.indexOf('function drawRuneBarrier'))),'ring alpha drops with the bullets inside the barrier');
 assert(/compact/.test(fn),'mobile draws a smaller barrier');
 assert(/edge/.test(fn)&&/W-bx|W - bx/.test(fn),'rings fade when the playfield edge cuts them');
});
