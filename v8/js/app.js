// Main app bootstrapper & router for Tianxia Lizhi v8
window.V8App = (() => {
  let curView = 'town';
  let selScenario = 'sengoku';
  let selHeroId = 'sg_001';

  const HERO_PRESETS = {
    sengoku: [
      { id: 'sg_001', name: '織田信長', img: '../assets/art2/p/nobunaga.webp' },
      { id: 'sg_014', name: '真田幸村', img: '../assets/art2/p/yukimura.webp' },
    ],
    sangoku: [
      { id: 'sk_001', name: '劉備', img: '../assets/art2/p/liubei.webp' },
      { id: 'sk_002', name: '關羽', img: '../assets/art2/p/guanyu.webp' },
      { id: 'sk_009', name: '曹操', img: '../assets/art2/p/caocao.webp' },
    ],
    kouki: [
      { id: 'kk_akane', name: '朱音(緋燈)', img: './assets/k_akane.webp' },
      { id: 'kk_soma', name: '蒼真(潮燈)', img: './assets/k_soma.webp' },
      { id: 'kk_gen', name: '玄(玄符)', img: './assets/k_gen.webp' },
    ],
  };

  function updateHUD() {
    const S = V8.getState();
    if (!S) return;
    const h = V8.charById(S.heroId);
    const k = V8.kuniById(S.kuniId);
    document.getElementById('hud-img').src = V8.portraitOf(h);
    document.getElementById('hud-name').textContent = S.heroName;
    document.getElementById('hud-sub').textContent = `${V8.currentRank().name}｜${k ? k.n : ''}`;
    document.getElementById('hud-date').textContent = `${S.year}年${S.month}月${S.day}日 (${V8.season()})`;
    document.getElementById('hud-gold').textContent = S.gold;
    document.getElementById('hud-food').textContent = S.food;
    document.getElementById('hud-troops').textContent = S.troops;
    document.getElementById('hud-spirit').textContent = S.spirit;

    const fc = document.getElementById('fire-clock');
    fc.innerHTML = Array.from({ length: 8 }, (_, i) => {
      const idx = i + 1;
      const cls = ['fc-dot', idx >= 6 ? 'red' : 'blue', idx === S.fireClock ? 'now' : ''].join(' ');
      return `<i class="${cls}"></i>`;
    }).join('') + `<span class="fc-label">${S.fireClock >= 6 ? '赤火' : '青火'}</span>`;
  }

  function go(view) {
    if (curView === 'town' && view !== 'town') V8Town.unmount();
    curView = view;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.go === view));
    const el = document.getElementById('view-' + view);
    if (!el) return;
    el.classList.add('active');
    if (view === 'town') V8Town.mount(el);
    else if (view === 'map') V8Map.mount(el);
    else if (view === 'council') V8Panels.renderCouncil(el);
    else if (view === 'kouki') V8Panels.renderKouki(el);
    else if (view === 'tech') V8Panels.renderTech(el);
    else if (view === 'dex') V8Panels.renderDex(el);
    else if (view === 'war') V8War.mount(el);
    else if (view === 'duel') V8Duel.mount(el);
    updateHUD();
  }

  function showTitle() {
    document.getElementById('title-screen').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
  }

  function enterGame() {
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    updateHUD();
    go('town');
  }

  function renderHeroButtons() {
    document.querySelectorAll('.sc-card').forEach(card => {
      const sc = card.dataset.sc;
      card.classList.toggle('sel', sc === selScenario);
      const box = card.querySelector('.sc-heroes');
      box.innerHTML = HERO_PRESETS[sc].map(h =>
        `<button class="sc-hero-btn ${h.id===selHeroId?'active':''}" data-sc="${sc}" data-hid="${h.id}">
          <img src="${h.img}" alt="${h.name}"/>${h.name}
        </button>`
      ).join('');
    });
    document.querySelectorAll('.sc-hero-btn').forEach(btn => {
      btn.onclick = ev => {
        ev.stopPropagation();
        selScenario = btn.dataset.sc;
        selHeroId = btn.dataset.hid;
        V8Audio.click();
        renderHeroButtons();
      };
    });
  }

  async function init() {
    try {
      await V8.loadData();
    } catch (err) {
      document.getElementById('title-status').textContent = '資料載入失敗：' + err.message;
      return;
    }
    const cnt = V8.getData().meta.counts;
    document.getElementById('title-status').textContent = `已載入：人物 ${cnt.characters} 位｜兵種 ${cnt.troops} 種｜國數 ${cnt.kuni} 國｜奧義 ${cnt.tkArts} 招｜技術 ${cnt.techs} 系`;

    renderHeroButtons();
    document.querySelectorAll('.sc-card').forEach(card => {
      card.onclick = () => {
        selScenario = card.dataset.sc;
        selHeroId = HERO_PRESETS[selScenario][0].id;
        V8Audio.click();
        renderHeroButtons();
      };
    });

    document.getElementById('btn-start').onclick = () => {
      V8Audio.drum();
      V8.newGame({ scenario: selScenario, heroId: selHeroId });
      enterGame();
    };
    const contBtn = document.getElementById('btn-continue');
    contBtn.disabled = !V8.hasSlot(0);
    contBtn.onclick = () => {
      if (V8.loadFromSlot(0)) { V8Audio.click(); enterGame(); }
    };

    document.querySelectorAll('.nav-btn').forEach(b => {
      b.onclick = () => { V8Audio.click(); go(b.dataset.go); };
    });
    document.getElementById('btn-save-modal').onclick = () => { V8Audio.click(); V8Panels.openSaveModal(); };
    document.getElementById('btn-audio').onclick = e => {
      const m = V8Audio.toggleMute();
      e.currentTarget.textContent = m ? '🔇' : '🔊';
    };
    document.getElementById('modal-close').onclick = () => V8Panels.closeModal();
    document.getElementById('modal-backdrop').onclick = e => { if (e.target.id === 'modal-backdrop') V8Panels.closeModal(); };
    V8.on(() => updateHUD());
  }

  document.addEventListener('DOMContentLoaded', init);
  return { go, showTitle, enterGame, updateHUD };
})();
