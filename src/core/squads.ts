export interface Squad {slot:number;name:string;members:Set<number>}
export class Squads {
 readonly groups=new Map<number,Squad>();
 assign(slot:number,ids:Iterable<number>){if(!Number.isInteger(slot)||slot<0||slot>9)return false;const members=new Set(ids);if(!members.size)return false;this.groups.set(slot,{slot,name:this.groups.get(slot)?.name??'第'+slot+'部隊',members});return true;}
 rename(slot:number,name:string){const g=this.groups.get(slot);if(!g||!name.trim())return false;g.name=name.trim().slice(0,40);return true;}
 removeUnit(id:number){for(const g of this.groups.values())g.members.delete(id);}
 select(slot:number,alive:(id:number)=>boolean){return [...(this.groups.get(slot)?.members??[])].filter(alive);}
}
