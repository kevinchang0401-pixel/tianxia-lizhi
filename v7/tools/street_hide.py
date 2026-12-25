"""忍里與海賊砦的街景零件：木柵、望樓、修業場、船、地面、遠景，和忍者／海賊的走路小人。輸出 assets/art2/town/st/、sprites/。"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets'); T = A + '/art2/town/'; O = T + 'st/'
INK, S = (62, 50, 40, 255), 2
def pil(a): return Image.fromarray(np.asarray(a).clip(0, 255).astype('uint8'))
def canvas(w, h=900): I = Image.new('RGBA', (w * S, h * S)); return I, ImageDraw.Draw(I)
def P(p): return [(x * S, y * S) for x, y in p]
def poly(d, p, c, w=2.4): d.polygon(P(p), fill=c + (255,)); d.line(P(list(p) + [p[0]]), fill=INK, width=int(w * S), joint='curve')
def done(I, name, seed=1, q=88):  # 水彩顆粒＋縮小
    a = np.asarray(I, np.float32).copy(); r = np.random.default_rng(seed); h, w = a.shape[:2]; g = nd.gaussian_filter(r.standard_normal((h // 2, w // 2)), (7, 5)); g = np.kron(g / g.std(), np.ones((2, 2))); f = nd.gaussian_filter(r.standard_normal((h // 2, w // 2)), (1.2, 1.2)); f = np.kron(f / f.std(), np.ones((2, 2)))
    a[:a.shape[0], :, :3] *= (1 + g * .055 + f * .02)[..., None]; J = pil(a).resize((w // S, h // S), Image.LANCZOS); J.save(O + name + '.webp', quality=q); print(name, J.size[0])
rng = np.random.default_rng(7)
def wood(b, j=14): k = rng.integers(-j, j); return tuple(int(np.clip(v + k, 0, 255)) for v in b)
def beam(d, x0, y0, x1, y1, w, b=(142, 112, 78)):  # 一根木頭
    v = np.array([x1 - x0, y1 - y0], float); v /= np.hypot(*v); n = np.array([-v[1], v[0]]) * w / 2; q = [(x0 + n[0], y0 + n[1]), (x1 + n[0], y1 + n[1]), (x1 - n[0], y1 - n[1]), (x0 - n[0], y0 - n[1])]; poly(d, q, wood(b), 1.8)
    for t in (-.2, .22): d.line(P([(x0 + n[0] * 2 * t + v[0] * 4, y0 + n[1] * 2 * t + v[1] * 4), (x1 + n[0] * 2 * t - v[0] * 6, y1 + n[1] * 2 * t - v[1] * 6)]), fill=(96, 74, 52, 150), width=S)
# 木柵（480 寬可接）
I, d = canvas(480); x = 0
while x < 480:
    w = 24; t = 622 + int(rng.integers(-9, 10)); poly(d, [(x, 884), (x, t + 22), (x + w / 2, t), (x + w, t + 22), (x + w, 884)], wood((150, 122, 88), 18), 1.8); [d.line(P([(x + u, t + 34), (x + u + 1, 872)]), fill=(104, 82, 58, 130), width=S) for u in (7, 15)]; x += w
for y in (690, 806): d.rectangle(P([(0, y), (480, y + 15)]), fill=(122, 96, 68, 255)); d.line(P([(0, y), (480, y)]), fill=INK, width=4); d.line(P([(0, y + 15), (480, y + 15)]), fill=INK, width=4); [d.line(P([(x + 4, y - 4), (x + 18, y + 19)]), fill=(206, 184, 138, 255), width=8) for x in range(12, 480, 72)]
done(I, 'hd_wall')
def roof(d, x0, x1, y0, y1, over, b=(128, 106, 74)):  # 茅草頂
    p = [(x0 - over, y1), (x0 + (x1 - x0) * .16, y0), (x1 - (x1 - x0) * .16, y0), (x1 + over, y1)]; poly(d, p, b)
    for i in range(int((x1 - x0 + 2 * over) / 5)):
        u = i / ((x1 - x0 + 2 * over) / 5); xb = x0 - over + u * (x1 - x0 + 2 * over); xt = x0 + (x1 - x0) * (.16 + .68 * u); a = rng.uniform(0, .5); d.line(P([(xt + (xb - xt) * a, y0 + (y1 - y0) * a), (xb, y1 - 2)]), fill=wood((96, 78, 52), 24) + (190,), width=S)
    d.line(P([p[0], p[3]]), fill=(84, 66, 44, 255), width=7 * S); d.rounded_rectangle(P([(p[1][0] - 8, y0 - 9), (p[2][0] + 8, y0 + 7)]), 8, fill=(104, 84, 58, 255), outline=INK, width=4)
# 望樓
I, d = canvas(250)
beam(d, 62, 890, 84, 470, 15); beam(d, 188, 890, 166, 470, 15)
for a, b in ((880, 720), (720, 570)): beam(d, 66, a - 20, 180, b, 8); beam(d, 184, a - 20, 70, b, 8)
for x in (112, 138): beam(d, x, 890, x, 480, 6)
for y in range(500, 885, 26): beam(d, 110, y, 140, y, 5)
beam(d, 60, 478, 190, 478, 15); d.rectangle(P([(72, 380), (178, 470)]), fill=(70, 56, 44, 255))
for x in (70, 180): beam(d, x, 478, x, 372, 11)
for x in range(62, 192, 13): beam(d, x, 474, x, 428, 9)
beam(d, 56, 428, 194, 428, 9); d.ellipse(P([(112, 392), (138, 424)]), fill=(196, 156, 84, 255), outline=INK, width=4); roof(d, 58, 192, 306, 374, 24); done(I, 'hd_yagura', 2)
# 修業場：橫木吊樁、草靶、沙坑木樁
I, d = canvas(460)
beam(d, 60, 888, 60, 560, 19); beam(d, 270, 888, 270, 560, 19); beam(d, 34, 578, 296, 578, 19)
for x, y in ((108, 730), (165, 760), (222, 716)): d.line(P([(x, 588), (x, y - 40)]), fill=(196, 172, 124, 255), width=5 * S); poly(d, [(x - 14, y - 44), (x + 14, y - 44), (x + 14, y + 44), (x - 14, y + 44)], (156, 122, 82)); [d.line(P([(x - 14, y + v), (x + 14, y + v)]), fill=(206, 184, 138, 255), width=4 * S) for v in (-24, 22)]
for x, y in ((345, 700), (420, 715)):
    beam(d, x, 888, x, y, 11); d.ellipse(P([(x - 42, y - 48), (x + 42, y + 36)]), fill=(206, 180, 122, 255), outline=INK, width=5); [d.ellipse(P([(x - r, y - 6 - r), (x + r, y - 6 + r)]), outline=(150, 118, 70, 255), width=5) for r in (32, 22)]; d.ellipse(P([(x - 9, y - 15), (x + 9, y + 3)]), fill=(166, 52, 40, 255))
    for u, v in ((-16, -20), (13, 9)): q = [(x + u + np.cos(t * np.pi / 4) * (11 if t % 2 == 0 else 4), y + v + np.sin(t * np.pi / 4) * (11 if t % 2 == 0 else 4)) for t in range(8)]; d.polygon(P(q), fill=(72, 74, 80, 255), outline=INK)
for i, x in enumerate((100, 150, 200, 245)): h = (846, 826, 852, 836)[i]; poly(d, [(x - 13, 890), (x - 13, h), (x + 13, h), (x + 13, 890)], wood((140, 110, 76))); d.ellipse(P([(x - 13, h - 7), (x + 13, h + 7)]), fill=(196, 166, 118, 255), outline=INK, width=4)
d.polygon(P([(304, 890), (312, 858), (400, 852), (446, 862), (456, 890)]), fill=(176, 158, 118, 255)); done(I, 'hd_drill', 3)
# 船：小早船大修，擱在船台上
I, d = canvas(760)
for x in (190, 330, 470, 600): beam(d, x - 42, 892, x, 812, 15); beam(d, x + 42, 892, x, 812, 15)
beam(d, 392, 640, 392, 300, 15); beam(d, 262, 330, 522, 330, 11); poly(d, [(270, 336), (514, 336), (528, 560), (256, 560)], (236, 226, 200)); [d.line(P([(v, 338), (v + (v - 392) * .07, 558)]), fill=(178, 162, 130, 255), width=4) for v in range(302, 500, 34)]
d.ellipse(P([(345, 392), (439, 486)]), fill=(150, 44, 36, 255), outline=INK, width=5); [d.polygon(P([(392 + np.cos(t) * 34, 439 + np.sin(t) * 34), (392 + np.cos(t + 1.1) * 13, 439 + np.sin(t + 1.1) * 13), (392 + np.cos(t - .5) * 13, 439 + np.sin(t - .5) * 13)]), fill=(240, 230, 206, 255)) for t in (0.4, 2.5, 4.6)]
for v in (270, 514): d.line(P([(v, 334), (392, 300)]), fill=(196, 172, 124, 255), width=6)
H = [(60, 640), (120, 668), (330, 690), (560, 684), (690, 640), (724, 590), (742, 600), (716, 690), (650, 780), (560, 820), (230, 822), (140, 780), (86, 710)]; poly(d, H, (134, 98, 64), 3)
for k in (.28, .52, .76): d.line(P([(74 + 40 * k * 2, 655 + 150 * k), (150 + 40 * k, 680 + 140 * k), (330, 690 + 132 * k), (560, 684 + 134 * k), (690 - 60 * k, 645 + 150 * k)]), fill=(84, 60, 42, 255), width=5, joint='curve')
poly(d, [(150, 600), (640, 590), (640, 652), (560, 684), (330, 690), (150, 672)], (164, 128, 84)); [d.line(P([(x, 599), (x, 682 if 200 < x < 600 else 664)]), fill=(96, 72, 50, 255), width=4) for x in range(182, 640, 32)]; [d.rectangle(P([(x, 626), (x + 12, 646)]), fill=(48, 38, 32, 255)) for x in range(206, 620, 64)]
poly(d, [(500, 596), (500, 500), (632, 496), (632, 592)], (176, 142, 98)); d.rectangle(P([(526, 520), (606, 566)]), fill=(58, 46, 40, 255)); [d.line(P([(x, 520), (x, 566)]), fill=(150, 116, 78, 255), width=6) for x in range(538, 606, 14)]; roof(d, 494, 638, 452, 502, 20, (96, 92, 88))
for x in (172, 214): d.line(P([(x, 600), (x, 470)]), fill=INK, width=8); poly(d, [(x + 2, 474), (x + 32, 478), (x + 30, 572), (x + 2, 568)], (156, 48, 38), 1.6)
for i in range(7): beam(d, 212 + i * 52, 694, 180 + i * 52, 800, 6, (176, 146, 104))
beam(d, 86, 660, 20, 892, 20); [beam(d, 72 - i * 9, 712 + i * 30, 96 - i * 9, 718 + i * 30, 5) for i in range(6)]; done(I, 'hd_fune', 4)
# 地面
def road(src, box, name):
    r = np.asarray(Image.open(A + '/bg/' + src).convert('RGB').crop(box), np.float32); r = np.concatenate([r, r[:, ::-1]], 1); y = np.arange(280)[:, None]; r = r * .82 + np.array([226, 216, 190]) * .18; pil(np.dstack([r, np.broadcast_to(np.clip(y / 40, 0, 1) * 255, r.shape[:2])])).save(O + name + '.webp', quality=84)
road('tac_bamboo.jpg', (440, 560, 1140, 840), 'hd_road_n'); road('tac_coast.jpg', (600, 520, 1140, 800), 'hd_road_p')
# 遠景：竹林、海蝕洞
b = np.asarray(Image.open(A + '/bg/tac_bamboo.jpg').convert('RGB').crop((0, 6, 600, 456)).resize((1200, 900), Image.LANCZOS), np.float32); b = np.concatenate([b, b[:, ::-1]], 1); y = np.arange(900)[:, None, None]; pil(b * .8 + np.array([222, 226, 210]) * .2).save(O + 'bg_take.webp', quality=80)
c = np.asarray(Image.open(O + 'bg_coast.webp').convert('RGB'), np.float32); r = np.asarray(Image.open(A + '/bg/tac_coast.jpg').convert('RGB').crop((0, 0, 1240, 430)).resize((1612, 559), Image.LANCZOS), np.float32); X = np.arange(1612); q = np.random.default_rng(3); n = sum(np.sin(X / 1612 * 2 * np.pi * i + q.uniform(0, 7)) * q.normal() / i ** .9 for i in range(3, 60)); n = n / np.abs(n).max()
e = np.clip(np.minimum(X, 1611 - X) / 330, 0, 1) ** .55; top = 520 - e * 400 + n * 46; yy = np.arange(559)[:, None]; m = nd.gaussian_filter((yy > top[None] - 60).astype(np.float32), 1) * np.clip((559 - yy) / 8, 0, 1); m = m[..., None]; r = r * .86 + np.array([232, 226, 206]) * .14; c[330:889, 300:1912] = c[330:889, 300:1912] * (1 - m) + r * m; pil(c).save(O + 'bg_ura.webp', quality=82)
# 走路小人：浪人換忍裝、主角換海賊裝（膚色保留）
def sprite(src, name, f):
    a = np.asarray(Image.open(T + 'sprites/' + src).convert('RGBA'), np.float32).copy(); R, G, B = a[..., 0], a[..., 1], a[..., 2]; yy = np.arange(256)[:, None]; mx = a[..., :3].max(2); mn = a[..., :3].min(2); f(a, R, G, B, yy, mx, (mx - mn) / (mx + 1)); pil(a).save(T + 'sprites/' + name, quality=90)
def nin(a, R, G, B, y, mx, sat):
    lum = (R * .3 + G * .59 + B * .11); skin = nd.gaussian_filter(((R > 196) & (B > 118) & (R - B < 104) & (R - G > 22) & ((y < 64) | (y > 96) & (y < 170) | (y > 226))).astype(np.float32), .8)[..., None]; dk = (lum[..., None] / 255) ** 1.15 * np.array([118, 124, 146]) + np.array([8, 9, 14]); a[..., :3] = a[..., :3] * skin + dk * (1 - skin)
def kai(a, R, G, B, y, mx, sat):
    o = nd.gaussian_filter(((R > 120) & (R - B > 92) & (sat > .5) & (y > 58) & (y < 176)).astype(np.float32), .7)[..., None]; lum = (R * .4 + G * .5 + B * .1)[..., None] / 255; red = lum ** 1.1 * np.array([236, 74, 58]) + np.array([14, 4, 4]); a[..., :3] = a[..., :3] * (1 - o) + red * o
sprite('npc_ronin.webp', 'npc_ninja.webp', nin); sprite('hero_male.webp', 'npc_pirate.webp', kai)
def lord(a, R, G, B, y, mx, sat):  # 中原主公：儒生的白袍換成暗紅，邊飾留金
    rb = nd.gaussian_filter(((mx > 120) & (y > 118) & (y < 238) & ~((R - B > 62) & (R > 190))).astype(np.float32), .7)[..., None]; lum = (R * .3 + G * .5 + B * .2)[..., None] / 255; red = lum ** 1.5 * np.array([176, 44, 40]) + np.array([16, 6, 6]); a[..., :3] = a[..., :3] * (1 - rb) + red * rb
sprite('npc_cn_scholar.webp', 'npc_cn_lord.webp', lord)
