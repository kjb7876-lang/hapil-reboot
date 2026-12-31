'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {createCanvas} = require('@napi-rs/canvas');
const Arcade = require('../src/arcade-v43.js');
const Native = require('../src/arcade-phase2-native-v43.js');
const {prepareAtlas, atlas} = require('./helpers/phase2-source-image.cjs');
const Early = require('./helpers/early-panels.cjs');

const priority = {};
vm.runInNewContext(fs.readFileSync('src/arcade-phase2-art-v43.js', 'utf8'), priority);
const art = {
  ...priority.HapilPhase2Art,
  ...require('../src/arcade-phase2-extra-art-v43.js'),
  ...require('../src/arcade-phase2-p1-art-v43.js'),
  ...require('../src/arcade-phase2-sheets-art-v43.js')
};

function scanFloor(state, floor, safeLane) {
  const {x, y} = state.player;
  state.player.y = floor;
  const hits = [];
  let open = 0, widest = 0;
  for (let column = 8; column <= Arcade.WIDTH - 8; column += 4) {
    state.player.x = column;
    if (Native.hit(state)) {
      assert.ok(!safeLane || column < safeLane[0] || column >= safeLane[1], 'marked escape lane');
      hits.push(column);
      open = 0;
    } else {
      open += 4;
      widest = Math.max(widest, open);
    }
  }
  state.player.x = x;
  state.player.y = y;
  return {hits, widest};
}

test('each scheduled mobile boss signature visibly threatens the lowest playable row and leaves room to dodge', async () => {
  const ctx = createCanvas(Arcade.WIDTH, Arcade.HEIGHT).getContext('2d');
  const stages = new Set(), early = await Early.prepare();
  for (let segment = 0; segment < Arcade.SEGMENTS.length; segment++) {
    const slot = Native.slotFor(segment);
    if (!slot || Arcade.offRoute(segment)) continue; // 실제 여정에서 나오는 자리에서 본다
    stages.add(slot.stage);
    if (!slot.early) for (const theme of slot.themes) await prepareAtlas(art[theme]);
    const state = Arcade.createRun({
      segment, seed:12, difficulty:'gentle', compact:true, entranceAll:true, pacing:true, growth:true, rhythm:true, distort:false
    });
    Native.fixtureAtlas(state, theme => slot.early ? early.get(theme) : atlas(art[theme]));
    state.player.y = Arcade.HEIGHT;
    Arcade.movePlayer(state, {});
    const floor = state.player.y;
    state.player.invulnerableUntil = 1e6;
    const warned = new Set(), painted = new Set();
    for (let ticks = 0; ticks < 3100 && state.seg === segment; ticks++) {
      // Keep the actor alive for a complete performance, including second themes on the same card.
      if (state.boss.present) state.boss.hp = state.boss.maxHp = 1e5;
      Arcade.step(state, {});
      const cast = Native.inspect(state);
      if (!cast?.phase) continue;
      const {theme, phase} = cast;
      if (phase === 'telegraph' && cast.local === cast.timing[0] - 1) {
        assert.equal(scanFloor(state, floor, null).hits.length, 0, theme + ' warning');
        warned.add(theme);
      } else if (phase === 'active') {
        const {hits, widest} = scanFloor(state, floor, cast.safeLane);
        assert.ok(widest >= 24, theme + ' has an open dodge lane');
        if (hits.length && !painted.has(theme)) {
          ctx.clearRect(0, 0, Arcade.WIDTH, Arcade.HEIGHT);
          assert.ok(Native.paint(ctx, state), theme);
          const rgba = ctx.getImageData(0, floor, Arcade.WIDTH, 1).data;
          if (hits.some(x => rgba[x * 4 + 3] >= 26)) painted.add(theme);
        }
      } else if (phase === 'decay' && painted.size === slot.themes.length) {
        assert.equal(scanFloor(state, floor, null).hits.length, 0, theme + ' recovery');
        break;
      }
    }
    assert.deepEqual([...warned].sort(), [...slot.themes].sort(), 'warned at ' + segment);
    assert.deepEqual([...painted].sort(), [...slot.themes].sort(), 'visible floor contact at ' + segment);
  }
  assert.equal(stages.size, Arcade.STAGES.length);
});
