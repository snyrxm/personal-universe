import cf from '../../content/codeforces.json';
import lc from '../../content/leetcode.json';
import authored from '../../content/personal.json';
import {descendants} from './data';
export type EventRecord={id:string;kind:string;at:string;title:string;topics:string[];url?:string;result?:string;problem?:string;difficulty?:number|string|null;firstSolve?:boolean;rating?:number;hours?:number;platform:string;source:string;syncedAt?:string};
type Snapshot={handle:string;source?:string;origin?:string;error?:string|null;syncedAt?:string;attemptedAt?:string;coverageStart?:string;rating?:number;maxRating?:number;submissions?:number;solved?:number;difficulty?:Record<string,number>;events:Omit<EventRecord,'source'|'platform'>[]};
export const snapshots:Record<string,Snapshot>={Codeforces:cf,LeetCode:lc};
export const personal=authored as {progress:{topic:string;status:string;at?:string}[];activity:EventRecord[];entries:{topic:string;kind:string;title:string;text:string;url?:string}[]};
export const activity:EventRecord[]=[...Object.entries(snapshots).flatMap(([platform,s])=>s.events.map(e=>({...e,platform,source:s.source??'',syncedAt:s.syncedAt}))),...personal.activity.map(e=>({...e,platform:'Personal',source:'Personal record'}))].sort((a,b)=>a.at.localeCompare(b.at));
export function statusOf(id:string){return personal.progress.filter(p=>p.topic===id).at(-1)?.status??'Unrecorded'}
export function recordsFor(id:string){const ids=descendants(id);return activity.filter(e=>(id==='competitive-programming'&&e.platform!=='Personal')||e.topics.some(t=>ids.has(t)))}
export const signal=new Map(activity.flatMap(e=>e.topics.map(t=>[t,e.at] as const)));

// Evidence modulates light only on the affected subject clusters.
export function topicSignal(id:string,now:number){
 const records=activity.filter(e=>e.topics.includes(id));
 const mostRecent=records.at(-1);
 const age=mostRecent?Math.max(0,now-Date.parse(mostRecent.at))/86400000:Infinity;
 const active=['Currently learning','Revisiting'].includes(statusOf(id));
 return {density:1-Math.min(.16,Math.log1p(records.length)*.045),light:(active?.13:0)+Math.max(0,1-age/30)*.19};
}
