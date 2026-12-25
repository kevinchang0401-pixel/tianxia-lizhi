"""中原街景：把長街景拆成一棟棟去背的店、樹、牆、路，加畫中原的遠景。輸出 assets/art2/town/st/cn_*.webp。需要 numpy、scipy、opencv、Pillow。"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art2', 'town'); O = os.path.join(T, 'st')
a = np.asarray(Image.open(T + '/town_day_xl_cn.webp').convert('RGB'), np.float32); HH, WW = a.shape[:2]; F = 944  # F：建築腳下的地面線
def flip(src, c, sel):  # 沿中軸 c 把好的半邊鏡射過去，蓋掉原圖兩棟重疊的殘影
    b = src.copy(); x = np.arange(WW); m = np.clip(np.round(2 * c - x), 0, WW - 1).astype(int); k = np.broadcast_to(sel(x[None, :], np.arange(HH)[:, None]), (HH, WW)); b[k] = src[:, m][k]; return b
A = dict(gaku=flip(a, 2738.5, lambda x, y: (x > 2738) & (x < 3010)), shou=flip(a, 3954, lambda x, y: (x > 4086) & (x < 4200) & (y < 768)), iyaku=flip(flip(a, 4337, lambda x, y: (x < 4169) & (x > 4080)), 4337, lambda x, y: (x < 4230) & (x > 4080) & (y < 752)))
GL = [(2505, F), (2498, 934), (2540, 902), (2548, 862), (2530, 866), (2482, 858), (2480, 838), (2505, 820), (2514, 800), (2545, 786), (2582, 800), (2585, 775), (2536, 748), (2534, 728), (2560, 725), (2598, 722), (2614, 682), (2608, 672), (2618, 664), (2630, 680)]
P = dict(
  uma=[(362, F), (362, 890), (392, 858), (400, 800), (376, 792), (378, 780), (402, 762), (400, 752), (392, 746), (432, 690), (426, 676), (432, 672), (450, 678), (450, 648), (488, 648), (488, 678), (700, 678), (714, 670), (716, 682), (706, 694), (752, 742), (750, 752), (722, 756), (764, 788), (760, 798), (742, 800), (742, 868), (776, 895), (774, 925), (740, 930), (740, F)],
  sakaba=[(1660, F), (1660, 880), (1668, 860), (1668, 775), (1638, 770), (1636, 748), (1690, 700), (1680, 686), (1684, 682), (1700, 690), (1960, 692), (1974, 682), (1978, 690), (1964, 700), (2010, 748), (2018, 735), (2026, 736), (2020, 752), (2042, 750), (2044, 756), (2036, 765), (2054, 775), (2052, 862), (2014, 866), (2004, 935), (1996, F)],
  dojo=[(2050, F), (2050, 898), (2088, 895), (2094, 870), (2100, 795), (2110, 770), (2030, 718), (2030, 700), (2066, 702), (2064, 697), (2120, 695), (2142, 655), (2132, 645), (2138, 642), (2152, 652), (2410, 652), (2422, 642), (2426, 650), (2416, 660), (2440, 694), (2494, 696), (2496, 702), (2528, 700), (2532, 718), (2455, 765), (2460, 780), (2466, 870), (2472, 893), (2508, 898), (2508, F)],
  gaku=GL + [(5477 - x, y) for x, y in GL[::-1]],
  cha=[(2904, F), (2904, 902), (2932, 895), (2936, 836), (2916, 850), (2906, 832), (2908, 800), (2914, 795), (2894, 772), (2894, 764), (2944, 760), (2944, 748), (2950, 740), (2948, 668), (2935, 662), (2930, 716), (2914, 702), (2916, 668), (2920, 655), (2902, 640), (2904, 630), (2962, 626), (2986, 594), (2980, 584), (2986, 582), (3000, 590), (3196, 590), (3206, 582), (3212, 586), (3206, 596), (3224, 626), (3286, 630), (3290, 640), (3270, 655), (3276, 668), (3276, 702), (3264, 718), (3256, 702), (3256, 662), (3244, 668), (3244, 740), (3248, 748), (3248, 760), (3298, 764), (3298, 774), (3278, 795), (3284, 806), (3284, 832), (3274, 850), (3258, 836), (3258, 893), (3280, 902), (3280, F)],
  kaji=[(3312, F), (3312, 908), (3326, 870), (3348, 868), (3348, 802), (3326, 794), (3328, 782), (3366, 762), (3364, 754), (3338, 750), (3340, 742), (3382, 690), (3374, 676), (3380, 670), (3396, 677), (3602, 678), (3602, 648), (3640, 648), (3642, 676), (3660, 670), (3664, 676), (3656, 690), (3702, 742), (3700, 752), (3678, 758), (3712, 788), (3710, 797), (3692, 800), (3692, 855), (3702, 856), (3716, 900), (3734, 924), (3732, 934), (3700, 936), (3690, F)],
  shou=[(3748, F), (3748, 902), (3784, 896), (3772, 800), (3764, 796), (3764, 850), (3736, 850), (3736, 772), (3750, 768), (3782, 768), (3730, 744), (3730, 728), (3780, 720), (3800, 716), (3822, 684), (3816, 668), (3822, 664), (3836, 674), (4072, 674), (4086, 664), (4092, 668), (4086, 684), (4108, 716), (4128, 720), (4178, 728), (4178, 744), (4120, 770), (4134, 788), (4148, 798), (4144, 812), (4134, 812), (4126, 903), (4112, 910), (4112, 940), (4106, F)],
  iyaku=[(4160, F), (4158, 900), (4150, 898), (4150, 850), (4148, 800), (4148, 752), (4128, 748), (4126, 736), (4192, 690), (4184, 664), (4188, 660), (4202, 666), (4472, 666), (4486, 660), (4490, 664), (4482, 690), (4548, 736), (4546, 748), (4536, 752), (4536, 768), (4546, 780), (4544, 804), (4534, 822), (4524, 806), (4524, 858), (4544, 862), (4544, 890), (4550, 902), (4540, 922), (4500, F)],
  jisha=[(4590, F), (4590, 870), (4614, 862), (4616, 768), (4608, 760), (4620, 742), (4562, 710), (4562, 694), (4595, 698), (4594, 690), (4638, 686), (4654, 650), (4650, 630), (4660, 618), (4672, 628), (4674, 640), (4850, 640), (4850, 624), (4862, 618), (4870, 634), (4866, 650), (4882, 688), (4926, 690), (4928, 698), (4958, 698), (4958, 712), (4912, 738), (4910, 760), (4906, 770), (4906, 864), (4932, 868), (4932, 896), (4906, 900), (4914, 930), (4850, 934), (4840, F)],
  shiro=[(4976, F), (4976, 872), (5012, 862), (5018, 745), (5010, 732), (5024, 724), (4998, 722), (4954, 682), (4954, 665), (4990, 670), (4992, 660), (5040, 662), (5060, 620), (5056, 600), (5068, 592), (5078, 604), (5078, 612), (5294, 612), (5294, 598), (5306, 592), (5318, 604), (5314, 622), (5334, 660), (5378, 660), (5380, 670), (5418, 664), (5420, 680), (5380, 718), (5352, 728), (5362, 736), (5354, 748), (5358, 862), (5398, 872), (5398, F)])
def cut(src, p):
    x0, x1 = max(0, min(v[0] for v in p) - 30), min(WW, max(v[0] for v in p) + 30); I = Image.new('L', (WW, HH)); ImageDraw.Draw(I).polygon([tuple(v) for v in p], fill=1); Q = np.asarray(I).astype(bool)[:F, x0:x1]
    M = np.zeros(Q.shape, 'uint8'); M[nd.binary_dilation(Q, iterations=3)] = 2; M[Q] = 3; M[nd.binary_erosion(Q, iterations=8, border_value=1)] = 1
    cv2.grabCut(src[:F, x0:x1, ::-1].clip(0, 255).astype('uint8').copy(), M, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    k = nd.binary_fill_holes(nd.binary_opening((M == 1) | (M == 3), iterations=1)); l, n = nd.label(k)
    if n > 1: z = nd.sum(k, l, range(1, n + 1)); k = np.isin(l, [i + 1 for i in range(n) if z[i] > 700])
    y = np.arange(F)[:, None]; pale = (src[:F, x0:x1].mean(2) > 188) & (y < 780) & ~nd.binary_erosion(Q, iterations=16, border_value=1); k &= ~nd.binary_propagation(~k, mask=~k | pale)
    lo, hi = min(v[0] for v in p), max(v[0] for v in p); x = np.arange(x0, x1); m = nd.gaussian_filter(nd.binary_opening(k, iterations=1).astype(np.float32), .8)
    m = np.maximum(m, np.clip((y - 905) / 16, 0, 1) * np.clip((x - lo) / 30, 0, 1) * np.clip((hi - x) / 30, 0, 1)) * np.clip((F - y) / 26, 0, 1); w = slice(lo - x0, hi - x0); return np.dstack([src[:F, x0:x1], m * 255])[:, w]
S = {n: cut(A.get(n, a), p) for n, p in P.items()}
for n, s in (('kome', 'shou'), ('yuya', 'cha'), ('minka', 'sakaba')): S[n] = S[s][:, ::-1]
# 地面線 944 對到日本街景的 896：整棟上移 48，圖高統一 900
for n, v in S.items(): o = np.zeros((900, v.shape[1], 4), np.float32); o[:896] = v[48:944]; o[..., :3][o[..., 3] == 0] = 128; Image.fromarray(o.clip(0, 255).astype('uint8')).save(f'{O}/cn_{n}.webp', quality=88); print(n, v.shape[1])
def leaf(box, name, base, cutp=None, k0=20, k1=34):  # 樹：比天空深就留；base＝樹腳，對到圖高 747
    x0, y0, x1, y1 = box; q = a[y0:y1, x0:x1]; lum = q.mean(2); sky = nd.gaussian_filter(nd.maximum_filter(lum, 41), 18); d = np.clip((sky - lum - k0) / k1, 0, 1); I = Image.new('L', (x1 - x0, y1 - y0)); ImageDraw.Draw(I).polygon([(x - x0, y - y0) for x, y in cutp or [(x0 + 4, y0 + 4), (x1 - 4, y0 + 4), (x1 - 4, y1), (x0 + 4, y1)]], fill=255)
    d *= nd.gaussian_filter(np.asarray(I, np.float32) / 255, 2); o = np.zeros((900, x1 - x0, 4), np.float32); t = 747 - (base - y0); o[t:t + y1 - y0] = np.dstack([q, d * 255]); Image.fromarray(o.clip(0, 255).astype('uint8')).save(f'{O}/cn_{name}.webp', quality=88); print(name, x1 - x0)
leaf((3664, 606, 3812, 786), 'pine', 786, [(3664, 606), (3762, 606), (3806, 640), (3812, 700), (3768, 716), (3724, 748), (3716, 786), (3697, 786), (3702, 744), (3682, 716), (3664, 690)], 34, 30)
leaf((636, 556, 850, 806), 'willow', 806, [(640, 668), (640, 630), (690, 600), (704, 560), (790, 560), (846, 600), (846, 622), (802, 640), (800, 748), (792, 762), (798, 806), (770, 806), (762, 760), (738, 716), (716, 680), (690, 672)], 24, 26)
# 牆：兩段乾淨的原圖，各自鏡射後相接
w1, w2 = a[752:900, 4916:5008], a[752:900, 5360:5438]; w = np.concatenate([w1, w1[:, ::-1], w2, w2[:, ::-1]], 1); W2 = w.shape[1]; lo = a[856:900, 4916:4972]; lo = np.concatenate([lo, lo[:, ::-1]] * 3, 1); w[104:] = np.asarray(Image.fromarray(lo.clip(0, 255).astype('uint8')).resize((W2, 44), Image.LANCZOS)); o = np.zeros((900, W2, 4), np.float32); y = np.arange(148)[:, None]; m = np.broadcast_to(np.clip((y - 7) / 3, 0, 1) * np.clip((148 - y) / 12, 0, 1), (148, W2)); o[734:882] = np.dstack([w, m * 255]); o[640:882] = np.asarray(Image.fromarray(o[734:882].clip(0, 255).astype('uint8')).resize((W2, 242), Image.LANCZOS)); Image.fromarray(o.clip(0, 255).astype('uint8')).save(f'{O}/cn_wall.webp', quality=86); print('wall', W2)
# 路：原圖的石板路，左右接得起來；上緣是沙土
r = a[900:1080, 2960:4160].copy(); n = 160; k = np.linspace(0, 1, n)[None, :, None]; r[:, :n] = r[:, :n] * k + a[900:1080, 4160:4160 + n] * (1 - k); y = np.arange(280)[:, None, None]; o = np.zeros((280, 1200, 3), np.float32); rng = np.random.default_rng(3)
o[:] = np.array([214, 196, 158]) + nd.gaussian_filter(rng.standard_normal((280, 1200)), (2, 9), mode='wrap')[..., None] * 22; o2 = o.copy(); o2[52:232] = r; o2[232:] = r[-48:][::-1]; mx = np.clip((y - 96) / 10, 0, 1); o = o * (1 - mx) + o2 * mx
Image.fromarray(np.dstack([o.clip(0, 255), np.broadcast_to(np.clip(y[..., 0] / 26, 0, 1) * 255, (280, 1200))]).astype('uint8')).save(f'{O}/cn_road.webp', quality=86)
# 遠景（左右可接，2400×900）
W, H = 2400, 900; X = np.arange(W); YY = np.arange(H)[:, None]
def noise(seed, amp, lo, hi):
    q = np.random.default_rng(seed); s = np.zeros(W)
    for i in range(lo, hi): s += np.sin(X / W * 2 * np.pi * i + q.uniform(0, 7)) * q.normal() / i ** 1.15
    return s / np.abs(s).max() * amp
def soft(seed, s): g = nd.gaussian_filter(np.random.default_rng(seed).standard_normal((H, W)), s, mode='wrap'); return g / g.std()
grain, fold = soft(9, 5), soft(5, (20, 13))
def paper(top=(240, 226, 190), low=(246, 239, 222)): k = np.clip(YY / 420, 0, 1)[..., None]; return np.array(top) * (1 - k) + np.array(low) * k + grain[..., None] * 1.2
def ridge(c, line, col, fade, st=.9, tex=.1): d = YY - line[None]; k = np.clip(np.clip(d / 3, 0, 1) * np.exp(-np.clip(d, 0, None) / fade) * st * (1 + fold * tex + grain * .05), 0, 1)[..., None]; return c * (1 - k) + np.array(col, np.float32) * k
def save(n, c): Image.fromarray(np.asarray(c).clip(0, 255).astype('uint8')).save(f'{O}/bg_{n}.webp', quality=82)
def karst(seed, n, y, amp, wd):  # 江南的石峰：一根根圓頂
    q = np.random.default_rng(seed); s = np.full(W, 2000.)
    for i in range(n): cx, h, w = (i + q.uniform(.1, .9)) * W / n, amp * q.uniform(.45, 1), wd * q.uniform(.7, 1.3); d = np.abs((X - cx + W / 2) % W - W / 2) / w; s = np.minimum(s, y - h * np.clip(1 - d ** 2.6, 0, 1) + (d > 1) * 900 + 3 * np.sin(X / 7.) + 4 * np.sin(X / 17.))
    return np.minimum(s, y + noise(seed + 1, 16, 3, 12))
c = ridge(paper(), karst(71, 9, 560, 300, 96), (170, 186, 186), 260, .7); c = ridge(c, karst(81, 7, 600, 260, 118), (124, 148, 138), 230, .78, .13); save('karst', c)
c = ridge(paper(), 400 + noise(31, 90, 3, 22), (188, 194, 186), 300, .7); c = ridge(c, 500 + noise(33, 60, 3, 26), (146, 158, 140), 240, .74, .12); save('cn_hill', c)
z = 470 + noise(41, 64, 2, 14); c = ridge(paper((238, 214, 168), (248, 232, 200)), z, (206, 178, 132), 260, .8, .12); c = ridge(c, 560 + noise(43, 34, 2, 9), (190, 158, 112), 240, .8, .1); save('loess', c)
c = ridge(paper(), 470 + noise(51, 50, 2, 10), (190, 196, 190), 230, .62); I = Image.fromarray(c.clip(0, 255).astype('uint8')); d = ImageDraw.Draw(I); col, rf = (178, 164, 140), (124, 124, 118)
def hall(x, y, w, h, n):  # 重簷殿閣
    for i in range(n): u = w * (1 - i * .24); yy = y - i * h * 1.5; d.rectangle([x - u * .8, yy - h, x + u * .8, yy], fill=col); [d.line([x + u * .8 * v, yy - h, x + u * .8 * v, yy], fill=(140, 112, 92), width=5) for v in np.linspace(-1, 1, 7)]; d.polygon([(x - u * 1.16, yy - h + 4), (x - u * 1.2, yy - h - 6), (x - u * .72, yy - h * 1.62), (x + u * .72, yy - h * 1.62), (x + u * 1.2, yy - h - 6), (x + u * 1.16, yy - h + 4)], fill=rf)
for x in (260, 1500): d.rectangle([x - 60, 420, x - 44, 600], fill=col); d.rectangle([x + 44, 420, x + 60, 600], fill=col); [d.polygon([(v - 24, 424), (v - 14, 404), (v + 14, 404), (v + 24, 424)], fill=rf) for v in (x - 52, x + 52)]
hall(880, 590, 250, 74, 3); hall(1980, 590, 170, 60, 2); hall(560, 596, 100, 46, 2); hall(1240, 596, 100, 46, 2)
d.rectangle([0, 588, W, 900], fill=(196, 180, 148)); [d.rectangle([x, 574, x + 26, 590], fill=(196, 180, 148)) for x in range(0, W, 48)]
c = np.asarray(I.filter(ImageFilter.GaussianBlur(1.6)), np.float32); k = np.clip((YY - 380) / 300, 0, 1)[..., None] * .5; p = paper(); save('palace', c * (.72 - k * .4) + p * (.28 + k * .4))
