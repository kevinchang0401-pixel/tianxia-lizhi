// Faithful Taiko Risshiden 5 DX Personal Combat (PK):
// 7x3 Tactical Dojo/Field Grid + Clickable Move Tiles + Highlighted Skill Range Preview + Secret-Art Wooden Cards (秘技札) + Ki Meter + MP4 Attack Cut-ins!
window.V8Duel = (() => {
  let root = null;
  let B = null;
  const COLS = 7, ROWS = 3;

  const DECK = [
    { name: '強襲斬', kind: '斬', shape: 'line2', ki: 0, gain: 18, mult: 1.18, desc: '直線2格｜氣+18' },
    { name: '燕返',   kind: '斬', shape: 'front3', ki: 14, gain: 0, mult: 1.48, desc: '前方扇3格｜高傷' },
    { name: '霞槍突', kind: '突', shape: 'line3', ki: 0, gain: 16, mult: 1.25, desc: '貫穿3格｜氣+16' },
    { name: '無雙突', kind: '突', shape: 'line3', ki: 18, gain: 0, mult: 1.62, desc: '破防穿刺3格' },
    { name: '連矢射', kind: '射', shape: 'line6', ki: 0, gain: 14, mult: 1.16, desc: '遠射6格｜氣+14' },
    { name: '火縄三段', kind: '射', shape: 'line5', ki: 20, gain: 0, mult: 1.65, desc: '遠距5格爆破' },
    { name: '雷符術', kind: '術', shape: 'cross', ki: 18, gain: 0, mult: 1.50, desc: '全圖十字落雷' },
    { name: '氣合回復', kind: '術', heal: 0.30, ki: 12, gain: 0, desc: '回血30%・穩陣' },
    { name: '疾步移動', kind: '歩', move: 2, ki: 0, gain: 15, desc: '自由移2格｜氣+15' },
  ];

  function drawHand(sigCard) {
    const out = [];
    for (let i = 0; i < 4; i++) out.push({ ...DECK[Math.floor(Math.random() * DECK.length)] });
    out.push({ ...DECK[8] });
    out.push({ ...sigCard });
    return out;
  }

  function start({ mode = 'duel', title = '太閣立志傳5DX 個人戰', enemyIds = [], bg = '../assets/art2/bg/budo_owari.webp', rewardGold = 450, castleId = null, onDone = null } = {}) {
    const S = V8.getState();
    const hero = V8.charById(S.heroId) || V8.getData().characters[0];
    const foeId = enemyIds[0] || (S.land === 'cn' ? 'sk_002' : 'sg_014');
    const foe = V8.charById(foeId) || V8.getData().characters[1];

    const sigCard = {
      name: hero.sig?.name || '秘傳・無想一閃',
      kind: '奧',
      shape: 'all',
      ki: 35,
      gain: 0,
      mult: Math.max(2.35, hero.sig?.power || 2.55),
      cutin: true,
      quote: hero.sig?.quote || '接我這記秘傳奧義！',
      desc: '★全場奧義・影片特寫',
    };
    const fever = V8.isRedFire();
    const pool = fever ? ['💰 1200貫', '🔥 赤火靈點+260', '⚔️ 金光秘傳書'] : ['💰 480貫', '🔮 靈點+120', '📜 奧義殘頁'];

    B = {
      mode, title, bg, rewardGold, castleId, onDone,
      enemyCount: Math.max(1, enemyIds.length),
      turn: 1, selCard: null, busy: false,
      sigCard,
      p: { name: hero.name, portrait: V8.portraitOf(hero), video: hero.video, x: 1, y: 1, hp: 280 + hero.stats.pw * 4, maxHp: 280 + hero.stats.pw * 4, ki: 42, maxKi: 100, atk: hero.stats.pw + (S.heirloom?.atk || 0), def: hero.stats.ld * 0.45 },
      e: { name: foe.name, portrait: V8.portraitOf(foe), video: foe.video, x: 5, y: 1, hp: 260 + foe.stats.pw * 4 + (enemyIds.length > 1 ? 140 : 0), maxHp: 260 + foe.stats.pw * 4 + (enemyIds.length > 1 ? 140 : 0), ki: 25, maxKi: 100, atk: foe.stats.pw, def: foe.stats.ld * 0.42, isYokai: foe.id.startsWith('yk_') },
      hand: drawHand(sigCard),
      lootSlots: [0, 1, 2].map(() => pool[Math.floor(Math.random() * pool.length)]),
      logs: [`【${title}】開戰！點選下方「秘技札」，再點選紅格攻擊或藍格移動！`],
    };
    V8App.go('duel');
    render();
    V8Audio.drum();
  }

  function inCardShape(card, cx, cy) {
    if (!card || !B) return false;
    const dx = Math.abs(cx - B.p.x), dy = Math.abs(cy - B.p.y);
    if (card.move) return !(cx === B.e.x && cy === B.e.y) && (dx + dy > 0 && dx + dy <= card.move);
    if (card.shape === 'all' || card.shape === 'cross') return true;
    if (card.shape === 'line2') return dy === 0 && cx > B.p.x && dx <= 2;
    if (card.shape === 'line3') return (dy === 0 && dx <= 3 && dx > 0);
    if (card.shape === 'front3') return dx <= 2 && dy <= 1 && (dx + dy > 0);
    if (card.shape === 'line5') return dx <= 5 && dy <= 1 && (dx + dy > 0);
    if (card.shape === 'line6') return dx <= 6 && (dx + dy > 0);
    return dx + dy <= 2;
  }

  function showCutin(fighter, skillName, quote, onEnd) {
    const ov = document.getElementById('cutin-overlay'); if (!ov) { onEnd?.(); return; }
    const body = document.getElementById('cutin-content');
    body.innerHTML = fighter.video ? `<video class="cutin-media" src="${fighter.video}" autoplay muted playsinline></video>` : `<img class="cutin-media" src="${fighter.portrait}"/>`;
    document.getElementById('cutin-title').textContent = `【${fighter.name}】${skillName}`;
    document.getElementById('cutin-quote').textContent = quote || '奧義發動！';
    ov.classList.remove('hidden');
    let fin = false;
    const done = () => { if (fin) return; fin = true; ov.classList.add('hidden'); body.innerHTML = ''; onEnd?.(); };
    ov.onclick = done;
    const v = body.querySelector('video');
    if (v) { v.onended = done; v.onerror = done; setTimeout(done, 2400); } else setTimeout(done, 1100);
  }

  function checkEnd() {
    if (B.p.hp > 0 && B.e.hp > 0) return false;
    const win = B.p.hp > 0, S = V8.getState();
    if (win) {
      const m = V8.isRedFire() ? 2 : 1, g = Math.round(B.rewardGold * m);
      S.gold += g; S.spirit += 130 * m; S.fame += 18;
      V8.addMerit(B.mode === 'castle' ? 120 : 65);
      V8.addHeirloomKills(B.enemyCount);
      if (B.castleId && !S.clearedCastles.includes(B.castleId)) S.clearedCastles.push(B.castleId);
      V8.advanceDays(5); V8Audio.fanfare();
      V8.toast(`🏆 個人戰勝利！獲得 ${g} 貫、靈點 +${130*m}`);
    } else { V8Audio.defeat(); V8.toast('敗北退場！'); }
    const cb = B.onDone; B = null;
    if (cb) cb(win); else V8App.go('town');
    return true;
  }

  function enemyAct() {
    if (!B) return;
    const d = Math.abs(B.e.x - B.p.x) + Math.abs(B.e.y - B.p.y);
    if (d > 2) {
      if (B.e.x > B.p.x) B.e.x--; else if (B.e.x < B.p.x) B.e.x++;
      if (B.e.y > B.p.y) B.e.y--; else if (B.e.y < B.p.y) B.e.y++;
      B.logs.unshift(`${B.e.name} 踏步逼近！（距離 ${Math.abs(B.e.x-B.p.x)+Math.abs(B.e.y-B.p.y)}）`);
    } else {
      const dmg = Math.max(22, Math.round((B.e.atk * 1.12 - B.p.def * 0.4) * (0.9 + Math.random() * 0.2)));
      B.p.hp = Math.max(0, B.p.hp - dmg);
      B.p.ki = Math.min(B.p.maxKi, B.p.ki + 10);
      B.logs.unshift(`${B.e.name} 反擊造成 ${dmg} 傷害！`);
      V8Audio.slash();
    }
    B.turn++; B.selCard = null; B.hand = drawHand(B.sigCard); B.busy = false;
    if (!checkEnd()) render();
  }

  function execCard(card, tx = null, ty = null) {
    if (!B || B.busy) return;
    if (B.p.ki < (card.ki || 0)) { V8.toast('氣力不足！'); return; }
    B.busy = true;
    B.p.ki = Math.max(0, Math.min(B.p.maxKi, B.p.ki - (card.ki || 0) + (card.gain || 0)));

    const run = () => {
      if (card.move) {
        if (tx != null && ty != null) { B.p.x = tx; B.p.y = ty; }
        else B.p.x = Math.min(B.e.x - 1, B.p.x + 1);
        B.logs.unshift(`💨 ${B.p.name} 移動至 (${B.p.x+1},${B.p.y+1})！`);
        V8Audio.click();
      } else if (card.heal) {
        const hv = Math.round(B.p.maxHp * card.heal);
        B.p.hp = Math.min(B.p.maxHp, B.p.hp + hv);
        B.logs.unshift(`✨ ${B.p.name} 氣合回復 +${hv}！`);
        V8Audio.heal();
      } else {
        const hit = inCardShape(card, B.e.x, B.e.y);
        if (hit) {
          const ay = B.e.isYokai ? (1 + (V8.getState().heirloom?.antiYokai || 0) / 100) : 1;
          const dmg = Math.max(30, Math.round((B.p.atk * 1.4 - B.e.def * 0.4) * (card.mult || 1.2) * ay * (0.9 + Math.random() * 0.2)));
          B.e.hp = Math.max(0, B.e.hp - dmg);
          B.logs.unshift(`🔥 ${B.p.name}【${card.name}】命中 ${B.e.name}，造成 ${dmg} 傷害！`);
          if (card.kind === '奧') V8Audio.cannon(); else if (card.kind === '射') V8Audio.fire(); else V8Audio.slash();
        } else {
          B.logs.unshift(`💨 ${card.name} 揮空（不在範圍內）！`);
        }
      }
      if (!checkEnd()) { render(); setTimeout(enemyAct, 400); }
    };
    if (card.cutin) showCutin(B.p, card.name, card.quote, run); else run();
  }

  function render() {
    if (!root) return;
    if (!B) { root.innerHTML = `<div class="view-scroll"><div class="panel-card"><h3>無進行中的個人戰</h3><button class="btn btn-gold" onclick="V8App.go('town')">返回</button></div></div>`; return; }
    const active = B.selCard != null ? B.hand[B.selCard] : null;
    const dist = Math.abs(B.e.x - B.p.x) + Math.abs(B.e.y - B.p.y);

    let cells = '';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const isP = B.p.x === x && B.p.y === y, isE = B.e.x === x && B.e.y === y;
      const inRange = active && inCardShape(active, x, y);
      const cls = ['pk-cell', isP?'p':isE?'e':'', inRange ? (active.move ? 'mv' : 'at') : ''].filter(Boolean).join(' ');
      cells += `<div class="${cls}" data-gx="${x}" data-gy="${y}">
        ${isP ? `<img src="${B.p.portrait}" class="pk-spr"/><span class="pk-nm a">${B.p.name}</span>` : ''}
        ${isE ? `<img src="${B.e.portrait}" class="pk-spr"/><span class="pk-nm e">${B.e.name}</span>` : ''}
      </div>`;
    }

    root.innerHTML = `
      <div class="duel-wrap">
        <div class="war-top" style="background:linear-gradient(180deg,#2f2014,#1a110a);">
          <div style="display:flex;align-items:center;gap:8px;">
            <img src="${B.p.portrait}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;object-position:top;border:1.5px solid #f0ca72;"/>
            <div><b style="color:#ffe28a;">${B.p.name}</b> <small>HP ${B.p.hp}/${B.p.maxHp} 氣 ${B.p.ki}</small>
              <div class="duel-bar" style="width:120px;"><i style="width:${Math.round(100*B.p.hp/B.p.maxHp)}%"></i></div>
              <div class="duel-bar sp" style="width:120px;"><i style="width:${Math.round(100*B.p.ki/B.p.maxKi)}%"></i></div>
            </div>
          </div>
          <div style="text-align:center;">
            <b style="color:var(--gold-bright);">⚔️ 第 ${B.turn} 回合｜距 ${dist} 格</b>
            <div style="font-size:0.7rem;color:#ffd8a8;">${B.lootSlots.join(' · ')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <div style="text-align:right;"><b style="color:#ff9b92;">${B.e.name}</b> <small>HP ${B.e.hp}/${B.e.maxHp}</small>
              <div class="duel-bar en" style="width:120px;"><i style="width:${Math.round(100*B.e.hp/B.e.maxHp)}%"></i></div>
            </div>
            <img src="${B.e.portrait}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;object-position:top;border:1.5px solid #ff6b6b;"/>
            <button class="btn btn-sm" id="dl-quit">撤退</button>
          </div>
        </div>
        <div class="duel-stage" style="background-image:url('${B.bg}');justify-content:center;">
          <div class="pk-grid" style="display:grid;grid-template-columns:repeat(${COLS},1fr);gap:6px;max-width:860px;width:100%;margin:0 auto;position:relative;z-index:2;padding:12px;background:rgba(28,19,12,0.55);border:2px solid #b88b3a;border-radius:12px;">
            ${cells}
          </div>
          <div class="war-log" style="position:relative;z-index:2;max-width:860px;width:100%;margin:8px auto 0;">${B.logs.slice(0,3).map(l=>`<div>${l}</div>`).join('')}</div>
        </div>
        <div class="duel-cards">
          ${B.hand.map((c, i) => {
            const okKi = B.p.ki >= (c.ki || 0);
            const sel = B.selCard === i;
            return `<button class="tk-hand-card k-${c.kind} ${sel?'sel-pk':''}" data-card="${i}" style="${sel?'transform:translateY(-8px);box-shadow:0 0 18px #ffe066;':''}" ${okKi?'':'disabled'}>
              <b>[${c.kind}] ${c.name}</b><small>${c.desc}</small>
              <small style="color:#2e7d5b;font-weight:700;">${c.ki?`氣-${c.ki}`:`氣+${c.gain||0}`}</small>
            </button>`;
          }).join('')}
        </div>
      </div>
      <style>
        .pk-cell{position:relative;height:clamp(74px,16vh,112px);background:rgba(245,235,212,0.16);border:1.5px solid rgba(212,166,74,0.38);border-radius:8px;display:flex;align-items:center;justify-content:center;cursor:pointer;}
        .pk-cell.mv{background:rgba(79,195,247,0.38);border-color:#7ce0ff;}
        .pk-cell.at{background:rgba(255,82,82,0.36);border-color:#ff847c;}
        .pk-spr{height:82%;width:auto;max-width:86%;object-fit:cover;object-position:top;border-radius:8px;border:2px solid #f0ca72;box-shadow:0 4px 10px rgba(0,0,0,0.65);}
        .pk-nm{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);font-size:0.65rem;padding:0 5px;border-radius:6px;white-space:nowrap;color:#fff;}
        .pk-nm.a{background:#1c4d7a;}.pk-nm.e{background:#8f2318;}
      </style>`;

    root.querySelector('#dl-quit').onclick = () => { B = null; V8App.go('town'); };
    root.querySelectorAll('[data-card]').forEach(btn => btn.onclick = () => {
      const i = Number(btn.dataset.card), c = B.hand[i];
      if (c.heal || c.cutin) { execCard(c); return; }
      if (B.selCard === i) { execCard(c); return; } // double tap fires immediately
      B.selCard = i; render();
    });
    root.querySelectorAll('.pk-cell').forEach(el => el.onclick = () => {
      const gx = Number(el.dataset.gx), gy = Number(el.dataset.gy);
      if (B.selCard != null) {
        const c = B.hand[B.selCard];
        if (c.move && inCardShape(c, gx, gy)) execCard(c, gx, gy);
        else if (!c.move) execCard(c, gx, gy);
      } else if (Math.abs(gx - B.p.x) + Math.abs(gy - B.p.y) <= 1 && !(gx === B.e.x && gy === B.e.y)) {
        B.p.x = gx; B.p.y = gy; B.logs.unshift(`移動至 (${gx+1},${gy+1})`); render();
      }
    });
  }

  return { start, render, mount: el => { root = el; render(); } };
})();
