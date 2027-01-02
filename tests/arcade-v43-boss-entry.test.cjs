const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const APP=fs.readFileSync(path.join(__dirname,'../src/arcade-app-v43.js'),'utf8');
const src=APP.slice(APP.indexOf('  var ENTRY=['),APP.indexOf('  var ARRIVE=52;'));
const {ENTRY,LAND,entryOf,entryPose}=new Function(src+';return {ENTRY:ENTRY,LAND:LAND,entryOf:entryOf,entryPose:entryPose};')();

test('잇닿은 두 보스는 같은 길로 들어오지 않고, 다섯 길이 모두 쓰인다',()=>{
  assert.deepEqual([...ENTRY].sort(),[0,1,2,3,4]);
  for(let i=0;i<60;i++)assert.notEqual(entryOf({stageIndex:i}),entryOf({stageIndex:i+1}));
});
test('들어서기가 끝나면 어느 길이든 제자리, 제 크기다',()=>{
  for(const way of ENTRY){
    const o=entryPose(1,way,200);assert.deepEqual([o.x,o.y,o.dy,o.near],[1,1,0,1]);
    const e=entryPose(.999,way,200);assert.ok(Math.abs(e.x-1)<.02&&Math.abs(e.y-1)<.02&&Math.abs(e.dy)<2,'끝에서 튀지 않는다 '+way);
  }
});
test('내리꽂히는 길은 땅에 닿을 때까지 내려오기만 하고, 닿는 순간 눌린다',()=>{
  let last=-Infinity;for(let u=0;u<LAND;u+=.02){const o=entryPose(u,4,200);assert.ok(o.dy>=last);assert.ok(o.dy<=0);last=o.dy;}
  const hit=entryPose(LAND,4,200);assert.ok(hit.y<.85&&hit.x>1.1);
});
