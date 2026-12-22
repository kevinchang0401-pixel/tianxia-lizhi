// Core game data & state engine for Tianxia Lizhi v8
window.V8 = (() => {
  const SAVE_PREFIX = 'tx8_save_slot_';
  let DATA = null;
  let S = null;
  const listeners = new Set();

  function emit(evt, payload) {
    listeners.forEach(fn => { try { fn(evt, payload); } catch (e) { console.error(e); } });
  }

  function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function toast(msg) {
    const box = document.getElementById('toast-box');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2900);
  }

  async function loadData() {
    if (DATA) return DATA;
    const res = await fetch('./data/game_data.json?v=800');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    DATA = await res.json();
    return DATA;
  }

  function charById(id) { return DATA?.characters.find(c => c.id === id) || null; }
  function charByName(n) { return DATA?.characters.find(c => c.name === n) || null; }
  function kuniById(id) { return DATA?.kuni.find(k => k.i === Number(id)) || null; }
  function troopById(id) { return DATA?.troops.find(t => t.id === id) || DATA?.troops[0]; }
  function formById(id) { return DATA?.formations.find(f => f.id === id) || DATA?.formations[0]; }

  function portraitOf(c) {
    if (!c) return '../assets/art2/p/nobunaga.webp';
    return c.portrait || '../assets/art2/p/bandit_jp.webp';
  }

  function rollPrices() {
    const out = {};
    (DATA.tradeGoods || []).forEach(g => {
      const mul = 0.65 + Math.random() * 0.85; // 65% ~ 150%
      out[g.id] = Math.round(g.base * mul);
    });
    return out;
  }

  function defaultSquad(scenario, heroId) {
    const troops = scenario === 'sangoku'
      ? ['tk_spear', 'tk_hcav', 'tk_crossbow', 'tk_shield', 'tk_ram']
      : scenario === 'kouki'
      ? ['kk_exorcist', 'kk_tide', 'kk_onmyo', 'kk_breaker', 'kk_healer']
      : ['spear', 'akazonae', 'gun', 'bow', 'cannon'];
    const pool = scenario === 'sangoku'
      ? ['sk_001', 'sk_002', 'sk_003', 'sk_004', 'sk_007']
      : scenario === 'kouki'
      ? ['kk_akane', 'kk_soma', 'kk_aoi', 'kk_gen', 'kk_gou']
      : ['sg_001', 'sg_006', 'sg_007', 'sg_008', 'sg_009'];
    const officers = [heroId, ...pool.filter(x => x !== heroId)].slice(0, 5);
    return officers.map((cid, i) => ({
      charId: charById(cid) ? cid : heroId,
      troopId: troops[i % troops.length],
      formationId: i === 0 ? 'gyorin' : i === 1 ? 'houshi' : i === 2 ? 'gankou' : 'kakuyoku',
      shipId: scenario === 'sangoku'
        ? (i === 0 ? 'ship_louchuan' : i === 1 ? 'ship_turtle' : 'ship_mengchong')
        : (i === 0 ? 'ship_tekkosen' : i === 1 ? 'ship_atake' : 'ship_seki'),
      men: i === 0 ? 1800 : 1200,
      maxMen: i === 0 ? 2000 : 1500,
      train: i === 0 ? 78 : 65,
      morale: 90,
      gear: i === 0 ? '精鋼軍裝' : '制式武裝',
    }));
  }

  function newGame({ scenario = 'sengoku', heroId = null } = {}) {
    const defaults = {
      sengoku: { heroId: 'sg_001', year: 1560, month: 4, kuniId: 0, land: 'jp', name: '尾張風雲' },
      sangoku: { heroId: 'sk_001', year: 208, month: 10, kuniId: 55, land: 'cn', name: '赤壁群雄' },
      kouki:   { heroId: 'kk_akane', year: 1120, month: 3, kuniId: 0, land: 'jp', name: '燈守七家' },
    };
    const cfg = defaults[scenario] || defaults.sengoku;
    const hid = heroId && charById(heroId) ? heroId : cfg.heroId;
    const h = charById(hid);
    const tech = {};
    DATA.techs.forEach(t => { tech[t.id] = 0; });
    const kuniState = {};
    DATA.kuni.forEach(k => {
      kuniState[k.i] = {
        owner: k.i === cfg.kuniId ? 'player' : (k.f === 5 ? 'demon' : 'f_' + k.f),
        agri: k.agri,
        comm: k.comm,
        order: k.order,
        troops: k.troops,
      };
    });
    const aff = {};
    const initialAllies = scenario === 'sangoku'
      ? ['sk_001', 'sk_002', 'sk_003', 'sk_004', 'sk_007', 'sk_016']
      : scenario === 'kouki'
      ? ['kk_akane', 'kk_soma', 'kk_aoi', 'kk_gen', 'kk_gou', 'kk_enmaru', 'kk_kiba', 'kk_iroha']
      : ['sg_001', 'sg_006', 'sg_007', 'sg_008', 'sg_014', 'sg_016'];
    initialAllies.forEach(id => { if (id !== hid && charById(id)) aff[id] = 45; });

    S = {
      version: 'v8.1',
      scenario,
      scenarioName: cfg.name,
      serviceMode: 'private', // 'private' (私兵自由身) | 'lord' (大名家臣)
      horseLv: 1, // 1=步行, 2=國馬, 3=名馬 (加快大地圖行軍!)
      heroId: hid,
      heroName: h ? h.name : '主角',
      year: cfg.year,
      month: cfg.month,
      day: 1,
      fireClock: 1, // 1..8 (6..8 is Red Fire Fever! 降鬼赤火狂潮)
      land: cfg.land,
      kuniId: cfg.kuniId,
      gold: 3200,
      food: 2400,
      troops: 6600,
      spirit: 650,
      merit: 180,
      rankId: 1,
      fame: 40,
      health: 100,
      stats: h ? { ...h.stats } : { ld: 75, pw: 75, iq: 75, po: 70, di: 70, ch: 75 },
      skills: h ? { ...h.skills } : {},
      affinity: aff,
      party: initialAllies.filter(id => id !== hid && charById(id)).slice(0, 3),
      squad: defaultSquad(scenario, hid),
      tech,
      kuniState,
      cargo: {},
      prices: rollPrices(),
      activeMission: null,
      missionsDone: 0,
      heirloom: { name: '無銘祖傳刃', kills: 0, tier: 1, atk: 24, antiYokai: 15, traits: ['初始鑄造'] },
      lineage: [
        { gen: 1, name: h ? h.name : '始祖', role: h?.role || '當主', genes: [h?.stats.pw || 75, h?.stats.iq || 75, h?.stats.ld || 75, h?.stats.ch || 75], alive: true, parent: '創族先祖', art: h?.sig?.name || '一刀流' },
      ],
      clearedCastles: [],
      winsField: 0,
      winsSea: 0,
      winsSiege: 0,
      logs: [`${cfg.year}年${cfg.month}月，【${cfg.name}】啟程！目前以【私兵團】模式率部遊歷天下。`],
    };
    syncTotalTroops();
    saveAuto();
    emit('state', S);
    return S;
  }

  function syncTotalTroops() {
    if (!S || !S.squad) return;
    S.squad.forEach(sq => {
      if (sq.men == null) sq.men = 1200;
      if (sq.maxMen == null) sq.maxMen = 1500;
      if (sq.train == null) sq.train = 65;
      if (sq.morale == null) sq.morale = 90;
      if (!sq.gear) sq.gear = '制式武裝';
    });
    S.troops = S.squad.reduce((sum, q) => sum + (q.men || 0), 0);
  }

  function squadUpkeep() {
    if (!S || !S.squad) return { gold: 0, food: 0 };
    const men = S.squad.reduce((a, q) => a + (q.men || 0), 0);
    return {
      gold: Math.round(men * 0.035),
      food: Math.round(men * 0.045),
    };
  }

  function addLog(msg) {
    if (!S) return;
    S.logs.unshift(`[${S.year}/${S.month}/${S.day}] ${msg}`);
    if (S.logs.length > 80) S.logs.length = 80;
  }

  function currentRank() {
    let best = DATA.ranks[0];
    for (const r of DATA.ranks) if (S.merit >= r.merit) best = r;
    return best;
  }

  function isRedFire() { return S && S.fireClock >= 6; }

  function advanceDays(days = 10) {
    if (!S) return;
    S.day += days;
    S.fireClock = ((S.fireClock - 1 + Math.max(1, Math.round(days / 5))) % 8) + 1;
    while (S.day > 30) {
      S.day -= 30;
      advanceMonth();
    }
    saveAuto();
    emit('state', S);
  }

  function advanceMonth() {
    S.month += 1;
    if (S.month > 12) { S.month = 1; S.year += 1; }
    // Tax & income from player territories (太閣2 + 革新內政)
    const ecoMul = 1 + (S.tech.economy || 0) * 0.15;
    let goldIn = currentRank().salary;
    let foodIn = 120;
    let owned = 0;
    Object.values(S.kuniState).forEach(ks => {
      if (ks.owner === 'player') {
        owned++;
        goldIn += Math.round((ks.comm * 4 + ks.agri * 2) * ecoMul);
        foodIn += Math.round(ks.agri * 5 * ecoMul);
      }
    });
    const up = squadUpkeep();
    S.gold = Math.max(0, S.gold + goldIn - up.gold);
    S.food = Math.max(0, S.food + foodIn - up.food);
    S.prices = rollPrices();
    S.health = Math.min(100, S.health + 4);
    const oldRank = S.rankId;
    const nr = currentRank();
    S.rankId = nr.id;
    addLog(`進入 ${S.year}年${S.month}月：${owned} 城年貢 +${goldIn} 貫、糧 +${foodIn}；私兵軍餉 -${up.gold} 貫、耗糧 -${up.food}。`);
    if (nr.id > oldRank) {
      toast(`🎉 功勳晉升！【${nr.name}】上限部隊 ${nr.maxUnits} 隊`);
      addLog(`晉升身分為【${nr.name}】！`);
      window.V8Audio?.fanfare();
    }
    if (S.fireClock >= 6) {
      toast('🔥 火之時計進入【赤火狂潮】！掉落率與靈點 +150%');
    }
  }

  function addMerit(val) {
    S.merit += val;
    const nr = currentRank();
    if (nr.id > S.rankId) {
      S.rankId = nr.id;
      toast(`🎉 晉升【${nr.name}】！`);
      window.V8Audio?.fanfare();
    }
  }

  function addHeirloomKills(n = 1) {
    const hl = S.heirloom;
    hl.kills += n;
    const newTier = 1 + Math.floor(hl.kills / 5);
    if (newTier > hl.tier) {
      hl.tier = newTier;
      hl.atk += 7;
      hl.antiYokai += 6;
      const traits = ['破魔金紋', '紅蓮淬火', '龍鱗刃氣', '星月神鍛', '千斬鬼泣', '天下無雙'];
      const tr = traits[(newTier - 2) % traits.length];
      if (!hl.traits.includes(tr)) hl.traits.push(tr);
      toast(`⚔️ 特注神兵進化 Lv.${hl.tier}【${tr}】攻+${hl.atk}！`);
    }
  }

  function saveToSlot(slot = 1) {
    try {
      localStorage.setItem(SAVE_PREFIX + slot, JSON.stringify(S));
      return true;
    } catch (e) {
      console.warn('save failed', e);
      return false;
    }
  }
  function saveAuto() { saveToSlot(0); }

  function loadFromSlot(slot = 1) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slot);
      if (!raw) return false;
      S = JSON.parse(raw);
      syncTotalTroops();
      if (!S.serviceMode) S.serviceMode = 'private';
      if (!S.horseLv) S.horseLv = 1;
      emit('state', S);
      return true;
    } catch (e) { return false; }
  }

  function importV7Save() {
    try {
      const raw = localStorage.getItem('tx7_save_v1');
      if (!raw) return { ok: false, msg: '未找到 v7 舊存檔 (tx7_save_v1)' };
      const old = JSON.parse(raw);
      if (!S) newGame({ scenario: 'sengoku' });
      if (old.gold) S.gold = Math.max(S.gold, old.gold);
      if (old.stats?.名望) S.fame = Math.max(S.fame, old.stats.名望);
      if (old.affinity) Object.assign(S.affinity, old.affinity);
      addLog('已自 v7 舊存檔匯入資金、名望與好感度。');
      saveAuto();
      emit('state', S);
      return { ok: true, msg: '成功匯入 v7 存檔！' };
    } catch (e) {
      return { ok: false, msg: '匯入失敗：' + e.message };
    }
  }

  function hasSlot(slot) {
    return Boolean(localStorage.getItem(SAVE_PREFIX + slot));
  }

  function season() {
    const m = S ? S.month : 4;
    return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬';
  }
  function tod() {
    const d = S ? S.day : 1;
    return d <= 7 ? '朝' : d <= 16 ? '晝' : d <= 23 ? '黃昏' : '夜';
  }

  return {
    on, emit, toast, loadData,
    getData: () => DATA,
    getState: () => S,
    setState: (ns) => { S = ns; emit('state', S); },
    charById, charByName, kuniById, troopById, formById, portraitOf,
    newGame, addLog, addMerit, addHeirloomKills, advanceDays, advanceMonth,
    syncTotalTroops, squadUpkeep,
    currentRank, isRedFire, season, tod,
    saveToSlot, loadFromSlot, hasSlot, importV7Save,
  };
})();
