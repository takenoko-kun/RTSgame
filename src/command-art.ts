// Original SVG miniatures. The same silhouette identifies a type on every screen.
const ink='#071825', ice='#d6edf6', steel='#88aabe', side='#46647d', dark='#243c52';
const cyan='#59f3df', gold='#ffbf57', violet='#c69aff', red='#ff9275', lime='#a2e787';
const path=(d:string,fill=ice)=>`<path d="${d}" fill="${fill}"/>`;
const dot=(x:number,y:number,r:number,fill=cyan)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
function block(x:number,y:number,w:number,h:number,top=ice,front=steel){
 const d=w*.32;
 return path(`M${x-w} ${y}l${w} -${d} ${w} ${d} -${w} ${d}Z`,top)
  +path(`M${x-w} ${y}v${h}l${w} ${d}v-${h}Z`,front)
  +path(`M${x+w} ${y}v${h}l-${w} ${d}v-${h}Z`,side);
}
const pad=block(32,39,27,5,side,dark);
const tank=block(32,33,26,10,steel,dark)+block(32,29,21,8)
 +path('M9 37l19 6v5L9 42zM55 37l-19 6v5l19-6z',cyan);
const shield=path('M32 4L55 13 52 35Q48 47 32 54Q16 47 12 35L9 13Z',side)
 +path('M32 9L49 16 46 34Q43 42 32 48Z',cyan);
const bolt=path('M36 4L15 32H29L25 52 50 21H35Z',gold);
const cross=path('M26 10H38V21H49V33H38V44H26V33H15V21H26Z',lime);
const jewel=path('M31 3L51 21 44 40 29 54 12 32 15 14Z',violet)
 +path('M31 3L27 25 15 14Z','#fbeaff')+path('M27 25L51 21 29 54Z','#8465dc');
const wing=path('M32 4L37 9 39 20 57 32 57 39 38 34 37 42 44 48 44 52 32 49 20 52 20 48 27 42 26 34 7 39 7 32 25 20 27 9Z')
 +path('M32 11L36 25 32 35 28 25Z',cyan);
const wheel=dot(32,28,21,steel)+dot(32,28,15,dark)+dot(32,28,8,cyan);
const arrow=path('M5 21H34V8L59 28 34 48V35H5Z',cyan);
const goal=dot(32,28,21,red)+dot(32,28,14,dark)+dot(32,28,7,red);
const gun=block(32,18,15,13)+path('M31 20L54 8 59 12 58 17 35 29Z',ice)+dot(55,13,3,gold);
const book=path('M4 9L26 12 32 17 38 12 60 9V45L38 48 32 52 26 48 4 45Z',ice)+path('M30 17H34V48H30Z',steel);
const flag=path('M13 51V5H18V8L34 5 54 10 48 20 54 31 34 26 18 30V51Z',gold);
const scan=dot(28,23,18,steel)+dot(28,23,12,cyan)+path('M38 38L45 31 60 47 52 54Z',ice);
const chip=path('M6 13H58V45H6Z',steel)+path('M16 7H48V51H16Z',dark)+block(32,25,12,5,cyan);
const flask=path('M22 5H42V11H38V22L55 46 50 51H14L9 46 26 22V11H22Z',ice)
 +path('M23 31H41L51 46H13Z',violet)+dot(28,38,3,ice);
const stack=block(32,38,24,5)+block(32,26,24,5,cyan)+block(32,14,24,5);
const pics:Record<string,string>={
 generator:pad+block(32,21,18,17)+bolt,
 supply:pad+block(21,26,13,12)+block(42,19,12,16,cyan)+block(38,37,11,7),
 storage:pad+block(32,25,22,15,gold)+path('M15 31L25 34V42L15 39ZM39 34L49 31V39L39 42Z',dark),
 factory:pad+block(41,8,6,23,gold)+block(24,13,6,20,gold)+block(31,24,23,16)+path('M13 31L26 35V46L13 42Z',dark)+path('M37 35L50 31V36L37 40Z',cyan),
 airfactory:pad+block(32,32,22,7,steel)+'<g transform="translate(8 -1) scale(.76)">'+wing+'</g>',
 radar:pad+block(32,33,11,7)+path('M27 36L30 17H36L38 36Z',steel)+path('M7 10Q15 48 51 27Z')+path('M28 20L42 6 34 23Z',cyan)+dot(43,7,4,gold),
 outpost:pad+block(32,27,18,13)+block(32,22,11,5,cyan)+'<g transform="translate(16 0) scale(.52)">'+flag+'</g>',
 research:flask,recovery:pad+block(32,24,22,16)+cross,electronics:chip,
 gate:pad+block(14,19,8,22)+block(49,10,8,23)+path('M11 16L51 5V14L11 26Z',gold),
 wall:pad+block(47,17,11,17)+block(32,22,11,17)+block(17,27,11,17)+path('M7 32L16 35V41L7 38Z',gold),
 turret:pad+block(32,30,14,10,steel)+gun,
 worker:tank+block(24,20,12,9,gold)+path('M33 24L44 6 58 20 52 28 45 15 38 29Z',gold),
 light:tank+block(32,21,12,7)+path('M33 21L49 12 54 17 36 27Z',ice),
 heavy:tank+gun+path('M21 23L9 17V26L21 32Z',gold),
 commander:tank+path('M12 8L23 17 32 4 41 17 52 8 46 29H18Z',gold),
 scout:tank+path('M12 22L32 5 52 22 32 15Z',cyan)+dot(32,26,6,gold),
 walker:path('M4 46L9 26 30 19 56 24 61 44 53 44 47 32 40 31 46 50H37L31 34 25 50H16L22 31 15 33 11 46Z',steel)+gun,
 artillery:tank+path('M22 26L47 2 58 9 34 34Z')+path('M42 7L48 2 58 9 52 15Z',gold),
 aircraft:wing,drone:dot(12,18,10,steel)+dot(52,18,10,steel)+block(32,24,19,8)+cross,
 machine:wheel+block(32,21,15,13)+path('M20 24L32 28 44 24V31L32 36 20 31Z',cyan),
 organic:path('M29 51Q-1 24 11 6L28 23 47 4Q62 29 29 51Z',lime)+path('M30 48L46 13 32 31 16 20Z','#418474'),
 crystal:jewel,hold:pad+path('M14 6H25V38H14ZM39 6H50V38H39Z',gold),
 aggressive:goal,defensive:shield,passive:shield+path('M10 11L16 5 54 43 48 49Z',red),
 escort:shield+path('M7 23H26V15L42 28 26 41V33H7Z',gold),
 military:goal,economy:stack,building:pad+block(32,22,17,15),support:cross,
 barrier:path('M5 46L19 18 28 29 39 10 59 46Z','#b09467')+path('M10 9L56 48 51 53 5 14Z','#ffb674'),
 mineral:path('M4 31L17 11 37 6 59 23 46 44 21 51Z','#67b7ff')+path('M17 11L30 25 59 23 37 6Z',ice)+path('M30 25L46 44 21 51Z',side),
 rare:jewel,energy:bolt,components:chip,population:dot(32,15,11,ice)+path('M10 50Q10 27 32 27Q54 27 54 50Z',steel),kills:goal,
 move:arrow,attack:goal,gather:stack,build:pad+block(32,22,17,15),repair:cross,ruin:pad+path('M9 40L32 4 55 40Z',gold)+path('M32 5V46L55 40Z',side),
 slot:path('M11 6H45L54 15V51H11Z',steel)+path('M20 6H41V20H20ZM19 31H46V51H19Z',ice),
 squad:flag,scanning:scan,retreat:shield,auto:wheel,custom:chip,stop:path('M13 9H51V47H13Z',red),
 rotate:path('M52 9V30H31L39 22A13 13 0 1 0 42 36H53A24 24 0 1 1 47 14Z',cyan),
 back:path('M28 5L4 26 28 46V34Q48 33 57 49Q57 20 28 18Z',ice),
 'すべて':book,'ユニット':tank,'施設':pad+block(32,22,17,15),'研究':flask,'発見':scan
};
export function commandArt(key:string){
 let body=pics[key];
 if(/^bars[1-5]$/.test(key)){
  const count=Number(key.slice(-1));
  body=Array.from({length:5},(_,i)=>path(`M${5+11*i} 48v-${10+i*8}h9V48Z`,i<count?(count===5?gold:cyan):side)).join('');
 }
 return `<svg class="command-art" viewBox="0 0 64 56" aria-hidden="true" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round">${body||wheel}</svg>`;
}
