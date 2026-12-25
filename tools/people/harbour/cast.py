import csv,json
from collections import Counter
from pathlib import Path
from itertools import cycle
from math import floor
plan=list(csv.DictReader(open('plan.csv')))
people={p['identity']:p for p in plan}
W="""run
pacer teal bone berry slate
kiln coral fog navy ochre plum
Sports_Female_02 pine sky mulberry butter
Sports_Male_04 lake clay
f12 ink moss violet rust
m10 oxide slate ice
m01 teal navy
street
cedar source sage
west copper grey
alder source blue
f01 rose blue ochre
f03 wine moss lilac
f05 source slate
f06 source
f08 grey rust lake
f10 source
f13 smoke teal
f17 jade lavender clay
m17 source slate
m02 oat navy
m06 oxide mist
m11 source denim
m12 source pine
m13 source blue
m15 source sage
m16 blue charcoal sage
m19 source camel
m20 source ink
outerwear
f09 source berry indigo fog
f15 source teal red sage
m05 source pine slate mustard
cedar plum navy
west forest coral
m12 slate charcoal
alder olive camel
office
Business_Female_01 source
Business_Female_02 source navy
Business_Female_03 source pine
harbour source steel
Business_Male_01 source
Business_Male_02 source charcoal
coal source blue
Business_Male_04 source
Business_Male_05 source
Business_Male_06 source
ferry source mist
Business_Female_01 indigo
work
Chef_Female_01 source
Construction_Female_01 source
Construction_Male_01 source
Delivery_Male_01 source
Gardener_Male_01 source
Medical_Female_01 source
Medical_Male_01 source
Security_Female_01 source
community
m03 source
m09 indigo
f11 source
f04 source
m04 source
child
Female_Child_01 rose sky butter jade
Female_Child_02 source steel plum
Male_Child_01 source red forest mustard
Male_Child_02 source teal sky
beach
Sports_Female_01 source teal navy onepiece
Sports_Male_01 source oxide teal olive
swim-rose berry onepiece
swim-ivy pine navy
swim-iris butter onepiece
swim-ash charcoal lake
swim-oak coral navy
swim-elm mustard steel
duty
m12 yellow orange
f17 yellow orange
m05 yellow orange
f09 yellow orange
police
Police_Male_06 navy
Police_Male_07 navy"""
looks=[];keys={}
for line in W.splitlines():
 k,*colors=line.split()
 if not colors: role=k;continue
 if len(k)==3 and k[1:].isdigit(): k=('Female' if k[0]=='f' else 'Male')+'_Adult_'+k[1:]
 p=people[k];src='+'.join(s.split('/')[-1] for s in p['rocketbox_source_folder'].split('+'));f='Female' in src
 i=list(people).index(k)
 clip={'pacer':'m_run_neutral_01','kiln':'m_run_slow_01','cedar':'f_walk_self-assured','west':'m_walk_neutral_02','alder':'f_walk_self-assured','ferry':'m_walk_cool_01','coal':'m_walk_neutral_02','harbour':'f_walk_neutral_03'}.get(k)
 if 'Child' in k:clip='f_walk_neutral_03' if f else 'm_walk_neutral_02'
 if not clip:
  if role=='run':clip=('f' if f else 'm')+('_run_neutral_01' if i%2 else '_run_slow_01')
  else:clip=(['f_walk_neutral_03','f_walk_self-assured'] if f else ['m_walk_neutral_02','m_walk_cool_01'])[i%2]
 build=p['build']
 keys[k]=[k,src,clip,1.72,build]
 for color in colors:
  looks.append(dict(id='van-%03d'%(len(looks)+1),identity=k,role='police' if k=='Security_Female_01' else p['role'] if role=='community' else role,build=build,palette=color,source=src,source_folder=p['rocketbox_source_folder'],context=p['housing_context'],scene=p['scene']))
print(Counter(p['role'] for p in looks),len(looks),len(keys))
assert len(keys)==69 and len(looks)==len(set((p['identity'],p['palette']) for p in looks))==164
json.dump(looks,open('looks.json','w'),indent=2)
json.dump(list(keys.values()),open('keys.json','w'),indent=2)
