export type Slot='weapon'|'armor'|'drive';
export type Loadout=Record<Slot,number>;
export const equipment={weapon:{label:'高出力武器',cost:15,branch:'military',level:1},armor:{label:'強化装甲',cost:15,branch:'military',level:1},drive:{label:'高性能駆動',cost:15,branch:'economy',level:1}} as const;
export class Equipment {
 readonly templates=new Map<string,Loadout>();
 readonly installed=new Map<number,Loadout>();
 configure(kind:string,slot:Slot,on:number,level:number){if(!Number.isInteger(on)||on<0||on>2||level<(on===2?3:on))return false;if(kind==='worker'&&slot==='weapon')return false;const l=this.templates.get(kind)??{weapon:0,armor:0,drive:0};this.templates.set(kind,{...l,[slot]:on});return true;}
 register(id:number,kind:string){this.installed.set(id,{...(this.templates.get(kind)??{weapon:0,armor:0,drive:0})});}
 retrofit(id:number,kind:string,stock:{mineral:number}){const old=this.installed.get(id),next=this.templates.get(kind)??{weapon:0,armor:0,drive:0};if(!old)return false;const cost=(Object.keys(equipment) as Slot[]).reduce((n,k)=>n+(next[k]>old[k]?equipment[k].cost*(next[k]-old[k]):0),0);if(stock.mineral<cost)return false;stock.mineral-=cost;this.installed.set(id,{...next});return true;}
}
