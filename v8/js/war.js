// Reppuden / Kakushin / Sangokushi 10 Grand Tactical War Engine:
// Field / Naval (dynamic wind + fire spread) / Siege + Terrain Aptitudes (S/A/B/C) + Troop [攻][防][移] Skills + Private Army casualty sync!
window.V8War = (() => {
  let root = null;
  let W = null;
  const COLS = 12, ROWS = 9;
  const DIRS = ['東風', '南風', '西風', '北風'];
  const DIR_VEC = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const TER_NAME = {
    plain: '平地', forest: '密林', hill: '丘陵', road: '街道', river: '河川', camp: '營寨',
    sea: '深海', shallow: '淺海', reef: '暗礁', port: '港口',
    wall: '城壁', gate: '城門', tower: '箭櫓', honmaru: '本丸', moat: '水濠',
  };
  const APT_MOD = {
    S: { atk: 1.25, def: 1.12, mov: 1, label: 'S (+25%攻/+1動)' },
    A: { atk: 1.10, def: 1.05, mov: 0, label: 'A (+10%攻)' },
    B: { atk: 1.00, def: 1.00, mov: 0, label: 'B (標準)' },
    C: { atk: 0.85, def: 0.90, mov: 0, label: 'C (-15%攻)' },
  };

  function aptKeyFor(cellType, isYokaiWar = false) {
    if (isYokaiWar) return 'yokai';
    if (cellType === 'sea' || cellType === 'shallow' || cellType === 'port') return 'sea';
    if (cellType === 'river' || cellType === 'moat') return 'river';
    if (cellType === 'forest') return 'forest';
    if (cellType === 'hill') return 'hill';
    if (cellType === 'wall' || cellType === 'gate' || cellType === 'tower' || cellType === 'honmaru') return 'siege';
    return 'plain';
  }

  function unitApt(u, cellType) {
    const key = aptKeyFor(cellType, W?.isYokaiWar);
    const grade = (u.troop?.apt && u.troop.apt[key]) || 'B';
    return { key, grade, ...(APT_MOD[grade] || APT_MOD.B) };
  }

  function makeGrid(mode) {
    const g = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ t: mode === 'sea' ? 'sea' : 'plain', fire: 0, hp: 0 })));
    if (mode === 'field') {
      for (let x = 0; x < COLS; x++) g[4][x].t = 'road';
      for (let y = 0; y < ROWS; y++) if (y !== 4 && y !== 2 && y !== 6) g[y][6].t = 'river';
      [[1,2],[2,2],[1,6],[2,7],[8,2],[9,1],[8,7],[9,6],[5,1],[5,7]].forEach(([x,y]) => g[y][x].t = 'forest');
      [[3,1],[3,7],[7,3],[7,5],[4,5]].forEach(([x,y]) => g[y][x].t = 'hill');
      g[4][0].t = 'camp'; g[4][11].t = 'camp';
    } else if (mode === 'sea') {
      for (let y = 0; y < ROWS; y++) { g[y][0].t = 'port'; g[y][11].t = 'port'; g[y][1].t = 'shallow'; g[y][10].t = 'shallow'; }
      [[4,2],[5,2],[4,6],[7,4],[7,5],[6,7],[3,4]].forEach(([x,y]) => g[y][x].t = 'reef');
      [[5,3],[5,4],[5,5],[6,3],[6,4]].forEach(([x,y]) => g[y][x].t = 'shallow');
    } else {
      for (let y = 0; y < ROWS; y++) {
        g[y][6].t = (y === 4 || y === 1 || y === 7) ? 'road' : 'moat';
        if (y === 0 || y === 8) g[y][7].t = 'wall';
        else if (y === 4) { g[y][7].t = 'gate'; g[y][7].hp = 420; }
        else if (y === 2 || y === 6) { g[y][7].t = 'tower'; g[y][7].hp = 360; }
        else { g[y][7].t = 'wall'; g[y][7].hp = 480; }
        if (y >= 2 && y <= 6) g[y][9].t = (y === 4 ? 'gate' : 'wall');
        if (g[y][9].t === 'wall') g[y][9].hp = 420;
        if (g[y][9].t === 'gate') g[y][9].hp = 380;
      }
      g[4][10].t = 'honmaru';
      g[2][10].t = 'tower'; g[2][10].hp = 360;
      g[6][10].t = 'tower'; g[6][10].hp = 360;
      g[4][0].t = 'camp';
      [[2,2],[2,6],[4,1],[4,7]].forEach(([x,y]) => g[y][x].t = 'forest');
    }
    return g;
  }

  function makeUnit(charId, troopId, formId, side, x, y, idx, sqData = null) {
    const c = V8.charById(charId) || V8.getData().characters[0];
    const t = V8.troopById(troopId);
    const f = V8.formById(formId);
    const maxMen = sqData?.maxMen || (1000 + Math.round((c.stats.ld || 65) * 14));
    const men = sqData ? Math.max(200, sqData.men || maxMen) : maxMen;
    return {
      uid: `${side}_${idx}_${charId}`,
      sqIdx: side === 'ally' ? idx : null,
      charId: c.id,
      name: c.name,
      portrait: V8.portraitOf(c),
      troop: t,
      form: f,
      side, x, y,
      men, maxMen,
      train: sqData?.train ?? 65,
      morale: sqData?.morale ?? 90,
      sp: 60, maxSp: 85,
      ld: c.stats.ld, pw: c.stats.pw, iq: c.stats.iq,
      isYokai: c.id.startsWith('yk_'),
      done: false,
      dead: false,
      movBonus: 0,
      defCut: 0,
      activeAtkSkill: null,
      buff: 0,
    };
  }

  function start({ mode = 'field', kuniId = null, title = '天下大合戰', isYokaiWar = false } = {}) {
    const S = V8.getState();
    V8.syncTotalTroops();
    const maxUnits = Math.min(5, V8.currentRank().maxUnits + 1);
    const squad = S.squad.slice(0, maxUnits);

    const allyUnits = squad.map((sq, i) => {
      const trId = mode === 'sea' ? (sq.shipId || 'ship_seki') : sq.troopId;
      const y = [4, 2, 6, 1, 7][i] ?? 4;
      const x = i === 0 ? 1 : (i < 3 ? 2 : 1);
      return makeUnit(sq.charId, trId, sq.formationId || 'gyorin', 'ally', x, y, i, sq);
    });

    const isCn = S.land === 'cn';
    const useYokai = isYokaiWar || S.scenario === 'kouki';
    const foeChars = useYokai
      ? ['yk_shuten', 'yk_kyubi', 'yk_bone', 'yk_bone', 'yk_eclipse']
      : isCn
      ? ['sk_009', 'sk_013', 'sk_015', 'sk_016', 'sk_020']
      : ['sg_014', 'sg_016', 'sg_019', 'sg_024', 'sg_025'];
    const foeTroops = mode === 'sea'
      ? (isCn ? ['ship_louchuan', 'ship_mengchong', 'ship_turtle', 'ship_mengchong', 'ship_louchuan'] : ['ship_atake', 'ship_seki', 'ship_kobaya', 'ship_seki', 'ship_atake'])
      : (isCn ? ['tk_hcav', 'tk_spear', 'tk_rattan', 'tk_crossbow', 'tk_sorcerer'] : ['akazonae', 'spear', 'gun', 'bow', 'ninja']);

    const enemyUnits = foeChars.slice(0, mode === 'siege' ? 5 : 4).map((cid, i) => {
      const y = [4, 2, 6, 1, 7][i] ?? 4;
      const x = mode === 'siege' ? (i === 0 ? 10 : 8) : (i === 0 ? 10 : 9);
      return makeUnit(cid, foeTroops[i], i === 0 ? 'houen' : 'kakuyoku', 'enemy', x, y, i);
    });

    W = {
      mode, kuniId, title, isYokaiWar: useYokai,
      grid: makeGrid(mode),
      units: [...allyUnits, ...enemyUnits],
      turn: 1,
      maxTurns: mode === 'siege' ? 25 : 18,
      wind: Math.floor(Math.random() * 4),
      weather: mode === 'sea' ? '晴' : (Math.random() < 0.25 ? '雨' : '晴'),
      selUid: allyUnits[0]?.uid || null,
      actMode: 'move',
      logs: [`【${title}】開戰！${mode==='sea'?'海戰':mode==='siege'?'攻城戰':'野戰'}｜風向：${DIRS[0]}｜地形適性(S/A/B/C)與兵種技能已啟用！`],
    };
    W.logs[0] = `【${title}】開戰！${mode==='sea'?'海戰':mode==='siege'?'攻城戰':'野戰'}｜風：${DIRS[W.wind]}｜${W.weather}`;
    V8App.go('war');
    render();
    V8Audio.drum();
  }

  function unitAt(x, y) { return W.units.find(u => !u.dead && u.x === x && u.y === y); }
  function dist(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }

  function canPass(u, x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    const cell = W.grid[y][x];
    if (W.mode === 'sea') return cell.t !== 'reef';
    if (cell.t === 'wall' || cell.t === 'gate' || cell.t === 'tower') return cell.hp <= 0;
    return true;
  }

  function moveRange(u) {
    const S = V8.getState();
    const cell = W.grid[u.y]?.[u.x];
    const apt = unitApt(u, cell?.t || 'plain');
    let mv = (u.troop.mov || 3) + (u.form.mov || 0) + (apt.mov || 0) + (u.movBonus || 0);
    if (W.mode === 'sea' && (S.tech.navy || 0) >= 2) mv += 1;
    return Math.max(2, mv);
  }

  function atkRange(u) {
    const cell = W.grid[u.y]?.[u.x];
    let r = (u.troop.rng || 1) + (u.form.rngBonus || 0);
    if (cell?.t === 'hill') r += 1;
    return Math.max(1, r);
  }

  function counterMul(att, def) {
    const a = att.troop.cat, d = def.troop.cat;
    if (a === '槍兵' && (d === '騎兵' || d === '精銳騎')) return 1.35;
    if ((a === '騎兵' || a === '精銳騎') && (d === '弓兵' || d === '火器')) return 1.3;
    if (a === '火器' && (d === '步兵' || d === '精銳步' || d === '精銳騎')) return 1.25;
    if (def.isYokai && att.troop.antiYokai > 1.2) return att.troop.antiYokai;
    return 1.0;
  }

  function damage(att, def, mult = 1.0, isFire = false) {
    const S = V8.getState();
    const cellAtt = W.grid[att.y]?.[att.x];
    const cellDef = W.grid[def.y]?.[def.x];
    const aptAtt = unitApt(att, cellAtt?.t || 'plain');
    const aptDef = unitApt(def, cellDef?.t || 'plain');
    const trainMod = 0.8 + (att.train || 65) / 250; // 訓練度影響私兵戰力!
    let terDef = 1.0;
    if (cellDef?.t === 'forest') terDef = 0.72;
    if (cellDef?.t === 'hill') terDef = 0.85;
    if (cellDef?.t === 'camp' || cellDef?.t === 'honmaru') terDef = 0.78;
    const defShield = 1 - (def.defCut || 0);
    const rainMod = (W.weather === '雨' && att.troop.cat === '火器') ? ((S.tech.gun || 0) >= 2 ? 0.85 : 0.65) : 1.0;
    const fireMod = isFire ? (1 / Math.max(0.35, def.troop.fireRes || 1.0)) : 1.0;
    const techAtk = att.side === 'ally' ? (1 + ((att.troop.cat === '火器' ? S.tech.gun : att.troop.cat.includes('騎') ? S.tech.cavalry : S.tech.ashigaru) || 0) * 0.08) : 1.0;
    const raw = (att.troop.atk * 3.8 + att.ld * 1.4) * att.form.atk * aptAtt.atk * trainMod * counterMul(att, def) * mult * terDef * defShield * rainMod * fireMod * techAtk / (Math.max(0.7, def.form.def * aptDef.def * (def.troop.def / 52))) * (0.88 + Math.random() * 0.24);
    return Math.max(60, Math.round(raw));
  }

  function hitUnit(att, def, dmg, msgPrefix = '', moraleDrop = 10) {
    def.men = Math.max(0, def.men - dmg);
    def.morale = Math.max(0, def.morale - moraleDrop);
    if (def.men <= 0) {
      def.dead = true;
      W.logs.unshift(`💥 ${def.name} 部隊潰滅！`);
      if (att.side === 'ally') V8.addHeirloomKills(1);
    } else {
      W.logs.unshift(`${msgPrefix}${att.name}(${att.troop.name}) → ${def.name} 兵力 -${dmg}、士氣 -${moraleDrop}`);
    }
  }

  function attackWall(att, x, y, extraMult = 1.0) {
    const cell = W.grid[y][x];
    const apt = unitApt(att, 'siege');
    const dmg = Math.round((att.troop.atk * 2.2 + att.ld) * apt.atk * extraMult * (att.troop.antiWall || 1.0) * (1 + (V8.getState().tech.siege || 0) * 0.18));
    cell.hp = Math.max(0, cell.hp - dmg);
    W.logs.unshift(`🧱 ${att.name}(適性${apt.grade}) 轟擊 ${TER_NAME[cell.t]}，耐久 -${dmg}（剩 ${cell.hp}）`);
    if (cell.hp <= 0) { W.logs.unshift(`🎉 ${TER_NAME[cell.t]} 已攻破！`); cell.t = 'road'; }
    V8Audio.cannon();
  }

  function syncCasualtiesToPrivateArmy() {
    const S = V8.getState();
    W.units.forEach(u => {
      if (u.side === 'ally' && u.sqIdx != null && S.squad[u.sqIdx]) {
        // Retain at least 200 survivors so squad never disappears permanently
        S.squad[u.sqIdx].men = Math.max(200, u.men);
        S.squad[u.sqIdx].morale = Math.max(50, u.morale);
        S.squad[u.sqIdx].train = Math.min(100, (S.squad[u.sqIdx].train || 65) + 3);
      }
    });
    V8.syncTotalTroops();
  }

  function fireSpread() {
    const [dx, dy] = DIR_VEC[W.wind];
    const nf = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = W.grid[y][x];
      if (c.fire > 0) {
        const u = unitAt(x, y);
        if (u) {
          u.men = Math.max(0, u.men - Math.round(130 / Math.max(0.35, u.troop.fireRes || 1)));
          u.morale = Math.max(0, u.morale - 6);
          if (u.men <= 0) u.dead = true;
        }
        c.fire -= 1;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && Math.random() < (W.mode === 'sea' ? 0.35 : 0.25)) nf.push([nx, ny]);
      }
    }
    nf.forEach(([x, y]) => { if (W.grid[y][x].fire === 0) W.grid[y][x].fire = 2; });
  }

  function checkEnd() {
    const aAlive = W.units.some(u => u.side === 'ally' && !u.dead);
    const eAlive = W.units.some(u => u.side === 'enemy' && !u.dead);
    const captured = W.mode === 'siege' && W.units.some(u => u.side === 'ally' && !u.dead && W.grid[u.y][u.x].t === 'honmaru');
    const win = captured || !eAlive;
    const lose = !aAlive || (W.turn > W.maxTurns && W.mode === 'siege');
    if (!win && !lose) return false;

    const S = V8.getState();
    syncCasualtiesToPrivateArmy();
    if (win) {
      const bonus = W.mode === 'siege' ? 980 : W.mode === 'sea' ? 820 : 680;
      S.gold += bonus; S.fame += 25; S.spirit += V8.isRedFire() ? 220 : 100;
      V8.addMerit(W.mode === 'siege' ? 180 : 120);
      if (W.mode === 'siege') S.winsSiege++; else if (W.mode === 'sea') S.winsSea++; else S.winsField++;
      if (W.kuniId != null && W.mode === 'siege' && S.kuniState[W.kuniId]) S.kuniState[W.kuniId].owner = 'player';
      V8.toast(`🏆 大勝利！賞金 ${bonus} 貫（私兵戰損已結算，回城可補兵操練）`);
      V8.addLog(`【${W.title}】獲勝！賞金 ${bonus} 貫，私兵訓練度+3。`);
      V8Audio.fanfare();
    } else {
      V8.toast('本戰失利，私兵暫撤休整！');
      V8Audio.defeat();
    }
    V8.advanceDays(12);
    W = null;
    V8App.go('map');
    return true;
  }

  function endTurn() {
    if (!W) return;
    if (W.mode === 'siege') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (W.grid[y][x].t === 'tower' && W.grid[y][x].hp > 0) {
          const tgt = W.units.find(u => u.side === 'ally' && !u.dead && dist(x, y, u.x, u.y) <= 3);
          if (tgt) { tgt.men = Math.max(0, tgt.men - 120); W.logs.unshift(`🏹 箭櫓齊射 ${tgt.name} -120`); if (tgt.men <= 0) tgt.dead = true; }
        }
      }
    }
    W.units.filter(u => u.side === 'enemy' && !u.dead).forEach(en => {
      const allies = W.units.filter(u => u.side === 'ally' && !u.dead);
      if (!allies.length) return;
      allies.sort((a, b) => dist(en.x, en.y, a.x, a.y) - dist(en.x, en.y, b.x, b.y));
      const tgt = allies[0], rng = atkRange(en);
      if (dist(en.x, en.y, tgt.x, tgt.y) > rng) {
        for (let s = 0; s < Math.min(2, moveRange(en)); s++) {
          const cand = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[en.x+dx,en.y+dy]).filter(([nx,ny])=>canPass(en,nx,ny)&&!unitAt(nx,ny)).sort((a,b)=>dist(a[0],a[1],tgt.x,tgt.y)-dist(b[0],b[1],tgt.x,tgt.y));
          if (cand.length && dist(cand[0][0],cand[0][1],tgt.x,tgt.y) < dist(en.x,en.y,tgt.x,tgt.y)) { en.x=cand[0][0]; en.y=cand[0][1]; }
        }
      }
      if (dist(en.x, en.y, tgt.x, tgt.y) <= rng) hitUnit(en, tgt, damage(en, tgt, 0.9), '敵軍 ', 8);
    });
    fireSpread();
    W.turn += 1;
    if (W.turn % 3 === 0) { W.wind = (W.wind + 1) % 4; W.logs.unshift(`🌬️ 風向轉為【${DIRS[W.wind]}】！`); }
    W.units.forEach(u => {
      if (!u.dead) {
        u.done = false; u.movBonus = 0; u.defCut = 0; u.activeAtkSkill = null;
        u.sp = Math.min(u.maxSp, u.sp + 10);
        if (W.grid[u.y][u.x].t === 'camp') u.men = Math.min(u.maxMen, u.men + 80);
      }
    });
    W.selUid = W.units.find(u => u.side === 'ally' && !u.dead)?.uid || null;
    if (!checkEnd()) render();
  }

  function autoAlly() {
    if (!W) return;
    W.units.filter(u => u.side === 'ally' && !u.dead && !u.done).forEach(a => {
      const foes = W.units.filter(u => u.side === 'enemy' && !u.dead);
      if (!foes.length) return;
      foes.sort((u1, u2) => dist(a.x, a.y, u1.x, u1.y) - dist(a.x, a.y, u2.x, u2.y));
      const tgt = foes[0], rng = atkRange(a);
      const goalX = W.mode === 'siege' ? 10 : tgt.x, goalY = W.mode === 'siege' ? 4 : tgt.y;
      if (dist(a.x, a.y, tgt.x, tgt.y) > rng) {
        for (let s = 0; s < moveRange(a); s++) {
          const cand = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[a.x+dx,a.y+dy]).filter(([nx,ny])=>canPass(a,nx,ny)&&!unitAt(nx,ny)).sort((p,q)=>dist(p[0],p[1],goalX,goalY)-dist(q[0],q[1],goalX,goalY));
          if (cand.length && dist(cand[0][0],cand[0][1],goalX,goalY) < dist(a.x,a.y,goalX,goalY)) { a.x=cand[0][0]; a.y=cand[0][1]; }
        }
      }
      const adjWall = [[1,0],[0,1],[0,-1]].map(([dx,dy])=>[a.x+dx,a.y+dy]).find(([wx,wy])=>W.grid[wy]?.[wx]&&['gate','wall','tower'].includes(W.grid[wy][wx].t)&&W.grid[wy][wx].hp>0);
      if (dist(a.x, a.y, tgt.x, tgt.y) <= rng) hitUnit(a, tgt, damage(a, tgt), '', 10);
      else if (adjWall && W.mode === 'siege') attackWall(a, adjWall[0], adjWall[1]);
      a.done = true;
    });
    if (!checkEnd()) endTurn();
  }

  function clickCell(x, y) {
    if (!W) return;
    const sel = W.units.find(u => u.uid === W.selUid && !u.dead);
    const occupant = unitAt(x, y);
    if (occupant && occupant.side === 'ally') {
      W.selUid = occupant.uid; W.actMode = 'move'; V8Audio.click(); render(); return;
    }
    if (!sel || sel.done) return;
    const cell = W.grid[y][x];
    // Attack enemy or siege wall (with active Troop [攻] skill if toggled!)
    if (occupant && occupant.side === 'enemy' && dist(sel.x, sel.y, x, y) <= atkRange(sel)) {
      const sk = sel.activeAtkSkill;
      if (sk) {
        sel.sp -= sk.sp;
        if (sk.fire) cell.fire = 2;
        hitUnit(sel, occupant, damage(sel, occupant, sk.mult, sk.fire), `🔥【${sk.name}】`, sk.moraleDrop || 16);
        sel.activeAtkSkill = null;
        V8Audio.fire();
      } else {
        hitUnit(sel, occupant, damage(sel, occupant), '⚔️ ', 12);
        V8Audio.slash();
      }
      sel.done = true;
      if (!checkEnd()) render();
      return;
    }
    if (['gate','wall','tower'].includes(cell.t) && cell.hp > 0 && dist(sel.x, sel.y, x, y) <= atkRange(sel)) {
      const mult = sel.activeAtkSkill?.siegeBonus || 1.0;
      if (sel.activeAtkSkill) { sel.sp -= sel.activeAtkSkill.sp; sel.activeAtkSkill = null; }
      attackWall(sel, x, y, mult);
      sel.done = true;
      render();
      return;
    }
    if (!occupant && canPass(sel, x, y) && dist(sel.x, sel.y, x, y) <= moveRange(sel)) {
      sel.x = x; sel.y = y;
      W.actMode = 'atk';
      V8Audio.click();
      if (!checkEnd()) render();
    }
  }

  function render() {
    if (!root) return;
    if (!W) {
      root.innerHTML = `<div class="view-scroll"><div class="panel-card"><h3>尚未展開軍團合戰</h3><button class="btn btn-gold" onclick="V8App.go('council')">前往評定間／私兵兵營</button></div></div>`;
      return;
    }
    const sel = W.units.find(u => u.uid === W.selUid && !u.dead);
    const cellSize = window.innerWidth < 600 ? 40 : window.innerWidth < 960 ? 46 : 54;
    const forms = V8.getData().formations;
    const selCell = sel ? W.grid[sel.y]?.[sel.x] : null;
    const selApt = sel ? unitApt(sel, selCell?.t || 'plain') : null;
    const tsk = sel?.troop?.skills;

    let cellsHtml = '';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = W.grid[y][x];
      const u = unitAt(x, y);
      const d = sel ? dist(sel.x, sel.y, x, y) : 99;
      const canMv = sel && !sel.done && !u && canPass(sel, x, y) && d <= moveRange(sel);
      const canAt = sel && !sel.done && d <= atkRange(sel) && ((u && u.side === 'enemy') || (['gate','wall','tower'].includes(c.t) && c.hp > 0));
      const cls = ['wcell', 'wt-' + c.t, c.fire > 0 ? 'wt-fire' : '', canMv ? 'mv' : '', canAt ? 'atk' : '', (sel && sel.x === x && sel.y === y) ? 'sel' : ''].filter(Boolean).join(' ');
      const shortName = u ? (u.name.length > 3 ? u.name.slice(0, 2) : u.name) : '';
      const inner = u
        ? `<div class="wunit ${u.side} ${u.done?'done':''}" title="${u.name}｜${u.troop.name}｜兵${u.men}"><img src="${u.troop.art}" alt="${u.troop.name}"/><span class="wu-num">${Math.round(u.men/100)}百</span><div class="wu-lbl">${shortName}</div><div class="wu-hp"><i style="width:${Math.round(100*u.men/u.maxMen)}%"></i></div></div>`
        : (c.t === 'honmaru' ? '<b>本丸</b>' : c.t === 'gate' && c.hp > 0 ? `門${c.hp}` : c.t === 'tower' && c.hp > 0 ? '櫓' : c.t === 'camp' ? '營' : '');
      cellsHtml += `<div class="${cls}" data-x="${x}" data-y="${y}" title="${TER_NAME[c.t] || c.t}">${inner}</div>`;
    }
    const adjEnemy = sel ? W.units.find(u => u.side === 'enemy' && !u.dead && dist(sel.x, sel.y, u.x, u.y) <= 1) : null;

    root.innerHTML = `
      <div class="war-top">
        <div>
          <b style="color:var(--gold-bright);">🚩 ${W.title}</b>
          <span class="badge">第 ${W.turn}/${W.maxTurns} 回合</span>
          <span class="badge blue">風：${DIRS[W.wind]}</span>
          <span class="badge">${W.weather}</span>
          ${W.isYokaiWar ? `<span class="badge purple">妖界適性</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-indigo btn-sm" id="wr-auto">AI 委任進軍</button>
          <button class="btn btn-gold btn-sm" id="wr-end">結束回合</button>
          <button class="btn btn-sm" id="wr-quit">撤退</button>
        </div>
      </div>
      <div class="war-body">
        <div class="war-board-wrap">
          <div class="war-grid" style="--cs:${cellSize}px;grid-template-columns:repeat(${COLS},${cellSize}px);">${cellsHtml}</div>
        </div>
        <div class="war-side">
          ${sel ? `
            <div style="display:flex;gap:8px;align-items:center;">
              <img src="${sel.portrait}" style="width:48px;height:56px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--gold);"/>
              <div style="flex:1;min-width:0;">
                <b style="color:var(--gold-bright);">${sel.name}</b>
                <div style="font-size:0.74rem;color:#d8c6a8;">${sel.troop.name}｜訓${sel.train}｜士${sel.morale}</div>
                <div style="font-size:0.72rem;color:#9cd1ff;">兵 ${sel.men}｜動 ${moveRange(sel)}｜射 ${atkRange(sel)}｜氣 ${sel.sp}</div>
              </div>
            </div>
            <div style="background:rgba(255,244,218,0.06);padding:5px 8px;border-radius:7px;font-size:0.74rem;">
              當前地形：<b>${TER_NAME[selCell?.t] || '平地'}</b>
              <span class="apt apt-${selApt.grade}">${selApt.label}</span>
            </div>
            ${tsk ? `
            <div class="troop-skill-bar">
              <button class="tsk-btn atk ${sel.activeAtkSkill?'on':''}" id="tsk-atk" ${sel.sp>=tsk.atk.sp&&!sel.done?'':'disabled'}><b>[攻] ${tsk.atk.name}</b><small>氣${tsk.atk.sp}</small></button>
              <button class="tsk-btn def" id="tsk-def" ${sel.sp>=tsk.def.sp&&!sel.done?'':'disabled'}><b>[防] ${tsk.def.name}</b><small>氣${tsk.def.sp}</small></button>
              <button class="tsk-btn mov" id="tsk-mov" ${sel.sp>=tsk.mov.sp&&!sel.done?'':'disabled'}><b>[移] ${tsk.mov.name}</b><small>氣${tsk.mov.sp}</small></button>
            </div>` : ''}
            <select class="sel" id="wr-form" style="width:100%;">
              ${forms.map(f => `<option value="${f.id}" ${sel.form.id===f.id?'selected':''}>${f.name}陣（${f.desc}）</option>`).join('')}
            </select>
            ${adjEnemy ? `<button class="btn btn-primary btn-sm" id="wr-duel">⚔️ 陣前單挑【${adjEnemy.name}】</button>` : ''}
          ` : '<p style="font-size:0.82rem;color:#cbb89a;">點選我軍部隊下達指令</p>'}
          <div class="war-log">${W.logs.slice(0, 7).map(l => `<div>${l}</div>`).join('')}</div>
        </div>
      </div>
    `;

    root.querySelector('#wr-auto').onclick = autoAlly;
    root.querySelector('#wr-end').onclick = endTurn;
    root.querySelector('#wr-quit').onclick = () => { syncCasualtiesToPrivateArmy(); W = null; V8App.go('map'); };
    root.querySelectorAll('.wcell').forEach(el => el.onclick = () => clickCell(Number(el.dataset.x), Number(el.dataset.y)));

    if (sel && tsk) {
      const ba = root.querySelector('#tsk-atk');
      if (ba) ba.onclick = () => {
        sel.activeAtkSkill = sel.activeAtkSkill ? null : tsk.atk;
        if (sel.activeAtkSkill) V8.toast(`已啟用【${tsk.atk.name}】！請點選射程內敵軍或城門`);
        render();
      };
      const bd = root.querySelector('#tsk-def');
      if (bd) bd.onclick = () => {
        sel.sp -= tsk.def.sp; sel.defCut = tsk.def.dmgCut || 0.4; sel.morale = Math.min(100, sel.morale + (tsk.def.morale || 10));
        sel.done = true; V8.toast(`🛡️ ${sel.name} 施展【${tsk.def.name}】！${tsk.def.desc}`); V8Audio.heal(); render();
      };
      const bm = root.querySelector('#tsk-mov');
      if (bm) bm.onclick = () => {
        sel.sp -= tsk.mov.sp; sel.movBonus = (sel.movBonus || 0) + (tsk.mov.movAdd || 2);
        V8.toast(`💨 ${sel.name} 施展【${tsk.mov.name}】！本回合移動力 +${tsk.mov.movAdd}`); V8Audio.click(); render();
      };
    }

    const fSel = root.querySelector('#wr-form');
    if (fSel && sel) fSel.onchange = () => { sel.form = V8.formById(fSel.value); V8.toast(`${sel.name} 變陣為【${sel.form.name}】！`); render(); };

    const duelBtn = root.querySelector('#wr-duel');
    if (duelBtn && adjEnemy) duelBtn.onclick = () => {
      const savedWar = W;
      V8Duel.start({
        mode: 'duel', title: `陣前單挑：${sel.name} VS ${adjEnemy.name}`, enemyIds: [adjEnemy.charId], rewardGold: 300,
        onDone: win => {
          W = savedWar;
          if (win) { adjEnemy.men = Math.max(0, adjEnemy.men - 600); adjEnemy.morale = Math.max(0, adjEnemy.morale - 35); if (adjEnemy.men <= 0) adjEnemy.dead = true; W.logs.unshift(`🏆 單挑大勝！${adjEnemy.name} 士氣 -35！`); }
          V8App.go('war'); if (!checkEnd()) render();
        },
      });
    };
  }

  return { start, render, mount: el => { root = el; render(); } };
})();
