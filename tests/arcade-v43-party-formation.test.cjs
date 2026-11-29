'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {need,idle}=require('./helpers/arcade-v43.cjs');
const A=need(),party=require('../src/arcade-party-v43.js'),trainer=require('../src/arcade-party-training-v43.js');
const formation=require('../src/arcade-party-formation-v43.js');
const side=56*Math.sqrt(3),epsilon=1e-7;
const team={companions:[{kind:'archon',slot:'front'},{kind:'drone',slot:'wing'},{kind:'archer',slot:'rear'}]};

function verify(hero,seats,height){
  const [front,wing,rear]=seats;
  assert(front.y<wing.y && wing.x>front.x && rear.x<front.x);
  for(const [i,a] of seats.entries()){
    const b=seats[(i+1)%3];
    assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-side)<epsilon);
    assert(a.x>=22-epsilon&&a.x<=338+epsilon&&a.y>=22-epsilon&&a.y<=height-22+epsilon);
    assert(Math.hypot(hero.x-a.x,hero.y-a.y)>=29-epsilon);
  }
}

test('both arena sizes preserve equal sides and leave the pilot and screen edge clear while moving',()=>{
  for(const height of [520,640]){
    const top=height===520?108:40,low=height===520?508:626;
    let center=null;
    for(const y of [top,top+18,126,245,low-48,low-20,low]){
      for(let x=8;x<=352;x+=2){
        const hero={x,y};
        center=formation.anchor(hero,360,height,center);
        const seats=Object.values(formation.offsets).map(o=>({x:center.x+o.x,y:center.y+o.y}));
        verify(hero,seats,height);
      }
    }
  }
});

test('campaign seats stay in place through a disabled ally, reserve swap and the boss clear hold',()=>{
  const s=idle({difficulty:'hell',compact:true,entranceAll:true,party:team});
  const q=s.party;q.allies[1].reform=s.tick+3;
  for(const [x,y] of [[8,626],[352,626],[352,40],[8,40]]){
    Object.assign(s.player,{x,y});s.tick++;party.update(s,{});
    verify(s.player,q.allies,640);
    if(y===626)assert(Math.max(...q.allies.map(a=>a.y))<=574+epsilon);
  }
  assert.equal(q.allies[1].reform,0);
  party.refit(s,{companions:[{kind:'drone',slot:'front'},{kind:'angel',slot:'wing'},{kind:'archon',slot:'rear'}]});
  assert.deepEqual(q.allies.map(a=>a.kind),['drone','angel','archon']);
  verify(s.player,q.allies,640);
  Object.assign(s,{stage:'bossClear',bossClear:{readyTick:s.tick+1000}});
  for(let i=0;i<90;i++){A.step(s,{dx:3,dy:3});verify(s.player,q.allies,640);}
  assert.equal(q.allies[0].damage,0);
});

test('training deploys old saves into triangle seats and reforms the ally in its own corner',()=>{
  const s=trainer.create({...team,hero:'seoha',difficulty:'hell',stage:41});
  Object.assign(s.hero,{x:9,y:508});
  for(const a of s.allies){a.x=12;a.y=490;}
  delete s.center;
  trainer.restoreRoles(s);
  verify(s.hero,s.allies,520);
  const archer=s.allies[2];archer.alive=false;archer.respawn=.05;
  for(let i=0;i<130;i++){
    trainer.step(s,i<80?{dx:1,dy:-1}:{auto:true});
    verify(s.hero,s.allies,520);
  }
  assert(archer.alive);
  const saved=JSON.parse(JSON.stringify(s));saved.players=[saved.hero,...saved.allies];
  trainer.restoreRoles(saved);
  assert.deepEqual(saved.allies.map(a=>[a.x,a.y]),s.allies.map(a=>[a.x,a.y]));
});
