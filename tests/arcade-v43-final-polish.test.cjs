'use strict';
// 12-26 최종 심사에서 고친 것: 보스 머리가 판 위 안개에 묻히지 않는다, 다 깬 판의 그림, 빈 기록 줄, 큰 원본으로 구운 초상
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8'),cutText=fs.readFileSync(path.join(root,'src/arcade-bosscut-v43.js'),'utf8');

test('보스 그림은 머리 끝이 판 위쪽에 남도록 내려오고, 떠날 때와 전투 밖에서는 건드리지 않는다',()=>{
  const line=app.match(/if\(s\.stage==='card'&&!b\.leaving\)\{(var crown=[^}]+;)\}/);assert(line,'머리 자리');
  const crown=+app.match(/BOSS_CROWN=(\d+)/)[1],at=(by,tall,call,top=.43)=>Function('by','tall','call','BOSS_CROWN','crownOf','ak',line[1]+'return by;')(by,tall,call,crown,()=>top,'x');
  assert(at(60,300,null,.6)-300*.6>=crown-1e-9,'팔을 치켜든 자세의 끝까지 판 안에 든다');
  for(const tall of [165,180,307])for(const call of [null,{sy:1.055},{sy:.94}])for(const by of [60,116,156,342]){
    const y=at(by,tall,call);assert(y>=by&&y-tall*.43*(call?call.sy:1)>=crown-1e-9);if(by===342)assert.equal(y,by);}
});
test('마지막 스테이지까지 다 깬 판만 두 영웅과 제호로 끝난다',()=>{
  assert.match(app,/var end=!s\.bossOnly&&!s\.spellOnly&&stage>=Arcade\.STAGES\.length-1&&!!Cut\.finale/);
  const drawn=[],cx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='createLinearGradient'?()=>({addColorStop(){}}):(...a)=>{if(k==='drawImage')drawn.push(a);},set:(t,k,v)=>(t[k]=v,true)});
  const box={document:{createElement:()=>({getContext:()=>cx})}};Function('window','globalThis','module',cutText)(box,box,undefined);
  const art={naturalWidth:1920,naturalHeight:1080},logo={naturalWidth:1024,naturalHeight:384};
  for(const H of [170,300]){drawn.length=0;box.HapilBossCut.finale(cx,{W:360,H,art,logo});
    assert.equal(drawn.filter(a=>a[0]===art).length,2);const l=drawn.at(-1);assert.equal(l[0],logo);
    assert(l[1]>=0&&l[1]+l[3]<=360&&l[2]>=0&&l[2]+l[4]<=H,'제호가 칸 안에 든다 '+H);}
  for(const f of ['keyart-landscape','logo-hapil-brush','logo-hapil-brush-latin'])assert(fs.existsSync(path.join(root,'media/arcade-v43-ink',f+'.webp')),f);
});
test('적을 기록이 하나도 없으면 기록 줄을 비운다',()=>assert.match(app,/bl\.hidden=!s\.party&&\(!bestOne&&!practice\|\|/));
