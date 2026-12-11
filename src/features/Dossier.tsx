import {useState} from 'react';
import {ancestry,byId,children,readings,relations,type Topic} from '../core/data';
import {personal,recordsFor,snapshots,statusOf} from '../core/activity';
import {Activity} from './Activity';
export function Dossier({topic,visit,back,openLab}:{topic:Topic;visit:(id:string)=>void;back:()=>void;openLab?:(path:string)=>void}){
 const path=ancestry(topic.id),reading=readings(topic.id),events=recordsFor(topic.id);
 const competitive=topic.id==='competitive-programming';
 const [bookmark,setBookmark]=useState(()=>{try{return !!localStorage.getItem('bookmark/'+topic.id)}catch{return false}});
 const stats=Object.entries(snapshots);
 const solved=events.filter(e=>e.firstSolve), difficulties=new Map<string,number>();
 for(const e of solved){if(e.difficulty!=null)difficulties.set(String(e.difficulty),(difficulties.get(String(e.difficulty))??0)+1)}
 return <article className="knowledgeSheet"><div className="paper"><div className="crumb"><button onClick={back}>← Spatial view</button> / {path.map((n,i)=><span key={n.id}>{i?' / ':''}<button onClick={()=>visit(n.id)}>{n.title}</button></span>)}</div>
 <div className="sheetTitle"><div><p className="eyebrow">KNOWLEDGE DOSSIER</p><h1>{topic.title}</h1></div><button aria-pressed={bookmark} onClick={()=>{try{if(bookmark)localStorage.removeItem('bookmark/'+topic.id);else localStorage.setItem('bookmark/'+topic.id,'1');setBookmark(!bookmark)}catch{}}}>{bookmark?'Bookmarked':'Bookmark'}</button></div>
 {topic.description&&<p className="abstract">{topic.description}</p>}<p className="statusLine">Personal learning status <strong>{statusOf(topic.id)}</strong></p>
 {openLab&&(topic.id==='projects-and-experimentation'||['snowflake-generator','mirror-drawing','crystal-growth','hexagonal-lattices'].includes(topic.id))&&<section><h3>Laboratory instrument</h3><div className="topicLinks">{topic.id==='projects-and-experimentation'?<button onClick={()=>openLab('/laboratory')}>Open Laboratory archive ↗</button>:<><button onClick={()=>openLab('/laboratory/snowflake')}>Open Snowflake simulator ↗</button><button onClick={()=>openLab('/laboratory/snowflake/dossier')}>Read scientific dossier ↗</button><button onClick={()=>openLab('/laboratory')}>Browse Laboratory ↗</button></>}</div></section>}
 {children(topic.id).length>0&&<section><h3>Topic index</h3><div className="topicLinks">{children(topic.id).map(n=><button key={n.id} onClick={()=>visit(n.id)}>{n.title} ↗</button>)}</div></section>}
 {competitive&&<section><h3>Programming activity</h3>{stats.map(([name,s])=><div className="provider" key={name}><a href={name==='Codeforces'?'https://codeforces.com/profile/snyrxm':'https://leetcode.com/u/snyrxm/'}>{name} / {s.handle} ↗</a><p>{s.solved!==undefined?s.solved+' distinct solved problems':'Public totals unavailable'}{s.submissions!==undefined?' · '+s.submissions+' submissions':''}{s.rating!==undefined?' · rating '+s.rating+' / peak '+s.maxRating:''}</p>{s.difficulty&&<p>{Object.entries(s.difficulty).map(([k,v])=>k+' '+v).join(' · ')}</p>}<small>{s.origin??'No imported snapshot'}{s.syncedAt?' · synced '+s.syncedAt.slice(0,16):''}{s.error?' · refresh unavailable ('+s.error+')':''}</small></div>)}<small>Distinct problems use platform and problem identifier. Repeated accepts count once within each platform.</small></section>}
  {events.some(e=>e.firstSolve)&&<details className="problemLog"><summary>Recorded first solves ({solved.length})</summary>{solved.map(e=><p key={e.platform+e.id}><a href={e.url}>{e.title} ↗</a> · {e.platform} · {e.at.slice(0,10)}</p>)}</details>}
 <Activity key={topic.id} id={topic.id}/>
 {difficulties.size>0&&<section><h3>First solves by difficulty</h3><p>{[...difficulties].map(([r,n])=>r+' · '+n).join('　/　')}</p></section>}
 {!events.length&&(path.some(n=>n.id==='data-structures-and-algorithms')||topic.id==='graph-algorithms')&&<p className="note">No dated practice records mapped to this topic in the available snapshots. <button onClick={()=>visit('competitive-programming')}>View platform totals ↗</button></p>}
 {reading&&<section><h3>Reading & practice</h3><small>Recommended for {reading.topic.title}</small>{reading.items.map(r=><p key={r.id}><a href={r.url}>{r.title} ↗</a><br/><small>{r.author} · {r.type}{'license' in r && r.license?' · '+r.license:''}</small><br/>{r.description}</p>)}</section>}
 {personal.progress.filter(p=>p.topic===topic.id&&p.at).map((p,i)=><p key={i}>{p.at} · {p.status}</p>)}
 {personal.entries.filter(n=>n.topic===topic.id).map((n,i)=><section key={i}><h3>{n.title}</h3><small>{n.kind}</small>{n.kind==='code'?<pre>{n.text}</pre>:<p>{n.text}</p>}{n.url&&<a href={n.url}>Open source ↗</a>}</section>)}
 {relations.filter(r=>r.type!=='subtopic'&&(r.from===topic.id||r.to===topic.id)).map((r,i)=><p className="relation" key={i}><button onClick={()=>visit(r.from)}>{byId.get(r.from)?.title}</button> → {r.type} → <button onClick={()=>visit(r.to)}>{byId.get(r.to)?.title}</button></p>)}
 </div></article>
}
