import {useEffect,useState} from 'react';
import {nodes} from '../core/data';
export function OwnerActivity({login=false}:{login?:boolean}){
 const [session,setSession]=useState<{csrf:string}|null>(null),[open,setOpen]=useState(false),[message,setMessage]=useState(''),[commit,setCommit]=useState(''),[busy,setBusy]=useState(false),[recordId,setRecordId]=useState(()=> 'owner-'+crypto.randomUUID());
 useEffect(()=>{fetch('/api/owner/session').then(r=>r.ok?r.json():null).then(setSession).catch(()=>{})},[]);
 if(login)return session?<span>Owner mode <button onClick={async()=>{const r=await fetch('/api/owner/logout',{method:'POST',headers:{'X-CSRF-Token':session.csrf}});if(r.ok)location.reload()}}>Sign out</button></span>:<a href="/api/owner/login">Owner login</a>;
 if(!session)return null;
 return <div><button onClick={()=>setOpen(!open)}>Add activity</button>{open&&<form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form);setBusy(true);setMessage('Saving and publishing…');try{const r=await fetch('/api/owner/activity',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:JSON.stringify({items:[{id:recordId,date:f.get('date'),topic:f.get('topic'),minutes:Number(f.get('minutes')),description:f.get('description')}]})});const v=await r.json();setMessage(v.message||v.error);if(r.ok){setCommit(v.commit);setRecordId('owner-'+crypto.randomUUID());form.reset()}}catch{setMessage('Save failed. Check connection before retrying.')}finally{setBusy(false)}}}>
 <p>This record is intended for publication. Do not enter private notes.</p>
 <label>Date <input name="date" type="date" required defaultValue={new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())}/></label>
 <label>Topic <select name="topic" required>{nodes.map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
 <label>Minutes <input name="minutes" type="number" min="1" max="1440" defaultValue="30" required/></label>
 <label>Description <textarea name="description" maxLength={500} required/></label><button type="submit" disabled={busy}>Save and publish</button>
 </form>}{commit&&<button onClick={async()=>{try{const r=await fetch('/api/owner/deployment?commit='+commit);const v=await r.json();setMessage(v.state==='published'?'Deployment succeeded. Refresh the public page to see the activity.':v.state==='failed'?'Deployment failed. Previous public build remains live.':v.state==='pending'?'Deployment pending.':v.error)}catch{setMessage('Could not check deployment status.')}}}>Check publishing status</button>}<p role="status">{message}</p></div>
}
