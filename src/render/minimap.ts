import {Fog} from '../core/fog';import type {Position} from '../core/world';
export interface Marker {position:Position;color:string;size:number;radius?:number;kind?:'mineral'|'rare'|'energy'}
export class Minimap {
 readonly canvas=document.createElement('canvas');private ctx:CanvasRenderingContext2D;private center:Position={x:0,z:0};range=100;
 constructor(parent:HTMLElement,readonly fog:Fog,readonly jump:(p:Position)=>void){this.canvas.width=200;this.canvas.height=200;this.canvas.className='minimap';this.canvas.setAttribute('aria-label','ミニマップ');parent.append(this.canvas);this.ctx=this.canvas.getContext('2d')!;this.canvas.addEventListener('pointerdown',e=>{const r=this.canvas.getBoundingClientRect();this.jump({x:this.center.x+((e.clientX-r.left)/r.width-.5)*this.range*2,z:this.center.z+((e.clientY-r.top)/r.height-.5)*this.range*2});});this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.range=Math.max(40,Math.min(1000,this.range*Math.exp(e.deltaY*.001)));},{passive:false});}
 draw(center:Position,markers:Marker[],cameraWidth:number,cameraHeight:number){this.center={...center};const c=this.ctx,n=200,k=n/(this.range*2),x0=center.x-this.range,z0=center.z-this.range;c.fillStyle='#10191d';c.fillRect(0,0,n,n);const size=this.fog.size;for(let z=Math.floor(z0/size);z<=Math.floor((z0+2*this.range)/size);z++)for(let x=Math.floor(x0/size);x<=Math.floor((x0+2*this.range)/size);x++){const state=this.fog.state((x+.5)*size,(z+.5)*size);if(!state)continue;c.fillStyle=state===2?'#688653':'#384a3c';c.fillRect((x*size-x0)*k,(z*size-z0)*k,Math.ceil(size*k),Math.ceil(size*k));}for(const m of markers){const x=(m.position.x-x0)*k,y=(m.position.z-z0)*k;if(m.radius){
  c.beginPath();c.arc(x,y,m.radius*k,0,Math.PI*2);
  c.fillStyle='rgba(249,133,35,.22)';c.fill();
  c.strokeStyle=m.color;c.lineWidth=1;c.stroke();
}
  c.fillStyle=m.color;
  if(!m.kind){c.fillRect(x-m.size/2,y-m.size/2,m.size,m.size);continue;}
  const r=m.size/2;
  c.beginPath();
  if(m.kind==='energy')c.arc(x,y,r+.25,0,Math.PI*2);
  else if(m.kind==='rare'){c.moveTo(x,y-r-1);c.lineTo(x+r+1,y);c.lineTo(x,y+r+1);c.lineTo(x-r-1,y);c.closePath();}
  else c.rect(x-r,y-r,m.size,m.size);
  c.strokeStyle='#10191d';c.lineWidth=2;c.stroke();c.fill();
 }c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(n/2-cameraWidth*k/2,n/2-cameraHeight*k/2,cameraWidth*k,cameraHeight*k);}
}
