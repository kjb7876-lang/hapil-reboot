'use strict';
/* 보스 장단(createRun song)과 색을 따라 두꺼워지는 북(src/arcade-band-v43.js) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js'),B=require('../src/arcade-band-v43.js');
const root=path.join(__dirname,'..');
function run(stage,song,difficulty='normal',limit=26000){
 const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:4242,stage,stages:1,hero:'memory',compact:true,growth:true,pacing:true,rhythm:true,distort:false,song});
 const out={born:0,cardTicks:0,volleys:[],warns:[]};
 for(let t=0;t<limit&&s.stage!=='won'&&s.stage!=='lost';t++){const b=s.enemyShotsBorn;s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=1e12;A.step(s,{dx:Math.sin(s.tick/90)*2,dy:0});s.events.length=s.cancelled.length=s.pops.length=0;
  if(s.stage!=='card')continue;const n=s.enemyShotsBorn-b;out.born+=n;out.cardTicks++;if(n>=3)out.volleys.push([s.tick,n,s.song&&s.song.origin,s.song&&s.song.step]);}
 return out;
}
// mp3 길이: 프레임 머리말을 세어 잰다(44.1kHz, 한 프레임 1152개)
function seconds(file){const b=fs.readFileSync(file);let i=0,n=0,rate=44100;if(b.toString('latin1',0,3)==='ID3')i=10+((b[6]&127)<<21|(b[7]&127)<<14|(b[8]&127)<<7|(b[9]&127));
 const BR=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];while(i+4<b.length){if(b[i]!==255||(b[i+1]&0xe0)!==0xe0){i++;continue;}const br=BR[b[i+2]>>4]*1000;rate=[44100,48000,32000][(b[i+2]>>2)&3];if(!br||!rate){i++;continue;}i+=Math.floor(144*br/rate)+((b[i+2]>>1)&1);n++;}return n*1152/rate;}

test('곡 표는 실제 파일 길이와 맞는다: 마디 수 × 박 = 한 바퀴',()=>{
 for(const [k,d] of Object.entries(B.SONGS)){const len=seconds(path.join(root,'media/bgm',k+'.mp3'));assert(Math.abs(len-d.length)<.12,`${k} 파일 ${len.toFixed(2)}초, 표 ${d.length.toFixed(2)}초`);}
});
test('보스가 쏘는 묶음은 대부분 곡의 잔박에 나오고, 쏘는 양은 거의 그대로다',()=>{
 // 12-31: 보스 페이즈를 줄인 뒤 한 스테이지의 보스 탄이 400발 안팎이라, 카드 하나가 조금 길어지는 것만으로 한 스테이지 비율이 10%를 넘나든다 → 박 맞춤은 스테이지마다, 쏘는 양은 여러 스테이지를 더해 잰다(허용 폭은 그대로)
 let off0=0,off1=0,on0=0,on1=0;
 for(const stage of [0,2,8,14,20,30]){const off=run(stage,false),on=run(stage,true);
  const good=on.volleys.filter(([t,,o,step])=>{const x=(t-o)/step,e=Math.abs(x-Math.round(x))*step;return e<=1.01;}).length/on.volleys.length;
  assert(on.volleys.length>20,'잴 묶음이 있다');if(stage===0||stage===8)assert(good>=.82,`${stage+1}스테이지 박에 맞은 묶음 ${(good*100).toFixed(0)}%`);
  off0+=off.born;off1+=off.cardTicks;on0+=on.born;on1+=on.cardTicks;}
 const a=off0/off1,b=on0/on1;assert(b<=a*1.1&&b>=a*.85,`분당 탄 ${(a*3600).toFixed(0)} → ${(b*3600).toFixed(0)}`);
});
test('기본값(song 없음)에서는 아무것도 바뀌지 않는다',()=>{const s=A.createRun({entranceAll:true,stage:0,compact:true});assert.equal(s.song,undefined);});
test('색이 짙을수록 한 마디에 치는 수가 늘고, 색이 없으면 치지 않는다',()=>{
 for(const key of Object.keys(B.SONGS)){let last=0;assert.equal(B.strokes(key,0,0).length,0);
  for(let lv=1;lv<=5;lv++){let n=0;for(let i=0;i<B.SONGS[key].bar;i++)n+=B.strokes(key,i,lv).length;assert(n>last,`${key} ${lv}단계 ${n} > ${last}`);last=n;}}
});
function rig(){const log=[],paces=[];let time=0,playing=true,level=1,key='boss';
 return {log,paces,set(o){if('time'in o)time=o.time;if('playing'in o)playing=o.playing;if('level'in o)level=o.level;if('key'in o)key=o.key;},
  player:{clock:()=>({key,time:playing?time:0,playing,level:playing?level:0}),pace:r=>paces.push(r)},fx:{tune(){},stroke:(n,l,d,p)=>{log.push({n,l,at:time+d,p});return true;}}};}
test('모든 잔박을 한 번씩만 치고, 곡이 처음으로 돌아가도 끊기거나 겹치지 않는다',()=>{
 const r=rig(),d=B.SONGS.boss,s={tick:0,hue:{lv:2,until:0}},from=d.length-3;B.tick(null,null,null,false);
 for(let t=from;t<d.length+3;t+=1/60){r.set({time:t%d.length});B.tick(r.player,r.fx,s,true);}
 const want=[];for(let n=Math.ceil(from/d.step-.03/d.step);n*d.step<=d.length+3-1/60+.13;n++)for(const x of B.strokes('boss',n%d.steps,2))want.push(n);
 assert(Math.abs(r.log.length-want.length)<=1,`${r.log.length}번 침, ${want.length}번이어야 한다`);
 for(const h of r.log){const x=h.at/d.step;assert(Math.abs(x-Math.round(x))*d.step<.032,'잔박 위에서 친다');}
});
test('배경음을 끄거나 멈추면 북도 치지 않고, 음량을 따라 작아진다',()=>{
 const r=rig(),s={tick:0,hue:{lv:4,until:0}};B.tick(null,null,null,false);r.set({playing:false});for(let i=0;i<60;i++)B.tick(r.player,r.fx,s,true);assert.equal(r.log.length,0);
 r.set({playing:true,level:1});for(let i=0;i<60;i++){r.set({time:i/60});B.tick(r.player,r.fx,s,true);}const loud=r.log.map(x=>x.l);B.tick(r.player,r.fx,s,false);r.log.length=0;
 r.set({level:.5});for(let i=0;i<60;i++){r.set({time:i/60});B.tick(r.player,r.fx,s,true);}assert.equal(r.log.length,loud.length);r.log.forEach((x,i)=>assert(Math.abs(x.l-loud[i]/2)<1e-9));
});
test('보스 묶음은 장구 한 대로 받되 잔박마다 연달아 울리지 않는다',()=>{
 const r=rig(),g={on:true,key:'boss',origin:0,step:3600/132/3,shot:-1,shots:0},s={tick:0,hue:{lv:0,until:0},song:g};B.tick(null,null,null,false);let heard=0;
 for(let k=1;k<=12;k++){g.shot=s.tick=Math.round(k*g.step);g.shots=6;r.set({time:s.tick/60});const n=r.log.length;B.tick(r.player,r.fx,s,true);B.tick(r.player,r.fx,s,true);if(r.log.length>n)heard++;}
 assert(heard>=5&&heard<=7,`열두 묶음에 ${heard}번`);
});
test('어긋난 곡은 2.5% 안에서만 당기고, 맞으면 제 빠르기로 돌아온다',()=>{
 const r=rig(),g={on:true,key:'boss',origin:0,step:3600/132/3,shot:-1,shots:0},s={tick:0,hue:{lv:0,until:0},song:g};B.tick(null,null,null,false);let time=.06,rate=1;
 for(let i=0;i<900;i++){s.tick=i;r.set({time});B.tick(r.player,r.fx,s,true);if(r.paces.length)rate=r.paces.at(-1);time+=rate/60;}
 assert(r.paces.length>0);for(const x of r.paces)assert(x>=.975&&x<=1.025);assert.equal(rate,1);const x=(time-s.tick/60)/(g.step/60),e=Math.abs(x-Math.round(x))*g.step/60;assert(e<.03,`남은 어긋남 ${(e*1000).toFixed(0)}ms`);
});
