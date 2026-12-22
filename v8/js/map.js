// Taiko Risshiden 5 DX Living World Map + Kakushin Layered Castles
// Real-time moving Actors on roads: Armies (軍隊), Traveling Merchants (行商人), Ronin/Monks (浪人), Roaming Yokai (妖魔)!
// Click anywhere on the map to walk freely with your hero marker!
window.V8Map = (() => {
  let root = null;
  let land = 'jp';
  let vb = { x: 840, y: 740, w: 760, h: 570 };
  let selectedId = null;
  let selectedPoi = null;
  let layer = 'all';
  let drag = null;
  let movedDist = 0;
  let pinchDist = 0;
  let marching = false;
  let previewPath = [];
  let freePos = { jp: { x: 1195, y: 995 }, cn: { x: 1200, y: 960 } };
  let actors = [];
  let actorRaf = 0;
  let actorTick = 0;

  function spawnActors() {
    const D = V8.getData();
    const kunis = D.kuni.filter(k => (land === 'cn' ? k.land === 'cn' : k.land !== 'cn'));
    const kIds = new Set(kunis.map(k => k.i));
    const roads = D.roads.filter(([a, b]) => kIds.has(a) && kIds.has(b));
    actors = [];
    if (!roads.length) return;
    const specs = [
      { kind: 'merchant', ico: '🛒', name: '堺行商隊', color: '#e6b84c', count: 4 },
      { kind: 'army',     ico: '🚩', name: '巡邏軍團', color: '#d94a38', count: 4 },
      { kind: 'ronin',    ico: '🚶', name: '雲遊浪人', color: '#6ba8e5', count: 3 },
      { kind: 'yokai',    ico: '👹', name: '遊蕩妖魔', color: '#b462e0', count: 3 },
    ];
    const armyNames = land === 'cn' ? ['曹魏先鋒隊', '東吳水陸軍', '蜀漢巡邊隊', '西涼鐵騎隊'] : ['武田赤備隊', '織田巡檢軍', '上杉遠征軍', '北條守備軍'];
    const merchNames = land === 'cn' ? ['洛陽錦商', '成都茶隊', '建業絲商', '南海藥商'] : ['堺鐵砲商', '近江行商', '津島米商', '博多貿易隊'];
    const roninNames = land === 'cn' ? ['俠客徐庶', '遊醫華佗', '劍士趙雲'] : ['劍豪武藏', '忍僧半藏', '浪人慶次'];
    const yokaiNames = ['野狐妖眾', '鴉天狗群', '赤鬼巡隊'];

    specs.forEach(sp => {
      for (let i = 0; i < sp.count; i++) {
        const rd = roads[Math.floor(Math.random() * roads.length)];
        const ka = V8.kuniById(rd[0]), kb = V8.kuniById(rd[1]);
        if (!ka || !kb) continue;
        const label = sp.kind === 'army' ? armyNames[i % armyNames.length]
          : sp.kind === 'merchant' ? merchNames[i % merchNames.length]
          : sp.kind === 'ronin' ? roninNames[i % roninNames.length]
          : yokaiNames[i % yokaiNames.length];
        actors.push({
          id: `act_${sp.kind}_${i}`,
          kind: sp.kind,
          ico: sp.ico,
          name: label,
          color: sp.color,
          from: ka, to: kb,
          t: Math.random(),
          dir: Math.random() < 0.5 ? 1 : -1,
          speed: sp.kind === 'army' ? 0.0022 : sp.kind === 'merchant' ? 0.0018 : 0.0015,
          x: ka.x, y: ka.y,
        });
      }
    });
  }

  function stepActors() {
    if (!root || !root.isConnected) return;
    actorTick++;
    const svg = root.querySelector('#wm-svg');
    if (svg) {
      actors.forEach(a => {
        a.t += a.speed * a.dir;
        if (a.t >= 1) { a.t = 1; a.dir = -1; }
        else if (a.t <= 0) { a.t = 0; a.dir = 1; }
        a.x = a.from.x + (a.to.x - a.from.x) * a.t;
        a.y = a.from.y + (a.to.y - a.from.y) * a.t;
        const el = svg.querySelector(`[data-act="${a.id}"]`);
        if (el) el.setAttribute('transform', `translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`);
      });
    }
    actorRaf = requestAnimationFrame(stepActors);
  }

  function interactActor(a) {
    const S = V8.getState();
    V8Audio.click();
    if (a.kind === 'merchant') {
      V8Panels.openModal({
        title: `🛒 街道遭遇：${a.name}`,
        html: `<p style="margin:0 0 10px;">「客官辛苦了！咱們剛從遠方運來便宜好貨，要不要就地交易一筆？」</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-gold" id="ac-buy">低價購糧 +500 (-150貫)</button>
            <button class="btn btn-indigo" id="ac-open-mk">開啟隨身市集</button>
          </div>`,
      });
      document.getElementById('ac-buy').onclick = () => {
        if (S.gold < 150) { V8.toast('貫高不足！'); return; }
        S.gold -= 150; S.food += 500; V8App.updateHUD(); V8Audio.coin(); V8.toast('購入便宜兵糧 +500！'); V8Panels.closeModal();
      };
      document.getElementById('ac-open-mk').onclick = () => { V8Panels.closeModal(); V8Town.openSpot({ id: 'market', name: '行商市集', bg: 'merchant', keeper: 'merchant' }); };
    } else if (a.kind === 'army') {
      V8Panels.openModal({
        title: `🚩 路上軍隊：${a.name}`,
        html: `<p style="margin:0 0 10px;">大軍正沿街道行軍！旗幟鮮明、殺氣騰騰。你要如何應對？</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="ac-field">⚔️ 迎擊野戰（烈風傳六角戰場）</button>
            <button class="btn btn-gold" id="ac-duel">🗡️ 叫陣主將單挑（太閣 5DX PK）</button>
            <button class="btn btn-jade" id="ac-dip">友好致意（名望+5）</button>
          </div>`,
      });
      document.getElementById('ac-field').onclick = () => { V8Panels.closeModal(); V8War.start({ mode: 'field', title: `遭遇戰：${a.name}` }); };
      document.getElementById('ac-duel').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: `街道叫陣：${a.name}`, enemyIds: [S.land==='cn'?'sk_002':'sg_014'] }); };
      document.getElementById('ac-dip').onclick = () => { S.fame += 5; V8.toast('雙方互致軍禮，名望 +5！'); V8Panels.closeModal(); };
    } else if (a.kind === 'ronin') {
      V8Panels.openModal({
        title: `🚶 路上豪傑：${a.name}`,
        html: `<p style="margin:0 0 10px;">「閣下氣度不凡，可願切磋一番或邀我入隊？」</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-gold" id="ac-rec">募入私兵團 (+300兵 / -160貫)</button>
            <button class="btn btn-primary" id="ac-pk">比武切磋（太閣 5DX PK）</button>
          </div>`,
      });
      document.getElementById('ac-rec').onclick = () => {
        if (S.gold < 160) { V8.toast('貫高不足'); return; }
        S.gold -= 160; S.squad[0].men = Math.min(S.squad[0].maxMen, S.squad[0].men + 300); V8.syncTotalTroops(); V8App.updateHUD(); V8Audio.coin(); V8.toast('豪傑攜精銳入隊！+300兵'); V8Panels.closeModal();
      };
      document.getElementById('ac-pk').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: `街道切磋：${a.name}`, enemyIds: [S.land==='cn'?'sk_004':'sg_016'] }); };
    } else {
      V8Duel.start({ mode: 'yokai', title: `街道討伐：${a.name}`, enemyIds: ['yk_bone', 'yk_shuten'], rewardGold: 420 });
    }
  }

  function shortestPath(fromId, toId) {
    const D = V8.getData(), adj = {};
    D.roads.forEach(([a, b, rname, cost]) => {
      (adj[a] = adj[a] || []).push({ to: b, cost, sea: /海|航|渡/.test(rname) });
      (adj[b] = adj[b] || []).push({ to: a, cost, sea: /海|航|渡/.test(rname) });
    });
    const dist = { [fromId]: 0 }, prev = {}, seen = new Set(), q = [fromId];
    while (q.length) {
      q.sort((a, b) => (dist[a] ?? 1e9) - (dist[b] ?? 1e9));
      const u = q.shift(); if (u === toId) break; if (seen.has(u)) continue; seen.add(u);
      (adj[u] || []).forEach(e => { const nd = dist[u] + e.cost; if (nd < (dist[e.to] ?? 1e9)) { dist[e.to] = nd; prev[e.to] = { id: u, sea: e.sea, cost: e.cost }; q.push(e.to); } });
    }
    const horseMul = Math.max(0.55, 1 - ((V8.getState().horseLv || 1) - 1) * 0.2);
    if (dist[toId] == null) return { days: Math.max(2, Math.round(6 * horseMul)), seaCost: 0, path: [fromId, toId], sea: false };
    let seaCost = 0, sea = false, path = [toId], cur = toId;
    while (prev[cur]) { if (prev[cur].sea) { sea = true; seaCost += prev[cur].cost * 40; } cur = prev[cur].id; path.unshift(cur); }
    return { days: Math.max(2, Math.round(dist[toId] * 2 * horseMul)), seaCost, path, sea };
  }

  function applyVB() {
    const svg = root?.querySelector('#wm-svg'); if (!svg) return;
    vb.w = Math.max(360, Math.min(2048, vb.w)); vb.h = Math.max(270, Math.min(1536, vb.h));
    vb.x = Math.max(-120, Math.min(2048 - vb.w + 120, vb.x)); vb.y = Math.max(-100, Math.min(1536 - vb.h + 100, vb.y));
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  }
  function zoom(factor) {
    const px = vb.x + vb.w / 2, py = vb.y + vb.h / 2;
    const nw = Math.max(360, Math.min(2048, vb.w * factor)), nh = Math.max(270, Math.min(1536, vb.h * factor));
    vb.x = px - (px - vb.x) * (nw / vb.w); vb.y = py - (py - vb.y) * (nh / vb.h); vb.w = nw; vb.h = nh; applyVB();
  }
  function setPreset(mode) {
    if (mode === 'owari') { land = 'jp'; vb = { x: 960, y: 780, w: 620, h: 465 }; }
    else if (mode === 'kinki') { land = 'jp'; vb = { x: 820, y: 740, w: 740, h: 555 }; }
    else if (mode === 'jp') { land = 'jp'; vb = { x: 0, y: 0, w: 2048, h: 1536 }; }
    else if (mode === 'cn') { land = 'cn'; vb = { x: 0, y: 0, w: 2048, h: 1536 }; }
    spawnActors(); render();
  }

  function ownerColor(k) {
    const ks = V8.getState().kuniState[k.i];
    if (ks?.owner === 'player') return '#d99e28';
    if (ks?.owner === 'demon') return '#7d2ea8';
    return V8.getData().factions[k.f]?.c || '#9e8969';
  }

  function kakushinCastleSvg(k, col, isHere, isMine) {
    const ks = V8.getState().kuniState[k.i] || {};
    const lv = (ks.agri + ks.comm) >= 145 ? 3 : (ks.agri + ks.comm) >= 115 ? 2 : 1;
    const s = isHere ? 1.12 : 0.96;
    return `<g transform="translate(${k.x},${k.y}) scale(${s})">
      <ellipse cx="0" cy="14" rx="${22 + lv * 3}" ry="9" fill="rgba(26,64,96,0.52)" stroke="rgba(160,210,240,0.45)" stroke-width="1.5"/>
      <polygon points="-20,12 -16,-1 16,-1 20,12" fill="#7c756b" stroke="#231c15" stroke-width="2"/>
      <rect x="-15" y="-6" width="30" height="7" fill="#f7f0e2" stroke="#231c15" stroke-width="1.6"/>
      <polygon points="-18,-5 0,-13 18,-5" fill="${col}" stroke="#231c15" stroke-width="1.6"/>
      ${lv >= 2 ? `<rect x="-10" y="-19" width="20" height="10" fill="#fbf5ea" stroke="#231c15" stroke-width="1.5"/><polygon points="-13,-18 0,-26 13,-18" fill="${col}" stroke="#231c15" stroke-width="1.5"/>` : ''}
      ${lv >= 3 ? `<rect x="-6" y="-29" width="12" height="7" fill="#fffaf0" stroke="#231c15" stroke-width="1.4"/><polygon points="-9,-28 0,-36 9,-28" fill="${isMine ? '#f2c14e' : col}" stroke="#231c15" stroke-width="1.4"/>` : ''}
      ${isMine ? `<g transform="translate(18,-18)"><line x1="0" y1="0" x2="0" y2="24" stroke="#3c2610" stroke-width="2"/><polygon points="0,0 13,5 0,10" fill="#f2c14e" stroke="#61400c" stroke-width="1.3"/></g>` : ''}
      <g transform="translate(0,22)"><rect x="-28" y="-8" width="56" height="18" rx="4" fill="rgba(248,239,220,0.92)" stroke="${isMine ? '#b88320' : '#4a3826'}" stroke-width="1.6"/><text x="0" y="5" text-anchor="middle" font-size="12" font-weight="900" fill="#23180f">${isMine ? '★' : ''}${k.n}</text></g>
    </g>`;
  }

  function poiIconSvg(p, cleared) {
    if (p.kind === 'demon') {
      return `<g transform="translate(${p.x},${p.y})">
        <ellipse cx="0" cy="12" rx="22" ry="8" fill="rgba(90,0,115,0.5)"/>
        <polygon points="-18,12 -14,-8 14,-8 18,12" fill="#3a1940" stroke="#ffd2ff" stroke-width="2"/>
        <polygon points="-20,-6 0,-28 20,-6" fill="${cleared ? '#2e7d5b' : '#7b1c80'}" stroke="#ff9cf0" stroke-width="2"/>
        <text x="0" y="6" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">${cleared ? '淨' : '鬼'}</text>
        <g transform="translate(0,22)"><rect x="-36" y="-8" width="72" height="17" rx="4" fill="rgba(48,14,56,0.92)" stroke="#e6a8ff" stroke-width="1.4"/><text x="0" y="5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffe6ff">${p.name}</text></g>
      </g>`;
    }
    if (p.kind === 'clan') {
      const cl = V8.getData().koukiClans.find(c => c.id === p.clan);
      return `<g transform="translate(${p.x},${p.y})"><circle cx="0" cy="0" r="15" fill="${cl?.color || '#c9581a'}" stroke="#ffe9b0" stroke-width="2.2"/><text x="0" y="5" text-anchor="middle" font-size="13">⛩</text><text x="0" y="24" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff3d1" stroke="#24130b" stroke-width="3.5" paint-order="stroke">${p.name}</text></g>`;
    }
    if (p.kind === 'town') {
      return `<g transform="translate(${p.x},${p.y})"><rect x="-13" y="-10" width="26" height="18" rx="4" fill="#d99a3a" stroke="#2a1b0b" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="12" font-weight="900" fill="#1e1206">市</text><text x="0" y="21" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff2b5" stroke="#1e140a" stroke-width="3.5" paint-order="stroke">${p.name}</text></g>`;
    }
    return `<g transform="translate(${p.x},${p.y})"><circle cx="0" cy="0" r="13" fill="${p.kind==='port'?'#24669c':'#3d4559'}" stroke="#e9f4ff" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="11" fill="#fff">${p.kind==='port'?'⚓':'忍'}</text><text x="0" y="22" text-anchor="middle" font-size="11" font-weight="800" fill="#e6f4ff" stroke="#121c26" stroke-width="3.5" paint-order="stroke">${p.name}</text></g>`;
  }

  function freeWalkTo(tx, ty) {
    if (marching) return;
    marching = true;
    const pos = freePos[land], sx = pos.x, sy = pos.y;
    const distPx = Math.hypot(tx - sx, ty - sy);
    const horseMul = Math.max(0.55, 1 - ((V8.getState().horseLv || 1) - 1) * 0.2);
    const days = Math.max(1, Math.round((distPx / 95) * horseMul));
    let t = 0;
    const mk = root?.querySelector('#wm-hero-free');
    const step = () => {
      t += 0.065;
      const p = Math.min(1, t);
      pos.x = sx + (tx - sx) * p; pos.y = sy + (ty - sy) * p;
      if (mk) mk.setAttribute('transform', `translate(${pos.x},${pos.y})`);
      if (p < 1) requestAnimationFrame(step);
      else { marching = false; V8.advanceDays(days); V8.toast(`🐎 移動抵達（費時 ${days} 天）`); V8App.updateHUD(); }
    };
    requestAnimationFrame(step);
  }

  function showPoiDrawer(p) {
    selectedPoi = p; selectedId = null;
    const dr = root?.querySelector('#wm-drawer'); if (!dr) return;
    if (!p) { dr.classList.add('hidden'); return; }
    const S = V8.getState(), isDemon = p.kind === 'demon', isClan = p.kind === 'clan';
    dr.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div><h3>${isDemon?'👹 ':isClan?'⛩️ ':'🏮 '}${p.name}</h3><span class="badge ${isDemon?'purple':'blue'}">${p.spec}</span></div>
        <button class="btn btn-sm" id="wm-dr-close">✕</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        ${isDemon ? `<button class="btn btn-primary btn-sm" id="poi-duel">⚔️ 太閣PK討伐</button><button class="btn btn-indigo btn-sm" id="poi-war">🚩 烈風傳攻城</button>`
          : isClan ? `<button class="btn btn-gold btn-sm" id="poi-clan">⛩️ 進入降鬼本營</button>`
          : `<button class="btn btn-gold btn-sm" id="poi-enter">🏮 進入市集／據點</button>`}
      </div>`;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => showPoiDrawer(null);
    dr.querySelector('#poi-duel')?.addEventListener('click', () => V8Duel.start({ mode: 'castle', castleId: p.id, title: `妖魔討伐・${p.name}`, enemyIds: [p.boss || 'yk_kyubi'], rewardGold: p.reward || 900 }));
    dr.querySelector('#poi-war')?.addEventListener('click', () => V8War.start({ mode: 'siege', title: `${p.name} 妖魔攻城戰`, isYokaiWar: true }));
    dr.querySelector('#poi-clan')?.addEventListener('click', () => { if (p.kuniId != null) S.kuniId = p.kuniId; V8App.go('kouki'); });
    dr.querySelector('#poi-enter')?.addEventListener('click', () => { if (p.kuniId != null) { S.kuniId = p.kuniId; S.land = p.land; } V8App.go('town'); });
  }

  function showDrawer(k) {
    selectedId = k ? k.i : null; selectedPoi = null;
    const dr = root?.querySelector('#wm-drawer'); if (!dr) return;
    if (!k) { previewPath = []; dr.classList.add('hidden'); return; }
    const S = V8.getState(), ks = S.kuniState[k.i], isHere = S.kuniId === k.i, isMine = ks.owner === 'player';
    const rt = shortestPath(S.kuniId, k.i); previewPath = isHere ? [] : rt.path;
    const hasSea = /海|港|川|水|湖/.test(k.ter || '') || rt.sea || [3,4,5,6,7,10,55,59,60,61,62].includes(k.i);
    dr.innerHTML = `
      <div style="display:flex;justify-content:space-between;">
        <h3>${isMine?'★ ':'🏯 '}${k.n}・${k.castle}</h3>
        <button class="btn btn-sm" id="wm-dr-close">✕</button>
      </div>
      <div class="map-stats-mini">
        <div><small>農</small><b>${ks.agri}</b></div><div><small>商</small><b>${ks.comm}</b></div><div><small>治</small><b>${ks.order}</b></div><div><small>兵</small><b>${ks.troops}</b></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${isHere ? `<button class="btn btn-gold btn-sm" id="wm-go-town">進入城下町</button>` : `<button class="btn btn-gold btn-sm" id="wm-travel">🐎 移動 (${rt.days}天)</button>`}
        ${!isMine ? `<button class="btn btn-primary btn-sm" id="wm-siege">烈風傳攻城</button><button class="btn btn-indigo btn-sm" id="wm-field">野戰</button>${hasSea?`<button class="btn btn-indigo btn-sm" id="wm-sea">海戰</button>`:''}` : `<button class="btn btn-jade btn-sm" id="wm-dev">開發(-200貫)</button>`}
      </div>`;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => { showDrawer(null); render(); };
    dr.querySelector('#wm-go-town')?.addEventListener('click', () => V8App.go('town'));
    dr.querySelector('#wm-travel')?.addEventListener('click', () => {
      if (rt.seaCost && S.gold < rt.seaCost) { V8.toast(`船費不足(${rt.seaCost})`); return; }
      S.gold -= rt.seaCost; freeWalkTo(k.x, k.y); S.kuniId = k.i; S.land = k.land || 'jp'; previewPath = []; setTimeout(render, 650);
    });
    dr.querySelector('#wm-siege')?.addEventListener('click', () => V8War.start({ mode: 'siege', kuniId: k.i, title: `${k.n}・${k.castle} 攻城戰` }));
    dr.querySelector('#wm-field')?.addEventListener('click', () => V8War.start({ mode: 'field', kuniId: k.i, title: `${k.n}平原 野戰合戰` }));
    dr.querySelector('#wm-sea')?.addEventListener('click', () => V8War.start({ mode: 'sea', kuniId: k.i, title: `${k.n}水域 水軍海戰` }));
    dr.querySelector('#wm-dev')?.addEventListener('click', () => { if (S.gold<200) return; S.gold-=200; ks.agri=Math.min(100,ks.agri+8); ks.comm=Math.min(100,ks.comm+8); V8App.updateHUD(); showDrawer(k); });
  }

  function render() {
    if (!root) return;
    cancelAnimationFrame(actorRaf);
    const D = V8.getData(), S = V8.getState();
    const img = land === 'cn' ? './assets/worldmap_cn.webp' : '../assets/art2/town/worldmap_full.webp';
    const kunis = D.kuni.filter(k => (land === 'cn' ? k.land === 'cn' : k.land !== 'cn'));
    const kSet = new Set(kunis.map(k => k.i));
    const fp = freePos[land];

    const roadsSvg = D.roads.filter(([a, b]) => kSet.has(a) && kSet.has(b)).map(([a, b, rname]) => {
      const ka = V8.kuniById(a), kb = V8.kuniById(b), isSea = /海|航|渡/.test(rname);
      return `<line x1="${ka.x}" y1="${ka.y}" x2="${kb.x}" y2="${kb.y}" stroke="${isSea?'#85d6ff':'#f5ddab'}" stroke-width="${isSea?3.5:4.2}" stroke-dasharray="${isSea?'10 8':'none'}" opacity="0.68"/>`;
    }).join('');

    let routeSvg = '';
    if (previewPath.length >= 2) {
      routeSvg = `<polyline points="${previewPath.map(id=>V8.kuniById(id)).filter(Boolean).map(k=>`${k.x},${k.y}`).join(' ')}" fill="none" stroke="#ffdf5d" stroke-width="8" stroke-dasharray="14 8" stroke-linecap="round"><animate attributeName="stroke-dashoffset" values="0;-44" dur="1.1s" repeatCount="indefinite"/></polyline>`;
    }

    const showCastles = layer === 'all' || layer === 'castle';
    const nodesSvg = showCastles ? kunis.map(k => `<g class="wm-node" data-id="${k.i}" style="cursor:pointer;">${kakushinCastleSvg(k, ownerColor(k), S.kuniId === k.i, S.kuniState[k.i]?.owner === 'player')}</g>`).join('') : '';
    const pois = (D.pois || []).filter(p => p.land === land && (
      layer === 'all' ? (vb.w < 1200 || p.kind === 'demon' || p.kind === 'town') :
      (layer === 'town' && p.kind === 'town') || (layer === 'special' && (p.kind === 'port' || p.kind === 'ninja')) ||
      (layer === 'clan' && p.kind === 'clan') || (layer === 'demon' && p.kind === 'demon')
    ));
    const poisSvg = pois.map(p => `<g class="wm-poi" data-poi="${p.id}" style="cursor:pointer;">${poiIconSvg(p, S.clearedCastles.includes(p.id))}</g>`).join('');

    const actorsSvg = actors.map(a => `
      <g class="wm-act" data-act="${a.id}" transform="translate(${a.x},${a.y})" style="cursor:pointer;">
        <circle r="13" fill="${a.color}" stroke="#fff" stroke-width="2" opacity="0.95"/>
        <text y="5" text-anchor="middle" font-size="13">${a.ico}</text>
        <text y="-16" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff6d6" stroke="#18100a" stroke-width="3" paint-order="stroke">${a.name}</text>
      </g>`).join('');

    root.innerHTML = `
      <div class="map-toolbar">
        <button class="btn btn-sm ${land==='jp'?'btn-gold':''}" id="wm-jp">日本全國</button>
        <button class="btn btn-sm ${land==='cn'?'btn-gold':''}" id="wm-cn">中原九州</button>
        <button class="btn btn-sm" id="wm-owari">尾張</button>
        <button class="btn btn-sm" id="wm-kinki">近畿</button>
        <button class="btn btn-sm" id="wm-zin">＋</button>
        <button class="btn btn-sm" id="wm-zout">－</button>
        <button class="btn btn-sm btn-indigo" id="wm-sail">⛵ 渡海</button>
        ${[['all','智慧'],['castle','🏯城'],['town','🏮市集'],['clan','⛩️七家'],['demon','👹妖魔']].map(([k,l])=>`<button class="btn btn-sm ${layer===k?'btn-primary':''}" data-ly="${k}">${l}</button>`).join('')}
        <span class="badge" style="margin-left:auto;">活潑世界：可點 🛒行商 / 🚩軍隊 / 🚶浪人 / 👹妖魔 / 任意空地</span>
      </div>
      <div class="map-stage" id="wm-stage">
        <svg id="wm-svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet">
          <image href="${img}" x="0" y="0" width="2048" height="1536" preserveAspectRatio="none"/>
          ${roadsSvg}${routeSvg}${nodesSvg}${poisSvg}${actorsSvg}
          <g id="wm-hero-free" transform="translate(${fp.x},${fp.y})">
            <circle r="16" fill="#f0ca72" stroke="#8f2318" stroke-width="3"/>
            <text y="5" text-anchor="middle" font-size="15">🐎</text>
            <text y="-20" text-anchor="middle" font-size="11.5" font-weight="900" fill="#fff2a8" stroke="#241206" stroke-width="3.5" paint-order="stroke">${S.heroName}</text>
          </g>
        </svg>
        <div id="wm-drawer" class="map-info-drawer hidden"></div>
      </div>`;

    root.querySelector('#wm-jp').onclick = () => setPreset('jp');
    root.querySelector('#wm-cn').onclick = () => setPreset('cn');
    root.querySelector('#wm-owari').onclick = () => setPreset('owari');
    root.querySelector('#wm-kinki').onclick = () => setPreset('kinki');
    root.querySelector('#wm-zin').onclick = () => { zoom(0.75); render(); };
    root.querySelector('#wm-zout').onclick = () => { zoom(1.33); render(); };
    root.querySelectorAll('[data-ly]').forEach(b => b.onclick = () => { layer = b.dataset.ly; render(); });
    root.querySelector('#wm-sail').onclick = () => {
      const targetId = S.land === 'cn' ? 7 : 60, tgt = V8.kuniById(targetId);
      if (S.gold < 240) { V8.toast('船費不足(240)'); return; }
      S.gold -= 240; S.kuniId = tgt.i; S.land = tgt.land || 'jp'; land = S.land;
      V8.advanceDays(14); setPreset(land);
    };
    root.querySelectorAll('.wm-node').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); showDrawer(V8.kuniById(el.dataset.id)); }));
    root.querySelectorAll('.wm-poi').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); showPoiDrawer((D.pois || []).find(p => p.id === el.dataset.poi)); }));
    root.querySelectorAll('.wm-act').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); const a = actors.find(x => x.id === el.dataset.act); if (a) interactActor(a); }));

    const stage = root.querySelector('#wm-stage'), svgEl = root.querySelector('#wm-svg');
    stage.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87); }, { passive: false });
    stage.addEventListener('pointerdown', e => { if (e.target.closest('.wm-node,.wm-poi,.wm-act,#wm-drawer')) return; drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y }; movedDist = 0; });
    window.addEventListener('pointermove', e => {
      if (!drag || !root?.isConnected) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; movedDist = Math.hypot(dx, dy);
      const rect = stage.getBoundingClientRect();
      vb.x = drag.vx - dx * (vb.w / Math.max(1, rect.width)); vb.y = drag.vy - dy * (vb.h / Math.max(1, rect.height)); applyVB();
    });
    window.addEventListener('pointerup', e => {
      if (!drag) return;
      const wasClick = movedDist < 8; drag = null;
      if (wasClick && svgEl && root?.isConnected && !e.target.closest('.wm-node,.wm-poi,.wm-act,#wm-drawer')) {
        const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const ctm = svgEl.getScreenCTM();
        if (ctm) { const sp = pt.matrixTransform(ctm.inverse()); if (sp.x>=0 && sp.x<=2048 && sp.y>=0 && sp.y<=1536) freeWalkTo(sp.x, sp.y); }
      }
    });
    stepActors();
  }

  return {
    mount: el => {
      root = el;
      const S = V8.getState();
      land = S?.land === 'cn' ? 'cn' : 'jp';
      vb = land === 'jp' ? { x: 840, y: 740, w: 760, h: 570 } : { x: 0, y: 0, w: 2048, h: 1536 };
      spawnActors();
      render();
    },
    render, setPreset, showDrawer,
  };
})();
