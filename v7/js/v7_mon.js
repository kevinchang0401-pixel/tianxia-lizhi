/* v8.19 家徽：各家的家紋，全部用幾何圖形自己畫（SVG），不用任何原作圖檔。紋樣依各家史實家紋簡化；降鬼五家用自家紋圖；三國以旗號字代替。
 * V7Mon.g(家名, 圖色, 底色) → 100×100 的 SVG 片段；V7Mon.badge(勢力物件, 底色) → 含底的圓牌片段；V7Mon.html(勢力, 大小) → <svg>；V7Mon.img(勢力, 圖色) → 可畫到 canvas 的 Image（未載好回 null）。 */
(function () {
  'use strict';
  function rot(n, s, a0) { var o = ''; for (var i = 0; i < n; i++) o += '<g transform="rotate(' + ((a0 || 0) + i * 360 / n) + ' 50 50)">' + s + '</g>'; return o; }
  function at(s, x, y, k, a) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')' + (a ? ' rotate(' + a + ')' : '') + ' translate(-50 -50)">' + s + '</g>'; }
  function c(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function ring(r, w) { return '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="F" stroke-width="' + w + '"/>'; }
  function P(d) { return '<path d="' + d + '"/>'; }
  function L(d, w) { return '<path d="' + d + '" fill="none" stroke="F" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function cut(d, w) { return '<path d="' + d + '" fill="none" stroke="B" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function hole(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="B"/>'; }
  function hex(k) { var o = ''; for (var i = 0; i < 6; i++) o += (i ? 'L' : 'M') + (50 + k * Math.sin(i * Math.PI / 3)).toFixed(1) + ' ' + (50 - k * Math.cos(i * Math.PI / 3)).toFixed(1); return o + 'Z'; }
  function star(n) { return rot(n, c(50, 17, 12.5)) + c(50, 50, 15.5); } // 七曜、九曜
  function dia(x, y, w, h) { return P('M' + x + ' ' + (y - h) + 'L' + (x + w) + ' ' + y + 'L' + x + ' ' + (y + h) + 'L' + (x - w) + ' ' + y + 'Z'); }
  var LEAF = P('M50 48C36 44 28 30 33 18C40 20 45 12 50 6C55 12 60 20 67 18C72 30 64 44 50 48Z') + cut('M50 46V16M50 40L38 27M50 40L62 27', 2.4),
    MOKKO = rot(5, P('M50 50C28 40 30 8 50 6C70 8 72 40 50 50Z') + cut('M50 40C41 34 42 17 50 15C58 17 59 34 50 40Z', 3)) + hole(50, 50, 12) + c(50, 50, 8),
    KATA = rot(3, P('M50 50C30 40 20 22 32 12C40 6 48 10 50 17C52 10 60 6 68 12C80 22 70 40 50 50Z') + cut('M50 46V24', 2.4)),
    KUTSU = P(hex(46)) + '<path d="' + hex(38) + '" fill="B"/>' + P(hex(32)),
    MOUTH = '<path d="M50 50m-0 -44a44 44 0 0 1 38 22c-8 -6 -22 -7 -30 2a14 14 0 1 1 -20 -18c4 -4 8 -6 12 -6Z"/>',
    SHIHO = '<g transform="rotate(45 50 50)"><path d="M19 19h28v28h-28ZM53 19h28v28h-28ZM19 53h28v28h-28ZM53 53h28v28h-28Z"/><path d="M28.500 28.500h9v9h-9ZM62.500 28.500h9v9h-9ZM28.500 62.500h9v9h-9ZM62.500 62.500h9v9h-9Z" fill="B"/></g>',
    BAMBOO = ring(44, 5) + P('M50 14C44 22 44 30 50 38C56 30 56 22 50 14ZM34 18C32 28 36 36 45 41C46 31 42 23 34 18ZM66 18C68 28 64 36 55 41C54 31 58 23 66 18Z') + P('M24 66C30 52 46 46 60 52C66 48 74 50 78 57L70 60C68 74 52 80 38 74L22 80L30 70Z') + hole(69, 55, 2.2) + cut('M36 66C44 70 54 68 60 62', 2.6),
    DAKI = P('M46 90C16 82 6 50 22 18C26 34 34 40 42 50C48 60 50 76 46 90ZM54 90C84 82 94 50 78 18C74 34 66 40 58 50C52 60 50 76 54 90Z') + cut('M43 84C30 70 24 50 24 32M57 84C70 70 76 50 76 32M34 72L22 62M31 60L19 50M66 72L78 62M69 60L81 50', 2.6) + c(50, 34, 7),
    KIKYO = rot(5, P('M50 50C36 40 30 26 50 5C70 26 64 40 50 50Z') + cut('M50 42V22', 2.4)) + hole(50, 50, 8) + c(50, 50, 5),
    UME = rot(5, c(50, 22, 16)) + hole(50, 50, 13) + c(50, 50, 9), FUJI = '<g>' + [0, 1].map(function (m) { var o = ''; [[30, 22, 8], [19, 32, 8.5], [13, 45, 8.5], [13, 58, 8], [18, 70, 7.5], [27, 80, 7], [37, 87, 6]].forEach(function (q) { o += c(m ? 100 - q[0] : q[0], q[1], q[2]); }); return o; }).join('') + P('M50 8C42 16 40 26 50 36C60 26 58 16 50 8ZM48 38C40 36 32 40 30 50C40 52 47 48 48 38ZM52 38C60 36 68 40 70 50C60 52 53 48 52 38Z') + '</g>',
    HISHI4 = dia(50, 27, 22, 20) + dia(50, 73, 22, 20) + dia(25, 50, 22, 20) + dia(75, 50, 22, 20),
    KIRI = P('M50 56C38 50 20 54 12 72C24 70 30 76 32 84C40 78 46 72 50 60C54 72 60 78 68 84C70 76 76 70 88 72C80 54 62 50 50 56Z') + P('M50 58C44 68 44 80 50 92C56 80 56 68 50 58Z') + L('M50 54V14M34 54V26M66 54V26', 2.4) + [[50, 11], [44, 21], [56, 21], [45, 33], [55, 33], [34, 23], [29, 33], [39, 33], [66, 23], [61, 33], [71, 33]].map(function (q) { return c(q[0], q[1], 5); }).join('') + cut('M50 64V84M30 62C24 64 20 68 18 70M70 62C76 64 80 68 82 70', 2),
    WAVE = L('M12 74C14 40 34 16 56 22C70 26 70 44 56 44C48 44 46 36 52 33', 8) + L('M88 80C86 54 72 48 60 54C50 60 54 72 64 70', 7) + L('M8 88H92', 6) + c(76, 26, 4.5) + c(84, 40, 3.5) + c(68, 14, 3.5),
    CROW = P('M50 12C58 12 62 18 61 25L72 22L64 31C78 34 90 46 94 62C84 58 78 58 72 62C74 66 70 70 64 70L66 88H60L56 72H53V90H47V72H44L40 88H34L36 70C30 70 26 66 28 62C22 58 16 58 6 62C10 46 22 34 36 31C38 20 42 12 50 12Z') + hole(55, 21, 2.2),
    SASA = rot(5, P('M50 46C44 36 44 22 50 8C56 22 56 36 50 46Z'), 0) + [[24, 80], [50, 90], [76, 80]].map(function (q) { return rot(5, '', 0) + at(rot(5, c(50, 26, 17)), q[0], q[1] - 4, 0.17); }).join(''),
    FAN = rot(1, P('M50 88L14 32C34 14 66 14 86 32Z')) + cut('M50 84L26 26M50 84L38 20M50 84V18M50 84L62 20M50 84L74 26', 2.6) + hole(50, 40, 14) + c(50, 40, 11),
    TSUTA = P('M50 92C48 80 40 74 28 78C30 70 20 64 8 62C18 54 16 44 12 34C24 36 30 32 32 22C40 28 46 20 50 8C54 20 60 28 68 22C70 32 76 36 88 34C84 44 82 54 92 62C80 64 70 70 72 78C60 74 52 80 50 92Z') + cut('M50 84V28M50 66L24 44M50 66L76 44M50 78L30 68M50 78L70 68', 2.6);
  function txt(t) { return '<text x="50" y="72" font-size="64" text-anchor="middle" font-weight="900" font-family="DFKai-SB,BiauKai,KaiTi,serif" fill="F">' + t + '</text>'; }
  var M = {
    織田家: MOKKO, 齋藤家: WAVE, 德川家: ring(45, 5) + at(rot(3, LEAF), 50, 50, 0.86), 九鬼水軍: star(6), 雜賀眾: CROW, 島津家: ring(41, 9) + P('M45 12H55V45H88V55H55V88H45V55H12V45H45Z'), 三好家: dia(50, 20, 22, 14) + dia(50, 47, 32, 16) + dia(50, 78, 44, 18),
    大友家: DAKI, 龍造寺家: c(50, 50, 18) + rot(12, P('M46.500 28L43 4H57L53.500 28Z')), 足利幕府: ring(44, 6) + P('M12 34H88V45H12ZM12 55H88V66H12Z'), 松永家: TSUTA, 本願寺: FUJI, 淺井家: at(KUTSU, 50, 28, 0.44) + at(KUTSU, 29, 66, 0.44) + at(KUTSU, 71, 66, 0.44), 武田家: HISHI4,
    北條家: P('M50 8L72 48H28ZM27 51L49 91H5ZM73 51L95 91H51Z'), 今川家: P('M20 20H80V30H20ZM24 34H31V84H24ZM36 34H43V84H36ZM47 34H53V84H47ZM57 34H64V84H57ZM69 34H76V84H69Z') + L('M20 22C24 8 76 8 80 22', 5), 上杉家: BAMBOO, 山內上杉家: BAMBOO, 真田家: [[22, 34], [50, 34], [78, 34], [22, 66], [50, 66], [78, 66]].map(function (q) { return c(q[0], q[1], 13) + '<path d="M' + (q[0] - 4) + ' ' + (q[1] - 4) + 'h8v8h-8Z" fill="B"/>'; }).join(''),
    佐竹家: FAN, 伊達家: ring(44, 6) + P('M25 17H37V83H25ZM44 10H56V90H44ZM63 17H75V83H63Z'), 最上家: ring(44, 6) + P('M34 14H45V86H34ZM55 14H66V86H55Z'), 朝倉家: at(MOKKO, 50, 27, 0.5) + at(MOKKO, 27, 67, 0.5) + at(MOKKO, 73, 67, 0.5), 尼子家: SHIHO, 六角家: ring(45, 4) + at(SHIHO, 50, 50, 0.72), 宇喜多家: rot(3, P('M50 46C46 36 46 20 50 6C54 20 54 36 50 46Z'), 60) + KATA,
    毛利家: P('M10 14H90V28H10Z') + c(50, 48, 15) + c(29, 76, 15) + c(71, 76, 15), 小早川家: rot(3, MOUTH), 村上水軍: ring(43, 6) + P('M46 20H55V42H74V51H55V70H78V79H22V70H46Z'), 村上家: ring(43, 4) + P('M46 20H55V42H74V51H55V70H78V79H22V70H46Z'), 長宗我部家: at(KATA, 50, 50, 0.3) + rot(6, at(KATA, 50, 18, 0.3)), 豐臣家: KIRI, 北畠家: SASA, 大內家: dia(50, 50, 46, 40) + '<path d="M50 22L82 50L50 78L18 50Z" fill="B"/>' + at(rot(4, P('M50 48C36 36 40 16 50 8C60 16 64 36 50 48Z'), 45), 50, 50, 0.56),
    筒井家: UME, 前田家: rot(5, P('M50 44L46 32H54Z') + c(50, 20, 13)) + c(50, 50, 7), 長野家: P('M50 10C66 24 72 40 64 54H36C28 40 34 24 50 10Z') + cut('M50 16V52M50 34L40 28M50 34L60 28M50 46L40 40M50 46L60 40', 2.4) + P('M20 60H80V66H20ZM26 72H74V78H26ZM32 84H68V90H32Z'), 神保家: ring(44, 5) + P('M22 32H78V41H22ZM30 41H38V80H30ZM62 41H70V80H62ZM38 54H62V62H38Z'), 蘆名家: ring(44, 6) + P('M13 30H87V38H13ZM10 46H90V54H10ZM13 62H87V70H13Z'), 赤松家: L('M50 8V92', 5) + rot(2, at(rot(3, c(50, 24, 17)), 50, 27, 0.42) + '', 0) + ring(44, 5), 小寺家: ring(44, 5) + at(FUJI, 50, 50, 0.76), 別所家: rot(3, MOUTH, 60), 浦上家: P('M20 14H80V26H56V38H74V49H56V84H44V49H26V38H44V26H20Z'),
    山名家: rot(7, P('M50 47C45 38 45 20 50 7C55 20 55 38 50 47Z')) + hole(50, 50, 6), 河野家: P('M16 26H84V36H16ZM24 44H76V53H24ZM16 61H84V71H16Z') + L('M34 26L26 80M66 26L74 80', 5), 佐佐家: at(SHIHO, 50, 30, 0.42) + at(SHIHO, 28, 68, 0.42) + at(SHIHO, 72, 68, 0.42), 堀家: rot(3, P('M50 48C32 42 30 20 50 6C70 20 68 42 50 48Z') + cut('M50 42V18', 2.6)), 加藤家: ring(34, 22), 鍋島家: DAKI + hole(50, 34, 0),
    黑田家: FUJI, 立花家: DAKI, 明智家: KIKYO, 魏: txt('魏'), 蜀: txt('漢'), 吳: txt('吳'), 主角: ring(44, 5) + rot(6, P('M50 46C44 38 44 22 50 12C56 22 56 38 50 46Z')) + hole(50, 50, 6) + c(50, 50, 4)
  };
  var ART = { 汐見海商眾: 'shiodou', 花月雅盟: 'sakuraho', 赤鋼鐵聯盟: 'endan', 古杉鎮靈家: 'genfu', 蝕月妖幕府: 'shimokage', 燈守一族: 'hidou' }, ALIAS = { 松平家: '德川家', 長尾家: '上杉家', 羽柴家: '豐臣家', 主角領地: '主角', 石山本願寺: '本願寺' };
  var IM = {};
  function key(f) { var n = f && (f.al || f.n) || ''; return M[n] ? n : ALIAS[n] || (M[(f || {}).n] ? f.n : ''); }
  function own() { // 主角自立後的旗：是歷史人物就用本家的紋
    var h = window.V7Hero && V7Hero.cid && V7Hero.cid(), G = V7Mon.G, x = h && G && G.getCharacterById(h), n = x && String(x.tag || '').split('/')[0]; return n && (M[n] ? n : ALIAS[n]) || '主角';
  }
  function g(n, fg, bg) { var k = M[n] ? n : ALIAS[n] || ''; return k ? '<g fill="' + fg + '">' + M[k].replace(/"F"/g, '"' + fg + '"').replace(/"B"/g, '"' + bg + '"') + '</g>' : ''; }
  function badge(f) { // 圓牌：家色底、白紋；沒有家紋的就寫家名第一個字
    f = f || {}; var a = ART[f.n], k = f.n === '主角領地' ? own() : key(f), col = f.c || '#777', b = '<circle cx="50" cy="50" r="62" fill="' + col + '" stroke="#fff" stroke-width="6"/><circle cx="50" cy="50" r="67" fill="none" stroke="#1d140c" stroke-width="4"/>';
    if (a) return '<circle cx="50" cy="50" r="62" fill="' + col + '"/><image href="../assets/art2/crest/crest_' + a + '.webp" x="-8" y="-8" width="116" height="116"/>'; return b + (k ? g(k, '#fff', col) : '<text x="50" y="74" font-size="68" text-anchor="middle" fill="#fff" font-weight="bold">' + String(f.n || '？').charAt(0) + '</text>');
  }
  function html(f, z) { return '<svg class="mon" viewBox="-20 -20 140 140" width="' + z + '" height="' + z + '" style="vertical-align:middle;flex:none" role="img" aria-label="' + ((f || {}).n || '') + '家徽">' + badge(f) + '</svg>'; }
  function img(f, fg) { // 戰場旗幟用
    f = f || {}; var k = f.n === '主角領地' ? own() : key(f), id = (k || f.n) + fg; if (!k) return null; if (!IM[id]) { IM[id] = new Image(); IM[id].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="96" height="96">' + g(k, fg, f.c || '#555') + '</svg>'); } return IM[id].complete && IM[id].naturalWidth ? IM[id] : null;
  }
  window.V7Mon = { g: g, badge: badge, html: html, img: img, key: key, M: M, init: function (game) { V7Mon.G = game; } };
})();
