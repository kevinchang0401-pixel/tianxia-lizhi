// Taiko 5DX + Kakushin + Reppuden Living World Map
// Uses Kevin's breathtaking gold-cloud ukiyo-e Japan map (jp_map_epic.webp, 2048x1152)
// and antique ink-wash China map (worldmap_cn.webp, 2048x1536),
// with 10 transparent 3D painted isometric fortress/town/port/ninja/shrine icons
// + 14 real-time moving Actors (Armies, Merchants, Ronin, Yokai) + live activity ticker!
window.V8Map = (() => {
  let root = null;
  let land = 'jp';
  let vb = { x: 0, y: 0, w: 2048, h: 1152 };
  let selectedId = null;
  let selectedPoi = null;
  let layer = 'all';
  let drag = null;
  let movedDist = 0;
  let pinchDist = 0;
  let marching = false;
  let previewPath = [];
  let freePos = { jp: { x: 1155, y: 665 }, cn: { x: 1200, y: 960 } };
  let actors = [];
  let actorRaf = 0;

  // Accurate pixel positions calibrated to jp_map_epic.webp (2048 x 1152)
  const JP_POS = {
    '尾張': [1155, 665], '美濃': [1150, 602], '三河': [1218, 692], '伊勢': [1082, 695],
    '紀伊': [980, 775], '薩摩': [268, 912], '阿波': [680, 795], '筑前': [332, 718],
    '山城': [986, 618], '大和': [1018, 705], '攝津': [936, 682], '近江': [1065, 595],
    '甲斐': [1365, 568], '信濃': [1285, 535], '相模': [1455, 662], '遠江': [1278, 700],
    '駿河': [1350, 660], '武藏': [1508, 588], '上野': [1448, 512], '下野': [1535, 495],
    '常陸': [1625, 532], '越後': [1385, 432], '越中': [1228, 465], '加賀': [1125, 470],
    '能登': [1172, 405], '越前': [1070, 515], '飛驒': [1206, 535], '播磨': [822, 655],
    '備前': [720, 645], '安藝': [565, 675], '周防': [508, 695], '長門': [452, 665],
    '出雲': [680, 555], '丹波': [928, 565], '伊予': [550, 792], '土佐': [602, 845],
    '讚岐': [638, 748], '肥前': [258, 746], '肥後': [312, 808], '豐後': [405, 775],
    '大隅': [338, 882], '陸前': [1675, 382], '陸奧': [1762, 195], '羽前': [1590, 318],
    '羽後': [1622, 255], '磐城': [1635, 460], '岩代': [1530, 415], '陸中': [1755, 310],
    '伊豆': [1416, 712], '下總': [1570, 595], '上總': [1560, 672],
  };

  // Remap JP POI coordinates cleanly onto jp_map_epic.webp (Oeyama literally matches the red torii at 910,478!)
  const JP_POI_POS = {
    town_sakai: [926, 706], town_kyoto: [1002, 608], town_tsushima: [1125, 672],
    town_hakata: [342, 702], town_atami: [1470, 674], town_kanazawa: [1135, 456],
    ninja_iga: [1058, 665], ninja_koga: [1082, 618],
    port_kuki: [1110, 725], port_murakami: [615, 705], port_saika: [950, 792],
    kk_base_hidou: [1175, 642], kk_base_shiodou: [695, 818], kk_base_sakuraho: [975, 592],
    kk_base_genfu: [1095, 570], kk_base_endan: [1345, 588], kk_base_shimokage: [1295, 495],
    kk_base_tsukisuzu: [1002, 735],
    fox_castle: [1248, 495], oni_fort: [1032, 542], eclipse_keep: [1585, 565],
    shuten_gate: [912, 478], torii_maze: [805, 558], onsen_realm: [465, 780],
    volcano_lair: [305, 882], ice_palace: [1738, 280],
  };

  function mapSize() { return land === 'cn' ? { w: 2048, h: 1536 } : { w: 2048, h: 1152 }; }
  function kPos(k) {
    if (land !== 'cn' && JP_POS[k.n]) return JP_POS[k.n];
    // Deterministic fallback inside Japan Honshu band if province not listed
    if (land !== 'cn') return [Math.round(k.x * 0.92), Math.round(k.y * 0.68)];
    return [k.x, k.y];
  }
  function pPos(p) {
    if (land !== 'cn' && JP_POI_POS[p.id]) return JP_POI_POS[p.id];
    return [p.x, p.y];
  }

  function iconForKuni(k) {
    const ks = V8.getState().kuniState[k.i] || {};
    const lv = (ks.agri + ks.comm) >= 145 ? 3 : (ks.agri + ks.comm) >= 115 ? 2 : 1;
    if (land === 'cn') return './assets/map_icons/cn_castle.webp';
    return lv === 3 ? './assets/map_icons/jp_castle.webp' : lv === 2 ? './assets/map_icons/jp_subcastle.webp' : './assets/map_icons/jp_fort.webp';
  }
  function iconForPoi(p) {
    if (land === 'cn') return p.kind === 'port' ? './assets/map_icons/cn_port.webp' : p.kind === 'town' ? './assets/map_icons/cn_market.webp' : './assets/map_icons/cn_castle.webp';
    if (p.kind === 'town') return './assets/map_icons/jp_market.webp';
    if (p.kind === 'port') return './assets/map_icons/jp_port.webp';
    if (p.kind === 'ninja') return './assets/map_icons/jp_ninja.webp';
    if (p.kind === 'clan' || p.kind === 'demon') return './assets/map_icons/jp_shrine.webp';
    return './assets/map_icons/jp_fort.webp';
  }

  function spawnActors() {
    const D = V8.getData();
    const kunis = D.kuni.filter(k => (land === 'cn' ? k.land === 'cn' : k.land !== 'cn'));
    const kIds = new Set(kunis.map(k => k.i));
    const roads = D.roads.filter(([a, b]) => kIds.has(a) && kIds.has(b));
    actors = [];
    if (!roads.length) return;
    const specs = [
      { kind: 'merchant', ico: '🛒', color: '#e6b84c', count: 4, names: land==='cn'?['洛陽錦商','成都茶隊','建業絲商','南海藥商']:['堺鐵砲商','近江行商','津島米商','博多貿易'] },
      { kind: 'army',     ico: '🚩', color: '#d94a38', count: 4, names: land==='cn'?['曹魏先鋒','東吳水軍','蜀漢巡邊','西涼鐵騎']:['武田赤備','織田巡檢','上杉遠征','北條守備'] },
      { kind: 'ronin',    ico: '🚶', color: '#4c94db', count: 3, names: land==='cn'?['俠客徐庶','遊醫華佗','趙雲']:['劍豪武藏','忍僧半藏','浪人慶次'] },
      { kind: 'yokai',    ico: '👹', color: '#b44de0', count: 3, names: ['野狐妖眾','鴉天狗群','赤鬼巡隊'] },
    ];
    specs.forEach(sp => {
      for (let i = 0; i < sp.count; i++) {
        const rd = roads[Math.floor(Math.random() * roads.length)];
        const ka = V8.kuniById(rd[0]), kb = V8.kuniById(rd[1]);
        if (!ka || !kb) continue;
        const pa = kPos(ka), pb = kPos(kb);
        actors.push({
          id: `act_${sp.kind}_${i}`, kind: sp.kind, ico: sp.ico, name: sp.names[i % sp.names.length],
          color: sp.color, ax: pa[0], ay: pa[1], bx: pb[0], by: pb[1],
          t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1,
          speed: sp.kind === 'army' ? 0.0021 : sp.kind === 'merchant' ? 0.0016 : 0.0013,
          x: pa[0], y: pa[1],
        });
      }
    });
  }

  function stepActors() {
    if (!root || !root.isConnected) return;
    const svg = root.querySelector('#wm-svg');
    if (svg) {
      actors.forEach(a => {
        a.t += a.speed * a.dir;
        if (a.t >= 1) { a.t = 1; a.dir = -1; } else if (a.t <= 0) { a.t = 0; a.dir = 1; }
        a.x = a.ax + (a.bx - a.ax) * a.t;
        a.y = a.ay + (a.by - a.ay) * a.t;
        const el = svg.querySelector(`[data-act="${a.id}"]`);
        if (el) el.setAttribute('transform', `translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`);
      });
    }
    actorRaf = requestAnimationFrame(stepActors);
  }

  function interactActor(a) {
    const S = V8.getState(); V8Audio.click();
    if (a.kind === 'merchant') {
      V8Panels.openModal({
        title: `🛒 街道行商：${a.name}`,
        html: `<p>「客官辛苦！咱們運來廉價軍糧與特產，要現在交易嗎？」</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn btn-gold" id="ac-b">低價買糧 +500 (-150貫)</button><button class="btn btn-indigo" id="ac-m">開啟市集・座</button></div>`,
      });
      document.getElementById('ac-b').onclick = () => { if (S.gold<150) return; S.gold-=150; S.food+=500; V8App.updateHUD(); V8Audio.coin(); V8.toast('購入兵糧+500！'); V8Panels.closeModal(); };
      document.getElementById('ac-m').onclick = () => { V8Panels.closeModal(); V8Town.openSpot({ id: 'market', name: '市集・座', bg: 'merchant', keeper: 'merchant' }); };
    } else if (a.kind === 'army') {
      V8Panels.openModal({
        title: `🚩 行軍部隊：${a.name}`,
        html: `<p>軍旗飄揚的大軍正在官道行軍！</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="ac-f">烈風傳野戰</button>
            <button class="btn btn-gold" id="ac-d">太閣 5DX 單挑</button>
            <button class="btn btn-jade" id="ac-g">致意 (+5名望)</button>
          </div>`,
      });
      document.getElementById('ac-f').onclick = () => { V8Panels.closeModal(); V8War.start({ mode: 'field', title: `遭遇戰：${a.name}` }); };
      document.getElementById('ac-d').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: `叫陣：${a.name}`, enemyIds: [S.land==='cn'?'sk_002':'sg_014'] }); };
      document.getElementById('ac-g').onclick = () => { S.fame+=5; V8.toast('名望+5！'); V8Panels.closeModal(); };
    } else if (a.kind === 'ronin') {
      V8Panels.openModal({
        title: `🚶 雲遊豪傑：${a.name}`,
        html: `<p>「可願切磋武藝，或邀我率部加入您的私兵團？」</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-gold" id="ac-r">募入私兵 (+300兵 / -160貫)</button>
            <button class="btn btn-primary" id="ac-p">太閣 5DX 比武</button>
          </div>`,
      });
      document.getElementById('ac-r').onclick = () => { if (S.gold<160) return; S.gold-=160; S.squad[0].men=Math.min(S.squad[0].maxMen,S.squad[0].men+300); V8.syncTotalTroops(); V8App.updateHUD(); V8Audio.coin(); V8Panels.closeModal(); };
      document.getElementById('ac-p').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: `切磋：${a.name}`, enemyIds: [S.land==='cn'?'sk_004':'sg_016'] }); };
    } else {
      V8Duel.start({ mode: 'yokai', title: `街道討伐：${a.name}`, enemyIds: ['yk_bone','yk_shuten'], rewardGold: 420 });
    }
  }

  function shortestPath(fromId, toId) {
    const D = V8.getData(), adj = {};
    D.roads.forEach(([a, b, rn, c]) => {
      (adj[a]=adj[a]||[]).push({to:b,cost:c,sea:/海|航|渡/.test(rn)});
      (adj[b]=adj[b]||[]).push({to:a,cost:c,sea:/海|航|渡/.test(rn)});
    });
    const dist = {[fromId]:0}, prev = {}, seen = new Set(), q = [fromId];
    while (q.length) {
      q.sort((a,b)=>(dist[a]??1e9)-(dist[b]??1e9));
      const u = q.shift(); if (u===toId) break; if (seen.has(u)) continue; seen.add(u);
      (adj[u]||[]).forEach(e=>{ const nd=dist[u]+e.cost; if(nd<(dist[e.to]??1e9)){dist[e.to]=nd;prev[e.to]={id:u,sea:e.sea,cost:e.cost};q.push(e.to);} });
    }
    const hm = Math.max(0.55, 1 - ((V8.getState().horseLv||1)-1)*0.2);
    if (dist[toId]==null) return {days:Math.max(2,Math.round(5*hm)),seaCost:0,path:[fromId,toId],sea:false};
    let seaCost=0, sea=false, path=[toId], cur=toId;
    while (prev[cur]) { if(prev[cur].sea){sea=true;seaCost+=prev[cur].cost*40;} cur=prev[cur].id; path.unshift(cur); }
    return {days:Math.max(2,Math.round(dist[toId]*2*hm)),seaCost,path,sea};
  }

  function applyVB() {
    const svg = root?.querySelector('#wm-svg'); if (!svg) return;
    const ms = mapSize();
    vb.w = Math.max(420, Math.min(ms.w, vb.w)); vb.h = Math.max(260, Math.min(ms.h, vb.h));
    vb.x = Math.max(-80, Math.min(ms.w - vb.w + 80, vb.x)); vb.y = Math.max(-60, Math.min(ms.h - vb.h + 60, vb.y));
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  }
  function zoom(f) {
    const ms = mapSize(), px = vb.x + vb.w/2, py = vb.y + vb.h/2;
    const nw = Math.max(420, Math.min(ms.w, vb.w*f)), nh = Math.max(260, Math.min(ms.h, vb.h*f));
    vb.x = px - (px-vb.x)*(nw/vb.w); vb.y = py - (py-vb.y)*(nh/vb.h); vb.w = nw; vb.h = nh; applyVB();
  }
  function setPreset(mode) {
    if (mode === 'owari') { land = 'jp'; vb = { x: 850, y: 470, w: 680, h: 382 }; }
    else if (mode === 'kinki') { land = 'jp'; vb = { x: 760, y: 440, w: 640, h: 360 }; }
    else if (mode === 'jp') { land = 'jp'; vb = { x: 0, y: 0, w: 2048, h: 1152 }; }
    else if (mode === 'cn') { land = 'cn'; vb = { x: 0, y: 0, w: 2048, h: 1536 }; }
    spawnActors(); render();
  }

  function freeWalkTo(tx, ty) {
    if (marching) return;
    marching = true;
    const pos = freePos[land], sx = pos.x, sy = pos.y;
    const days = Math.max(1, Math.round(Math.hypot(tx-sx, ty-sy) / 110));
    let t = 0; const mk = root?.querySelector('#wm-hero-free');
    const step = () => {
      t += 0.065; const p = Math.min(1, t);
      pos.x = sx + (tx-sx)*p; pos.y = sy + (ty-sy)*p;
      if (mk) mk.setAttribute('transform', `translate(${pos.x},${pos.y})`);
      if (p < 1) requestAnimationFrame(step);
      else { marching = false; V8.advanceDays(days); V8.toast(`🐎 抵達（${days}天）`); V8App.updateHUD(); }
    };
    requestAnimationFrame(step);
  }

  function showPoiDrawer(p) {
    selectedPoi = p; selectedId = null;
    const dr = root?.querySelector('#wm-drawer'); if (!dr) return;
    if (!p) { dr.classList.add('hidden'); return; }
    const S = V8.getState(), isDemon = p.kind === 'demon', isClan = p.kind === 'clan';
    dr.innerHTML = `<div style="display:flex;justify-content:space-between;"><h3>${isDemon?'👹 ':isClan?'⛩️ ':'🏮 '}${p.name}</h3><button class="btn btn-sm" id="wm-dr-close">✕</button></div>
      <p style="margin:6px 0;font-size:0.82rem;color:#ebd8b8;">${p.spec}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${isDemon?`<button class="btn btn-primary btn-sm" id="poi-d">⚔️ 太閣PK討伐</button><button class="btn btn-indigo btn-sm" id="poi-w">🚩 烈風傳攻城</button>`:isClan?`<button class="btn btn-gold btn-sm" id="poi-c">⛩️ 進入本營</button>`:`<button class="btn btn-gold btn-sm" id="poi-e">🏮 進入町市集</button>`}
      </div>`;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => showPoiDrawer(null);
    dr.querySelector('#poi-d')?.addEventListener('click', () => V8Duel.start({ mode: 'castle', castleId: p.id, title: `妖魔討伐・${p.name}`, enemyIds: [p.boss||'yk_kyubi'], rewardGold: p.reward||900 }));
    dr.querySelector('#poi-w')?.addEventListener('click', () => V8War.start({ mode: 'siege', title: `${p.name} 攻城戰`, isYokaiWar: true }));
    dr.querySelector('#poi-c')?.addEventListener('click', () => { if (p.kuniId!=null) S.kuniId=p.kuniId; V8App.go('kouki'); });
    dr.querySelector('#poi-e')?.addEventListener('click', () => { if (p.kuniId!=null) { S.kuniId=p.kuniId; S.land=p.land; } V8App.go('town'); });
  }

  function showDrawer(k) {
    selectedId = k ? k.i : null; selectedPoi = null;
    const dr = root?.querySelector('#wm-drawer'); if (!dr) return;
    if (!k) { previewPath = []; dr.classList.add('hidden'); return; }
    const S = V8.getState(), ks = S.kuniState[k.i], isHere = S.kuniId === k.i, isMine = ks.owner === 'player';
    const rt = shortestPath(S.kuniId, k.i); previewPath = isHere ? [] : rt.path;
    const [tx, ty] = kPos(k);
    const hasSea = /海|港|川|水|湖/.test(k.ter||'') || rt.sea || [3,4,5,6,7,10,55,59,60,61,62].includes(k.i);
    dr.innerHTML = `<div style="display:flex;justify-content:space-between;"><h3>${isMine?'★ ':'🏯 '}${k.n}・${k.castle}</h3><button class="btn btn-sm" id="wm-dr-close">✕</button></div>
      <div class="map-stats-mini"><div><small>農</small><b>${ks.agri}</b></div><div><small>商</small><b>${ks.comm}</b></div><div><small>治</small><b>${ks.order}</b></div><div><small>兵</small><b>${ks.troops}</b></div></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${isHere?`<button class="btn btn-gold btn-sm" id="wm-go-town">進入城下町</button>`:`<button class="btn btn-gold btn-sm" id="wm-travel">🐎 移動 (${rt.days}天)</button>`}
        ${!isMine?`<button class="btn btn-primary btn-sm" id="wm-siege">烈風傳攻城</button><button class="btn btn-indigo btn-sm" id="wm-field">野戰</button>${hasSea?`<button class="btn btn-indigo btn-sm" id="wm-sea">海戰</button>`:''}`:`<button class="btn btn-jade btn-sm" id="wm-dev">開發(-200)</button>`}
      </div>`;
    dr.classList.remove('hidden');
    dr.querySelector('#wm-dr-close').onclick = () => { showDrawer(null); render(); };
    dr.querySelector('#wm-go-town')?.addEventListener('click', () => V8App.go('town'));
    dr.querySelector('#wm-travel')?.addEventListener('click', () => {
      if (rt.seaCost && S.gold<rt.seaCost) { V8.toast(`船費不足(${rt.seaCost})`); return; }
      S.gold -= rt.seaCost; freeWalkTo(tx, ty); S.kuniId = k.i; S.land = k.land||'jp'; previewPath = []; setTimeout(render, 650);
    });
    dr.querySelector('#wm-siege')?.addEventListener('click', () => V8War.start({ mode: 'siege', kuniId: k.i, title: `${k.n}・${k.castle} 攻城戰` }));
    dr.querySelector('#wm-field')?.addEventListener('click', () => V8War.start({ mode: 'field', kuniId: k.i, title: `${k.n} 野戰合戰` }));
    dr.querySelector('#wm-sea')?.addEventListener('click', () => V8War.start({ mode: 'sea', kuniId: k.i, title: `${k.n} 水軍海戰` }));
    dr.querySelector('#wm-dev')?.addEventListener('click', () => { if(S.gold<200)return; S.gold-=200; ks.agri=Math.min(100,ks.agri+8); ks.comm=Math.min(100,ks.comm+8); V8App.updateHUD(); showDrawer(k); });
  }

  function render() {
    if (!root) return;
    cancelAnimationFrame(actorRaf);
    const D = V8.getData(), S = V8.getState(), ms = mapSize();
    const img = land === 'cn' ? './assets/worldmap_cn.webp' : './assets/jp_map_epic.webp';
    const kunis = D.kuni.filter(k => (land === 'cn' ? k.land === 'cn' : k.land !== 'cn'));
    const kSet = new Set(kunis.map(k => k.i));
    const fp = freePos[land];

    const roadsSvg = D.roads.filter(([a,b])=>kSet.has(a)&&kSet.has(b)).map(([a,b,rn])=>{
      const [ax,ay] = kPos(V8.kuniById(a)), [bx,by] = kPos(V8.kuniById(b));
      const isSea = /海|航|渡/.test(rn);
      return `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${isSea?'#8ce0ff':'rgba(255,232,175,0.7)'}" stroke-width="${isSea?2.8:3.2}" stroke-dasharray="${isSea?'9 7':'none'}" opacity="0.65"/>`;
    }).join('');

    let routeSvg = '';
    if (previewPath.length >= 2) {
      routeSvg = `<polyline points="${previewPath.map(id=>V8.kuniById(id)).filter(Boolean).map(k=>kPos(k).join(',')).join(' ')}" fill="none" stroke="#ffdf5d" stroke-width="6.5" stroke-dasharray="12 7"><animate attributeName="stroke-dashoffset" values="0;-38" dur="1.1s" repeatCount="indefinite"/></polyline>`;
    }

    const showCastles = layer === 'all' || layer === 'castle';
    const nodesSvg = showCastles ? kunis.map(k => {
      const [x, y] = kPos(k), isMine = S.kuniState[k.i]?.owner === 'player';
      const ico = iconForKuni(k), sz = isMine ? 58 : 48;
      return `<g class="wm-node" data-id="${k.i}" transform="translate(${x},${y})" style="cursor:pointer;">
        <image href="${ico}" x="${-sz/2}" y="${-sz*0.72}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid meet"/>
        <rect x="-25" y="10" width="50" height="16" rx="4" fill="rgba(248,238,216,0.92)" stroke="${isMine?'#c98c1e':'#4a3826'}" stroke-width="1.4"/>
        <text y="22" text-anchor="middle" font-size="11" font-weight="900" fill="#23180f">${isMine?'★':''}${k.n}</text>
      </g>`;
    }).join('') : '';

    const pois = (D.pois || []).filter(p => p.land === land && (
      layer === 'all' ? (p.kind === 'demon' || vb.w < 1000) :
      (layer === 'town' && p.kind === 'town') || (layer === 'special' && (p.kind==='port'||p.kind==='ninja')) ||
      (layer === 'clan' && p.kind === 'clan') || (layer === 'demon' && p.kind === 'demon')
    ));
    const poisSvg = pois.map(p => {
      const [x, y] = pPos(p), isDemon = p.kind === 'demon', sz = isDemon ? 46 : 42;
      return `<g class="wm-poi" data-poi="${p.id}" transform="translate(${x},${y})" style="cursor:pointer;">
        ${isDemon?`<circle r="24" fill="rgba(160,20,180,0.28)" stroke="#ff9cf0" stroke-width="2" stroke-dasharray="4 3"/>`:''}
        <image href="${iconForPoi(p)}" x="${-sz/2}" y="${-sz*0.7}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid meet"/>
        <rect x="-32" y="10" width="64" height="15" rx="4" fill="${isDemon?'rgba(58,16,68,0.92)':'rgba(32,22,14,0.88)'}" stroke="${isDemon?'#f2a2ff':'#d4a64a'}" stroke-width="1.2"/>
        <text y="21" text-anchor="middle" font-size="10.2" font-weight="800" fill="${isDemon?'#ffdfff':'#fff2c6'}">${isDemon?'鬼·':''}${p.name}</text>
      </g>`;
    }).join('');

    const actorsSvg = actors.map(a => `
      <g class="wm-act" data-act="${a.id}" transform="translate(${a.x},${a.y})" style="cursor:pointer;">
        <circle r="11" fill="${a.color}" stroke="#fff" stroke-width="1.8"/>
        <text y="4" text-anchor="middle" font-size="11">${a.ico}</text>
        <text y="-14" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff6d6" stroke="#18100a" stroke-width="2.8" paint-order="stroke">${a.name}</text>
      </g>`).join('');

    const ticker = actors.slice(0, 3).map(a => `${a.ico}${a.name}行進中`).join(' ｜ ');

    root.innerHTML = `
      <div class="map-toolbar">
        <button class="btn btn-sm ${land==='jp'?'btn-gold':''}" id="wm-jp">日本全國</button>
        <button class="btn btn-sm ${land==='cn'?'btn-gold':''}" id="wm-cn">中原九州</button>
        <button class="btn btn-sm" id="wm-owari">尾張</button>
        <button class="btn btn-sm" id="wm-kinki">近畿</button>
        <button class="btn btn-sm" id="wm-zin">＋</button>
        <button class="btn btn-sm" id="wm-zout">－</button>
        <button class="btn btn-sm btn-indigo" id="wm-sail">⛵ 渡海</button>
        ${[['all','全圖'],['castle','🏯城'],['town','🏮市集'],['special','⚓港/忍'],['clan','⛩️七家'],['demon','👹妖魔']].map(([k,l])=>`<button class="btn btn-sm ${layer===k?'btn-primary':''}" data-ly="${k}">${l}</button>`).join('')}
        <span class="badge" style="margin-left:auto;">${ticker}</span>
      </div>
      <div class="map-stage" id="wm-stage">
        <svg id="wm-svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet">
          <image href="${img}" x="0" y="0" width="${ms.w}" height="${ms.h}" preserveAspectRatio="none"/>
          ${roadsSvg}${routeSvg}${nodesSvg}${poisSvg}${actorsSvg}
          <g id="wm-hero-free" transform="translate(${fp.x},${fp.y})">
            <circle r="14" fill="#f0ca72" stroke="#8f2318" stroke-width="2.6"/>
            <text y="5" text-anchor="middle" font-size="13">🐎</text>
            <text y="-18" text-anchor="middle" font-size="11" font-weight="900" fill="#fff2a8" stroke="#241206" stroke-width="3" paint-order="stroke">${S.heroName}</text>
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
    root.querySelectorAll('.wm-poi').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); showPoiDrawer((D.pois||[]).find(p=>p.id===el.dataset.poi)); }));
    root.querySelectorAll('.wm-act').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); const a = actors.find(x=>x.id===el.dataset.act); if (a) interactActor(a); }));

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
        if (ctm) { const sp = pt.matrixTransform(ctm.inverse()); if (sp.x>=0 && sp.x<=ms.w && sp.y>=0 && sp.y<=ms.h) freeWalkTo(sp.x, sp.y); }
      }
    });
    stepActors();
  }

  return {
    mount: el => {
      root = el;
      const S = V8.getState();
      land = S?.land === 'cn' ? 'cn' : 'jp';
      vb = land === 'jp' ? { x: 0, y: 0, w: 2048, h: 1152 } : { x: 0, y: 0, w: 2048, h: 1536 };
      spawnActors(); render();
    },
    render, setPreset, showDrawer,
  };
})();
