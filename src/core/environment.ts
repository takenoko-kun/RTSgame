export type Weather='clear'|'rain'|'mist';
export class Environment {
 elapsed=0;enabled=true;readonly dayLength=1200;
 step(dt:number){if(Number.isFinite(dt)&&dt>0)this.elapsed+=dt;}
 get hour(){return (8+this.elapsed/this.dayLength*24)%24;}
 get day(){return Math.floor((8/24)+this.elapsed/this.dayLength)+1;}
 get sunlight(){return Math.max(0,Math.sin((this.hour-6)/24*Math.PI*2));}
 get weather():Weather{const i=Math.floor(this.elapsed/150)%6;return i===2||i===3?'rain':i===5?'mist':'clear';}
}
