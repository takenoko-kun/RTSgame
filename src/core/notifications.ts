import type {Position} from './world';
export type Severity='info'|'warning'|'critical';
export interface Notice {id:number;key:string;message:string;severity:Severity;time:number;position?:Position}
export class Notifications {
 readonly history:Notice[]=[];readonly last=new Map<string,number>();private next=1;autoPause=false;
 push(key:string,message:string,severity:Severity,time:number,position?:Position,cooldown=15){if(time-(this.last.get(key)??-Infinity)<cooldown)return undefined;this.last.set(key,time);const n={id:this.next++,key,message,severity,time,position:position?{...position}:undefined};this.history.unshift(n);if(this.history.length>200)this.history.length=200;return n;}
 restore(history:Notice[]){this.history.splice(0,this.history.length,...structuredClone(history.slice(0,200)));this.next=Math.max(0,...this.history.map(n=>n.id))+1;this.last.clear();for(const n of this.history)if(!this.last.has(n.key))this.last.set(n.key,n.time);}
}
