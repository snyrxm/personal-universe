export function mutate(data,body,validate){
 const mode=body.operation||'create';if(!['create','edit','delete'].includes(mode))throw Error('INVALID_ACTIVITY');
 if(mode==='create'){
 const items=body.items.map(validate);if(new Set(items.map(x=>x.id)).size!==items.length)throw Error('CONFLICT');let changed=false;
 for(const item of items){const old=data.activity.find(x=>x.id===item.id);if(old){if(JSON.stringify(old)!==JSON.stringify(item))throw Error('CONFLICT')}else{data.activity.push(item);changed=true}}return changed;
 }
 if(typeof body.id!=='string'||!body.id.startsWith('owner-'))throw Error('INVALID_ACTIVITY');
 const index=data.activity.findIndex(x=>x.id===body.id);
 if(mode==='delete'&&index<0)return false;
 if(index<0)throw Error('CONFLICT');const old=data.activity[index];
 if(old.kind!=='study'||old.source!=='Personal record')throw Error('INVALID_ACTIVITY');
 const next=mode==='edit'?validate(body.items[0]):null;
 if(next&&next.id!==body.id)throw Error('INVALID_ACTIVITY');
 if(next&&JSON.stringify(next)===JSON.stringify(old))return false;
 if(JSON.stringify(old)!==JSON.stringify(body.expected))throw Error('CONFLICT');
 if(next)data.activity[index]=next;else data.activity.splice(index,1);return true;
}
