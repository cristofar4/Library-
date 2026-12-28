"""Project Gutenberg plain text -> books/<id>.json: a flat list of paragraphs, chapter headings marked with '# '.
usage: python3 tools/build-texts.py <folder of id.txt files>   (also rewrites real word counts into js/books.js)"""
import re,sys,json,os
src=sys.argv[1]; js=open('js/books.js').read(); os.makedirs('books',exist_ok=True)
norm=lambda s:re.sub(r'[^a-z0-9]+','',s.lower().replace('é','e'))
FROM={'souls':'Herein lie buried many things','dorian-gray':'The artist is the creator of beautiful','moby-dick':'The pale Usher','treasure-island':'SQUIRE TRELAWNEY','jungle-book':'Now Rann the Kite','call-of-the-wild':'Old longings nomadic','velveteen-rabbit':'HERE was once a velveteen','andersen':'Many years ago, there was an Emperor'}
TAIL={'dracula':'THE END','grimm':'THE BROTHERS GRIMM','pride-prejudice':'CHISWICK PRESS','arabian-nights':'End of'}
HEAD=re.compile(r'^(chapter|letter|book|part|act|scene|stave|preface|epilogue|conclusion|the end|introduction)\b.{0,90}$|^\d{1,2}\.?$|^[IVXLC]+\.?( .{1,70})?$',re.I)
for m in re.finditer(r"\{id:'([^']+)'.*?words:(\d+).*?open:'((?:[^'])*)'",js):
    i,_,op=m.groups(); t=open(f'{src}/{i}.txt',encoding='utf-8-sig').read().replace('\r','')
    t=re.split(r'\*\*\* ?START OF.*?\*\*\*\n',t)[1]; t=re.split(r'\*\*\* ?END OF',t)[0]
    if i=='earth-to-moon':
        k=[x.start() for x in re.finditer(r'(?i)\n\s*(a trip )?(a)?round (the moon|it)\s*\n',t)]; k=[x for x in k if x>len(t)*.3]; t=t[:k[0]] if k else t
    ps=[]
    for b in re.split(r'\n\s*\n+',re.sub(r'\[Illustration[^\]]*\]|\{[0-9ivx]+\}|\[(Transcriber|Pg)[^\]]*\]','',t)):
        L=[x.strip() for x in b.split('\n') if x.strip()]
        if not L or re.fullmatch(r'[\s*·•\-—_]+',' '.join(L)): 
            if L: ps.append('* * *')
            continue
        heads=sum(bool(HEAD.match(x)) for x in L)
        if len(L)>3 and heads>=len(L)*.5: continue          # table of contents
        j=' '.join(L)
        if len(L)<=3 and len(j)<110 and (HEAD.match(L[0]) or (j.upper()==j and len(j)>3 and re.search('[A-Z]',j) and i!='midsummer')): ps.append('# '+j)
        else: ps.append('\n'.join(L) if len(L)>1 and max(map(len,L))<60 else j)
    key=norm(FROM.get(i) or op)[:34]; at=next((k for k,p in enumerate(ps) if key in norm(p)),None)
    found=any(norm(op)[:60] in norm(p) for p in ps)
    if at is None: print('!! start not found',i); at=0
    full=at; 
    while full>0 and ps[full-1].startswith('# ') and at-full<3 and not re.search(r'contents|the end|book two|illustrations',ps[full-1],re.I): full-=1
    if not ps[full].startswith('# '):
        k=next((k for k in range(full-1,max(-1,full-5),-1) if re.match(r'# (chapter|letter|act|scene|preface|\d|[IVX]+\b)',ps[k],re.I)),None)
        if k is not None: full=k
        while full>0 and ps[full-1].startswith('# ') and re.match(r'# (act|part|book) ',ps[full-1],re.I): full-=1
    ps=ps[full:]
    if i in TAIL:
        c=[k for k,p in enumerate(ps) if TAIL[i].lower() in p[:40].lower() and k>len(ps)*.9]
        if c: ps=ps[:c[0]]
    ps=[p for k,p in enumerate(ps) if not(p.startswith('# ') and k+1<len(ps) and ps[k+1]==p)]
    ps=[re.sub(r'\s*--\s*','—',p) for p in ps]
    if i=='velveteen-rabbit': ps[0]='T'+ps[0].replace('HERE','here',1)   # its drop cap sits on a separate line
    w=sum(len(p.split()) for p in ps); h=sum(p.startswith('# ') for p in ps)
    json.dump(ps,open(f'books/{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    js=re.sub(r"(\{id:'%s'.*?words:)\d+"%i,lambda x:x.group(1)+str(w),js,count=1)
    print(f'{i:18}{w:7} words {h:4} heads  quote {"ok" if found else "NOT FOUND"} | {ps[0][:44]!r} … {ps[-1][-40:]!r}')
open('js/books.js','w').write(js)
