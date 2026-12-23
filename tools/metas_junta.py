# junta /tmp/metas_*.json em assets/fantasmas.json
import json,glob,sys
d={}
for f in sorted(glob.glob('/tmp/metas_[0-9]*.json')): d.update(json.load(open(f)))
json.dump(d,open('assets/fantasmas.json','w'),separators=(',',':')); print(len(d),'pistas')
