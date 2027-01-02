(function () {
  'use strict';

  var G = null;
  var R = null;
  var data = [];
  var loaded = false;      // 資料讀取是否已結束
  var fetched = false;     // 只 fetch 一次
  var bound = false;       // document 監聽只綁一次
  var view = null;         // {type:'street'|'event'|'result', ...}
  var flow = null;         // 單挑進行中 {s:開打時的存檔物件}

  var MAX_TIX = 6;
  var ABILS = ['統御', '武力', '智力', '政治', '外交', '魅力'];
  // 第六件祭具的「五項能力」定義為以下五項
  var FIVE = ['統御', '武力', '智力', '政治', '魅力'];

  var RITES = [
    { n: '引路紙燈', foe: '守燈小鬼', txt: '名望+3', gain: [['名望', 3]] },
    { n: '無舌銅鈴', foe: '啞鐘僧', txt: '魅力+2', gain: [['魅力', 2]] },
    { n: '鎮市桃印', foe: '桃根山魈', txt: '武力+2', gain: [['武力', 2]] },
    { n: '照骨古鏡', foe: '鏡中女', txt: '智力+2', gain: [['智力', 2]] },
    { n: '五色招幡', foe: '招幡老狐', txt: '統御+2', gain: [['統御', 2]] },
    { n: '鬼市金秤', foe: '秤命判官', txt: '統御・武力・智力・政治・魅力各+1',
      gain: FIVE.map(function (k) { return [k, 1]; }) }
  ];

  var STALLS = [
    { n: '面具攤', art: '<circle cx="22" cy="36" r="6"/><circle cx="40" cy="36" r="6"/><circle cx="58" cy="36" r="6"/>' },
    { n: '藥湯攤', art: '<path d="M26 40h28l-4 12H30z"/><path d="M34 36q-4-5 0-9M44 36q4-5 0-9" fill="none" stroke="#05070f" stroke-width="2"/>' },
    { n: '舊書攤', art: '<path d="M20 46h40v6H20zM24 39h32v6H24zM28 32h24v6H28z"/>' },
    { n: '糖人攤', art: '<path d="M26 52V36M40 52V32M54 52V36" stroke="#05070f" stroke-width="2"/><circle cx="26" cy="34" r="4"/><circle cx="40" cy="30" r="5"/><circle cx="54" cy="34" r="4"/>' },
    { n: '占卜攤', art: '<circle cx="40" cy="38" r="10"/><path d="M28 52l4-6h16l4 6z"/>' },
    { n: '古器攤', art: '<path d="M33 30h14l-3 6q10 8 2 16H34q-8-8 2-16z"/>' }
  ];

  /* ---------- 基本工具 ---------- */
  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : (d || 0);
  }
  function int(v, d, lo, hi) {
    var n = Math.floor(num(v, d));
    return Math.max(lo, Math.min(hi, n));
  }
  function esc(v) {
    return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cur() {
    return G && G.state ? G.state : null;
  }
  function toast(msg) {
    try {
      if (window.V7Hyojo && typeof window.V7Hyojo.toast === 'function') window.V7Hyojo.toast(msg);
    } catch (e) { /* 通知失敗不影響遊戲 */ }
  }
  function log(msg) {
    try {
      if (G && typeof G._pushLog === 'function') G._pushLog(msg);
    } catch (e) { /* 紀錄失敗不影響遊戲 */ }
  }

  /* ---------- 狀態 ---------- */
  function st(s) {
    if (!s) return { year: 0, tix: 0, lamp: 0, seen: [], rite: 0, won: false, tried: false, cur: null, duel: null };
    if (!s.flags || typeof s.flags !== 'object') s.flags = {};
    var y = s.flags.yoi;
    if (!y || typeof y !== 'object') y = s.flags.yoi = {};
    y.lamp = int(y.lamp, 0, 0, 999999);
    y.rite = int(y.rite, 0, 0, RITES.length);
    if (y.year !== s.year) {
      y.year = s.year;
      y.tix = MAX_TIX;
      y.seen = [];
      y.won = false;
      y.tried = false;
      y.cur = null;
      y.duel = null;
    }
    y.tix = int(y.tix, MAX_TIX, 0, MAX_TIX);
    if (!Array.isArray(y.seen)) y.seen = [];
    y.won = !!y.won;
    y.tried = !!y.tried || y.won;
    if (y.cur === undefined) y.cur = null;
    if (y.duel === undefined) y.duel = null;
    return y;
  }

  function rite(s) {
    var y = s && s.flags && s.flags.yoi;
    return y ? int(y.rite, 0, 0, RITES.length) : 0;
  }

  function canGo(s) {
    if (!s) return { ok: false, why: '尚未開始遊戲' };
    if (s.ending) return { ok: false, why: '故事已經落幕' };
    if (Number(s.month) !== 9) return { ok: false, why: '萬燈鬼市只在九月開市' };
    return { ok: true, why: '' };
  }

  /* ---------- 數值變動 ---------- */
  // 回傳實際變動量；原本已超過上限的值不會被壓低
  function bump(obj, key, d, hi) {
    var v = num(obj[key], 0);
    var nv = d > 0 ? (v >= hi ? v : Math.min(hi, v + d)) : Math.max(0, v + d);
    obj[key] = nv;
    return nv - v;
  }

  function change(s, key, d) {
    if (key === '金') return bump(s, 'gold', d, Number.MAX_SAFE_INTEGER);
    if (key === '燈') return bump(st(s), 'lamp', d, 999999);
    if (key === '名望') {
      if (!s.stats) s.stats = {};
      return bump(s.stats, '名望', d, 100);
    }
    if (!s.abil) s.abil = {};
    return bump(s.abil, key, d, 100);
  }

  function describe(key, real) {
    var label = key === '燈' ? '燈籠票' : key;
    if (!real) return label + '不變（已達上下限）';
    return label + (real > 0 ? ' +' : ' -') + Math.abs(real) + (key === '金' ? ' 貫' : '');
  }

  function parse(str) {
    var map = { '金': '金', '名': '名望', '名望': '名望', '武': '武力', '武力': '武力',
      '魅': '魅力', '魅力': '魅力', '智': '智力', '智力': '智力', '燈': '燈', '燈籠票': '燈' };
    var t = String(str || '')
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); })
      .replace(/[＋﹢]/g, '+')
      .replace(/[－−﹣–—]/g, '-')
      .replace(/\s+/g, '');
    var re = /(燈籠票|名望|武力|魅力|智力|金|名|武|魅|智|燈)([+-])(\d+)/g;
    var out = [];
    var m;
    while ((m = re.exec(t)) !== null) {
      out.push([map[m[1]], (m[2] === '-' ? -1 : 1) * parseInt(m[3], 10)]);
    }
    return out;
  }

  function apply(s, str) {
    if (!s) return [];
    return parse(str).map(function (p) {
      return describe(p[0], change(s, p[0], p[1]));
    });
  }

  /* ---------- 奇遇 ---------- */
  function pick(s) {
    if (!s || !data.length) return null;
    var y = st(s);
    var pool = data.filter(function (e) { return y.seen.indexOf(String(e[0])) < 0; });
    if (!pool.length) {
      var last = y.seen[y.seen.length - 1];
      y.seen = [];
      pool = data.filter(function (e) { return String(e[0]) !== last; });
      if (!pool.length) pool = data;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function findEvent(id) {
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) return data[i];
    }
    return null;
  }

  function load() {
    if (fetched) return;
    fetched = true;
    var finish = function (j) {
      var list = j && Array.isArray(j.yoi) ? j.yoi : [];
      data = list.filter(function (e) {
        return Array.isArray(e) && e.length >= 7 && e[0] !== null && e[0] !== undefined;
      });
      loaded = true;
      refreshChip();
      if (document.getElementById('yi-ov')) draw();
    };
    if (typeof window.fetch !== 'function') { finish(null); return; }
    window.fetch('./data/v7_fudo.json')
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(finish)
      .catch(function () { finish(null); });
  }

  /* ---------- 樣式 ---------- */
  function css() {
    if (document.getElementById('yi-css')) return;
    var el = document.createElement('style');
    el.id = 'yi-css';
    el.textContent = [
      '#yi-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:8400;overflow-y:auto;overflow-x:hidden;',
      'background:linear-gradient(#050a22 0%,#0d1440 45%,#1a1026 100%);color:#f3e9d2;',
      'font-family:"Noto Serif TC","PMingLiU",serif;-webkit-overflow-scrolling:touch}',
      '#yi-ov *{box-sizing:border-box}',
      '.yi-wrap{max-width:640px;margin:0 auto;padding:0 12px 32px}',
      '.yi-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;',
      'padding:8px 0;background:#050a22;border-bottom:1px solid #8a6a2f}',
      '.yi-title{margin:0;font-size:22px;color:#ffd47a;letter-spacing:3px}',
      '.yi-close{min-width:72px;min-height:44px;border:2px solid #ffd47a;border-radius:8px;background:#7d1f1f;color:#fff;font:inherit;font-size:16px;cursor:pointer}',
      '.yi-info{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:8px 0;font-size:14px}',
      '.yi-row{display:flex;justify-content:space-around;border-top:1px solid #6b5630;margin:6px 0 0;height:50px}',
      '.yi-lan{width:24px;height:30px;margin-top:10px;border-radius:45%;position:relative;transform-origin:50% -10px;',
      'background:radial-gradient(circle,#ffd98a 0%,#e4452f 55%,#8f1414 100%);box-shadow:0 0 14px #ff6a3d;animation:yi-sway 3s ease-in-out infinite alternate}',
      '.yi-lan:before{content:"";position:absolute;left:11px;top:-10px;width:2px;height:10px;background:#6b5630}',
      '.yi-lan:after{content:"";position:absolute;left:6px;bottom:-4px;width:12px;height:4px;background:#ffd47a}',
      '@keyframes yi-sway{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}',
      '@media (prefers-reduced-motion:reduce){.yi-lan{animation:none}}',
      '.yi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}',
      '.yi-stall{min-height:96px;padding:4px;border:1px solid #8a6a2f;border-radius:8px;background:#2b2148;color:#f3e9d2;font:inherit;font-size:14px;cursor:pointer}',
      '.yi-stall svg{display:block;width:100%;height:64px;fill:#05070f;background:linear-gradient(#453067,#c4723a);border-radius:5px;margin-bottom:4px}',
      '.yi-box{margin:12px 0;padding:12px;border:1px solid #8a6a2f;border-radius:10px;background:rgba(20,14,36,.92);line-height:1.7}',
      '.yi-box h3{margin:0 0 8px;font-size:18px;color:#ffd47a}',
      '.yi-msg{border-color:#ffd47a;background:#3a2a16}',
      '.yi-btn{display:block;width:100%;min-height:44px;margin-top:8px;padding:8px 10px;border:1px solid #ffd47a;border-radius:8px;background:#5a2a1c;color:#fff3d6;font:inherit;font-size:15px;cursor:pointer}',
      '.yi-ritegrid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}',
      '.yi-item{padding:6px;border:1px dashed #555070;border-radius:6px;color:#8d88a5;font-size:13px;text-align:center}',
      '.yi-on{border:1px solid #ffd47a;color:#fff0bd;background:#4a3514;box-shadow:0 0 10px #ffb84d}',
      '#yi-ov button:disabled{opacity:.45;cursor:default}',
      '.yi-chip{min-height:44px;padding:8px 16px;border:1px solid #ffd47a;border-radius:22px;background:#4b1830;color:#ffe9b0;font:inherit;cursor:pointer}',
      '.yi-chip:disabled{opacity:.5;cursor:default}'
    ].join('');
    (document.head || document.documentElement).appendChild(el);
  }

  /* ---------- 市集按鈕 ---------- */
  function chipText(s) {
    if (!data.length) return '萬燈鬼市・準備中';
    return '萬燈鬼市・今年還能逛 ' + st(s).tix + ' 次';
  }

  function chip(s) {
    if (!canGo(s).ok) return '';
    css();
    return '<button type="button" id="yi-chip" class="yi-chip"' + (data.length ? '' : ' disabled') + '>' +
      chipText(s) + '</button>';
  }

  function refreshChip() {
    var el = document.getElementById('yi-chip');
    var s = cur();
    if (!el || !canGo(s).ok) return;
    el.textContent = chipText(s);
    el.disabled = !data.length;
  }

  /* ---------- 畫面 ---------- */
  function lanterns(n, shift) {
    var h = '<div class="yi-row" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      h += '<span class="yi-lan" style="animation-delay:-' + ((i * 0.55 + shift) % 3).toFixed(2) + 's"></span>';
    }
    return h + '</div>';
  }

  function stallHtml(y) {
    var h = '<div class="yi-grid">';
    STALLS.forEach(function (t, i) {
      var off = !data.length || y.tix <= 0;
      h += '<button type="button" class="yi-stall" data-act="stall" data-i="' + i + '"' + (off ? ' disabled' : '') + '>' +
        '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M4 22L14 6h52l10 16q-6 6-12 0q-6 6-12 0q-6 6-12 0q-6 6-12 0q-6 6-12 0q-6 6-12 0z"/>' +
        '<path d="M10 24h4v40h-4zM66 24h4v40h-4zM12 52h56v12H12z"/>' + t.art + '</svg>' +
        (data.length ? t.n : '準備中') + '</button>';
    });
    return h + '</div>';
  }

  function altarHtml(y) {
    var h = '<div class="yi-box"><h3>市尾・祭具之座（' + y.rite + '／' + RITES.length + '）</h3><div class="yi-ritegrid">';
    RITES.forEach(function (r, i) {
      h += '<div class="yi-item' + (i < y.rite ? ' yi-on' : '') + '">' + r.n + '<br>' + r.txt + '</div>';
    });
    h += '</div>';
    var ready = window.V7Grid2 && typeof window.V7Grid2.startDuel === 'function';
    var label;
    var off = true;
    if (y.rite >= RITES.length) label = '六件祭具已全數奪回';
    else if (y.won) label = '今年已奪回一件，明年再來';
    else if (y.tried) label = '今年已挑戰過，明年再來';
    else if (!ready) label = '準備中';
    else {
      off = false;
      label = '挑戰' + RITES[y.rite].foe + '（武力 ' + power(y.rite) + '）';
    }
    return h + '<button type="button" class="yi-btn" data-act="duel"' + (off ? ' disabled' : '') + '>' + label + '</button>' +
      '<div style="font-size:13px;margin-top:6px">每年限挑戰一次。勝：奪回祭具、燈籠票+2；敗或退走：燈籠票失去一半（捨去零數）。</div></div>';
  }

  function lowest(s) {
    var a = s.abil || {};
    var best = ABILS[0];
    ABILS.forEach(function (k) {
      if (num(a[k], 0) < num(a[best], 0)) best = k;
    });
    return best;
  }

  function exchangeHtml(s, y) {
    var jin = window.V7Jinya && typeof window.V7Jinya.give === 'function';
    var low = lowest(s);
    var full = num((s.abil || {})[low], 0) >= 100;
    function btn(n, cost, text, off) {
      return '<button type="button" class="yi-btn" data-act="ex" data-n="' + n + '"' +
        (off || y.lamp < cost ? ' disabled' : '') + '>' + text + '</button>';
    }
    return '<div class="yi-box"><h3>燈籠票兌換攤</h3>' +
      btn(5, 5, jin ? '5 張 → 登用狀 2 張' : '登用狀兌換：準備中', !jin) +
      btn(3, 3, '3 張 → 120 貫', false) +
      btn(8, 8, full ? '8 張 → 能力皆已圓滿' : '8 張 → ' + low + ' +3（目前最低的能力）', full) +
      '</div>';
  }

  function eventHtml(e) {
    return '<div class="yi-box"><h3>' + esc(e[1]) + '</h3><div>' + esc(e[2]) + '</div>' +
      '<button type="button" class="yi-btn" data-act="choose" data-c="a">' + esc(e[3]) + '</button>' +
      '<button type="button" class="yi-btn" data-act="choose" data-c="b">' + esc(e[5]) + '</button></div>';
  }

  function draw() {
    var ov = document.getElementById('yi-ov');
    var s = cur();
    if (!ov || !s) return;
    var y = st(s);
    var top = ov.scrollTop;
    var body = '';

    if (y.cur !== null && loaded) {
      var pending = findEvent(y.cur);
      if (pending) {
        view = { type: 'event', e: pending };
      } else {
        y.cur = null;
        if (data.length) y.tix = Math.min(MAX_TIX, y.tix + 1);
      }
    }

    if (view && view.type === 'event' && y.cur !== null) {
      body = eventHtml(view.e);
    } else if (view && view.type === 'result') {
      body = '<div class="yi-box yi-msg">' + view.html +
        '<button type="button" class="yi-btn" data-act="back">回到夜市街</button></div>';
    } else {
      if (view && view.msg) body += '<div class="yi-box yi-msg">' + view.msg + '</div>';
      if (!data.length) body += '<div class="yi-box">攤位準備中……</div>';
      else if (y.tix <= 0) body += '<div class="yi-box">今年的腳力已盡，攤主們揮手道別，明年九月再會。</div>';
      else body += '<div style="text-align:center;margin-top:12px">燈影搖曳，人聲與妖語混成一片。挑一個攤位走近看看。</div>';
      body += stallHtml(y) + altarHtml(y) + exchangeHtml(s, y);
    }

    ov.innerHTML = '<div class="yi-wrap"><div class="yi-head"><h2 class="yi-title">萬燈鬼市</h2>' +
      '<button type="button" class="yi-close" data-act="close">✕ 關閉</button></div>' +
      lanterns(7, 0) + lanterns(6, 1.3) +
      '<div class="yi-info"><span>逛市 ' + y.tix + '／' + MAX_TIX + ' 次</span><span>燈籠票 ' + y.lamp + ' 張</span>' +
      '<span>持金 ' + esc(num(s.gold, 0)) + ' 貫</span></div>' + body + '</div>';
    ov.scrollTop = top;
  }

  /* ---------- 操作 ---------- */
  function visit(i) {
    var s = cur();
    var y = st(s);
    if (y.cur !== null || y.tix <= 0) { draw(); return; }
    var e = pick(s);
    if (!e) return;
    y.tix -= 1;
    y.cur = e[0];
    y.seen.push(String(e[0]));
    view = { type: 'event', e: e, stall: i };
    draw();
    var ov = document.getElementById('yi-ov');
    if (ov) ov.scrollTop = 0;
  }

  function choose(c) {
    var s = cur();
    var y = st(s);
    if (y.cur === null) return;
    var e = findEvent(y.cur);
    y.cur = null;
    if (!e) { view = null; draw(); return; }
    var a = c === 'a';
    var raw = a ? e[7] : e[8];
    if (raw === undefined || raw === null || String(raw).trim() === '') raw = a ? '燈+1' : '名+1';
    var got = apply(s, raw);
    var gotText = got.length ? got.join('、') : '沒有得失';
    view = {
      type: 'result',
      html: '<h3>' + esc(e[1]) + '</h3><div>你選擇了「' + esc(e[a ? 3 : 5]) + '」。</div><div>' +
        esc(e[a ? 4 : 6]) + '</div><div style="margin-top:8px;color:#ffd47a">' + esc(gotText) + '</div>'
    };
    log('萬燈鬼市・' + e[1] + '：' + gotText);
    draw();
  }

  function exchange(n) {
    var s = cur();
    var y = st(s);
    if (y.lamp < n) return;
    var msg = '';
    if (n === 5) {
      if (!window.V7Jinya || typeof window.V7Jinya.give !== 'function') return;
      y.lamp -= 5;
      var ok = true;
      try {
        ok = window.V7Jinya.give(s, 2, '萬燈鬼市') !== false;
      } catch (e) {
        ok = false;
      }
      if (ok) {
        msg = '換得登用狀 2 張。';
      } else {
        st(s).lamp += 5;
        msg = '兌換沒有成功，燈籠票已退回。';
      }
    } else if (n === 3) {
      y.lamp -= 3;
      change(s, '金', 120);
      msg = '換得 120 貫。';
    } else if (n === 8) {
      var k = lowest(s);
      if (num((s.abil || {})[k], 0) >= 100) return;
      y.lamp -= 8;
      msg = describe(k, change(s, k, 3)) + '。';
    } else {
      return;
    }
    log('萬燈鬼市兌換：' + msg);
    toast(msg);
    view = { type: 'street', msg: esc(msg) };
    draw();
  }

  function power(n) {
    return Math.min(115, 55 + 10 * n);
  }

  function duel() {
    var s = cur();
    var y = st(s);
    if (flow && flow.s === s) return;
    if (y.tried || y.won || y.rite >= RITES.length) return;
    if (!window.V7Grid2 || typeof window.V7Grid2.startDuel !== 'function') return;

    var idx = y.rite;
    var item = RITES[idx];
    var token = 'd' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    var mine = { s: s };
    var settled = false;

    // 開打前就記下已挑戰，中途重讀存檔也不能重複領獎
    y.tried = true;
    y.duel = token;
    flow = mine;
    removePanel();

    var done = function (won, flee) {
      if (settled) return;
      settled = true;
      if (flow === mine) flow = null;
      var now = cur();
      if (now !== s) return;
      var z = st(now);
      if (z.duel !== token || z.rite !== idx) return;
      z.duel = null;
      var html;
      if (won && !flee) {
        z.rite = idx + 1;
        z.won = true;
        change(now, '燈', 2);
        var got = item.gain.map(function (g) {
          return describe(g[0], change(now, g[0], g[1]));
        }).join('、');
        html = '<h3>奪回「' + item.n + '」</h3>' + item.foe + '俯首讓座。<br>' + got + '、燈籠票 +2';
        log('萬燈鬼市：擊退' + item.foe + '，奪回祭具「' + item.n + '」。' + got + '、燈籠票+2');
      } else {
        var lost = Math.floor(z.lamp / 2);
        z.lamp -= lost;
        html = '<h3>祭具未能奪回</h3>' + item.foe + '的笑聲在燈影間迴盪。<br>失去燈籠票 ' + lost + ' 張。';
        log('萬燈鬼市：敗於' + item.foe + '，失去燈籠票' + lost + '張。');
      }
      reopen({ type: 'result', html: html });
    };

    try {
      window.V7Grid2.startDuel(G, R, {
        foe: { n: item.foe, '武': power(idx) },
        title: '祭具之座・奪回「' + item.n + '」',
        done: done
      });
    } catch (e) {
      if (settled) return;
      settled = true;
      flow = null;
      y.tried = false;
      y.duel = null;
      reopen({ type: 'street', msg: '守座的妖暫時不見蹤影，稍後再來。' });
    }
  }

  function onClick(ev) {
    var t = ev.target;
    var b = t && t.closest ? t.closest('[data-act]') : null;
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act');
    if (act === 'close') { close(); return; }
    var go = canGo(cur());
    if (!go.ok) { toast(go.why); close(); return; }
    if (act === 'stall') visit(Number(b.getAttribute('data-i')));
    else if (act === 'choose') choose(b.getAttribute('data-c'));
    else if (act === 'back') { view = null; draw(); }
    else if (act === 'ex') exchange(Number(b.getAttribute('data-n')));
    else if (act === 'duel') duel();
  }

  function removePanel() {
    var ov = document.getElementById('yi-ov');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function reopen(v) {
    if (!canGo(cur()).ok) return;
    css();
    removePanel();
    var ov = document.createElement('div');
    ov.id = 'yi-ov';
    ov.addEventListener('click', onClick);
    document.body.appendChild(ov);
    view = v || null;
    draw();
  }

  function open() {
    var s = cur();
    var go = canGo(s);
    if (!go.ok) { toast(go.why); return; }
    if (flow && flow.s === s) return;
    flow = null;
    reopen(null);
  }

  function close() {
    removePanel();
    view = null;
    refreshChip();
    try {
      if (typeof R === 'function') R();
    } catch (e) { /* 主畫面重繪失敗不影響存檔 */ }
  }

  function init(game, render) {
    G = game;
    R = render;
    css();
    if (!bound) {
      bound = true;
      document.addEventListener('click', function (ev) {
        var t = ev.target;
        var b = t && t.closest ? t.closest('#yi-chip') : null;
        if (b && !b.disabled) open();
      });
    }
    load();
  }

  window.V7Yoi = {
    init: init,
    canGo: canGo,
    open: open,
    close: close,
    chip: chip,
    rite: rite,
    month: function (s) { if (s) st(s); },
    get busy() {
      return !!document.getElementById('yi-ov') || !!(flow && flow.s === cur());
    },
    _dbg: { apply: apply, pick: pick }
  };
})();
