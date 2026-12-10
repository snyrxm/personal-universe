"""Validate public content or atomically import a normalized platform snapshot."""
import argparse,json,os,sys,tempfile
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]/'content'
STATUSES={'Not started','Exploring','Currently learning','Practiced','Completed','Revisiting','Archived'}
KINDS={'submission','contest','study','completion','milestone','note','project','practice'}
def require(test,message):
    if not test:raise ValueError(message)
def date(value):
    return datetime.fromisoformat(value.replace('Z','+00:00'))
def url(value):
    p=urlparse(value);require(p.scheme=='https' and p.hostname,'Expected HTTPS resource link')
def unique(rows,key):
    ids=[r[key] for r in rows];require(len(ids)==len(set(ids)),f'Duplicate {key}');return set(ids)
def check(snapshot=None,provider=None):
    def load(name):return json.loads((ROOT/(name+'.json')).read_text())
    topics=load('topics');ids=unique(topics,'id');parents={r['id']:r['parent'] for r in topics}
    def refs(keys):require(all(k in ids for k in keys),'Unknown topic reference')
    for r in topics:
        require(bool(r['title'] and r['id'] and r['category']),'Invalid topic')
        chain=set();key=r['id']
        while key:
            refs([key]);require(key not in chain,'Parent cycle');chain.add(key);key=parents[key]
    for r in load('relations'):
        refs([r['from'],r['to']]);require(r['type'] in {'subtopic','prerequisite','related concept','applied in','implemented using','practiced through','referenced by','used in project'},'Unknown relationship type')
    for r in load('resources'):
        url(r['url']);refs(r['topics']);date(r['added'])
        if r['verified']:date(r['verified'])
    personal=load('personal')
    for p in personal['progress']:
        refs([p['topic']]);require(p['status'] in STATUSES,'Invalid learning status')
        if p.get('at'):date(p['at'])
    for e in personal['entries']:
        refs([e['topic']]);require(e['kind'] in {'note','code','objective','interest','project','resource','paper','practice','bookmark'},'Invalid entry kind')
        require(isinstance(e['text'],str) and bool(e['title']),'Invalid entry')
        if e.get('url'):url(e['url'])
    def events(rows):
        unique(rows,'id')
        for e in rows:
            refs(e['topics']);date(e['at']);require(e['kind'] in KINDS and bool(e['title']),'Invalid event')
            if e.get('url'):url(e['url'])
            if 'hours' in e:require(isinstance(e['hours'],(int,float)) and e['hours']>=0,'Invalid hours')
    events(personal['activity'])
    for name in ['codeforces','leetcode']:
        s=snapshot if provider==name else load(name)
        require(s['handle']=='snyrxm','Profile handle mismatch')
        events(s['events'])
        if s.get('syncedAt'):date(s['syncedAt']);url(s['source'])
        for k in ('solved','submissions','rating','maxRating'):
            if s.get(k) is not None:require(type(s[k])==int and s[k]>=0,'Invalid '+k)
        if 'difficulty' in s:
            counts=s['difficulty'];require(set(counts)=={'Easy','Medium','Hard'} and all(type(v)==int and v>=0 for v in counts.values()) and sum(counts.values())==s.get('solved'),'Difficulty totals disagree')
        if name=='codeforces' and 'submissions' in s:
            subs=[e for e in s['events'] if e['kind']=='submission'];seen=set()
            for e in sorted(subs,key=lambda e:(date(e['at']),int(e['id']))):
                first=e['result']=='OK' and e['problem'] not in seen
                require(e['firstSolve']==first,'Incorrect first-solve flag')
                if first:seen.add(e['problem'])
            require(len(subs)==s['submissions'] and len(seen)==s['solved'],'Submission totals disagree')
    def public(obj):
        if isinstance(obj,dict):
            require(obj.get('visibility','public')=='public','Private record in public inputs')
            for v in obj.values():public(v)
        if isinstance(obj,list):
            for v in obj:public(v)
    for p in ROOT.glob('*.json'):public(json.loads(p.read_text()))
    public(snapshot)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--import-leetcode',type=Path);args=ap.parse_args()
    if args.import_leetcode:
        s=json.loads(args.import_leetcode.read_text());require(s.get('syncedAt') and s.get('source'),'Supply observation time and original profile link')
        require(s['source']=='https://leetcode.com/u/snyrxm/','Use the configured public profile as source')
        s.update(origin='manual import',error=None);s.setdefault('events',[])
        seen=set()
        for e in sorted(s['events'],key=lambda e:date(e['at'])):
            if e['kind']=='submission':
                require('problem' in e and e['problem'],'Supply stable problem slug')
                e['firstSolve']=e.get('firstSolve',False)
                if e['firstSolve']:
                    require(e.get('result')=='AC' and e['problem'] not in seen,'Duplicate or unconfirmed first solve');seen.add(e['problem'])
        check(s,'leetcode')
        with tempfile.NamedTemporaryFile('w',dir=ROOT,delete=False) as f:json.dump(s,f,indent=2);tmp=f.name
        os.replace(tmp,ROOT/'leetcode.json')
    else:check()
    print('Public atlas content validated')
