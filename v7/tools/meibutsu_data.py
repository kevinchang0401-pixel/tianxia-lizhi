"""把 Gemini 的名物清單（CMD-262，三批合成一個陣列）整理成 data/v7_meibutsu.json。
用法：meibutsu_data.py <treasures.json> <names.json>；names.json 是 [{id, n}]，用來把持有者對到遊戲人物。
每件 [名稱, 類別 0茶器 1刀槍 2馬與其他, 來歷, 特色, 價值紀錄, 下落, [[西元年, 持有者, 經過, 人物id 或 0]…]]"""
import json, os, re, sys

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
CAT = {'茶器': 0, '名刀名槍': 1, '名馬與其他': 2}
ALIAS = {'羽柴秀吉': '豐臣秀吉', '細川幽齋': '細川藤孝', '黑田孝高': '黑田官兵衛', '織田有樂齋': '織田長益'}
ERA = [('平安|奈良|鎌倉|一條|940', 1300), ('室町', 1480), ('戰國中期', 1555), ('戰國', 1545), ('桃山後期', 1600), ('桃山', 1590), ('江戶', 1700)]


def year(t):
    m = re.search(r'\d{3,4}', str(t))
    if m: return int(m.group())
    for k, v in ERA:
        if re.match(k, str(t)): return v
    return 1700


def clean(t):
    return re.sub(r'（沿用[^）]*）', '', str(t or '')).strip().rstrip('。')


names = {x['n']: x['id'] for x in json.load(open(sys.argv[2], encoding='utf-8'))}
order = sorted(names, key=len, reverse=True)


def who(t):
    for a, b in ALIAS.items(): t = t.replace(a, b)
    for p in reversed(re.split(r'→|・|／', t)):
        i = names.get(p.split('（')[0].strip(), 0)
        if i: return i
    return 0


out = []
for x in json.load(open(sys.argv[1], encoding='utf-8')):
    h = sorted(([year(p['年']), clean(p['人']), clean(p['如何得到']), who(p['人'])] for p in x['歷代持有者']), key=lambda p: p[0])
    out.append([x['名稱'].split('（')[0] if '（銘' not in x['名稱'] else re.sub(r'（銘・(.+?)）', r'「\1」', x['名稱']), CAT[x['類別']], clean(x['作者或產地']), clean(x['特色']), clean(x['當時價值或賞格的紀錄']), clean(x['下落']), h])
import meibutsu_hands
meibutsu_hands.apply(out, names)
json.dump(out, open(os.path.join(D, 'v7_meibutsu.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), '對到人物的持有紀錄', sum(1 for o in out for h in o[6] if h[3]), '/', sum(len(o[6]) for o in out))
