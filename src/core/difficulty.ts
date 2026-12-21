export const difficultyPresets={easy:{hp:.7,damage:.7,raids:.5,economy:.7},normal:{hp:1,damage:1,raids:1,economy:1},hard:{hp:1.5,damage:1.5,raids:1.5,economy:1.5},expert:{hp:2,damage:2,raids:2,economy:2}} as const;
export type Difficulty={hp:number;damage:number;raids:number;economy:number};
export function validDifficulty(v:unknown):v is Difficulty{if(!v||typeof v!=='object')return false;const d=v as Record<string,unknown>;return ['hp','damage','raids','economy'].every(k=>typeof d[k]==='number'&&Number.isFinite(d[k])&&Number(d[k])>=.25&&Number(d[k])<=3);}
export function restoreDifficulty(v:unknown):Difficulty{return validDifficulty(v)?{hp:v.hp,damage:v.damage,raids:v.raids,economy:v.economy}:{...difficultyPresets.normal};}
export function rescaleEnemy(f:{hp:number;maxHp:number;damage:number},old:Difficulty,next:Difficulty){f.maxHp*=next.hp/old.hp;f.hp*=next.hp/old.hp;f.damage*=next.damage/old.damage;}
