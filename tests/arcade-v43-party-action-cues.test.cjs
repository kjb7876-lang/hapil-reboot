'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {idle, put} = require('./helpers/arcade-v43.cjs');
const party = require('../src/arcade-party-v43.js');
const trainer = require('../src/arcade-party-training-v43.js');
require('../src/arcade-party-cues-v43.js');
const cues = global.HapilPartyCues;

test('native neural cast marks the attack actually postponed and does not announce an empty cast', () => {
  const s = idle({party:{lineage:'neural',companions:[{kind:'archon',slot:'front'}]}});
  s.stage='wave';s.tick=48;s.player.focus=true;
  party.update(s,{});
  assert.equal(cues.currentNotice(s.party,s.tick),null);
  s.player.focus=false;
  party.update(s,{});
  s.lasers.push({x:73,y:56,warn:30,age:12});
  s.player.focus=true;
  party.update(s,{});
  assert.equal(s.lasers[0].warn,96);
  assert.deepEqual([s.party.field.x,s.party.field.y],[73,56]);
  assert.equal(cues.currentNotice(s.party,s.tick).kind,'neural');
});

test('a full gauge has no recharge caption; a real shield break still marks its impact, including after the last block', () => {
  const s=idle({party:{companions:[{kind:'angel',slot:'rear'}]}}), p=s.player;
  const angel=s.party.allies[0];
  p.invulnerableUntil=0;p.hp=p.maxHp;
  s.tick=25;
  function block(charge){
    s.party.charge=charge;
    s.party.ward={x:p.x,y:p.y-30,radius:36,capacity:1,owner:angel};
    const i=put(s,p.x,p.y-30,{ba:Math.PI/2,bs:140});
    assert(party.contact(s,i,s.bx[i],s.by[i],2));
  }
  block(100);
  assert.deepEqual(s.party.wardHit,{x:p.x,y:p.y-30,from:25});
  assert.equal(s.party.ward,null);
  assert.equal(cues.currentNotice(s.party,25),null);
  block(27);
  assert.equal(s.party.charge,35);
  assert.equal(cues.currentNotice(s.party,25).kind,'charge');
});

test('training captions follow deployed skills, expire, and let a tank block or heal override ordinary fire', () => {
  const s=trainer.create({lineage:'neural',companions:[{kind:'archon',slot:'front'}]});
  s.warnings=[{id:100,x:94,y:60,kind:'rank',timeLeft:2,lead:2}];
  s.allies[0].cooldown=0;
  trainer.step(s);
  const snap=trainer.snapshot(s),delayed=snap.effects.find(e=>e.kind==='neural');
  assert(delayed);
  assert.deepEqual([delayed.endX,delayed.endY],[94,60]);
  assert.equal(snap.notice.kind,'neural');
  assert.equal(snap.notice.slot,s.allies[0].slot);
  cues.announce(s,3,'arrow',2);
  assert.equal(cues.currentNotice(s,2).kind,'neural');
  cues.announce(s,1,'guard',3);
  cues.announce(s,2,'heal',4);
  assert.equal(cues.currentNotice(s,4).kind,'heal');
  assert.equal(cues.currentNotice(s,54),null);
  cues.announce(s,3,'arrow',55);
  assert.equal(cues.currentNotice(s,55).kind,'arrow');
  cues.announce(s,3,'arrow',111);
  assert.equal(cues.currentNotice(s,111),null);
});
