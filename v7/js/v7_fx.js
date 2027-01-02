(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var KINDS = [
    'dust',
    'smoke',
    'fire',
    'arrows',
    'clash',
    'petals',
    'leaves',
    'snow',
    'birds',
    'clouds',
    'waves',
    'flag'
  ];

  function safeNum(v, fallback) {
    return typeof v === 'number' && isFinite(v) ? v : fallback;
  }

  function mod(a, n) {
    var r = a % n;
    return r < 0 ? r + n : r;
  }

  function hash(seed, idx) {
    var n = ((seed | 0) * 374761393 + (idx | 0) * 668265263) | 0;
    n = (n ^ (n >>> 13)) | 0;
    if (typeof Math.imul === 'function') {
      n = Math.imul(n, 1274126177);
    } else {
      n = (((n & 0xffff) * 1274126177) + ((((n >>> 16) * 1274126177) & 0xffff) << 16)) | 0;
    }
    n = (n ^ (n >>> 16)) >>> 0;
    return n / 4294967296;
  }

  function ellipsePath(ctx, cx, cy, rx, ry) {
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    } else {
      ctx.arc(cx, cy, (rx + ry) * 0.5, 0, TAU);
    }
  }

  function drawDust(ctx, t, seed, dir) {
    var period = 1.4;
    var back = -dir;
    var i, p, env, px, py, r, alpha;

    for (i = 0; i < 6; i++) {
      p = mod(t + hash(seed, i + 1) * period, period) / period;
      env = Math.sin(p * Math.PI);
      px = back * (5 + p * 34 + hash(seed, i + 20) * 6);
      py = -p * (8 + hash(seed, i + 40) * 7) + (hash(seed, i + 60) - 0.5) * 4;
      r = 3.2 + p * (7.5 + hash(seed, i + 80) * 3.5);
      alpha = env * 0.34;
      if (alpha > 0.01) {
        ctx.fillStyle = 'rgba(184,164,132,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ellipsePath(ctx, px, py, r * 1.18, r * 0.84);
        ctx.fill();
      }
    }

    p = mod(t + hash(seed, 99) * period, period) / period;
    ctx.strokeStyle = 'rgba(148,130,104,' + (Math.sin(p * Math.PI) * 0.24).toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(back * 4, 2);
    ctx.quadraticCurveTo(back * (16 + p * 10), -2, back * (28 + p * 14), -6);
    ctx.stroke();
  }

  function drawSmoke(ctx, t, seed, dir) {
    var period = 3.2;
    var i, p, env, curl, px, py, r, shade, alpha;

    for (i = 0; i < 7; i++) {
      p = mod(t + (i / 7 + hash(seed, i + 1) * 0.14) * period, period) / period;
      env = p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82;
      curl = Math.sin(p * TAU * 1.3 + hash(seed, i + 21) * TAU) * (4 + p * 11);
      px = curl + dir * p * 14 + (hash(seed, i + 41) - 0.5) * 6;
      py = -4 - p * 64;
      r = 5.5 + p * (13 + hash(seed, i + 61) * 4);
      shade = Math.floor(46 + p * 66);
      alpha = env * 0.32;
      if (alpha > 0.01) {
        ctx.fillStyle = 'rgba(' + shade + ',' + (shade - 2) + ',' + (shade - 4) + ',' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ellipsePath(ctx, px, py, r * 1.15, r * 0.88);
        ctx.fill();
      }
    }

    p = mod(t * 0.5 + hash(seed, 88), 1) * TAU;
    ctx.strokeStyle = 'rgba(58,54,50,0.22)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(
      dir * 4 + Math.sin(p) * 8, -22,
      dir * 9 - Math.cos(p) * 10, -44,
      dir * 14 + Math.sin(p + 1.2) * 7, -64
    );
    ctx.stroke();
  }

  function drawFire(ctx, t, seed, dir) {
    var phaseBase = mod(t * 1.8 + hash(seed, 0), 1) * TAU;
    var phaseSway = mod(t * 2.7 + hash(seed, 1), 1) * TAU;
    var phaseInnerH = mod(t * 2.52 + hash(seed, 2), 1) * TAU;
    var phaseInnerX = mod(t * 3.24 + hash(seed, 3), 1) * TAU;
    var pulse = 0.88 + 0.12 * Math.sin(phaseBase * 2);
    var i, ox, h, w, sway, tipX, tipY, ep, ex, ey;

    ctx.fillStyle = 'rgba(232,144,62,' + (0.16 * pulse).toFixed(3) + ')';
    ctx.beginPath();
    ellipsePath(ctx, 0, -10, 17 * pulse, 13 * pulse);
    ctx.fill();

    for (i = 0; i < 3; i++) {
      ox = (i - 1) * 6.5 + (hash(seed, i + 10) - 0.5) * 2;
      h = (15 + hash(seed, i + 20) * 9) * (0.86 + 0.16 * Math.sin(phaseBase + i * 2.1));
      w = 5.2 + hash(seed, i + 30) * 2.2;
      sway = Math.sin(phaseSway + i * 1.7) * 3 + dir * 2;
      tipX = ox + sway;
      tipY = -h;
      ctx.fillStyle = i === 1 ? 'rgba(216,86,42,0.72)' : 'rgba(228,116,46,0.62)';
      ctx.beginPath();
      ctx.moveTo(ox - w, 0);
      ctx.quadraticCurveTo(ox - w * 0.7, -h * 0.55, tipX, tipY);
      ctx.quadraticCurveTo(ox + w * 0.7, -h * 0.55, ox + w, 0);
      ctx.closePath();
      ctx.fill();
    }

    for (i = 0; i < 2; i++) {
      ox = (i - 0.5) * 5;
      h = (10 + hash(seed, i + 40) * 5) * (0.85 + 0.18 * Math.cos(phaseInnerH + i * 2.4));
      w = 3.2;
      tipX = ox + Math.sin(phaseInnerX + i) * 2 + dir * 1.2;
      ctx.fillStyle = 'rgba(248,204,104,0.78)';
      ctx.beginPath();
      ctx.moveTo(ox - w, -1);
      ctx.quadraticCurveTo(ox - w * 0.5, -h * 0.5, tipX, -h);
      ctx.quadraticCurveTo(ox + w * 0.5, -h * 0.5, ox + w, -1);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(244,182,84,0.72)';
    ctx.beginPath();
    for (i = 0; i < 4; i++) {
      ep = mod(t * 0.9 + hash(seed, i + 60), 1);
      ex = (hash(seed, i + 70) - 0.5) * 16 + Math.sin(ep * TAU + i) * 4 + dir * ep * 6;
      ey = -6 - ep * 28;
      ctx.moveTo(ex + 1.3, ey);
      ctx.arc(ex, ey, 1.3 * (1 - ep * 0.5), 0, TAU);
    }
    ctx.fill();
  }

  function drawArrows(ctx, t, seed, dir) {
    var period = 2.5;
    var u = mod(t + hash(seed, 0) * period, period) / period;
    var i, delay, p, sx, sy, ex, ey, arcH, cx, cy, vx, vy, len, nx, ny;

    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(130,118,104,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (i = 0; i < 8; i++) {
      delay = hash(seed, i + 1) * 0.24;
      p = (u - delay) / 0.48;
      if (p > 0 && p < 1) {
        sx = -dir * (34 + hash(seed, i + 20) * 18);
        sy = -44 - hash(seed, i + 40) * 18;
        ex = dir * (10 + hash(seed, i + 60) * 24) - dir * 10;
        ey = (hash(seed, i + 80) - 0.5) * 18;
        arcH = 26 + hash(seed, i + 100) * 12;
        cx = sx + (ex - sx) * p;
        cy = sy + (ey - sy) * p - Math.sin(p * Math.PI) * arcH;
        vx = (ex - sx);
        vy = (ey - sy) - Math.cos(p * Math.PI) * Math.PI * arcH;
        len = Math.sqrt(vx * vx + vy * vy) || 1;
        nx = vx / len;
        ny = vy / len;
        ctx.moveTo(cx - nx * 16, cy - ny * 16);
        ctx.lineTo(cx - nx * 4, cy - ny * 4);
      }
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(52,46,40,0.86)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (i = 0; i < 8; i++) {
      delay = hash(seed, i + 1) * 0.24;
      p = (u - delay) / 0.48;
      if (p > 0 && p < 1.38) {
        sx = -dir * (34 + hash(seed, i + 20) * 18);
        sy = -44 - hash(seed, i + 40) * 18;
        ex = dir * (10 + hash(seed, i + 60) * 24) - dir * 10;
        ey = (hash(seed, i + 80) - 0.5) * 18;
        arcH = 26 + hash(seed, i + 100) * 12;
        if (p < 1) {
          cx = sx + (ex - sx) * p;
          cy = sy + (ey - sy) * p - Math.sin(p * Math.PI) * arcH;
          vx = (ex - sx);
          vy = (ey - sy) - Math.cos(p * Math.PI) * Math.PI * arcH;
        } else {
          cx = ex;
          cy = ey;
          vx = (ex - sx);
          vy = (ey - sy) + Math.PI * arcH;
        }
        len = Math.sqrt(vx * vx + vy * vy) || 1;
        nx = vx / len;
        ny = vy / len;
        ctx.moveTo(cx - nx * 10, cy - ny * 10);
        ctx.lineTo(cx + nx * 2, cy + ny * 2);
      }
    }
    ctx.stroke();
  }

  function drawClash(ctx, t, seed, dir) {
    var period = 0.8;
    var u = mod(t + hash(seed, 0) * period, period) / period;
    var p, fade, r, i, ang, dist, sx, sy, ex, ey, baseAng;

    if (u >= 0.6) {
      return;
    }

    p = u / 0.6;
    fade = 1 - p;
    baseAng = (hash(seed, 1) - 0.5) * 0.5;

    if (p < 0.55) {
      var flash = 1 - p / 0.55;
      r = 6 + p * 16;
      ctx.fillStyle = 'rgba(255,248,226,' + (flash * 0.55).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,252,244,' + (flash * 0.9).toFixed(3) + ')';
      ctx.lineWidth = 2.4 * flash + 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * dir, -11);
      ctx.quadraticCurveTo(0, -2, 15 * dir, 10);
      ctx.moveTo(13 * dir, -12);
      ctx.quadraticCurveTo(0, -1, -14 * dir, 11);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(238,176,74,' + (fade * 0.9).toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (i = 0; i < 7; i++) {
      ang = baseAng + (i / 7) * TAU + (hash(seed, i + 10) - 0.5) * 0.45;
      dist = (6 + hash(seed, i + 25) * 16) * (0.25 + p * 0.95);
      sx = Math.cos(ang) * dist * 0.62;
      sy = Math.sin(ang) * dist * 0.62 + p * p * 5;
      ex = Math.cos(ang) * dist;
      ey = Math.sin(ang) * dist + p * p * 7;
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
    }
    ctx.stroke();
  }

  function drawPetals(ctx, t, seed, dir) {
    var period = 4.0;
    var layer, i, idx, p, env, sizeFactor, px, py, rot, c, s, rx, ry;
    var colors = ['rgba(242,184,196,0.78)', 'rgba(252,216,224,0.72)'];

    for (layer = 0; layer < 2; layer++) {
      ctx.fillStyle = colors[layer];
      ctx.beginPath();
      for (i = 0; i < 4; i++) {
        idx = layer * 4 + i;
        p = mod(t + hash(seed, idx + 1) * period, period) / period;
        env = Math.sin(p * Math.PI);
        if (env > 0.01) {
          sizeFactor = env < 0.25 ? env * 4 : 1;
          px = dir * (-46 + p * 92) + Math.sin(p * TAU * 1.5 + idx) * 7;
          py = -28 + p * 54 + Math.cos(p * TAU + idx * 1.7) * 6 + (hash(seed, idx + 20) - 0.5) * 18;
          rot = p * TAU * 1.4 + hash(seed, idx + 40) * TAU;
          c = Math.cos(rot);
          s = Math.sin(rot);
          rx = (3.6 + hash(seed, idx + 60) * 1.8) * sizeFactor;
          ry = rx * 0.58;
          ctx.moveTo(px + c * rx, py + s * rx);
          ctx.quadraticCurveTo(px - s * ry, py + c * ry, px - c * rx, py - s * rx);
          ctx.quadraticCurveTo(px + s * ry, py - c * ry, px + c * rx, py + s * rx);
        }
      }
      ctx.fill();
    }
  }

  function drawLeaves(ctx, t, seed, dir) {
    var period = 4.5;
    var colors = ['rgba(198,84,52,0.82)', 'rgba(216,134,58,0.80)'];
    var layer, i, idx, p, env, sizeFactor, px, py, rot, c, s, sz;

    for (layer = 0; layer < 2; layer++) {
      ctx.fillStyle = colors[layer];
      ctx.beginPath();
      for (i = 0; i < 4; i++) {
        idx = layer * 4 + i;
        p = mod(t + hash(seed, idx + 3) * period, period) / period;
        env = Math.sin(p * Math.PI);
        if (env > 0.01) {
          sizeFactor = env < 0.25 ? env * 4 : 1;
          px = dir * (-50 + p * 100) + Math.sin(p * TAU * 1.2 + idx * 1.3) * 8;
          py = -30 + p * 60 + Math.sin(p * TAU * 2 + idx) * 4 + (hash(seed, idx + 30) - 0.5) * 18;
          rot = p * TAU * 1.1 + hash(seed, idx + 50) * TAU;
          c = Math.cos(rot);
          s = Math.sin(rot);
          sz = (4.4 + hash(seed, idx + 70) * 2.0) * sizeFactor;

          ctx.moveTo(px + c * sz, py + s * sz);
          ctx.lineTo(px + (c * 0.1 - s * 0.85) * sz, py + (s * 0.1 + c * 0.85) * sz);
          ctx.lineTo(px - c * sz * 0.75, py - s * sz * 0.75);
          ctx.lineTo(px + (c * 0.1 + s * 0.85) * sz, py + (s * 0.1 - c * 0.85) * sz);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
  }

  function drawSnow(ctx, t, seed, dir) {
    var period = 5.0;
    var layer, i, idx, p, env, sizeFactor, px, py, r;
    var styles = ['rgba(252,250,244,0.78)', 'rgba(240,238,232,0.46)'];

    for (layer = 0; layer < 2; layer++) {
      ctx.fillStyle = styles[layer];
      ctx.beginPath();
      for (i = 0; i < 7; i++) {
        idx = layer * 7 + i;
        p = mod(t + hash(seed, idx + 5) * period, period) / period;
        env = Math.sin(p * Math.PI);
        if (env > 0.01) {
          sizeFactor = env < 0.25 ? env * 4 : 1;
          px = (hash(seed, idx + 25) - 0.5) * 100 + dir * p * 18 + Math.sin(p * TAU + idx * 1.9) * 7;
          py = -36 + p * 72;
          r = (layer === 0 ? 2.1 : 1.3) * sizeFactor;
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, TAU);
        }
      }
      ctx.fill();
    }
  }

  function drawBirds(ctx, t, seed, dir) {
    var period = 8.0;
    var u = mod(t + hash(seed, 0) * period, period) / period;
    var env = Math.sin(u * Math.PI);
    var i, bx, by, flap, span, wingY;

    if (env <= 0.02) {
      return;
    }

    ctx.strokeStyle = 'rgba(54,50,46,' + (env * 0.68).toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (i = 0; i < 6; i++) {
      bx = dir * (-68 + u * 136) - dir * i * 9 + (hash(seed, i + 10) - 0.5) * 6;
      by = (i % 2 === 0 ? -1 : 1) * (i * 3.5) + Math.sin(u * TAU + i) * 4;
      flap = Math.sin(mod(t * 1.4 + hash(seed, i + 30), 1) * TAU);
      span = 4.5 + (i % 3) * 1.1;
      wingY = flap * 3.2;

      ctx.moveTo(bx - span, by - wingY);
      ctx.quadraticCurveTo(bx - span * 0.45, by - wingY * 0.5 - 2.2, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.45, by - wingY * 0.5 - 2.2, bx + span, by - wingY);
    }
    ctx.stroke();
  }

  function drawClouds(ctx, t, seed, dir) {
    var period = 24.0;
    var u = mod(t + hash(seed, 0) * period, period) / period;
    var env = Math.sin(u * Math.PI);
    var drift = dir * (-110 + u * 220);
    var i, ox, oy, rx, ry;

    if (env <= 0.01) {
      return;
    }

    ctx.fillStyle = 'rgba(44,48,54,' + (env * 0.075).toFixed(3) + ')';
    ctx.beginPath();
    for (i = 0; i < 3; i++) {
      ox = drift + (i - 1) * 95 + (hash(seed, i + 10) - 0.5) * 35 + 18;
      oy = (hash(seed, i + 20) - 0.5) * 48 + 30;
      rx = 76 + hash(seed, i + 30) * 42;
      ry = 24 + hash(seed, i + 40) * 14;
      ctx.moveTo(ox + rx, oy);
      ellipsePath(ctx, ox, oy, rx, ry);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(248,244,234,' + (env * 0.22).toFixed(3) + ')';
    ctx.beginPath();
    for (i = 0; i < 4; i++) {
      ox = drift + (i - 1.5) * 78 + (hash(seed, i + 50) - 0.5) * 30;
      oy = (hash(seed, i + 60) - 0.5) * 52 - 6;
      rx = 64 + hash(seed, i + 70) * 38;
      ry = 20 + hash(seed, i + 80) * 12;
      ctx.moveTo(ox + rx, oy);
      ellipsePath(ctx, ox, oy, rx, ry);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(255,252,245,' + (env * 0.16).toFixed(3) + ')';
    ctx.beginPath();
    for (i = 0; i < 3; i++) {
      ox = drift + (i - 1) * 72 + (hash(seed, i + 90) - 0.5) * 24;
      oy = (hash(seed, i + 100) - 0.5) * 32 - 14;
      rx = 46 + hash(seed, i + 110) * 24;
      ry = 14 + hash(seed, i + 120) * 8;
      ctx.moveTo(ox + rx, oy);
      ellipsePath(ctx, ox, oy, rx, ry);
    }
    ctx.fill();
  }

  function drawWaves(ctx, t, seed, dir) {
    var period = 3.6;
    var i, p, env, wx, wy, len, alpha;

    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (i = 0; i < 4; i++) {
      p = mod(t + hash(seed, i + 1) * period, period) / period;
      env = Math.sin(p * Math.PI);
      alpha = env * 0.34;
      if (alpha > 0.01) {
        wx = (hash(seed, i + 20) - 0.5) * 80 + dir * (p - 0.5) * 16;
        wy = (hash(seed, i + 40) - 0.5) * 36;
        len = 12 + hash(seed, i + 60) * 12;
        ctx.strokeStyle = 'rgba(72,98,116,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(wx - len, wy);
        ctx.quadraticCurveTo(wx, wy - 2.4, wx + len, wy);
        ctx.stroke();
      }
    }

    ctx.lineWidth = 1.5;
    for (i = 0; i < 5; i++) {
      p = mod(t + hash(seed, i + 80) * period, period) / period;
      env = Math.sin(p * Math.PI);
      alpha = env * env * 0.62;
      if (alpha > 0.02) {
        wx = (hash(seed, i + 100) - 0.5) * 90 + dir * (p - 0.5) * 10;
        wy = (hash(seed, i + 120) - 0.5) * 38;
        len = 4 + hash(seed, i + 140) * 6;
        ctx.strokeStyle = 'rgba(250,242,218,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(wx - len, wy);
        ctx.lineTo(wx + len, wy);
        ctx.stroke();
      }
    }
  }

  function drawFlag(ctx, t, seed, dir, color) {
    var phase = mod(t * 1.15 + hash(seed, 0), 1) * TAU;
    var w1 = Math.sin(phase) * 3.2;
    var w2 = Math.sin(phase - 1.5) * 4.4;
    var poleTop = -34;
    var flagH = 14;
    var flagLen = 24 * dir;
    var midX = flagLen * 0.52;
    var endX = flagLen;

    ctx.strokeStyle = '#4a3b2c';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, poleTop);
    ctx.stroke();

    ctx.fillStyle = '#d4a84f';
    ctx.beginPath();
    ctx.arc(0, poleTop - 1.2, 2.2, 0, TAU);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, poleTop + 2);
    ctx.bezierCurveTo(
      midX * 0.65, poleTop + 2 + w1,
      midX * 1.25, poleTop + 2 - w1 * 0.7,
      endX, poleTop + 3 + w2
    );
    ctx.lineTo(endX - 2.5 * dir, poleTop + 2 + flagH + w2 * 0.9);
    ctx.bezierCurveTo(
      midX * 1.2, poleTop + 2 + flagH - w1 * 0.7,
      midX * 0.65, poleTop + 2 + flagH + w1,
      0, poleTop + 2 + flagH
    );
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,248,236,0.18)';
    ctx.beginPath();
    ctx.moveTo(2 * dir, poleTop + 3);
    ctx.quadraticCurveTo(midX, poleTop + 3 + w1, endX - 2 * dir, poleTop + 4 + w2);
    ctx.lineTo(endX - 3 * dir, poleTop + 8 + w2);
    ctx.quadraticCurveTo(midX, poleTop + 7 + w1, 2 * dir, poleTop + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(42,36,32,0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, poleTop + 2);
    ctx.bezierCurveTo(
      midX * 0.65, poleTop + 2 + w1,
      midX * 1.25, poleTop + 2 - w1 * 0.7,
      endX, poleTop + 3 + w2
    );
    ctx.lineTo(endX - 2.5 * dir, poleTop + 2 + flagH + w2 * 0.9);
    ctx.bezierCurveTo(
      midX * 1.2, poleTop + 2 + flagH - w1 * 0.7,
      midX * 0.65, poleTop + 2 + flagH + w1,
      0, poleTop + 2 + flagH
    );
    ctx.stroke();
  }

  function draw(ctx, kind, x, y, scale, t, seed, opt) {
    if (!ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function') {
      return;
    }

    var sx = safeNum(x, 0);
    var sy = safeNum(y, 0);
    var sc = safeNum(scale, 1);
    var time = safeNum(t, 0);
    var sd = safeNum(seed, 0) | 0;
    var dir = opt && typeof opt.dir === 'number' && opt.dir < 0 ? -1 : 1;
    var color = opt && typeof opt.color === 'string' && opt.color.length > 0 && opt.color.length < 48
      ? opt.color
      : '#c33';

    if (sc <= 0) {
      return;
    }

    ctx.save();
    try {
      ctx.translate(sx, sy);
      ctx.scale(sc, sc);

      switch (kind) {
        case 'dust':
          drawDust(ctx, time, sd, dir);
          break;
        case 'smoke':
          drawSmoke(ctx, time, sd, dir);
          break;
        case 'fire':
          drawFire(ctx, time, sd, dir);
          break;
        case 'arrows':
          drawArrows(ctx, time, sd, dir);
          break;
        case 'clash':
          drawClash(ctx, time, sd, dir);
          break;
        case 'petals':
          drawPetals(ctx, time, sd, dir);
          break;
        case 'leaves':
          drawLeaves(ctx, time, sd, dir);
          break;
        case 'snow':
          drawSnow(ctx, time, sd, dir);
          break;
        case 'birds':
          drawBirds(ctx, time, sd, dir);
          break;
        case 'clouds':
          drawClouds(ctx, time, sd, dir);
          break;
        case 'waves':
          drawWaves(ctx, time, sd, dir);
          break;
        case 'flag':
          drawFlag(ctx, time, sd, dir, color);
          break;
        default:
          break;
      }
    } catch (e) {
      // 忽略單格繪製異常，確保不丟出例外
    } finally {
      ctx.restore();
    }
  }

  window.V7Fx = {
    draw: draw,
    kinds: KINDS.slice()
  };
})();
