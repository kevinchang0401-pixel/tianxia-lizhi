/* js/v7_fxb.js — 合戰與單挑水墨淡彩動作特效模組（純 Canvas 2D、無圖片、ES2017） */
(function () {
  'use strict';

  var KINDS = [
    'slash',
    'slash3',
    'thrust',
    'volley',
    'arrowrain',
    'charge',
    'hit',
    'guard',
    'gate',
    'cannon',
    'smokebomb',
    'rally',
    'rout',
    'banner',
    'ink'
  ];

  var DUR = {
    slash: 0.35,
    slash3: 0.65,
    thrust: 0.32,
    volley: 0.75,
    arrowrain: 0.95,
    charge: 0.80,
    hit: 0.28,
    guard: 0.36,
    gate: 0.90,
    cannon: 1.10,
    smokebomb: 0.95,
    rally: 1.00,
    rout: 1.05,
    banner: 1.15,
    ink: 0.85
  };

  /* 基礎數學與緩動工具 */
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInQuad(t) {
    var u = clamp(t, 0, 1);
    return u * u;
  }

  function easeOutQuad(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u;
  }

  function smoothstep(t) {
    var u = clamp(t, 0, 1);
    return u * u * (3 - 2 * u);
  }

  /* 兩端自然淡入淡出包絡線（p=0 與 p=1 皆為 0） */
  function fadeEnv(p, inT, outT) {
    if (p <= 0 || p >= 1) return 0;
    var a = inT > 0 ? smoothstep(p / inT) : 1;
    var b = outT > 0 ? smoothstep((1 - p) / outT) : 1;
    return a < b ? a : b;
  }

  /* 固定種子亂數產生器（Mulberry32，絕不使用 Math.random） */
  function makeRng(seed) {
    var s = (seed | 0) + 0x6d2b79f5;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 水墨月牙筆觸：以雙二次貝茲曲線繪製入筆銳利、收筆漸細的弧光 */
  function drawBrushArc(ctx, r, a0, a1, thick) {
    if (a1 - a0 <= 0.02 || thick <= 0.2) return;
    var am = (a0 + a1) * 0.5;
    var half = (a1 - a0) * 0.5;
    var cosH = Math.cos(half);
    if (cosH < 0.35) cosH = 0.35;
    var x0 = Math.cos(a0) * r;
    var y0 = Math.sin(a0) * r;
    var x1 = Math.cos(a1) * r;
    var y1 = Math.sin(a1) * r;
    var rOut = (r + thick * 0.68) / cosH;
    var rIn = Math.max(2, r - thick * 0.52) / cosH;
    var cax = Math.cos(am);
    var cay = Math.sin(am);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cax * rOut, cay * rOut, x1, y1);
    ctx.quadraticCurveTo(cax * rIn, cay * rIn, x0, y0);
    ctx.closePath();
    ctx.fill();
  }

  /* 錐形筆勢直線（兩端粗細不同） */
  function drawTaperLine(ctx, x0, y0, x1, y1, w0, w1) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.5) return;
    var nx = -dy / len;
    var ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.closePath();
    ctx.fill();
  }

  /* 單道斬擊核心繪製（供 slash 與 slash3 共用，每道應使用獨立 rng） */
  function renderSlashCore(ctx, lp, rad, thick, tint, rng, isHeavy) {
    var env = fadeEnv(lp, 0.14, 0.36);
    if (env <= 0.001) return;

    var head = easeOutCubic(clamp(lp / 0.62, 0, 1));
    var tail = easeInQuad(clamp((lp - 0.14) / 0.86, 0, 1));
    var span = isHeavy ? 2.15 : 1.85;
    var startA = -span * 0.55;
    var a0 = startA + tail * span;
    var a1 = startA + head * span;

    /* 淡彩暈染外弧 */
    ctx.globalAlpha = 0.34 * env;
    ctx.fillStyle = tint;
    drawBrushArc(ctx, rad * 1.04, a0, a1, thick * 1.38);

    /* 主體濃墨筆觸 */
    ctx.globalAlpha = 0.92 * env;
    ctx.fillStyle = '#1b1a18';
    drawBrushArc(ctx, rad, a0, a1, thick);

    /* 飛白副弧 */
    ctx.globalAlpha = 0.48 * env;
    ctx.fillStyle = '#33312d';
    drawBrushArc(ctx, rad * 0.86, a0 + 0.08, a1 - 0.04, thick * 0.34);

    /* 刃口高光 */
    ctx.globalAlpha = 0.86 * env;
    ctx.fillStyle = '#f6f2e6';
    drawBrushArc(ctx, rad * 1.02, lerp(a0, a1, 0.35), a1, thick * 0.28);

    /* 飛濺墨點（單次批次填滿） */
    ctx.globalAlpha = 0.78 * env;
    ctx.fillStyle = '#1e1d1a';
    ctx.beginPath();
    var count = isHeavy ? 7 : 5;
    for (var i = 0; i < count; i++) {
      var frac = 0.2 + rng() * 0.78;
      var da = startA + frac * span;
      var dr = rad * (0.94 + rng() * 0.28) + lp * (10 + rng() * 14);
      var dx = Math.cos(da) * dr;
      var dy = Math.sin(da) * dr;
      var sr = (1.4 + rng() * 2.4) * (1 - lp * 0.45);
      if (sr > 0.3) {
        ctx.moveTo(dx + sr, dy);
        ctx.arc(dx, dy, sr, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  /* 1. slash：一道墨筆斬擊弧光 */
  function drawSlash(ctx, x, y, scale, p, rng, opt) {
    var tilt = (rng() - 0.5) * 0.5;
    var tint = opt.color || '#3d6e78';
    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);
    ctx.rotate(tilt);
    renderSlashCore(ctx, p, 58, 17, tint, rng, false);
  }

  /* 2. slash3：三連斬（每斬使用獨立子種子，避免亂數序列隨 p 漂移） */
  function drawSlash3(ctx, x, y, scale, p, rng, opt) {
    var tint = opt.color || '#3d6e78';
    var specs = [
      { s: 0.00, e: 0.50, ox: -10, oy: -12, ang: -0.38, flip: 1, r: 52, th: 14, heavy: false },
      { s: 0.22, e: 0.74, ox: 12, oy: 8, ang: 0.42, flip: -1, r: 56, th: 15, heavy: false },
      { s: 0.46, e: 1.00, ox: 2, oy: -2, ang: -0.06, flip: 1, r: 68, th: 20, heavy: true }
    ];
    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);
    for (var i = 0; i < 3; i++) {
      var sp = specs[i];
      var subSeed = (opt.seed ^ Math.imul(i + 1, 0x9e3779b1)) | 0;
      var subRng = makeRng(subSeed);
      var jitter = (subRng() - 0.5) * 0.16;
      var lp = (p - sp.s) / (sp.e - sp.s);
      if (lp > 0 && lp < 1) {
        ctx.save();
        try {
          ctx.translate(sp.ox, sp.oy);
          ctx.rotate(sp.ang + jitter);
          ctx.scale(1, sp.flip);
          renderSlashCore(ctx, lp, sp.r, sp.th, tint, subRng, sp.heavy);
        } finally {
          ctx.restore();
        }
      }
    }
  }

  /* 3. thrust：槍突刺的直線氣勢 */
  function drawThrust(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.10, 0.35);
    if (env <= 0.001) return;
    var prog = easeOutCubic(clamp(p / 0.52, 0, 1));
    var retract = easeInQuad(clamp((p - 0.2) / 0.8, 0, 1));
    var tint = opt.color || '#3d6e78';

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    var tailX = -56 + retract * 68;
    var tipX = -30 + prog * 124;

    /* 淡彩氣流 */
    ctx.globalAlpha = 0.35 * env;
    ctx.fillStyle = tint;
    drawTaperLine(ctx, tailX - 8, 0, tipX + 6, 0, 11, 1);

    /* 主體濃墨槍氣 */
    ctx.globalAlpha = 0.92 * env;
    ctx.fillStyle = '#1b1a18';
    drawTaperLine(ctx, tailX, 0, tipX, 0, 7.5, 0.8);

    /* 槍尖白光 */
    ctx.globalAlpha = 0.90 * env;
    ctx.fillStyle = '#f7f3e6';
    drawTaperLine(ctx, lerp(tailX, tipX, 0.28), 0, tipX + 2, 0, 3.2, 0.4);

    /* 破風氣環（2 層橢圓） */
    var ringT = easeOutQuad(clamp((p - 0.08) / 0.72, 0, 1));
    if (ringT > 0) {
      var rx1 = 4 + ringT * 12;
      var ry1 = 10 + ringT * 26;
      ctx.strokeStyle = '#1d1c1a';
      ctx.lineWidth = 2.6 * (1 - ringT * 0.5);
      ctx.globalAlpha = 0.72 * env;
      ctx.beginPath();
      ctx.ellipse(tipX - 24, 0, rx1, ry1, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = tint;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.55 * env;
      ctx.beginPath();
      ctx.ellipse(tipX - 42, 0, rx1 * 0.75, ry1 * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* 飛白速度線（批次） */
    ctx.strokeStyle = '#262420';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.62 * env;
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var sy = (rng() - 0.5) * 38;
      var sx0 = tailX + rng() * 34;
      var sx1 = tipX - rng() * 18;
      if (sx1 > sx0) {
        ctx.moveTo(sx0, sy);
        ctx.lineTo(sx1, sy);
      }
    }
    ctx.stroke();

    /* 墨點飛沫（批次） */
    ctx.fillStyle = '#1f1e1c';
    ctx.globalAlpha = 0.75 * env;
    ctx.beginPath();
    for (var j = 0; j < 5; j++) {
      var px = tipX - 18 + rng() * 28 + p * 14;
      var py = (rng() - 0.5) * 28 * (0.4 + p);
      var pr = (1.2 + rng() * 1.8) * (1 - p * 0.5);
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  /* 4. volley：鐵砲齊射的火光與白煙（沿橫排 5 把槍） */
  function drawVolley(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.25);
    if (env <= 0.001) return;
    var tint = opt.color || '#e09a38';

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    var guns = [];
    var i;
    for (i = 0; i < 5; i++) {
      guns.push({
        gx: (i - 2) * 24 + (rng() - 0.5) * 4,
        gy: (rng() - 0.5) * 6,
        delay: i * 0.025 + rng() * 0.045,
        drift: 16 + rng() * 18,
        rise: 18 + rng() * 22,
        rad: 11 + rng() * 7
      });
    }

    /* 第一層：淡墨灰底煙 */
    ctx.fillStyle = '#73706a';
    for (i = 0; i < 5; i++) {
      var g = guns[i];
      var lp = clamp((p - g.delay) / (1 - g.delay), 0, 1);
      if (lp <= 0) continue;
      var se = fadeEnv(lp, 0.14, 0.36);
      var sp = easeOutCubic(lp);
      ctx.globalAlpha = 0.36 * se * env;
      ctx.beginPath();
      ctx.arc(g.gx + 8 + sp * g.drift, g.gy - sp * g.rise, g.rad * (0.45 + sp * 1.15), 0, Math.PI * 2);
      ctx.fill();
    }

    /* 第二層：胡粉白煙 */
    ctx.fillStyle = '#efece2';
    for (i = 0; i < 5; i++) {
      var g2 = guns[i];
      var lp2 = clamp((p - g2.delay) / (1 - g2.delay), 0, 1);
      if (lp2 <= 0) continue;
      var se2 = fadeEnv(lp2, 0.12, 0.34);
      var sp2 = easeOutQuad(lp2);
      ctx.globalAlpha = 0.72 * se2 * env;
      ctx.beginPath();
      ctx.arc(g2.gx + 4 + sp2 * g2.drift * 0.75, g2.gy - sp2 * g2.rise * 0.85, g2.rad * (0.35 + sp2 * 0.92), 0, Math.PI * 2);
      ctx.fill();
    }

    /* 第三層：槍口火光（初期瞬間爆發） */
    for (i = 0; i < 5; i++) {
      var g3 = guns[i];
      var flp = (p - g3.delay) / 0.28;
      if (flp <= 0 || flp >= 1) continue;
      var fe = fadeEnv(flp, 0.18, 0.55);
      var flen = (22 + (i % 2) * 5) * easeOutCubic(flp);
      ctx.globalAlpha = 0.88 * fe;
      ctx.fillStyle = tint;
      drawTaperLine(ctx, g3.gx, g3.gy, g3.gx + flen, g3.gy - 3, 5.5, 0.6);

      ctx.globalAlpha = 0.95 * fe;
      ctx.fillStyle = '#fff9e6';
      drawTaperLine(ctx, g3.gx, g3.gy, g3.gx + flen * 0.65, g3.gy - 2, 2.8, 0.3);
    }
  }

  /* 5. arrowrain：從 (x, y) 飛到 (tx, ty) 的箭雨 */
  function drawArrowRain(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.18);
    if (env <= 0.001) return;

    var tx = typeof opt.tx === 'number' && isFinite(opt.tx) ? opt.tx : x + opt.dir * 200 * scale;
    var ty = typeof opt.ty === 'number' && isFinite(opt.ty) ? opt.ty : y + 18 * scale;
    var dist = Math.sqrt((tx - x) * (tx - x) + (ty - y) * (ty - y));
    var arcH = Math.max(58 * scale, dist * 0.34);
    var tint = opt.color || '#57534d';

    var count = 9;
    var arrows = [];
    var i;
    for (i = 0; i < count; i++) {
      var sx = x + (rng() - 0.5) * 36 * scale;
      var sy = y + (rng() - 0.5) * 20 * scale;
      var ex = tx + (rng() - 0.5) * 54 * scale;
      var ey = ty + (rng() - 0.5) * 24 * scale;
      var cx = (sx + ex) * 0.5;
      var cy = Math.min(sy, ey) - arcH * (0.85 + rng() * 0.3);
      var t0 = rng() * 0.30;
      var dur = 0.48 + rng() * 0.12;
      arrows.push({ sx: sx, sy: sy, cx: cx, cy: cy, ex: ex, ey: ey, t0: t0, dur: dur });
    }

    var arrowLen = 22 * scale;
    var trailLen = 34 * scale;
    var stuckLen = 14 * scale;

    /* 淡墨飛痕（批次） */
    ctx.strokeStyle = tint;
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.globalAlpha = 0.35 * env;
    ctx.beginPath();
    for (i = 0; i < count; i++) {
      var a = arrows[i];
      var u = (p - a.t0) / a.dur;
      if (u <= 0 || u >= 1) continue;
      var iu = 1 - u;
      var px = iu * iu * a.sx + 2 * iu * u * a.cx + u * u * a.ex;
      var py = iu * iu * a.sy + 2 * iu * u * a.cy + u * u * a.ey;
      var dx = 2 * iu * (a.cx - a.sx) + 2 * u * (a.ex - a.cx);
      var dy = 2 * iu * (a.cy - a.sy) + 2 * u * (a.ey - a.cy);
      var dl = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.moveTo(px, py);
      ctx.lineTo(px - (dx / dl) * trailLen, py - (dy / dl) * trailLen);
    }
    ctx.stroke();

    /* 濃墨箭身（批次） */
    ctx.strokeStyle = '#1b1a17';
    ctx.lineWidth = Math.max(1.2, 2.1 * scale);
    ctx.globalAlpha = 0.90 * env;
    ctx.beginPath();
    for (i = 0; i < count; i++) {
      var a2 = arrows[i];
      var u2 = (p - a2.t0) / a2.dur;
      if (u2 <= 0 || u2 >= 1) continue;
      var iu2 = 1 - u2;
      var px2 = iu2 * iu2 * a2.sx + 2 * iu2 * u2 * a2.cx + u2 * u2 * a2.ex;
      var py2 = iu2 * iu2 * a2.sy + 2 * iu2 * u2 * a2.cy + u2 * u2 * a2.ey;
      var dx2 = 2 * iu2 * (a2.cx - a2.sx) + 2 * u2 * (a2.ex - a2.cx);
      var dy2 = 2 * iu2 * (a2.cy - a2.sy) + 2 * u2 * (a2.ey - a2.cy);
      var dl2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
      ctx.moveTo(px2, py2);
      ctx.lineTo(px2 - (dx2 / dl2) * arrowLen, py2 - (dy2 / dl2) * arrowLen);
    }
    ctx.stroke();

    /* 落點揚塵（批次） */
    ctx.fillStyle = '#5c574f';
    ctx.globalAlpha = 0.52 * env;
    ctx.beginPath();
    for (i = 0; i < count; i++) {
      var a3 = arrows[i];
      var post = (p - (a3.t0 + a3.dur)) / 0.25;
      if (post <= 0 || post >= 1) continue;
      var pr = (3 + post * 10) * scale;
      ctx.moveTo(a3.ex + pr, a3.ey);
      ctx.arc(a3.ex, a3.ey, pr * (1 - post * 0.4), 0, Math.PI * 2);
    }
    ctx.fill();

    /* 落點箭尾插地（批次） */
    ctx.strokeStyle = '#24221e';
    ctx.lineWidth = Math.max(1.1, 1.8 * scale);
    ctx.globalAlpha = 0.78 * env;
    ctx.beginPath();
    for (i = 0; i < count; i++) {
      var a4 = arrows[i];
      if (p < a4.t0 + a4.dur) continue;
      var ldx = a4.ex - a4.cx;
      var ldy = a4.ey - a4.cy;
      var ldl = Math.sqrt(ldx * ldx + ldy * ldy) || 1;
      ctx.moveTo(a4.ex, a4.ey);
      ctx.lineTo(a4.ex - (ldx / ldl) * stuckLen, a4.ey - (ldy / ldl) * stuckLen);
    }
    ctx.stroke();
  }

  /* 6. charge：騎馬突擊的揚塵與速度線 */
  function drawCharge(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.12, 0.25);
    if (env <= 0.001) return;
    var tint = opt.color || '#8c6d46';
    var prog = easeOutQuad(p);

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    /* 前方突擊風壓楔形 */
    ctx.globalAlpha = 0.26 * env;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(56 + prog * 18, 0);
    ctx.quadraticCurveTo(10, -34, -36, -24);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-36, 24);
    ctx.quadraticCurveTo(10, 34, 56 + prog * 18, 0);
    ctx.closePath();
    ctx.fill();

    /* 蹄下揚塵（6 團） */
    for (var i = 0; i < 6; i++) {
      var bx = -10 - i * 15 - prog * (22 + rng() * 18);
      var by = 22 + (rng() - 0.5) * 10 - prog * (10 + rng() * 14);
      var br = (9 + rng() * 9) * (0.55 + prog * 0.75);
      ctx.fillStyle = i % 2 === 0 ? '#c9bea6' : '#807666';
      ctx.globalAlpha = (i % 2 === 0 ? 0.55 : 0.38) * env;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 濃墨速度線（批次） */
    ctx.strokeStyle = '#1d1c1a';
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.76 * env;
    ctx.beginPath();
    for (var j = 0; j < 5; j++) {
      var ly = -28 + j * 14 + (rng() - 0.5) * 6;
      var lx1 = 44 - rng() * 24 + prog * 18;
      var lx0 = lx1 - (42 + rng() * 48);
      ctx.moveTo(lx0, ly);
      ctx.lineTo(lx1, ly);
    }
    ctx.stroke();

    /* 淡墨細飛白線（批次） */
    ctx.strokeStyle = '#5e5950';
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.52 * env;
    ctx.beginPath();
    for (var k = 0; k < 4; k++) {
      var fy = -22 + k * 15 + (rng() - 0.5) * 5;
      var fx1 = 36 - rng() * 20 + prog * 24;
      var fx0 = fx1 - (35 + rng() * 38);
      ctx.moveTo(fx0, fy);
      ctx.lineTo(fx1, fy);
    }
    ctx.stroke();
  }

  /* 7. hit：命中的衝擊墨點（非血腥水墨爆散） */
  function drawHit(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.42);
    if (env <= 0.001) return;
    var prog = easeOutCubic(p);
    var tint = opt.color || '#3d6e78';

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    /* 外擴斷裂墨環 */
    var ringR = 12 + prog * 34;
    ctx.strokeStyle = tint;
    ctx.lineWidth = 3.4 * (1 - prog * 0.6);
    ctx.globalAlpha = 0.65 * env;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0.2, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 3.3, 5.7);
    ctx.stroke();

    /* 中心墨爆星芒 */
    var spikes = 8;
    ctx.fillStyle = '#1b1a18';
    ctx.globalAlpha = 0.90 * env;
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var ang = (i / (spikes * 2)) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      var rr = (i % 2 === 0) ? (14 + prog * 22 + rng() * 8) : (5 + prog * 5);
      var sx = Math.cos(ang) * rr;
      var sy = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();

    /* 瞬間紙白核心 */
    if (p < 0.42) {
      var coreA = fadeEnv(p / 0.42, 0.15, 0.65);
      ctx.fillStyle = '#f8f4e8';
      ctx.globalAlpha = 0.92 * coreA;
      ctx.beginPath();
      ctx.arc(0, 0, 9 * (1 - p * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }

    /* 四散墨點（批次） */
    ctx.fillStyle = '#1f1e1b';
    ctx.globalAlpha = 0.82 * env;
    ctx.beginPath();
    for (var j = 0; j < 10; j++) {
      var da = (j / 10) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      var dist = 10 + prog * (28 + rng() * 24);
      var dr = (1.6 + rng() * 2.6) * (1 - prog * 0.45);
      var dx = Math.cos(da) * dist;
      var dy = Math.sin(da) * dist;
      ctx.moveTo(dx + dr, dy);
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  /* 8. guard：格擋的火花與圓弧 */
  function drawGuard(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.32);
    if (env <= 0.001) return;
    var prog = easeOutCubic(p);
    var tint = opt.color || '#4a7c87';

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    /* 淡彩護盾圓弧 */
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.42 * env;
    drawBrushArc(ctx, 36 + prog * 8, -1.18, 1.18, 13 * (1 - prog * 0.35));

    /* 濃墨堅壁弧 */
    ctx.fillStyle = '#1c1b18';
    ctx.globalAlpha = 0.88 * env;
    drawBrushArc(ctx, 34 + prog * 6, -1.08, 1.08, 8.5 * (1 - prog * 0.3));

    /* 內緣亮金白光 */
    ctx.fillStyle = '#faf3dc';
    ctx.globalAlpha = 0.90 * env;
    drawBrushArc(ctx, 37 + prog * 6, -0.82, 0.82, 3.2);

    /* 外擴反震氣圈 */
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.2 * (1 - prog * 0.6);
    ctx.globalAlpha = 0.55 * env;
    ctx.beginPath();
    ctx.arc(0, 0, 42 + prog * 24, -0.95, 0.95);
    ctx.stroke();

    /* 彈飛金色火花（批次） */
    ctx.strokeStyle = '#e8b339';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.92 * env;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = (rng() - 0.5) * 2.2;
      var d0 = 26 + prog * (16 + rng() * 24);
      var d1 = d0 + (8 + rng() * 12) * (1 - prog * 0.5);
      ctx.moveTo(Math.cos(ang) * d0, Math.sin(ang) * d0);
      ctx.lineTo(Math.cos(ang) * d1, Math.sin(ang) * d1);
    }
    ctx.stroke();

    /* 亮白火花核心點（批次） */
    ctx.fillStyle = '#fff9e6';
    ctx.globalAlpha = 0.90 * env;
    ctx.beginPath();
    for (var j = 0; j < 5; j++) {
      var sa = (rng() - 0.5) * 1.8;
      var sd = 32 + prog * (14 + rng() * 20);
      var sx = Math.cos(sa) * sd;
      var sy = Math.sin(sa) * sd;
      ctx.moveTo(sx + 2.2, sy);
      ctx.arc(sx, sy, 2.2 * (1 - prog * 0.5), 0, Math.PI * 2);
    }
    ctx.fill();
  }

  /* 9. gate：城門被撞破的木片與塵 */
  function drawGate(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.24);
    if (env <= 0.001) return;
    var prog = easeOutCubic(p);

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    /* 撞擊揚塵（5 團水墨灰褐煙） */
    for (var i = 0; i < 5; i++) {
      var ang = (rng() - 0.5) * 2.4;
      var d = prog * (18 + rng() * 34);
      var r = (14 + rng() * 14) * (0.45 + prog * 0.85);
      ctx.fillStyle = i % 2 === 0 ? '#787166' : '#c7bca8';
      ctx.globalAlpha = (i % 2 === 0 ? 0.44 : 0.52) * env;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d - prog * 10, r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 飛散木片（8 塊含重力與旋轉） */
    for (var j = 0; j < 8; j++) {
      var vx = (22 + rng() * 68) * (rng() < 0.22 ? -0.45 : 1);
      var vy = -26 - rng() * 54;
      var px = vx * p;
      var py = vy * p + 72 * p * p;
      var rot = rng() * Math.PI * 2 + (rng() - 0.5) * 9 * p;
      var pw = 10 + rng() * 12;
      var ph = 3.2 + rng() * 3.5;

      ctx.save();
      try {
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.90 * env;
        ctx.fillStyle = j % 2 === 0 ? '#694a2c' : '#946e43';
        ctx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);
        ctx.strokeStyle = '#1f1b17';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-pw * 0.5, -ph * 0.5, pw, ph);
      } finally {
        ctx.restore();
      }
    }

    /* 初期裂紋衝擊線 */
    if (p < 0.4) {
      var ce = fadeEnv(p / 0.4, 0.15, 0.55);
      ctx.strokeStyle = '#1c1a17';
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.85 * ce;
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(4, -3);
      ctx.lineTo(-4, 8);
      ctx.lineTo(8, 22);
      ctx.stroke();
    }
  }

  /* 10. cannon：大筒的火光與落點爆塵 */
  function drawCannon(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.06, 0.20);
    if (env <= 0.001) return;

    var hasTx = typeof opt.tx === 'number' && isFinite(opt.tx);
    var tx = hasTx ? opt.tx : x + opt.dir * 200 * scale;
    var ty = typeof opt.ty === 'number' && isFinite(opt.ty) ? opt.ty : y + 8 * scale;
    var muzzleDir = hasTx && tx !== x ? (tx < x ? -1 : 1) : opt.dir;
    var tint = opt.color || '#d96b27';

    /* 階段一：砲口火光與濃煙 (p: 0 ~ 0.45) */
    if (p < 0.45) {
      var mp = p / 0.45;
      var me = fadeEnv(mp, 0.14, 0.45);
      var mprog = easeOutCubic(mp);
      ctx.save();
      try {
        ctx.translate(x, y);
        ctx.scale(muzzleDir * scale, scale);

        ctx.fillStyle = '#4f4c47';
        ctx.globalAlpha = 0.48 * me;
        ctx.beginPath();
        ctx.arc(16 + mprog * 26, -mprog * 14, 14 + mprog * 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e8e3d5';
        ctx.globalAlpha = 0.68 * me;
        ctx.beginPath();
        ctx.arc(10 + mprog * 18, -mprog * 10, 10 + mprog * 12, 0, Math.PI * 2);
        ctx.fill();

        if (mp < 0.55) {
          var fe = fadeEnv(mp / 0.55, 0.15, 0.55);
          ctx.fillStyle = tint;
          ctx.globalAlpha = 0.90 * fe;
          drawTaperLine(ctx, 0, 0, 44 * easeOutCubic(mp / 0.55), 0, 12, 1.5);
          ctx.fillStyle = '#fff5d1';
          ctx.globalAlpha = 0.95 * fe;
          drawTaperLine(ctx, 0, 0, 26 * easeOutCubic(mp / 0.55), 0, 6, 0.6);
        }
      } finally {
        ctx.restore();
      }
    }

    /* 階段二：砲彈飛跡 (p: 0.10 ~ 0.44) */
    if (p > 0.10 && p < 0.44) {
      var u = (p - 0.10) / 0.34;
      var cx = (x + tx) * 0.5;
      var cy = Math.min(y, ty) - 36 * scale;
      var iu = 1 - u;
      var bx = iu * iu * x + 2 * iu * u * cx + u * u * tx;
      var by = iu * iu * y + 2 * iu * u * cy + u * u * ty;

      ctx.strokeStyle = '#33312e';
      ctx.lineWidth = 3 * scale;
      ctx.globalAlpha = 0.45 * env;
      ctx.beginPath();
      ctx.moveTo(lerp(x, bx, 0.65), lerp(y, by, 0.65));
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = '#1b1a18';
      ctx.globalAlpha = 0.95 * env;
      ctx.beginPath();
      ctx.arc(bx, by, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 階段三：落點爆塵與火柱 (p: 0.36 ~ 1.0) */
    if (p > 0.36) {
      var bp = (p - 0.36) / 0.64;
      var be = fadeEnv(bp, 0.10, 0.34);
      var bprog = easeOutCubic(bp);
      ctx.save();
      try {
        ctx.translate(tx, ty);
        ctx.scale(scale, scale);

        /* 地面震波 */
        ctx.strokeStyle = '#292724';
        ctx.lineWidth = 3 * (1 - bprog * 0.6);
        ctx.globalAlpha = 0.65 * be;
        ctx.beginPath();
        ctx.ellipse(0, 8, 16 + bprog * 56, 6 + bprog * 18, 0, 0, Math.PI * 2);
        ctx.stroke();

        /* 衝天爆塵柱（5 團） */
        for (var i = 0; i < 5; i++) {
          var ox = (rng() - 0.5) * 44 * bprog;
          var oy = -bprog * (14 + i * 15 + rng() * 14);
          var cr = (14 + rng() * 12) * (0.45 + bprog * 0.95);
          ctx.fillStyle = i < 2 ? '#3d3a36' : '#a89f8e';
          ctx.globalAlpha = (i < 2 ? 0.62 : 0.48) * be;
          ctx.beginPath();
          ctx.arc(ox, oy, cr, 0, Math.PI * 2);
          ctx.fill();
        }

        /* 爆心餘火 */
        if (bp < 0.48) {
          var bfe = fadeEnv(bp / 0.48, 0.15, 0.6);
          ctx.fillStyle = tint;
          ctx.globalAlpha = 0.85 * bfe;
          ctx.beginPath();
          ctx.arc(0, -6, 18 * easeOutQuad(bp / 0.48), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff3c9';
          ctx.globalAlpha = 0.92 * bfe;
          ctx.beginPath();
          ctx.arc(0, -6, 9 * easeOutQuad(bp / 0.48), 0, Math.PI * 2);
          ctx.fill();
        }

        /* 飛散土石墨點（批次） */
        ctx.fillStyle = '#24221f';
        ctx.globalAlpha = 0.82 * be;
        ctx.beginPath();
        for (var j = 0; j < 7; j++) {
          var da = -Math.PI * (0.12 + rng() * 0.76);
          var dv = 38 + rng() * 52;
          var dx = Math.cos(da) * dv * bp;
          var dy = Math.sin(da) * dv * bp + 48 * bp * bp;
          var dr = (1.8 + rng() * 2.4) * (1 - bp * 0.4);
          ctx.moveTo(dx + dr, dy);
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        }
        ctx.fill();
      } finally {
        ctx.restore();
      }
    }
  }

  /* 11. smokebomb：忍者煙幕 */
  function drawSmokebomb(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.10, 0.28);
    if (env <= 0.001) return;
    var prog = easeOutCubic(p);
    var tint = opt.color || '#6a6f73';

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    /* 9 團分層水墨雲氣 */
    for (var i = 0; i < 9; i++) {
      var ang = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      var dist = (8 + rng() * 34) * prog;
      var px = Math.cos(ang) * dist;
      var py = Math.sin(ang) * dist * 0.75 - prog * (8 + rng() * 16);
      var rad = (16 + rng() * 16) * (0.35 + prog * 0.9);
      if (i < 3) {
        ctx.fillStyle = '#2c2c2a';
        ctx.globalAlpha = 0.56 * env;
      } else if (i < 6) {
        ctx.fillStyle = tint;
        ctx.globalAlpha = 0.54 * env;
      } else {
        ctx.fillStyle = '#dedad0';
        ctx.globalAlpha = 0.64 * env;
      }
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 浮世繪雲紋墨線（3 道） */
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.48 * env;
    ctx.beginPath();
    for (var j = 0; j < 3; j++) {
      var ca = j * 2.1 + rng() * 0.6;
      var cd = 14 + prog * 24;
      var ccx = Math.cos(ca) * cd;
      var ccy = Math.sin(ca) * cd * 0.7;
      var ccr = 10 + prog * 6;
      ctx.moveTo(ccx + ccr, ccy);
      ctx.arc(ccx, ccy, ccr, 0, Math.PI * 1.15);
    }
    ctx.stroke();

    /* 初爆忍閃光星 */
    if (p < 0.24) {
      var fe = fadeEnv(p / 0.24, 0.15, 0.6);
      var fr = 24 * easeOutCubic(p / 0.24);
      ctx.fillStyle = '#f7f3e6';
      ctx.globalAlpha = 0.92 * fe;
      ctx.beginPath();
      ctx.moveTo(0, -fr);
      ctx.lineTo(5, -5);
      ctx.lineTo(fr, 0);
      ctx.lineTo(5, 5);
      ctx.lineTo(0, fr);
      ctx.lineTo(-5, 5);
      ctx.lineTo(-fr, 0);
      ctx.lineTo(-5, -5);
      ctx.closePath();
      ctx.fill();
    }
  }

  /* 12. rally：鼓舞的金色上升光 */
  function drawRally(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.16, 0.26);
    if (env <= 0.001) return;
    var prog = easeOutQuad(p);
    var gold = opt.color || '#d9a432';

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    /* 腳下金光陣環 */
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.8;
    ctx.globalAlpha = 0.65 * env;
    ctx.beginPath();
    ctx.ellipse(0, 26, 22 + prog * 26, 8 + prog * 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    /* 上升光環（2 層） */
    for (var r = 0; r < 2; r++) {
      var rp = (p + r * 0.35) % 1;
      var re = fadeEnv(rp, 0.18, 0.32);
      ctx.strokeStyle = r === 0 ? '#fae69e' : gold;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.62 * re * env;
      ctx.beginPath();
      ctx.ellipse(0, 24 - rp * 76, 26 - rp * 6, 8 - rp * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* 4 道金色上升筆勢光帶 */
    for (var i = 0; i < 4; i++) {
      var bx = (i - 1.5) * 18 + (rng() - 0.5) * 8;
      var bh = 44 + rng() * 32;
      var by0 = 28 - prog * (22 + rng() * 24);
      ctx.fillStyle = i % 2 === 0 ? gold : '#fae69e';
      ctx.globalAlpha = (i % 2 === 0 ? 0.44 : 0.36) * env;
      drawTaperLine(ctx, bx, by0, bx, by0 - bh, 6.5, 1.2);
    }

    /* 上升金粉粒子（批次） */
    ctx.fillStyle = '#fff4c2';
    ctx.globalAlpha = 0.88 * env;
    ctx.beginPath();
    for (var j = 0; j < 10; j++) {
      var mx = (rng() - 0.5) * 62;
      var my = 28 - (p * (68 + rng() * 44) + rng() * 18);
      var mr = (1.4 + rng() * 2.2) * env;
      ctx.moveTo(mx + mr, my);
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  /* 13. rout：潰走的灰色下沉煙 */
  function drawRout(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.16, 0.26);
    if (env <= 0.001) return;
    var prog = easeOutQuad(p);
    var tint = opt.color || '#6e6e6b';

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    /* 底部沉積墨影 */
    ctx.fillStyle = '#333330';
    ctx.globalAlpha = 0.34 * env;
    ctx.beginPath();
    ctx.ellipse(0, 30, 30 + prog * 34, 10 + prog * 6, 0, 0, Math.PI * 2);
    ctx.fill();

    /* 7 團下沉灰煙 */
    for (var i = 0; i < 7; i++) {
      var sx = (rng() - 0.5) * 52 * (0.65 + prog * 0.6);
      var sy = -24 + rng() * 22 + prog * (34 + rng() * 22);
      var sr = (12 + rng() * 12) * (0.7 + prog * 0.45);
      ctx.fillStyle = i % 2 === 0 ? tint : '#9e9c96';
      ctx.globalAlpha = (i % 2 === 0 ? 0.46 : 0.38) * env;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 下墜頹勢墨絲（批次） */
    ctx.strokeStyle = '#3a3a37';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.54 * env;
    ctx.beginPath();
    for (var j = 0; j < 5; j++) {
      var lx = (j - 2) * 14 + (rng() - 0.5) * 6;
      var ly0 = -28 + prog * 26 + rng() * 10;
      var ly1 = ly0 + 18 + rng() * 14;
      ctx.moveTo(lx, ly0);
      ctx.lineTo(lx, ly1);
    }
    ctx.stroke();
  }

  /* 14. banner：勝利旗幟展開 */
  function drawBanner(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.12, 0.22);
    if (env <= 0.001) return;
    var tint = opt.color || '#b83b2a';
    var rise = easeOutCubic(clamp(p / 0.32, 0, 1));
    var unfurl = easeOutCubic(clamp((p - 0.12) / 0.42, 0, 1));
    var wave = Math.sin(p * 11 + rng() * 6.28) * 5 * unfurl;

    ctx.translate(x, y);
    ctx.scale(opt.dir * scale, scale);

    var poleBot = 46;
    var poleTop = lerp(46, -64, rise);

    /* 墨筆旗桿 */
    ctx.strokeStyle = '#241f1a';
    ctx.lineWidth = 4.2;
    ctx.globalAlpha = 0.94 * env;
    ctx.beginPath();
    ctx.moveTo(-20, poleBot);
    ctx.lineTo(-20, poleTop);
    ctx.stroke();

    /* 旗桿頂端金珠 */
    ctx.fillStyle = '#d9a432';
    ctx.globalAlpha = 0.95 * env;
    ctx.beginPath();
    ctx.arc(-20, poleTop - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    /* 展開旗面 */
    if (unfurl > 0.02) {
      var fw = 64 * unfurl;
      var ft = poleTop + 4;
      var fb = poleTop + 48;

      ctx.fillStyle = tint;
      ctx.globalAlpha = 0.90 * env;
      ctx.beginPath();
      ctx.moveTo(-18, ft);
      ctx.quadraticCurveTo(-18 + fw * 0.5, ft - 4 + wave, -18 + fw, ft + 2 - wave * 0.6);
      ctx.lineTo(-18 + fw - 4, fb + 2 - wave * 0.6);
      ctx.quadraticCurveTo(-18 + fw * 0.5, fb - 3 + wave, -18, fb);
      ctx.closePath();
      ctx.fill();

      /* 旗面墨框 */
      ctx.strokeStyle = '#1f1b17';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.85 * env;
      ctx.stroke();

      /* 旗上家紋（蛇之目金環） */
      if (unfurl > 0.35) {
        var cx = -18 + fw * 0.5;
        var cy = (ft + fb) * 0.5 + wave * 0.3;
        var mr = 11 * Math.min(1, (unfurl - 0.35) / 0.45);
        ctx.strokeStyle = '#f5ead0';
        ctx.lineWidth = 3.2;
        ctx.globalAlpha = 0.92 * env;
        ctx.beginPath();
        ctx.arc(cx, cy, mr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    /* 祝捷金箔飄落（批次） */
    ctx.fillStyle = '#e8b948';
    ctx.globalAlpha = 0.85 * env;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var fx = -28 + rng() * 96;
      var fy = -56 + rng() * 48 + p * (28 + rng() * 24);
      var fr = 2.2 + rng() * 1.8;
      ctx.moveTo(fx + fr, fy);
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  /* 15. ink：整片墨跡掃過的轉場（以 opt.w、opt.h 為範圍） */
  function drawInk(ctx, x, y, scale, p, rng, opt) {
    var env = fadeEnv(p, 0.08, 0.14);
    if (env <= 0.001) return;

    var w = typeof opt.w === 'number' && isFinite(opt.w) && opt.w > 0
      ? opt.w
      : (ctx.canvas && ctx.canvas.width ? ctx.canvas.width : 800);
    var h = typeof opt.h === 'number' && isFinite(opt.h) && opt.h > 0
      ? opt.h
      : (ctx.canvas && ctx.canvas.height ? ctx.canvas.height : 450);
    var inkColor = opt.color || '#171614';

    ctx.translate(x, y);
    if (opt.dir === -1) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    var bands = 7;
    var bandH = h / bands;
    var overlap = bandH * 0.28;

    /* 第一層：淡墨暈邊掃過 */
    ctx.fillStyle = '#3b3935';
    ctx.globalAlpha = 0.36 * env;
    for (var i = 0; i < bands; i++) {
      var delay = rng() * 0.12;
      var lead = easeOutCubic(clamp((p - delay) / 0.44, 0, 1));
      var trail = easeInQuad(clamp((p - 0.44 - delay) / 0.44, 0, 1));
      var x0 = trail * (w + 60) - 30;
      var x1 = lead * (w + 60) - 10;
      if (x1 > x0) {
        var by = i * bandH - overlap;
        var bh = bandH + overlap * 2;
        ctx.fillRect(x0, by, x1 - x0, bh);
      }
    }

    /* 第二層：主體濃墨筆刷掃過（帶不規則筆鋒，亂數於條件外固定消耗） */
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.96 * env;
    for (var j = 0; j < bands; j++) {
      var d2 = rng() * 0.10;
      var tip = (rng() - 0.5) * 32;
      var l2 = easeOutCubic(clamp((p - d2) / 0.42, 0, 1));
      var t2 = easeInQuad(clamp((p - 0.48 - d2) / 0.42, 0, 1));
      var bx0 = t2 * (w + 40) - 20;
      var bx1 = l2 * (w + 40) - 20;
      if (bx1 > bx0) {
        var yTop = j * bandH - overlap * 0.65;
        var yBot = (j + 1) * bandH + overlap * 0.65;
        ctx.beginPath();
        ctx.moveTo(bx0, yTop);
        ctx.lineTo(bx1 + tip, yTop);
        ctx.lineTo(bx1 - tip, yBot);
        ctx.lineTo(bx0 - tip * 0.5, yBot);
        ctx.closePath();
        ctx.fill();
      }
    }

    /* 筆鋒飛沫墨點（批次） */
    var frontX = easeOutCubic(clamp(p / 0.5, 0, 1)) * w;
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.72 * env;
    ctx.beginPath();
    for (var k = 0; k < 8; k++) {
      var dx = frontX + (rng() - 0.5) * 80;
      var dy = rng() * h;
      var dr = (3 + rng() * 7) * Math.max(0.5, scale);
      ctx.moveTo(dx + dr, dy);
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  var HANDLERS = {
    slash: drawSlash,
    slash3: drawSlash3,
    thrust: drawThrust,
    volley: drawVolley,
    arrowrain: drawArrowRain,
    charge: drawCharge,
    hit: drawHit,
    guard: drawGuard,
    gate: drawGate,
    cannon: drawCannon,
    smokebomb: drawSmokebomb,
    rally: drawRally,
    rout: drawRout,
    banner: drawBanner,
    ink: drawInk
  };

  /* 對外統一繪製入口：安全防呆、還原 ctx 狀態、絕不丟出例外 */
  function draw(ctx, kind, x, y, scale, p, seed, opt) {
    if (!ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function') return;
    if (typeof p !== 'number' || !isFinite(p) || p < 0 || p > 1) return;
    if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(HANDLERS, kind)) return;

    var sc = typeof scale === 'number' && isFinite(scale) ? scale : 1;
    if (sc <= 0) return;

    var px = typeof x === 'number' && isFinite(x) ? x : 0;
    var py = typeof y === 'number' && isFinite(y) ? y : 0;
    var sInt = typeof seed === 'number' && isFinite(seed) ? (seed | 0) : 0;
    var rawOpt = opt && typeof opt === 'object' ? opt : {};
    var safeOpt = {
      color: typeof rawOpt.color === 'string' && rawOpt.color.length > 0 ? rawOpt.color : '',
      dir: rawOpt.dir === -1 ? -1 : 1,
      tx: rawOpt.tx,
      ty: rawOpt.ty,
      w: rawOpt.w,
      h: rawOpt.h,
      seed: sInt
    };

    var rng = makeRng(sInt);
    ctx.save();
    try {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      HANDLERS[kind](ctx, px, py, sc, p, rng, safeOpt);
    } catch (e) {
      /* 容錯靜默處理，絕不丟出例外 */
    } finally {
      ctx.restore();
    }
  }

  window.V7Fxb = {
    kinds: KINDS.slice(),
    dur: Object.assign({}, DUR),
    draw: draw
  };
})();
