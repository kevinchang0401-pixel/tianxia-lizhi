/* v7.82 人物圖共用工具：去背立繪與臉部特寫。資料 data/v7_face.json 由 tools/face_data.py 產生。
 * f：{'p/xx.webp':[臉中心x, 臉中心y, 臉高, 圖寬高比]}（都是佔原圖的比例）；c：有去背版的圖，放在 assets/art2/cut/ 同名路徑。 */
(function () {
  'use strict';
  var D = { f: {}, c: {} }, A = 'assets/art2/', ready = fetch('./data/v7_face.json?v=799').then(function (r) { return r.json(); }).then(function (j) { D.f = j.f; j.c.forEach(function (x) { D.c[x] = 1; }); }).catch(function () { });
  function key(u) { u = String(u || '').split('?')[0]; var i = u.indexOf(A); if (i < 0) return null; u = u.slice(i + A.length); while (/[^/]+\/\.\.\//.test(u)) u = u.replace(/[^/]+\/\.\.\//, ''); return u; }
  function cut(u) { var k = key(u); return k && D.c[k] ? '../' + A + 'cut/' + k : u; }
  /* 臉部特寫：回傳一塊固定大小的 HTML。z 是取景範圍（臉高的倍數），越小越近 */
  function face(u, w, h, o) {
    o = o || {}; h = h || w; if (!u) return '<i class="pf pf0 ' + (o.cls || '') + '" style="width:' + w + 'px;height:' + h + 'px;font-size:' + Math.round(w * 0.5) + 'px;line-height:' + h + 'px">' + (o.ch || '') + '</i>';
    var k = key(u), a = D.f[k]; if (!a) return '<i class="pf ' + (o.cls || '') + '" style="width:' + w + 'px;height:' + h + 'px;background-image:url(' + u + ');background-size:cover;background-position:50% 0"></i>';
    var H = h / (a[2] * (o.z || 2.1)), W = H * a[3]; if (W < w) { H *= w / W; W = w; }
    var x = Math.min(0, Math.max(w - W, w / 2 - a[0] * W)), y = Math.min(0, Math.max(h - H, h * 0.52 - a[1] * H));
    return '<i class="pf ' + (o.cls || '') + '" style="width:' + w + 'px;height:' + h + 'px;background-image:url(' + cut0(u, k) + ');background-size:' + W.toFixed(1) + 'px ' + H.toFixed(1) + 'px;background-position:' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px"></i>';
  }
  function cut0(u, k) { return D.c[k] && !/^p\/sg\//.test(k) ? '../' + A + 'cut/' + k : u; } // 有場景的立繪保留原背景，白底的用去背版
  var e = document.createElement('style'); e.textContent = '.pf{display:inline-block;background-color:#6d5a3c;background-repeat:no-repeat;border-radius:6px;vertical-align:middle;flex:none;font-style:normal;text-align:center;color:#f3e3bd}.pf0{background:#4a3a24;font-weight:700;font-family:serif}img.hf{-webkit-mask-image:linear-gradient(90deg,#0000,#000 9% 91%,#0000),linear-gradient(#000 82%,#0000 98%);mask-image:linear-gradient(90deg,#0000,#000 9% 91%,#0000),linear-gradient(#000 82%,#0000 98%);-webkit-mask-composite:source-in;mask-composite:intersect}img.vg{-webkit-mask-image:linear-gradient(90deg,#0000,#000 20% 80%,#0000),linear-gradient(#0000,#000 14% 78%,#0000 97%)!important;mask-image:linear-gradient(90deg,#0000,#000 20% 80%,#0000),linear-gradient(#0000,#000 14% 78%,#0000 97%)!important;-webkit-mask-composite:source-in;mask-composite:intersect!important}'; document.head.appendChild(e);
  /* 立繪大小不一：用臉高換算成同樣身材的倍率；半身圖另外標出來 */
  function k(u) { var a = D.f[key(u)]; return a ? Math.max(0.55, Math.min(1.15, Math.pow(0.1 / a[2], 0.75))).toFixed(2) : 1; }
  function cls(u) { var q = key(u), a = D.f[q]; return (a && a[2] > 0.15 ? ' hf' : '') + (q && !D.c[q] && /^p\/|^temp\//.test(q) && !/head_|_bust|hideyoshi/.test(q) ? ' vg' : ''); } // hf 半身圖底邊淡出；vg 沒有去背版的場景圖四邊淡出
  window.V7Pic = { k: k, cls: cls, ready: ready, key: key, cut: cut, face: face };
})();
