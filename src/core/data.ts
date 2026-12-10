import catalog from '../../content/topics.json';
import references from '../../content/relations.json';
import resources from '../../content/resources.json';

export const nodes=catalog.map((record,index)=>({...record,index}));
export type Topic=typeof nodes[number];
export const byId=new Map(nodes.map(n=>[n.id,n]));
export const roots=nodes.filter(n=>!n.parent);
export const categories=roots.map(n=>n.category);
export const parentOf=new Map(nodes.flatMap(n=>n.parent?[[n.id,n.parent] as const]:[]));
export const relations=[...references,...nodes.flatMap(n=>n.parent?[{from:n.parent,to:n.id,type:'subtopic'}]:[])];
const pairs=new Set<string>();
export const edges=relations.flatMap(r=>{
  const a=byId.get(r.from)!.index,b=byId.get(r.to)!.index;
  const pair=[Math.min(a,b),Math.max(a,b)].join('/');
  if(pairs.has(pair))return [];
  pairs.add(pair);return [[a,b]];
});
export const children=(id:string)=>nodes.filter(n=>n.parent===id);
export const neighbors=(id:string)=>{const i=byId.get(id)?.index;return edges.filter(e=>e.includes(i??-1)).map(e=>nodes[e[0]===i?e[1]:e[0]])};
export function ancestry(id:string|null){const path:Topic[]=[];while(id){const n=byId.get(id);if(!n)break;path.unshift(n);id=n.parent}return path}
export function descendants(id:string){
 const ids=new Set([id]);const queue=[id];
 while(queue.length){const parent=queue.pop();for(const r of relations){if(r.type==='subtopic'&&r.from===parent&&!ids.has(r.to)){ids.add(r.to);queue.push(r.to)}}}
 return ids;
}
export function readings(id:string){
 for(const topic of ancestry(id).reverse()){
   const items=resources.filter(r=>r.topics.includes(topic.id));
   if(items.length)return {topic,items};
 }
 return null;
}
