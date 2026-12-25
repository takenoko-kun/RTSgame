import * as T from 'three';
import {commandArt} from '../command-art';
import type {Deposit} from '../core/economy';
import type {Fog} from '../core/fog';
import type {Ruins} from '../core/ruins';
import type {Position} from '../core/world';
import type {Landmark} from '../core/opening';
import {landmarks,depositStyles} from './landmarks';

export function obstacleAt(p:Position,active:readonly Landmark[]=landmarks){
  return active.find(o=>Math.abs(p.x-o.x)<=o.halfX&&Math.abs(p.z-o.z)<=o.halfZ);
}
export function depositAt(p:Position,deposits:Deposit[],fog:Fog){
  return deposits.find(d=>(d.renewable||d.remaining>0)&&Math.hypot(p.x-d.position.x,p.z-d.position.z)<2&&fog.state(d.position.x,d.position.z)>0);
}

export function natureInfo(p:Position,deposits:Deposit[],fog:Fog,ruins:Ruins,canMine:(d:Deposit)=>boolean,active:readonly Landmark[]=landmarks){
  const d=depositAt(p,deposits,fog);
  if(d){
    const {label,color}=depositStyles[d.kind];
    const visible=fog.state(d.position.x,d.position.z)===2;
    const detail=!visible?'視界外 ・ 再偵察で確認':!canMine(d)?'敵が占領中 ・ 採掘不可':
      '採掘可能 ・ '+(d.renewable?'枯渇なし':'残り '+Math.ceil(d.remaining));
    return {label,detail,color,icon:d.kind};
  }
  const o=obstacleAt(p,active);
  if(o&&fog.state(o.x,o.z)>0)return {label:o.name,detail:'障害物 ・ 採掘不可 ・ 地上通行不可',color:'#ffc381',icon:'barrier'};
  for(const r of ruins.sites.values()){
    if(!r.discovered||Math.hypot(p.x-r.position.x,p.z-r.position.z)>2.85)continue;
    const detail=fog.state(r.position.x,r.position.z)!==2?'視界外':r.complete?'調査完了':r.secured?'作業機で調査可能':'守護者を撃破して調査';
    return {label:'古代遺跡',detail,color:'#fdd577',icon:'ruin'};
  }
}

// Static decoration must never redirect ground commands to the top of a tree.
const plane=new T.Plane(new T.Vector3(0,1,0),0);
export function groundPoint(ray:T.Raycaster){
  return ray.ray.intersectPlane(plane,new T.Vector3());
}
export class NatureGuide {
  private readonly tip=document.createElement('div');
  private readonly ray=new T.Raycaster();
  private cursor:PointerEvent|null=null;
  private last=-Infinity;
  private signature='';
  constructor(parent:HTMLElement,readonly canvas:HTMLCanvasElement,readonly active:readonly Landmark[]=landmarks){
    this.tip.className='nature-tip';this.tip.hidden=true;parent.append(this.tip);
    canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')this.cursor=e;});
    const hide=()=>{this.cursor=null;this.tip.hidden=true;};
    canvas.addEventListener('pointerleave',hide);
    canvas.addEventListener('pointercancel',hide);
    window.addEventListener('blur',hide);
  }
  refresh(now:number,camera:T.Camera,enabled:boolean,deposits:Deposit[],fog:Fog,ruins:Ruins,canMine:(d:Deposit)=>boolean){
    const e=this.cursor;
    if(!e||!enabled){this.tip.hidden=true;return;}
    if(now-this.last<60)return;
    this.last=now;
    const x=e.clientX,y=e.clientY;
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),camera);
    const p=groundPoint(this.ray);
    const info=p&&natureInfo(p,deposits,fog,ruins,canMine,this.active);
    if(!info){this.tip.hidden=true;return;}
    const key=info.label+info.detail;
    if(this.signature!==key){
      this.signature=key;
      this.tip.style.setProperty('--accent',info.color);
      this.tip.innerHTML=commandArt(info.icon)+'<strong></strong><span></span>';
      this.tip.querySelector('strong')!.textContent=info.label;
      this.tip.querySelector('span')!.textContent=info.detail;
    }
    this.tip.hidden=false;
    const w=this.tip.offsetWidth,h=this.tip.offsetHeight;
    const left=x+18+w<innerWidth?x+15:Math.max(4,x-15-w);
    this.tip.style.transform='translate('+left+'px,'+(y>h+18?y-h-10:y+15)+'px)';
  }
}
