import { cookie,json,sessionId,signedCookie,type Env } from '../../studio/security';
export const onRequestGet=async({request,env}: {request:Request;env:Env})=>{
 const u=new URL(request.url),code=u.searchParams.get('code'),state=u.searchParams.get('state'),stored=request.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('studio_oauth='))?.slice(13),[s,verifier]=stored?.split('.')??[];
 if(!code||!state||!s||state!==s||!verifier)return json({error:{code:'OAUTH_STATE',message:'Sign-in could not be verified.'}},400);
 if(!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET||!env.STUDIO_OWNER_ID||!env.SESSION_SECRET||!env.STUDIO_BASE_URL||!env.DB)return json({error:{code:'AUTH_NOT_CONFIGURED',message:'Studio authentication is not configured.'}},503);
 const redirect_uri=env.STUDIO_BASE_URL+'/api/studio/callback';
 const tr=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri,code_verifier:verifier})});if(!tr.ok)return json({error:{code:'OAUTH_EXCHANGE',message:'Sign-in failed.'}},502);
 const t=await tr.json() as {access_token?:string};if(!t.access_token)return json({error:{code:'OAUTH_EXCHANGE',message:'Sign-in failed.'}},401);
 const ir=await fetch('https://api.github.com/user',{headers:{Authorization:`Bearer ${t.access_token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Personal-Universe-Studio'}});if(!ir.ok)return json({error:{code:'IDENTITY',message:'Identity verification failed.'}},502);
 const identity=await ir.json() as {id?:number;login?:string};if(String(identity.id)!==env.STUDIO_OWNER_ID)return json({error:{code:'FORBIDDEN',message:'This GitHub account is not authorized.'}},403);
 const raw=crypto.randomUUID()+crypto.randomUUID(),id=await sessionId(raw),expires=Math.floor(Date.now()/1000)+28800;
 await env.DB.prepare('INSERT INTO studio_sessions(id_hash,owner_id,expires_at,created_at) VALUES(?,?,?,?)').bind(id,String(identity.id),expires,new Date().toISOString()).run();
 const sig=await signedCookie(id,env.SESSION_SECRET);return new Response(null,{status:302,headers:{Location:'/studio', 'Cache-Control':'no-store','Set-Cookie':`${cookie(sig,28800)}, studio_oauth=; Path=/api/studio/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0`}});
};
