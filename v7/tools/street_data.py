"""把長街景拆成一棟棟去背的店，另外畫各地的遠景。輸出 assets/art2/town/st/。需要 numpy、scipy、Pillow。"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art2', 'town'); O = os.path.join(T, 'st')
B = dict(kome=(0, 372), uma=(338, 800), yuya=(782, 1172), minka=(1160, 1560), sakaba=(1600, 2098), dojo=(2084, 2476), gaku=(2486, 2936), cha=(2916, 3326), kaji=(3318, 3742), shou=(3706, 4128), iyaku=(4108, 4452), jisha=(4528, 4960), shiro=(4920, 5440))
im = Image.open(T + '/town_day_xl.webp').convert('RGB'); a = np.asarray(im, np.float32)
g = nd.gaussian_filter(a.mean(2), 1.2); m = np.hypot(nd.sobel(g, 0), nd.sobel(g, 1)); free = ~nd.binary_closing(m > 22, iterations=3); free[830:] = False
l, _ = nd.label(free); top = np.unique(l[0]); f = nd.binary_opening(~np.isin(l, top[top > 0]), iterations=2)
f[560:, 5130:] = True
l, k = nd.label(f); z = nd.sum(f, l, range(1, k + 1)); f = nd.binary_fill_holes(np.isin(l, [i + 1 for i in range(k) if z[i] > 6000]))
soft = (nd.gaussian_filter(a.max(2) - a.min(2), 6) < 40) & (nd.gaussian_filter(np.abs(m), 7) < 34) & (g > 110); box = np.zeros_like(soft)  # 遠山只出現在這幾塊，其他地方別動，免得挖到白牆
for x0, x1, y1 in ((1480, 2110, 262), (2080, 2500, 345), (4570, 4950, 470)): box[:y1, x0:x1] = True
soft &= box; f &= ~nd.binary_opening(soft, iterations=4); l, k = nd.label(f); z = nd.sum(f, l, range(1, k + 1)); f = np.isin(l, [i + 1 for i in range(k) if z[i] > 60000])
for x0, x1, y1 in ((1660, 2098, 390), (2084, 2440, 458), (4900, 5030, 596)): f[:y1, x0:x1] = False
al = nd.gaussian_filter(nd.binary_erosion(f, iterations=2).astype(np.float32), 1.3)
al *= np.clip((896 - np.arange(1080)) / 24, 0, 1)[:, None]
tr = al.copy(); al[:566, 4398:4452] = 0; al[:690, 4528:4574] = 0  # 醫館與寺社之間那棵杉樹另外存
for n, (x0, x1) in B.items():
    s = al[:, x0:x1].copy(); w = x1 - x0; e = np.ones(w); q = 12
    if x0: e[:q] = np.linspace(0, 1, q)
    if x1 < 5440: e[-q:] = np.linspace(1, 0, q)
    s *= e; Image.fromarray(np.dstack([a[:, x0:x1], s * 255]).astype('uint8')[:900]).save(f'{O}/{n}.webp', quality=86)
# 樹：蓋住店與店之間的空隙
t = tr[:, 4396:4574].copy(); t[440:, :62] = 0; t[440:, 140:] = 0; t[430:700, 40:62] = 0; t[846:] = 0; t[:, :6] = 0; t[:, -6:] = 0; t = nd.gaussian_filter(t, 1)
Image.fromarray(np.dstack([a[:, 4396:4574], t * 255]).astype('uint8')[:900]).save(f'{O}/tree.webp', quality=86)
# 地面：取一段石板路，左右接得起來
r = a[800:1080, 2950:4350].copy(); n = 200; w = np.linspace(0, 1, n)[None, :, None]; r[:, :n] = r[:, :n] * w + a[800:1080, 4350:4350 + n] * (1 - w); r = r[:, :1400]
sand = np.array([214, 200, 170], np.float32); y = np.arange(280)[:, None, None]; mx = np.clip((y - 66) / 16, 0, 1); rng = np.random.default_rng(3)
tex = nd.gaussian_filter(rng.standard_normal((280, 1400)), (2, 9), mode='wrap')[..., None] * 22; r = (sand + tex) * (1 - mx) + r * mx
Image.fromarray(np.dstack([r.clip(0, 255), np.broadcast_to(np.clip(y[..., 0] / 26, 0, 1) * 255, (280, 1400))]).astype('uint8')).save(f'{O}/road.webp', quality=86)
# 遠景（可左右相接，2400×900）
W, H = 2400, 900; X = np.arange(W)
def noise(seed, amp, lo, hi):
    q = np.random.default_rng(seed); s = np.zeros(W)
    for i in range(lo, hi): s += np.sin(X / W * 2 * np.pi * i + q.uniform(0, 7)) * q.normal() / i ** 1.15
    return s / np.abs(s).max() * amp
grain = nd.gaussian_filter(np.random.default_rng(9).standard_normal((H, W)), 5, mode='wrap'); grain /= grain.std()
fold = nd.gaussian_filter(np.random.default_rng(5).standard_normal((H, W)), (20, 13), mode='wrap'); fold /= fold.std()
YY = np.arange(H)[:, None]
def paper():
    c = np.zeros((H, W, 3), np.float32); c[:] = (246, 239, 222); c -= (YY[..., None] / H * np.array([4, 6, 14])); return c + grain[..., None] * 1.2
def ridge(c, line, col, fade, st=.9, tex=.07):  # 水墨山：稜線最濃，往下化開
    d = YY - line[None]; k = np.clip(d / 3, 0, 1) * np.exp(-np.clip(d, 0, None) / fade) * st * (1 + fold * tex + grain * .05); k = np.clip(k, 0, 1)[..., None]; return c * (1 - k) + np.array(col, np.float32) * k
def peak(cx, y0, w, p=1.0): d = np.abs((X - cx + W / 2) % W - W / 2); return y0 + 520 * (1 - np.exp(-(d / w) ** p))
def save(n, c): Image.fromarray(c.clip(0, 255).astype('uint8')).save(f'{O}/bg_{n}.webp', quality=82)
HILL, FAR, MID = (128, 142, 134), (176, 188, 190), (112, 134, 122)
def hills(c, s=0): c = ridge(c, 470 + noise(11 + s, 46, 2, 9), FAR, 210, .6); return ridge(c, 560 + noise(12 + s, 44, 3, 14), HILL, 170, .62)
save('plain', hills(paper()))
c = paper(); c = ridge(c, 250 + noise(21, 105, 3, 30), FAR, 330, .72, .12); c = ridge(c, 370 + noise(22, 95, 3, 34), (138, 152, 152), 260, .74, .13); save('mount', ridge(c, 520 + noise(23, 60, 4, 30), MID, 200, .8, .1))
def sea(c, sails=6):
    k = np.clip((YY - 500) / 3, 0, 1)[..., None]; wave = (nd.gaussian_filter(np.random.default_rng(6).standard_normal((H, W)), (1.6, 34), mode='wrap')[..., None]); wave = np.clip(wave / wave.std() - .9, 0, 1.2) * np.clip((YY[..., None] - 500) / 90, .25, 1)
    w = np.array([168, 194, 200]) - (YY[..., None] - 500).clip(0) * np.array([.09, .05, .04]) + wave * 34; c = c * (1 - k * .86) + w * k * .86
    I = Image.fromarray(c.clip(0, 255).astype('uint8')); d = ImageDraw.Draw(I); q = np.random.default_rng(4)
    for i in range(sails):
        x, y = int((i + .5 + q.uniform(-.3, .3)) * W / sails), int(q.uniform(512, 610)); s = .55 + (y - 500) / 120
        d.polygon([(x - 34 * s, y), (x + 36 * s, y - 3 * s), (x + 26 * s, y + 11 * s), (x - 24 * s, y + 11 * s)], fill=(104, 88, 70)); d.rectangle([x - 1, y - 62 * s, x + 1, y], fill=(96, 80, 62)); d.polygon([(x - 21 * s, y - 58 * s), (x + 23 * s, y - 58 * s), (x + 26 * s, y - 12 * s), (x - 24 * s, y - 12 * s)], fill=(238, 230, 208), outline=(150, 134, 108))
        for v in (-7, 8): d.line([x + v * s, y - 57 * s, x + v * s, y - 13 * s], fill=(190, 176, 148))
    return np.asarray(I.filter(ImageFilter.GaussianBlur(.8)), np.float32)
def isles(c, s=0): v = 520 + noise(31 + s, 90, 2, 7); v = np.where(v < 497, v, 2000); return ridge(c, v, (134, 154, 150), 60, .75)
def coast(c, n=6): c = sea(c, n); hz = c.copy(); c = isles(paper(), 0); k = (YY < 500)[..., None]; return np.where(k, c, hz)
save('coast', coast(paper()))
def snowcap(c, line, alt, amp): # 雪線以固定高度為準，邊緣是一條條往下的稜
    z = alt + amp * (np.abs(np.sin(X / 23.0 + noise(61, 3, 2, 12))) * .7 + np.abs(np.sin(X / 9.7)) * .3 - .5) + noise(62, amp * .7, 2, 12); k = np.clip((YY - line[None]) / 3, 0, 1) * np.clip((z[None] - YY) / 5, 0, 1) * (1 - np.clip(fold * .1, 0, .35)); return c * (1 - k[..., None] * .92) + np.array([253, 253, 252]) * k[..., None] * .92
c = paper(); L1 = 270 + noise(41, 100, 3, 26); c = snowcap(ridge(c, L1, (158, 172, 188), 330, .8, .09), L1, 372, 70); L2 = 430 + noise(42, 78, 3, 28); c = snowcap(ridge(c, L2, (142, 160, 174), 240, .8, .09), L2, 486, 60); save('snow', c)
F = np.maximum(peak(900, 170, 420, 1.0), 170 + 9 * np.abs(np.sin(X / 13.0))); fj = lambda c: snowcap(ridge(c, F, (134, 152, 178), 420, .86, .1), F, 285, 62)
save('fuji', ridge(fj(paper()), 560 + noise(12, 44, 3, 14), HILL, 170, .66)); 
c = fj(paper()); s = sea(paper(), 5); save('fujisea', np.where((YY < 500)[..., None], c, s))
V = np.maximum(peak(1300, 250, 330, 1.15), 262 + 10 * np.sin(X / 17.0)); c = ridge(paper(), V, (132, 138, 134), 300, .86, .12); pl = np.zeros((H, W), np.float32); q = np.random.default_rng(8)
for i in range(40): u = i / 40; r_ = 18 + 70 * u; x, y = 1300 + 260 * u ** 1.3 + q.normal() * 16 * u, 250 - 210 * u + q.normal() * 10; pl = np.maximum(pl, np.exp(-(((X - x) / r_) ** 2 + ((YY - y) / (r_ * .7)) ** 2) * 1.2) * (.62 - .4 * u))
pl = np.clip(pl * (1 + fold * .1 + grain * .08), 0, 1)[..., None]; c = c * (1 - pl) + np.array([150, 148, 142]) * pl; save('volcano', np.where((YY < 500)[..., None], c, sea(paper(), 5)))
c = hills(paper(), 50); I = Image.fromarray(c.clip(0, 255).astype('uint8')); d = ImageDraw.Draw(I)
def pagoda(x, y, s, col):
    for i in range(5): w = (62 - i * 7) * s; yy = y - i * 34 * s; d.polygon([(x - w, yy), (x - w * .62, yy - 14 * s), (x + w * .62, yy - 14 * s), (x + w, yy), (x + w * .9, yy + 4 * s), (x - w * .9, yy + 4 * s)], fill=col); d.rectangle([x - w * .5, yy, x + w * .5, yy + 22 * s], fill=tuple(int(v * .5 + 120) for v in col))
    d.rectangle([x - 1.6 * s, y - 210 * s, x + 1.6 * s, y - 148 * s], fill=col)
for x, y, s in ((420, 585, 1.25), (1500, 575, .8), (2060, 600, 1.0)): pagoda(x, y, s, (120, 124, 122))
for i in range(26): x = 60 + i * 91; w = 40 + (i * 37) % 34; y = 640 - (i * 53) % 40; d.polygon([(x - w, y), (x - w * .7, y - 26), (x + w * .7, y - 26), (x + w, y)], fill=(150, 152, 146))
save('miyako', np.asarray(I.filter(ImageFilter.GaussianBlur(1.6)), np.float32))
# 店與店之間的矮牆：灰瓦頂、白土牆、石腳
W2, H2 = 480, 900; q = np.random.default_rng(12); I = Image.new('RGBA', (W2, H2)); d = ImageDraw.Draw(I); ink = (74, 70, 64, 255)
d.rectangle([0, 640, W2, 800], fill=(236, 228, 208, 255)); d.rectangle([0, 796, W2, 880], fill=(168, 164, 150, 255))
for y in (796, 824, 852):
    x = -30 + (y % 3) * 14
    while x < W2: w = q.integers(34, 66); d.rounded_rectangle([x, y, x + w, y + 28], 8, fill=tuple(int(v) for v in np.array([176, 172, 158]) + q.integers(-14, 14)) + (255,), outline=(112, 108, 98, 255), width=2); x += w
d.polygon([(0, 596), (W2, 596), (W2, 646), (0, 646)], fill=(120, 124, 126, 255))
for x in range(0, W2, 16): d.line([x, 600, x, 640], fill=(82, 86, 90, 255), width=3); d.ellipse([x - 7, 634, x + 7, 648], fill=(132, 136, 138, 255), outline=ink)
d.rounded_rectangle([-10, 586, W2 + 10, 602], 6, fill=(104, 108, 112, 255), outline=ink, width=2)
c = np.asarray(I.filter(ImageFilter.GaussianBlur(.9)), np.float32).copy(); c[..., :3] += nd.gaussian_filter(q.standard_normal((H2, W2)), (9, 5), mode='wrap')[..., None] * 60; c[..., :3] = c[..., :3] * .82 + np.array([238, 230, 210]) * .18
Image.fromarray(c.clip(0, 255).astype('uint8')).save(f'{O}/wall.webp', quality=84)
