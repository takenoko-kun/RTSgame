export interface Sample {time:number;mineral:number;energy:number;rare:number;components:number;population:number;kills:number;research:number}
export class Statistics {
 readonly samples:Sample[]=[];private next=0;interval=10;
 record(s:Sample){if(!Number.isFinite(s.time)||s.time<this.next)return;this.samples.push({...s});this.next=s.time+this.interval;if(this.samples.length>720){const old=this.samples.splice(0,120);this.samples.unshift(...old.filter((_,i)=>i%6===0));}}
 restore(samples:Sample[]){this.samples.splice(0,this.samples.length,...structuredClone(samples));this.next=(this.samples.at(-1)?.time??-10)+this.interval;}
}
