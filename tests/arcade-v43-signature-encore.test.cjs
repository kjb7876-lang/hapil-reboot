'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Arcade = require('../src/arcade-v43.js');
const Native = require('../src/arcade-phase2-native-v43.js');
const sheets = require('../src/arcade-phase2-sheets-art-v43.js');
const {prepareAtlas, contact} = require('./helpers/phase2-source-image.cjs');
const {put} = require('./helpers/arcade-v43.cjs');
const Early = require('./helpers/early-panels.cjs');

const sheet = sheets['sheet-11-p2_demons'];
const primarySlots = Object.entries(Native.slots);
const slots = Arcade.SEGMENTS.map((segment, i) => Native.slotFor(i)).filter(Boolean);
// A boss performs two big attacks in one fight: its own large pieces on one card, the sheet on another.
const stageCards = slots.filter(slot => slot.stage === sheet.stage && !slot.mid);
let image, own;

test.before(async () => { image = await prepareAtlas(sheet); own = await Early.prepare(); });
const fixture = theme => theme === sheet.theme ? image : own.get(theme) || null;

test('a boss shows every one of its big attacks exactly once on the phases it really fights (사용자 12-31 "중복패턴 줄여")', () => {
  const live = slots.filter(slot => !Arcade.offRoute(slot.segment));
  const shown = new Map();
  for (const slot of live) for (const theme of slot.themes) {
    const key = [slot.stage, slot.actor, !!slot.mid, theme].join('|');
    assert.ok(!shown.has(key), key + ' repeats on ' + shown.get(key) + ' and ' + slot.segment);
    shown.set(key, slot.segment);
  }
  for (const [actor, original] of primarySlots) {
    for (const theme of original.themes) {
      const segment = shown.get([original.stage, actor, false, theme].join('|'));
      assert.ok(segment !== undefined, actor + ' never shows ' + theme);
      const card = Arcade.SEGMENTS[segment];
      assert.ok(card.kind === 'card' && !card.mid);
      assert.equal(Arcade.segArt(card), Arcade.segArt(Arcade.SEGMENTS[original.segment]));
    }
  }
});

function runCard(segment, difficulty) {
  return Arcade.createRun({
    seed: 42, difficulty, segment, compact: true, entranceAll: true,
    pacing: true, distort: false, stages: 1
  });
}

// Is there any place on the field where a hero would be hit at this tick?
function touchable(s) {
  const {x, y} = s.player;
  const point = contact((px, py) => { s.player.x = px; s.player.y = py; return Native.hit(s); });
  s.player.x = x;
  s.player.y = y;
  return point;
}

function followBoss(s) {
  // Isolate incoming player damage. Player shots, boss HP, stage clocks and enemy attacks all run normally.
  s.player.invulnerableUntil = s.tick + 2;
  const dx = s.boss.present ? Math.max(-3, Math.min(3, s.boss.x - s.player.x)) : 0;
  Arcade.step(s, {dx});
}

test('the stage 11 boss makes both of its big attacks in a mobile fight, with ordinary volleys in between', () => {
  assert.equal(stageCards.length, 2);
  assert.deepEqual(stageCards.map(slot => !!slot.sheet).sort(), [false, true]);
  const first = Arcade.SEGMENTS.findIndex(card => card.kind === 'card' && !card.mid && card.stage === sheet.stage - 1);
  for (const difficulty of ['gentle', 'normal', 'hell']) {
    const s = runCard(first, difficulty);
    Native.fixtureAtlas(s, fixture);
    const attacks = [];
    let ordinaryShots = false;
    while (s.tick < 20000 && s.stage !== 'won' && s.stage !== 'lost' && s.stageIndex === sheet.stage - 1) {
      const before = s.enemyShotsBorn;
      followBoss(s);
      const fx = Native.inspect(s);
      if (stageCards.some(slot => slot.themes.includes(fx?.theme)) && fx.phase === 'telegraph' && fx.local === 0) {
        attacks.push({segment: s.seg, theme: fx.theme, phases: new Set(), at: s.tick});
      }
      if (fx?.phase && attacks.length) attacks[attacks.length - 1].phases.add(fx.phase);
      if (fx?.phase === 'active' && fx.local % 12 === 6) attacks[attacks.length - 1].touch ||= !!touchable(s);
      if (attacks.length === 1 && !fx?.phase && s.enemyShotsBorn > before) ordinaryShots = true;
    }
    assert.equal(s.stage, 'won', difficulty + ' fight finishes with normal boss health');
    assert.deepEqual(attacks.map(cast => cast.segment), stageCards.map(slot => slot.segment), difficulty);
    assert.deepEqual(attacks.map(cast => cast.theme), stageCards.map(slot => slot.themes[0]), difficulty);
    for (const cast of attacks) {
      assert.deepEqual([...cast.phases], ['telegraph', 'active', 'decay']);
      assert.ok(cast.touch, cast.theme + ' really reaches the field');
    }
    assert.ok(ordinaryShots, difficulty + ' has a separate ordinary attack between the two');
  }
});

function atOpening(slot) {
  const s = runCard(slot.segment, 'normal');
  for (let i = 0; i < 1200 && s.stage !== 'card'; i++) followBoss(s);
  assert.equal(s.stage, 'card');
  assert.equal(s.seg, slot.segment);
  return s;
}

test('the second big attack lets an old projectile travel out of the arena, then telegraphs before doing damage', () => {
  const slot = stageCards.find(entry => entry.sheet);
  assert.ok(slot);
  const s = atOpening(slot);
  Native.fixtureAtlas(s, theme => theme === sheet.theme ? image : null);
  // Replace any initial field shots with one identifiable round travelling toward the lower edge.
  s.n = 0;
  s.bossVolley = null;
  put(s, 35, Arcade.HEIGHT - 20, {ba: Math.PI / 2, bs: 180, bage: 100});
  let lastY = s.by[0];
  followBoss(s);
  assert.equal(s.n, 1);
  assert.ok(s.by[0] > lastY);
  assert.equal(Native.inspect(s)?.phase, null);
  let warning;
  for (let i = 0; i < 200; i++) {
    if (s.n) lastY = s.by[0];
    followBoss(s);
    warning = Native.inspect(s);
    if (warning?.phase) break;
  }
  assert.ok(lastY >= Arcade.HEIGHT, 'the bullet crossed the bottom edge before removal');
  assert.equal(s.n, 0);
  assert.equal(warning?.phase, 'telegraph');
  assert.equal(warning.theme, sheet.theme);
  assert.equal(Native.hit(s), false);
});

test('an unavailable sheet or a departing actor never starts a hidden attack', () => {
  const slot = stageCards.find(entry => entry.sheet);
  assert.ok(slot);
  const s = atOpening(slot);
  Native.fixtureAtlas(s, () => null);
  const start = s.segTick;
  for (let i = 0; i < 100; i++) {
    followBoss(s);
    assert.ok(!Native.inspect(s)?.phase);
    assert.equal(Native.hit(s), false);
    assert.equal(Native.holding(s), false);
  }
  assert.ok(s.segTick > start, 'ordinary combat advances with no file');

  Native.fixtureAtlas(s, () => image);
  const info = {actor: slot.actor, stage: slot.stage, scene: slot.scene, role: slot.role, mid: false, ordinal: 1, preFire: true};
  s.boss.leaving = true;
  assert.equal(Native.step(s, info), false);
  assert.equal(Native.inspect(s), null);
  s.boss.leaving = false;
  s.boss.present = false;
  assert.equal(Native.step(s, info), false);
  assert.equal(Native.inspect(s), null);
});

test('a lethal hit during the repeat finishes the visible attack and never starts another cast on that card', () => {
  const slot = stageCards.find(entry => entry.sheet);
  assert.ok(slot);
  const s = runCard(slot.segment, 'normal');
  Native.fixtureAtlas(s, theme => theme === sheet.theme ? image : null);
  for (let i = 0; i < 1500 && Native.inspect(s)?.phase !== 'telegraph'; i++) followBoss(s);
  assert.equal(Native.inspect(s)?.phase, 'telegraph');
  // Apply a normal player-shot hit during the warning, with one HP remaining.
  s.boss.hp = 1;
  const i = s.sn++;
  s.sx[i] = s.boss.x;
  s.sy[i] = s.boss.y + 6;
  s.sspd[i] = 6;
  s.svx[i] = 0;
  followBoss(s);
  assert.ok(s.cardDown, 'the engine acknowledged lethal damage');
  assert.equal(s.boss.hp, 1);
  const {createCanvas} = require('@napi-rs/canvas');
  const ctx = createCanvas(360, 640).getContext('2d');
  const seen = [];
  const draw = new Set();
  for (let ticks = 0; ticks < 5000 && s.stage === 'card' && s.seg === slot.segment; ticks++) {
    const fx = Native.inspect(s);
    if (fx?.phase && !draw.has(fx.phase)) {
      assert.ok(Native.paint(ctx, s), fx.phase + ' is still drawn');
      draw.add(fx.phase);
    }
    if (fx?.phase && seen[seen.length - 1] !== fx.phase) seen.push(fx.phase);
    followBoss(s);
  }
  assert.deepEqual(seen, ['telegraph', 'active', 'decay']);
  assert.ok(s.stage !== 'card' || s.seg !== slot.segment, 'the defeated card advances');
});
