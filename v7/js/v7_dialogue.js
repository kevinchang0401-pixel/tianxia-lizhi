/* v7.15 對話演出（CMD-239 第 3 項）：事件改成左右立繪＋下方對話框＋逐字顯示＋選項按鈕；說話者亮、其他人暗；背景依事件地點。
 * 資料：data/events.json（title/description/choices[].label/resultText/effects.affinity）、art_map.json、assets/art2/bg|keeper|hero。
 * 只用本專案素材。對外：window.V7Dialogue.init(game, render)。 */
(function () {
  'use strict';
  var G, R, ov = null, active = null, timer = 0, artMap = null, typing = null;
  var BG = { loc_kiyosu: 'bg_council_jp', loc_nagoya: 'bg_merchant_jp', loc_inuyama: 'bg_dojo_jp', loc_tsushima: 'bg_merchant_jp', loc_narumi: 'bg_tavern_jp' };
  var EBG = { evt_05_tea_gathering: 'bg_teahouse_jp', evt_08_dojo_tournament: 'bg_dojo_jp', evt_10_yokai_omen: 'bg_shrine_jp', evt_07_rice_fluctuation: 'bg_merchant_jp', evt_04_inuyama_duel: 'bg_dojo_jp', evt_09_ieyasu_alliance: 'bg_council_jp', evt_02_okehazama_eve: 'bg_council_jp' };
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function css() {
    if ($('dlg-css')) return;
    var s = document.createElement('style'); s.id = 'dlg-css';
    s.textContent = '#event-panel{display:none!important}' +
      '#dlg-ov{position:fixed;inset:0;z-index:9000;background:#000c;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif}' +
      '#dlg-st{position:relative;width:100%;height:100%;overflow:hidden;background:#222 center/cover;box-shadow:0 8px 40px #000}' +
      '#dlg-st:before{content:"";position:absolute;inset:0;background:linear-gradient(#0000 40%,#000a)}' +
      '.dlg-ttl{position:absolute;left:14px;top:10px;z-index:4;color:#fff;background:#0008;border-radius:6px;padding:3px 12px;font-weight:700;font-size:15px}' +
      '.dlg-fig{position:absolute;bottom:0;height:calc(88%*var(--k,1));width:42%;object-fit:contain;object-position:50% 100%;z-index:2;transition:filter .3s,opacity .3s,transform .3s;filter:brightness(.4);transform:translateY(8px)}' +
      '.dlg-fig.on{filter:none;transform:none;z-index:3}.dlg-fig.hf{bottom:14%}.dlg-fig.L{left:3%}.dlg-fig.R{right:3%}' +
      '#dlg-box{position:absolute;left:50%;transform:translateX(-50%);width:min(calc(100% - 28px),1120px);box-sizing:border-box;bottom:12px;z-index:5;background:#161018ee;border:2px solid #d9b45a;border-radius:10px;padding:10px 16px 12px;color:#fff;min-height:23%}' +
      '#dlg-nm{display:inline-block;background:#d9b45a;color:#2a1c05;font-weight:700;border-radius:6px;padding:0 12px;margin:-24px 0 4px;font-size:14px}' +
      '#dlg-tx{font-size:17px;line-height:1.6;min-height:3.2em;cursor:pointer}' +
      '#dlg-ch{display:flex;flex-direction:column;gap:6px;margin-top:6px}' +
      '#dlg-ch button{background:#3a2a10;color:#ffe9b0;border:1px solid #d9b45a;border-radius:8px;padding:8px 12px;font-size:16px;font-family:inherit;text-align:left;cursor:pointer}' +
      '#dlg-ch button:hover{background:#5a4018}#dlg-nx{float:right;color:#d9b45a;font-size:13px;animation:dlgb 1s infinite}@keyframes dlgb{50%{opacity:.3}}' +
      '@media(max-width:600px){#dlg-tx{font-size:15px}.dlg-fig{height:calc(68%*var(--k,1));width:62%;bottom:16%}.dlg-fig.L{left:-6%}.dlg-fig.R{right:-6%}#dlg-box{min-height:30%}}';
    document.head.appendChild(s);
  }
  function npcImg(id) { var p = artMap && artMap[id]; return p ? '../' + p : null; }
  function npcName(id) { var c = G.getCharacterById && G.getCharacterById(id); return c ? c.name : ''; }
  function at(u) { return V7Pic.cls(u) + '" style="--k:' + V7Pic.k(u); }
  function figs(a, speaker) {
    var h = '';
    h += '<img class="dlg-fig L' + (speaker === 'hero' ? ' on' : '') + at(window.V7Hero ? V7Hero.img() : HERO) + '" src="' + V7Pic.cut(window.V7Hero ? V7Hero.img() : HERO) + '" alt="">';
    if (a.npc) h += '<img class="dlg-fig R' + (speaker === 'npc' ? ' on' : '') + at(a.npc.img) + '" src="' + V7Pic.cut(a.npc.img) + '" alt="" onerror="this.style.display=\'none\'">';
    return h;
  }
  function say(a, speaker, text, after) {
    var st = $('dlg-st'); if (!st) return;
    st.querySelectorAll('.dlg-fig').forEach(function (e) { e.remove(); });
    st.insertAdjacentHTML('afterbegin', figs(a, speaker));
    var nm = speaker === 'hero' ? '你' : speaker === 'npc' ? a.npc.name : '旁白';
    $('dlg-nm').textContent = nm; $('dlg-ch').innerHTML = '';
    var tx = $('dlg-tx'), i = 0; clearInterval(timer);
    var done = false;
    function fin() { if (done) return; done = true; clearInterval(timer); typing = null; tx.textContent = text; after && after(); }
    typing = fin; tx.textContent = '';
    timer = setInterval(function () { i++; tx.textContent = text.slice(0, i); if (i >= text.length) fin(); }, 28);
  }
  function nextBtn(fn) {
    var ch = $('dlg-ch'); ch.innerHTML = '';
    var b = document.createElement('button'); b.id = 'dlg-go'; b.textContent = '▶ 繼續'; b.onclick = fn; ch.appendChild(b);
  }
  function open(evt, st) {
    var a = { evt: evt, npc: null };
    var npcId = null;
    evt.choices.forEach(function (c) { var af = (c.effects || {}).affinity; if (!npcId && af) Object.keys(af).forEach(function (k) { if (!npcId && npcImg(k)) npcId = k; }); });
    if (npcId) a.npc = { id: npcId, img: npcImg(npcId), name: npcName(npcId) || '來人' };
    var bg = EBG[evt.id] || BG[(evt.conditions || {}).locationId] || BG[st.locationId] || 'bg_council_jp';
    close(true);
    ov = document.createElement('div'); ov.id = 'dlg-ov';
    ov.innerHTML = '<div id="dlg-st" style="background-image:url(' + V7Term.img('../assets/art2/bg/' + bg + '.webp') + ')"><div class="dlg-ttl">' + esc(evt.title) + '</div><div id="dlg-box"><span id="dlg-nm"></span><div id="dlg-tx"></div><div id="dlg-ch"></div></div></div>';
    document.body.appendChild(ov); active = evt.id;
    $('dlg-tx').onclick = function () { if (typing) typing(); };
    say(a, 'none', evt.description, function () {
      var ch = $('dlg-ch');
      evt.choices.forEach(function (c, idx) {
        var b = document.createElement('button'); b.textContent = (idx + 1) + '．' + c.label;
        b.onclick = function () {
          var label = c.label;
          G.resolveEvent(idx);
          say(a, 'hero', '「' + label + '」', function () {
            nextBtn(function () {
              say(a, a.npc ? 'npc' : 'none', c.resultText || '', function () { nextBtn(function () { close(); R(); }); });
            });
          });
        };
        ch.appendChild(b);
      });
    });
  }
  function close(silent) { clearInterval(timer); typing = null; if (ov) { ov.remove(); ov = null; } if (!silent) active = null; }
  function check() {
    var st = G.getState(); if (!st) return;
    if (st.pendingEventId && active !== st.pendingEventId) {
      var evt = G.data.events.find(function (e) { return e.id === st.pendingEventId; });
      if (evt) open(evt, st);
    }
  }
  window.V7Dialogue = {
    init: function (game, render) {
      G = game; R = render; css();
      fetch('./data/art_map.json').then(function (r) { return r.json(); }).then(function (j) { artMap = j.map || j.characters || j; }).catch(function () { artMap = {}; }).then(function () {
        var prev = window.V7AfterRender;
        window.V7AfterRender = function () { if (prev) prev.apply(this, arguments); check(); };
        check();
      });
    },
    _dbg: { open: function () { var st = G.getState(); check(); return !!ov; } }
  };
})();
