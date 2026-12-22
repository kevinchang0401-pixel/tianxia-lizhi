// Taiko Risshiden 5 DX style World Map with:
// Castles, Towns/Markets, Ninja Villages, Naval Ports, 7 Kouki Clan Strongholds, 10 Demon Castles,
// Layer filters, dashed route preview, and animated marching hero flag!
window.V8Map = (() => {
  let root = null;
  let land = 'jp';
  let vb = { x: 820, y: 720, w: 800, h: 600 };
  let selectedId = null;
  let selectedPoi = null;
  let layer = 'all'; // all | castle | town | special | clan | demon
  let drag = null;
  let pinchDist = 0;
  let marching = false;
  let previewPath = [];

  function shortestPath(fromId, toId) {
    const D = V8.getData();
    const adj = {};
    D.roads.forEach(([a, b, rname, cost]) => {
      (adj[a] = adj[a] || []).push({ to: b, cost, name: rname, sea: /海|航|渡/.test(rname) });
      (adj[b] = adj[b] || []).push({ to: a, cost, name: rname, sea: /海|航|渡/.test(rname) });
    });
    const dist = { [fromId]: 0 };
    const prev = {};
    const seen = new Set();
    const q = [fromId];
    while (q.length) {
      q.sort((a, b) => (dist[a] ?? 1e9) - (dist[b] ?? 1e9));
      const u = q.shift();
      if (u === toId) break;
      if (seen.has(u)) continue;
      seen.add(u);
      (adj[u] || []).forEach(e => {
        const nd = dist[u] + e.cost;
        if (nd < (dist[e.to] ?? 1e9)) {
          dist[e.to] = nd;
          prev[e.to] = { id: u, sea: e.sea, cost: e.cost, name: e.name };
          q.push(e.to);
        }
      });
    }
    const horseMul = Math.max(0.55, 1 - ((V8.getState().horseLv || 1) - 1) * 0.2);
    if (dist[toId] == null) return { days: Math.max(2, Math.round(6 * horseMul)), seaCost: 0, path: [fromId, toId], sea: false };
    let seaCost = 0, sea = false;
    const path = [toId];
    let cur = toId;
    while (prev[cur]) {
      if (prev[cur].sea) { sea = true; seaCost += prev[cur].cost * 40; }
      cur = prev[cur].id;
      path.unshift(cur);
    }
    return { days: Math.max(2, Math.round(dist[toId] * 2 * horseMul)), seaCost, path, sea };
  }

  function applyVB() {
    const svg = root?.querySelector('#wm-svg');
    if (!svg) return;
    vb.w = Math.max(360, Math.min(2048, vb.w));
    vb.h = Math.max(270, Math.min(1536, vb.h));
    vb.x = Math.max(-120, Math.min(2048 - vb.w + 120, vb.x));
    vb.y = Math.max(-100, Math.min(1536 - vb.h + 100, vb.y));
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  }

  function zoom(factor, cx = null, cy = null) {
    const px = cx ?? (vb.x + vb.w / 2);
    const py = cy ?? (vb.y + vb.h / 2);
    const nw = Math.max(360, Math.min(2048, vb.w * factor));
    const nh = Math.max(270, Math.min(1536, vb.h * factor));
    vb.x = px - (px - vb.x) * (nw / vb.w);
    vb.y = py - (py - vb.y) * (nh / vb.h);
    vb.w = nw; vb.h = nh;
    applyVB();
  }

  function setPreset(mode) {
    if (mode === 'owari') { land = 'jp'; vb = { x: 960, y: 780, w: 620, h: 465 }; }
    else if (mode === 'kinki') { land = 'jp'; vb = { x: 820, y: 740, w: 740, h: 555 }; }
    else if (mode === 'jp') { land = 'jp'; vb = { x: 0, y: 0, w: 2048, h: 1536 }; }
    else if (mode === 'cn') { land = 'cn'; vb = { x: 0, y: 0, w: 2048, h: 1536 }; }
    else if (mode === 'chibi') { land = 'cn'; vb = { x: 1050, y: 680, w: 680, h: 510 }; }
    render();
  }

  function ownerColor(k) {
    const S = V8.getState();
    const ks = S.kuniState[k.i];
    if (ks?.owner === 'player') return '#e8b949';
    if (ks?.owner === 'demon') return '#9c3dc4';
    const fac = V8.getData().factions[k.f];
    return fac ? fac.c : '#c9b38c';
  }

  function castleIconSvg(x, y, col, isHere, isMine) {
    const s = isHere ? 1.25 : 1.0;
    return `<g transform="translate(${x},${y}) scale(${s})">
      <ellipse cx="0" cy="10" rx="18" ry="6" fill="rgba(0,0,0,0.45)"/>
      <polygon points="-15,9 -12,-2 12,-2 15,9" fill="#6f675d" stroke="#1b140d" stroke-width="2"/>
      <rect x="-10" y="-12" width="20" height="10" fill="#f5efe2" stroke="#1b140d" stroke-width="2"/>
      <polygon points="-14,-11 0,-22 14,-11" fill="${col}" stroke="#1b140d" stroke-width="2"/>
      ${isMine ? `<polygon points="0,-32 10,-27 0,-22" fill="#ffe169" stroke="#5e3e08" stroke-width="1.5"/><line x1="0" y1="-22" x2="0" y2="-33" stroke="#5e3e08" stroke-width="2"/>` : ''}
      ${isHere ? `<circle cx="0" cy="-6" r="26" fill="none" stroke="#fff3a8" stroke-width="3.5" opacity="0.9"><animate attributeName="r" values="20;34;20" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.95;0.2;0.95" dur="1.6s" repeatCount="indefinite"/></circle>` : ''}
    </g>`;
  }

  function poiIconSvg(p, cleared) {
    if (p.kind === 'demon') {
      const col = cleared ? '#2e7d5b' : '#731f82';
      return `<g transform="translate(${p.x},${p.y})">
        <ellipse cx="0" cy="10" rx="19" ry="7" fill="rgba(120,0,150,0.45)"/>
        <polygon points="-15,10 -12,-6 12,-6 15,10" fill="#3a1c3f" stroke="#ffd2ff" stroke-width="2"/>
        <polygon points="-16,-5 0,-24 16,-5" fill="${col}" stroke="#ff9cf0" stroke-width="2"/>
        <text x="0" y="6" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">${cleared ? '淨' : '鬼'}</text>
        <text x="0" y="-28" text-anchor="middle" font-size="17" font-weight="900" fill="#ffd2ff" stroke="#1f0826" stroke-width="4.5" paint-order="stroke">${p.name}</text>
      </g>`;
    }
    if (p.kind === 'clan') {
      const cl = V8.getData().koukiClans.find(c => c.id === p.clan);
      return `<g transform="translate(${p.x},${p.y})">
        <circle cx="0" cy="0" r="16" fill="${cl?.color || '#c9581a'}" stroke="#ffe9b0" stroke-width="2.5"/>
        <text x="0" y="5" text-anchor="middle" font-size="14">⛩</text>
        <text x="0" y="-20" text-anchor="middle" font-size="15" font-weight="800" fill="#ffefc7" stroke="#24130b" stroke-width="4" paint-order="stroke">${p.name}</text>
      </g>`;
    }
    if (p.kind === 'town') {
      return `<g transform="translate(${p.x},${p.y})">
        <rect x="-13" y="-9" width="26" height="18" rx="4" fill="#d99a3a" stroke="#24170a" stroke-width="2"/>
        <text x="0" y="5" text-anchor="middle" font-size="13">市</text>
        <text x="0" y="-14" text-anchor="middle" font-size="15" font-weight="800" fill="#fff2b5" stroke="#1e140a" stroke-width="4" paint-order="stroke">${p.name}</text>
      </g>`;
    }
    const ico = p.kind === 'port' ? '⚓' : '忍';
    const bg = p.kind === 'port' ? '#24669c' : '#3d4559';
    return `<g transform="translate(${p.x},${p.y})">
      <circle cx="0" cy="0" r="13" fill="${bg}" stroke="#e9f4ff" stroke-width="2"/>
      <text x="0" y="5" text-anchor="middle" font-size="12" fill="#fff">${ico}</text>
      <text x="0" y="-17" text-anchor="middle" font-size="14" font-weight="800" fill="#e6f4ff" stroke="#121c26" stroke-width="3.5" paint-order="stroke">${p.name}</text>
    </g>`;
  }

  function animateMarch(pathIds, done) {
    if (marching || !pathIds || pathIds.length < 2) { done?.(); return; }
    marching = true;
    const svg = root?.querySelector('#wm-svg');
    if (!svg) { marching = false; done?.(); return; }
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    marker.innerHTML = `<circle r="14" fill="#f0ca72" stroke="#8f2318" stroke-width="3"/><text y="5" text-anchor="middle" font-size="14">🐎</text>`;
    svg.appendChild(marker);
    let idx = 0;
    const step = () => {
      if (idx >= pathIds.length - 1) { marker.remove(); marching = false; done?.(); return; }
      const a = V8.kuniById(pathIds[idx]), b = V8.kuniById(pathIds[idx + 1]);
      if (!a || !b) { idx++; step(); return; }
      let t = 0;
      const tick = () => {
        t += 0.08;
        const x = a.x + (b.x - a.x) * Math.min(1, t);
        const y = a.y + (b.y - a.y) * Math.min(1, t);
        marker.setAttribute('transform', `translate(${x},${y})`);
        if (t < 1) requestAnimationFrame(tick);
        else { idx++; step(); }
      };
      requestAnimationFrame(tick);
    };
    step();
  }

  function showPoiDrawer(p) {
    selectedPoi = p; selectedId = null;
    const dr = root?.querySelector('#wm-drawer');
    if (!dr) return;
    if (!p) { dr.classList.add('hidden'); return; }
    const S = V8.getState();
    const isDemon = p.kind === 'demon';
    const isClan = p.kind === 'clan';
    const cleared = S.clearedCastles.includes(p.id);
    const kindBadge = { town: '商業市集町', port: '水軍砦／港', ninja: '忍里', clan: '降鬼七家', demon: '妖魔城堡' }[p.kind] || p.kind;
    dr.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <h3>${isDemon ? '👹 ' : isClan ? '⛩️ ' : p.kind === 'town' ? '🏮 ' : p.kind === 'port' ? '⚓ ' : '🥷 '}${p.name}</h3>
          <span class="badge ${isDemon ? 'purple' : p.kind === 'town' ? 'gold' : 'blue'}">${kindBadge}</span>
          ${isDemon ? `<span class="badge ${cleared ? 'green' : 'red'}">${cleared ? '已淨化' : '危險度 ★' + p.lv}</span>` : ''}
        </div>
        <button class="btn btn-sm" id="wm-dr-close">✕</button>
      </div>
      <p style="margin:8px 0;font-size:0.82rem;color:#ead9bc;">${p.spec}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${isDemon ? `
          <button class="btn btn-primary btn-sm" id="poi-raid-duel">⚔️ 退魔個人戰 (${p.reward}貫)</button>
          <button class="btn btn-indigo btn-sm" id="poi-raid-war">🚩 私兵大軍討伐</button>
        ` : isClan ? `
          <button class="btn btn-gold btn-sm" id="poi-clan">⛩️ 造訪本營 / 交神祭壇</button>
        ` : `
          <button class="btn btn-gold btn-sm" id="poi-enter">🏮 進入市集／據點</button>
          ${p.kind === 'port' ? `<button class="btn btn-indigo btn-sm" id="poi-sea">⛵ 水軍演習海戰</button>` : ''}
          ${p.kind === 'ninja' ? `<button class="btn btn-jade btn-sm" id="poi-ninja">🥷 雇用忍眾私兵</button>` : ''}
        `}
      </div>
    `;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => showPoiDrawer(null);
    const d1 = dr.querySelector('#poi-raid-duel');
    if (d1) d1.onclick = () => V8Duel.start({ mode: 'castle', castleId: p.id, title: `妖魔城討伐・${p.name}`, enemyIds: [p.boss || 'yk_kyubi', 'yk_bone', 'yk_bone'], rewardGold: p.reward || 900, bg: '../assets/art2/bg/bg_shrine_jp.webp' });
    const d2 = dr.querySelector('#poi-raid-war');
    if (d2) d2.onclick = () => V8War.start({ mode: 'siege', title: `${p.name} 妖魔攻城戰`, isYokaiWar: true });
    const cBtn = dr.querySelector('#poi-clan');
    if (cBtn) cBtn.onclick = () => { if (p.kuniId != null) S.kuniId = p.kuniId; V8App.go('kouki'); };
    const eBtn = dr.querySelector('#poi-enter');
    if (eBtn) eBtn.onclick = () => {
      if (p.kuniId != null) { S.kuniId = p.kuniId; S.land = p.land; }
      V8.toast(`進入【${p.name}】市集！`);
      V8App.go('town');
    };
    const sBtn = dr.querySelector('#poi-sea');
    if (sBtn) sBtn.onclick = () => V8War.start({ mode: 'sea', title: `${p.name} 海域演習` });
    const nBtn = dr.querySelector('#poi-ninja');
    if (nBtn) nBtn.onclick = () => {
      if (S.gold < 320) { V8.toast('需要 320 貫招募費！'); return; }
      S.gold -= 320;
      const q = S.squad[S.squad.length - 1];
      if (q) { q.troopId = 'ninja'; q.men = Math.min(q.maxMen, q.men + 400); }
      V8.syncTotalTroops();
      V8.toast('🥷 成功招募【伊賀忍眾】編入私兵隊！');
      V8Audio.coin();
    };
  }

  function showDrawer(k) {
    selectedId = k ? k.i : null; selectedPoi = null;
    const dr = root?.querySelector('#wm-drawer');
    if (!dr) return;
    if (!k) { previewPath = []; dr.classList.add('hidden'); return; }
    const S = V8.getState();
    const ks = S.kuniState[k.i];
    const isHere = S.kuniId === k.i;
    const isMine = ks.owner === 'player';
    const fac = V8.getData().factions[k.f];
    const rt = shortestPath(S.kuniId, k.i);
    previewPath = isHere ? [] : rt.path;
    const hasSea = /海|港|川|水|湖/.test(k.ter || '') || rt.sea || [3,4,5,6,7,10,55,59,60,61,62].includes(k.i);

    dr.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <h3>${isMine ? '★ ' : '🏯 '}${k.n}・${k.castle}</h3>
          <div style="font-size:0.78rem;color:#d6c3a4;">
            <span class="badge">${k.reg}</span>
            <span class="badge" style="border-color:${ownerColor(k)}">${isMine ? '我軍領地' : (fac ? fac.n : '諸侯')}</span>
            <span class="badge blue">${k.ter || '平原'}</span>
          </div>
        </div>
        <button class="btn btn-sm" id="wm-dr-close">✕</button>
      </div>
      <div class="map-stats-mini">
        <div><small>農業</small><b>${ks.agri}</b></div>
        <div><small>商業</small><b>${ks.comm}</b></div>
        <div><small>治安</small><b>${ks.order}</b></div>
        <div><small>守軍</small><b>${ks.troops}</b></div>
      </div>
      <div style="font-size:0.78rem;color:#dfd0b6;margin-bottom:8px;">
        特產：${k.sp || '稻米'}｜${!isHere ? `行軍：<b>${rt.days}天</b>${S.horseLv>1?`(名馬加速!)`:''}${rt.seaCost ? `｜船費 ${rt.seaCost}貫` : ''}` : '目前所在地'}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${isHere ? `<button class="btn btn-gold btn-sm" id="wm-go-town">進入城下町市集</button>` : `<button class="btn btn-gold btn-sm" id="wm-travel">🐎 移動前往 (${rt.days}天)</button>`}
        ${!isMine ? `
          <button class="btn btn-primary btn-sm" id="wm-siege">攻城戰</button>
          <button class="btn btn-indigo btn-sm" id="wm-field">野戰</button>
          ${hasSea ? `<button class="btn btn-indigo btn-sm" id="wm-sea">海戰</button>` : ''}
        ` : `
          <button class="btn btn-jade btn-sm" id="wm-dev">開發 (-200貫)</button>
          <button class="btn btn-indigo btn-sm" id="wm-field">私兵演習</button>
        `}
      </div>
    `;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => { showDrawer(null); render(); };
    const townBtn = dr.querySelector('#wm-go-town');
    if (townBtn) townBtn.onclick = () => { V8Audio.click(); V8App.go('town'); };
    const trBtn = dr.querySelector('#wm-travel');
    if (trBtn) trBtn.onclick = () => {
      if (rt.seaCost && S.gold < rt.seaCost) { V8.toast(`船費不足（需 ${rt.seaCost} 貫）！`); return; }
      S.gold -= rt.seaCost;
      animateMarch(rt.path, () => {
        S.kuniId = k.i;
        S.land = k.land || 'jp';
        previewPath = [];
        V8.advanceDays(rt.days);
        V8.addLog(`率私兵團移動至【${k.n}・${k.castle}】（費時 ${rt.days} 天）。`);
        V8Audio.drum();
        V8.toast(`已抵達 ${k.n}・${k.castle}！`);
        render();
      });
    };
    const siegeBtn = dr.querySelector('#wm-siege');
    if (siegeBtn) siegeBtn.onclick = () => { V8Audio.drum(); V8War.start({ mode: 'siege', kuniId: k.i, title: `${k.n}・${k.castle}攻城戰` }); };
    const fieldBtn = dr.querySelector('#wm-field');
    if (fieldBtn) fieldBtn.onclick = () => { V8Audio.drum(); V8War.start({ mode: 'field', kuniId: k.i, title: `${k.n}平原・野戰合戰` }); };
    const seaBtn = dr.querySelector('#wm-sea');
    if (seaBtn) seaBtn.onclick = () => { V8Audio.drum(); V8War.start({ mode: 'sea', kuniId: k.i, title: `${k.n}水域・水軍海戰` }); };
    const devBtn = dr.querySelector('#wm-dev');
    if (devBtn) devBtn.onclick = () => {
      if (S.gold < 200) { V8.toast('貫高不足！'); return; }
      S.gold -= 200; ks.agri = Math.min(100, ks.agri + 6); ks.comm = Math.min(100, ks.comm + 6);
      V8.addMerit(25); V8.advanceDays(10); V8.toast(`${k.n} 內政提升！`); V8Audio.coin(); showDrawer(k);
    };
  }

  function render() {
    if (!root) return;
    const D = V8.getData(), S = V8.getState();
    const img = land === 'cn' ? './assets/worldmap_cn.webp' : '../assets/art2/town/worldmap_full.webp';
    const kunis = D.kuni.filter(k => (land === 'cn' ? k.land === 'cn' : k.land !== 'cn'));
    const kSet = new Set(kunis.map(k => k.i));

    const roadsSvg = D.roads
      .filter(([a, b]) => kSet.has(a) && kSet.has(b))
      .map(([a, b, rname]) => {
        const ka = V8.kuniById(a), kb = V8.kuniById(b);
        const isSea = /海|航|渡/.test(rname);
        return `<line x1="${ka.x}" y1="${ka.y}" x2="${kb.x}" y2="${kb.y}" stroke="${isSea ? '#85d6ff' : '#f5ddab'}" stroke-width="${isSea ? 3.5 : 4.2}" stroke-dasharray="${isSea ? '10 8' : 'none'}" opacity="0.72" />`;
      }).join('');

    // Highlighted marching route preview
    let routeSvg = '';
    if (previewPath.length >= 2) {
      const pts = previewPath.map(id => V8.kuniById(id)).filter(Boolean).map(k => `${k.x},${k.y}`).join(' ');
      routeSvg = `<polyline points="${pts}" fill="none" stroke="#ffdf5d" stroke-width="8" stroke-dasharray="14 8" stroke-linecap="round" opacity="0.95"><animate attributeName="stroke-dashoffset" values="0;-44" dur="1.1s" repeatCount="indefinite"/></polyline>`;
    }

    const showCastles = layer === 'all' || layer === 'castle';
    const nodesSvg = showCastles ? kunis.map(k => {
      const col = ownerColor(k);
      const isHere = S.kuniId === k.i;
      const isMine = S.kuniState[k.i]?.owner === 'player';
      const showSub = vb.w < 1100;
      return `<g class="wm-node" data-id="${k.i}" style="cursor:pointer;">
        ${castleIconSvg(k.x, k.y, col, isHere, isMine)}
        <text x="${k.x}" y="${k.y + 27}" text-anchor="middle" font-size="${vb.w < 900 ? 19 : 21}" font-weight="900" fill="#fff7e2" stroke="#18100a" stroke-width="5" paint-order="stroke">${isMine ? '★' : ''}${k.n}</text>
        ${showSub ? `<text x="${k.x}" y="${k.y + 44}" text-anchor="middle" font-size="13" font-weight="700" fill="#ffe6b2" stroke="#18100a" stroke-width="3.5" paint-order="stroke">${k.castle}</text>` : ''}
      </g>`;
    }).join('') : '';

    const pois = (D.pois || []).filter(p => p.land === land && (
      layer === 'all' ||
      (layer === 'town' && p.kind === 'town') ||
      (layer === 'special' && (p.kind === 'port' || p.kind === 'ninja')) ||
      (layer === 'clan' && p.kind === 'clan') ||
      (layer === 'demon' && p.kind === 'demon')
    ));
    const poisSvg = pois.map(p => `<g class="wm-poi" data-poi="${p.id}" style="cursor:pointer;">${poiIconSvg(p, S.clearedCastles.includes(p.id))}</g>`).join('');

    const regSvg = land === 'jp' ? Object.entries(D.regionsJp).map(([name, [x, y]]) =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-size="26" font-weight="900" fill="rgba(255,238,195,0.42)" stroke="rgba(20,12,8,0.5)" stroke-width="4" paint-order="stroke" pointer-events="none">${name}</text>`
    ).join('') : '';

    root.innerHTML = `
      <div class="map-toolbar">
        <button class="btn btn-sm ${land==='jp'?'btn-gold':''}" id="wm-jp">日本全國</button>
        <button class="btn btn-sm ${land==='cn'?'btn-gold':''}" id="wm-cn">中原九州</button>
        <button class="btn btn-sm" id="wm-owari">尾張</button>
        <button class="btn btn-sm" id="wm-kinki">近畿</button>
        <button class="btn btn-sm" id="wm-zin">＋</button>
        <button class="btn btn-sm" id="wm-zout">－</button>
        <button class="btn btn-sm btn-indigo" id="wm-sail">⛵ 渡海</button>
        <span style="width:1px;height:20px;background:rgba(212,166,74,0.35);"></span>
        ${[['all','全圖層'],['castle','🏯城'],['town','🏮町市集'],['special','⚓港/忍'],['clan','⛩️七家'],['demon','👹妖魔城']].map(([k,l]) =>
          `<button class="btn btn-sm ${layer===k?'btn-primary':''}" data-ly="${k}">${l}</button>`).join('')}
      </div>
      <div class="map-stage" id="wm-stage">
        <svg id="wm-svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet">
          <image href="${img}" x="0" y="0" width="2048" height="1536" preserveAspectRatio="none" />
          ${roadsSvg}
          ${routeSvg}
          ${regSvg}
          ${nodesSvg}
          ${poisSvg}
        </svg>
        <div id="wm-drawer" class="map-info-drawer hidden"></div>
      </div>
    `;

    root.querySelector('#wm-jp').onclick = () => { V8Audio.click(); setPreset('jp'); };
    root.querySelector('#wm-cn').onclick = () => { V8Audio.click(); setPreset('cn'); };
    root.querySelector('#wm-owari').onclick = () => setPreset('owari');
    root.querySelector('#wm-kinki').onclick = () => setPreset('kinki');
    root.querySelector('#wm-zin').onclick = () => zoom(0.75);
    root.querySelector('#wm-zout').onclick = () => zoom(1.33);
    root.querySelectorAll('[data-ly]').forEach(b => b.onclick = () => { layer = b.dataset.ly; V8Audio.click(); render(); });
    root.querySelector('#wm-sail').onclick = () => {
      const targetId = S.land === 'cn' ? 7 : 60;
      const tgt = V8.kuniById(targetId);
      if (S.gold < 240) { V8.toast('渡海船費不足（需 240 貫）'); return; }
      S.gold -= 240; S.kuniId = tgt.i; S.land = tgt.land || 'jp'; land = S.land;
      V8.advanceDays(14); V8.toast(`⛵ 抵達【${tgt.n}・${tgt.castle}】！`); V8Audio.drum(); setPreset(land);
    };

    root.querySelectorAll('.wm-node').forEach(el => el.addEventListener('click', ev => {
      ev.stopPropagation(); V8Audio.click();
      showDrawer(V8.kuniById(el.dataset.id));
    }));
    root.querySelectorAll('.wm-poi').forEach(el => el.addEventListener('click', ev => {
      ev.stopPropagation(); V8Audio.click();
      showPoiDrawer((D.pois || []).find(p => p.id === el.dataset.poi));
    }));

    const stage = root.querySelector('#wm-stage');
    stage.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87); }, { passive: false });
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('.wm-node,.wm-poi,#wm-drawer')) return;
      drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y };
    });
    window.addEventListener('pointermove', e => {
      if (!drag || !root?.isConnected) return;
      const rect = stage.getBoundingClientRect();
      vb.x = drag.vx - (e.clientX - drag.x) * (vb.w / Math.max(1, rect.width));
      vb.y = drag.vy - (e.clientY - drag.y) * (vb.h / Math.max(1, rect.height));
      applyVB();
    });
    window.addEventListener('pointerup', () => { drag = null; });
    stage.addEventListener('touchmove', e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchDist > 0) zoom(pinchDist / d);
        pinchDist = d;
      }
    }, { passive: true });
    stage.addEventListener('touchend', () => { pinchDist = 0; });

    if (selectedId != null) {
      const sk = V8.kuniById(selectedId);
      if (sk && ((land === 'cn') === (sk.land === 'cn'))) showDrawer(sk);
    } else if (selectedPoi && selectedPoi.land === land) showPoiDrawer(selectedPoi);
  }

  function mount(el) {
    root = el;
    const S = V8.getState();
    if (S) {
      land = S.land === 'cn' ? 'cn' : 'jp';
      if (land === 'jp') vb = { x: 820, y: 720, w: 800, h: 600 };
      else vb = { x: 0, y: 0, w: 2048, h: 1536 };
    }
    render();
  }

  return { mount, render, setPreset, showDrawer };
})();
