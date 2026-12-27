#!/usr/bin/env python3
"""把 Gemini 交的人物年表（CMD-246、256，勘誤 263）整理成 data/v7_bio.json，並把確定的生卒年寫回 data/v7_era.json。
用法：python3 tools/bio_data.py <年表.json>（{sg_NNN: 年表那一筆}）；不給參數就只用現有的 v7_bio.json 更新 v7_era.json（跑完 era_data.py 之後要再跑一次）。
v7_bio.json：{id: {s 一句話, f 父, b 生, d 卒, r [[年, 家, 身分, 居城]]}}；b、d 只有兩個都查得到時才寫。"""
import json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
BIO, ERA = os.path.join(D, 'v7_bio.json'), os.path.join(D, 'v7_era.json')
FIX = {'後北條家': '北條家', '石山本願寺': '本願寺', '長尾（上杉）家': '長尾家', '蠣崎（松前）家': '松前家'}

# 指揮Claude 複查（2026-12-26）抓到的居城年代錯誤：(人, 年) → 居城
CASTLE = {('sg_111', 1568): '波切城', ('sg_111', 1582): '波切城', ('sg_026', 1600): '名島城', ('sg_452', 1584): ''}

# 兩份資料不同時定下的生年：松永久秀採日文維基的永正五年，北條早雲採現在通行的康正二年
YEAR = {'sg_120': {'b': 1508}, 'sg_080': {'b': 1456}}


def house(t):
    t = FIX.get(t, t)
    return re.sub(r'（[^）]*(設定|傳說)[^）]*）', '', t)


if len(sys.argv) > 1:
    out = json.load(open(BIO, encoding='utf-8')) if os.path.exists(BIO) else {}  # 併入現有年表，不整份蓋掉
    for i, x in json.load(open(sys.argv[1], encoding='utf-8')).items():
        o = {'s': x['專長一句']}
        if x.get('父') and len(x['父']) <= 10 and '不詳' not in x['父']:
            o['f'] = x['父']
        if x['生年'] and x['卒年']:
            o['b'], o['d'] = x['生年'], x['卒年']
        o['r'] = [[q['起始年'], house(q['勢力'] or ''), q['身分'] or '', CASTLE.get((i, q['起始年']), q['居城'] or '')] for q in x['所屬'] if q['起始年']]
        out[i] = o
    json.dump(out, open(BIO, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

bio, era = json.load(open(BIO, encoding='utf-8')), json.load(open(ERA, encoding='utf-8'))
n = 0
for i, l in era['life'].items():
    b = bio.get(i, {})
    l.update(YEAR.get(i, {}))
    if 'b' in b and not l.get('c'):  # 早就核對過的人，以 v7_era 為準，兩份資料只留一個版本
        b['b'], b['d'] = l['b'], l['d']
    if l.get('c') and 'b' in b:  # 只動還標「約」的人；早就核對過的不改
        l['b'], l['d'] = b['b'], b['d']
        del l['c']
        n += 1
json.dump(bio, open(BIO, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(era, open(ERA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('年表', len(bio), '人；這次確認生卒年', n, '人；還標約', sum('c' in l for l in era['life'].values()), '人')
