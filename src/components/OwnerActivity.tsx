import {useEffect,useRef,useState} from 'react';
import {nodes} from '../core/data';
export function OwnerActivity({login=false}:{login?:boolean}){
 const [session,setSession]=useState<{csrf:string}|null>(null),[open,setOpen]=useState(false),[message,setMessage]=useState(''),[commit,setCommit]=useState(''),[busy,setBusy]=useState(false),[recordId,setRecordId]=useState(()=> 'owner-'+crypto.randomUUID());
 const pending=useRef(false);
 useEffect(()=>{fetch('/api/owner/session').then(r=>r.ok?r.json():null).then(setSession).catch(()=>{})},[]);
 async function check(){try{const r=await fetch('/api/owner/deployment?commit='+commit);const v=await r.json();setMessage(!r.ok?'Deployment status unavailable: '+(v.error||'request failed'):v.state==='published'?'Published — deployment verified. Refresh this page to load the new activity.':v.state==='failed'?'Deployment failed. Activity is saved to GitHub, but the previous public build remains live.':'Publishing — activity is saved to GitHub; deployment is pending.')}catch{setMessage('Deployment status unavailable. Activity remains saved to GitHub.')}}
 if(login)return session?<span className="owner-indicator">Owner mode <button onClick={async()=>{const r=await fetch('/api/owner/logout',{method:'POST',headers:{'X-CSRF-Token':session.csrf}});if(r.ok)location.reload()}}>Sign out</button></span>:<a href="/api/owner/login">Owner login</a>;
 if(!session)return null;
 return <div className="owner-activity"><button className="ui-btn-secondary" onClick={()=>setOpen(!open)}>Add activity</button>{open&&<form className="owner-activity-form" onSubmit={async e=>{e.preventDefault();if(pending.current)return;pending.current=true;const form=e.currentTarget,f=new FormData(form);setBusy(true);setMessage('Saving activity…');try{const r=await fetch('/api/owner/activity',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:JSON.stringify({items:[{id:recordId,date:f.get('date'),topic:f.get('topic'),minutes:Number(f.get('minutes')),description:f.get('description')}]})});const v=await r.json();if(r.ok){setMessage('Activity saved to GitHub. Publishing — use Check publishing status to verify deployment.');setCommit(v.commit);setRecordId('owner-'+crypto.randomUUID());form.reset()}else setMessage('Save failed: '+(v.error||'request rejected'))}catch{setMessage('Save failed or response lost. Retry the same entry before starting another; its ID is retained to prevent duplicates.')}finally{pending.current=false;setBusy(false)}}}>
 <p>This record is intended for publication. Do not enter private notes.</p>
 <label>Date <input name="date" type="date" required defaultValue={new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())}/></label>
 <label>Topic <select name="topic" required>{nodes.map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
 <label>Minutes <input name="minutes" type="number" min="1" max="1440" defaultValue="30" required/></label>
 <label>Description <textarea name="description" maxLength={500} required/></label><button className="ui-btn-primary" type="submit" disabled={busy}>{busy?'Saving…':'Save and publish'}</button>
 </form>}{commit&&<button className="ui-btn-secondary" onClick={check}>Check publishing status</button>}<p role="status" aria-live="polite">{message}</p></div>
}
