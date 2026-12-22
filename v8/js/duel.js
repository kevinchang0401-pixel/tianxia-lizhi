// Taiko-style Personal Combat (1v1 / 3v3 / 4v4) with Oreshika 2 Loot Slot Reel, Joint Spell Chorus & MP4 Attack Cut-ins
window.V8Duel = (() => {
  let root = null;
  let B = null; // active duel state

  // Taiko 5DX RPS counters
  const COUNTER = { '斬': '術', '突': '斬', '射': '突', '術': '打', '打': '射' };

  function makeUnit(charId, side, idx) {
    const c = V8.charById(charId) || V8.getData().characters[0];
    const S = V8.getState();
    const isHero = side === 'ally' && c.id === S.heroId;
    const hlAtk = isHero ? S.heirloom.atk : 0;
    const maxHp = 180 + c.stats.pw * 3 + c.stats.ld * 2;
    const maxSp = 60 + Math.round(c.stats.iq * 0.6);
    const sig = c.sig || { name: '一閃奧義', elem: '火', power: 2.2, spCost: 22, target: '單體', 效果: '強力奧義打擊', quote: '看招！' };
    return {
      uid: `${side}_${idx}_${c.id}`,
      charId: c.id,
      name: c.name,
      side,
      row: idx < 2 ? 'front' : 'back',
      portrait: V8.portraitOf(c),
      video: c.video,
      hp: maxHp, maxHp,
      sp: maxSp, maxSp,
      atk: Math.round(c.stats.pw * 0.85 + hlAtk),
      def: Math.round(c.stats.ld * 0.4 + c.stats.pw * 0.25),
      iq: c.stats.iq,
      spd: c.stats.pw * 0.5 + c.stats.iq * 0.5 + Math.random() * 15,
      sig,
      isYokai: c.id.startsWith('yk_'),
      world: c.world,
      dead: false,
      buff: 0,
    };
  }

  function start({ mode = 'duel', title = '個人決鬥', enemyIds = [], bg = '../assets/art2/bg/budo_owari.webp', rewardGold = 400, castleId = null, onDone = null } = {}) {
    const S = V8.getState();
    const allies = mode === 'duel'
      ? [S.heroId]
      : [S.heroId, ...S.party.filter(x => x !== S.heroId)].slice(0, mode === 'castle' ? 4 : 3);
    const enemies = enemyIds.length ? enemyIds : [S.land === 'cn' ? 'sk_002' : 'sg_014'];

    // Oreshika 2 Loot Slot Reel!
    const fever = V8.isRedFire();
    const slotPool = fever
      ? ['💰 1200貫', '🔥 赤火靈點+260', '⚔️ 金光秘傳書', '✨ 雙倍功勳']
      : ['💰 480貫', '🔮 靈點+120', '📜 奧義殘頁', '🍚 軍糧+400'];
    const lootSlots = [0, 1, 2].map(() => slotPool[Math.floor(Math.random() * slotPool.length)]);

    B = {
      mode, title, bg, rewardGold, castleId, onDone,
      units: [
        ...allies.map((id, i) => makeUnit(id, 'ally', i)),
        ...enemies.map((id, i) => makeUnit(id, 'enemy', i)),
      ],
      turn: 1,
      selTarget: null,
      busy: false,
      lootSlots,
      logs: [`【${title}】開戰！前排受近戰傷正常，後列減傷 30%。`],
    };
    const firstEn = B.units.find(u => u.side === 'enemy' && !u.dead);
    B.selTarget = firstEn?.uid || null;
    V8App.go('duel');
    render();
    V8Audio.drum();
  }

  function showCutin(unit, skillName, quote, onEnd) {
    const ov = document.getElementById('cutin-overlay');
    if (!ov) { onEnd?.(); return; }
    const body = document.getElementById('cutin-content');
    const isVid = Boolean(unit.video);
    body.innerHTML = isVid
      ? `<video class="cutin-media" src="${unit.video}" autoplay muted playsinline></video>`
      : `<img class="cutin-media" src="${unit.portrait}" alt="${unit.name}" />`;
    document.getElementById('cutin-title').textContent = `【${unit.name}】${skillName}`;
    document.getElementById('cutin-quote').textContent = quote || '奧義發動！';
    ov.classList.remove('hidden');
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      ov.classList.add('hidden');
      body.innerHTML = '';
      onEnd?.();
    };
    ov.onclick = done;
    const vid = body.querySelector('video');
    if (vid) {
      vid.onended = done;
      vid.onerror = done;
      setTimeout(done, 2400);
    } else {
      setTimeout(done, 1100);
    }
  }

  function calcDmg(att, def, mult = 1.0, kind = '斬') {
    const backMod = def.row === 'back' && (kind === '斬' || kind === '打') ? 0.7 : 1.0;
    const hl = att.side === 'ally' && def.isYokai ? (1 + V8.getState().heirloom.antiYokai / 100) : 1.0;
    const raw = (att.atk * 1.45 - def.def * 0.55) * mult * backMod * hl * (0.9 + Math.random() * 0.25);
    return Math.max(18, Math.round(raw));
  }

  function applyHit(def, dmg) {
    def.hp = Math.max(0, def.hp - dmg);
    if (def.hp <= 0) def.dead = true;
    const el = root?.querySelector(`[data-uid="${def.uid}"]`);
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  }

  function checkEnd() {
    const aAlive = B.units.some(u => u.side === 'ally' && !u.dead);
    const eAlive = B.units.some(u => u.side === 'enemy' && !u.dead);
    if (aAlive && eAlive) return false;
    const win = aAlive;
    const S = V8.getState();
    if (win) {
      const feverMul = V8.isRedFire() ? 2.0 : 1.0;
      const g = Math.round(B.rewardGold * feverMul);
      const sp = Math.round((B.mode === 'castle' ? 240 : 110) * feverMul);
      S.gold += g;
      S.spirit += sp;
      S.fame += 15;
      V8.addMerit(B.mode === 'castle' ? 120 : 65);
      V8.addHeirloomKills(B.units.filter(u => u.side === 'enemy').length);
      if (B.castleId && !S.clearedCastles.includes(B.castleId)) S.clearedCastles.push(B.castleId);
      V8.advanceDays(5);
      V8Audio.fanfare();
      V8.toast(`🏆 勝利！獲得 ${g} 貫、靈點 +${sp}${feverMul > 1 ? '（赤火雙倍！）' : ''}`);
      V8.addLog(`【${B.title}】獲勝！帶走拉霸戰利品：${B.lootSlots.join('、')}。`);
    } else {
      V8Audio.defeat();
      V8.toast('敗北了…退回城下町休整再戰！');
      V8.addLog(`【${B.title}】惜敗撤退。`);
    }
    const cb = B.onDone;
    B = null;
    if (cb) cb(win);
    else V8App.go('town');
    return true;
  }

  function enemyPhase() {
    if (!B) return;
    const allies = B.units.filter(u => u.side === 'ally' && !u.dead);
    const enemies = B.units.filter(u => u.side === 'enemy' && !u.dead);
    enemies.forEach(e => {
      if (!allies.length) return;
      const t = allies[Math.floor(Math.random() * allies.length)];
      const dmg = calcDmg(e, t, 0.92, '斬');
      applyHit(t, dmg);
      B.logs.unshift(`${e.name} 攻擊 ${t.name}，造成 ${dmg} 傷害！`);
    });
    // Regen SP
    B.units.forEach(u => { if (!u.dead) u.sp = Math.min(u.maxSp, u.sp + 10); });
    B.turn += 1;
    B.busy = false;
    if (!checkEnd()) render();
  }

  function playerAct(skill) {
    if (!B || B.busy) return;
    const actor = B.units.find(u => u.side === 'ally' && !u.dead);
    const tgt = B.units.find(u => u.uid === B.selTarget && !u.dead) || B.units.find(u => u.side === 'enemy' && !u.dead);
    if (!actor || !tgt) return;
    if (actor.sp < (skill.sp || 0)) { V8.toast('氣力不足！'); return; }

    B.busy = true;
    actor.sp -= (skill.sp || 0);
    const alliesAlive = B.units.filter(u => u.side === 'ally' && !u.dead);
    const enemiesAlive = B.units.filter(u => u.side === 'enemy' && !u.dead);

    const exec = () => {
      if (skill.type === 'heal') {
        alliesAlive.forEach(a => { a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.35)); });
        B.logs.unshift(`✨ ${actor.name} 施展【${skill.name}】，全隊回復 35% 氣血！`);
        V8Audio.heal();
      } else if (skill.type === 'chorus') {
        const n = alliesAlive.length;
        const mul = n >= 4 ? 2.0 : n === 3 ? 1.73 : n === 2 ? 1.41 : 1.15;
        const techMul = 1 + (V8.getState().tech.kouki || 0) * 0.2;
        enemiesAlive.forEach(en => {
          const d = Math.round(calcDmg(actor, en, mul * techMul, '術'));
          applyHit(en, d);
        });
        B.logs.unshift(`🌟 ${n}人合體詠唱【${skill.name}】(×${mul})！席捲敵方全體！`);
        V8Audio.fire();
      } else if (skill.aoe) {
        enemiesAlive.forEach(en => {
          const d = calcDmg(actor, en, skill.mult, skill.kind || '斬');
          applyHit(en, d);
        });
        B.logs.unshift(`🔥 ${actor.name} 施展【${skill.name}】，橫掃敵方全體！`);
        V8Audio.cannon();
      } else {
        const d = calcDmg(actor, tgt, skill.mult, skill.kind || '斬');
        applyHit(tgt, d);
        B.logs.unshift(`${actor.name}【${skill.name}】擊中 ${tgt.name}，造成 ${d} 傷害！`);
        V8Audio.slash();
      }
      if (!checkEnd()) {
        render();
        setTimeout(enemyPhase, 450);
      }
    };

    if (skill.cutin) showCutin(actor, skill.name, skill.quote, exec);
    else exec();
  }

  function render() {
    if (!root) return;
    if (!B) {
      root.innerHTML = `<div class="view-scroll"><div class="panel-card"><h3>無進行中的個人戰</h3><button class="btn btn-gold" onclick="V8App.go('town')">返回城下町</button></div></div>`;
      return;
    }
    const actor = B.units.find(u => u.side === 'ally' && !u.dead);
    const allies = B.units.filter(u => u.side === 'ally');
    const enemies = B.units.filter(u => u.side === 'enemy');
    const allyCount = allies.filter(u => !u.dead).length;
    const chorusMul = allyCount >= 4 ? '×2.00' : allyCount === 3 ? '×1.73' : allyCount === 2 ? '×1.41' : '×1.15';

    const skills = [
      { id: 's_slash', name: '疾刃斬', kind: '斬', mult: 1.05, sp: 0, desc: '普攻・斬系（克術）' },
      { id: 's_thrust', name: '穿心突', kind: '突', mult: 1.25, sp: 10, desc: '貫穿後列・突系（克斬）' },
      { id: 's_shot', name: '連射箭', kind: '射', mult: 1.2, sp: 12, desc: '遠射狙擊・射系（克突）' },
      { id: 's_sig', name: actor?.sig?.name || '奧義一閃', kind: '斬', mult: actor?.sig?.power || 2.4, sp: 22, aoe: /全|前/.test(actor?.sig?.target || ''), cutin: true, quote: actor?.sig?.quote || '見識真正的力量！', desc: `★奧義特寫・耗氣 22` },
      { id: 's_chorus', name: '合體詠唱・破邪', type: 'chorus', kind: '術', sp: 24, aoe: true, cutin: true, quote: `${allyCount}人靈力共鳴，合體大術發動！`, desc: `降鬼合體 ${chorusMul}・全體` },
      { id: 's_heal', name: '千櫻祈燈舞', type: 'heal', kind: '術', sp: 18, desc: '全隊回復 35% 氣血' },
    ];

    const renderUnit = u => `
      <div class="duel-unit ${u.uid === actor?.uid ? 'active' : ''} ${u.uid === B.selTarget ? 'tgt' : ''} ${u.dead ? 'dead' : ''}" data-uid="${u.uid}">
        <img src="${u.portrait}" alt="${u.name}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="font-size:0.9rem;color:#fff2d6;">${u.name}</b>
            <span class="badge ${u.row==='front'?'red':'blue'}">${u.row==='front'?'前列':'後列'}</span>
          </div>
          <small style="color:#d8c6a8;">HP ${u.hp}/${u.maxHp}｜氣 ${u.sp}</small>
          <div class="duel-bar ${u.side==='enemy'?'en':''}"><i style="width:${Math.round(100*u.hp/u.maxHp)}%"></i></div>
          <div class="duel-bar sp"><i style="width:${Math.round(100*u.sp/u.maxSp)}%"></i></div>
        </div>
      </div>`;

    root.innerHTML = `
      <div class="duel-wrap">
        <div class="war-top">
          <div><b style="color:var(--gold-bright);">⚔️ ${B.title}</b> <span class="badge">第 ${B.turn} 回合</span></div>
          <button class="btn btn-sm" id="dl-quit">撤退</button>
        </div>
        <div class="duel-stage" style="background-image:url('${B.bg}')">
          <div class="slot-reel">${B.lootSlots.map(s => `<div class="slot-box">${s}</div>`).join('')}</div>
          <div class="duel-sides">
            <div class="duel-team">${allies.map(renderUnit).join('')}</div>
            <div class="duel-team">${enemies.map(renderUnit).join('')}</div>
          </div>
          <div class="war-log" style="position:relative;z-index:2;max-width:1040px;width:100%;margin:10px auto 0;">
            ${B.logs.slice(0, 4).map(l => `<div>${l}</div>`).join('')}
          </div>
        </div>
        <div class="duel-cards">
          ${skills.map((sk, i) => `
            <button class="skill-card ${sk.id==='s_sig'?'ult':sk.id==='s_chorus'?'chorus':''}" data-sk="${i}" ${actor && actor.sp >= sk.sp ? '' : 'disabled'}>
              <b>${sk.name}</b>
              <small>${sk.desc}</small>
              <small style="color:var(--gold-bright);">耗氣：${sk.sp}</small>
            </button>`).join('')}
        </div>
      </div>
    `;

    root.querySelector('#dl-quit').onclick = () => { B = null; V8App.go('town'); };
    root.querySelectorAll('.duel-unit').forEach(el => {
      el.onclick = () => {
        const u = B.units.find(x => x.uid === el.dataset.uid);
        if (u && u.side === 'enemy' && !u.dead) { B.selTarget = u.uid; render(); }
      };
    });
    root.querySelectorAll('[data-sk]').forEach(btn => {
      btn.onclick = () => playerAct(skills[Number(btn.dataset.sk)]);
    });
  }

  return { start, render, mount: el => { root = el; render(); } };
})();
