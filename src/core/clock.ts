export class FixedClock {
  private accumulator=0;
  constructor(readonly stepSeconds=1/30, readonly maxSteps=30) {
    if (!Number.isFinite(stepSeconds)||stepSeconds<=0||!Number.isInteger(maxSteps)||maxSteps<1) throw new Error("Invalid clock");
  }
  advance(realSeconds:number, speed:number, tick:(dt:number)=>void):number {
    if (!Number.isFinite(realSeconds)||!Number.isFinite(speed)||realSeconds<=0||speed<=0) return 0;
    this.accumulator+=Math.min(realSeconds,0.1)*speed;
    let n=0;
    while(this.accumulator+1e-10>=this.stepSeconds && n<this.maxSteps) {
      tick(this.stepSeconds); this.accumulator=Math.max(0,this.accumulator-this.stepSeconds); n++;
    }
    return n;
  }
  reset():void { this.accumulator=0; }
}
