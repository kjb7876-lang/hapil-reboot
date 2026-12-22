'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Arcade = require('../src/arcade-v43.js');
const BossLines = require('../src/arcade-boss-lines-v43.js');
const Story = require('../src/arcade-story-v43.js');
const Intros = require('../src/arcade-boss-intros-v43.js');
const Chapters = require('../src/arcade-chapters-v43.js');
const Heroes = require('../src/arcade-heroes-v43.js');
const Phases = require('../src/arcade-boss-phases-v43.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'arcade.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(src\/arcade-i18n[^"?]+)/g)].map(m => m[1]);
const locales = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'pt-BR', 'hi', 'fr', 'id', 'vi', 'th', 'tr', 'ru', 'ar'];
const hangul = /[가-힣]/;

function browser(languages, search = '', storage = new Map()) {
  const sandbox = {navigator: {language: languages[0], languages}, location: {search}, URLSearchParams,
    localStorage: {getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val)}};
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, {filename: file});
  return sandbox;
}

function boot(...args) {
  return browser(...args).HapilI18n;
}

function placeholders(text) {
  return [...new Set(text.match(/\{\w+\}/g) || [])].sort();
}

function checkContent(sources, label) {
  const i18n = boot(['ko-KR']);
  const expected = [...new Set(sources.filter(source => typeof source === 'string' && hangul.test(source)))];
  assert(expected.length > 0);
  for (const locale of locales.slice(1)) {
    i18n.set(locale);
    const untranslated = expected.filter(source => {
      const translated = i18n.text(source);
      return !translated || hangul.test(translated);
    });
    assert.deepEqual(untranslated, [], `${locale}: ${label}`);
  }
}

test('the device language, saved choice and explicit URL work across regional variants', () => {
  for (const [tag, code] of [['ja-JP','ja'], ['ko-KR','ko'], ['zh-CN','zh-Hans'], ['zh-TW','zh-Hant'],
    ['zh-HK','zh-Hant'], ['es-MX','es'], ['pt-BR','pt-BR'], ['hi-IN','hi'], ['en-GB','en'], ['fi-FI','en'],
    ['fr-CA','fr'], ['id-ID','id'], ['in-ID','id'], ['ms-MY','id'], ['vi-VN','vi'], ['th-TH','th'], ['tr-TR','tr'], ['ru-RU','ru'], ['ar-AE','ar'], ['ar-SA','ar']]) {
    assert.equal(boot([tag]).lang, code, tag);
  }
  const store = new Map();
  const first = boot(['ja-JP'], '', store);
  assert.deepEqual(Object.keys(first.LANGS).sort(), locales.slice().sort());
  first.set('zh-Hant');
  assert.equal(boot(['en-US'], '', store).lang, 'zh-Hant');
  assert.equal(boot(['en-US'], '?lang=es', store).lang, 'es');
});

test('all UI messages are present with the right interpolation tokens and live controls', () => {
  const i18n = boot(['ko-KR']);
  for (const code of locales) {
    const translated = i18n.DICT[code];
    const issues = [];
    for (const [key, source] of Object.entries(i18n.DICT.ko)) {
      const message = translated[key];
      if (!message || (code !== 'ko' && hangul.test(message))) issues.push(`${key} untranslated`);
      else if (placeholders(source).join() !== placeholders(message).join()) issues.push(`${key} placeholders`);
    }
    assert.deepEqual(issues, [], code);
    for (const key of ['rulesBody', 'controls', 'pauseHelp']) {
      for (const action of ['focus', 'bomb']) assert.match(translated[key], new RegExp(`data-keyl=["']?${action}\\b`), `${code}/${key}/${action}`);
    }
    for (const id of ['title-stars', 'title-stars-max', 'title-best']) assert(translated.starsBest.includes(`id="${id}"`), `${code}/${id}`);
  }
});

test('bundled source-string translations preserve every interpolation token', () => {
  const sandbox = browser(['ko-KR']);
  const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
  const policyCatalog = privacy.match(/<script src="(src\/arcade-i18n-privacy[^"?]+)/)[1];
  vm.runInContext(fs.readFileSync(path.join(root, policyCatalog), 'utf8'), sandbox);
  const issues = [];
  // Hindi (12-08) and the seven languages of 12-22 are kept outside the seven-column tables,
  // in HapilLocaleHi.text / HapilLocaleExtra[code].text keyed by the Korean source.
  const extraText = code => (code === 'hi' ? sandbox.HapilLocaleHi : sandbox.HapilLocaleExtra[code]).text;
  for (const [name, rows] of Object.entries(sandbox).filter(([name]) => name.startsWith('HapilLocale') && !['HapilLocaleUI', 'HapilLocaleHi', 'HapilLocaleExtra'].includes(name))) {
    assert(Array.isArray(rows) && rows.length, name);
    for (const tableRow of rows) {
      assert.equal(tableRow.length, 7, `${name}: ${tableRow[0]}`);
      const row = tableRow.concat(locales.slice(7).map(code => extraText(code)[tableRow[0]]));
      for (const [index, value] of row.entries()) {
        if (typeof value !== 'string' || !value.trim() || placeholders(value).join() !== placeholders(row[0]).join()) {
          issues.push(`${name}/${locales[index]}: ${row[0]} → ${value}`);
        }
      }
    }
  }
  assert.deepEqual(issues, []);
});

test('each entrance, form change, reply, and story memory has localized text', () => {
  const sources = [...BossLines.LINES, BossLines.getReply('asmodeus', 14), ...Chapters.TITLES, ...Story.FINALE.title.split(' — ')];
  const entries = [...Story.STAGES, ...Story.TRANSITIONS, Story.PROLOGUE, Story.FINALE, Chapters.PART8, ...Intros.BOSS_ENTRANCES];
  for (const entry of entries) {
    sources.push(entry.title, entry.speaker);
    for (const line of entry.lines) sources.push(line.speaker, line.text);
  }
  checkContent(sources, 'story and dialogue');
});

test('the playable stage list, enemies, named patterns, rewards, and hero weapons are available in every language', () => {
  const sources = [...Object.values(Arcade.ACTOR_TITLES), ...Phases.KINDS.map(p => p.name)];
  for (const stage of Arcade.STAGES) sources.push(stage.name, stage.reward?.name);
  for (const card of Arcade.SEGMENTS.filter(segment => segment.kind === 'card')) {
    sources.push(card.name, card.title, Arcade.ACTORS[card.actor]?.name);
  }
  for (const hero of Heroes.list()) sources.push(hero.name, hero.attackName, hero.shotLabel, ...hero.bombNames);
  checkContent(sources, 'gameplay content');
});

test('boss lines keep the meaning of the author-written originals in English and Japanese', () => {
  // 사용자 작성 정본 56줄: 12-08 대조에서 뜻이 달라져 있던 곳(환자분 호칭 빠짐, '확률론적'→'통계적', '읽혀 있다'→'수를 읽었다')이 되돌아가지 않게 한다.
  const i18n = boot(['ko-KR']);
  const expectations = [
    ['정신이 드세요, 환자분? ^^', /patient/i, /患者さん/],
    ['환자분, 문 여세요! 더 이상 그것에 손대면 안 됩니다!!!', /patient/i, /患者さん/],
    ['나는 확률론적으로 가장 나은 선택을 세상에 적용시켰을… 그뿐이다.', /probabilistic/i, /確率論/],
    ['넌 이미 읽혀 있다.', /been read/i, /読まれている/],
    ['권능이란 내가 원하는 모든 존재를 소멸시킬 수 있는 전능함이로다!', /omnipoten/i, /全能/],
    ['결핍? 그것은 돈이 부족해서 생기는 질병이라네.', /disease/i, /病/]
  ];
  for (const [source, en, ja] of expectations) {
    assert(BossLines.LINES.includes(source), source);
    i18n.set('en'); assert.match(i18n.text(source), en, source);
    i18n.set('ja'); assert.match(i18n.text(source), ja, source);
  }
});

test('translated canvas speech wraps between phrases and long HUD names wrap instead of being cut', () => {
  const app = fs.readFileSync(path.join(root, 'src/arcade-app-v43.js'), 'utf8');
  assert.match(app, /Intl\.Segmenter/, 'Japanese and Chinese speech is segmented into phrases');
  assert.match(app, /I18n\.lang!=='ko'\)\{var ph=wrapPhrases/, 'Korean keeps its original wrapping');
  assert.match(app, /querySelectorAll\('\.name:not\(\.wrap2\),\.spell'\)/, 'overflowing HUD names fall back to two lines');
  assert.match(html, /html\[lang=ja\] body\{word-break:auto-phrase\}/);
  assert.match(html, /\.mobile-boss \.spell\.wrap2\{[^}]*-webkit-line-clamp:2/);
});

test('Arabic is right-to-left; the twelve-twenty-two languages read their own files and fall back to English', () => {
  // 12-22: fr·id·vi·th·tr·ru·ar 는 arcade-i18n-<code>-v43.js(HapilLocaleExtra). 아랍어만 오른쪽→왼쪽.
  const i18n = boot(['ar-SA']);
  assert.equal(i18n.lang, 'ar');
  assert.equal(i18n.rtl, true);
  for (const code of ['fr', 'id', 'vi', 'th', 'tr', 'ru']) { i18n.set(code); assert.equal(i18n.rtl, false, code); }
  i18n.set('fr');
  assert.equal(i18n.text('보스'), i18n.EXTRA.fr.text['보스']);
  assert.equal(i18n.text('번역에 없는 문장'), '번역에 없는 문장');
  const rtl = fs.readFileSync(path.join(root, 'src/arcade-rtl-v43.js'), 'utf8');
  assert.match(rtl, /direction='rtl'/);
  assert.match(html, /canvas\{direction:ltr\}/, 'canvases keep their coordinates when the page turns RTL');
  for (const page of ['arcade.html', 'party.html', 'privacy.html']) {
    const src = fs.readFileSync(path.join(root, page), 'utf8');
    for (const code of ['fr', 'id', 'vi', 'th', 'tr', 'ru', 'ar']) assert.match(src, new RegExp(`src/arcade-i18n-${code}-v43\\.js`), `${page} ${code}`);
    assert.match(src, /src\/arcade-rtl-v43\.js/, page);
  }
});
