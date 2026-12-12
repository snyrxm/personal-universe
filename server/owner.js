import {mutate} from './activity-mutations.js';
const enc=new TextEncoder();
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
export const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const token=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
async function key(secret){return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
export async function seal(value,secret){const data=b64(enc.encode(JSON.stringify(value)));return data+'.'+b64(await crypto.subtle.sign('HMAC',await key(secret),enc.encode(data)))}
export async function open(value,secret){try{const [data,sig]=value.split('.');if(!await crypto.subtle.verify('HMAC',await key(secret),decode(sig),enc.encode(data)))return null;const v=JSON.parse(new TextDecoder().decode(decode(data)));return v.exp>Date.now()?v:null}catch{return null}}
const cookies=r=>Object.fromEntries((r.headers.get('Cookie')||'').split(';').map(s=>s.trim().split('=')));
const cookie=(name,value,age)=>`${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const configured=e=>e.OWNER_ID&&e.OWNER_SECRET?.length>=32&&e.OAUTH_CLIENT_ID&&e.OAUTH_CLIENT_SECRET&&e.OWNER_ORIGIN;
async function gh(path,e,options={}){const r=await fetch('https://api.github.com/repos/snyrxm/personal-universe/'+path,{...options,headers:{Authorization:'Bearer '+e.CONTENT_TOKEN,Accept:'application/vnd.github+json','User-Agent':'personal-universe-owner',...options.headers}});if(!r.ok)throw new Error(r.status===409?'CONFLICT':r.status===403?'GITHUB_PERMISSION':r.status===401?'GITHUB_TOKEN':r.status===404?'GITHUB_DESTINATION':r.status===422?'GITHUB_VALIDATION':'GITHUB_UNAVAILABLE');return r.status===204?null:r.json()}
export function validateActivity(v,ids){if(!v||Object.keys(v).some(k=>!['id','date','topic','minutes','description'].includes(k))||typeof v.id!=='string'||!/^owner-[a-f0-9-]{36}$/.test(v.id)||typeof v.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||new Date(v.date).toISOString().slice(0,10)!==v.date||!ids.has(v.topic)||!Number.isInteger(v.minutes)||v.minutes<1||v.minutes>1440||typeof v.description!=='string'||!v.description.trim()||v.description.length>500)throw new Error('INVALID_ACTIVITY');return {id:v.id,kind:'study',at:v.date+'T12:00:00+05:30',title:v.description.trim(),topics:[v.topic],hours:v.minutes/60,platform:'Personal',source:'Personal record'}}
export async function handle(request,env){try{
 if(!configured(env))return json({error:'Owner editing is not configured.'},503);
 if(new URL(request.url).origin!==env.OWNER_ORIGIN)return json({error:'Origin rejected'},403);
 const action=new URL(request.url).pathname.split('/').at(-1),c=cookies(request);
 if(env.OWNER_RATE_LIMITER){const limit=await env.OWNER_RATE_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});if(!limit.success)return json({error:'Too many requests. Try again shortly.'},429)}else if(env.OWNER_ORIGIN==='https://snyrxm.pages.dev')return json({error:'Production rate limiting is not configured'},503);
 if(action==='login'&&request.method==='GET'){
 const state=token(),verifier=token(),challenge=b64(await crypto.subtle.digest('SHA-256',enc.encode(verifier)));const u=new URL('https://github.com/login/oauth/authorize');for(const [k,v]of Object.entries({client_id:env.OAUTH_CLIENT_ID,redirect_uri:env.OWNER_ORIGIN+'/api/owner/callback',scope:'read:user',state,code_challenge:challenge,code_challenge_method:'S256'}))u.searchParams.set(k,v);
 return new Response(null,{status:302,headers:{Location:u.toString(),'Cache-Control':'no-store','Set-Cookie':cookie('owner_flow',await seal({state,verifier,exp:Date.now()+600000},env.OWNER_SECRET),600)}})}
 if(action==='callback'&&request.method==='GET'){
 const u=new URL(request.url),flow=await open(c.owner_flow||'',env.OWNER_SECRET);if(!flow||u.searchParams.get('state')!==flow.state||!u.searchParams.get('code'))return json({error:'Invalid sign-in state'},400);
 const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:env.OAUTH_CLIENT_ID,client_secret:env.OAUTH_CLIENT_SECRET,code:u.searchParams.get('code'),code_verifier:flow.verifier,redirect_uri:env.OWNER_ORIGIN+'/api/owner/callback'})});const t=await r.json();if(!r.ok||!t.access_token)return json({error:'Sign-in failed'},401);
 const ir=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+t.access_token,'User-Agent':'personal-universe-owner'}});const user=await ir.json();if(!ir.ok||String(user.id)!==env.OWNER_ID)return json({error:'Owner only'},403);
 const h=new Headers({Location:'/knowledge/competitive-programming/dossier','Cache-Control':'no-store'});h.append('Set-Cookie',cookie('owner_session',await seal({owner:env.OWNER_ID,version:env.OWNER_SESSION_VERSION||'1',csrf:token(),exp:Date.now()+3600000},env.OWNER_SECRET),3600));h.append('Set-Cookie',cookie('owner_flow','',0));return new Response(null,{status:302,headers:h})}
 const s=await open(c.owner_session||'',env.OWNER_SECRET);if(!s||s.owner!==env.OWNER_ID||s.version!==(env.OWNER_SESSION_VERSION||'1'))return json({error:'Unauthorized'},401);
 if(action==='session'&&request.method==='GET')return json({owner:true,csrf:s.csrf});
 if(action==='deployment'&&request.method==='GET'){
 const sha=new URL(request.url).searchParams.get('commit');if(!/^[a-f0-9]{40}$/.test(sha||''))return json({error:'Invalid commit'},400);
 const checks=await gh('commits/'+sha+'/check-runs',env);const pages=checks.check_runs?.filter(c=>c.name==='Cloudflare Pages')??[];
 return json({state:pages.some(c=>c.conclusion==='failure')?'failed':pages.some(c=>c.conclusion==='success')?'published':'pending'});
 }
 if(request.method!=='POST'||request.headers.get('Origin')!==env.OWNER_ORIGIN||request.headers.get('X-CSRF-Token')!==s.csrf)return json({error:'Request rejected'},403);
 if(action==='logout')return new Response(null,{status:204,headers:{'Set-Cookie':cookie('owner_session','',0),'Cache-Control':'no-store'}});
 if(action!=='activity')return json({error:'Not found'},404);
 const target=env.OWNER_ORIGIN==='https://snyrxm.pages.dev'?'main':'feature/owner-editing';
 if(!env.CONTENT_TOKEN||env.CONTENT_BRANCH!==target)return json({error:'Content publishing is not configured'},503);
 const text=await request.text();if(text.length>16000)return json({error:'Request too large'},413);const body=JSON.parse(text);if(Object.keys(body).some(k=>!['sha','items','operation','id','expected'].includes(k))||!Array.isArray(body.items)||(body.operation!=='delete'&&body.items.length<1)||body.items.length>20)return json({error:'Invalid batch'},400);
 const ref=encodeURIComponent(env.CONTENT_BRANCH),file=await gh('contents/content/personal.json?ref='+ref,env),topics=await gh('contents/content/topics.json?ref='+ref,env);if(body.sha&&body.sha!==file.sha)return json({error:'Content changed. Reload before saving.'},409);
 const data=JSON.parse(new TextDecoder().decode(decode(file.content.replace(/\s/g,'')))),ids=new Set(JSON.parse(new TextDecoder().decode(decode(topics.content.replace(/\s/g,'')))).map(t=>t.id));
 const changed=mutate(data,body,v=>validateActivity(v,ids));if(!changed)return json({saved:true,unchanged:true,message:'This operation is already saved. No additional commit was created.'});
 const result=await gh('contents/content/personal.json',env,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'content: record learning activity',branch:env.CONTENT_BRANCH,sha:file.sha,content:btoa(String.fromCharCode(...enc.encode(JSON.stringify(data,null,2)+'\n')))})});return json({saved:true,commit:result.commit.sha,message:'Content saved. Deployment pending; check publishing status.'});
 }catch(e){const reasons={GITHUB_PERMISSION:'GitHub denied permission. Check Contents write permission and branch rules (or Checks read for publishing status).',GITHUB_TOKEN:'GitHub token is invalid or expired.',GITHUB_DESTINATION:'GitHub repository, branch or content file was not accessible.',GITHUB_VALIDATION:'GitHub rejected the content update. No save was confirmed.',GITHUB_UNAVAILABLE:'GitHub is unavailable. No save was confirmed.'};return json({error:reasons[e.message]||(e.message==='CONFLICT'?'Content changed. Reload and retry.':e.message==='INVALID_ACTIVITY'?'Invalid activity.':'Save unavailable; no success confirmed.')},e.message==='CONFLICT'?409:e.message==='INVALID_ACTIVITY'||e instanceof SyntaxError||e instanceof RangeError?400:502)}}
