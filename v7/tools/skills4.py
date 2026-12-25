"""戰鬥技能改成四種（武藝、弓術、砲術、忍術）的資料轉換，可重複執行。
劍術＋槍術 → 武藝（取高者）；槍術較高的人記 槍:1（拿長槍、帶槍足輕）；沒有忍術的人補一個，忍者出身的高、其他人低。"""
import json,os,re
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data')
def four(c):
    s=c.get('技藝熟練')
    if s is None: return c
    a,b=s.pop('劍術',None),s.pop('槍術',None)
    if a is not None or b is not None:
        if (b or 0)>(a or 0): c['槍']=1
        s=c['技藝熟練']={'武藝':max(a or 0,b or 0),**s}
    if '忍術' not in s:
        n=int(re.sub(r'\D','',str(c.get('id') or '0')) or 0)
        s['忍術']=max(82,min(95,c.get('武力',60)+8)) if re.search('忍(?!城)|伊賀|甲賀|風魔',(c.get('tag') or '')+(c.get('name') or '')) else 5+n*7%19
    return c
def walk(x):
    if isinstance(x,dict):
        if '技藝熟練' in x: four(x)
        for v in x.values(): walk(v)
    elif isinstance(x,list):
        for v in x: walk(v)
if __name__=='__main__':
    for f in ('characters.json','v7_sengoku_people.json','v7_era.json'):
        p=os.path.join(D,f); t=open(p).read(); d=json.loads(t); walk(d)
        ind=len(re.match(r'[\[{]\n( *)',t).group(1)) if re.match(r'[\[{]\n',t) else None
        o=json.dumps(d,ensure_ascii=False,indent=ind,separators=(',',':') if ind is None and '": ' not in t[:400] else None)
        open(p,'w').write(o+('\n' if t.endswith('\n') else '')); print(f,len(t),len(o))
