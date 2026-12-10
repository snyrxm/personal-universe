"""Refresh public records. Each provider commits independently after successful normalization."""
import json, sys, time, urllib.request, urllib.parse, re
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path(__file__).resolve().parents[1]
HANDLE='snyrxm'
TAGS={'dp':'dynamic-programming','graphs':'graph-algorithms','greedy':'greedy-algorithms','binary search':'binary-search','number theory':'number-theory','trees':'trees','strings':'string-algorithms','implementation':'implementation','sortings':'sorting','combinatorics':'combinatorics','data structures':'advanced-data-structures','shortest paths':'shortest-paths','dfs and similar':'depth-first-search','math':'mathematics'}
def iso(ts): return datetime.fromtimestamp(ts,timezone.utc).isoformat()
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'PersonalKnowledgeAtlas/1.0'}),timeout=20) as response: return response.read()
def api(method,**args):
    time.sleep(2.1)
    data=json.loads(get('https://codeforces.com/api/'+method+'?'+urllib.parse.urlencode(args)))
    if data['status']!='OK': raise ValueError(data.get('comment'))
    return data['result']
def codeforces():
    profile=api('user.info',handles=HANDLE)[0]
    ratings=api('user.rating',handle=HANDLE)
    submissions={}
    while True:
        page=api('user.status',**{'handle':HANDLE,'from':len(submissions)+1,'count':1000})
        before=len(submissions)
        submissions.update({s['id']:s for s in page})
        if len(page)<1000: break
        if len(submissions)==before: raise ValueError('Pagination did not advance')
    events=[]; solved=set()
    for s in sorted(submissions.values(),key=lambda s:(s['creationTimeSeconds'],s['id'])):
        p=s['problem']; contest=p.get('contestId'); key=f"{contest or p.get('problemsetName','')}/{p['index']}"
        first=s.get('verdict')=='OK' and key not in solved
        if first: solved.add(key)
        events.append(dict(id=str(s['id']),kind='submission',at=iso(s['creationTimeSeconds']),title=p['name'],problem=key,url=f"https://codeforces.com/contest/{contest}/problem/{p['index']}" if contest else '',result=s.get('verdict','pending'),topics=sorted({TAGS[t] for t in p['tags'] if t in TAGS}),difficulty=p.get('rating'),firstSolve=first))
    for r in ratings: events.append(dict(id='contest-'+str(r['contestId']),kind='contest',at=iso(r['ratingUpdateTimeSeconds']),title=r['contestName'],rating=r['newRating'],topics=[],url='https://codeforces.com/contest/'+str(r['contestId'])))
    return dict(source='https://codeforces.com/apiHelp',handle=HANDLE,coverageStart=iso(profile['registrationTimeSeconds']),rating=profile.get('rating'),maxRating=profile.get('maxRating'),submissions=len(submissions),solved=len(solved),events=events)
def leetcode():
    url='https://leetcode.com/u/'+HANDLE+'/'
    html=get(url).decode()
    match=re.search(r'<script[^>]+id="__NEXT_DATA__"[^>]*>(.*?)</script>',html,re.S)
    if not match: raise ValueError('Public page lacks structured profile data; manual import available')
    def walk(obj):
        if isinstance(obj,dict):
            if str(obj.get('username','')).lower()==HANDLE and 'submitStatsGlobal' in obj: return obj
            for v in obj.values():
                found=walk(v)
                if found:return found
        if isinstance(obj,list):
            for v in obj:
                found=walk(v)
                if found:return found
    profile=walk(json.loads(match[1]))
    if not profile:raise ValueError('No verified profile totals in public page')
    counts={row['difficulty']:row['count'] for row in profile['submitStatsGlobal']['acSubmissionNum']}
    return dict(handle=HANDLE,source=url,solved=counts['All'],difficulty={k:counts[k] for k in ['Easy','Medium','Hard']},events=[])
def sync(name,loader):
    path=ROOT/'content'/(name+'.json')
    old=json.loads(path.read_text()) if path.exists() else {}
    now=datetime.now(timezone.utc).isoformat()
    try:
        snapshot=loader()|{'syncedAt':now,'origin':'public retrieval','error':None}
        from content import check
        check(snapshot,name)
    except Exception as exc:
        snapshot=old|{'handle':HANDLE,'error':str(exc),'events':old.get('events',[])}
    snapshot['attemptedAt']=now
    temp=path.with_suffix('.tmp');temp.write_text(json.dumps(snapshot,indent=2));temp.replace(path)
    print(name,snapshot.get('error') or {k:v for k,v in snapshot.items() if k in ('solved','submissions','rating','difficulty')})
if __name__=='__main__':
    for name,loader in [('codeforces',codeforces),('leetcode',leetcode)]:
        if len(sys.argv)==1 or name in sys.argv[1:]:sync(name,loader)
