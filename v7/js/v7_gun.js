/* v8.52 軍團：主城評定領兵，帶著走、自己決定打哪裡；家臣可另帶一隊。狀態 flags.gun。Monica（Sonnet 5.6）撰寫，總教練審改。 */
(function(){
'use strict';

let G = null;
let R = function(){};
let ui = null;

const OV = 'gn-ov';
const FOODS = [20, 40, 60];
const MIN_MEN = 80;
const KEEP = 100;

/* ───────── 基本工具 ───────── */
function S(){ return G && G.state ? G.state : null; }
function flags(s){ return s.flags || (s.flags = {}); }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function num(v, d){ const n = Number(v); return Number.isFinite(n) ? n : d; }
function esc(t){
  return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
function safe(fn, d){ try { const v = fn(); return v === undefined ? d : v; } catch(e){ return d; } }
function log(t){ safe(function(){ G._pushLog(t); }); }
function toast(t){ safe(function(){ window.V7Hyojo.toast(t); }); }
function redraw(){ safe(function(){ R(); }); }
function refreshMap(){ safe(function(){ window.V7Map.refresh(); }); }

function node(k){ return safe(function(){ return window.V7Kuni.K.by[k]; }, null) || null; }
function kname(k){ const n = node(k); return n ? n.n : '不明之地'; }
function castle(k){ const n = node(k); return n ? (n.castle || n.n) : '不明之城'; }
function allK(){ return safe(function(){ return Object.keys(window.V7Kuni.K.by).map(Number); }, []); }
function nbrs(k){ return (safe(function(){ return window.V7Kuni.neighbors(k); }, []) || []).map(Number); }
function owner(s, k){ return safe(function(){ return window.V7Kuni.owner(s, k); }, null); }
function myFac(s){ return safe(function(){ return window.V7Kuni.myFac(s); }, null); }
function rank(s){ return num(safe(function(){ return window.V7Axis.cmdRank(s); }, 0), 0); }
function home(s){ return safe(function(){ return window.V7Axis.home(s); }, null); }
function here(s){ return num(flags(s).kuni, 0); }

function ours(s, k){
  const o = owner(s, k);
  const f = myFac(s);
  return o === -1 || (f !== null && f >= 0 && o === f);
}
function allied(s, k){
  const o = owner(s, k);
  if (o === null || o < 0) return false;
  return !!(((flags(s).dipl || {}).ally || {})[o]);
}
function hostile(s, k){ return !!node(k) && !ours(s, k) && !allied(s, k); }
function sortieOk(s, k){ return !!safe(function(){ return window.V7Axis.sortieInfo(s, k).ok; }, false); }

function canAtk(s, k){ return hostile(s, k) && (sortieOk(s, k) || rank(s) >= 5); } /* 部將以上帶著軍團，走得到的敵城都能打；侍大將仍要有主命 */

function ch(id){ return safe(function(){ return G.getCharacterById(id); }, null) || null; }
function heroName(){ return safe(function(){ return window.V7Hero.name(); }, '') || '主公'; }
function heroCid(){ return safe(function(){ return window.V7Hero.cid(); }, null); }
function pname(id){
  if (id === 'player') return heroName();
  const c = ch(id);
  return c ? c.name : '無名之將';
}
function faceUrl(id){
  if (id === 'player') return safe(function(){ return window.V7Hero.img(); }, '') || '';
  return safe(function(){ return window.V7Axis.face(id); }, '') || '';
}
function faceHtml(id, w, h){
  return safe(function(){ return window.V7Pic.face(faceUrl(id), w, h); }, '') || '';
}

/* ───────── 狀態 ───────── */
function gun(s){
  const f = flags(s);
  if (!f.gun || typeof f.gun !== 'object') f.gun = { n:0, L:[] };
  if (!Array.isArray(f.gun.L)) f.gun.L = [];
  f.gun.n = num(f.gun.n, 0);
  return f.gun;
}
function list(s){ return s ? gun(s).L : []; }
function normId(id){ return String(id == null ? '' : id).replace(/^corps:/, '').replace(/^c(?=g)/, ''); }
function find(s, id){
  const key = normId(id);
  return list(s).find(function(g){ return g.id === key; }) || null;
}
function remove(s, g){
  const L = list(s);
  const i = L.indexOf(g);
  if (i >= 0) L.splice(i, 1);
}
function lead(s){
  if (!s) return null;
  return list(s).find(function(g){ return g.who === 'player'; }) || null;
}
function ids(s){
  const out = [];
  list(s).forEach(function(g){
    [g.who].concat(g.cmd || []).forEach(function(id){
      if (id !== 'player' && id != null && out.indexOf(id) < 0) out.push(id);
    });
  });
  return out;
}
function retainers(s){
  const me = heroCid();
  const out = [];
  (((flags(s).ret || {}).list) || []).forEach(function(r){
    if (!r || r.id == null || r.id === me || out.indexOf(r.id) >= 0) return;
    if (ch(r.id)) out.push(r.id);
  });
  return out;
}
function deputies(s){ /* 副將：家臣，加上主城裡的同僚（不含家主） */
  const out = retainers(s), f = myFac(s), me = heroCid();
  if (f !== null && f >= 0) (safe(function(){ return window.V7Kuni.garrison(s, home(s), 12, f); }, []) || []).forEach(function(c){
    if (out.length < 12 && c.id !== me && out.indexOf(c.id) < 0 && c.id !== window.V7Kuni.lordOf(f) && window.V7Kuni.affil(c) === f) out.push(c.id);
  });
  return out;
}
function lands(s){
  const conq = flags(s).conq || {};
  return allK().filter(function(k){ return !!conq[k] && !!node(k); });
}
function dom(s, k){
  return safe(function(){ return window.V7Naisei.dom(s, k); }, null) || null;
}
function spare(s, k){
  const d = dom(s, k);
  return d ? Math.max(0, Math.floor(num(d.t, 0)) - KEEP) : 0;
}

/* ───────── 出陣條件與建立 ───────── */
function baseCan(s){
  if (!s) return { ok:false, why:'尚無遊戲資料' };
  if (rank(s) < 4) return { ok:false, why:'身分尚不足以領兵' };
  if (flags(s).camp) return { ok:false, why:'合戰進行中' };
  const h = home(s);
  if (h === null || h === undefined || here(s) !== Number(h)) return { ok:false, why:'須回到主城評定方可領兵' };
  return { ok:true, why:'' };
}
function can(s){
  const b = baseCan(s);
  if (!b.ok) return b;
  if (lead(s)) return { ok:false, why:'你已親率一支軍團' };
  return { ok:true, why:'' };
}
function retCap(s){
  if (myFac(s) === -1) return Math.min(3, lands(s).length);
  return rank(s) >= 6 ? 1 : 0;
}
function retFree(s){
  const used = list(s).filter(function(g){ return g.who !== 'player'; }).length;
  return Math.max(0, retCap(s) - used);
}
function maxDeputy(s){ return clamp(rank(s) - 3, 0, 4); }
function lentFor(s){
  const f = myFac(s);
  return (f !== null && f >= 0) ? 300 + rank(s) * 150 : 0;
}
function priceNew(men, days, lent){
  return Math.max(0, Math.round((men * days - lent * Math.min(days, 20)) / 200 * 0.5));
}
function priceAdd(men, days){
  return Math.max(0, Math.round(men / 200 * days * 0.5));
}
function plan(s, o){
  const from = {};
  let mine = 0;
  const own = (o && o.own) || {};
  lands(s).forEach(function(k){
    const n = clamp(Math.floor(num(own[k], 0)), 0, spare(s, k));
    if (n > 0){ from[k] = n; mine += n; }
  });
  const lent = lentFor(s);
  const days = FOODS.indexOf(Number(o && o.food)) >= 0 ? Number(o.food) : 20;
  const men = lent + mine;
  return { from:from, lent:lent, men:men, days:days, cost:priceNew(men, days, lent) };
}
function raise(s, o){
  o = o || {};
  const who = o.who == null ? 'player' : o.who;
  const chk = who === 'player' ? can(s) : baseCan(s);
  if (!chk.ok) return { ok:false, why:chk.why };
  const rets = retainers(s);
  const taken = ids(s);
  if (who !== 'player'){
    if (retFree(s) <= 0) return { ok:false, why:'家臣軍團已無名額' };
    if (rets.indexOf(who) < 0 || taken.indexOf(who) >= 0) return { ok:false, why:'此人無法帶兵' };
  }
  const cmd = [];
  const wanted = Array.isArray(o.cmd) ? o.cmd : [];
  for (let i = 0; i < wanted.length; i++){
    const id = wanted[i];
    if (id === who || cmd.indexOf(id) >= 0) continue;
    if (deputies(s).indexOf(id) < 0 || taken.indexOf(id) >= 0) return { ok:false, why:pname(id) + '無法擔任副將' };
    cmd.push(id);
  }
  if (cmd.length > maxDeputy(s)) return { ok:false, why:'副將人數超過上限' };
  const p = plan(s, o);
  if (p.men < MIN_MEN) return { ok:false, why:'兵數不足' + MIN_MEN + '人，無法成軍' };
  if (num(s.gold, 0) < p.cost) return { ok:false, why:'軍資不足，需 ' + p.cost + ' 貫' };

  Object.keys(p.from).forEach(function(k){
    const d = dom(s, Number(k));
    d.t = num(d.t, 0) - p.from[k];
  });
  s.gold = num(s.gold, 0) - p.cost;
  const box = gun(s);
  box.n += 1;
  const g = {
    id:'g' + box.n, who:who, cmd:cmd, men:p.men, max:p.men, lent:p.lent, lf:myFac(s),
    from:p.from, food:p.days, mor:80, at:here(s), seq:[], i:0, d:0, n:1,
    tgt:null, st:'hold', sg:0
  };
  box.L.push(g);
  log('【出陣】' + pname(who) + '率兵 ' + g.men + ' 人，自' + castle(g.at) + '整軍出發，攜糧 ' + p.days + ' 日。');
  return { ok:true, why:'', g:g };
}

/* ───────── 解散與潰散 ───────── */
function disband(s, id){
  const g = s ? find(s, id) : null;
  if (!g) return false;
  const ratio = g.max > 0 ? clamp(g.men / g.max, 0, 1) : 0;
  const conq = flags(s).conq || {};
  Object.keys(g.from || {}).forEach(function(k){
    if (!conq[k]) return;
    const d = dom(s, Number(k));
    if (d) d.t = num(d.t, 0) + Math.floor(num(g.from[k], 0) * ratio);
  });
  remove(s, g);
  log('【歸建】' + pname(g.who) + '的軍團解散。');
  return true;
}
function rout(s, g, why){
  remove(s, g);
  const t = '【潰散】' + pname(g.who) + '的軍團' + why + '，兵卒四散。';
  log(t);
  toast(t);
}
function broken(s, g){
  if (g.men < MIN_MEN){ rout(s, g, '兵力耗盡'); return true; }
  if (g.mor <= 0){ rout(s, g, '士氣崩潰'); return true; }
  return false;
}

/* ───────── 每日推進 ───────── */
function legDays(a, b){
  return Math.max(1, Math.ceil(num(safe(function(){ return window.V7Roads.legDays(a, b); }, 1), 1)));
}
function halt(g){
  g.st = 'hold';
  g.seq = [];
  g.i = 0;
  g.d = 0;
  g.n = 1;
  g.tgt = null;
  g.sg = 0;
}
function arrive(s, g){
  const k = g.at;
  halt(g);
  if (hostile(s, k)){
    g.st = 'siege';
    g.tgt = k;
    log('【圍城】' + pname(g.who) + '軍包圍' + castle(k) + '。');
  } else {
    log('【抵達】' + pname(g.who) + '軍抵達' + castle(k) + '。');
  }
}
function march(s, g){
  if (!Array.isArray(g.seq) || g.seq.length < 2 || g.i >= g.seq.length - 1){ halt(g); return; }
  g.d += 1;
  if (g.d < g.n) return;
  g.i += 1;
  g.at = g.seq[g.i];
  g.d = 0;
  if (g.i >= g.seq.length - 1 || hostile(s, g.at)) arrive(s, g); /* 敵城擋在路上，先圍住它 */
  else g.n = legDays(g.seq[g.i], g.seq[g.i + 1]);
}
function siege(s, g){
  const k = g.at;
  if (!hostile(s, k)){ halt(g); return; }
  g.sg += 1;
  if (g.sg < 6) return;
  const c = ch(g.who);
  const lead1 = c ? num(c['統御'], 60) : 60;
  const def = num(safe(function(){ return window.V7Walk ? window.V7Walk.def(s, k) : 0; }, 0), 0);
  const p = clamp(0.45 + (g.men - 900) / 3000 + (lead1 - 60) / 150 - def, 0.08, 0.9);
  if (Math.random() < p){
    const from = owner(s, k);
    halt(g);
    g.men = Math.floor(g.men * 0.8);
    g.mor = clamp(g.mor + 10, 0, 115);
    const t = '【克城】' + pname(g.who) + '軍攻陷' + castle(k) + '。';
    log(t);
    toast(t);
    safe(function(){ if (window.V7Rissin) window.V7Rissin.note(s, 'castle'); });
    safe(function(){
      window.dispatchEvent(new CustomEvent('v7siege', {
        detail:{ mapId:'gun', kuni:k, from:from, role:'atk', won:true, core:G }
      }));
    });
    broken(s, g);
    return;
  }
  halt(g);
  g.men = Math.floor(g.men * 0.6);
  g.mor = clamp(g.mor - 25, 0, 115);
  log('【敗退】' + pname(g.who) + '軍攻' + castle(k) + '不克。');
  if (broken(s, g)) return;
  const back = nbrs(k).filter(function(n){ return node(n) && ours(s, n); });
  if (!back.length){ rout(s, g, '退路斷絕'); return; }
  g.at = back[0];
  toast(pname(g.who) + '軍敗退至' + castle(g.at) + '。');
}
function tickOne(s, g){
  const mine = g.who === 'player';
  if (mine){
    g.at = here(s);
    if (flags(s).camp) return; /* 合戰中的耗糧由 after 結算 */
  }
  if (g.lent > 0){
    const f = myFac(s);
    if (f === null || (g.lf !== undefined && f !== g.lf)){
      toast(pname(g.who) + '軍的主家兵馬已收回，軍團解散。');
      disband(s, g.id);
      return;
    }
  }
  g.food -= 1;
  if (g.food < 0){
    g.food = 0;
    g.mor = clamp(g.mor - 4, 0, 115);
    g.men = Math.max(0, Math.floor(g.men * 0.98));
  }
  if (broken(s, g)) return;
  if (mine) return;
  if (g.st === 'march') march(s, g);
  else if (g.st === 'siege') siege(s, g);
}
function tick(s){
  if (!s || !s.flags || !s.flags.gun) return;
  list(s).slice().forEach(function(g){
    if (list(s).indexOf(g) < 0) return;
    safe(function(){ tickOne(s, g); });
  });
}

/* ───────── 合戰銜接 ───────── */
function camp(s, C){
  const g = s ? lead(s) : null;
  if (!g || !C) return false;
  const old = Array.isArray(C.cmd) ? C.cmd : [];
  function typeOf(id, d){
    const hit = old.find(function(x){ return x && x.cid === id; });
    return hit && hit.type !== undefined ? hit.type : d;
  }
  const me = heroCid();
  const first = old.find(function(x){ return x && (x.cid === 'player' || (me !== null && x.cid === me)); });
  const cmd = [{ cid:'player', type:first && first.type !== undefined ? first.type : '足輕' }];
  (g.cmd || []).forEach(function(id){
    if (ch(id)) cmd.push({ cid:id, type:typeOf(id, '足輕') });
  });
  const cap = num(C.n, cmd.length);
  C.gun = g.id;
  C.lent = g.men;
  C.men = { own:0, hire:0 };
  C.food = Math.max(g.food, 1);
  C.cmd = cmd.slice(0, Math.max(0, cap));
  return true;
}
function after(s, C, men, won){
  const g = s && C && C.gun ? find(s, C.gun) : null;
  if (!g) return false;
  g.men = clamp(Math.floor(num(men, g.men)), 0, g.men);
  g.mor = clamp(g.mor + (won ? 10 : -25), 0, 115);
  g.food = Math.max(0, g.food - Math.max(0, Math.floor(num(C.day, 0))));
  g.at = here(s);
  if (g.men < MIN_MEN){
    toast('軍團殘兵不足 ' + MIN_MEN + ' 人，就地解散。');
    disband(s, g.id);
  }
  return true;
}

/* ───────── 地圖圖示 ───────── */
function tokens(s, on){
  const out = [];
  list(s).forEach(function(g){
    if (g.who === 'player') return;
    if (typeof on === 'function' && !safe(function(){ return on(g.at); }, false)) return;
    const a = node(g.at);
    if (!a) return;
    let x = a.x, y = a.y, ex = a.x;
    if (g.st === 'march' && g.seq && g.seq.length > g.i + 1){
      const p = safe(function(){ return window.V7Map.along(g.seq[g.i], g.seq[g.i + 1], g.d / (g.n || 1)); }, null);
      if (p){ x = p[0]; y = p[1]; }
      const nx = node(g.seq[g.i + 1]);
      if (nx) ex = nx.x;
    }
    out.push({
      id:'c' + g.id, d:'corps:' + g.id, x:x, y:y, army:3, face:faceUrl(g.who),
      n:pname(g.who) + '軍 ' + g.men, col:'#ffd23a',
      ic:g.st === 'siege' ? '圍' : g.st === 'march' ? '軍' : '駐', ex:ex
    });
  });
  return out;
}

/* ───────── 樣式 ───────── */
function css(){
  if (typeof document === 'undefined' || document.getElementById('gn-style')) return;
  const el = document.createElement('style');
  el.id = 'gn-style';
  el.textContent = [
    '#gn-ov{position:fixed;inset:0;z-index:8500;background:linear-gradient(rgba(10,8,6,.55),rgba(10,8,6,.8)),url(../assets/art2/bg/bg_council_jp.webp) center/cover;overflow-y:auto;color:#f3ead7;padding:10px;box-sizing:border-box}',
    '#gn-ov *{box-sizing:border-box}',
    '.gn-box{max-width:560px;margin:0 auto;background:#241d16;border:2px solid #8a6d3b;border-radius:10px;padding:12px}',
    '.gn-head{display:flex;gap:10px;align-items:center;margin-bottom:10px}',
    '.gn-say{flex:1;min-width:0;background:#332a20;border-radius:8px;padding:8px;line-height:1.6}',
    '.gn-h{font-weight:bold;color:#ffd23a;margin:12px 0 6px}',
    '.gn-row{display:flex;flex-wrap:wrap;gap:6px}',
    '.gn-pick{background:#332a20;color:#f3ead7;border:2px solid #5a4a33;border-radius:8px;padding:5px;min-width:72px;max-width:104px;font-size:13px;cursor:pointer;display:flex;flex-direction:column;align-items:center}',
    '.gn-pick.gn-on{border-color:#ffd23a;background:#4a3a1e}',
    '.gn-pick:disabled{opacity:.35;cursor:default}',
    '.gn-land{margin-bottom:8px;font-size:14px}',
    '.gn-land input{width:100%}',
    '.gn-sum{background:#332a20;border-radius:8px;padding:8px;margin-top:12px;line-height:1.7}',
    '.gn-btn{background:#7a3b22;color:#fff;border:1px solid #c79a4a;border-radius:6px;padding:8px 14px;font-size:15px;cursor:pointer}',
    '.gn-btn:disabled{opacity:.4;cursor:default}',
    '.gn-foot{display:flex;gap:10px;justify-content:flex-end;margin-top:12px}',
    '.gn-info{line-height:1.6}',
    '.gn-info .gn-head{margin-bottom:6px}',
    '.gn-sel{max-width:100%;padding:6px;font-size:14px}',
    '.gn-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'
  ].join('\n');
  document.head.appendChild(el);
}

/* ───────── 領兵畫面 ───────── */
function closeOv(){
  const el = document.getElementById(OV);
  if (el && el.parentNode) el.parentNode.removeChild(el);
  ui = null;
}
function speech(s){
  const f = myFac(s);
  if (f !== null && f >= 0){
    const lid = safe(function(){ return window.V7Kuni.lordOf(f); }, null);
    if (lid !== null && lid !== heroCid() && ch(lid)){
      return { id:lid, name:pname(lid), text:'「' + heroName() + '，兵馬交付於你。進退之機，切莫輕忽。」' };
    }
  }
  return { id:'player', name:heroName(), text:'「諸將聽令，整備兵糧，此番由我方決定戰場！」' };
}
function pickBtn(attr, id, on, off, note){
  return '<button type="button" class="gn-pick' + (on ? ' gn-on' : '') + '" data-gnu="' + attr + '" data-id="' + esc(id) + '"' +
    (off ? ' disabled' : '') + '>' + faceHtml(id, 48, 56) + '<span>' + esc(pname(id)) + '</span>' +
    (note ? '<small>' + esc(note) + '</small>' : '') + '</button>';
}
function draw(s){
  const ov = document.getElementById(OV);
  if (!ov || !ui) return;
  const top = ov.scrollTop;
  const rets = retainers(s);
  const taken = ids(s);
  const selfOk = can(s).ok;
  const free = retFree(s);
  const md = maxDeputy(s);
  const sp = speech(s);

  let h = '<div class="gn-box"><div class="gn-head">' + faceHtml(sp.id, 64, 76) +
    '<div class="gn-say"><b>' + esc(sp.name) + '</b><br>' + esc(sp.text) + '</div></div>';

  h += '<div class="gn-h">由誰帶兵</div><div class="gn-row">';
  h += pickBtn('who', 'player', ui.who === 'player', !selfOk, selfOk ? '親征' : '已領兵');
  if (free > 0){
    rets.forEach(function(id){
      h += pickBtn('who', id, ui.who === id, taken.indexOf(id) >= 0, taken.indexOf(id) >= 0 ? '出陣中' : '');
    });
  }
  h += '</div>';

  h += '<div class="gn-h">副將（' + ui.cmd.length + '／' + md + '）</div><div class="gn-row">';
  const cands = deputies(s).filter(function(id){ return id !== ui.who; });
  if (!cands.length) h += '<span>目前沒有可任命的人。</span>';
  cands.forEach(function(id){
    const on = ui.cmd.indexOf(id) >= 0;
    const busy = taken.indexOf(id) >= 0;
    h += pickBtn('dep', id, on, busy || (!on && ui.cmd.length >= md), busy ? '出陣中' : '');
  });
  h += '</div>';

  h += '<div class="gn-h">兵力</div><div>主家撥兵：' + lentFor(s) + ' 人</div>';
  const ls = lands(s).filter(function(k){ return spare(s, k) > 0; });
  if (!ls.length) h += '<div>沒有可抽調的領地兵（每國至少留守 ' + KEEP + ' 人）。</div>';
  ls.forEach(function(k){
    const m = spare(s, k);
    const v = clamp(num(ui.own[k], 0), 0, m);
    h += '<div class="gn-land">' + esc(kname(k)) + '：抽調 <b id="gn-v' + k + '">' + v + '</b>／' + m + ' 人' +
      '<input type="range" min="0" max="' + m + '" step="1" value="' + v + '" data-gnr="' + k + '"></div>';
  });

  h += '<div class="gn-h">軍糧</div><div class="gn-row">';
  FOODS.forEach(function(d){
    h += '<button type="button" class="gn-pick' + (ui.food === d ? ' gn-on' : '') + '" data-gnu="food" data-id="' + d + '">' + d + ' 日</button>';
  });
  h += '</div><div class="gn-sum" id="gn-sum"></div>';
  h += '<div class="gn-foot"><button type="button" class="gn-btn" data-gnu="no">作罷</button>' +
    '<button type="button" class="gn-btn" id="gn-go" data-gnu="go">出陣</button></div></div>';

  ov.innerHTML = h;
  ov.scrollTop = top;
  sum(s);

  ov.querySelectorAll('[data-gnr]').forEach(function(el){
    el.oninput = function(){
      const k = el.getAttribute('data-gnr');
      ui.own[k] = num(el.value, 0);
      const v = document.getElementById('gn-v' + k);
      if (v) v.textContent = String(ui.own[k]);
      sum(s);
    };
  });
  ov.querySelectorAll('[data-gnu]').forEach(function(el){
    el.onclick = function(){ press(s, el.getAttribute('data-gnu'), el.getAttribute('data-id')); };
  });
}
function sum(s){
  const box = document.getElementById('gn-sum');
  const go = document.getElementById('gn-go');
  if (!box || !ui) return;
  const p = plan(s, ui);
  const gold = num(s.gold, 0);
  let warn = '';
  if (p.men < MIN_MEN) warn = '兵數不足 ' + MIN_MEN + ' 人';
  else if (gold < p.cost) warn = '軍資不足';
  box.innerHTML = '出陣兵數：<b>' + p.men + '</b> 人<br>軍糧費用：<b>' + p.cost + '</b> 貫（現有 ' + Math.floor(gold) + ' 貫）' +
    (p.lent > 0 ? '<br><small>主家撥兵的前 20 日軍糧免費</small>' : '') +
    (warn ? '<br><b>' + warn + '</b>' : '');
  if (go) go.disabled = !!warn;
}
function press(s, act, raw){
  if (!ui) return;
  const rid = deputies(s).find(function(x){ return String(x) === raw; });
  const id = raw === 'player' ? 'player' : rid;
  if (act === 'no'){ closeOv(); return; }
  if (act === 'go'){
    const r = raise(s, ui);
    if (!r.ok){ toast(r.why); return; }
    closeOv();
    redraw();
    safe(function(){ window.V7Map.open(null); });
    return;
  }
  if (act === 'who' && id !== undefined){
    ui.who = id;
    ui.cmd = ui.cmd.filter(function(x){ return x !== id; });
  } else if (act === 'dep' && id !== undefined){
    const i = ui.cmd.indexOf(id);
    if (i >= 0) ui.cmd.splice(i, 1);
    else if (ui.cmd.length < maxDeputy(s)) ui.cmd.push(id);
  } else if (act === 'food'){
    ui.food = Number(raw);
  }
  draw(s);
}
function marshal(){
  const s = S();
  if (!s || document.getElementById(OV)) return;
  const b = baseCan(s);
  if (!b.ok){ toast(b.why); return; }
  const selfOk = can(s).ok;
  const taken = ids(s);
  const firstRet = retainers(s).find(function(id){ return taken.indexOf(id) < 0; });
  if (!selfOk && (retFree(s) <= 0 || firstRet === undefined)){ toast('目前無法再組軍團'); return; }
  css();
  ui = { who:selfOk ? 'player' : firstRet, cmd:[], own:{}, food:20 };
  const ov = document.createElement('div');
  ov.id = OV;
  document.body.appendChild(ov);
  draw(s);
}

/* ───────── 資訊欄與命令 ───────── */
function btn(act, label, off){
  return '<button type="button" class="gn-btn" data-gn="' + esc(act) + '"' + (off ? ' disabled' : '') + '>' + esc(label) + '</button>';
}
function targets(s, g){
  const mine = allK().filter(function(k){ return node(k) && ours(s, k); });
  const foe = [];
  mine.forEach(function(k){
    nbrs(k).forEach(function(n){
      if (hostile(s, n) && foe.indexOf(n) < 0) foe.push(n);
    });
  });
  return {
    mine:mine.filter(function(k){ return !(k === g.at && g.st === 'hold'); }),
    foe:foe
  };
}
function info(s, id){
  css();
  const g = s ? find(s, id) : null;
  if (!g) return '<div class="gn-info">此軍團已不存在。</div>';
  const mine = g.who === 'player';
  const at = mine ? here(s) : g.at;
  const lock = !!flags(s).camp;
  let state = '駐紮中';
  if (!mine && g.st === 'march') state = '行軍中，目標：' + castle(g.tgt);
  if (!mine && g.st === 'siege') state = '圍城中（第 ' + g.sg + '／6 日）';
  if (mine) state = '隨你行動';

  let h = '<div class="gn-info"><div class="gn-head">' + faceHtml(g.who, 56, 66) +
    '<div><b>' + esc(pname(g.who)) + '軍</b><br>帶兵者：' + esc(pname(g.who)) + '</div></div>';
  if (g.cmd && g.cmd.length) h += '<div>副將：' + esc(g.cmd.map(pname).join('、')) + '</div>';
  h += '<div>兵數：' + g.men + '／' + g.max + '</div>' +
    '<div>士氣：' + Math.round(g.mor) + '　軍糧：' + g.food + ' 日</div>' +
    '<div>位置：' + esc(kname(at)) + '（' + esc(castle(at)) + '）</div>' +
    '<div>狀態：' + esc(state) + '</div>';

  if (mine){
    h += '<div class="gn-acts">';
    [at].concat(nbrs(at)).forEach(function(k){
      if (canAtk(s, k)) h += btn('atk:' + g.id + ',' + k, '攻打' + castle(k), lock);
    });
    if (ours(s, at)){
      const add = clamp(60 - g.food, 0, 20);
      const cost = priceAdd(g.men, add);
      h += btn('food:' + g.id, add > 0 ? '補糧 ' + add + ' 日（' + cost + ' 貫）' : '軍糧已滿', lock || add <= 0 || num(s.gold, 0) < cost);
      h += btn('dis:' + g.id, '解散歸建', lock);
    }
    h += '</div>';
  } else {
    const t = targets(s, g);
    const opt = function(k, verb){
      return '<option value="' + k + '">' + verb + esc(castle(k)) + '（' + esc(kname(k)) + '）</option>';
    };
    h += '<div class="gn-acts"><select class="gn-sel" data-gn-sel="' + esc(g.id) + '">' +
      t.mine.map(function(k){ return opt(k, '前往 '); }).join('') +
      t.foe.map(function(k){ return opt(k, '攻打 '); }).join('') +
      '</select>' + btn('go:' + g.id, '下達命令', lock || !(t.mine.length + t.foe.length)) + '</div>';
    const h0 = home(s);
    h += '<div class="gn-acts">' + btn('stop:' + g.id, '停下', g.st === 'hold') +
      btn('back:' + g.id, '召回主城', h0 === null || h0 === undefined || (Number(h0) === g.at && g.st === 'hold')) +
      btn('dis:' + g.id, '解散', false) + '</div>';
  }
  return h + '</div>';
}
function done(){
  refreshMap();
  redraw();
}
function resupply(s, g){
  if (flags(s).camp || !ours(s, here(s))) return;
  const add = clamp(60 - g.food, 0, 20);
  if (add <= 0) return;
  const cost = priceAdd(g.men, add);
  if (num(s.gold, 0) < cost){ toast('軍資不足'); return; }
  s.gold = num(s.gold, 0) - cost;
  g.food += add;
  log('【補糧】軍團補充 ' + add + ' 日軍糧，支出 ' + cost + ' 貫。');
}
function askDisband(s, g){
  const id = g.id;
  const p = safe(function(){
    return window.V7Roads.ask({
      t:'解散軍團',
      d:'確定解散' + esc(pname(g.who)) + '軍？領地兵按殘存比例歸還，主家撥兵交回。',
      img:faceUrl(g.who),
      o:[['解散', 1], ['作罷', 0]]
    });
  }, null);
  if (!p) return;
  p.then(function(v){
    if (v !== 1) return;
    const now = S();
    const cur = now ? find(now, id) : null;
    if (!cur) return;
    if (cur.who === 'player' && !ours(now, here(now))){ toast('須在我方國內才能歸建'); return; }
    disband(now, id);
    done();
  }).catch(function(){});
}
function order(s, id, k){
  const g = s ? find(s, id) : null;
  k = Number(k);
  if (!g || !node(k) || flags(s).camp) return false;

  if (g.who === 'player'){
    const at = here(s);
    g.at = at;
    if ((k === at || nbrs(at).indexOf(k) >= 0) && canAtk(s, k)){
      safe(function(){ window.V7Campaign.open(k, 'atk'); });
      return true;
    }
    if (k === at) return false;
    const trip = safe(function(){ return window.V7Map.trip(k); }, null);
    if (trip && typeof trip.then === 'function'){
      trip.then(function(){
        const cur = find(s, g.id);
        if (cur) cur.at = here(s);
        refreshMap();
      }).catch(function(){});
    }
    return true;
  }

  if (g.st === 'siege' && g.at === k) return true;
  if (k === g.at){
    halt(g);
    if (hostile(s, k)){ g.st = 'siege'; g.tgt = k; }
    return true;
  }
  const path = safe(function(){ return window.V7Map.route(g.at, k); }, null);
  if (!path || path.length < 2){ toast('找不到通往' + castle(k) + '的道路'); return false; }
  halt(g);
  g.seq = path.slice();
  g.n = legDays(path[0], path[1]);
  g.tgt = k;
  g.st = 'march';
  log('【軍令】' + pname(g.who) + '軍向' + castle(k) + '進發。');
  return true;
}
function act(box, code){
  const s = S();
  if (!s) return;
  const cut = code.indexOf(':');
  const a = code.slice(0, cut);
  const arg = code.slice(cut + 1).split(',');
  const g = find(s, arg[0]);
  if (!g){ toast('此軍團已不存在'); done(); return; }
  if (a === 'atk'){
    order(s, g.id, arg[1]);
  } else if (a === 'food'){
    resupply(s, g);
  } else if (a === 'dis'){
    askDisband(s, g);
    return;
  } else if (a === 'go'){
    const sel = box.querySelector('[data-gn-sel="' + g.id + '"]');
    if (!sel || sel.value === '') return;
    order(s, g.id, sel.value);
  } else if (a === 'stop'){
    halt(g);
  } else if (a === 'back'){
    const h = home(s);
    if (h === null || h === undefined) return;
    order(s, g.id, h);
  }
  done();
}
function bind(box, id){
  if (!box || !box.querySelectorAll) return;
  const key = normId(id);
  box.querySelectorAll('[data-gn]').forEach(function(el){
    const code = el.getAttribute('data-gn') || '';
    const target = code.slice(code.indexOf(':') + 1).split(',')[0];
    if (key && target !== key) return;
    el.onclick = function(){ act(box, code); };
  });
}
function init(game, render){
  G = game;
  R = typeof render === 'function' ? render : function(){};
  css();
}

window.V7Gun = {
  init:init,
  can:can,
  marshal:marshal,
  lead:lead,
  ids:ids,
  tick:tick,
  camp:camp,
  after:after,
  tokens:tokens,
  info:info,
  bind:bind,
  order:order,
  canAtk:canAtk,
  disband:disband,
  get busy(){ return typeof document !== 'undefined' && !!document.getElementById(OV); },
  _dbg:{ raise:raise }
};
})();
