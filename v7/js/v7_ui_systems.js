/* v7.3 系統面板（指揮Claude）：把拜師、仕官晉升、經商店舖、結緣結婚、茶會、武道大會、
 * 人物名鑑（人物匯入）與攻擊動作接到 play.html。
 * 依賴：v7_core.js 與 8 個系統模組；play.html 需在 render 後呼叫 window.V7AfterRender()。
 * 立繪：data/art_map.json（repo 根目錄相對路徑）；攻擊：data/attack_manifest.json 的 repoSpriteAnim。
 */
(function () {
  'use strict';
  var G, R, mt, rp, cs, rl, tc, to, fx, db, eq, dc;
  var tempArt = {}, artMap = {}, anim2 = {}, atkMan = { entries: {} };
  var tab = 'train', skillSel = '劍術', dexSel = 'sg_001', busy = false;
  var HERO = '../assets/art2/hero/m_samurai_sengoku.webp';
  var SKILLS = ['劍術', '槍術', '弓術', '馬術', '砲術', '兵法', '算術', '交涉', '禮法', '醫術', '茶道', '鍛冶', '採礦', '採藥', '伐木', '漁獵', '開墾'];
  var TABS = [['train', '拜師'], ['career', '仕官'], ['shop', '店舖'], ['bond', '結緣'], ['tea', '茶會'], ['arena', '武道大會'], ['equip', '裝備'], ['castle', '妖魔城'], ['dex', '人物名鑑']];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nm(id) { if (id === 'player') return '主角'; var c = G.getCharacterById(id); return c ? c.name : id; }
  function art(id) { return id === 'player' ? HERO : (artMap[id] ? '../' + artMap[id] : null); }
  function face(id, size) {
    var u = art(id), s = size || 44;
    return u ? '<img class="v7f" src="' + esc(u) + '" style="width:' + s + 'px;height:' + Math.round(s * 1.25) + 'px" alt="">'
      : '<span class="v7f v7f0" style="width:' + s + 'px;height:' + Math.round(s * 1.25) + 'px">' + esc(nm(id).slice(0, 1)) + '</span>';
  }
  function say(r) { var el = $('sys-msg'); if (el) el.textContent = (r && (r.message || r.reason)) || ''; }
  function run(fn, months) {
    if (busy) return null;
    var r;
    try { r = G.runSystem(fn, months || 0); } catch (e) { r = { ok: false, message: e.message }; }
    R(); say(r); return r;
  }
  function btn(label, onclick, dis) {
    var b = document.createElement('button'); b.className = 'btn-primary v7b'; b.textContent = label; b.disabled = !!dis || busy; b.onclick = onclick; return b;
  }
  function row(html, buttons) {
    var d = document.createElement('div'); d.className = 'v7row'; d.innerHTML = '<div class="v7rt">' + html + '</div>';
    var bx = document.createElement('div'); bx.className = 'v7rb'; (buttons || []).forEach(function (b) { bx.appendChild(b); }); d.appendChild(bx); return d;
  }

  // ---- 攻擊動作：有 repo 動作序列圖就播序列圖，否則交給 V7Attack 的 CSS 後仰前衝 ----
  function spriteFor(id) {
    var e = atkMan.entries && atkMan.entries[id];
    var src = e && e.repoSpriteAnim && e.repoSpriteAnim.atk;
    if (!src) return null;
    for (var k in anim2) if (anim2[k] && anim2[k].src === src) return anim2[k];
    return null;
  }
  function attack(el, id, dir) {
    var e = atkMan.entries && atkMan.entries[id];
    var ready = function (v) { return typeof v === 'string' && /\.(mp4|webp|jpg|png)$/.test(v); };
    var sp = spriteFor(id);
    if ((e && (ready(e.video) || (Array.isArray(e.attackPose) && e.attackPose.every(ready)))) || !sp) {
      return Promise.race([fx.playAttack(el, id, { direction: dir, shakeTarget: $('v7-stage') || document.body }), new Promise(function (ok) { setTimeout(ok, 4500); })]);
    }
    return new Promise(function (done) {
      var img = el.querySelector('img'); var h = img ? img.clientHeight || 150 : 150; var w = Math.round(h * sp.fw / sp.fh);
      var d = document.createElement('div');
      d.style.cssText = 'width:' + w + 'px;height:' + h + 'px;background:url(../assets/art2/' + sp.src + ') 0 0/' + (w * sp.n) + 'px ' + h + 'px no-repeat;' + (dir === 'right' ? 'transform:scaleX(-1)' : '');
      if (img) img.style.display = 'none'; el.appendChild(d);
      var i = 0, t = setInterval(function () {
        i++; d.style.backgroundPosition = (-i * w) + 'px 0';
        if (i === Math.floor(sp.n * 0.6)) fx.triggerShake($('v7-stage') || document.body);
        if (i >= sp.n - 1) { clearInterval(t); setTimeout(function () { d.remove(); if (img) img.style.display = ''; done(); }, 120); }
      }, 50);
    });
  }

  // ---- 各分頁 ----
  function viewTrain(box, st) {
    var sel = document.createElement('select');
    SKILLS.forEach(function (s) { var o = document.createElement('option'); o.value = s; o.textContent = s + '（目前 ' + (st.skills[s] || 0) + '）'; if (s === skillSel) o.selected = true; sel.appendChild(o); });
    sel.onchange = function () { skillSel = sel.value; R(); };
    var p = document.createElement('p'); p.className = 'v7note'; p.textContent = '先送禮讓名師好感達 10 以上，再拜師。熟練 90＋好感 75 可學到名師招牌技。'; box.appendChild(sel); box.appendChild(p);
    mt.findMasters(skillSel, 80).slice(0, 6).forEach(function (m) {
      var aff = st.affinity[m.id] || 0;
      box.appendChild(row(face(m.id) + '<b>' + esc(m.name) + '</b>　' + skillSel + ' ' + ((m['技藝熟練'] || {})[skillSel] || m.skillLevel || '') + '｜好感 ' + aff, [
        btn('送禮（50貫）', function () { run(function (s) { return rl.giveGift(s, m.id, { name: '土產', value: 50 }, m.name); }, 0); }),
        btn('拜師（1月）', function () { run(function (s) { return mt.trainWithMaster(s, m.id, skillSel); }, 1); })
      ]));
    });
  }
  function viewCareer(box, st) {
    var c = st.career;
    if (!c || !c.lordId) {
      box.appendChild(row(face('sg_001') + '尚未仕官。仕官需名望與主君好感（織田信長）。', [btn('仕官織田家', function () { run(function (s) { return rp.joinLord(s, 'sg_001', '織田信長'); }, 0); })]));
      return;
    }
    var nx = rp.getNextRank ? rp.getNextRank(st) : null;
    box.appendChild(row(face(c.lordId) + '主君 <b>' + esc(c.lordName) + '</b>｜身分 <b>' + esc(c.rankName) + '</b>｜功勳 ' + (c.merit || 0) +
      (nx && nx.name ? '<br><span class="v7note">下一階 ' + esc(nx.name) + '：功勳 ' + nx.minMerit + '、名望 ' + nx.minFame + '、主君好感 ' + nx.minLordAffinity + '</span>' : ''), [
      btn('執行主命（1月）', function () {
        run(function (s) { var gain = 30 + Math.round(s.stats['武藝'] / 4 + s.stats['名望'] / 4); var r = rp.addMerit(s, gain, '主命'); var p = rp.collectStipend(s); s.affinity[c.lordId] = (s.affinity[c.lordId] || 0) + 2; r.message = '完成主命：功勳 +' + gain + '，領月俸 ' + ((p && p.stipend) || 0) + ' 貫' + (r.eligibleForPromotion ? '，已可申請晉升！' : '。'); return r; }, 1);
      }),
      btn('申請晉升', function () { run(function (s) { return rp.tryPromote(s); }, 0); })
    ]));
  }
  function viewShop(box, st) {
    var h = document.createElement('p'); h.className = 'v7note'; h.textContent = '特產行情（本月）：在產地便宜買，到需求高的據點賣。不花月份。'; box.appendChild(h);
    cs.getSpecialtyMarket(st.locationId, st.turn).forEach(function (q) {
      var have = (st.cargo && st.cargo[q.id] && (st.cargo[q.id].qty || st.cargo[q.id])) || 0;
      box.appendChild(row('<b>' + esc(q.name) + '</b>　買 ' + q.buyPrice + '／賣 ' + q.sellPrice + (q.isOrigin ? '（產地）' : '') + (q.isHighDemand ? '（高需求）' : '') + '｜持有 ' + (typeof have === 'number' ? have : 0), [
        btn('買5', function () { run(function (s) { return cs.buySpecialty(s, s.locationId, q.id, 5, s.turn); }, 0); }),
        btn('賣5', function () { run(function (s) { return cs.sellSpecialty(s, s.locationId, q.id, 5, s.turn); }, 0); })
      ]));
    });
    var h2 = document.createElement('p'); h2.className = 'v7note'; h2.textContent = '城下町武具店（買得起的前 6 件）：'; box.appendChild(h2);
    cs.listShopEquipment().filter(function (it) { return (st.inventory || []).indexOf(it.id) < 0; })
      .sort(function (a, b) { return (a['價格'] || 0) - (b['價格'] || 0); }).filter(function (it) { return (it['價格'] || 0) <= Math.max(st.gold, 200) * 1.5; }).slice(0, 6)
      .forEach(function (it) {
        box.appendChild(row('<b>' + esc(it.name) + '</b>（' + esc(it['部位']) + '/' + esc(it.rarity) + '）' + (it['價格'] || 0) + ' 貫', [btn('購入', function () { run(function (s) { return cs.buyEquipment(s, it.id); }, 0); })]));
      });
    (st.inventory || []).forEach(function (iid) {
      var it = cs.items.filter(function (x) { return x.id === iid; })[0]; if (!it) return;
      box.appendChild(row('持有：' + esc(it.name), [btn('賣出', function () { run(function (s) { return cs.sellEquipment(s, iid); }, 0); })]));
    });
  }
  function viewBond(box, st) {
    var id = $('npc-select') ? $('npc-select').value : Object.keys(st.affinity)[0];
    if (!id) return;
    var aff = st.affinity[id] || 0, rel = st.relationships || {};
    var stage = rl.getAffinityStage ? rl.getAffinityStage(aff) : '';
    box.appendChild(row(face(id, 70) + '<b>' + esc(nm(id)) + '</b>　好感 ' + aff + '（' + esc(stage && stage.name || stage) + '）' +
      ((rel.bondedIds || []).indexOf(id) >= 0 ? '　★知己' : '') + (rel.spouseId === id ? '　♥配偶' : '') +
      '<br><span class="v7note">對象用上方「結緣拜訪對象」切換。知己需好感 60，成親需好感 85、名望 40、聘禮 200 貫。</span>', [
      btn('談心（1月）', function () { run(function (s) { return rl.talk(s, id, nm(id)); }, 1); }),
      btn('送禮（100貫）', function () { run(function (s) { return rl.giveGift(s, id, { name: '名物', value: 100 }, nm(id)); }, 0); }),
      btn('結為知己', function () { run(function (s) { return rl.formBond(s, id, nm(id)); }, 0); }),
      btn('求婚', function () { run(function (s) { return rl.proposeMarriage(s, id, nm(id)); }, 0); })
    ]));
  }
  function viewTea(box, st) {
    var guests = window.V7World.filterIds(Object.keys(st.affinity)).sort(function (a, b) { return st.affinity[b] - st.affinity[a]; });
    tc.getTiers().forEach(function (t) {
      var g = guests.slice(0, t.maxGuests);
      box.appendChild(row('<b>' + esc(t.name) + '</b>　' + t.cost + ' 貫｜邀請：' + g.map(function (x) { return face(x, 28) + esc(nm(x)); }).join('、'), [
        btn('舉辦（1月）', function () { run(function (s) { return tc.hostTeaParty(s, t.id, g, {}); }, 1); })
      ]));
    });
  }
  function viewArena(box, st) {
    box.appendChild(row('御前武道大會：8 人單淘汰。奪冠可得 600 貫、名望、武藝。', [btn('參加（1月）', function () { arena(); })]));
    var stg = document.createElement('div'); stg.id = 'v7-stage'; stg.className = 'v7stage';
    stg.style.backgroundImage = 'url(' + (to.getArenaBackground ? to.getArenaBackground() : '../assets/art2/bg/bg_dojo_jp.webp') + ')';
    stg.innerHTML = '<div class="v7side" id="v7-a"></div><div class="v7vs" id="v7-vs">　</div><div class="v7side" id="v7-b"></div>'; box.appendChild(stg);
  }
  async function arena() {
    var rounds = [];
    var r = run(function (s) {
      var br = to.createTournament(s), guard = 0;
      while (!br.finished && guard++ < 5) rounds.push(to.runNextRound(s, br, {}));
      return { ok: true, message: br.champion && br.champion.isPlayer ? '武道大會奪冠！' : '武道大會結束，冠軍：' + (br.champion ? br.champion.name : '？') };
    }, 1);
    if (!r || r.ok === false) return;
    var final = r.message; busy = true;
    for (var i = 0; i < rounds.length; i++) {
      var ms = (rounds[i].matches || []).filter(function (m) { return m.fighterA === G.getState().playerName || m.fighterB === G.getState().playerName || rounds[i].round === '決賽'; });
      for (var j = 0; j < ms.length; j++) {
        var m = ms[j], turns = m.turns || [];
        var aId = (turns.filter(function (t) { return t.attackerName === m.fighterA; })[0] || {}).attackerId;
        var bId = (turns.filter(function (t) { return t.attackerName === m.fighterB; })[0] || {}).attackerId;
        if (!$('v7-a')) break;
        $('v7-a').innerHTML = face(aId || 'player', 120) + '<div>' + esc(m.fighterA) + '</div>';
        $('v7-b').innerHTML = face(bId || 'player', 120) + '<div>' + esc(m.fighterB) + '</div>';
        $('v7-vs').textContent = (rounds[i].round || '') + '　VS';
        for (var k = 0; k < Math.min(turns.length, 6); k++) {
          var t = turns[k], left = t.attackerName === m.fighterA;
          $('v7-vs').textContent = t.attackerName + '「' + (t.skill || '') + '」' + (t.damage != null ? ' ' + t.damage : '');
          await attack(left ? $('v7-a') : $('v7-b'), t.attackerId, left ? 'left' : 'right');
        }
        $('v7-vs').textContent = '勝者：' + m.winner;
        await new Promise(function (ok) { setTimeout(ok, 700); });
      }
    }
    busy = false; if ($('v7-vs')) $('v7-vs').textContent = final; say({ message: final }); R();
  }
  function viewEquip(box, st) {
    var b = eq.calculateBonuses(st);
    box.appendChild(row('<b>目前裝備</b>　' + esc(b.summaryText || '') + '<br><span class="v7note">對人戰力 ' + b.vsHumanPower + '｜對妖戰力 ' + b.vsDemonPower + '。裝備在「店舖」買。</span>', [
      btn('一鍵最強（綜合）', function () { run(function (s) { return eq.autoEquipBest(s, 'total'); }, 0); }),
      btn('一鍵最強（對妖）', function () { run(function (s) { return eq.autoEquipBest(s, 'demon'); }, 0); })
    ]));
    eq.getInventory(st).forEach(function (it) {
      box.appendChild(row('<b>' + esc(it.name) + '</b>（' + esc(it.slot) + '/' + esc(it.rarity) + '）基本 +' + it.baseValue + '、對人 +' + it.humanBonusPct + '%、對妖 +' + it.demonBonusPct + '%' + (it.isEquipped ? '　<b>裝備中</b>' : ''), [
        it.isEquipped ? btn('卸下', function () { run(function (s) { return eq.unequipSlot(s, it.slot); }, 0); })
          : btn('裝備', function () { run(function (s) { return eq.equipItem(s, it.id); }, 0); })
      ]));
    });
  }
  function viewCastle(box, st) {
    var allies = window.V7World.filterIds(Object.keys(st.affinity)).sort(function (a, b) { return st.affinity[b] - st.affinity[a]; }).slice(0, 2);
    var p = document.createElement('p'); p.className = 'v7note';
    p.innerHTML = '同行：' + allies.map(function (x) { return face(x, 28) + esc(nm(x)); }).join('、') + '（好感最高兩位）｜你的對妖戰力 ' + eq.calculateBonuses(st).vsDemonPower;
    box.appendChild(p);
    dc.getCastles().forEach(function (c) {
      var done = st.flags && st.flags.clearedCastles && st.flags.clearedCastles.indexOf(c.id) >= 0;
      box.appendChild(row('<b>' + esc(c.name) + '</b>　難度 ' + c.difficulty + '｜建議戰力 ' + c.recommendedPower + '｜獎勵 ' + c.reward.gold + ' 貫' + (done ? '　★已攻克' : ''), [
        btn('討伐（1月）', function () { raid(c, allies); })
      ]));
    });
    var stg = document.createElement('div'); stg.id = 'v7-stage'; stg.className = 'v7stage';
    stg.style.backgroundImage = 'url(../assets/art2/bg/bg_shrine_jp.webp)';
    stg.innerHTML = '<div class="v7side" id="v7-a"></div><div class="v7vs" id="v7-vs">　</div><div class="v7side" id="v7-b"></div>'; box.appendChild(stg);
  }
  async function raid(c, allies) {
    var r = run(function (s) { return dc.raidCastle(s, c.id, { allyIds: allies }); }, 1);
    if (!r || r.ok === false) return;
    var hits = [];
    (r.battleLog || []).forEach(function (t) { (t.events || []).forEach(function (e) { if (e.type === 'attack') hits.push(e); }); });
    var isOurs = function (id) { return id === 'player' || /^s[gk]_/.test(id); };
    var show = hits.filter(function (e) { return isOurs(e.attackerId); }).slice(0, 4).concat(hits.filter(function (e) { return !isOurs(e.attackerId); }).slice(0, 2));
    busy = true;
    for (var i = 0; i < show.length && $('v7-a'); i++) {
      var e = show[i], ours = isOurs(e.attackerId);
      $('v7-a').innerHTML = face(ours ? e.attackerId : e.targetId, 120) + '<div>' + esc(ours ? e.attackerName : e.targetName) + '</div>';
      $('v7-b').innerHTML = face(ours ? e.targetId : e.attackerId, 120) + '<div>' + esc(ours ? e.targetName : e.attackerName) + '</div>';
      $('v7-vs').textContent = e.attackerName + '「' + (e.skill || '') + '」' + (e.damage != null ? ' ' + e.damage : '');
      await attack(ours ? $('v7-a') : $('v7-b'), e.attackerId, ours ? 'left' : 'right');
    }
    busy = false; if ($('v7-vs')) $('v7-vs').textContent = r.victory ? '攻克！' : '撤退'; say(r); R();
  }
  function viewDex(box) {
    var chars = (db && db.characters && db.characters.length ? db.characters : G.data.characters);
    var sel = document.createElement('select');
    chars.forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = (c.world === '三國' ? '【三國】' : '') + c.name + (artMap[c.id] ? (tempArt[c.id] ? '（暫用立繪）' : '') : '（無立繪）'); if (c.id === dexSel) o.selected = true; sel.appendChild(o); });
    sel.onchange = function () { dexSel = sel.value; R(); }; box.appendChild(sel);
    var c = chars.filter(function (x) { return x.id === dexSel; })[0]; if (!c) return;
    var six = ['統御', '武力', '智力', '政治', '外交', '魅力'].map(function (k) { return k + ' ' + (c[k] != null ? c[k] : '-'); }).join('　');
    var sig = c['招牌技'] || {};
    var stg = document.createElement('div'); stg.id = 'v7-stage'; stg.className = 'v7stage v7dex';
    stg.innerHTML = '<div class="v7side" id="v7-a">' + face(c.id, 130) + '</div><div class="v7rt"><b>' + esc(c.name) + '</b>　' + esc(c.tag || '') +
      '<br>' + six + '<br>招牌技：' + esc(sig.name || '') + '（' + esc(sig.rarity || '') + '）' + esc(sig['效果'] || '') + '<br>初始據點：' + esc(c['初始據點'] || '') + '</div>';
    box.appendChild(stg);
    box.appendChild(btn('看招式', function () { attack($('v7-a'), c.id, 'left'); }));
  }

  function draw() {
    var st = G.getState(); if (!st) return;
    var host = $('sys-card');
    if (!host) {
      host = document.createElement('section'); host.className = 'card v7card'; host.id = 'sys-card';
      host.innerHTML = '<h2>更多系統</h2><div id="sys-tabs" class="btn-row"></div><p id="sys-msg" class="v7msg"></p><div id="sys-body"></div>';
      document.querySelector('.grid').appendChild(host);
    }
    var tabs = $('sys-tabs'); tabs.innerHTML = '';
    TABS.forEach(function (t) { var b = document.createElement('button'); b.className = 'btn-loc' + (t[0] === tab ? ' active' : ''); b.textContent = t[1]; b.onclick = function () { tab = t[0]; say(null); R(); }; tabs.appendChild(b); });
    var box = $('sys-body'); if (busy && (tab === 'arena' || tab === 'castle')) return; box.innerHTML = '';
    ({ train: viewTrain, career: viewCareer, shop: viewShop, bond: viewBond, tea: viewTea, arena: viewArena, equip: viewEquip, castle: viewCastle, dex: viewDex })[tab](box, st);
    // 好感度面板加上立繪
    document.querySelectorAll('#affinity-panel .stat-box').forEach(function (el, i) {
      var id = Object.keys(st.affinity)[i]; if (id && !el.querySelector('.v7f')) el.insertAdjacentHTML('afterbegin', face(id, 32));
    });
  }

  window.V7Systems = {
    setTab: function (t) { tab = t; say(null); R(); },
    init: async function (game, render) {
      G = game; R = render;
      var css = document.createElement('style');
      css.textContent = '.v7card{grid-column:1/-1}.v7row{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px 0;border-bottom:1px dashed #d9cdb5}' +
        '.v7rt{flex:1 1 260px;font-size:.92rem;line-height:1.6}.v7rb{display:flex;gap:6px;flex-wrap:wrap}.v7b{padding:6px 10px;font-size:.85rem}' +
        '.v7f{display:inline-block;object-fit:cover;object-position:top;border-radius:6px;vertical-align:middle;margin-right:8px;background:#e8dcc4}' +
        '.v7f0{text-align:center;line-height:2.2;color:#8a6d3b;font-weight:bold}.v7note{font-size:.82rem;color:var(--muted)}.v7msg{min-height:1.2em;color:#a33;font-size:.9rem}' +
        '.v7stage{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-height:220px;margin-top:10px;padding:12px;border-radius:10px;background:#efe4cc center/cover;position:relative;overflow:hidden}' +
        '.v7side{position:relative;text-align:center;color:#fff;text-shadow:0 1px 3px #000;font-weight:bold}.v7vs{flex:1;text-align:center;color:#fff;text-shadow:0 1px 3px #000;font-size:1.05rem;font-weight:bold}' +
        '.v7side .v7-atk-video{position:absolute;top:0;left:50%;transform:translateX(-50%);height:150px;width:auto;mix-blend-mode:multiply}.v7dex .v7-atk-video{height:162px}' +
        '.v7dex{align-items:center;background:#f7f0e0}.v7dex .v7rt{color:#333}#affinity-panel .stat-box{display:flex;align-items:center}';
      document.head.appendChild(css);
      async function j(u) { try { var r = await fetch(u); return r.ok ? r.json() : null; } catch (e) { return null; } }
      var am = await j('./data/art_map.json'); artMap = (am && (am.map || am.characters || am)) || {};
      var ta = await j('./data/temp_art.json'); if (ta && ta.map) Object.keys(ta.map).forEach(function (k) { if (!artMap[k]) { artMap[k] = ta.map[k]; tempArt[k] = 1; } });
      var m2 = await j('../assets/art2/manifest.json'); anim2 = (m2 && m2.anim) || {};
      var items = await j('./data/items.json');
      mt = new window.V7MasterTraining(G.data.characters); rp = new window.V7RankPromotion(); cs = new window.V7CommerceShop(items);
      rl = new window.V7Relationship(); eq = new window.V7Equipment(items); dc = new window.V7DemonCastle(G.data.characters, items); tc = new window.V7TeaCeremony(); to = new window.V7Tournament(G.data.characters);
      fx = new window.V7Attack(); try { await fx.loadManifest('./data/attack_manifest.json'); atkMan = fx.manifest || atkMan; } catch (e) { }
      db = new window.V7DataImporter(); try { await db.loadAll('./data'); } catch (e) { db = null; }
      window.V7AfterRender = draw; draw();
    }
  };
})();
