"""Gemini 的三國生平（CMD-275）、大事與關係（CMD-277）、傳說與天候（CMD-278）→ data/v7_sg.json。用法：python3 -I tools/sg_data.py <放原始 JSON 的資料夾…>；CMD-286～288、292～294 的劇情大綱、町民閒話與町突發事件也在這裡併入"""
import json, glob, sys, os
C = {c['name']: c['id'] for c in json.load(open('data/characters.json'))['characters'] if c['id'].startswith('sk_')}
bio, rel, ev, folk, clim, gj, gc, story = {}, [], [], {}, [], [], [], {}
tej, tec = [], []
# CMD-298/299 人物三階段台詞、CMD-300 戰國 8 人劇情（島左近、藤堂高虎目前沒有人物資料，先不收）
ALL = {}
for c in json.load(open('data/characters.json'))['characters']: ALL.setdefault(c['name'].split('（')[0], c['id'])
ALL['雜賀孫一'] = ALL.get('雜賀孫市')
CODE = {'本多忠勝': 'honda', '井伊直政': 'ii', '阿市': 'oichi', '竹中半兵衛': 'hanbei', '雜賀孫一': 'magoichi', '寧寧': 'nene'}
talk, jstory, miss = {}, {}, set()
lines, audit = {}, []
# 史實修正版劇情檔名以 zz_ 開頭（CMD-311 的 _v2），排最後，同一幕蓋掉原本的
for f in sorted((f for d0 in sys.argv[1:] for f in glob.glob(os.path.join(d0, '*.json'))), key=lambda p: (os.path.basename(p).startswith('zz_'), p)):
    d = json.load(open(f))
    L = d if isinstance(d, list) else d.get('台詞') or d.get('records') or next(v for v in d.values() if isinstance(v, list))
    x0 = L[0]
    for x in L:
        if '建議改法' in x0:
            audit.append(x)
        elif '個性' in x0:
            lines.setdefault('cn' if x['時代'] == '三國' else 'jp', {}).setdefault(x['情境'], {}).setdefault(x['個性'], []).append(x['text'])
        elif '階段' in x0:
            cid = ALL.get(x['姓名'].split('（')[0])
            if cid: talk.setdefault(cid, [[], [], []])[['初識', '熟識', '莫逆'].index(x['階段'])].append(x['text'])
            else: miss.add(x['姓名'])
        elif '主角' in x0 and x['主角'] not in C:
            if x['主角'] not in CODE: miss.add(x['主角']); continue
            img = 'life_jp_%s_%02d' % (CODE[x['主角']], x['序'])
            jstory.setdefault(ALL[x['主角']], {})[x['序']] = ([x['年'], x['幕名'], x['地點'], x['情境'], x['三個選項'], x['各選項結果'], img if os.path.exists('../assets/art2/bg/' + img + '.webp') else ''])
        elif '主角' in x0:
            cid = C[x['主角']]; img = 'life_%s_%02d' % (cid, x['序'])
            story.setdefault(cid, {})[x['序']] = ([x['年'], x['幕名'], x['地點'], x['情境'], x['三個選項'], x['各選項結果'], img if os.path.exists('../assets/art2/bg/' + img + '.webp') else ''])
        elif '事件名' in x0:
            (tej if x['年起'] > 1000 else tec).append([x['事件名'], x['地區'], x['年起'], x['年迄'], x['出場身分'], x['情境'], x['兩個選項'], x['各選項結果'], [[e['金錢'], e['名望']] for e in x['各選項影響']]])
        elif '年起' in x0:
            (gj if x['年起'] > 1000 else gc).append([x['年起'], x['年迄'], x['地區'], x['text']])
        elif '姓名' in x0:
            bio[x['id']] = {'f': x.get('父') or '', 'm': x.get('母') or '', 's': x.get('配偶') or '', 'b': x.get('生年'), 'd': x.get('卒年'), 't': x['一句簡介'], 'x': x['可信度'],
                            'r': [[h['起始年'], h['勢力'], h['身分'], h['據點']] for h in x['所屬變動']]}
        elif '人物A' in x0:
            if x['人物A'] in C and x['人物B'] in C: rel.append([C[x['人物A']], C[x['人物B']], x['關係'], x['一句說明']])
        elif '事件' in x0:
            ev.append([x['西元年'], x['事件'], x['國'], x['結果'], x['可信度']])
        elif '傳說名' in x0:
            folk.setdefault(x['國'], []).append([x['傳說名'], x['內容']])
        else:
            clim.append([x['年'], x['月'], x['國'], x['類別'], x['影響']])
story = {k: [v[i] for i in v] for k, v in story.items()}; jstory = {k: [v[i] for i in v] for k, v in jstory.items()}
# CMD-306 史實查核（story_audit_01）：只有年份與幕名會顯示在遊戲裡；出場人物、史料依據沒有收
def fix(name, title, col, val):
    for a in story.get(C[name], []):
        if a[1] == title: a[col] = val
fix('劉備', '夷陵敗歸白帝託孤', 0, 223)
fix('孫權', '借荊合縱抗北魏', 1, '借荊合縱抗曹操')
# CMD-310 閒話與町事的查核：建議寫成「將「甲」改為「乙」」或起年調整的直接套用，其餘留原文
import re
done, skip = 0, 0
for a in audit:
    old, fix_, col, hit = a['原文'], a['建議改法'], a['欄位'], False
    m = re.search(r'將「(.+?)」(?:改為|修改為|替換為|改成)「(.+?)」', fix_); y = re.search(r'起年\S{0,4}?(?:調整為|改為)\s*「?(\d{3,4})', fix_)
    for L, ti in ((gj, None), (gc, None), (tej, 0), (tec, 0)):
        for r in L:
            if ti is None:
                if m and r[3] == old and m[1] in r[3]: r[3] = r[3].replace(m[1], m[2]); hit = True
            elif str(a['檔名']).startswith('sengoku' if L is tej else 'sanguo') and 'town' in a['檔名']:
                for i in (0, 5):
                    if r[i] == old:
                        if y: r[2] = int(y[1]); hit = True
                        elif m and m[1] in r[i]: r[i] = r[i].replace(m[1], m[2]); hit = True
    done += hit; skip += not hit
# 建議寫法不固定的幾條，逐條照查核意見改（[原文片段, 甲, 乙]）
for key, a_, b_ in [('失業武士', '失業武士', '浪人'), ('赤福的老攤', '賣赤福的老攤', '賣茶與糰子的老攤'), ('行腳藥販，賣的胃散', '不少行腳藥販，賣的胃散', '不少行腳藥販，賣的草藥丸散'),
    ('不用交保護費', '保護費', '座錢'), ('平蜘蛛茶釜一同自爆', '抱著平蜘蛛茶釜一同自爆了', '砸碎平蜘蛛茶釜、一把火燒城自盡了'), ('全國失業十幾年', '高薪招兵，全國失業十幾年的', '重金募兵，天下閒散十幾年的'),
    ('鐵鍋跟茶磚', '並州雁門', '并州雁門'), ('鐵鍋跟茶磚', '茶磚', '絲帛'), ('呂布手持方天畫戟', '方天畫戟', '長戟'), ('南陽張仲景太守', '南陽張仲景太守', '長沙張仲景太守'),
    ('茶市新茗競標', '建業', '秣陵'), ('巴郡鹽井瓦斯', '瓦斯洩漏', '地氣外洩'), ('鄴城銅雀瓦匠', '銅雀', '澄泥'), ('廬江茶館', '茶館', '酒肆'), ('盲眼說書人', '茶客', '酒客'), ('濱松町的夜半走水', '濱松町', '曳馬宿'), ('今川領的鹽車', '今川領', '東海道')]:
    for L in (gj, gc, tej, tec):
        for r in L:
            if any(isinstance(v, str) and key in v for v in r):
                r[:] = [v.replace(a_, b_) if isinstance(v, str) else v for v in r]
print('查核套用', done, '未套', skip, '戰鬥台詞', sum(len(x) for a in lines.values() for b in a.values() for x in b.values()))
ev.sort(key=lambda e: e[0]); clim.sort(key=lambda e: (e[0], e[1]))
json.dump({'bio': bio, 'rel': rel, 'ev': ev, 'folk': folk, 'clim': clim, 'gj': gj, 'gc': gc, 'story': story, 'tej': tej, 'tec': tec, 'talk': talk, 'jstory': jstory, 'lines': lines}, open('data/v7_sg.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(bio), len(rel), len(ev), sum(map(len, folk.values())), len(clim), len(gj), len(gc), sum(map(len, story.values())), len(tej), len(tec), sum(1 for v in story.values() for a in v if a[6]))
print('台詞', len(talk), sum(len(a) for v in talk.values() for a in v), '戰國', len(jstory), sum(map(len, jstory.values())), sum(1 for v in jstory.values() for a in v if a[6]), '未收', miss)
