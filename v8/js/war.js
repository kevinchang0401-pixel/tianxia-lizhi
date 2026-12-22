// Nobunaga's Ambition Reppuden (烈風傳) style Flat-Top HEX GRID Canvas War Engine
// Field / Naval (animated waves + wind compass + fire spread) / Siege (multi-tier stone walls, gates, towers, honmaru!)
// Full integration: 40 troops, S/A/B/C terrain aptitudes, [攻][防][移] skills, 8 formations, mid-battle duel, AI auto-command!
window.V8War = (() => {
  let root = null;
  let W = null;
  let canvas = null;
  let ctx = null;
  let hexR = 32;
  let ox = 48, oy = 48;
  const COLS = 12, ROWS = 8;
  const DIRS = ['東風', '南風', '西風', '北風'];
  const DIR_VEC = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const TER_NAME = {
    plain: '平地', forest: '密林', hill: '丘陵', road: '街道', river: '河川', camp: '本營',
    sea: '深海', shallow: '淺海', reef: '暗礁', port: '港口',
    wall: '石垣城壁', gate: '大手門', tower: '矢倉箭櫓', honmaru: '本丸天守', moat: '護城內濠', depot: '兵糧庫',
  };
  const APT_MOD = {
    S: { atk: 1.25, def: 1.12, mov: 1, label: 'S (+25%攻/+1動)' },
    A: { atk: 1.10, def: 1.05, mov: 0, label: 'A (+10%攻)' },
    B: { atk: 1.00, def: 1.00, mov: 0, label: 'B (標準)' },
    C: { atk: 0.85, def: 0.90, mov: 0, label: 'C (-15%攻)' },
  };
  let floats = [];

  function hexCenter(col, row) {
    const w = hexR * 1.5;
    const h = hexR * Math.sqrt(3);
    const x = ox + col * w;
    const y = oy + row * h + (col % 2 ? h / 2 : 0);
    return { x, y };
  }

  function hexPath(cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 180) * (60 * i);
      const px = cx + r * Math.cos(ang), py = cy + r * Math.sin(ang);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function pixelToHex(px, py) {
    let best = null, bestD = hexR * 1.1;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const pt = hexCenter(c, r);
      const d = Math.hypot(px - pt.x, py - pt.y);
      if (d < bestD) { bestD = d; best = { x: c, y: r }; }
    }
    return best;
  }

  function hexDist(ax, ay, bx, by) {
    // Odd-q offset to cube coords
    const acx = ax, acz = ay - (ax - (ax & 1)) / 2, acy = -acx - acz;
    const bcx = bx, bcz = by - (bx - (bx & 1)) / 2, bcy = -bcx - bcz;
    return Math.max(Math.abs(acx - bcx), Math.abs(acy - bcy), Math.abs(acz - bcz));
  }

  function aptKeyFor(cellType, isYokai) {
    if (isYokai) return 'yokai';
    if (cellType === 'sea' || cellType === 'shallow' || cellType === 'port') return 'sea';
    if (cellType === 'river' || cellType === 'moat') return 'river';
    if (cellType === 'forest') return 'forest';
    if (cellType === 'hill') return 'hill';
    if (cellType === 'wall' || cellType === 'gate' || cellType === 'tower' || cellType === 'honmaru') return 'siege';
    return 'plain';
  }
  function unitApt(u, t) {
    const k = aptKeyFor(t, W?.isYokaiWar);
    const g = (u.troop?.apt && u.troop.apt[k]) || 'B';
    return { key: k, grade: g, ...(APT_MOD[g] || APT_MOD.B) };
  }

  function makeGrid(mode) {
    const g = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ t: mode === 'sea' ? 'sea' : 'plain', fire: 0, hp: 0 })));
    if (mode === 'field') {
      for (let x = 0; x < COLS; x++) g[4][x].t = 'road';
      for (let y = 0; y < ROWS; y++) if (y !== 4 && y !== 2) g[y][6].t = 'river';
      [[1,2],[2,1],[2,6],[8,2],[9,1],[8,6],[9,6],[5,1],[5,6]].forEach(([x,y]) => g[y][x].t = 'forest');
      [[3,1],[3,6],[7,3],[7,5],[4,5]].forEach(([x,y]) => g[y][x].t = 'hill');
      g[4][0].t = 'camp'; g[4][11].t = 'camp';
    } else if (mode === 'sea') {
      for (let y = 0; y < ROWS; y++) { g[y][0].t = 'port'; g[y][11].t = 'port'; g[y][1].t = 'shallow'; g[y][10].t = 'shallow'; }
      [[4,2],[5,2],[4,5],[7,3],[7,5],[6,6],[3,4]].forEach(([x,y]) => g[y][x].t = 'reef');
      [[5,3],[5,4],[6,3],[6,4]].forEach(([x,y]) => g[y][x].t = 'shallow');
    } else {
      // Classic Reppuden 3-Kuruwa Castle: 外濠 -> 大手門/三之丸 -> 二之丸/兵糧庫 -> 內濠 -> 本丸天守!
      for (let y = 0; y < ROWS; y++) {
        g[y][4].t = (y === 3 || y === 4) ? 'road' : 'moat'; // 外濠
        if (y === 3 || y === 4) { g[y][5].t = 'gate'; g[y][5].hp = 360; } // 大手門
        else if (y === 1 || y === 6) { g[y][5].t = 'tower'; g[y][5].hp = 320; }
        else { g[y][5].t = 'wall'; g[y][5].hp = 420; }

        if (y >= 1 && y <= 6) {
          g[y][8].t = (y === 4 ? 'gate' : (y === 2 || y === 5 ? 'tower' : 'wall'));
          g[y][8].hp = y === 4 ? 380 : 400; // 二之丸門與矢倉
        }
      }
      g[1][7].t = 'depot'; g[1][7].hp = 180; // 兵糧庫（攻下奪糧+降敵士氣20!）
      g[6][7].t = 'depot'; g[6][7].hp = 180;
      g[3][9].t = 'moat'; g[5][9].t = 'moat';
      g[4][10].t = 'honmaru'; // 本丸天守!
      g[2][10].t = 'tower'; g[2][10].hp = 360;
      g[6][10].t = 'tower'; g[6][10].hp = 360;
      g[4][0].t = 'camp';
      [[1,2],[2,5],[2,1],[3,6]].forEach(([x,y]) => g[y][x].t = 'forest');
    }
    return g;
  }

  function makeUnit(charId, troopId, formId, side, x, y, idx, sqData = null) {
    const c = V8.charById(charId) || V8.getData().characters[0];
    const t = V8.troopById(troopId), f = V8.formById(formId);
    const maxMen = sqData?.maxMen || (1000 + Math.round((c.stats.ld || 65) * 14));
    const men = sqData ? Math.max(200, sqData.men || maxMen) : maxMen;
    return {
      uid: `${side}_${idx}_${charId}`, sqIdx: side === 'ally' ? idx : null,
      charId: c.id, name: c.name, portrait: V8.portraitOf(c),
      troop: t, form: f, side, x, y, men, maxMen,
      train: sqData?.train ?? 68, morale: sqData?.morale ?? 92,
      sp: 60, maxSp: 85, ld: c.stats.ld, pw: c.stats.pw, iq: c.stats.iq,
      isYokai: c.id.startsWith('yk_'), done: false, dead: false,
      movBonus: 0, defCut: 0, activeAtkSkill: null,
    };
  }

  function start({ mode = 'field', kuniId = null, title = '烈風傳合戰', isYokaiWar = false } = {}) {
    const S = V8.getState(); V8.syncTotalTroops();
    const maxUnits = Math.min(5, V8.currentRank().maxUnits + 1);
    const allyUnits = S.squad.slice(0, maxUnits).map((sq, i) =>
      makeUnit(sq.charId, mode === 'sea' ? (sq.shipId || 'ship_seki') : sq.troopId, sq.formationId || 'gyorin', 'ally', i === 0 ? 1 : (i < 3 ? 2 : 1), [4, 2, 6, 1, 5][i] ?? 4, i, sq)
    );
    const isCn = S.land === 'cn', useYokai = isYokaiWar || S.scenario === 'kouki';
    const foes = useYokai ? ['yk_shuten', 'yk_kyubi', 'yk_bone', 'yk_bone', 'yk_eclipse'] : isCn ? ['sk_009', 'sk_013', 'sk_015', 'sk_016', 'sk_020'] : ['sg_014', 'sg_016', 'sg_019', 'sg_024', 'sg_025'];
    const ftr = mode === 'sea' ? (isCn ? ['ship_louchuan','ship_mengchong','ship_turtle','ship_mengchong','ship_louchuan'] : ['ship_atake','ship_seki','ship_kobaya','ship_seki','ship_atake']) : (isCn ? ['tk_hcav','tk_spear','tk_rattan','tk_crossbow','tk_sorcerer'] : ['akazonae','spear','gun','bow','ninja']);
    const enemyUnits = foes.slice(0, mode === 'siege' ? 5 : 4).map((cid, i) =>
      makeUnit(cid, ftr[i], i === 0 ? 'houen' : 'kakuyoku', 'enemy', mode === 'siege' ? (i === 0 ? 10 : 8) : (i === 0 ? 10 : 9), [4, 2, 6, 1, 5][i] ?? 4, i)
    );
    W = { mode, kuniId, title, isYokaiWar: useYokai, grid: makeGrid(mode), units: [...allyUnits, ...enemyUnits], turn: 1, maxTurns: mode === 'siege' ? 25 : 18, wind: Math.floor(Math.random() * 4), weather: mode === 'sea' ? '晴' : (Math.random() < 0.25 ? '雨' : '晴'), selUid: allyUnits[0]?.uid || null, logs: [`【${title}】開戰！烈風傳六角格戰場｜風：${DIRS[0]}`] };
    W.logs[0] = `【${title}】開戰！風：${DIRS[W.wind]}｜${W.weather}`;
    floats = [];
    V8App.go('war');
    render();
    V8Audio.drum();
  }

  function unitAt(x, y) { return W.units.find(u => !u.dead && u.x === x && u.y === y); }
  function canPass(u, x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    const c = W.grid[y][x];
    if (W.mode === 'sea') return c.t !== 'reef';
    if (c.t === 'wall' || c.t === 'gate' || c.t === 'tower' || c.t === 'depot') return c.hp <= 0;
    return true;
  }
  function moveRange(u) {
    const apt = unitApt(u, W.grid[u.y]?.[u.x]?.t || 'plain');
    return Math.max(2, (u.troop.mov || 3) + (u.form.mov || 0) + (apt.mov || 0) + (u.movBonus || 0) + (W.mode === 'sea' && (V8.getState().tech.navy || 0) >= 2 ? 1 : 0));
  }
  function atkRange(u) { return Math.max(1, (u.troop.rng || 1) + (u.form.rngBonus || 0) + (W.grid[u.y]?.[u.x]?.t === 'hill' ? 1 : 0)); }

  function spawnFloat(col, row, text, color = '#ffe28a') {
    const pt = hexCenter(col, row);
    floats.push({ x: pt.x, y: pt.y - hexR * 1.02, text, color, life: 45 });
  }

  function damage(att, def, mult = 1.0, isFire = false) {
    const aa = unitApt(att, W.grid[att.y]?.[att.x]?.t || 'plain');
    const ad = unitApt(def, W.grid[def.y]?.[def.x]?.t || 'plain');
    const trMod = 0.8 + (att.train || 68) / 250;
    const fireMod = isFire ? (1 / Math.max(0.35, def.troop.fireRes || 1)) : 1;
    const raw = (att.troop.atk * 3.8 + att.ld * 1.4) * att.form.atk * aa.atk * trMod * mult * (1 - (def.defCut || 0)) * fireMod / Math.max(0.7, def.form.def * ad.def * (def.troop.def / 52)) * (0.9 + Math.random() * 0.22);
    return Math.max(60, Math.round(raw));
  }

  function hitUnit(att, def, dmg, prefix = '', mDrop = 10) {
    def.men = Math.max(0, def.men - dmg);
    def.morale = Math.max(0, def.morale - mDrop);
    spawnFloat(def.x, def.y, `-${dmg}`, att.side === 'ally' ? '#ffe066' : '#ff7b72');
    if (def.men <= 0) { def.dead = true; W.logs.unshift(`💥 ${def.name} 部隊潰滅！`); if (att.side === 'ally') V8.addHeirloomKills(1); }
    else W.logs.unshift(`${prefix}${att.name} → ${def.name} -${dmg}兵 / -${mDrop}士`);
  }

  function attackWall(att, x, y, extra = 1.0) {
    const c = W.grid[y][x];
    const dmg = Math.round((att.troop.atk * 2.2 + att.ld) * extra * (att.troop.antiWall || 1));
    c.hp = Math.max(0, c.hp - dmg);
    spawnFloat(x, y, `-${dmg}`, '#ffb86c');
    W.logs.unshift(`🧱 ${att.name} 攻打${TER_NAME[c.t]} -${dmg}（剩${c.hp}）`);
    if (c.hp <= 0) {
      const wasDepot = c.t === 'depot', wasGate = c.t === 'gate';
      c.t = 'road';
      if (wasDepot) {
        V8.getState().food += 400;
        W.units.filter(u => u.side === 'enemy' && !u.dead).forEach(u => u.morale = Math.max(0, u.morale - 20));
        W.logs.unshift('🍚 攻破兵糧庫！奪糧 +400，敵全軍士氣 -20！');
        V8.toast('🍚 攻破敵軍兵糧庫！奪糧+400 敵士氣-20');
      } else if (wasGate) {
        W.units.filter(u => u.side === 'ally' && !u.dead).forEach(u => u.morale = Math.min(100, u.morale + 15));
        W.logs.unshift('🎉 城門攻破！我軍全體士氣 +15！');
      } else W.logs.unshift('🎉 城防攻破！');
    }
    V8Audio.cannon();
  }

  function drawCanvas() {
    if (!canvas || !W) return;
    ctx = canvas.getContext('2d');
    const wrap = canvas.parentElement;
    const availW = Math.max(360, (wrap?.clientWidth || 860) - 16);
    hexR = Math.max(24, Math.min(40, Math.floor(availW / (COLS * 1.5 + 1.2))));
    const h = hexR * Math.sqrt(3);
    canvas.width = Math.round(hexR * (COLS * 1.5 + 1.2));
    canvas.height = Math.round(h * (ROWS + 1.1));
    ox = hexR + 10; oy = h * 0.65;

    ctx.fillStyle = W.mode === 'sea' ? '#0e2d47' : '#242b1d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sel = W.units.find(u => u.uid === W.selUid && !u.dead);
    const PALETTE = {
      plain: '#6e8c4c', forest: '#345e30', hill: '#8c754b', road: '#c2a470', river: '#2f76a3', camp: '#a86b32',
      sea: '#1b4f78', shallow: '#2c799e', reef: '#525a61', port: '#8c6943',
      wall: '#7a736a', gate: '#854426', tower: '#786246', honmaru: '#b03224', moat: '#276287',
    };

    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = W.grid[r][c];
      const { x, y } = hexCenter(c, r);
      hexPath(x, y, hexR - 1);
      ctx.fillStyle = PALETTE[cell.t] || '#6e8c4c';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,10,0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Rich Reppuden terrain details!
      if (cell.t === 'forest') {
        ctx.fillStyle = '#1f3f1d';
        ctx.beginPath(); ctx.arc(x - 7, y + 2, 7, 0, 7); ctx.arc(x + 7, y + 2, 7, 0, 7); ctx.arc(x, y - 6, 8, 0, 7); ctx.fill();
      } else if (cell.t === 'hill') {
        ctx.fillStyle = '#a89265';
        ctx.beginPath(); ctx.moveTo(x - 14, y + 9); ctx.lineTo(x, y - 10); ctx.lineTo(x + 14, y + 9); ctx.closePath(); ctx.fill();
      } else if (cell.t === 'river' || cell.t === 'sea' || cell.t === 'moat') {
        ctx.strokeStyle = 'rgba(180,230,255,0.35)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x - 10, y - 3); ctx.quadraticCurveTo(x, y - 8, x + 10, y - 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 8, y + 6); ctx.quadraticCurveTo(x, y + 1, x + 8, y + 6); ctx.stroke();
      } else if (cell.t === 'wall') {
        ctx.fillStyle = '#f2ead8'; ctx.fillRect(x - 11, y - 10, 22, 16);
        ctx.fillStyle = '#3b3732'; ctx.fillRect(x - 13, y - 13, 26, 5);
        if (cell.hp > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(cell.hp, x, y + 15); }
      } else if (cell.t === 'gate') {
        ctx.fillStyle = '#472512'; ctx.fillRect(x - 10, y - 8, 20, 16);
        ctx.fillStyle = '#d9a14a'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.fillText('門' + (cell.hp||''), x, y + 4);
      } else if (cell.t === 'tower') {
        ctx.fillStyle = '#f5ede0'; ctx.fillRect(x - 8, y - 12, 16, 18);
        ctx.fillStyle = '#8f2e22'; ctx.beginPath(); ctx.moveTo(x - 12, y - 10); ctx.lineTo(x, y - 20); ctx.lineTo(x + 12, y - 10); ctx.closePath(); ctx.fill();
      } else if (cell.t === 'honmaru') {
        ctx.fillStyle = '#fff6e4'; ctx.fillRect(x - 12, y - 8, 24, 16);
        ctx.fillStyle = '#c9382b'; ctx.beginPath(); ctx.moveTo(x - 16, y - 7); ctx.lineTo(x, y - 22); ctx.lineTo(x + 16, y - 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe082'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.fillText('本丸', x, y + 16);
      } else if (cell.t === 'depot') {
        ctx.fillStyle = '#c49635'; ctx.fillRect(x - 11, y - 9, 22, 16);
        ctx.fillStyle = '#3b240b'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.fillText('糧' + (cell.hp||''), x, y + 4);
      } else if (cell.t === 'camp') {
        ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 11px serif'; ctx.textAlign = 'center'; ctx.fillText('本營', x, y + 4);
      }

      if (cell.fire > 0) {
        ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.fillText('🔥', x, y + 4);
      }

      // Highlights for selected unit
      if (sel && !sel.done) {
        const d = hexDist(sel.x, sel.y, c, r);
        const occ = unitAt(c, r);
        if (!occ && canPass(sel, c, r) && d > 0 && d <= moveRange(sel)) {
          hexPath(x, y, hexR - 3); ctx.fillStyle = 'rgba(79,195,247,0.32)'; ctx.fill();
          ctx.strokeStyle = '#6ad1ff'; ctx.lineWidth = 2; ctx.stroke();
        }
        if (d > 0 && d <= atkRange(sel) && ((occ && occ.side === 'enemy') || (['gate','wall','tower','depot'].includes(cell.t) && cell.hp > 0))) {
          hexPath(x, y, hexR - 3); ctx.fillStyle = 'rgba(255,82,82,0.36)'; ctx.fill();
          ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2.5; ctx.stroke();
        }
      }
      if (sel && sel.x === c && sel.y === r) {
        hexPath(x, y, hexR - 2); ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.2; ctx.stroke();
      }
    }

    // Reppuden Army Banners & Dual Bars!
    W.units.filter(u => !u.dead).forEach(u => {
      const { x, y } = hexCenter(u.x, u.y);
      ctx.save();
      if (u.done) ctx.globalAlpha = 0.6;
      // Shield/Ship token
      ctx.fillStyle = u.side === 'ally' ? '#1c4d7a' : '#8c231c';
      ctx.strokeStyle = u.side === 'ally' ? '#ffd97d' : '#ffb4aa';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x, y - 2, hexR * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Troop silhouette icon
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(hexR * 0.44)}px serif`; ctx.textAlign = 'center';
      const ico = W.mode === 'sea' ? '船' : u.troop.cat.includes('騎') ? '騎' : u.troop.cat === '火器' ? '銃' : u.troop.cat === '弓兵' ? '弓' : u.troop.cat === '攻城' ? '砲' : u.troop.cat === '退魔' ? '符' : '槍';
      ctx.fillText(ico, x, y + 3);
      // Name tag (2-char surname for 4+ char Japanese names so nothing awkwardly truncates!)
      const shortLbl = u.name.length >= 4 ? u.name.slice(0, 2) : u.name;
      ctx.fillStyle = 'rgba(18,12,8,0.88)'; ctx.fillRect(x - 20, y - hexR * 0.85, 40, 13);
      ctx.fillStyle = '#fff4d6'; ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText(shortLbl, x, y - hexR * 0.85 + 10);
      // Dual HP + Morale bars
      const bw = 38;
      ctx.fillStyle = '#111'; ctx.fillRect(x - bw/2, y + hexR * 0.48, bw, 4);
      ctx.fillStyle = u.side === 'ally' ? '#4ee48e' : '#ff5b52'; ctx.fillRect(x - bw/2, y + hexR * 0.48, bw * (u.men / u.maxMen), 4);
      ctx.fillStyle = '#111'; ctx.fillRect(x - bw/2, y + hexR * 0.48 + 5, bw, 2.5);
      ctx.fillStyle = '#ffd95b'; ctx.fillRect(x - bw/2, y + hexR * 0.48 + 5, bw * (u.morale / 100), 2.5);
      ctx.restore();
    });

    // Wind compass badge on canvas
    ctx.fillStyle = 'rgba(20,14,10,0.78)'; ctx.fillRect(8, 8, 96, 26);
    ctx.strokeStyle = '#d4a64a'; ctx.strokeRect(8, 8, 96, 26);
    ctx.fillStyle = '#ffe6a3'; ctx.font = 'bold 12px serif'; ctx.textAlign = 'left';
    ctx.fillText(`風：${DIRS[W.wind]}`, 16, 25);

    // Floating damage text
    floats = floats.filter(f => f.life > 0);
    floats.forEach(f => {
      ctx.fillStyle = f.color; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - (45 - f.life) * 0.6);
      f.life -= 1;
    });
    if (floats.length) requestAnimationFrame(drawCanvas);
  }

  function syncCasualties() {
    const S = V8.getState();
    W.units.forEach(u => {
      if (u.side === 'ally' && u.sqIdx != null && S.squad[u.sqIdx]) {
        S.squad[u.sqIdx].men = Math.max(200, u.men);
        S.squad[u.sqIdx].morale = Math.max(50, u.morale);
        S.squad[u.sqIdx].train = Math.min(100, (S.squad[u.sqIdx].train || 68) + 3);
      }
    });
    V8.syncTotalTroops();
  }

  function checkEnd() {
    const aAlive = W.units.some(u => u.side === 'ally' && !u.dead);
    const eAlive = W.units.some(u => u.side === 'enemy' && !u.dead);
    const cap = W.mode === 'siege' && W.units.some(u => u.side === 'ally' && !u.dead && W.grid[u.y][u.x].t === 'honmaru');
    if (!cap && aAlive && eAlive && !(W.turn > W.maxTurns && W.mode === 'siege')) return false;
    const win = cap || !eAlive, S = V8.getState();
    syncCasualties();
    if (win) {
      const b = W.mode === 'siege' ? 980 : W.mode === 'sea' ? 820 : 680;
      S.gold += b; S.fame += 25; S.spirit += V8.isRedFire() ? 220 : 100;
      V8.addMerit(W.mode === 'siege' ? 180 : 120);
      if (W.mode === 'siege') S.winsSiege++; else if (W.mode === 'sea') S.winsSea++; else S.winsField++;
      if (W.kuniId != null && W.mode === 'siege' && S.kuniState[W.kuniId]) S.kuniState[W.kuniId].owner = 'player';
      V8.toast(`🏆 大勝利！賞金 ${b} 貫（私兵戰損已結算）`); V8Audio.fanfare();
    } else { V8.toast('本戰撤退休整！'); V8Audio.defeat(); }
    V8.advanceDays(12); W = null; V8App.go('map'); return true;
  }

  function endTurn() {
    if (!W) return;
    if (W.mode === 'siege') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (W.grid[y][x].t === 'tower' && W.grid[y][x].hp > 0) {
        const tgt = W.units.find(u => u.side === 'ally' && !u.dead && hexDist(x, y, u.x, u.y) <= 3);
        if (tgt) hitUnit({ name: '箭櫓', side: 'enemy' }, tgt, 110, '', 5);
      }
    }
    W.units.filter(u => u.side === 'enemy' && !u.dead).forEach(en => {
      const al = W.units.filter(u => u.side === 'ally' && !u.dead).sort((a,b) => hexDist(en.x,en.y,a.x,a.y)-hexDist(en.x,en.y,b.x,b.y))[0];
      if (!al) return;
      if (hexDist(en.x,en.y,al.x,al.y) > atkRange(en)) {
        for (let s = 0; s < 2; s++) {
          const cand = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[en.x+dx,en.y+dy]).filter(([nx,ny])=>canPass(en,nx,ny)&&!unitAt(nx,ny)).sort((p,q)=>hexDist(p[0],p[1],al.x,al.y)-hexDist(q[0],q[1],al.x,al.y));
          if (cand.length && hexDist(cand[0][0],cand[0][1],al.x,al.y) < hexDist(en.x,en.y,al.x,al.y)) { en.x=cand[0][0]; en.y=cand[0][1]; }
        }
      }
      if (hexDist(en.x,en.y,al.x,al.y) <= atkRange(en)) hitUnit(en, al, damage(en, al, 0.9), '敵軍 ', 8);
    });
    W.turn += 1;
    if (W.turn % 3 === 0) W.wind = (W.wind + 1) % 4;
    W.units.forEach(u => { if (!u.dead) { u.done = false; u.movBonus = 0; u.defCut = 0; u.activeAtkSkill = null; u.sp = Math.min(u.maxSp, u.sp + 10); } });
    W.selUid = W.units.find(u => u.side === 'ally' && !u.dead)?.uid || null;
    if (!checkEnd()) render();
  }

  function autoAlly() {
    if (!W) return;
    W.units.filter(u => u.side === 'ally' && !u.dead && !u.done).forEach(a => {
      const foe = W.units.filter(u => u.side === 'enemy' && !u.dead).sort((u1,u2)=>hexDist(a.x,a.y,u1.x,u1.y)-hexDist(a.x,a.y,u2.x,u2.y))[0];
      if (!foe) return;
      const gx = W.mode === 'siege' ? 10 : foe.x, gy = W.mode === 'siege' ? 4 : foe.y;
      if (hexDist(a.x,a.y,foe.x,foe.y) > atkRange(a)) {
        for (let s = 0; s < moveRange(a); s++) {
          const cand = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[a.x+dx,a.y+dy]).filter(([nx,ny])=>canPass(a,nx,ny)&&!unitAt(nx,ny)).sort((p,q)=>hexDist(p[0],p[1],gx,gy)-hexDist(q[0],q[1],gx,gy));
          if (cand.length && hexDist(cand[0][0],cand[0][1],gx,gy) < hexDist(a.x,a.y,gx,gy)) { a.x=cand[0][0]; a.y=cand[0][1]; }
        }
      }
      const wall = [[1,0],[0,1],[0,-1]].map(([dx,dy])=>[a.x+dx,a.y+dy]).find(([wx,wy])=>W.grid[wy]?.[wx]&&['gate','wall','tower'].includes(W.grid[wy][wx].t)&&W.grid[wy][wx].hp>0);
      if (hexDist(a.x,a.y,foe.x,foe.y) <= atkRange(a)) hitUnit(a, foe, damage(a, foe));
      else if (wall && W.mode === 'siege') attackWall(a, wall[0], wall[1]);
      a.done = true;
    });
    if (!checkEnd()) endTurn();
  }

  function clickHex(x, y) {
    if (!W) return;
    const sel = W.units.find(u => u.uid === W.selUid && !u.dead);
    const occ = unitAt(x, y);
    if (occ && occ.side === 'ally') { W.selUid = occ.uid; V8Audio.click(); render(); return; }
    if (!sel || sel.done) return;
    const cell = W.grid[y][x];
    if (occ && occ.side === 'enemy' && hexDist(sel.x, sel.y, x, y) <= atkRange(sel)) {
      const sk = sel.activeAtkSkill;
      if (sk) { sel.sp -= sk.sp; if (sk.fire) cell.fire = 2; hitUnit(sel, occ, damage(sel, occ, sk.mult, sk.fire), `🔥【${sk.name}】`, sk.moraleDrop || 16); sel.activeAtkSkill = null; V8Audio.fire(); }
      else { hitUnit(sel, occ, damage(sel, occ)); V8Audio.slash(); }
      sel.done = true; if (!checkEnd()) render(); return;
    }
    if (['gate','wall','tower','depot'].includes(cell.t) && cell.hp > 0 && hexDist(sel.x, sel.y, x, y) <= atkRange(sel)) {
      attackWall(sel, x, y, sel.activeAtkSkill?.siegeBonus || 1);
      if (sel.activeAtkSkill) { sel.sp -= sel.activeAtkSkill.sp; sel.activeAtkSkill = null; }
      sel.done = true; render(); return;
    }
    if (!occ && canPass(sel, x, y) && hexDist(sel.x, sel.y, x, y) <= moveRange(sel)) {
      sel.x = x; sel.y = y; V8Audio.click(); if (!checkEnd()) render();
    }
  }

  function render() {
    if (!root) return;
    if (!W) {
      root.innerHTML = `<div class="view-scroll"><div class="panel-card"><h3>尚未展開烈風傳六角格合戰</h3><button class="btn btn-gold" onclick="V8App.go('council')">前往私兵兵營出陣</button></div></div>`;
      return;
    }
    const sel = W.units.find(u => u.uid === W.selUid && !u.dead);
    const selCell = sel ? W.grid[sel.y]?.[sel.x] : null;
    const selApt = sel ? unitApt(sel, selCell?.t || 'plain') : null;
    const tsk = sel?.troop?.skills;
    const adjEnemy = sel ? W.units.find(u => u.side === 'enemy' && !u.dead && hexDist(sel.x, sel.y, u.x, u.y) <= 1) : null;
    const allyMen = W.units.filter(u => u.side === 'ally' && !u.dead).reduce((s,u)=>s+u.men, 0);
    const foeMen = W.units.filter(u => u.side === 'enemy' && !u.dead).reduce((s,u)=>s+u.men, 0);

    root.innerHTML = `
      <div class="war-top">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <b style="color:var(--gold-bright);">🚩 ${W.title}</b>
          <span class="badge">第 ${W.turn}/${W.maxTurns} 回合</span>
          <span class="badge blue">我 ${allyMen}</span>
          <span class="badge red">敵 ${foeMen}</span>
          <span class="badge">風：${DIRS[W.wind]}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-indigo btn-sm" id="wr-auto">AI 委任進軍</button>
          <button class="btn btn-gold btn-sm" id="wr-end">結束回合</button>
          <button class="btn btn-sm" id="wr-quit">撤退</button>
        </div>
      </div>
      <div class="war-body">
        <div class="war-board-wrap"><canvas id="hex-canvas" class="hex-canvas"></canvas></div>
        <div class="war-side">
          ${sel ? `
            <div style="display:flex;gap:8px;align-items:center;">
              <img src="${sel.portrait}" style="width:46px;height:56px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--gold);"/>
              <div><b style="color:var(--gold-bright);">${sel.name}</b>
                <div style="font-size:0.74rem;color:#d8c6a8;">${sel.troop.name}｜訓${sel.train}｜士${sel.morale}</div>
                <div style="font-size:0.72rem;color:#9cd1ff;">兵${sel.men}｜動${moveRange(sel)}｜射${atkRange(sel)}｜氣${sel.sp}</div>
              </div>
            </div>
            <div style="background:rgba(255,244,218,0.06);padding:5px 8px;border-radius:7px;font-size:0.74rem;">地形：<b>${TER_NAME[selCell?.t]}</b> <span class="apt apt-${selApt.grade}">${selApt.label}</span></div>
            ${tsk ? `<div class="troop-skill-bar">
              <button class="tsk-btn atk ${sel.activeAtkSkill?'on':''}" id="tsk-atk" ${sel.sp>=tsk.atk.sp&&!sel.done?'':'disabled'}><b>[攻] ${tsk.atk.name}</b><small>氣${tsk.atk.sp}</small></button>
              <button class="tsk-btn def" id="tsk-def" ${sel.sp>=tsk.def.sp&&!sel.done?'':'disabled'}><b>[防] ${tsk.def.name}</b><small>氣${tsk.def.sp}</small></button>
              <button class="tsk-btn mov" id="tsk-mov" ${sel.sp>=tsk.mov.sp&&!sel.done?'':'disabled'}><b>[移] ${tsk.mov.name}</b><small>氣${tsk.mov.sp}</small></button>
            </div>` : ''}
            <select class="sel" id="wr-form" style="width:100%;">${V8.getData().formations.map(f=>`<option value="${f.id}" ${sel.form.id===f.id?'selected':''}>${f.name}陣</option>`).join('')}</select>
            ${adjEnemy ? `<button class="btn btn-primary btn-sm" id="wr-duel">⚔️ 陣前單挑【${adjEnemy.name}】</button>` : ''}
          ` : ''}
          <div class="war-log">${W.logs.slice(0, 6).map(l=>`<div>${l}</div>`).join('')}</div>
        </div>
      </div>`;

    canvas = root.querySelector('#hex-canvas');
    drawCanvas();
    canvas.onclick = e => {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (canvas.width / rect.width);
      const py = (e.clientY - rect.top) * (canvas.height / rect.height);
      const h = pixelToHex(px, py);
      if (h) clickHex(h.x, h.y);
    };
    root.querySelector('#wr-auto').onclick = autoAlly;
    root.querySelector('#wr-end').onclick = endTurn;
    root.querySelector('#wr-quit').onclick = () => { syncCasualties(); W = null; V8App.go('map'); };
    root.querySelector('#wr-form')?.addEventListener('change', e => { sel.form = V8.formById(e.target.value); render(); });
    root.querySelector('#tsk-atk')?.addEventListener('click', () => { sel.activeAtkSkill = sel.activeAtkSkill ? null : tsk.atk; render(); });
    root.querySelector('#tsk-def')?.addEventListener('click', () => { sel.sp -= tsk.def.sp; sel.defCut = tsk.def.dmgCut || 0.4; sel.morale = Math.min(100, sel.morale + 12); sel.done = true; V8Audio.heal(); render(); });
    root.querySelector('#tsk-mov')?.addEventListener('click', () => { sel.sp -= tsk.mov.sp; sel.movBonus += tsk.mov.movAdd || 2; V8Audio.click(); render(); });
    root.querySelector('#wr-duel')?.addEventListener('click', () => {
      const sw = W;
      V8Duel.start({ mode: 'duel', title: `陣前單挑：${sel.name} VS ${adjEnemy.name}`, enemyIds: [adjEnemy.charId], rewardGold: 300, onDone: win => {
        W = sw; if (win) { adjEnemy.men = Math.max(0, adjEnemy.men - 600); adjEnemy.morale = Math.max(0, adjEnemy.morale - 35); if (adjEnemy.men <= 0) adjEnemy.dead = true; } V8App.go('war'); if (!checkEnd()) render();
      }});
    });
  }

  return { start, render, mount: el => { root = el; render(); } };
})();
