import {useMemo} from 'react';
import {ancestry,categories,nodes,roots,neighbors} from '../core/data';
import {branchAngle,filament,globalAnchor,mantle,TAU} from './anatomy';
import type {Vector3} from 'three';
function project(v:Vector3){return [84+v.x*15+v.z*2,53-v.y*10+v.z*2]}
function path(fn:(t:number)=>Vector3){return Array.from({length:48},(_,i)=>(i?'L':'M')+project(fn(i/47)).join(' ')).join(' ')}
export function LivingMap({id,visit}:{id:string|null;visit:(id:string|null)=>void}){
 const chain=ancestry(id),active=chain[0];const mesh=useMemo(()=>Array.from({length:55},(_,i)=>path(t=>i<26?mantle(i/26*TAU,t):filament(i/29*TAU,t))),[]);
 return <div className="livingMap"><button className="mapHome" title="Return to full organism" onClick={()=>visit(null)}><svg viewBox="0 0 170 130" role="img" aria-label="Complete organism with active branch"><g className="mapDrift">{mesh.map((d,i)=><path key={i} d={d}/>)}{active&&<path className="branch" d={path(t=>filament(branchAngle(categories.indexOf(active.category)),t))}/>}
 {roots.map(n=>{const [cx,cy]=project(globalAnchor(n));return <circle key={n.id} cx={cx} cy={cy} r={active===n?2.6:1} fill={active===n?'#dcffd5':'#81998c'}/>})}</g></svg><span>GLOBAL VIEW ↗</span></button>{id&&<button onClick={()=>visit(chain.at(-2)?.id??null)}>↶ Up one level · {chain.length}</button>}<select aria-label="Jump to region" value="" onChange={e=>visit(e.target.value)}><option value="">Navigate map…</option>{id&&<optgroup label="Nearby topics">{neighbors(id).map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</optgroup>}{categories.map(c=>{const n=nodes.find(n=>n.category===c)!;return <option key={c} value={n.id}>{c}</option>})}</select></div>
}
