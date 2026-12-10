import {Vector3} from 'three';
import {categories,roots,children,neighbors,nodes,type Topic} from '../core/data';

export const TAU=Math.PI*2;
export function random(seed=1729){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const sin=Math.sin,cos=Math.cos;
// Corrugated bell, with a recurved lip and an asymmetric, sloping mantle.
export function mantle(u:number,v:number){
 const phi=v*1.85, lobes=1+.055*cos(12*u)+.025*sin(23*u+v*4);
 const r=sin(phi)*lobes*(1+.08*sin(u+v));
 const x=4.15*r*cos(u),z=2.15*r*sin(u);
 return new Vector3(x-.42*v,1.0+2.95*cos(phi)+.32*x+.22*cos(u*8)*v**4,z);
}
export function filament(angle:number,t:number,offset=0){
 const rim=mantle(angle,1), sway=sin(angle*2+1);
 const a=angle+.64*sin(t*5+angle)*t;
 return new Vector3(rim.x*(1-.30*t)+2.45*sin(t*5+angle)*t-2.25*t+.60*sin(t*11+angle)*t*t+offset*cos(t*13+a),
 rim.y-t*(4.2+1.9*sway)+.19*sin(a+t*8)*t,
 rim.z*(1-.56*t)+.86*sin(a+t*5)*t+offset*sin(t*13+a));
}
export const branchAngle=(group:number)=>[3.15,4.35,5.45,.38,1.85][group]??0;
export function globalAnchor(n:Topic){
 const peers=roots.filter(p=>p.category===n.category),i=peers.indexOf(n);
 return filament(branchAngle(categories.indexOf(n.category))+.12*sin(i*2),.08+.85*(i+.5)/peers.length);
}
export function neighborhood(id:string|null){if(!id)return roots;const focus=nodes.find(n=>n.id===id)!;return [focus,...new Set([...children(id),...neighbors(id)])].filter(Boolean)}
 // Deterministic branching scaffold: expanding lobes, varied depth, relaxed clearances.
export function anchors(id:string|null,separation=1.25){
 const visible=neighborhood(id),map=new Map<string,Vector3>(),rand=random();
 if(!id){visible.forEach(n=>map.set(n.id,globalAnchor(n)));return map}
 const size=Math.max(1,Math.sqrt(visible.length/8));
 const count=visible.length-1;
 visible.forEach((n,i)=>{
  if(!i){map.set(n.id,new Vector3(-.65,.7,0));return}
  if(count<=7){
   const angle=(i-1)*TAU/count+.28,r=2.85;
   map.set(n.id,new Vector3(Math.cos(angle)*r,Math.sin(angle)*r*.84,.55*Math.sin(i*2.1)+rand()*.45).multiplyScalar(size*.72));
   return;
  }
  const arm=(i-1)%4, step=Math.floor((i-1)/4)+1;
  const angle=[.22,1.95,3.5,5.15][arm]+.24*Math.sin(step*1.7+arm);
  const r=1.7+step*1.05;
  map.set(n.id,new Vector3(Math.cos(angle)*r+.65*Math.sin(step*2.2),Math.sin(angle)*r*.8,.65*Math.sin(i*1.9)+rand()*.6).multiplyScalar(size*.68));
 });
 const points=[...map.values()];
 for(let pass=0;pass<48;pass++)for(let i=1;i<points.length;i++)for(let j=0;j<i;j++){
  const delta=points[i].clone().sub(points[j]),distance=delta.length(),clearance=2.15;
  if(distance<clearance){delta.normalize().multiplyScalar((clearance-distance)*.27);points[i].add(delta);if(j)points[j].addScaledVector(delta,-1)}
  const dx=points[i].x-points[j].x,dy=points[i].y-points[j].y,xy=Math.hypot(dx,dy),xyClearance=1.45;
  if(xy>1e-4&&xy<xyClearance){const push=(xyClearance-xy)*.18/xy;points[i].x+=dx*push;points[i].y+=dy*push;if(j){points[j].x-=dx*push;points[j].y-=dy*push}}
 }
 points.forEach(p=>p.multiplyScalar(separation));return map;
}
export function strand(a:Vector3,b:Vector3,t:number,phase:number,width:number){
 const p=a.clone().lerp(b,t),wave=sin(Math.PI*t);
 return p.add(new Vector3(wave*(.5*sin(phase)+width*cos(t*7+phase)),wave*(.65+.38*cos(phase)+width*sin(t*5+phase)),wave*(.48*cos(phase)+width*sin(t*8+phase))));
}
