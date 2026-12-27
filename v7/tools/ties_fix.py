"""指揮核對 CMD-260 後的更正，跑完 ties_data.py 之後要再跑一次。直接改 data/v7_ties.json。"""
import json, os

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'v7_ties.json')
KIND = {('sg_070', 'sg_072'): '祖孫', ('sg_486', 'sg_096'): '祖孫', ('sg_248', 'sg_104'): '祖孫', ('sg_199', 'sg_201'): '祖孫', ('sg_213', 'sg_126'): '叔姪',
        ('sg_016', 'sg_068'): '叔姪', ('sg_351', 'sg_054'): '叔姪', ('sg_391', 'sg_392'): '從兄弟', ('sg_001', 'sg_155'): '翁婿', ('sg_008', 'sg_281'): '舅甥',
        ('sg_020', 'sg_028'): '恩義', ('sg_020', 'sg_029'): '恩義'}
TEXT = {('sg_213', 'sg_126'): '順政是順慶的叔父，順慶兩歲繼位後由他輔佐，合力抗衡松永', ('sg_248', 'sg_104'): '家兼是隆信的曾祖父，臨終力薦年少的隆信還俗，振作龍造寺'}
DROP = [{'sg_001', 'sg_327'}, {'sg_107', 'sg_458'}, {'sg_096', 'sg_492'}, {'sg_087', 'sg_400'}, {'sg_142', 'sg_352'}, {'sg_263', 'sg_268'}, {'sg_235', 'sg_272'}, {'sg_035', 'sg_258'}]
d = json.load(open(P, encoding='utf-8'))
L = [t for t in d['t'] if {t[0], t[1]} not in DROP]
for (a, b), k in KIND.items():
    for t in L:
        if {t[0], t[1]} == {a, b} and t[2] in ('親子', '兄弟', '養子'):
            t[0], t[1], t[2] = a, b, k; t[5] = TEXT.get((a, b), t[5].replace('實為祖孫，', '').replace('實為利家兄長利久養子與義甥', '慶次是利家兄長利久的養子'))
d['t'] = L
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(len(L))
