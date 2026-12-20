import type {Kind} from '../render/machines';
export type Civilization='machine'|'organic'|'crystal';
export interface CivilizationDefinition {label:string;specialResource:string;available:boolean;units:Record<Kind,string>}
export const civilizations:Record<Civilization,CivilizationDefinition>={
machine:{label:'機械文明',specialResource:'電子部品',available:true,units:{worker:'万能作業機',light:'軽装甲戦闘車',heavy:'重装甲戦車',commander:'大型指揮官機',scout:'高速偵察車',walker:'多脚型戦闘機',artillery:'長距離砲撃車',aircraft:'航空戦闘機',drone:'支援ドローン'}},
organic:{label:'異星生物文明',specialResource:'生体組織',available:true,units:{worker:'採集虫',light:'襲撃獣',heavy:'甲殻巨獣',commander:'群体統率者',scout:'斥候虫',walker:'多脚狩猟獣',artillery:'胞子砲獣',aircraft:'飛翔獣',drone:'治癒虫'}},
crystal:{label:'結晶エネルギー文明',specialResource:'共鳴結晶',available:false,units:{worker:'採晶体',light:'閃光体',heavy:'重晶体',commander:'共鳴統率体',scout:'探索晶',walker:'多脚結晶体',artillery:'波動砲体',aircraft:'浮遊戦闘体',drone:'修復晶'}}
};
export function isCivilization(v:unknown):v is Civilization{return typeof v==='string'&&Object.prototype.hasOwnProperty.call(civilizations,v);}

export interface OrganicStats {maxHp:number;damage:number;speed:number;range:number;cooldown:number}
export const organicStats:Record<Kind,OrganicStats>={
worker:{maxHp:100,damage:0,speed:4,range:0,cooldown:1.5},
light:{maxHp:90,damage:25,speed:7,range:2,cooldown:1.5},
heavy:{maxHp:320,damage:45,speed:2.8,range:2.5,cooldown:1.5},
commander:{maxHp:500,damage:40,speed:2.5,range:10,cooldown:1.5},
scout:{maxHp:50,damage:0,speed:10,range:0,cooldown:1.5},
walker:{maxHp:150,damage:30,speed:5,range:14,cooldown:1.5},
artillery:{maxHp:200,damage:55,speed:2.5,range:30,cooldown:6},
aircraft:{maxHp:110,damage:30,speed:12,range:10,cooldown:1.5},
drone:{maxHp:75,damage:0,speed:8,range:0,cooldown:1.5}
};
