export const abilities={overdrive:{label:'戦闘オーバードライブ',cooldown:45,duration:10},repair:{label:'緊急修復',cooldown:60,duration:0}} as const;
export type Ability=keyof typeof abilities;
export class Abilities {
 organic=false;
 profile(k:Ability){return this.organic?{overdrive:{label:'群体活性化',cooldown:50,duration:12},repair:{label:'再生促進',cooldown:55,duration:0}}[k]:abilities[k];}
 get radius(){return this.organic?15:12;}
 get healRatio(){return this.organic?.2:.15;}
 get attackMultiplier(){return this.organic?1.25:1.2;}
 readonly remaining:Record<Ability,number>={overdrive:0,repair:0};
 readonly auto:Record<Ability,boolean>={overdrive:false,repair:false};
 overdrive=0;
 activate(k:Ability,apply:()=>boolean){if(this.remaining[k]>0||!apply())return false;this.remaining[k]=this.profile(k).cooldown;if(k==='overdrive')this.overdrive=this.profile(k).duration;return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;for(const k of Object.keys(abilities) as Ability[])this.remaining[k]=Math.max(0,this.remaining[k]-dt);this.overdrive=Math.max(0,this.overdrive-dt);}
}
