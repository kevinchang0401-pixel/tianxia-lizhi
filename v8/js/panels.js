// Unified Panels: Council/Squad, Kouki Shrine/Lineage/Intermarriage, Kakushin Tech Tree, 320-Char Dex, Modals
window.V8Panels = (() => {
  function openModal({ title, html, banner = null }) {
    const bd = document.getElementById('modal-backdrop');
    document.getElementById('modal-title').textContent = title;
    const b = document.getElementById('modal-body');
    const ban = banner
      ? `<div class="modal-banner" style="background-image:url('${banner.bg}')">
          <img class="keeper" src="${banner.kp}" alt=""/>
          <div class="say">${banner.say}</div>
        </div>`
      : '';
    b.innerHTML = ban + html;
    bd.classList.remove('hidden');
  }
  function closeModal() { document.getElementById('modal-backdrop').classList.add('hidden'); }

  // 1. Council / Private Army Mode / Missions (太閣5DX 私兵團 + 烈風傳)
  function renderCouncil(root) {
    const D = V8.getData(), S = V8.getState();
    V8.syncTotalTroops();
    const rk = V8.currentRank();
    const up = V8.squadUpkeep();
    const landTroops = D.troops.filter(t => t.domain === 'land');
    const seaTroops = D.troops.filter(t => t.domain === 'sea');
    const officers = D.characters.filter(c => !c.id.startsWith('yk_')).slice(0, 60);
    const gears = ['制式武裝', '精鋼軍裝', '南蠻鎧甲', '良馬軍鞍', '破魔靈符'];

    root.innerHTML = `<div class="view-scroll"><div class="panel-grid">
      <div class="panel-card full">
        <h3>🏴 私兵模式與總司令部（${S.serviceMode === 'private' ? '私兵團自由身' : '大名家臣'}）</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;">
          <button class="btn btn-sm ${S.serviceMode==='private'?'btn-gold':''}" id="md-priv">🏴 私兵團模式（自由遊歷）</button>
          <button class="btn btn-sm ${S.serviceMode==='lord'?'btn-gold':''}" id="md-lord">🏯 大名家臣（主命出世）</button>
          <span class="badge">總兵力 ${S.troops}</span>
          <span class="badge red">月軍餉 -${up.gold}貫 / -${up.food}糧</span>
          <span class="badge blue">野戰 ${S.winsField}｜海戰 ${S.winsSea}｜攻城 ${S.winsSiege}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-primary" id="cn-go-siege">🏯 發起攻城戰</button>
          <button class="btn btn-indigo" id="cn-go-field">⚔️ 發起野戰合戰</button>
          <button class="btn btn-indigo" id="cn-go-sea">⛵ 發起水軍海戰</button>
          <button class="btn btn-gold" id="cn-go-duel">🗡️ 太閣個人戰 (3v3)</button>
        </div>
      </div>

      <div class="panel-card full">
        <h3>🛡️ 私兵兵營編制（招募・操練・武裝・40兵種×8陣形）</h3>
        <div class="row-list">${S.squad.map((sq, i) => {
          const tr = V8.troopById(sq.troopId);
          const aptS = Object.entries(tr.apt || {}).filter(([,g]) => g === 'S').map(([k]) => ({plain:'平原',forest:'密林',hill:'丘陵',river:'河川',sea:'海戰',siege:'攻城',yokai:'妖界'}[k])).join('、');
          return `<div class="row-item" style="flex-direction:column;align-items:stretch;gap:6px;">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              <img class="thumb" src="${V8.portraitOf(V8.charById(sq.charId))}"/>
              <select class="sel" data-sq-ch="${i}">${officers.map(o => `<option value="${o.id}" ${o.id===sq.charId?'selected':''}>${o.name}</option>`).join('')}</select>
              <select class="sel" data-sq-tr="${i}">${landTroops.map(t => `<option value="${t.id}" ${t.id===sq.troopId?'selected':''}>陸：${t.name}</option>`).join('')}</select>
              <select class="sel" data-sq-sh="${i}">${seaTroops.map(t => `<option value="${t.id}" ${t.id===sq.shipId?'selected':''}>艦：${t.name}</option>`).join('')}</select>
              <select class="sel" data-sq-fm="${i}">${D.formations.map(f => `<option value="${f.id}" ${f.id===sq.formationId?'selected':''}>${f.name}陣</option>`).join('')}</select>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;font-size:0.78rem;color:#ead9bc;">
              <div>
                兵力 <b>${sq.men}/${sq.maxMen}</b>｜訓練 <b>${sq.train}</b>｜士氣 <b>${sq.morale}</b>｜武裝 <span class="badge">${sq.gear}</span>
                ${aptS ? `<span class="apt apt-S">S適性：${aptS}</span>` : ''}
                ${tr.skills ? `<span class="badge blue">攻:${tr.skills.atk.name}</span><span class="badge green">移:${tr.skills.mov.name}</span>` : ''}
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button class="btn btn-jade btn-sm" data-rec-sq="${i}">+300兵(-120貫)</button>
                <button class="btn btn-gold btn-sm" data-trn-sq="${i}">操練+10(-90貫)</button>
                <button class="btn btn-indigo btn-sm" data-gr-sq="${i}">換裝(-150貫)</button>
              </div>
            </div>
          </div>`;
        }).join('')}
        </div>
      </div>

      <div class="panel-card full">
        <h3>📜 ${S.serviceMode === 'private' ? '傭兵懸賞與私兵委託' : '太閣2 評定間主命'}</h3>
        <div class="panel-grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr));">
          ${D.missions.map(m => `
            <div class="row-item" style="flex-direction:column;align-items:stretch;">
              <div><b style="color:var(--gold-bright);">${m.name}</b> <span class="badge">${m.type}</span>
                <small style="display:block;color:#d6c3a4;margin-top:3px;">${m.desc}</small>
                <small style="display:block;color:#a8d5ba;">賞：功勳+${m.rewardMerit} / ${m.rewardGold}貫｜費 ${m.days} 天</small>
              </div>
              <button class="btn btn-gold btn-sm" data-ms="${m.id}">執行委託</button>
            </div>`).join('')}
        </div>
      </div>
    </div></div>`;

    root.querySelector('#md-priv').onclick = () => { S.serviceMode = 'private'; V8.toast('切換為【私兵團自由身】模式！'); renderCouncil(root); };
    root.querySelector('#md-lord').onclick = () => { S.serviceMode = 'lord'; V8.toast('切換為【大名家臣】模式！'); renderCouncil(root); };
    root.querySelector('#cn-go-siege').onclick = () => V8War.start({ mode: 'siege', kuniId: S.kuniId, title: `${V8.kuniById(S.kuniId)?.castle || '名城'}攻城戰` });
    root.querySelector('#cn-go-field').onclick = () => V8War.start({ mode: 'field', kuniId: S.kuniId, title: `${V8.kuniById(S.kuniId)?.n || '平原'}野戰合戰` });
    root.querySelector('#cn-go-sea').onclick = () => V8War.start({ mode: 'sea', kuniId: S.kuniId, title: `${V8.kuniById(S.kuniId)?.n || '東海'}水軍海戰` });
    root.querySelector('#cn-go-duel').onclick = () => V8Duel.start({ mode: 'tourney', title: '精銳演武 3v3', enemyIds: S.land === 'cn' ? ['sk_002','sk_003','sk_004'] : ['sg_014','sg_016','sg_018'] });

    root.querySelectorAll('[data-sq-ch]').forEach(el => el.onchange = () => { S.squad[el.dataset.sqCh].charId = el.value; renderCouncil(root); });
    root.querySelectorAll('[data-sq-tr]').forEach(el => el.onchange = () => { S.squad[el.dataset.sqTr].troopId = el.value; renderCouncil(root); });
    root.querySelectorAll('[data-sq-sh]').forEach(el => el.onchange = () => { S.squad[el.dataset.sqSh].shipId = el.value; });
    root.querySelectorAll('[data-sq-fm]').forEach(el => el.onchange = () => { S.squad[el.dataset.sqFm].formationId = el.value; });

    root.querySelectorAll('[data-rec-sq]').forEach(b => b.onclick = () => {
      if (S.gold < 120) { V8.toast('貫高不足！'); return; }
      const q = S.squad[b.dataset.recSq];
      S.gold -= 120; q.men = Math.min(q.maxMen, q.men + 300); V8.syncTotalTroops(); V8App.updateHUD();
      V8Audio.coin(); V8.toast(`${V8.charById(q.charId)?.name} 隊募兵 +300！`); renderCouncil(root);
    });
    root.querySelectorAll('[data-trn-sq]').forEach(b => b.onclick = () => {
      if (S.gold < 90) { V8.toast('貫高不足！'); return; }
      const q = S.squad[b.dataset.trnSq];
      S.gold -= 90; q.train = Math.min(100, (q.train || 65) + 10); q.morale = Math.min(100, (q.morale || 85) + 8); V8App.updateHUD();
      V8Audio.drum(); V8.toast(`${V8.charById(q.charId)?.name} 私兵操練！訓練度 ${q.train}`); renderCouncil(root);
    });
    root.querySelectorAll('[data-gr-sq]').forEach(b => b.onclick = () => {
      if (S.gold < 150) { V8.toast('貫高不足！'); return; }
      const q = S.squad[b.dataset.grSq];
      const nxt = gears[(gears.indexOf(q.gear) + 1) % gears.length];
      S.gold -= 150; q.gear = nxt; q.maxMen = Math.min(2800, q.maxMen + 150); V8App.updateHUD();
      V8Audio.slash(); V8.toast(`換裝【${nxt}】，兵力上限 +150！`); renderCouncil(root);
    });

    root.querySelectorAll('[data-ms]').forEach(btn => btn.onclick = () => {
      const m = D.missions.find(x => x.id === btn.dataset.ms);
      if (m.costGold && S.gold < m.costGold) { V8.toast(`需要 ${m.costGold} 貫！`); return; }
      if (m.id === 'm_field') { V8War.start({ mode: 'field', title: m.name }); return; }
      if (m.id === 'm_sea') { V8War.start({ mode: 'sea', title: m.name }); return; }
      if (m.id === 'm_yokai') { V8Duel.start({ mode: 'yokai', title: '領內妖魔討伐', enemyIds: ['yk_bone','yk_shuten'] }); return; }
      S.gold += m.rewardGold - (m.costGold || 0);
      if (m.id === 'm_food') S.food += 500;
      if (m.id === 'm_gun') { S.squad[0].men = Math.min(S.squad[0].maxMen, S.squad[0].men + 300); V8.syncTotalTroops(); }
      V8.addMerit(m.rewardMerit); V8.advanceDays(m.days); S.missionsDone++;
      V8.addLog(`完成委託【${m.name}】：功勳+${m.rewardMerit}、貫高+${m.rewardGold}`);
      V8.toast(`✅ 【${m.name}】達成！功勳 +${m.rewardMerit}`); V8Audio.coin();
      renderCouncil(root);
    });
  }

  // 2. Kouki Ichizoku Shrine / 7 Clans / Intermarriage / Lineage
  function renderKouki(root) {
    const D = V8.getData(), S = V8.getState();
    root.innerHTML = `<div class="view-scroll"><div class="panel-grid">
      <div class="panel-card full">
        <h3>⛩️ 降鬼一族 1+2・燈守七家與鬼門祭壇</h3>
        <p style="margin:0 0 8px;color:#d6c3a4;">目前靈點：<b style="color:#e6b8ff;">${S.spirit}</b>｜火之時計：<b>${S.fireClock}/8 ${V8.isRedFire()?'🔥赤火狂潮':''}</b>｜已淨化妖魔城：<b>${S.clearedCastles.length}/4</b></p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-primary btn-sm" id="kk-fox">討伐 狐火城（九尾狐王）</button>
          <button class="btn btn-primary btn-sm" id="kk-oni">討伐 鬼哭砦（酒吞童王）</button>
          <button class="btn btn-primary btn-sm" id="kk-ec">討伐 蝕月天守（蝕月大妖）</button>
          <button class="btn btn-primary btn-sm" id="kk-sd">決戰 大江山鬼門（朱點童子）</button>
        </div>
      </div>

      <div class="panel-card full">
        <h3>🏮 燈守七家家紋與秘傳奧義</h3>
        <div class="panel-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));">
          ${D.koukiClans.map(cl => `
            <div class="row-item">
              <img class="thumb" src="${cl.crest}" style="background:#140f0b;border-color:${cl.color};"/>
              <div class="row-item-info">
                <b>${cl.name} <span class="badge">${cl.elem}</span></b>
                <small>家主：${cl.lord}｜${cl.job}</small>
                <small style="color:#f1d38c;">秘傳：${cl.art}</small>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="panel-card">
        <h3>✨ 交神雙股血脈結緣（誕生新世代）</h3>
        <div class="row-list">${D.guardianGods.map(g => `
          <div class="row-item">
            <div class="row-item-info"><b>${g.name} <span class="badge purple">${g.elem}</span></b>
              <small>靈點 ${g.cost}｜基因 武${g.genes[0]} 智${g.genes[1]} 統${g.genes[2]} 魅${g.genes[3]}</small></div>
            <button class="btn btn-gold btn-sm" data-god="${g.id}">交神</button>
          </div>`).join('')}
        </div>
      </div>

      <div class="panel-card">
        <h3>📜 一族族譜（世代奧義傳承）</h3>
        <div class="row-list">${S.lineage.map(l => `
          <div class="row-item">
            <div class="row-item-info"><b>第 ${l.gen} 代・${l.name}</b>
              <small>${l.role}｜親：${l.parent}｜繼承奧義：${l.art}</small>
              <small>雙股素質：武${l.genes[0]} 智${l.genes[1]} 統${l.genes[2]} 魅${l.genes[3]}</small></div>
          </div>`).join('')}
        </div>
      </div>
    </div></div>`;

    const launch = (id, nm, boss) => V8Duel.start({ mode: 'castle', castleId: id, title: nm, enemyIds: [boss, 'yk_bone', 'yk_bone'], rewardGold: 1200, bg: '../assets/art2/bg/bg_shrine_jp.webp' });
    root.querySelector('#kk-fox').onclick = () => launch('fox_castle', '狐火城・九尾妖狐王', 'yk_kyubi');
    root.querySelector('#kk-oni').onclick = () => launch('oni_fort', '鬼哭砦・赤炎酒吞王', 'yk_shuten');
    root.querySelector('#kk-ec').onclick = () => launch('eclipse_keep', '蝕月天守・蝕月大妖', 'yk_eclipse');
    root.querySelector('#kk-sd').onclick = () => launch('shuten_gate', '大江山鬼門・朱點童子', 'yk_shuten_doji');

    root.querySelectorAll('[data-god]').forEach(btn => btn.onclick = () => {
      const g = D.guardianGods.find(x => x.id === btn.dataset.god);
      if (S.spirit < g.cost) { V8.toast(`靈點不足（需 ${g.cost} 靈點）！可透過妖魔討伐獲得。`); return; }
      S.spirit -= g.cost;
      const gen = S.lineage.length + 1;
      const names = ['天燈丸', '緋羽姬', '蒼月郎', '炎雷童', '櫻雪子', '玄星丸', '紫電姬'];
      const childName = names[(gen - 2) % names.length] + gen;
      const childGenes = [
        Math.round((S.stats.pw + g.genes[0]) / 2 + Math.random() * 8),
        Math.round((S.stats.iq + g.genes[1]) / 2 + Math.random() * 8),
        Math.round((S.stats.ld + g.genes[2]) / 2 + Math.random() * 8),
        Math.round((S.stats.ch + g.genes[3]) / 2 + Math.random() * 8),
      ];
      S.lineage.unshift({ gen, name: childName, role: '繼承者', genes: childGenes, alive: true, parent: `${S.heroName} × ${g.name}`, art: '緋焰連星斬' });
      S.stats.pw = Math.min(100, S.stats.pw + 2);
      S.stats.iq = Math.min(100, S.stats.iq + 2);
      V8.addMerit(40);
      V8.advanceDays(10);
      V8.toast(`🌟 交神成功！新世代【${childName}】誕生並繼承雙股基因！`);
      V8Audio.fanfare();
      renderKouki(root);
    });
  }

  // 3. Kakushin 9-Branch Tech Tree
  function renderTech(root) {
    const D = V8.getData(), S = V8.getState();
    const ownedKunis = D.kuni.filter(k => S.kuniState[k.i]?.owner === 'player');
    root.innerHTML = `<div class="view-scroll"><div class="panel-grid">
      <div class="panel-card full">
        <h3>🔬 信長之野望・革新 9 大技術樹</h3>
        <div class="panel-grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));">
          ${D.techs.map(t => {
            const lv = S.tech[t.id] || 0;
            const cost = Math.round(t.cost * (1 + lv * 0.45));
            return `<div class="row-item" style="flex-direction:column;align-items:stretch;">
              <div><b style="color:var(--gold-bright);">${t.name}</b> <span class="badge">Lv.${lv}/${t.maxLv}</span>
              <small style="display:block;color:#d6c3a4;margin:3px 0;">${t.desc}</small></div>
              <button class="btn btn-gold btn-sm" data-tech="${t.id}" ${lv>=t.maxLv?'disabled':''}>${lv>=t.maxLv?'已滿級':`研究 (-${cost}貫)`}</button>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="panel-card full">
        <h3>🏯 我軍領地一覽（${ownedKunis.length} 城）</h3>
        <div class="row-list">${ownedKunis.map(k => {
          const ks = S.kuniState[k.i];
          return `<div class="row-item"><div class="row-item-info"><b>${k.n}・${k.castle}</b><small>農業 ${ks.agri}｜商業 ${ks.comm}｜治安 ${ks.order}｜守軍 ${ks.troops}</small></div>
            <button class="btn btn-jade btn-sm" data-inv="${k.i}">投資 (-180貫)</button></div>`;
        }).join('')}</div>
      </div>
    </div></div>`;

    root.querySelectorAll('[data-tech]').forEach(btn => btn.onclick = () => {
      const t = D.techs.find(x => x.id === btn.dataset.tech);
      const lv = S.tech[t.id] || 0;
      const cost = Math.round(t.cost * (1 + lv * 0.45));
      if (S.gold < cost) { V8.toast(`貫高不足（需 ${cost} 貫）！`); return; }
      S.gold -= cost; S.tech[t.id] = lv + 1;
      V8.addMerit(35); V8.advanceDays(10);
      V8.toast(`🔬 【${t.name}】升至 Lv.${lv + 1}！`); V8Audio.fanfare();
      renderTech(root);
    });
    root.querySelectorAll('[data-inv]').forEach(btn => btn.onclick = () => {
      if (S.gold < 180) { V8.toast('貫高不足'); return; }
      const ks = S.kuniState[btn.dataset.inv];
      S.gold -= 180; ks.agri = Math.min(100, ks.agri + 7); ks.comm = Math.min(100, ks.comm + 7);
      V8.toast('領地開發成功！農業+7 商業+7'); V8Audio.coin();
      renderTech(root);
    });
  }

  // 4. 320-Character Codex + Troop Library
  let dexFilter = 'all';
  let dexQ = '';
  function renderDex(root) {
    const D = V8.getData();
    const list = D.characters.filter(c => {
      if (dexFilter === 'video' && !c.video) return false;
      if (['戰國','三國','降鬼'].includes(dexFilter) && c.world !== dexFilter) return false;
      if (dexQ && !c.name.includes(dexQ) && !(c.tag || '').includes(dexQ)) return false;
      return true;
    });
    const showTroops = dexFilter === 'troops';

    root.innerHTML = `<div class="view-scroll">
      <div class="filter-bar">
        <input class="inp" id="dx-q" placeholder="搜尋武將或勢力…" value="${dexQ}" />
        ${[['all','全部(320)'],['戰國','戰國(150)'],['三國','三國(150)'],['降鬼','降鬼(20)'],['video','含動畫影片'],['troops','兵種庫(40)']].map(([k,l]) =>
          `<button class="btn btn-sm ${dexFilter===k?'btn-gold':''}" data-df="${k}">${l}</button>`).join('')}
      </div>
      ${showTroops ? `
        <div class="dex-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));">${D.troops.map(t => {
          const ap = t.apt || {};
          const sk = t.skills;
          return `<div class="dex-card">
            <img class="dc-img" src="${t.art}" alt="${t.name}"/>
            <div class="dc-meta"><b>${t.name} <span class="badge">${t.world}</span><span class="badge blue">${t.cat}</span></b>
              <small>攻${t.atk} 防${t.def} 動${t.mov} 射${t.rng}</small>
              <div style="margin:4px 0;line-height:1.6;">
                <span class="apt apt-${ap.plain||'B'}">平${ap.plain||'B'}</span>
                <span class="apt apt-${ap.forest||'B'}">林${ap.forest||'B'}</span>
                <span class="apt apt-${ap.hill||'B'}">丘${ap.hill||'B'}</span>
                <span class="apt apt-${ap.river||'B'}">川${ap.river||'B'}</span>
                <span class="apt apt-${ap.sea||'B'}">海${ap.sea||'B'}</span>
                <span class="apt apt-${ap.siege||'B'}">城${ap.siege||'B'}</span>
                <span class="apt apt-${ap.yokai||'B'}">妖${ap.yokai||'B'}</span>
              </div>
              ${sk ? `<small style="color:#ffd8a8;">[攻] ${sk.atk.name}｜[防] ${sk.def.name}<br>[移] ${sk.mov.name}</small>` : ''}
            </div>
          </div>`;
        }).join('')}</div>
      ` : `
        <div class="dex-grid">${list.slice(0, 90).map(c => `
          <div class="dex-card" data-cid="${c.id}">
            <img class="dc-img" src="${V8.portraitOf(c)}" loading="lazy" alt="${c.name}"/>
            <div class="dc-meta">
              <b>${c.name} ${c.video ? '🎬' : ''}</b>
              <small><span class="badge">${c.world}</span>統${c.stats.ld} 武${c.stats.pw} 智${c.stats.iq}</small>
              ${c.sig ? `<small style="color:#f1d38c;">★ ${c.sig.name}</small>` : ''}
            </div>
          </div>`).join('')}</div>
      `}
    </div>`;

    root.querySelector('#dx-q').oninput = e => { dexQ = e.target.value.trim(); renderDex(root); };
    root.querySelectorAll('[data-df]').forEach(b => b.onclick = () => { dexFilter = b.dataset.df; renderDex(root); });
    root.querySelectorAll('[data-cid]').forEach(el => el.onclick = () => {
      const c = V8.charById(el.dataset.cid);
      openModal({
        title: `${c.name}（${c.world}）`,
        html: `<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;">
          ${c.video
            ? `<video src="${c.video}" controls autoplay muted loop playsinline style="width:min(280px,100%);border-radius:10px;border:1.5px solid var(--gold);background:#000;"></video>`
            : `<img src="${V8.portraitOf(c)}" style="width:160px;height:210px;object-fit:cover;object-position:top;border-radius:10px;border:1.5px solid var(--gold);" />`}
          <div style="flex:1;min-width:200px;">
            <p style="margin:0 0 6px;"><span class="badge">${c.tag}</span> <span class="badge blue">${c.home}</span></p>
            <p style="margin:0 0 8px;">統御 <b>${c.stats.ld}</b>｜武力 <b>${c.stats.pw}</b>｜智力 <b>${c.stats.iq}</b><br>政治 <b>${c.stats.po}</b>｜外交 <b>${c.stats.di}</b>｜魅力 <b>${c.stats.ch}</b></p>
            ${c.sig ? `<div class="panel-card" style="padding:10px;"><b style="color:var(--gold-bright);">奧義：${c.sig.name}</b><br><small>${c.sig.效果 || ''}</small><p style="margin:6px 0 0;font-style:italic;color:#ffe4a8;">${c.sig.quote || ''}</p></div>` : ''}
            <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="dx-duel">切磋單挑</button>
              <button class="btn btn-gold btn-sm" id="dx-party">編入同行</button>
            </div>
          </div>
        </div>`,
      });
      document.getElementById('dx-duel').onclick = () => { closeModal(); V8Duel.start({ mode: 'duel', title: `名將單挑・${c.name}`, enemyIds: [c.id] }); };
      document.getElementById('dx-party').onclick = () => {
        const S = V8.getState();
        if (!S.party.includes(c.id)) S.party = [c.id, ...S.party].slice(0, 4);
        V8.toast(`已將 ${c.name} 編入同行隊伍！`); closeModal();
      };
    });
  }

  function openSaveModal() {
    openModal({
      title: '存檔 / 讀檔 / 系統設定',
      html: `<div class="row-list">
        ${[1,2,3].map(s => `<div class="row-item">
          <div class="row-item-info"><b>存檔槽 ${s}</b><small>${V8.hasSlot(s)?'已有存檔':'空'}</small></div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-gold btn-sm" data-sv="${s}">存檔</button>
            <button class="btn btn-indigo btn-sm" data-ld="${s}" ${V8.hasSlot(s)?'':'disabled'}>讀檔</button>
          </div>
        </div>`).join('')}
        <div class="row-item"><div class="row-item-info"><b>匯入舊版 v7 存檔</b><small>讀取 tx7_save_v1 貫高、名望、好感度</small></div>
          <button class="btn btn-jade btn-sm" id="imp-v7">匯入</button></div>
        <div class="row-item"><div class="row-item-info"><b>回到標題畫面</b><small>切換戰國／三國／降鬼劇本</small></div>
          <button class="btn btn-primary btn-sm" id="go-title">切換劇本</button></div>
      </div>`,
    });
    document.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { V8.saveToSlot(b.dataset.sv); V8.toast(`已存至存檔槽 ${b.dataset.sv}`); openSaveModal(); });
    document.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => { if (V8.loadFromSlot(b.dataset.ld)) { V8.toast(`已讀取存檔槽 ${b.dataset.ld}`); closeModal(); V8App.go('town'); } });
    document.getElementById('imp-v7').onclick = () => { const r = V8.importV7Save(); V8.toast(r.msg); };
    document.getElementById('go-title').onclick = () => { closeModal(); V8App.showTitle(); };
  }

  return { openModal, closeModal, renderCouncil, renderKouki, renderTech, renderDex, openSaveModal };
})();
