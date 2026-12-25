"""把長街景拆成一棟棟去背的店，另外畫各地的遠景。輸出 assets/art2/town/st/。需要 numpy、scipy、opencv、Pillow。"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art2', 'town'); O = os.path.join(T, 'st')
# 每棟的外框（原圖座標，手描的多邊形），框內 12px 以外一定留、框線附近交給 GrabCut 貼著墨線修
P = dict(
  uma=[(348,896),(348,800),(368,790),(383,770),(383,590),(346,588),(342,555),(436,488),(436,424),(428,408),(488,408),(488,455),(528,428),(543,420),(558,430),(776,558),(770,588),(723,592),(723,770),(748,790),(748,896)],
  sakaba=[(1628,896),(1628,826),(1664,812),(1664,640),(1658,622),(1700,578),(1724,574),(1724,540),(1698,535),(1698,480),(1686,466),(1692,454),(1772,396),(1782,376),(1794,371),(2090,371),(2100,384),(2138,472),(2130,492),(2116,502),(2112,516),(2068,556),(2072,576),(2078,600),(2076,640),(2084,652),(2090,800),(2090,896)],
  dojo=[(2112,896),(2112,640),(2088,640),(2074,626),(2098,602),(2098,586),(2078,578),(2066,562),(2112,528),(2138,480),(2138,441),(2442,441),(2440,480),(2456,530),(2484,558),(2478,578),(2454,588),(2452,602),(2472,630),(2462,638),(2500,638),(2500,656),(2490,850),(2480,896)],
  gaku=[(2492,896),(2494,780),(2506,760),(2504,650),(2482,572),(2488,540),(2580,500),(2594,446),(2594,426),(2868,426),(2870,446),(2902,520),(2934,546),(2930,572),(2908,592),(2902,602),(2902,690),(2926,692),(2926,896)],
  cha=[(2922,896),(2922,790),(2940,780),(2944,715),(2958,700),(2926,650),(2926,620),(2974,585),(3018,588),(3018,574),(2966,566),(2960,535),(3044,496),(3124,440),(3130,421),(3156,421),(3162,440),(3246,500),(3320,530),(3320,560),(3322,600),(3322,896)],
  kaji=[(3336,896),(3336,800),(3358,790),(3372,770),(3372,592),(3326,592),(3320,558),(3532,430),(3546,420),(3562,430),(3606,455),(3606,424),(3598,408),(3654,408),(3654,490),(3776,566),(3772,594),(3734,600),(3728,612),(3728,780),(3748,790),(3748,896)],
  shou=[(3714,896),(3714,800),(3728,790),(3728,664),(3772,662),(3776,590),(3774,566),(3764,522),(3712,506),(3712,486),(3816,404),(3930,337),(3950,337),(4100,480),(4098,494),(4070,502),(4066,586),(4114,640),(4108,656),(4100,656),(4100,896)],
  iyaku=[(4138,896),(4138,655),(4130,600),(4146,588),(4140,500),(4116,470),(4112,440),(4122,391),(4384,390),(4396,408),(4470,484),(4468,500),(4462,506),(4462,556),(4440,566),(4434,580),(4462,584),(4494,628),(4488,642),(4488,706),(4454,714),(4454,746),(4476,792),(4492,808),(4528,814),(4528,896)],
  jisha=[(4574,896),(4574,772),(4540,770),(4538,690),(4544,640),(4538,608),(4580,590),(4578,576),(4520,562),(4500,532),(4564,500),(4576,442),(4574,416),(4600,416),(4600,378),(4616,378),(4622,413),(4708,410),(4712,400),(4722,410),(4786,414),(4794,382),(4804,378),(4808,416),(4830,416),(4828,450),(4838,490),(4862,523),(4916,533),(4914,560),(4902,594),(4896,602),(4896,638),(4862,642),(4864,690),(4886,718),(4908,688),(4920,692),(4952,726),(4946,762),(4944,820),(4957,850),(4957,896)],
  shiro=[(4962,896),(4962,554),(5050,546),(5050,510),(4988,508),(4974,476),(4988,456),(5080,440),(5094,424),(5094,354),(5034,354),(5013,342),(5013,314),(5050,320),(5084,288),(5158,214),(5170,194),(5162,170),(5178,146),(5198,160),(5198,188),(5300,136),(5350,114),(5350,92),(5364,74),(5386,50),(5396,100),(5404,130),(5442,210),(5442,896)])
SMOKE = dict(uma=(352, 318, 490, 412), kaji=(3600, 318, 3740, 412))
PINE = [(2400,440),(2400,392),(2440,376),(2478,330),(2470,268),(2700,268),(2724,436),(2604,436),(2590,500),(2490,562),(2484,528),(2448,500),(2446,446)]
CEDAR = [(4394,176),(4592,176),(4592,402),(4568,414),(4556,446),(4534,492),(4504,520),(4500,540),(4524,566),(4526,680),(4518,752),(4478,752),(4490,650),(4496,630),(4470,585),(4466,556),(4466,500),(4474,484),(4440,450),(4394,404)]
CROP = dict(uma=(338, 800), sakaba=(1600, 2144), dojo=(2064, 2508), gaku=(2396, 2936), cha=(2916, 3326), kaji=(3318, 3778), shou=(3706, 4116), iyaku=(4108, 4532), jisha=(4498, 4960), shiro=(4920, 5440))
im = Image.open(T + '/town_day_xl.webp').convert('RGB'); a = np.asarray(im, np.float32); HH, WW = a.shape[:2]
def poly(p):
    I = Image.new('L', (WW, HH)); ImageDraw.Draw(I).polygon([tuple(v) for v in p], fill=1); return np.asarray(I).astype(bool)
def cut(p, low=560):  # 框線內外各 9px 讓 GrabCut 決定
    q = poly(p); x0, x1 = max(0, min(v[0] for v in p) - 30), min(WW, max(v[0] for v in p) + 30); Q = q[:900, x0:x1]
    M = np.where(Q, 1, 0).astype('uint8'); M[~nd.binary_dilation(Q, iterations=3)] = 0; M[nd.binary_dilation(Q, iterations=3) & ~Q] = 2; M[Q] = 3; M[nd.binary_erosion(Q, iterations=11, border_value=1)] = 1
    cv2.grabCut(a[:900, x0:x1, ::-1].astype('uint8').copy(), M, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    k = nd.binary_fill_holes(nd.binary_opening((M == 1) | (M == 3), iterations=1)); l, n = nd.label(k)
    if n > 1: z = nd.sum(k, l, range(1, n + 1)); k = np.isin(l, [i + 1 for i in range(n) if z[i] > 900])
    y = np.arange(900)[:, None]; pale = (a[:900, x0:x1].mean(2) > 196) & (y < low) & ~nd.binary_erosion(Q, iterations=24, border_value=1); k &= ~nd.binary_propagation(~k, mask=~k | pale)  # 屋簷外殘留的天空
    k = nd.binary_opening(k, iterations=1)
    o = np.zeros((HH, WW), np.float32); o[:900, x0:x1] = nd.gaussian_filter(k.astype(np.float32), .8); return o
def leaf(p):  # 樹與煙：比天空深的地方就留
    q = poly(p); lum = a.mean(2); sky = nd.gaussian_filter(nd.maximum_filter(lum, 41), 20); d = np.clip((sky - lum - 26) / 34, 0, 1); d = np.maximum(d, nd.gaussian_filter((nd.gaussian_filter(d, 3) > .5).astype(np.float32), 1.2)); return d * nd.gaussian_filter(q.astype(np.float32), 2)
S = {}
for n, p in P.items():
    m = cut(p, 478 if n == 'shou' else 560); x0, x1 = CROP[n]
    if n in SMOKE: u, v, w, h = SMOKE[n]; m = np.maximum(m, leaf([(u, v), (w, v), (w, h), (u, h)]) * .8)
    if n == 'gaku': m = np.maximum(m, leaf(PINE))
    lo, hi = min(v[0] for v in p), max(v[0] for v in p); x = np.arange(WW); y = np.arange(HH)[:, None]  # 腳下的地面往兩側化開
    m = np.maximum(m, np.clip((y - 838) / 16, 0, 1) * np.clip((x - lo) / 26, 0, 1) * np.clip((hi - x) / 26, 0, 1)); m = m * np.clip((896 - y) / 24, 0, 1)
    S[n] = np.dstack([a[:, x0:x1], m[:, x0:x1] * 255]).clip(0, 255).astype('uint8')[:900]
for n, s in (('kome', 'shou'), ('yuya', 'cha'), ('minka', 'gaku')): S[n] = S[s][:, ::-1]
for n, v in S.items(): Image.fromarray(v).save(f'{O}/{n}.webp', quality=88); print(n, v.shape[1])
c = leaf(CEDAR); Image.fromarray(np.dstack([a[:, 4390:4596], c[:, 4390:4596] * 255]).clip(0, 255).astype('uint8')[:900]).save(f'{O}/tree.webp', quality=88)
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
