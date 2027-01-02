(function () {
  'use strict';

  var KEY = 'tx7_raku';
  var MAX_SEEN = 800;
  var DATA_URL = './data/v7_fudo.json';
  var SIZES = [1, 1.15, 1.3];
  var SPEEDS = [1, 2, 4];

  var G = null;
  var R = null;
  var fudo = null;
  var fetched = false;
  var keyHandler = null;

  /* ───────── 設定讀寫（只存 localStorage，不進存檔） ───────── */

  function defaults() {
    return { size: 1, contrast: false, speed: 1, skip: false, shake: true, hand: false, seen: [] };
  }

  function readStore() {
    var c = defaults();
    try {
      var raw = window.localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (o && typeof o === 'object') {
        if (SIZES.indexOf(o.size) >= 0) c.size = o.size;
        if (SPEEDS.indexOf(o.speed) >= 0) c.speed = o.speed;
        ['contrast', 'skip', 'shake', 'hand'].forEach(function (k) {
          if (typeof o[k] === 'boolean') c[k] = o[k];
        });
        if (Array.isArray(o.seen)) {
          c.seen = o.seen.filter(function (x) { return typeof x === 'string'; }).slice(-MAX_SEEN);
        }
      }
    } catch (e) { /* 停用或資料毀損時用預設值 */ }
    return c;
  }

  var cfg = readStore();

  function writeStore() {
    try { window.localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* 僅保留在記憶體 */ }
  }

  function apply() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var h = document.documentElement;
    h.setAttribute('data-rk-size', String(cfg.size));
    h.setAttribute('data-rk-contrast', cfg.contrast ? 'high' : 'normal');
    h.setAttribute('data-rk-hand', cfg.hand ? '1' : '0');
    h.style.setProperty('--rk-size', String(cfg.size));
    h.style.setProperty('--rk-speed', String(cfg.speed));
  }

  /* ───────── 樣式 ───────── */

  function buildCss() {
    var roots = ['.ax-b', '#rd-ov', '#dlg-ov', '#ax-ov', '.sc-menu'];
    var big = 'html[data-rk-size]:not([data-rk-size="1"]) ';
    var high = 'html[data-rk-contrast="high"] ';
    var out = [];

    function list(prefix, sels, suffix) {
      return sels.map(function (s) { return prefix + s + (suffix || ''); }).join(',');
    }

    out.push(list(big, roots) + '{zoom:var(--rk-size,1);box-sizing:border-box;' +
      'max-width:calc(100vw / var(--rk-size,1));overflow-wrap:anywhere;}');
    out.push(list(big, ['#rd-ov', '#dlg-ov', '#ax-ov']) +
      '{max-height:calc(100vh / var(--rk-size,1));overflow-x:hidden;overflow-y:auto;}');

    /* 巢狀時只放大一次 */
    var nested = [];
    roots.forEach(function (a) {
      roots.forEach(function (b) { nested.push(big + a + ' ' + b); });
    });
    out.push(nested.join(',') + '{zoom:1;max-width:100%;}');

    var media = [];
    roots.forEach(function (a) {
      ['img', 'svg', 'canvas', 'table', 'button', 'select', 'input'].forEach(function (t) {
        media.push(big + a + ' ' + t);
      });
    });
    out.push(media.join(',') + '{max-width:100%;}');

    var boxes = ['#rd-ov', '#dlg-ov', '.ax-b', '.sc-menu'];
    out.push(list(high, boxes) + '{background-color:#050505 !important;color:#fafafa !important;}');
    out.push(list(high, ['.ax-b', '.sc-menu']) + '{background-image:none !important;}');
    var texts = [];
    boxes.forEach(function (a) {
      ['p', 'div', 'span', 'b', 'strong', 'em', 'small', 'li', 'h1', 'h2', 'h3', 'h4', 'td', 'th', 'label'].forEach(function (t) {
        texts.push(high + a + ' ' + t);
      });
    });
    out.push(texts.join(',') + '{color:#fafafa !important;text-shadow:none !important;}');
    out.push(list(high, boxes, ' button') +
      '{background:#111 !important;color:#fafafa !important;border:1px solid #ddd !important;}');

    /* 設定面板 */
    out.push('#rk-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:8400;overflow-y:auto;' +
      '-webkit-overflow-scrolling:touch;background:#15110d;color:#eee3c8;font-size:15px;line-height:1.6;' +
      'font-family:"Noto Serif TC","PMingLiU",serif;text-align:left;}');
    out.push('#rk-ov *{box-sizing:border-box;}');
    out.push('#rk-ov .rk-wrap{max-width:520px;margin:0 auto;padding:12px 14px 32px;}');
    out.push('#rk-ov .rk-head{display:flex;align-items:center;justify-content:space-between;' +
      'border-bottom:3px double #a8864a;padding-bottom:8px;margin-bottom:10px;}');
    out.push('#rk-ov .rk-title{display:flex;align-items:center;font-size:21px;letter-spacing:3px;color:#e8c878;}');
    out.push('#rk-ov .rk-title svg{width:34px;height:34px;margin-right:8px;flex:none;}');
    out.push('#rk-ov .rk-close{min-width:72px;min-height:44px;border:2px solid #e8c878;border-radius:6px;' +
      'background:#7a2218;color:#fff4dc;font:inherit;font-size:16px;cursor:pointer;}');
    out.push('html[data-rk-hand="1"] #rk-ov .rk-head{flex-direction:row-reverse;}');
    out.push('#rk-ov .rk-row{border:1px solid #5a4a2c;border-radius:8px;background:#201a13;padding:8px 10px;margin-bottom:8px;}');
    out.push('#rk-ov .rk-name{color:#d9bd7e;margin-bottom:6px;}');
    out.push('#rk-ov .rk-opts{display:flex;}');
    out.push('#rk-ov .rk-opt{flex:1;min-width:0;min-height:44px;margin:0 3px;border:1px solid #7b6538;border-radius:6px;' +
      'background:#2b2319;color:#eee3c8;font:inherit;cursor:pointer;}');
    out.push('#rk-ov .rk-opt.rk-on{background:#c9a24e;border-color:#f3dc9c;color:#1a1208;font-weight:bold;}');
    out.push('#rk-ov .rk-demo{margin-top:12px;border:2px solid #a8864a;border-radius:8px;padding:12px;' +
      'background:#3a2f20;color:#eee3c8;font-size:calc(16px * var(--rk-size,1));}');
    out.push('html[data-rk-contrast="high"] #rk-ov .rk-demo{background:#050505;color:#fafafa;border-color:#fafafa;}');
    out.push('#rk-ov .rk-track{height:8px;margin-top:10px;border-radius:4px;background:#1a140e;overflow:hidden;}');
    out.push('#rk-ov .rk-bar{height:8px;width:30%;background:#c9a24e;' +
      'animation:rk-run calc(2.4s / var(--rk-speed,1)) linear infinite;}');
    out.push('@keyframes rk-run{from{transform:translateX(-100%);}to{transform:translateX(340%);}}');

    /* 推薦編制鈕 */
    out.push('.rk-best{min-height:44px;min-width:96px;padding:6px 16px;border:2px solid #c9a24e;border-radius:6px;' +
      'background:#3b2a17;color:#f6e7bd;font-size:15px;letter-spacing:2px;cursor:pointer;}');
    out.push('.rk-best[disabled]{opacity:.55;cursor:default;}');
    return out.join('\n');
  }

  function css() {
    var text = buildCss();
    if (typeof document === 'undefined') return text;
    var host = document.head || document.documentElement;
    if (host && !document.getElementById('rk-style')) {
      var el = document.createElement('style');
      el.id = 'rk-style';
      el.textContent = text;
      host.appendChild(el);
    }
    return text;
  }

  /* ───────── 資料檔 ───────── */

  function filled(v) {
    if (v === null || v === undefined || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object') return Object.keys(v).length > 0;
    return true;
  }

  /* 依共同規格：資料檔讀不到或內容全空時，功能鈕顯示「準備中」 */
  function ready() {
    return !!fudo && typeof fudo === 'object' &&
      Object.keys(fudo).some(function (k) { return filled(fudo[k]); });
  }

  function refreshButtons() {
    if (typeof document === 'undefined') return;
    var ok = ready();
    var els = document.querySelectorAll('.rk-best');
    for (var i = 0; i < els.length; i++) {
      els[i].disabled = !ok;
      els[i].textContent = ok ? '推薦編制' : '準備中';
    }
  }

  function load() {
    if (fetched) return;
    if (typeof fetch !== 'function') return;
    fetched = true;
    try {
      fetch(DATA_URL)
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (j) {
          fudo = j;
          if (!ready()) fetched = false;
          refreshButtons();
        })
        .catch(function () { fudo = null; fetched = false; refreshButtons(); });
    } catch (e) { fudo = null; fetched = false; refreshButtons(); }
  }

  function button() {
    css();
    load();
    return ready()
      ? '<button type="button" class="rk-best">推薦編制</button>'
      : '<button type="button" class="rk-best" disabled>準備中</button>';
  }

  /* ───────── 舒適設定面板 ───────── */

  var ROWS = [
    { k: 'size', t: '文字大小', o: [[1, '標準'], [1.15, '大'], [1.3, '特大']] },
    { k: 'contrast', t: '對話底色', o: [[false, '一般'], [true, '高對比']] },
    { k: 'speed', t: '動畫速度', o: [[1, '1倍'], [2, '2倍'], [4, '4倍']] },
    { k: 'skip', t: '已看過的劇情', o: [[false, '照常'], [true, '快轉']] },
    { k: 'shake', t: '震動', o: [[true, '開'], [false, '關']] },
    { k: 'hand', t: '左手模式', o: [[true, '開'], [false, '關']] }
  ];

  var CREST = '<svg viewBox="0 0 40 40" aria-hidden="true">' +
    '<circle cx="20" cy="20" r="18" fill="none" stroke="#c9a24e" stroke-width="2.5"/>' +
    '<circle cx="20" cy="12" r="6" fill="#c9a24e"/>' +
    '<circle cx="13" cy="25" r="6" fill="#c9a24e"/>' +
    '<circle cx="27" cy="25" r="6" fill="#c9a24e"/></svg>';

  function panelHtml() {
    var rows = ROWS.map(function (row, i) {
      var opts = row.o.map(function (op, j) {
        var on = cfg[row.k] === op[0];
        return '<button type="button" class="rk-opt' + (on ? ' rk-on' : '') + '" data-rk-row="' + i +
          '" data-rk-opt="' + j + '" aria-pressed="' + on + '">' + op[1] + '</button>';
      }).join('');
      return '<div class="rk-row"><div class="rk-name">' + row.t + '</div><div class="rk-opts">' + opts + '</div></div>';
    }).join('');
    return '<div class="rk-wrap"><div class="rk-head"><div class="rk-title">' + CREST + '舒適設定</div>' +
      '<button type="button" class="rk-close">✕ 關閉</button></div>' + rows +
      '<div class="rk-demo">〔示範〕夜雨敲簷，軍師展開地圖低聲道：「主公，明日渡河，宜緩不宜急。」' +
      '<div class="rk-track"><div class="rk-bar"></div></div></div></div>';
  }

  function panel() {
    return typeof document === 'undefined' ? null : document.getElementById('rk-ov');
  }

  function close() {
    var el = panel();
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function mark(el) {
    var btns = el.querySelectorAll('.rk-opt');
    for (var i = 0; i < btns.length; i++) {
      var row = ROWS[Number(btns[i].getAttribute('data-rk-row'))];
      var op = row.o[Number(btns[i].getAttribute('data-rk-opt'))];
      var on = cfg[row.k] === op[0];
      btns[i].className = 'rk-opt' + (on ? ' rk-on' : '');
      btns[i].setAttribute('aria-pressed', String(on));
    }
  }

  function open() {
    if (typeof document === 'undefined' || !document.body) return;
    css();
    apply();
    close();
    var el = document.createElement('div');
    el.id = 'rk-ov';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '舒適設定');
    el.innerHTML = panelHtml();
    el.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var t = ev.target;
      while (t && t !== el && t.tagName !== 'BUTTON') t = t.parentNode;
      if (!t || t === el) return;
      if (t.className === 'rk-close') { close(); return; }
      var row = ROWS[Number(t.getAttribute('data-rk-row'))];
      if (!row) return;
      var op = row.o[Number(t.getAttribute('data-rk-opt'))];
      if (!op) return;
      cfg[row.k] = op[0];
      writeStore();
      apply();
      mark(el);
      if (row.k === 'shake') buzz(40);
    });
    document.body.appendChild(el);
    keyHandler = function (ev) { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', keyHandler);
  }

  /* ───────── 速度、劇情紀錄、震動 ───────── */

  function wait(ms) {
    var t = Number(ms);
    if (!isFinite(t) || t < 0) t = 0;
    return new Promise(function (resolve) { setTimeout(resolve, t / cfg.speed); });
  }

  function seen(id) {
    if (id === null || id === undefined || id === '') return false;
    var key = String(id);
    var i = cfg.seen.indexOf(key);
    if (i >= 0 && i === cfg.seen.length - 1) return true;
    if (i >= 0) cfg.seen.splice(i, 1);
    cfg.seen.push(key);
    if (cfg.seen.length > MAX_SEEN) cfg.seen.splice(0, cfg.seen.length - MAX_SEEN);
    writeStore();
    return i >= 0;
  }

  function buzz(ms) {
    if (!cfg.shake || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;
    var t = Number(ms);
    if (!isFinite(t) || t <= 0) t = 30;
    try { return !!navigator.vibrate(t); } catch (e) { return false; }
  }

  /* ───────── 推薦編制（純函式） ───────── */

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  function kind(name) {
    var s = String(name || '');
    if (/安宅|鐵甲船|鉄甲船|小早|船/.test(s)) return 'ship';
    if (/騎/.test(s)) return 'horse';
    if (/鐵砲|鉄砲|铁炮|鐵炮/.test(s)) return 'gun';
    if (/弓/.test(s)) return 'bow';
    if (/忍/.test(s)) return 'ninja';
    if (/槍|鎗/.test(s)) return 'spear';
    if (/足輕|足軽/.test(s)) return 'foot';
    return 'other';
  }

  function judge(type, foeKind, ter) {
    var k = kind(type);
    var water = /海|水/.test(ter);
    var score = 0;
    var why = '';

    if (water) {
      if (k === 'ship') {
        score = /鐵甲|鉄甲/.test(type) ? 44 : (/安宅/.test(type) ? 42 : 38);
        return { score: score, why: '水戰用船' };
      }
      return { score: -20, why: '無船可用' };
    }
    if (k === 'ship') return { score: -40, why: '陸上不宜用船' };

    if (/山|峠|嶺/.test(ter)) {
      if (k === 'gun' || k === 'bow') { score += 12; why = '山地利射擊'; }
      else if (k === 'ninja') { score += 12; why = '山地利奇襲'; }
      else if (k === 'horse') { score -= 15; why = '山地不利騎馬'; }
    } else if (/平|原|野/.test(ter)) {
      if (k === 'horse') { score += 12; why = '平地利騎馬'; }
    }

    if (k === 'spear' && foeKind === 'horse') { score += 12; why = '槍陣剋騎馬'; }
    else if (k === 'horse' && (foeKind === 'bow' || foeKind === 'gun')) { score += 12; why = '騎馬剋弓砲'; }
    else if (k === 'gun' && (foeKind === 'spear' || foeKind === 'foot')) { score += 12; why = '鐵砲剋槍足'; }

    return { score: score, why: why };
  }

  function best(list, n, need) {
    if (!Array.isArray(list)) return [];
    var used = Object.create(null);
    var pool = [];
    list.forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var key = String(p.id);
      if (used[key]) return;
      used[key] = true;
      pool.push(p);
    });

    var max = n === Infinity ? pool.length : Math.floor(Number(n));
    if (!(max >= 1) || !pool.length) return [];

    var foeKind = need && need.foe ? kind(need.foe) : '';
    var ter = need && need.ter ? String(need.ter) : '';
    var count = Object.create(null);
    var out = [];

    function pick(p) {
      var base = num(p['統御']) * 0.45 + num(p['武力']) * 0.35 + num(p['智力']) * 0.2;
      var types = Array.isArray(p.types)
        ? p.types.filter(function (t) { return typeof t === 'string' && t !== ''; })
        : [];
      if (!types.length) return { type: '', score: base - 30, why: '無可用兵種' };
      var top = null;
      types.forEach(function (t) {
        var j = judge(t, foeKind, ter);
        var c = count[t] || 0;
        var penalty = c >= 2 ? 15 * (c - 1) : 0;
        var score = base + j.score - penalty;
        if (!top || score > top.score) {
          top = { type: t, score: score, why: penalty ? '兵種重複遞減' : (j.why || '能力均衡') };
        }
      });
      return top;
    }

    function take(p, c, lead) {
      if (c.type) count[c.type] = (count[c.type] || 0) + 1;
      out.push({ id: p.id, type: c.type, why: ((lead ? '主將・' : '') + c.why).slice(0, 12) });
    }

    var rest = pool.slice();
    var first = rest.shift();
    take(first, pick(first), true);

    while (out.length < max && rest.length) {
      var at = 0;
      var cur = pick(rest[0]);
      for (var i = 1; i < rest.length; i++) {
        var c = pick(rest[i]);
        if (c.score > cur.score) { cur = c; at = i; }
      }
      take(rest.splice(at, 1)[0], cur, false);
    }
    return out;
  }

  /* ───────── 自我檢查 ───────── */

  function test() {
    var pass = 0;
    var fail = 0;

    function p(id, t, w, z, types) {
      return { id: id, '統御': t, '武力': w, '智力': z, types: types };
    }
    function one(types, need) {
      var r = best([p(1, 50, 50, 50, types)], 1, need);
      return r.length === 1 ? r[0].type : null;
    }
    function check(fn) {
      try {
        if (fn()) pass++; else fail++;
      } catch (e) { fail++; }
    }

    var mix = [
      p(1, 40, 40, 40, ['足輕', '槍']),
      p(2, 80, 90, 60, ['騎馬', '弓']),
      p(3, 70, 50, 95, ['鐵砲', '忍者']),
      p(4, 60, 60, 60, [])
    ];
    var plain = { foe: null, ter: '平地' };

    check(function () { return best([], 3, null).length === 0; });
    check(function () { return best(null, 3, null).length === 0; });
    check(function () { return best(mix, 0, null).length === 0; });
    check(function () { return best(mix, 9, null).length === 4; });
    check(function () { return one([], null) === ''; });
    check(function () { return one(undefined, plain) === ''; });
    check(function () { return one(['足輕', '小早'], { ter: '海' }) === '小早'; });
    check(function () { return one(['鐵砲', '安宅船'], { ter: '水域' }) === '安宅船'; });
    check(function () { return one(['安宅船', '足輕'], plain) === '足輕'; });
    check(function () { return one(['騎馬', '弓'], { ter: '山地' }) === '弓'; });
    check(function () { return one(['足輕', '騎馬'], plain) === '騎馬'; });
    check(function () { return one(['弓', '槍'], { foe: '騎馬' }) === '槍'; });
    check(function () { return one(['槍', '騎馬'], { foe: '弓' }) === '騎馬'; });
    check(function () { return one(['槍', '騎馬'], { foe: '鐵砲' }) === '騎馬'; });
    check(function () { return one(['弓', '鐵砲'], { foe: '足輕' }) === '鐵砲'; });
    check(function () {
      var t = ['騎馬', '足輕'];
      var r = best([p(1, 50, 50, 50, t), p(2, 50, 50, 50, t), p(3, 50, 50, 50, t)], 3, plain);
      return r.map(function (x) { return x.type; }).join(',') === '騎馬,騎馬,足輕';
    });
    check(function () { return best(mix, 1, plain)[0].id === 1; });
    check(function () {
      var r = best([p(1, 10, 10, 10, ['足輕']), p(2, 50, 50, 50, ['足輕']), p(3, 90, 90, 90, ['足輕'])], 2, null);
      return r.length === 2 && r[1].id === 3;
    });
    check(function () {
      var need = { foe: '騎馬', ter: '山' };
      var a = best(mix, 4, need);
      return JSON.stringify(a) === JSON.stringify(best(mix, 4, need)) && a.every(function (x) {
        var src = mix.filter(function (m) { return m.id === x.id; })[0];
        return x.why.length <= 12 && (x.type === '' || src.types.indexOf(x.type) >= 0);
      });
    });
    check(function () {
      var before = JSON.stringify(mix);
      best(mix, 3, plain);
      return JSON.stringify(mix) === before;
    });

    return { pass: pass, fail: fail };
  }

  /* ───────── 匯出 ───────── */

  window.V7Raku = {
    init: function (game, render) {
      G = game || null;
      R = render || null;
      css();
      apply();
      load();
    },
    open: open,
    close: close,
    css: css,
    wait: wait,
    seen: seen,
    buzz: buzz,
    best: best,
    button: button,
    get speed() { return cfg.speed; },
    get skip() { return cfg.skip; },
    get hand() { return cfg.hand; },
    get busy() { return !!panel(); },
    _dbg: { test: test }
  };

  css();
  apply();
  load();
})();
