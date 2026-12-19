export const abilities={overdrive:{label:'戦闘オーバードライブ',cooldown:45,duration:10},repair:{label:'緊急修復',cooldown:60,duration:0}} as const;
export type Ability=keyof typeof abilities;
export class Abilities {
 readonly remaining:Record<Ability,number>={overdrive:0,repair:0};
 readonly auto:Record<Ability,boolean>={overdrive:false,repair:false};
 overdrive=0;
 activate(k:Ability,apply:()=>boolean){if(this.remaining[k]>0||!apply())return false;this.remaining[k]=abilities[k].cooldown;if(k==='overdrive')this.overdrive=abilities[k].duration;return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;for(const k of Object.keys(abilities) as Ability[])this.remaining[k]=Math.max(0,this.remaining[k]-dt);this.overdrive=Math.max(0,this.overdrive-dt);}
}
