export interface Metrics {population:number;buildings:number;kills:number;research:number;explored:number;outposts:number;bossWins:number}
export const milestones=[{key:'population',label:'機械軍団',thresholds:[10,25,50,100]},{key:'buildings',label:'建設者',thresholds:[5,15,30,60]},{key:'kills',label:'戦場の覇者',thresholds:[10,50,100,500]},{key:'research',label:'技術革新',thresholds:[5,15,30,100]},{key:'explored',label:'開拓者',thresholds:[100,500,2000,10000]},{key:'outposts',label:'領土拡張',thresholds:[1,3,10,25]},{key:'bossWins',label:'巨獣討伐',thresholds:[1,3,10,25]}] as const;
export class Achievements {
 readonly unlocked=new Set<string>();rank=1;title='新たな文明';
 update(m:Metrics){const added:string[]=[];for(const a of milestones)for(let i=0;i<a.thresholds.length;i++){const id=a.key+':'+i;if(m[a.key]>=a.thresholds[i]&&!this.unlocked.has(id)){this.unlocked.add(id);added.push(a.label+' '+(i+1));}}const score=m.buildings*2+m.research*3+m.kills*.2+m.explored*.02+m.outposts*10+m.bossWins*15;this.rank=Math.max(this.rank,1+Math.floor(Math.sqrt(Math.max(0,score)/10)));return added;}
}
