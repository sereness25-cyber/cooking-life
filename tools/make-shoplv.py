import json,math,collections,sys
d=json.load(open(sys.argv[1])); I={i['id']:i for i in d['I']}
T0={'野菜','調味料','卵','米','麺類','香味野菜','油脂','豆類','キノコ','パン','乳製品','海藻','肉の加工品','豚肉','鶏肉','牛肉'}
T2={'マグロ','カニ','ホタテ','うなぎ','豚ホルモン','牛ホルモン','鶏ホルモン','ジビエ・その他の肉','ふぐ','その他の肉'}
def tier(i):
    x=I.get(i)
    if not x: return 1
    t=0 if x['cat'] in T0 else 2 if x['cat'] in T2 else 1
    if not x.get('price') and x['id']!='water': t=max(t,2)
    ppg=(x.get('price') or 0)/max(1,x.get('buyQty') or 1)
    if x.get('buyQty',1)>=20: t+= (1 if ppg>8 else 0)+(1 if ppg>25 else 0)
    elif (x.get('price') or 0)>1000: t+=1
    return min(3,t)
GB={'寿司':1,'ふぐ料理':3,'フランス料理':2,'ジビエ':2,'焼肉・ホルモン':1,'製菓':.5,'製パン':1}
sc={}
for r in d['R']:
    need=r['need']; ms=set((x.get('m') or '') for x in need)-{''}
    mt=max([min(tier(a) for a in x['i'].split('|')) for x in need] or [0])
    raw=any(x.get('m')=='raw' and min(tier(a) for a in x['i'].split('|'))>=1 for x in need)
    sc[r['id']]=mt*2+(1.5 if raw else 0)+len(need)*.9+len(ms)*.9+r['steps']*.15+GB.get(r['genre'],0)
PIN=['medamayaki','yudetamago']   # Lv1 に必ず入れる（ユーザーの希望）
rs=sorted(d['R'],key=lambda r:(0 if r['id'] in PIN else 1, sc[r['id']],r['id']))
PER=5; NL=(len(rs)+PER-1)//PER; lv={}
for k,r in enumerate(rs): lv[r['id']]=1+k//PER
il={}
BASIC={'onion','carrot','negi','pork','chicken','milk','salt','pepper','sugar','soy','oil','water','mirin','miso','vinegar','butter','flour','egg','kome','rice'}
for r in rs:
    for x in r['need']:
        al=[a for a in x['i'].split('|') if a in I]
        if not al: continue
        m=min(tier(a) for a in al)
        for a in al:
            L=lv[r['id']] if tier(a)==m else max(lv[r['id']],[1,round(NL*.25),round(NL*.5),round(NL*.75)][tier(a)])
            il[a]=min(il.get(a,99),L)
for r in rs:
    for a in r['opt']:
        if a in I and a not in il: il[a]=min(NL,lv[r['id']])
for i in d['I']:
    if i['id'] in BASIC or i.get('free'): il[i['id']]=1
    if i['id'] not in il: il[i['id']]=[1,round(NL*.25),round(NL*.5),round(NL*.75)][tier(i['id'])]
json.dump({'max':NL,'recipe':lv,'ing':il},open(sys.argv[2],'w'))
# markdown
out=['# 店のレベルで解放するレシピ・食材（案）','','数値はすべて仮です。見てもらって、変えたいところを教えてください。','',
'## 店のレベルの上がり方（案）','','- お客さんに料理を出すと、店の経験値がたまります（1品 +10、売上100円ごとに +1）。','- 市場で売れたとき・コンテストで入賞したときも、少し入ります。','- レベルは 1〜'+str(NL)+'。次のレベルまでに必要な経験値は、だんだん増えます（Lv2 まで 100、そのあと1レベルごとに 40 ずつ増える）。','- レベルが上がると「新しく作れるレシピ」「買えるようになった食材」をお知らせします。','',
'## レシピの決め方','','材料の数・使う道具の数・手順の数・材料の手に入りにくさ（高級食材・ホルモン・マグロなど）で点をつけ、かんたんな順に並べました。1レベルで解放されるのは最大5品です（Lv1 も5品）。','',
'## 食材の決め方','','- 塩・こしょう・砂糖・醤油・油・水・みりん・味噌・酢・バター・小麦粉・卵・米と、玉ねぎ・にんじん・長ねぎ・豚バラ薄切り・鶏もも肉・牛乳は、最初から買えます。','- ほかの食材は、その食材を使うレシピがいちばん早く解放されるレベルで買えるようになります。','- どのレシピにも使わない食材は、ふつうの食材 Lv1、少しめずらしいもの・高級なもの・特殊なものは、あとのレベルにしました。まだ解放されていない食材は、店でも買えません。','']
byl=collections.defaultdict(list)
for r in rs: byl[lv[r['id']]].append(r)
ibl=collections.defaultdict(list)
for i in d['I']: ibl[il[i['id']]].append(i['name'])
out+=['## レベルごとの一覧','']
for L in range(1,NL+1):
    out.append(f'### Lv{L}')
    out.append('- レシピ：'+'、'.join(f"{r['name']}" for r in byl[L]))
    if ibl[L]: out.append('- 食材：'+'、'.join(ibl[L]))
    out.append('')
open(sys.argv[3],'w').write('\n'.join(out))
print(collections.Counter(lv.values())[1], len(ibl[1]), sum(len(v) for v in ibl.values()))
