import type {Position} from './world';
export class Fog {
 readonly explored=new Set<string>();readonly visible=new Set<string>();
 constructor(readonly size=4){}
 key(x:number,z:number){return Math.floor(x/this.size)+','+Math.floor(z/this.size);}
 update(sources:{position:Position;radius:number}[]){this.visible.clear();for(const {position:p,radius:r} of sources){for(let z=Math.floor((p.z-r)/this.size);z<=Math.floor((p.z+r)/this.size);z++)for(let x=Math.floor((p.x-r)/this.size);x<=Math.floor((p.x+r)/this.size);x++){if(Math.hypot((x+.5)*this.size-p.x,(z+.5)*this.size-p.z)>r)continue;const k=x+','+z;this.visible.add(k);this.explored.add(k);}}}
 state(x:number,z:number){const k=this.key(x,z);return this.visible.has(k)?2:this.explored.has(k)?1:0;}
}
