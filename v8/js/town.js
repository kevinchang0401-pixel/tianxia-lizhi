// Taiko Risshiden 5 DX Town & Market Panorama with authentic warm wood/washi hanging plaques + Home (自宅) & 9 Professions!
window.V8Town = (() => {
  let root = null;
  let raf = 0;
  let viewMode = 'panorama';
  const hero = { x: 320, tx: 320, face: 1, moving: false, frame: 0, el: null };
  let npcs = [];
  const WORLD_H_REF = 1080, WORLD_W_REF = 3840;

  const PROFESSIONS = ['武士', '浪人・私兵', '商人', '忍者', '海賊', '劍豪', '醫師', '茶人', '鍛冶屋', '降鬼退魔師'];

  const HOTSPOTS = [
    { id: 'council',  name: '城・評定間', x: 52, y: 18, bg: 'council',  keeper: 'council' },
    { id: 'home',     name: '自宅',       x: 19, y: 24, bg: 'teahouse', keeper: 'teahouse' },
    { id: 'barracks', name: '私兵營',     x: 31, y: 25, bg: 'dojo',     keeper: 'council' },
    { id: 'dojo',     name: '道場',       x: 82, y: 22, bg: 'dojo',     keeper: 'dojo' },
    { id: 'academy',  name: '學問所',     x: 68, y: 42, bg: 'academy',  keeper: 'academy' },
    { id: 'shrine',   name: '寺社・鬼門', x: 89, y: 44, bg: 'shrine',   keeper: 'shrine' },
    { id: 'tavern',   name: '酒場・宿',   x: 13, y: 45, bg: 'tavern',   keeper: 'tavern' },
    { id: 'smithy',   name: '鍛冶屋',     x: 26, y: 46, bg: 'smithy',   keeper: 'smithy' },
    { id: 'market',   name: '市集・座',   x: 47, y: 69, bg: 'merchant', keeper: 'merchant', primary: true },
    { id: 'stable',   name: '馬屋・米屋', x: 71, y: 61, bg: 'merchant', keeper: 'merchant' },
    { id: 'teahouse', name: '茶室',       x: 91, y: 74, bg: 'teahouse', keeper: 'teahouse' },
    { id: 'port',     name: '港・碼頭',   x: 18, y: 80, bg: 'port',     keeper: 'port' },
  ];

  function render() {
    if (!root) return;
    cancelAnimationFrame(raf);
    const S = V8.getState();
    const k = V8.kuniById(S.kuniId) || { n: '尾張', castle: '清洲城', land: 'jp' };
    const prof = S.profession || '武士';

    root.innerHTML = `
      <div class="town-toolbar">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <b style="color:var(--gold-bright);font-size:0.96rem;">🏮 ${k.n}・${k.castle} 町</b>
          <span class="badge">${V8.season()}・${V8.tod()}</span>
          <span class="badge blue">職業：${prof}</span>
          ${V8.isRedFire() ? `<span class="badge red">🔥 赤火</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm ${viewMode==='panorama'?'btn-gold':''}" id="tw-m-pano">町全景</button>
          <button class="btn btn-sm ${viewMode==='street'?'btn-gold':''}" id="tw-m-st">散策長街</button>
          <button class="btn btn-sm btn-primary" id="tw-to-map">出町→大地圖</button>
        </div>
      </div>
      <div id="tw-canvas" style="flex:1 1 auto;position:relative;overflow:hidden;"></div>
      <div class="town-quick" id="tw-quick"></div>
    `;

    const quick = root.querySelector('#tw-quick');
    HOTSPOTS.forEach(h => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm' + (h.primary ? ' btn-gold' : '');
      b.textContent = h.name;
      b.onclick = () => { V8Audio.click(); openSpot(h); };
      quick.appendChild(b);
    });
    root.querySelector('#tw-m-pano').onclick = () => { viewMode = 'panorama'; render(); };
    root.querySelector('#tw-m-st').onclick = () => { viewMode = 'street'; render(); };
    root.querySelector('#tw-to-map').onclick = () => V8App.go('map');

    const canvas = root.querySelector('#tw-canvas');
    if (viewMode === 'panorama') renderPanorama(canvas);
    else renderStreet(canvas);
  }

  function renderPanorama(canvas) {
    const s = V8.season();
    const pCol = s === '春' ? '#ffc6d6' : s === '秋' ? '#e86f2c' : s === '冬' ? '#f5f8ff' : '#ffe875';
    const pts = Array.from({ length: 14 }, () => `<i class="t-pt" style="left:${Math.random()*100}%;width:6px;height:6px;background:${pCol};animation-duration:${7+Math.random()*7}s;animation-delay:${-Math.random()*7}s;opacity:0.7"></i>`).join('');
    canvas.innerHTML = `
      <div class="taiko-pano-wrap">
        <div class="taiko-pano">
          <img src="./assets/taiko_town_market.webp" alt="太閣立志傳5DX 城下町市集" class="taiko-pano-img" />
          <div class="town-particles">${pts}</div>
          ${HOTSPOTS.map(h => `
            <button class="taiko-plaque ${h.primary ? 'primary' : ''}" data-spot="${h.id}" style="left:${h.x}%;top:${h.y}%;">
              ${h.name}
            </button>`).join('')}
        </div>
      </div>`;
    canvas.querySelectorAll('[data-spot]').forEach(el => {
      el.onclick = () => { V8Audio.click(); openSpot(HOTSPOTS.find(x => x.id === el.dataset.spot)); };
    });
  }

  function renderStreet(canvas) {
    const night = V8.tod() === '夜';
    canvas.innerHTML = `<div class="town-vp" id="tw-vp" style="height:100%;">
      <div class="town-world" id="tw-world" style="background-image:url('../assets/art2/town/${night ? 'town_night_long' : 'town_day_long'}.webp')">
        <div id="tw-signs"></div><div id="tw-figs"></div>
      </div></div>`;
    const vp = canvas.querySelector('#tw-vp'), world = canvas.querySelector('#tw-world');
    requestAnimationFrame(() => {
      const h = Math.max(360, vp.clientHeight), scale = h / WORLD_H_REF, w = Math.round(WORLD_W_REF * scale);
      world.style.width = w + 'px'; world.style.height = h + 'px';
      const signs = canvas.querySelector('#tw-signs'), figs = canvas.querySelector('#tw-figs');
      [265,672,1088,1516,1958,2350,2726,3160,3590].forEach((dx, i) => {
        const hs = HOTSPOTS[i % HOTSPOTS.length];
        const sg = document.createElement('button');
        sg.className = 'taiko-plaque';
        sg.style.cssText = `left:${dx*scale}px;top:${Math.max(30, 520*scale)}px;`;
        sg.textContent = hs.name;
        sg.onclick = ev => { ev.stopPropagation(); openSpot(hs); };
        signs.appendChild(sg);
      });
      const roadY = 955 * scale, figH = Math.max(66, Math.round(145 * scale)), figW = Math.round(figH * 0.78);
      npcs = ['npc_farmer', 'npc_merchant', 'npc_miko', 'npc_ronin'].map((spr, i) => {
        const x = (450 + i * 760) * scale;
        const el = makeFig(spr, ['農夫','商人','巫女','浪人'][i], figW, figH, x, roadY);
        figs.appendChild(el);
        return { el, x, dir: i % 2 ? 1 : -1, speed: 0.4, minX: 90, maxX: w - 90, frame: 0 };
      });
      hero.x = 900 * scale; hero.tx = hero.x;
      const hEl = makeFig('hero_male', V8.getState().heroName, figW + 6, figH + 8, hero.x, roadY + 4);
      hEl.classList.add('hero'); figs.appendChild(hEl); hero.el = hEl;
      vp.scrollLeft = Math.max(0, hero.x - vp.clientWidth * 0.45);
      loop();
    });
    world.addEventListener('click', e => { if (!e.target.closest('.taiko-plaque,.tw-fig')) hero.tx = e.clientX - world.getBoundingClientRect().left; });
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

    if (sh.id === 'council' || sh.id === 'barracks') { V8App.go('council'); return; }
    if (sh.id === 'shrine') { V8App.go('kouki'); return; }
    if (sh.id === 'academy') { V8App.go('tech'); return; }

    if (sh.id === 'home') {
      const bank = S.bankGold || 0;
      const hl = S.heirloom;
      V8Panels.openModal({
        title: `🏠 自宅・${S.heroName}宅邸`,
        banner: { bg, kp, say: `「歡迎回家！在此可切換職業身分、存錢休養、檢視私兵與收藏神兵。」` },
        html: `
          <div class="row-list">
            <div class="row-item" style="flex-wrap:wrap;">
              <div class="row-item-info"><b>自由職業切換（太閣 5DX 多路線）</b><small>目前：<b>${S.profession || '武士'}</b></small></div>
              <select class="sel" id="hm-prof">${PROFESSIONS.map(p => `<option ${p===(S.profession||'武士')?'selected':''}>${p}</option>`).join('')}</select>
            </div>
            <div class="row-item"><div class="row-item-info"><b>自宅庫房存款：${bank} 貫</b><small>攜帶金 ${S.gold} 貫（可隨時提存）</small></div>
              <div style="display:flex;gap:4px;">
                <button class="btn btn-gold btn-sm" id="hm-dep">存500</button>
                <button class="btn btn-indigo btn-sm" id="hm-wd">提500</button>
              </div>
            </div>
            <div class="row-item"><div class="row-item-info"><b>自宅靜養（10天）</b><small>健康度回滿 100・私兵士氣恢復</small></div>
              <button class="btn btn-jade btn-sm" id="hm-rest">休養</button></div>
            <div class="row-item"><div class="row-item-info"><b>家寶收藏：${hl.name} Lv.${hl.tier}</b><small>攻 +${hl.atk}｜對妖 +${hl.antiYokai}%｜討伐 ${hl.kills} 隻</small></div>
              <button class="btn btn-sm" id="hm-barr">整軍私兵</button></div>
          </div>`,
      });
      document.getElementById('hm-prof').onchange = e => { S.profession = e.target.value; V8.toast(`身分切換為【${S.profession}】！`); render(); };
      document.getElementById('hm-dep').onclick = () => { if (S.gold < 500) { V8.toast('攜帶金不足'); return; } S.gold -= 500; S.bankGold = (S.bankGold || 0) + 500; V8App.updateHUD(); openSpot(sh); };
      document.getElementById('hm-wd').onclick = () => { if ((S.bankGold || 0) < 500) { V8.toast('存款不足'); return; } S.bankGold -= 500; S.gold += 500; V8App.updateHUD(); openSpot(sh); };
      document.getElementById('hm-rest').onclick = () => { S.health = 100; S.squad.forEach(q => q.morale = 100); V8.advanceDays(10); V8Audio.heal(); V8.toast('精神煥發！健康度與士氣全滿'); V8Panels.closeModal(); };
      document.getElementById('hm-barr').onclick = () => { V8Panels.closeModal(); V8App.go('council'); };
      return;
    }

    if (sh.id === 'market') {
      const D = V8.getData();
      const rows = D.tradeGoods.map(g => {
        const pr = S.prices[g.id] || g.base, owned = S.cargo[g.id] || 0;
        const pct = Math.round((pr / g.base - 1) * 100);
        const cls = pct <= -10 ? 'green' : pct >= 15 ? 'red' : '';
        return `<div class="row-item">
          <div class="row-item-info"><b>${g.name} <span class="badge ${cls}">${pct >= 0 ? '+' : ''}${pct}%</span></b>
          <small>現價 <b>${pr}</b> 貫（基準 ${g.base}）｜持有 ${owned}｜${g.origin}</small></div>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-gold btn-sm" data-b1="${g.id}">買1</button>
            <button class="btn btn-gold btn-sm" data-b5="${g.id}">買5</button>
            <button class="btn btn-indigo btn-sm" data-sall="${g.id}" ${owned<=0?'disabled':''}>全賣</button>
          </div></div>`;
      }).join('');
      V8Panels.openModal({
        title: `🏮 ${k?.n || '尾張'}市集・座`,
        banner: { bg, kp, say: `「今日行情一目了然！持有 ${S.gold} 貫。綠標搶進、紅標拋售賺取巨額私兵資金！」` },
        html: `<div class="row-list">${rows}</div>`,
      });
      document.querySelectorAll('[data-b1]').forEach(b => b.onclick = () => { const g = b.dataset.b1, pr = S.prices[g] || 80; if (S.gold < pr) return; S.gold -= pr; S.cargo[g] = (S.cargo[g]||0)+1; V8Audio.coin(); V8App.updateHUD(); openSpot(sh); });
      document.querySelectorAll('[data-b5]').forEach(b => b.onclick = () => { const g = b.dataset.b5, pr = (S.prices[g]||80)*5; if (S.gold < pr) return; S.gold -= pr; S.cargo[g] = (S.cargo[g]||0)+5; V8Audio.coin(); V8App.updateHUD(); openSpot(sh); });
      document.querySelectorAll('[data-sall]').forEach(b => b.onclick = () => { const g = b.dataset.sall, n = S.cargo[g]||0, gain = n*(S.prices[g]||80); if (!n) return; S.cargo[g]=0; S.gold+=gain; V8.addMerit(Math.min(30,n*3)); V8Audio.coin(); V8App.updateHUD(); openSpot(sh); });
      return;
    }

    if (sh.id === 'dojo') {
      V8Panels.openModal({
        title: '武藝道場・太閣 5DX 個人戰',
        banner: { bg, kp, say: '「拔刀吧！在真正的距離棋盤與秘技卡牌對決中磨練劍豪之魂！」' },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>苦練武藝（10天 / -100貫）</b><small>武力+3、功勳+20</small></div><button class="btn btn-gold btn-sm" id="dj-tr">修行</button></div>
          <div class="row-item"><div class="row-item-info"><b>太閣 5DX 個人決鬥 (1v1)</b><small>7格距離移動＋秘技手牌＋氣合連擊＋MP4奧義！</small></div><button class="btn btn-primary btn-sm" id="dj-1">開打</button></div>
          <div class="row-item"><div class="row-item-info"><b>諸國武道大會 (3v3 團體戰)</b><small>勝者獎金 700 貫・功勳+85</small></div><button class="btn btn-primary btn-sm" id="dj-3">出戰</button></div>
        </div>`,
      });
      document.getElementById('dj-tr').onclick = () => { if (S.gold < 100) return; S.gold -= 100; S.stats.pw = Math.min(100, S.stats.pw+3); V8.addMerit(20); V8.advanceDays(10); V8.toast('武力+3！'); V8Panels.closeModal(); };
      document.getElementById('dj-1').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'duel', title: '道場決鬥', enemyIds: [S.land==='cn'?'sk_002':'sg_014'] }); };
      document.getElementById('dj-3').onclick = () => { V8Panels.closeModal(); V8Duel.start({ mode: 'tourney', title: '武道大會 3v3', enemyIds: S.land==='cn'?['sk_005','sk_013','sk_016']:['sg_014','sg_016','sg_018'], rewardGold: 700 }); };
      return;
    }

    if (sh.id === 'stable') {
      const hLvl = S.horseLv || 1;
      V8Panels.openModal({
        title: '馬屋・米屋',
        banner: { bg, kp, say: `「良馬讓您在大地圖日行千里，軍糧更是養私兵根本！」` },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>購入軍糧 +800</b><small>-260貫</small></div><button class="btn btn-jade btn-sm" id="st-f">購買</button></div>
          <div class="row-item"><div class="row-item-info"><b>國馬 Lv.2</b><small>行軍天數 -20%（-600貫）</small></div><button class="btn btn-gold btn-sm" id="st-h2" ${hLvl>=2?'disabled':''}>${hLvl>=2?'已購':'購買'}</button></div>
          <div class="row-item"><div class="row-item-info"><b>名馬松風／赤兔 Lv.3</b><small>行軍天數 -40%（-1400貫）</small></div><button class="btn btn-gold btn-sm" id="st-h3" ${hLvl>=3?'disabled':''}>${hLvl>=3?'已購':'購買'}</button></div>
        </div>`,
      });
      document.getElementById('st-f').onclick = () => { if (S.gold<260) return; S.gold-=260; S.food+=800; V8App.updateHUD(); V8.toast('兵糧+800！'); openSpot(sh); };
      document.getElementById('st-h2').onclick = () => { if (S.gold<600) return; S.gold-=600; S.horseLv=2; V8App.updateHUD(); V8.toast('購得國馬！'); openSpot(sh); };
      document.getElementById('st-h3').onclick = () => { if (S.gold<1400) return; S.gold-=1400; S.horseLv=3; V8App.updateHUD(); V8.toast('購得名馬！'); openSpot(sh); };
      return;
    }

    if (sh.id === 'port') {
      V8Panels.openModal({
        title: '港口碼頭・水軍砦',
        banner: { bg, kp, say: '「備妥戰船即可渡海前往中原九州，或出擊海戰掠奪軍資！」' },
        html: `<div class="row-list">
          <div class="row-item"><div class="row-item-info"><b>⛵ 遣明船渡海（日本 ↔ 中原）</b><small>-240貫・14天</small></div><button class="btn btn-gold btn-sm" id="pt-s">出航</button></div>
          <div class="row-item"><div class="row-item-info"><b>⚓ 烈風傳六角海戰</b><small>動態風向・火船延燒・鐵甲船</small></div><button class="btn btn-indigo btn-sm" id="pt-w">海戰</button></div>
        </div>`,
      });
      document.getElementById('pt-s').onclick = () => { if (S.gold<240) return; S.gold-=240; S.land=S.land==='cn'?'jp':'cn'; S.kuniId=S.land==='cn'?60:7; V8.advanceDays(14); V8Panels.closeModal(); V8App.go('map'); };
      document.getElementById('pt-w').onclick = () => { V8Panels.closeModal(); V8War.start({ mode: 'sea', title: '外海水軍合戰' }); };
      return;
    }

    if (sh.id === 'smithy') {
      const hl = S.heirloom;
      V8Panels.openModal({
        title: '鍛冶屋・特注神兵',
        banner: { bg, kp, say: '「刀劍會隨強敵討伐自動進化，也可直接以靈點淬火！」' },
        html: `<div class="panel-card" style="margin-bottom:10px;"><h3>⚔️ ${hl.name} Lv.${hl.tier}</h3><p style="margin:4px 0;">攻 +${hl.atk}｜對妖 +${hl.antiYokai}%｜討伐 ${hl.kills}</p></div>
          <button class="btn btn-gold" id="sm-up">淬火 (-350貫 / -80靈點)</button>`,
      });
      document.getElementById('sm-up').onclick = () => { if (S.gold<350||S.spirit<80) return; S.gold-=350; S.spirit-=80; hl.atk+=8; hl.antiYokai+=7; V8Audio.slash(); V8App.updateHUD(); openSpot(sh); };
      return;
    }

    if (sh.id === 'tavern' || sh.id === 'teahouse') {
      const pool = sh.id === 'tavern'
        ? V8.getData().characters.filter(c => c.portrait && !c.id.startsWith('yk_')).slice(0, 6)
        : Object.keys(S.affinity).slice(0, 6).map(id => V8.charById(id)).filter(Boolean);
      V8Panels.openModal({
        title: sh.id === 'tavern' ? '酒場・宿屋（情報與招募）' : '茶室（名園茶會）',
        banner: { bg, kp, say: '「結識名將豪傑，邀其加入私兵團共圖天下！」' },
        html: `<div class="row-list">${pool.map(c => `<div class="row-item"><img class="thumb" src="${V8.portraitOf(c)}"/>
          <div class="row-item-info"><b>${c.name} <span class="badge">${c.world}</span></b><small>統${c.stats.ld} 武${c.stats.pw}｜好感 ${S.affinity[c.id]||0}</small></div>
          <button class="btn btn-gold btn-sm" data-inv="${c.id}">${sh.id==='tavern'?'敬酒(-120)':'茶會(-100)'}</button></div>`).join('')}</div>`,
      });
      document.querySelectorAll('[data-inv]').forEach(b => b.onclick = () => {
        const cost = sh.id === 'tavern' ? 120 : 100;
        if (S.gold < cost) return;
        const id = b.dataset.inv; S.gold -= cost; S.affinity[id] = Math.min(100, (S.affinity[id]||10)+20);
        if (!S.party.includes(id) && S.party.length < 4) S.party.push(id);
        V8Audio.coin(); V8App.updateHUD(); V8.toast(`與 ${V8.charById(id).name} 情誼加深！`); openSpot(sh);
      });
    }
  }

  function loop() {
    if (!root || !root.isConnected || viewMode !== 'street') return;
    if (hero.el) {
      const dx = hero.tx - hero.x;
      if (Math.abs(dx) > 4) { hero.x += Math.sign(dx)*Math.min(Math.abs(dx),6.2); hero.face = dx>=0?1:-1; hero.frame+=0.22; hero.moving=true; }
      else hero.moving = false;
      hero.el.style.left = (hero.x - (hero.el.clientWidth||72)/2) + 'px';
      const sp = hero.el.querySelector('.spr');
      if (sp) { sp.style.transform = `scaleX(${hero.face})`; sp.style.backgroundPosition = `${hero.moving ? (1+(Math.floor(hero.frame)%4))*25 : 0}% 0%`; }
    }
    npcs.forEach(n => {
      n.x += n.dir * n.speed; if (n.x < n.minX || n.x > n.maxX) n.dir *= -1; n.frame += 0.1;
      n.el.style.left = (n.x - (n.el.clientWidth||64)/2) + 'px';
      const sp = n.el.querySelector('.spr');
      if (sp) { sp.style.transform = `scaleX(${n.dir})`; sp.style.backgroundPosition = `${(1+(Math.floor(n.frame)%4))*25}% 0%`; }
    });
    raf = requestAnimationFrame(loop);
  }

  return { mount: el => { root = el; render(); }, unmount: () => cancelAnimationFrame(raf), render, openSpot };
})();
