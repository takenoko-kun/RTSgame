export type Raider='light'|'heavy';
export class Raids {
 frequency=1;
 remaining=120;wave=0;pending:Raider[]=[];
 constructor(readonly spawn:(kind:Raider)=>boolean,readonly friendlyCount:()=>number,readonly enemyCount:()=>number){}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;
 if(this.pending.length){if(this.enemyCount()<20&&this.spawn(this.pending[0]))this.pending.shift();return;}
 this.remaining=Math.max(0,this.remaining-dt*this.frequency);if(this.remaining>0)return;
 if(this.enemyCount()>=12){this.remaining=30;return;}
 const strength=Math.min(8,Math.max(1,Math.floor(this.friendlyCount()/3)),2+Math.floor(this.wave/2));
 this.wave++;this.pending=Array.from({length:strength},(_,i)=>this.wave>=3&&i%3===2?'heavy':'light');this.remaining=120;
 }
}
