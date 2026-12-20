export const skills={combat:{label:'戦闘指揮'},support:{label:'支援指揮'},civilization:{label:'文明運営'}} as const;
export type Skill=keyof typeof skills;
export class CommanderSkills {
 organic=false;
 crystal=false;
 label(skill:Skill){return this.crystal?{combat:'共鳴戦闘指揮',support:'結晶修復指揮',civilization:'エネルギー統率'}[skill]:this.organic?{combat:'群体戦闘本能',support:'再生共鳴',civilization:'群体代謝'}[skill]:skills[skill].label;}
 readonly ranks:Record<Skill,number>={combat:0,support:0,civilization:0};
 available(level:number){return Math.max(0,level-1-Object.values(this.ranks).reduce((a,b)=>a+b,0));}
 spend(skill:Skill,level:number){if(this.available(level)<1||this.ranks[skill]>=10)return false;this.ranks[skill]++;return true;}
 reset(){for(const k of Object.keys(skills) as Skill[])this.ranks[k]=0;}
 bonus(skill:Skill){return 1+(this.crystal?{combat:.04,support:.045,civilization:.035}[skill]:this.organic?{combat:.035,support:.04,civilization:.03}[skill]:.03)*this.ranks[skill];}
}
