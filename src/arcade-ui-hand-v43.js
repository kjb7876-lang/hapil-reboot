/* 12-21 UI 사람 손맛(arcade-ui-hand-v43.css 짝): 규칙 문단 "<b>낱말</b> — 본문" 에서 소제목 뒤 줄표를 지운다.
   소제목은 CSS 가 한 줄로 떼어 놓으므로 줄표가 본문 맨 앞에 혼자 남는다. 번역문도 같은 모양이라 모든 언어에 쓴다. */
(function (global) {
  'use strict';
  var doc = global.document; if (!doc) return;
  var DASH = /^\s*[—–―-]\s*/;
  function tidy() {
    var body = doc.getElementById('rules-body'); if (!body) return;
    var ps = body.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var b = ps[i].firstElementChild;
      if (!b || b.tagName !== 'B' || ps[i].firstChild !== b && String(ps[i].firstChild.nodeValue || '').trim()) continue;
      var n = b.nextSibling;
      if (n && n.nodeType === 3 && DASH.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(DASH, '');
    }
  }
  function start() {
    tidy();
    var body = doc.getElementById('rules-body');
    if (body && global.MutationObserver) new global.MutationObserver(tidy).observe(body, { childList: true });
    if (global.addEventListener) global.addEventListener('hapil-languagechange', tidy);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
  global.HapilUiHand = { tidy: tidy };
})(typeof window !== 'undefined' ? window : globalThis);
