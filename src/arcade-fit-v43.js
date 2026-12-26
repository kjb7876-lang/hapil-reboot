/* 12-22 사용자 "휠등최소화하고": 메뉴를 한 화면에 담는다(스타일은 arcade-ui-hand-v43.css 끝 '한 화면' 묶음).
   - 시작 화면: 자주 쓰는 여섯만 남기고 언어·소리·규칙·구간 연습·안내·저작권 줄은 '설정·더 보기' 창으로 옮긴다.
   - 일시정지: 소리·화면 / 능력·조작 두 쪽으로 나눈다.  - 규칙: 책처럼 쪽을 넘긴다(단추·밀기·휠·방향키).
   요소는 만들지 않고 옮기기만 하므로 id·이벤트·번역 표시는 그대로다. 이 파일이 없으면 예전처럼 긴 화면으로 선다. */
(function (global) {
  'use strict';
  var doc = global.document; if (!doc || !doc.getElementById) return;
  function $(id) { return doc.getElementById(id); }
  function text(s, v) { return global.HapilI18n ? global.HapilI18n.text(s, v) : s; }
  function el(tag, cls, label) { var e = doc.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; if (label) e.dataset.fitText = label; return e; }
  function relabel() {
    doc.querySelectorAll('[data-fit-text]').forEach(function (e) { e.textContent = text(e.dataset.fitText); });
    doc.querySelectorAll('[data-fit-label]').forEach(function (e) { e.setAttribute('aria-label', text(e.dataset.fitLabel)); });
  }

  /* ── 시작 화면 ── */
  function title() {
    var root = $('arcade-title'), rules = $('arcade-rules-title'), sound = $('arcade-sound'); if (!root || !rules || !sound) return;
    var grid = rules.parentElement, more = el('button', '', '설정·더 보기'), box = el('dialog', 'more-sheet'), body = el('div', 'more-body');
    grid.classList.add('title-grid'); more.id = 'arcade-more-open'; box.id = 'arcade-more'; box.setAttribute('aria-labelledby', 'more-title');
    var head = el('h2', '', '설정·더 보기'); head.id = 'more-title'; head.tabIndex = -1; box.appendChild(head); box.appendChild(body);
    grid.insertBefore($('arcade-grove'), grid.firstChild); grid.insertBefore($('arcade-chapters'), grid.firstChild);
    var dev = $('arcade-dev').parentElement; dev.classList.add('more-dev');
    [root.querySelector('.language-row'), sound, rules, root.querySelector('.row.pick'), root.querySelector('[data-i18n-html="controls"]'), dev,
      root.querySelector('[data-i18n-html="starsBest"]'), $('arcade-credit'), $('arcade-privacy-line')].forEach(function (n) { if (n) body.appendChild(n); });
    var close = el('button', 'more-close', '돌아가기'); box.appendChild(close); grid.appendChild(more); root.appendChild(box);
    more.addEventListener('click', function () { box.showModal(); head.focus(); }); close.addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); }); // 창 밖(어두운 곳)
    [$('arcade-stage-go'), rules].forEach(function (b) { b.addEventListener('click', function () { if (box.open) box.close(); }); });
  }

  /* ── 일시정지 ── */
  function pause() {
    var root = $('arcade-pause'), panel = root && root.querySelector('.pause-settings'), help = root && root.querySelector('.controls-note'); if (!panel || !help) return;
    panel.appendChild(help);
    Array.prototype.forEach.call(panel.children, function (n) {
      n.dataset.page = n === help || n.classList.contains('key-settings') || n.classList.contains('ability-settings') || /^party-/.test(n.id) ? 'ability' : 'sound';
    });
    var bar = el('div', 'fit-tabs'), tabs = [['sound', '소리·화면'], ['ability', '능력·조작']]; bar.setAttribute('role', 'tablist');
    function pick(name, focus) {
      panel.dataset.show = name;
      Array.prototype.forEach.call(bar.children, function (b) { var on = b.dataset.tab === name; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    }
    tabs.forEach(function (t, i) {
      var b = el('button', '', t[1]); b.dataset.tab = t[0]; b.id = 'pause-tab-' + t[0]; b.setAttribute('role', 'tab'); bar.appendChild(b);
      b.addEventListener('click', function () { pick(t[0]); });
      b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + 2) % 2][0], true); } });
    });
    root.insertBefore(bar, panel); pick('sound');
    var foot = el('div', 'row fit-foot'); foot.appendChild($('arcade-rules-pause')); foot.appendChild($('arcade-save-pause')); foot.appendChild($('arcade-quit')); root.appendChild(foot);
  }

  /* ── 규칙: 여러 단으로 흘려 놓고 한 단씩 보여 준다. 쪽수는 글자 크기·언어·화면에 맞춰 저절로 정해진다 ── */
  function rules() {
    var root = $('arcade-rules'), body = $('rules-body'); if (!root || !body) return;
    var nav = el('div', 'fit-pager'), prev = el('button', ''), next = el('button', ''), num = el('span', ''), page = 0, wheelAt = 0, x0 = null;
    prev.textContent = '‹'; next.textContent = '›'; prev.dataset.fitLabel = '이전 쪽'; next.dataset.fitLabel = '다음 쪽'; prev.id = 'rules-prev'; next.id = 'rules-next'; num.setAttribute('aria-live', 'polite'); num.dir = 'ltr'; // '2 / 9' 는 아랍어 화면에서도 이 순서로
    nav.appendChild(prev); nav.appendChild(num); nav.appendChild(next); root.insertBefore(nav, body.nextSibling);
    var foot = el('div', 'row fit-foot'); foot.appendChild(root.querySelector('a.button')); foot.appendChild($('story-replay')); root.insertBefore(foot, $('arcade-rules-back'));
    function rtl() { return doc.documentElement.dir === 'rtl'; } // 아랍어(12-22): 쪽이 오른쪽에서 왼쪽으로 넘어간다
    function step() { return body.clientWidth + (parseFloat(global.getComputedStyle(body).columnGap) || 0); }
    function count() { return body.clientWidth ? Math.max(1, Math.round((body.scrollWidth + step() - body.clientWidth) / step())) : 1; }
    function go(n) {
      var max = count(); page = Math.max(0, Math.min(max - 1, n)); body.scrollLeft = (rtl() ? -1 : 1) * page * step();
      num.textContent = (page + 1) + ' / ' + max; prev.textContent = rtl() ? '›' : '‹'; next.textContent = rtl() ? '‹' : '›'; prev.dir = next.dir = 'ltr'; // 아랍어: 오른쪽 '이전'은 ›, 왼쪽 '다음'은 ‹ (바깥을 가리킨다)
      var at = doc.activeElement; prev.disabled = page === 0; next.disabled = page === max - 1; // 12-25: 앞 줄 주석에 묻혀 안 돌던 것
      if (at === prev && prev.disabled && max > 1) next.focus(); else if (at === next && next.disabled && max > 1) prev.focus(); // 꺼진 단추에서 초점이 사라지면 화살표 키가 안 먹는다
    }
    prev.addEventListener('click', function () { go(page - 1); }); next.addEventListener('click', function () { go(page + 1); });
    root.addEventListener('keydown', function (e) {
      var fwd = rtl() ? 'ArrowLeft' : 'ArrowRight', bwd = rtl() ? 'ArrowRight' : 'ArrowLeft', d = e.key === fwd || e.key === 'PageDown' ? 1 : e.key === bwd || e.key === 'PageUp' ? -1 : 0; if (d) { e.preventDefault(); go(page + d); }
    });
    root.addEventListener('wheel', function (e) { var now = Date.now(), d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (Math.abs(d) < 8 || now - wheelAt < 260) return; wheelAt = now; go(page + (d > 0 ? 1 : -1)); }, { passive: true });
    body.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    body.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(page + ((rtl() ? -dx : dx) < 0 ? 1 : -1)); }, { passive: true });
    // 쪽이 문장 중간에서 끊기지 않게 긴 문단을 문장 두어 개씩 나눈다(각 토막은 쪽을 걸치지 않는다).
    function chunk() {
      Array.prototype.forEach.call(body.querySelectorAll('p:not([data-cut])'), function (p) {
        var out = [p], cur = p, most = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(p.textContent) ? 70 : 140, nodes = Array.prototype.slice.call(p.childNodes); p.dataset.cut = ''; p.textContent = '';
        function put(n) { cur.appendChild(n); }
        function next() { cur = doc.createElement('p'); cur.dataset.cut = 'more'; out.push(cur); }
        nodes.forEach(function (n) {
          if (n.nodeType !== 3) { put(n); return; }
          (n.nodeValue.match(/[^.。।!?]+(?:[.。।!?](?![\s'"”’」』)]|$)[^.。।!?]*)*(?:[.。।!?]+['"”’」』)]*\s*)?|[.。।!?]+\s*/g) || [n.nodeValue]).forEach(function (t) {
            put(doc.createTextNode(t)); if (/[.。।!?]['"”’」』)]*\s*$/.test(t) && cur.textContent.length > most) next();
          });
        });
        if (!cur.textContent.trim()) out.pop();
        for (var i = out.length - 1; i > 0; i--) p.parentNode.insertBefore(out[i], p.nextSibling);
      });
    }
    // 그림 규칙(12-25, arcade-rule-cards-v43.js): 글 앞에 그림 두 쪽. 글이 새로 채워지면(언어 바꿈) 다시 끼운다.
    function cards() { if (global.HapilRuleCards) global.HapilRuleCards.insert(body); }
    cards(); chunk();
    if (global.ResizeObserver) new global.ResizeObserver(function () { go(page); }).observe(body);
    if (global.MutationObserver) {
      new global.MutationObserver(function () { cards(); chunk(); go(page); }).observe(body, { childList: true });
      new global.MutationObserver(function () { if (!root.hidden) go(0); }).observe(root, { attributes: true, attributeFilter: ['hidden'] }); // 열 때마다 첫 쪽
    }
  }

  function start() {
    doc.documentElement.classList.add('fit'); title(); pause(); rules(); relabel();
    if (global.addEventListener) global.addEventListener('hapil-languagechange', relabel);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
  global.HapilFit = { closeMore: function () { var d = $('arcade-more'); if (d && d.open) { d.close(); return true; } return false; } };
})(typeof window !== 'undefined' ? window : globalThis);
