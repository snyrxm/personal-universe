import {signal,statusOf,topicSignal} from '../core/activity';
import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {anchors,branchAngle,filament,mantle,neighborhood,random,strand,TAU} from './anatomy';
import {categories,children,edges,nodes} from '../core/data';
import type {Settings} from './Ascii';
export type SceneProps={home:boolean;id:string|null;quality:string;category:string;settings:Settings;onSelect:(id:string)=>void;onStats:(s:string)=>void;hidden:boolean};
const vertex=`
attribute vec3 target;
attribute float tone;
attribute float seed; attribute float flow; attribute float recordedLight;
uniform float progress,time,home,intensity,ratio,detail;
uniform float zoomDetail; uniform vec2 cursor; uniform vec3 origin; uniform float entering, parallax;
varying float light,code,depth;
void main(){
 float p=smoothstep(.12,.94,progress);
 float gather=smoothstep(0.,.36,progress)*(1.-smoothstep(.36,.88,progress))*entering;
 vec3 v=mix(position,target,p);
 v=mix(v,origin,gather*.76);
 float pulse=entering*(1.-progress)*exp(-abs(length(position-origin)-progress*7.)*3.);
 v.x+=parallax*clamp(cursor.x,-1.,1.)*.035*v.z;
 float spread=sin(p*3.14159);
 v+=vec3(sin(seed*81.),cos(seed*31.),sin(seed*27.))*spread*(.14+seed*.36);
 float wave=time*.47+v.y*.9+v.z*.47;
 v.x+=sin(wave)*(.035+.036*max(0.,-v.y))*intensity;
 v.y+=cos(wave*.79)*.042*intensity;
 float glint=flow<0.?0.:pow(max(0.,cos(flow*6.283-time*1.9)),30.)*.42;
 vec4 mv=modelViewMatrix*vec4(v,1.);vec4 clip=projectionMatrix*mv;
 vec2 diff=clip.xy/clip.w-cursor;float touch=exp(-dot(diff,diff)*30.)*intensity;
 clip.xy+=vec2(sin(wave+length(diff)*20.),cos(wave))*touch*.009*clip.w;
 gl_Position=clip;
 depth=clamp((18.+mv.z)/9.,.2,1.);
 light=clamp(tone*(.40+.58*depth)+recordedLight+pulse*.4+glint*(1.-home)+touch*.35+spread*.1,0.,1.);
 code=seed;
 gl_PointSize=clamp((mix(2.1,5.5,home)+tone*1.7)*ratio*detail*12./-mv.z,1.,18.);
}`;
const fragment=`
uniform sampler2D atlas; uniform float home,brightness,contrast,invert,tint,particleBrightness,ratio; uniform vec2 resolution; uniform vec3 labelMasks[32]; uniform float maskCount;
varying float light,code,depth;
void main(){
 float v=clamp((light-.45)*contrast+.45+brightness,0.,1.);
 v=mix(v,1.-v,invert);
 float idx=floor(min(.999,v*.8+code*.2)*10.);
 float glyph=texture2D(atlas,vec2((idx+gl_PointCoord.x)/10.,1.-gl_PointCoord.y)).a;
 float dotMask=smoothstep(.5,.18,length(gl_PointCoord-.5));
 float alpha=mix(dotMask,glyph,home)*(.04+.52*v)*particleBrightness;
 vec2 pixel=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
 for(int i=0;i<32;i++){if(float(i)>=maskCount)break;vec3 m=labelMasks[i];vec2 d=(pixel-m.xy)/vec2(m.z,20.*max(1.,ratio));alpha*=1.-.84*exp(-dot(d,d)*2.); }
 vec3 ink=mix(vec3(.24,.42,.37),vec3(.94,.95,.83),v*.95);
 ink=mix(ink,vec3(.49,.87,.65),tint*.5);
 gl_FragColor=vec4(ink,alpha);
}`;
function atlas(ramp:string){const c=document.createElement('canvas');c.width=240;c.height=24;const ctx=c.getContext('2d')!;ctx.font='bold 23px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';for(let i=0;i<10;i++)ctx.fillText(ramp[Math.max(1,Math.round(i*(ramp.length-1)/9))],12+i*24,12);return new T.CanvasTexture(c)}
function populate(count:number){
 const rand=random(),pos=new Float32Array(count*3),tone=new Float32Array(count),seeds=new Float32Array(count);
 for(let i=0;i<count;i++){
 const mode=rand(),a=rand()*TAU,t=rand();let v:T.Vector3,l:number;
 if(mode<.56){const ribs=mode<.28?Math.round(a*26)/26:a;
 v=mantle(ribs,t);l=.14+.65*Math.pow(Math.abs(Math.sin(9*a+t*3)),5)+.22*rand();
 if(mode<.09){v=mantle(a,.94+.055*Math.sin(a*14)+rand()*.013);l=.8+rand()*.2}
 }else if(mode<.72){const rib=Math.floor(rand()*15)*TAU/15;v=mantle(rib+.19*Math.sin(t*5+rib)+.05*Math.sin(t*23+rib),t);v.multiplyScalar(.62+rand()*.18);l=.57+rand()*.43;
 }else{const angle=mode<.92?branchAngle(Math.floor(rand()*categories.length))+.12*Math.sin(Math.floor(a*8)):Math.round(a*16)/16;
 v=filament(angle,t,.13*Math.sin(a*25));l=.43+rand()*.53;}
 v.toArray(pos,i*3);tone[i]=l;seeds[i]=rand();
 }return {pos,tone,seeds};
}
type CameraPose={eye:T.Vector3;at:T.Vector3;fov:number};
export function Organism(props:SceneProps){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props);latest.current=props;
 useEffect(()=>{
 const el=host.current!, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})}catch{el.textContent='Spatial renderer unavailable. Open the topic index to explore.';return}
 el.appendChild(renderer.domElement);
 const labels=document.createElement('div');labels.className='spatial-labels';el.appendChild(labels);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(0,0,14);
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=4;orbit.maxDistance=60;
 const count=92000,{pos,tone,seeds}=populate(count),geo=new T.BufferGeometry(),from=pos.slice(),to=pos.slice();
 const light=new Float32Array(count);geo.setAttribute('recordedLight',new T.BufferAttribute(light,1));
 const flow=new Float32Array(count).fill(-1);geo.setAttribute('flow',new T.BufferAttribute(flow,1));
 geo.setAttribute('position',new T.BufferAttribute(from,3));geo.setAttribute('target',new T.BufferAttribute(to,3));geo.setAttribute('tone',new T.BufferAttribute(tone,1));geo.setAttribute('seed',new T.BufferAttribute(seeds,1));
 const uni={particleBrightness:{value:.65},resolution:{value:new T.Vector2()},labelMasks:{value:Array.from({length:32},()=>new T.Vector3())},maskCount:{value:0},origin:{value:new T.Vector3()},parallax:{value:0},entering:{value:0},progress:{value:1},time:{value:0},home:{value:1},ratio:{value:1},intensity:{value:.6},detail:{value:1},cursor:{value:new T.Vector2(-5,-5)},atlas:{value:atlas(latest.current.settings.ramp)},brightness:{value:0},contrast:{value:1},invert:{value:0},tint:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:uni,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.NormalBlending});const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;scene.add(cloud);
 let lines:T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>|undefined,buttons:HTMLButtonElement[]=[],active=new Map<string,T.Vector3>(),prior=new Map<string,T.Vector3>(),start=0,key='',mode='',lastSeparation=0,prevHome=1,lastRamp='',lastQuality='',frame=0,prevTime=0,avg=17,tally=0,dragging=false,userCamera=false;
 const poses=new Map<string,CameraPose>();let begin:CameraPose,end:CameraPose;
 const pose=()=>({eye:camera.position.clone(),at:orbit.target.clone(),fov:camera.fov});
 const pointer=new T.Vector2(-5,-5);
 const move=(e:PointerEvent)=>{const r=el.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)};
 const leave=()=>pointer.set(-5,-5);el.addEventListener('pointermove',move);el.addEventListener('pointerleave',leave);
 orbit.addEventListener('start',()=>{dragging=true;userCamera=true});orbit.addEventListener('end',()=>{dragging=false});
 function resize(){const w=el.clientWidth,h=el.clientHeight;
 const scale=Math.max(1,.90/(w/h))/Math.max(1,.90/camera.aspect);
 if(begin&&end&&scale!==1){for(const state of new Set([begin,end,...poses.values()])){state.eye.sub(state.at).multiplyScalar(scale).add(state.at)}camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target)}
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
 const ro=new ResizeObserver(resize);ro.observe(el);resize();
 function layout(now:number,p:SceneProps){
 const oldKey=key,oldFocus=mode;mode=p.id??'';key=p.home?'home':mode||'global';if(oldKey)poses.set(oldKey,pose());prior=active;active=anchors(mode||null,p.settings.separation);lastSeparation=p.settings.separation;
 const seedPoint=prior.get(mode)||new T.Vector3(),dest=[...active.values()],evidence=[...active.keys()].map(id=>topicSignal(id,Date.now()));
 uni.origin.value.copy(seedPoint);uni.entering.value=mode&&prior.has(mode)?1:0;
 const rel=edges.filter(([a,b])=>!mode||nodes[a].id===mode||nodes[b].id===mode).map(([a,b])=>[active.get(nodes[a].id),active.get(nodes[b].id)]).filter((e):e is T.Vector3[]=>!!e[0]&&!!e[1]);
 const rand=random(),point=new T.Vector3(),mix=T.MathUtils.smoothstep(uni.progress.value,.12,.94);
 for(let i=0;i<count;i++){
 light[i]=0;flow[i]=-1;const j=i*3;for(let d=0;d<3;d++)from[j+d]+=(to[j+d]-from[j+d])*mix;
 point.fromArray(pos,j);
 if(mode){const slot=i%dest.length,center=dest[slot],k=seeds[i];
 if(k<.06){point.multiplyScalar(1.1).addScaledVector(center,.35);point.z-=5}
 else if(k<.29&&rel.length){const link=rel[i%rel.length];flow[i]=.12+rand()*.84;point.copy(strand(link[0],link[1],flow[i],i%3,.025*Math.sin(flow[i]*Math.PI)))}
 else{const scale=slot===0?.13:.16;light[i]=evidence[slot].light;point.multiplyScalar(scale*Math.min(1.2,evidence[slot].density));point.applyAxisAngle(new T.Vector3(0,0,1),Math.sin(slot*2.3)*.8);point.add(center)}
 }else if(!p.home){if(i%4===0){point.multiplyScalar(.76);point.y+=.55}
 else if(i%4!==1){const domain=i%categories.length;
 const angle=branchAngle(domain)+.10*Math.sin(i%43);
 const u=seeds[i];point.copy(filament(angle,u,.16*Math.cos(i%17)));
 // Lateral rootlets grow from bundled primary filaments.
 if(i%9<3){const k=rand();point.x+=k*.82*Math.cos(angle+u*9);point.y-=k*.56;point.z+=k*.61*Math.sin(angle+u*6)}
 }
 if(i%7===0&&rel.length){const link=rel[i%rel.length];flow[i]=rand();point.copy(strand(link[0],link[1],flow[i],i%11,.065))}}
 if(!oldKey)point.toArray(from,j);point.toArray(to,j);
 }
 geo.attributes.recordedLight.needsUpdate=true;geo.attributes.flow.needsUpdate=true;geo.attributes.position.needsUpdate=true;geo.attributes.target.needsUpdate=true;
 lines?.geometry.dispose();lines?.material.dispose();if(lines)scene.remove(lines);
 const pairs:number[]=[];rel.forEach(([a,b],k)=>{for(let i=0;i<34;i++){strand(a,b,i/34,k,.1).toArray(pairs,pairs.length);strand(a,b,(i+1)/34,k,.1).toArray(pairs,pairs.length)}});
 const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(pairs,3));lines=new T.LineSegments(wire,new T.LineBasicMaterial({color:0x9bb8a4,transparent:true,opacity:0}));scene.add(lines);
 labels.replaceChildren();buttons=[];if(!p.home)neighborhood(mode||null).forEach(n=>{const b=document.createElement('button');b.className='nodeLabel';b.textContent=n.title;b.title=n.title;b.dataset.id=n.id;b.dataset.recorded=String(signal.has(n.id));b.dataset.status=statusOf(n.id);b.onclick=()=>latest.current.onSelect(n.id);labels.appendChild(b);buttons.push(b)});
 begin=pose();const narrow=el.clientWidth<700;const z=(p.home?14:mode?13.2:14.5)*Math.max(1,.90/camera.aspect);
 const bounds=new T.Box3().setFromPoints([...active.values()]);const extent=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const fit=mode?Math.max(extent.y+2.5,(extent.x+3.5)/camera.aspect)/2/Math.tan(T.MathUtils.degToRad(22.5))+3:z;
 end=poses.get(key)??{at:mode?center:new T.Vector3(p.home&&!narrow?-1.65:0,-.85,0),eye:mode?center.clone().add(new T.Vector3(.4,.2,fit)):new T.Vector3(p.home?0:2.2,-.25,z),fov:p.home?42:45};
 if(mode&&oldKey&&prior.has(mode)&&!poses.has(key)){begin.at.lerp(seedPoint,.08)}
 prevHome=uni.home.value;start=oldKey&&!reduced.matches?now:now-1500;userCamera=false;
 // When reversing a descent, restore the parent's orbit before resuming manual controls.
 if(oldFocus!==mode)labels.style.opacity='0';
 }
 // Export the currently rendered procedural plate as raster or a sampled monospace grid.
 function exportPlate(event:Event){
   if(!latest.current.home||latest.current.hidden)return;
   renderer.render(scene,camera);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
   const format=(event as CustomEvent).detail,settings=latest.current.settings;
   canvas.width=format==='png'?renderer.domElement.width:settings.density;
   canvas.height=Math.max(1,Math.round(canvas.width/camera.aspect*(format==='png'?1:.5)));
   ctx.fillStyle='#040907';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
   const link=document.createElement('a');link.download='neural-organism.'+format;
   if(format==='png'){link.href=canvas.toDataURL();link.click();return}
   const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   let text='';for(let y=0;y<canvas.height;y++){for(let x=0;x<canvas.width;x++){
    const i=4*(y*canvas.width+x),v=(.213*data[i]+.715*data[i+1]+.072*data[i+2])/255;
    text+=settings.ramp[Math.round(v*(settings.ramp.length-1))];
   }text+='\n'}link.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 window.addEventListener('ascii-export',exportPlate);
 const projected=new T.Vector3();
 function animate(now:number){
 frame=requestAnimationFrame(animate);if(document.hidden||latest.current.hidden)return;
 const p=latest.current,k=p.home?'home':p.id||'global';if(k!==key||lastSeparation!==p.settings.separation)layout(now,p);
 const quality=p.quality==='Auto'?(avg>30?'Low':el.clientWidth<700?'Medium':'High'):p.quality;
 if(quality!==lastQuality){lastQuality=quality;const ratio=Math.min(devicePixelRatio,quality==='Low'?1:quality==='Medium'?1.4:2);renderer.setPixelRatio(ratio);uni.ratio.value=ratio;resize()}
 geo.setDrawRange(0,Math.min(count,Math.round(count*p.settings.particles*Math.min(1,p.settings.density/280)*(quality==='Low'?.42:quality==='Medium'?.72:1))));
 if(p.settings.ramp!==lastRamp){lastRamp=p.settings.ramp;uni.atlas.value.dispose();uni.atlas.value=atlas(lastRamp)}
 const t=Math.min(1,(now-start)/1200),ease=T.MathUtils.smootherstep(t,0,1);uni.progress.value=t;uni.home.value=T.MathUtils.lerp(prevHome,p.home?1:0,ease);uni.time.value=reduced.matches?0:now*.001;uni.intensity.value=reduced.matches?0:p.settings.intensity;uni.detail.value=.88;uni.particleBrightness.value=p.settings.particleBrightness;uni.resolution.value.set(el.clientWidth*renderer.getPixelRatio(),el.clientHeight*renderer.getPixelRatio());uni.brightness.value=p.settings.brightness;uni.contrast.value=p.settings.contrast;uni.invert.value=+p.settings.invert;uni.tint.value=+p.settings.color;uni.parallax.value=+p.settings.parallax;uni.cursor.value.lerp(pointer,.16);
 if(!userCamera&&!dragging){camera.position.lerpVectors(begin.eye,end.eye,ease);orbit.target.lerpVectors(begin.at,end.at,ease);camera.fov=T.MathUtils.lerp(begin.fov,end.fov,ease)-2*Math.sin(t*Math.PI);camera.updateProjectionMatrix()}
 orbit.enabled=!p.home;orbit.update();if(lines)lines.material.opacity=(1-uni.home.value)*p.settings.filamentOpacity*ease;
 labels.style.opacity=String(T.MathUtils.smoothstep(t,.35,.9));
 const boxes:{x:number;y:number;w:number}[]=[];const dist=camera.position.distanceTo(orbit.target);
 const priority=[...buttons].sort((a,b)=>priorityOf(b)-priorityOf(a));
 function priorityOf(b:HTMLButtonElement){const id=b.dataset.id!;return id===mode?12:signal.has(id)?9:children(mode).some(n=>n.id===id)?8:id==='operating-systems'?6:id==='snowflake-generator'?5:1}
 let maskIndex=0;const ratio=renderer.getPixelRatio(),minVisible=p.settings.labels>=.65?Math.min(buttons.length,10):1,limit=Math.max(minVisible,Math.round(buttons.length*p.settings.labels));
 for(const b of priority){const id=b.dataset.id!,n=nodes.find(n=>n.id===id)!;
 if(p.category!=='All'&&p.category!==n.category&&!mode){b.hidden=true;continue}
 projected.copy(active.get(id)!).project(camera);
 const anchorX=(projected.x*.5+.5)*el.clientWidth,anchorY=(.5-projected.y*.5)*el.clientHeight,fontSize=id===mode?12:11,rawW=n.title.length*fontSize*.64+18,w=Math.min(rawW,el.clientWidth-24),estH=rawW>el.clientWidth-24?40:24;
 const nearPointer=Math.hypot(anchorX-(pointer.x*.5+.5)*el.clientWidth,anchorY-(.5-pointer.y*.5)*el.clientHeight)<65;
 let x=Math.max(12,Math.min(el.clientWidth-w-12,anchorX+7)),y=Math.max(12,Math.min(el.clientHeight-estH-6,anchorY));
 let overlap=false;
 for(let attempt=0;attempt<5;attempt++){overlap=boxes.some(r=>Math.abs(r.y-y)<23&&x<r.x+r.w+8&&r.x<x+w+8);if(!overlap)break;y=anchorY+(attempt%2?-1:1)*(Math.floor(attempt/2)+1)*25}
 const hitsTopRight=el.clientWidth>520&&x+w>el.clientWidth-150&&y<36;
 b.hidden=projected.z>1||projected.z< -1||anchorX<0||anchorX>el.clientWidth||anchorY<0||anchorY>el.clientHeight||y<10||y>el.clientHeight-estH-4||overlap||hitsTopRight||(!nearPointer&&boxes.length>=limit);
 b.style.fontSize=fontSize+'px';b.style.maxWidth=w+'px';b.style.opacity=nearPointer?'1':id===mode?'1':'.83';
 if(!b.hidden){boxes.push({x,y,w});b.style.transform='translate('+x+'px,'+y+'px)';b.classList.toggle('current',id===mode);
 b.style.setProperty('--leader',Math.min(24,Math.abs(y-anchorY))+'px');
 if(maskIndex<32)uni.labelMasks.value[maskIndex++].set((x+w*.5)*ratio,(y+estH*.45)*ratio,Math.max(w*.62,24)*ratio);
 }}
 uni.maskCount.value=maskIndex;
 renderer.render(scene,camera);if(prevTime&&now-prevTime<1000)avg=.94*avg+.06*(now-prevTime);prevTime=now;if(++tally%60===0)p.onStats(Math.round(geo.drawRange.count).toLocaleString()+' samples · '+avg.toFixed(1)+' ms/frame');
 }
 frame=requestAnimationFrame(animate);return()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('ascii-export',exportPlate);el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',leave);orbit.dispose();geo.dispose();mat.dispose();uni.atlas.value.dispose();lines?.geometry.dispose();lines?.material.dispose();renderer.dispose();el.replaceChildren()}
 },[]);return <div className="organism" ref={host} style={{visibility:props.hidden?'hidden':undefined}} data-home={props.home} aria-label="Interactive three-dimensional knowledge organism"/>}
