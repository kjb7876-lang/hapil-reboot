'use strict';
// 판매 품질 1차(HR-리뷰1): 휴대폰에서 PC 키 안내 숨김, 기기 진단 복사 문구에서 내부 용어 제거.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'arcade.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(src\/arcade-i18n[^"?]+)/g)].map(m => m[1]);
const locales = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'pt-BR', 'hi', 'fr', 'id', 'vi', 'th', 'tr', 'ru', 'ar'];

function i18n() {
  const storage = new Map();
  const sandbox = {navigator: {language: 'ko-KR', languages: ['ko-KR']}, location: {search: ''}, URLSearchParams,
    localStorage: {getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val)}};
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  for (const file of scripts) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, {filename: file});
  return sandbox.HapilI18n;
}

const pcOnly = /<span class=["']?pc-only["']?>\s*<br>\s*(PC|电脑|電腦)/;

test('every language puts the PC key line in a pc-only span', () => {
  const I = i18n();
  for (const code of locales) {
    const text = I.DICT[code].controls;
    assert.match(text, pcOnly, code);
    assert.match(text, /<\/span>\s*$/, code);
  }
});

test('the default title markup wraps the PC key line too', () => {
  const note = html.match(/<p class="note" data-i18n-html="controls">([\s\S]*?)<\/p>/)[1];
  assert.match(note, pcOnly);
});

test('touch-only screens hide the PC key line', () => {
  assert.match(html, /@media\s*\(hover:\s*none\)\s*and\s*\(pointer:\s*coarse\)\s*\{[^{}]*\.pc-only\s*\{\s*display:\s*none/);
});

test('device report message uses no internal words', () => {
  const I = i18n();
  assert.doesNotMatch(I.DICT.ko.reportDone, /스레드/);
  assert.match(I.DICT.ko.reportDone, /문의|피드백/);
});
