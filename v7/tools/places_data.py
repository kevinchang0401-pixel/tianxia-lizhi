# CMD-258 的 places_01～06.json 合成一個陣列後匯入：python3 tools/places_data.py 合併檔.json（在 v7/ 執行）；圖在 assets/art2/sight/z國號.webp
import json,re,sys
K=json.load(open('data/v7_kuni.json'))['kuni'];by={q['n']:q['i'] for q in K}
R=json.load(open(sys.argv[1]));o={'z':{},'m':{}};miss=[]
c=lambda t:re.sub(r'（今[^（）]*）','',t or '').strip()
import os
for r in R:
    k=by.get(r['國'])
    if k is None: miss.append(r['國']);continue
    if r.get('名所'): o['z'][k]={'n':r['名所'],'o':c(r['由來']),'s':c(r['相關人物與故事']),'b':c(r['最好的季節']),'q':r['旅人感言']}
    else: o['m'][k]={'n':r['町'],'d':c(r['1550～1600 年的樣子']),'r':r['由誰管'],'i':r['主要行業'],'g':r['特產'],'f':r['有名的店或人'],'e':r['當地祭典與月份'],'t':r['路人閒談']}
o['pic']=sorted(int(f[1:-5]) for f in os.listdir('../assets/art2/sight'))
print(len(o['z']),len(o['m']),miss,len(o['pic']))
bad=[(k,x) for k,x in re.findall(r'(.)([国発広変実関対応戦図経済売読児県観乐这来说为时东车门问见长书学]+)',json.dumps(o,ensure_ascii=False)) if not set(x)<=set('來')]
print(len(bad),bad[:30])
json.dump(o,open('data/v7_places.json','w'),ensure_ascii=False,separators=(',',':'))
