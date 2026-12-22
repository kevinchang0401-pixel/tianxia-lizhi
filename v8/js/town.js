// Taiko Risshiden 5 DX isometric Town & Market Panorama (default!) + optional Scrolling Street view
window.V8Town = (() => {
  let root = null;
  let raf = 0;
  let viewMode = 'panorama'; // 'panorama' (Taiko 5DX 町俯瞰全景) | 'street' (長街散策)
  const hero = { x: 320, tx: 320, face: 1, moving: false, frame: 0, el: null, cb: null };
  let npcs = [];
  const WORLD_H_REF = 1080;
  const WORLD_W_REF = 3840;

  // Taiko 5DX Panorama Hotspots calibrated precisely to assets/taiko_town_market.webp!
  const HOTSPOTS = [
    { id: 'council',  name: '城・評定間', sub: '出陣・主命',     x: 52, y: 19, icon: '🏯', bg: 'council',  keeper: 'council' },
    { id: 'barracks', name: '私兵兵營',   sub: '募兵・操練',     x: 22, y: 24, icon: '🛡️', bg: 'dojo',     keeper: 'council' },
    { id: 'dojo',     name: '武藝道場',   sub: '修行・單挑',     x: 82, y: 22, icon: '⚔️', bg: 'dojo',     keeper: 'dojo' },
    { id: 'shrine',   name: '降鬼寺社',   sub: '交神・妖魔城',   x: 89, y: 44, icon: '⛩️', bg: 'shrine',   keeper: 'shrine' },
    { id: 'tavern',   name: '酒場・宿屋', sub: '情報・募浪人',   x: 13, y: 45, icon: '🍶', bg: 'tavern',   keeper: 'tavern' },
    { id: 'smithy',   name: '鍛冶屋',     sub: '鍛刀・特注神兵', x: 26, y: 46, icon: '🔨', bg: 'smithy',   keeper: 'smithy' },
    { id: 'market',   name: '市集・座',   sub: '10種特產買賣',   x: 47, y: 69, icon: '🏮', bg: 'merchant', keeper: 'merchant', primary: true },
    { id: 'stable',   name: '馬屋・米屋', sub: '買名馬・買軍糧', x: 71, y: 61, icon: '🐎', bg: 'merchant', keeper: 'merchant' },
    { id: 'teahouse', name: '茶室・名園', sub: '茶會・結緣',     x: 91, y: 74, icon: '🍵', bg: 'teahouse', keeper: 'teahouse' },
    { id: 'port',     name: '港口碼頭',   sub: '遣明・水軍砦',   x: 18, y: 80, icon: '⚓', bg: 'port',     keeper: 'port' },
    { id: 'academy',  name: '學問所',     sub: '革新9大技術',    x: 68, y: 43, icon: '📜', bg: 'academy',  keeper: 'academy' },
  ];

  // Street doors for optional long-street walk mode
  const SHOPS = [
    { id: 'tavern', name: '酒場', x: 265 }, { id: 'dojo', name: '道場', x: 672 },
    { id: 'academy', name: '學問所', x: 1088 }, { id: 'teahouse', name: '茶室', x: 1516 },
    { id: 'smithy', name: '鍛冶屋', x: 1958 }, { id: 'market', name: '市集・座', x: 2350 },
    { id: 'barracks', name: '私兵營', x: 2726 }, { id: 'shrine', name: '寺社', x: 3160 },
    { id: 'council', name: '評定間', x: 3590 },
  ];

  function render() {
    if (!root) return;
    cancelAnimationFrame(raf);
    const S = V8.getState();
    const k = V8.kuniById(S.kuniId) || { n: '尾張', castle: '清洲城', land: 'jp' };
    const modeLbl = S.serviceMode === 'private' ? '🏴 私兵團自由身' : '🏯 大名家臣';

    root.innerHTML = `
      <div class="town-toolbar">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <b style="color:var(--gold-bright);font-size:0.96rem;">🏮 ${k.n}・${k.castle}</b>
          <span class="badge">${V8.season()}・${V8.tod()}</span>
          <span class="badge blue">${modeLbl}</span>
          ${V8.isRedFire() ? `<span class="badge red">🔥 赤火狂潮</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm ${viewMode==='panorama'?'btn-gold':''}" id="tw-m-pano">太閣町全景</button>
          <button class="btn btn-sm ${viewMode==='street'?'btn-gold':''}" id="tw-m-st">長街散策</button>
          <button class="btn btn-sm" id="tw-rest">休養</button>
          <button class="btn btn-sm btn-primary" id="tw-to-map">大地圖</button>
        </div>
      </div>
      <div id="tw-canvas" style="flex:1 1 auto;position:relative;overflow:hidden;"></div>
      <div class="town-quick" id="tw-quick"></div>
    `;

    const quick = root.querySelector('#tw-quick');
    HOTSPOTS.forEach(h => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm' + (h.primary ? ' btn-gold' : '');
      b.textContent = `${h.icon} ${h.name}`;
      b.onclick = () => { V8Audio.click(); openSpot(h); };
      quick.appendChild(b);
    });

    root.querySelector('#tw-m-pano').onclick = () => { viewMode = 'panorama'; V8Audio.click(); render(); };
    root.querySelector('#tw-m-st').onclick = () => { viewMode = 'street'; V8Audio.click(); render(); };
    root.querySelector('#tw-rest').onclick = () => {
      V8.advanceDays(10); S.health = Math.min(100, S.health + 15);
      V8.toast('於宿屋歇息 10 天，健康度 +15！'); V8Audio.heal(); render();
    };
    root.querySelector('#tw-to-map').onclick = () => { V8Audio.click(); V8App.go('map'); };

    const canvas = root.querySelector('#tw-canvas');
    if (viewMode === 'panorama') renderPanorama(canvas);
    else renderStreet(canvas);
  }

  function renderPanorama(canvas) {
    const S = V8.getState();
    const s = V8.season();
    const pCol = s === '春' ? '#ffc6d6' : s === '秋' ? '#e86f2c' : s === '冬' ? '#f5f8ff' : '#ffe875';
    const particles = Array.from({ length: 16 }, () =>
      `<i class="t-pt" style="left:${Math.random()*100}%;width:7px;height:7px;background:${pCol};animation-duration:${7+Math.random()*7}s;animation-delay:${-Math.random()*7}s;opacity:0.75"></i>`
    ).join('');

    canvas.innerHTML = `
      <div class="taiko-pano-wrap">
        <div class="taiko-pano">
          <img src="./assets/taiko_town_market.webp" alt="太閣城下町與市集全景" class="taiko-pano-img" />
          <div class="town-particles">${particles}</div>
          ${HOTSPOTS.map(h => `
            <button class="pano-pin ${h.primary ? 'primary' : ''}" data-spot="${h.id}" style="left:${h.x}%;top:${h.y}%;">
              <span class="pp-ico">${h.icon}</span>
              <span class="pp-tx"><b>${h.name}</b><small>${h.sub}</small></span>
            </button>`).join('')}
        </div>
      </div>
    `;
    canvas.querySelectorAll('[data-spot]').forEach(el => {
      el.onclick = () => {
        V8Audio.click();
        openSpot(HOTSPOTS.find(x => x.id === el.dataset.spot));
      };
    });
  }

  function renderStreet(canvas) {
    const night = V8.tod() === '夜';
    canvas.innerHTML = `
      <div class="town-vp" id="tw-vp" style="height:100%;">
        <div class="town-world" id="tw-world" style="background-image:url('../assets/art2/town/${night ? 'town_night_long' : 'town_day_long'}.webp')">
          <div id="tw-signs"></div>
          <div id="tw-figs"></div>
        </div>
      </div>`;
    const vp = canvas.querySelector('#tw-vp');
    const world = canvas.querySelector('#tw-world');
    requestAnimationFrame(() => {
      const h = Math.max(360, vp.clientHeight);
      const scale = h / WORLD_H_REF;
      const w = Math.round(WORLD_W_REF * scale);
      world.style.width = w + 'px';
      world.style.height = h + 'px';
      const signs = canvas.querySelector('#tw-signs');
      const figs = canvas.querySelector('#tw-figs');
      SHOPS.forEach(sh => {
        const sg = document.createElement('div');
        sg.className = 'tw-sign';
        sg.style.left = (sh.x * scale) + 'px';
        sg.style.top = Math.max(24, 520 * scale) + 'px';
        sg.innerHTML = sh.name;
        sg.onclick = ev => { ev.stopPropagation(); openSpot(HOTSPOTS.find(x => x.id === sh.id) || HOTSPOTS[0]); };
        signs.appendChild(sg);
      });
      const roadY = 955 * scale;
      const figH = Math.max(66, Math.round(145 * scale));
      const figW = Math.round(figH * 0.78);
      npcs = ['npc_farmer', 'npc_merchant', 'npc_miko', 'npc_ronin'].map((spr, i) => {
        const x = (450 + i * 760) * scale;
        const el = makeFig(spr, ['農夫','商人','巫女','浪人'][i], figW, figH, x, roadY);
        figs.appendChild(el);
        return { el, x, dir: i % 2 ? 1 : -1, speed: 0.4, minX: 90, maxX: w - 90, frame: 0 };
      });
      hero.x = 900 * scale; hero.tx = hero.x;
      const hEl = makeFig('hero_male', V8.getState().heroName, figW + 6, figH + 8, hero.x, roadY + 4);
      hEl.classList.add('hero');
      figs.appendChild(hEl); hero.el = hEl;
      vp.scrollLeft = Math.max(0, hero.x - vp.clientWidth * 0.45);
      loop();
    });
    world.addEventListener('click', e => {
      if (e.target.closest('.tw-sign,.tw-fig')) return;
      hero.tx = e.clientX - world.getBoundingClientRect().left;
    });
  }

  function makeFig(spr, name, w, h, x, bottomY) {
    const d = document.createElement('div');
    d.className = 'tw-fig';
    d.style.cssText = `width:${w}px;height:${h}px;left:${x - w/2}px;top:${bottomY - h}px;`;
    d.innerHTML = `<span class="nm">${name}</span><i class="spr" style="background-image:url('../assets/art2/town/sprites/${spr}.webp')"></i>`;
    return d;
  }

  function openSpot(sh) {
    if (!sh) return;
    const S = V8.getState();
    const k = V8.kuniById(S.kuniId);
    const suf = k?.land === 'cn' ? 'cn' : 'jp';
    const bg = `../assets/art2/bg/bg_${sh.bg || 'merchant'}_${suf}.webp`;
    const kp = `../assets/art2/keeper/keeper_${sh.keeper || 'merchant'}_${suf}.webp`;

    if (sh.id === 'council') { V8App.go('council'); return; }
    if (sh.id === 'shrine') { V8App.go('kouki'); return; }
    if (sh.id === 'academy') { V8App.go('tech'); return; }
    if (sh.id === 'barracks') { V8App.go('council'); return; }

    if (sh.id === 'port') {
      V8Panels.openModal({
        title: '港口碼頭・水軍砦與遣明航路',
        banner: { bg, kp, say: '「海上風急浪高，備妥安宅船或樓船即可遠航中原與海戰掃蕩！」' },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>⛵ 搭乘遣明船渡海（日本 ↔ 中原）</b><small>船費 240 貫・費時 14 天</small></div>
            <button class="btn btn-gold btn-sm" id="pt-sail">出航</button></div>
          <div class="row-item"><div class="row-item-info"><b>⚓ 近海水軍海戰（掠奪軍資金）</b><small>實戰測試風向、順風火船與鐵甲船！</small></div>
            <button class="btn btn-indigo btn-sm" id="pt-sea">海戰</button></div>
        </div>`,
      });
      document.getElementById('pt-sail').onclick = () => {
        if (S.gold < 240) { V8.toast('船費不足！'); return; }
        S.gold -= 240; S.land = S.land === 'cn' ? 'jp' : 'cn'; S.kuniId = S.land === 'cn' ? 60 : 7;
        V8.advanceDays(14); V8Panels.closeModal(); V8App.go('map');
      };
      document.getElementById('pt-sea').onclick = () => { V8Panels.closeModal(); V8War.start({ mode: 'sea', title: '港口外海・水軍合戰' }); };
      return;
    }

    if (sh.id === 'market') {
      const D = V8.getData();
      const rows = D.tradeGoods.map(g => {
        const pr = S.prices[g.id] || g.base;
        const owned = S.cargo[g.id] || 0;
        const trend = pr < g.base * 0.9 ? '<span class="badge green">▼低價搶進</span>' : pr > g.base * 1.15 ? '<span class="badge red">▲高價拋售</span>' : '<span class="badge">—平盤</span>';
        return `<div class="row-item">
          <div class="row-item-info"><b>${g.name} ${trend}</b><small>現價 <b>${pr}</b> 貫（基準 ${g.base}）｜庫存 ${owned}｜產地 ${g.origin}</small></div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="btn btn-gold btn-sm" data-b1="${g.id}">買1</button>
            <button class="btn btn-gold btn-sm" data-b5="${g.id}">買5</button>
            <button class="btn btn-indigo btn-sm" data-sall="${g.id}" ${owned<=0?'disabled':''}>全賣</button>
          </div>
        </div>`;
      }).join('');
      V8Panels.openModal({
        title: `🏮 ${k?.n || '尾張'}市集・座（太閣 5DX 商戰）`,
        banner: { bg, kp, say: `「歡迎光臨市集！持有 ${S.gold} 貫、兵糧 ${S.food}。低買高賣賺足私兵軍餉吧！」` },
        html: `<div class="row-list">${rows}</div>`,
      });
      document.querySelectorAll('[data-b1]').forEach(b => b.onclick = () => {
        const g = b.dataset.b1, pr = S.prices[g] || 80;
        if (S.gold < pr) { V8.toast('貫高不足！'); return; }
        S.gold -= pr; S.cargo[g] = (S.cargo[g] || 0) + 1; V8Audio.coin(); openSpot(sh);
      });
      document.querySelectorAll('[data-b5]').forEach(b => b.onclick = () => {
        const g = b.dataset.b5, pr = (S.prices[g] || 80) * 5;
        if (S.gold < pr) { V8.toast(`買 5 件需要 ${pr} 貫！`); return; }
        S.gold -= pr; S.cargo[g] = (S.cargo[g] || 0) + 5; V8Audio.coin(); openSpot(sh);
      });
      document.querySelectorAll('[data-sall]').forEach(b => b.onclick = () => {
        const g = b.dataset.sall, n = S.cargo[g] || 0, gain = n * (S.prices[g] || 80);
        if (!n) return;
        S.cargo[g] = 0; S.gold += gain; V8.addMerit(Math.min(30, n * 3));
        V8.toast(`售出 ${n} 件，進帳 ${gain} 貫！`); V8Audio.coin(); openSpot(sh);
      });
      return;
    }

    if (sh.id === 'stable') {
      const hLvl = S.horseLv || 1;
      const hNames = ['', '步行行軍', '國產良馬（行軍-20%天）', '名馬松風／赤兔（行軍-40%天）'];
      V8Panels.openModal({
        title: '馬屋・米屋（座騎與軍糧）',
        banner: { bg, kp, say: `「目前座騎：【${hNames[hLvl]}】。良馬可加速大地圖移動！」` },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>購入軍糧 +800 份</b><small>私兵團每月消耗糧食必備（-260貫）</small></div>
            <button class="btn btn-jade btn-sm" id="st-food">購買</button></div>
          <div class="row-item"><div class="row-item-info"><b>購入國馬 Lv.2</b><small>大地圖移動天數 -20%（-600貫）</small></div>
            <button class="btn btn-gold btn-sm" id="st-h2" ${hLvl>=2?'disabled':''}>${hLvl>=2?'已擁有':'購買'}</button></div>
          <div class="row-item"><div class="row-item-info"><b>購入傳奇名馬 Lv.3</b><small>大地圖移動天數 -40%（-1400貫）</small></div>
            <button class="btn btn-gold btn-sm" id="st-h3" ${hLvl>=3?'disabled':''}>${hLvl>=3?'已擁有':'購買'}</button></div>
        </div>`,
      });
      document.getElementById('st-food').onclick = () => { if (S.gold < 260) { V8.toast('貫高不足'); return; } S.gold -= 260; S.food += 800; V8.toast('購入兵糧 +800！'); V8Audio.coin(); openSpot(sh); };
      document.getElementById('st-h2').onclick = () => { if (S.gold < 600) { V8.toast('貫高不足'); return; } S.gold -= 600; S.horseLv = 2; V8.toast('🐎 獲得國馬！行軍速度提升 20%'); V8Audio.fanfare(); openSpot(sh); };
      document.getElementById('st-h3').onclick = () => { if (S.gold < 1400) { V8.toast('貫高不足'); return; } S.gold -= 1400; S.horseLv = 3; V8.toast('🐎 獲得名馬！行軍速度提升 40%'); V8Audio.fanfare(); openSpot(sh); };
      return;
    }

    if (sh.id === 'dojo') {
      V8Panels.openModal({
        title: '武藝道場・修行與太閣個人戰',
        banner: { bg, kp, say: '「磨礪劍技、單挑名將，亦可帶同私兵幹部參加三對三武道大會！」' },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>苦練武藝（10天 / -100貫）</b><small>武力+3、功勳+20</small></div><button class="btn btn-gold btn-sm" id="dj-tr">修行</button></div>
          <div class="row-item"><div class="row-item-info"><b>1v1 單挑決鬥</b><small>太閣五系相剋＋MP4 奧義影片</small></div><button class="btn btn-primary btn-sm" id="dj-1">開打</button></div>
          <div class="row-item"><div class="row-item-info"><b>諸國武道大會 3v3</b><small>勝者獎金 700 貫・功勳+85</small></div><button class="btn btn-primary btn-sm" id="dj-3">出戰</button></div>
        </div>`,
      });
      document.getElementById('dj-tr').onclick = () => { if (S.gold < 100) return; S.gold -= 100; S.stats.pw = Math.min(100, S.stats.pw + 3); V8.addMerit(20); V8.advanceDays(10); V8.toast('武力+3'); V8Panels.closeModal(); };
      document.getElementById('dj-1').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: '道場單挑', enemyIds: [S.land==='cn'?'sk_002':'sg_014'] }); };
      document.getElementById('dj-3').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'tourney', title: '武道大會 3v3', enemyIds: S.land==='cn'?['sk_005','sk_013','sk_016']:['sg_014','sg_016','sg_018'], rewardGold: 700 }); };
      return;
    }

    if (sh.id === 'smithy') {
      const hl = S.heirloom;
      V8Panels.openModal({
        title: '鍛冶屋・降鬼特注神兵',
        banner: { bg, kp, say: '「每討伐 5 隻強敵自動進化！也可耗費貫高與靈點淬火。」' },
        html: `<div class="panel-card" style="margin-bottom:10px;"><h3>⚔️ ${hl.name} (Lv.${hl.tier})</h3>
          <p style="margin:4px 0;">攻 +${hl.atk}｜對妖 +${hl.antiYokai}%｜討伐數 ${hl.kills}</p>
          <p style="margin:4px 0;">${hl.traits.map(t=>`<span class="badge">${t}</span>`).join('')}</p></div>
          <button class="btn btn-gold" id="sm-up">淬火強化 (-350貫 / -80靈點)</button>`,
      });
      document.getElementById('sm-up').onclick = () => {
        if (S.gold < 350 || S.spirit < 80) { V8.toast('需要 350 貫與 80 靈點'); return; }
        S.gold -= 350; S.spirit -= 80; hl.atk += 8; hl.antiYokai += 7; V8Audio.slash(); V8.toast('神兵強化成功！'); openSpot(sh);
      };
      return;
    }

    if (sh.id === 'tavern') {
      const recruits = V8.getData().characters.filter(c => c.portrait && !c.id.startsWith('yk_')).slice(0, 6);
      V8Panels.openModal({
        title: '酒場・宿屋（情報・招募浪人私兵）',
        banner: { bg, kp, say: '「想壯大私兵團，就多認識豪傑與招募各地浪人吧！」' },
        html: `<div class="row-list">${recruits.map(c => `
          <div class="row-item"><img class="thumb" src="${V8.portraitOf(c)}"/>
            <div class="row-item-info"><b>${c.name} <span class="badge">${c.world}</span></b><small>統${c.stats.ld} 武${c.stats.pw}｜好感 ${S.affinity[c.id]||0}</small></div>
            <button class="btn btn-gold btn-sm" data-rec="${c.id}">敬酒 (-120貫)</button>
          </div>`).join('')}</div>`,
      });
      document.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => {
        if (S.gold < 120) return;
        const cid = b.dataset.rec; S.gold -= 120;
        S.affinity[cid] = Math.min(100, (S.affinity[cid] || 15) + 20);
        if (!S.party.includes(cid) && S.party.length < 4) S.party.push(cid);
        V8Audio.coin(); V8.toast(`與 ${V8.charById(cid).name} 好感提升！`); openSpot(sh);
      });
      return;
    }

    if (sh.id === 'teahouse') {
      const ids = Object.keys(S.affinity).slice(0, 6);
      V8Panels.openModal({
        title: '茶室・名園（結緣茶會）',
        banner: { bg, kp, say: '「清茶淡香，最宜談論天下大勢與增進羈絆。」' },
        html: `<div class="row-list">${ids.map(id => {
          const c = V8.charById(id); if (!c) return '';
          return `<div class="row-item"><img class="thumb" src="${V8.portraitOf(c)}"/>
            <div class="row-item-info"><b>${c.name}</b><small>好感 ${S.affinity[id]}/100</small></div>
            <button class="btn btn-gold btn-sm" data-tea="${id}">茶會 (-100貫)</button></div>`;
        }).join('')}</div>`,
      });
      document.querySelectorAll('[data-tea]').forEach(b => b.onclick = () => {
        if (S.gold < 100) return;
        const id = b.dataset.tea; S.gold -= 100; S.affinity[id] = Math.min(100, (S.affinity[id]||0)+18);
        V8.advanceDays(5); V8Audio.heal(); V8.toast('茶會圓滿，好感+18！'); openSpot(sh);
      });
    }
  }

  function loop() {
    if (!root || !root.isConnected || viewMode !== 'street') return;
    if (hero.el) {
      const dx = hero.tx - hero.x;
      if (Math.abs(dx) > 4) { hero.x += Math.sign(dx) * Math.min(Math.abs(dx), 6.2); hero.face = dx >= 0 ? 1 : -1; hero.frame += 0.22; hero.moving = true; }
      else hero.moving = false;
      const w = hero.el.clientWidth || 72;
      hero.el.style.left = (hero.x - w / 2) + 'px';
      const sp = hero.el.querySelector('.spr');
      if (sp) { sp.style.transform = `scaleX(${hero.face})`; sp.style.backgroundPosition = `${hero.moving ? (1 + (Math.floor(hero.frame) % 4)) * 25 : 0}% 0%`; }
    }
    npcs.forEach(n => {
      n.x += n.dir * n.speed;
      if (n.x < n.minX || n.x > n.maxX) n.dir *= -1;
      n.frame += 0.1;
      const w = n.el.clientWidth || 64;
      n.el.style.left = (n.x - w / 2) + 'px';
      const sp = n.el.querySelector('.spr');
      if (sp) { sp.style.transform = `scaleX(${n.dir})`; sp.style.backgroundPosition = `${(1 + (Math.floor(n.frame) % 4)) * 25}% 0%`; }
    });
    raf = requestAnimationFrame(loop);
  }

  function mount(el) { root = el; render(); }
  function unmount() { cancelAnimationFrame(raf); }

  return { mount, unmount, render, openSpot };
})();
