import re,json
import sys
# usage: python convert.py mat.txt mat
src=open(sys.argv[1],encoding='utf-8-sig').read().splitlines()
# add each new section heading to this list
H={"Yesuus Kiristtoosa Yeletaa Turaa","Yesuus Kiristtoosa Yeletaa","Arshshoppe Yiida Eranchchata","Gibxxe Baqatidosona","Heeroodisi Guutta Naata Worissiis","Gibxxeppe Simmidosona","Xammaqiya Yohaannisi Qaalaa Odiis","Yesuusi Xammaqettiis"}
ch={};c=None;v=None;head=[]
for l in (x.strip() for x in src):
    if not l: continue
    if re.fullmatch(r'\d+',l): c=l;ch[c]=[];v=None;continue
    if c is None: continue
    if l in H or re.fullmatch(r'\(.*\d+:.*\)',l): head.append(l);continue
    p=re.split(r'(?:^|(?<=\s))(\d+(?:-\d+)?)\s+(?=\D)',l)
    if p[0].strip() and v: v['text']+='\n'+p[0].strip()
    for n,t in zip(p[1::2],p[2::2]):
        v={'v':n,'text':t.strip()}
        if head: v['h']=head;head=[]
        ch[c].append(v)
for k,a in ch.items():
    got=[i for x in a for i in range(int(x['v'].split('-')[0]),int(x['v'].split('-')[-1])+1)]
    print(k,len(got),got==list(range(1,len(got)+1)))
i=sys.argv[2]
json.dump(ch,open(f'data/{i}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
books=json.load(open('data/books.json',encoding='utf-8'))
for b in books:
    if b['id']==i: b['available']=[int(k) for k in ch]
json.dump(books,open('data/books.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
open('data/books.js','w',encoding='utf-8').write('window.BOOKS='+json.dumps(books,ensure_ascii=False)+';window.TEXT={};')
open(f'data/{i}.js','w',encoding='utf-8').write(f'TEXT["{i}"]='+json.dumps(ch,ensure_ascii=False)+';')
