"""把 Gemini 的人物關係（CMD-260）、稱號（CMD-259）、大事年表（CMD-261）併成 data/v7_ties.json。
用法：ties_data.py <relations.json> <titles.json> <events.json>（各批先合成一個陣列）
人名對不到遊戲人物、年份互相矛盾的關係會剔除並列出。"""
import json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
rel, tit, eve = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:4])
era = json.load(open(os.path.join(D, 'v7_era.json'), encoding='utf-8'))
life = era['life']
ids = {}
for c in json.load(open(os.path.join(D, 'characters.json'), encoding='utf-8'))['characters']:
    ids.setdefault(c['name'], c['id'])
for c in era['people']:
    ids.setdefault(c['name'], c['id'])
short = {k.split('（')[0]: v for k, v in ids.items()}
ALIAS = {'柳生石舟齋': '柳生宗嚴', '百地三太夫': '百地丹波', '片倉小十郎': '片倉景綱', '山中鹿之介': '山中鹿介', '山中幸盛': '山中鹿介',
         '真田信繁': '真田幸村', '竹中重治': '竹中半兵衛', '黑田孝高': '黑田官兵衛', '服部正成': '服部半藏', '藤林保豐': '藤林長門守',
         '鈴木重秀': '雜賀孫市', '伊東一刀齋': '伊藤一刀齋', '荻野直正': '赤井直正', '島清興': '島左近', '路易斯弗洛伊斯': '弗洛伊斯'}


def who(n):
    n = ALIAS.get(n.strip(), n.strip())
    return ids.get(n) or short.get(n.split('（')[0])


def clean(t):
    t = re.sub(r'^（?沿用[^）：:]*(（[^）]*）)?[^：:）]*[）：:]+', '', t or '')
    return t.replace('芮氏規模推定約 8 級的', '').replace('  ', ' ').strip()


ties, seen, drop = [], set(), []
for x in sorted(rel, key=lambda x: x['序']):
    a, b, y, e = who(x['人物A']), who(x['人物B']), x['起始年'], x['結束年']
    if not a or not b or a == b:
        drop.append((x['序'], '名單外', x['人物A'], x['人物B']))
        continue
    k = (min(a, b), max(a, b), x['關係'])
    la, lb = life.get(a), life.get(b)
    if la and lb and y and y > min(la['d'], lb['d']):
        drop.append((x['序'], '年份矛盾', x['人物A'], x['人物B']))
        continue
    if k in seen:
        continue
    seen.add(k)
    if x['關係'] == '親子' and la and lb and lb['b'] < la['b']:  # 一律父母在前
        a, b = b, a
    if la and lb and y:
        y = max(y, la['b'], lb['b'])
    ties.append([a, b, x['關係'], y or 0, e or 0, x['一句說明'].rstrip('。'), {'史實': 0, '軍記': 1, '傳說': 2}.get(x['可信度'], 1)])
names = {}
for x in tit:
    i = who(x['人物'])
    if i and x['稱號'] != x['人物']:
        names.setdefault(i, []).append([x['稱號'], x['由來'].rstrip('。')])
    elif not i:
        drop.append((x['序'], '稱號名單外', x['人物'], x['稱號']))
events = []
for x in sorted(eve, key=lambda x: (x['西元年'], x['月'] or 6, x['序'])):
    who_ = sorted({i for i in map(who, x['參與人物']) if i})
    events.append([x['西元年'], x['月'] or 0, x['國'], x['類別'], x['事件'], clean(x['結果']).rstrip('。'), clean(x['若結果相反可能的影響']).rstrip('。'), who_])
json.dump({'t': ties, 'n': names, 'e': events}, open(os.path.join(D, 'v7_ties.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('關係', len(ties), '稱號', sum(map(len, names.values())), '大事', len(events), '剔除', len(drop))
for d in drop:
    print(' ', *d)

# 有女性的手足不寫成「兄弟」
_F = {('sg_001', 'sg_007'): '兄妹', ('sg_062', 'sg_069'): '姊弟', ('sg_366', 'sg_367'): '姊弟', ('sg_021', 'sg_048'): '姊妹'}
_p = os.path.join(D, 'v7_ties.json'); _s = open(_p, encoding='utf-8').read()
for (_a, _b), _t in _F.items():
    _s = re.sub(r'(\[\s*"(?:%s|%s)",\s*"(?:%s|%s)",\s*)"兄弟"' % (_a, _b, _a, _b), r'\1"%s"' % _t, _s)
open(_p, 'w', encoding='utf-8').write(_s)
