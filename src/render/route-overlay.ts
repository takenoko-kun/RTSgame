import {Vector3,type Camera} from 'three';
import type {World,Position,Entity} from '../core/world';
import type {Orders,Order} from '../core/orders';

// Project the actual simulation waypoints, including local passing maneuvers.
// Queue links show intent only. Pathfinding for them happens when the order starts.
export function createRouteOverlay(app:HTMLElement,camera:Camera,world:World,orders:Orders,
 selected:Set<Entity>,resolve:(o:Order)=>Position|undefined){
 const canvas=document.createElement('canvas');
 canvas.className='route-overlay';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
 app.append(canvas);
 const ctx=canvas.getContext('2d')!;
 const v=new Vector3();
 const active='#70ffea',pending='#ffcf63',outline='#062233';
 function project(p:Position){
  v.set(p.x,.12,p.z).project(camera);
  return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2};
 }
 function stroke(path:Path2D,color:string,width:number){
  ctx.strokeStyle=outline;ctx.lineWidth=width+2;ctx.stroke(path);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(path);
 }
 return function draw(show:boolean){
  if(!show||!selected.size){
   if(!canvas.hidden)canvas.hidden=true;
   return;
  }
  const lines=new Path2D(),queue=new Path2D(),rings=new Path2D();
  const labels=new Map<string,{x:number;y:number;number:number}>();
  let count=0;
  const solo=selected.size===1;
  for(const id of selected){
   const p=world.positions.get(id),m=world.motions.get(id),q=orders.queues.get(id);
   if(!p||(!m?.target&&!q?.length))continue;
   if(++count>32)break;
   let a=project(p);
   if(m?.target){
    lines.moveTo(a.x,a.y);
    for(const point of m.path){
     const b=project(point);
     lines.lineTo(b.x,b.y);
     const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);
     if(d>(solo?32:72)){
      const dx=x/d,dy=y/d,cx=(b.x+a.x)/2,cy=(b.y+a.y)/2;
      lines.moveTo(cx-dx*4-dy*3,cy-dy*4+dx*3);
      lines.lineTo(cx+dx*2,cy+dy*2);
      lines.lineTo(cx-dx*4+dy*3,cy-dy*4-dx*3);
      lines.moveTo(b.x,b.y);
     }
     a=b;
    }
    a=project(m.target);
    const r=solo?9:6;
    rings.moveTo(a.x+r,a.y);rings.arc(a.x,a.y,r,0,2*Math.PI);
    rings.moveTo(a.x-1,a.y);rings.lineTo(a.x+1,a.y);
   }
   if(!q)continue;
   let connected=true;
   for(let i=0;i<q.length;i++){
    const point=resolve(q[i]);
    if(!point){connected=false;continue;}
    const b=project(point);
    if(connected){queue.moveTo(a.x,a.y);queue.lineTo(b.x,b.y);}
    const key=Math.round(b.x)+','+Math.round(b.y);
    if(!labels.has(key))labels.set(key,{...b,number:i+1});
    connected=true;a=b;
   }
  }
  if(!count){if(!canvas.hidden)canvas.hidden=true;return;}
  if(canvas.hidden)canvas.hidden=false;
  const ratio=Math.min(devicePixelRatio,1.5);
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.globalAlpha=solo?1:.8;
  stroke(lines,active,solo?2.6:1.6);
  ctx.setLineDash([6,6]);stroke(queue,pending,1.6);ctx.setLineDash([]);
  ctx.globalAlpha=1;stroke(rings,active,2.4);
  ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const {x,y,number} of labels.values()){
   ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI);
   ctx.fillStyle=outline;ctx.fill();ctx.strokeStyle=pending;ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle=pending;ctx.fillText(String(number),x,y+.5);
  }
 };
}
