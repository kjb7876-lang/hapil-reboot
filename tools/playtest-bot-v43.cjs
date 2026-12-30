#!/usr/bin/env node
'use strict';
/* 세로판 실플레이 봇(난이도 곡선·회피 가능성 측정).
 *   node tools/playtest-bot-v43.cjs --difficulty normal --skill mid [--stage 7] [--device mobile|pc] [--jobs 4] [--variant 1] [--out file.json]
 * 실제 게임과 같은 설정(entranceAll·성장·박자)으로 스테이지를 처음부터 끝까지 돈다. 영웅은 스스로 쏘고, 봇은 움직이기만 한다.
 * 봇은 지금 상태를 복제해 17가지 움직임(8방향 × 빠름/저속 + 멈춤)을 몇 틱 앞까지 굴려 보고 고른다(키보드 속도 4.2 / 저속 1.8, 휴대폰은 엔진이 ×.85).
 *   skill top : 2틱마다 다시 고르고 40틱 앞을 본다 — 여기서도 맞으면 '사람이 피하기 어려운 곳' 후보다.
 *   skill mid : 10틱(약 0.17초)마다 고르고 24틱 앞을 본다 — 잘하는 사람 손.
 *   skill low : 0.2초 전 화면을 보고(반응 지연) 0.2초마다 고른다. 저속 미세 조작 없음 — 보통 사람 손. 스테이지별 피격 수가 난이도 곡선이다.
 *   skill novice : 0.3초 전 화면, 0.3초마다 — 서툰 손.
 * 함께 적는 pressure 는 고를 때마다 17가지 움직임 가운데 맞는 길의 비율(평균·상위 5%)이라 손 솜씨와 무관한 '조여 오는 정도'다.
 * 목숨은 줄지 않게 하고(끝까지 재려고), 필살기·시공간 왜곡은 끈다(맞은 횟수를 그대로 세려고). 사람 플레이가 아니라 재현 가능한 잣대다.
 */
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const A = require('../src/arcade-v43.js');

const SKILLS = { top: { every: 2, look: 40 }, mid: { every: 10, look: 24 }, low: { every: 12, look: 20, delay: 12, coarse: true }, novice: { every: 18, look: 18, delay: 18, coarse: true }, short: { every: 14, look: 14, coarse: true, slip: .1 } };
const DIRS = [[0, 0]];
for (let k = 0; k < 8; k++) DIRS.push([Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
const MOVES = [];
for (const d of DIRS) { MOVES.push({ dx: d[0] * 4.2, dy: d[1] * 4.2, focus: false }); if (d[0] || d[1]) MOVES.push({ dx: d[0] * 1.8, dy: d[1] * 1.8, focus: true }); }
const IDLE = { dx: 0, dy: 0, focus: false };
const HOME_Y = 640 - 120, LONG_PLANS = [[110, 46], [110, 20], [150, 92]];

function hash(text) { let n = 2166136261; text = String(text); for (let i = 0; i < text.length; i++) { n ^= text.charCodeAt(i); n = Math.imul(n, 16777619); } return n >>> 0; }
function clean(s) { s.events.length = s.cancelled.length = s.pops.length = 0; }
function guard(s) { s.player.hp = 99; s.bombs = 0; }
function hazards(s) { return s.lasers.length || s.figures.length || (s.risers && s.risers.length) || (s.floor && s.floor.pieces && s.floor.pieces.length) || (s.weapons && s.weapons.length) || (s.cannons && s.cannons.length); }
function clearance(s) {
  const p = s.player; let best = 60;
  for (let i = 0; i < s.n; i++) { const d = Math.hypot(s.bx[i] - p.x, s.by[i] - p.y); if (d < best) best = d; }
  return best;
}
function targetX(s) {
  if (s.boss.present && s.stage === 'card') return s.boss.x;
  let best = null;
  for (const m of s.mobs) if (m.y > 0 && (!best || m.y > best.y)) best = m;
  return best ? best.x : 180;
}
function roll(s, move, look, bare, hold) {
  const c = structuredClone(s), h0 = c.hits;
  for (let t = 0; t < look; t++) {
    guard(c); if (bare) c.n = 0;
    A.step(c, hold && t >= hold ? IDLE : move); clean(c);
    if (c.hits > h0) return { hit: t, state: c };
  }
  return { hit: -1, state: c };
}
function choose(s, skill, stat) {
  const long = hazards(s), tx = targetX(s);
  let best = MOVES[0], min = Infinity, blocked = 0, tried = 0;
  for (const move of MOVES) {
    if (skill.coarse && move.focus) continue;
    tried++;
    const r = roll(s, move, skill.look, false, 0);
    let score = r.hit >= 0 ? 1e6 - r.hit * 1e3 : 0;
    if (r.hit >= 0) blocked++;
    const p = r.state.player;
    score -= Math.min(40, clearance(r.state)) * 8;
    score += Math.abs(p.x - tx) * .15 + Math.abs(p.y - HOME_Y) * .3 + (move.focus ? 0 : .5);
    if (long && !move.focus) { // 광선·문양·바닥은 탄을 빼고 길게 본다: 그 방향으로 가다 멈추는 세 가지(보통·가까이·멀리) 가운데 하나라도 살면 된다
      let late = -1, safe = false;
      for (const [look, hold] of LONG_PLANS) { const q = roll(s, move, look, true, hold); if (q.hit < 0) { safe = true; break; } late = Math.max(late, q.hit); }
      if (!safe) score += (1e6 - late * 1e3) * .5;
    } else if (long) score += 2e5;
    if (score < min) { min = score; best = move; }
  }
  if (stat) stat.push(blocked / tried);
  return best;
}
function cause(before, move) {
  const c = structuredClone(before), h0 = c.hits; guard(c); c.n = 0; A.step(c, move);
  return c.hits > h0 ? 'hazard' : 'bullet';
}

function play(stage, difficulty, compact, skillName, variant, trial) {
  variant |= 0;
  const skill = SKILLS[skillName];
  const s = A.createRun({ ability: 7, entranceAll: true, difficulty, seed: hash('hapil-v43#' + difficulty + '#' + stage) || 1, stage, stages: 1, hero: 'memory', compact, growth: true, pacing: true, rhythm: true, distort: false, song: process.env.SONG !== '0' });
  const segs = new Map(), log = [];
  const speed0 = s.rules.speed, density0 = s.density; // 시험용(--press 절대값, --speed·--density 배율): 엔진 숫자를 고치기 전에 그 숫자가 체감을 얼마나 바꾸는지 본다
  const tweak = () => { if (trial && trial.press && !s.awake) s.press = trial.press; if (trial && trial.speed && !s.awake) s.rules.speed = speed0 * trial.speed; if (trial && trial.density && !s.awake) s.density = density0 * trial.density; };
  s.player.x += variant * 23 % 60 - 30; // 같은 탄막을 손만 조금 달리해 여러 번 재려는 변주(탄막 시드는 실제 게임 그대로)
  let move = IDLE, guardTicks = 0;
  const stat = [], past = [];
  let rng = hash('bot#' + stage + '#' + variant) || 1;
  while (s.stage !== 'won' && s.stage !== 'lost' && s.stageIndex === stage && s.tick < 40000) {
    guard(s); tweak();
    const quiet = !s.n && !hazards(s);
    if (quiet) { const dx = targetX(s) - s.player.x, dy = HOME_Y - s.player.y; move = { dx: Math.max(-4.2, Math.min(4.2, dx)), dy: Math.max(-4.2, Math.min(4.2, dy)), focus: false }; }
    else if ((s.tick + variant * 5) % skill.every === 0) {
      let view = s;
      if (skill.delay && past.length >= skill.delay) { view = structuredClone(past[past.length - skill.delay]); view.player.x = s.player.x; view.player.y = s.player.y; view.player.invulnerableUntil = 0; }
      move = choose(view, skill, stat);
      if (skill.slip) { rng = Math.imul(rng ^ rng >>> 15, 2246822519) + 374761393 >>> 0; if (rng / 4294967296 < skill.slip) move = MOVES[(rng >>> 8) % MOVES.length]; }
    }
    if (skill.delay) { past.push(quiet ? s : structuredClone(s)); if (past.length > skill.delay) past.shift(); }
    const hits = s.hits, seg = s.seg, segTick = s.segTick, before = s.tick < s.player.invulnerableUntil ? null : structuredClone(s);
    A.step(s, move); clean(s);
    const g = A.SEGMENTS[seg];
    if (g) {
      let row = segs.get(seg);
      if (!row) segs.set(seg, row = { seg, kind: g.kind, mid: !!g.mid, name: g.name || g.plain || g.kind, ticks: 0, hits: 0, born: 0, born0: s.enemyShotsBorn });
      row.ticks++; row.born = s.enemyShotsBorn - row.born0;
      if (s.hits > hits) { row.hits++; log.push({ seg, name: row.name, segTick, n: before ? before.n : s.n, lasers: s.lasers.length, figures: s.figures.length, x: Math.round(s.player.x), y: Math.round(s.player.y), cause: before ? cause(before, move) : '?' }); }
    }
    guardTicks++;
  }
  stat.sort((a, b) => a - b);
  const pressure = stat.length ? +(stat.reduce((a, b) => a + b, 0) / stat.length).toFixed(4) : 0, pressure95 = stat.length ? +stat[Math.floor(stat.length * .95)].toFixed(3) : 0;
  const rows = [...segs.values()].map(r => { delete r.born0; return r; });
  return { stage: stage + 1, name: A.STAGES[stage].name, difficulty, device: compact ? 'mobile' : 'pc', skill: skillName, variant, ended: s.stage, ticks: guardTicks, hits: s.hits, timeouts: s.timeouts, pressure, pressure95, born: s.enemyShotsBorn, peak: s.peak, segs: rows, log };
}

function parse(args) {
  const o = { difficulty: 'normal', skill: 'mid', device: 'mobile', jobs: 1, variant: 0 };
  for (let i = 0; i < args.length; i++) {
    const k = args[i].replace(/^--/, '');
    if (!(k in { difficulty: 1, skill: 1, device: 1, jobs: 1, stage: 1, stages: 1, out: 1, variant: 1, press: 1, speed: 1, density: 1 })) throw new Error('Unknown option ' + args[i]);
    o[k] = args[++i];
  }
  if (!SKILLS[o.skill]) throw new Error('--skill top|mid|low|novice|short');
  o.jobs = Math.max(1, o.jobs | 0);
  o.list = o.stage ? [o.stage - 1] : o.stages ? o.stages.split(',').map(v => v - 1) : A.STAGES.map((_, i) => i);
  return o;
}
function line(r) { return `${r.difficulty} ${r.device} ${r.skill} stage ${String(r.stage).padStart(2)} | ${(r.ticks / 60).toFixed(0).padStart(4)}s | hits ${String(r.hits).padStart(3)} | ${(r.hits / (r.ticks / 3600)).toFixed(2)}/min | press ${(r.pressure * 100).toFixed(1)}%/${(r.pressure95 * 100).toFixed(0)}% | born ${r.born} | timeouts ${r.timeouts} | ${r.ended}`; }

async function main() {
  const o = parse(process.argv.slice(2));
  if (o.list.length === 1 || o.jobs === 1) {
    const out = o.list.map(st => { const r = play(st, o.difficulty, o.device === 'mobile', o.skill, o.variant, { press: +o.press || 0, speed: +o.speed || 0, density: +o.density || 0 }); if (!process.send) console.log(line(r)); return r; });
    if (process.send) process.send(out); else if (o.out) fs.writeFileSync(o.out, JSON.stringify(out));
    return;
  }
  const queue = o.list.slice(), results = [];
  await Promise.all(Array.from({ length: o.jobs }, async () => {
    while (queue.length) {
      const st = queue.shift();
      const r = await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [__filename, '--difficulty', o.difficulty, '--skill', o.skill, '--device', o.device, '--variant', String(o.variant), ...(o.press ? ['--press', o.press] : []), ...(o.speed ? ['--speed', o.speed] : []), ...(o.density ? ['--density', o.density] : []), '--stage', String(st + 1)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
        let got; child.on('message', m => { got = m[0]; }); child.on('exit', code => got ? resolve(got) : reject(new Error('stage ' + (st + 1) + ' exited ' + code)));
      });
      results.push(r); console.log(line(r));
    }
  }));
  results.sort((a, b) => a.stage - b.stage);
  if (o.out) fs.writeFileSync(path.resolve(o.out), JSON.stringify(results));
  const hits = results.reduce((n, r) => n + r.hits, 0), ticks = results.reduce((n, r) => n + r.ticks, 0);
  console.log(`total ${o.difficulty} ${o.device} ${o.skill}: ${results.length} stages, ${(ticks / 3600).toFixed(1)} min, hits ${hits}, ${(hits / (ticks / 3600)).toFixed(2)}/min`);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
else module.exports = { play, choose, roll, hazards, SKILLS, MOVES, Arcade: A };
