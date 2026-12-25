import * as T from 'three';
import type {Deposit} from '../core/economy';
import {Facets,contact,luminous,ring,shade,stream,tau,type Point,type Ring} from './nature-geometry';

export const landmarks=[
  {kind:'ridge',name:'苔むした岩壁',x:0,z:-13,halfX:7,halfZ:2},
  {kind:'mesa',name:'赤砂岩の崖',x:15,z:4,halfX:3,halfZ:5},
  {kind:'grove',name:'針葉樹の森',x:-16,z:5,halfX:3,halfZ:4}
] as const;
type Landmark=typeof landmarks[number];
export const depositStyles={
  mineral:{label:'鉱物',color:'#72c9ff'},
  energy:{label:'エネルギー',color:'#51f3d2'},
  rare:{label:'希少鉱石',color:'#dfa0ff'}
} as const;

type Strata={foot:number;wall:number;edge:number;top:number};
const basalt={foot:0x26323b,wall:0x50606a,edge:0x78888b,top:0x929b94};
const moss={...basalt,edge:0x546b41,top:0x89a550};
const sandstone={foot:0x623929,wall:0xa85832,edge:0xe18c4b,top:0xe9ac65};
const soil={foot:0x362d24,wall:0x544331,edge:0x465938,top:0x5a733e};

class Outcrop extends Facets {
  constructor(readonly rand:()=>number){super();}
  // One fractured outline carried through all beds. A slanted cap breaks the flat horizon.
  rock(x:number,z:number,rx:number,rz:number,h:number,p:Strata,base=0,banded=false){
    const rand=this.rand,phase=rand()*.83,lean=(rand()-.5)*.35,slope=(rand()-.5)*.34;
    const contour=ring(0,0,0,rx,rz,7+Math.floor(rand()*3),phase,.69);
    for(const v of contour){const k=.86+.16*rand();v[0]*=k;v[2]*=k;}
    const bed=(f:number,r:number):Ring=>contour.map(([u,,v])=>
      [x+u*r+lean*f*rx,base+f*h*(1+slope*u/rx+.05*v/rz),z+v*r]);
    let last=bed(0,1);
    const layer=(f:number,r:number,col:number,k:number)=>{
      const next=bed(f,r);this.bridge(last,next,col,k,.19);last=next;
    };
    layer(.22,.94,p.foot,.94);
    if(banded){
      layer(.45,.83,p.wall,.84);layer(.51,.84,p.edge,.78);
      layer(.58,.77,p.wall,.7);layer(.62,.81,p.foot,.97);
    }
    layer(.84,.78,p.wall,.98);
    layer(.92,.77,p.edge,.89);
    layer(1,.64,p.top,.86);
    const crown:Point=[x+lean*rx,base+h*1.035,z];
    this.cap(last,crown,p.top,.105);
    if(h>1&&rx>.7){
      // A tapered fissure follows two facets from the rim into the cap.
      const fissure=shade(p.foot,.81);
      const start=Math.floor(last.length*rand());
      const between=(a:Point,b:Point,t:number):Point=>[
        a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.009,a[2]+(b[2]-a[2])*t];
      const edge=last[start],next=last[(start+1)%last.length],far=last[(start+2)%last.length];
      const a=between(edge,next,.67),m=between(next,crown,.55),end=between(far,crown,.73);
      this.tri(a,between(edge,next,.77),m,fissure);
      this.tri(m,between(next,crown,.63),end,fissure);
      if(p===moss){
        for(const f of [.06,.27,.65]){
          const [u,y,v]=between(edge,next,f);
          this.tuft(u,y-.035,v,.22+.32*rand(),0xb4bf57,rand);
          this.stem([u,y,v],[x+1.35*(u-x),y-h*.38,z+1.35*(v-z)],.087,.04,0x5e7b39);
        }
      }
    }
  }
  pine(x:number,z:number,h:number,w:number,offset:number,palette:number[]){
    const rand=this.rand;
    this.stem([x,offset,z],[x,offset+h*.9,z],.14,.065,0x6d4228);
    for(let k=0;k<4;k++){
      const y=offset+h*(.18+.155*k),r=w*(1-.147*k),n=18;
      const skirt=ring(x,y,z,r,r,n,k*.56+rand());
      for(const [i,p] of skirt.entries()){
        const s=rand()*.2+(i%2?.63:.98);
        p[0]=x+(p[0]-x)*s;p[2]=z+(p[2]-z)*s;
        p[1]+=(rand()-.45)*h*.063+(i%2?.051:-.016)*h;
      }
      const mid=skirt.map(([a,b,c]):Point=>[x+.63*(a-x),b+.13*h,z+.63*(c-z)]);
      this.cap(skirt,[x,y+.04*h,z],0x162f29);
      this.bridge(skirt,mid,palette[k],.81,.2);
      this.cap(mid,[x+.06,y+h*.36,z-.04],palette[k],.2);
    }
  }
  perimeter(rx:number,rz:number,dry:boolean){
    const rand=this.rand;
    const path=ring(0,0,0,rx,rz,76,0,.42);
    for(const [u,,v] of path){
      const scale=.82+.19*rand(),x=u*scale,z=v*scale,s=.08+rand()**2*.47;
      if(rand()<.52)this.rock(x,z,s,s*.91,s*(.45+rand()),dry?sandstone:basalt);
      const h=.17+rand()*.38;
      this.tuft(u*.98,0,v*.98,h,dry?0xd7b15e:rand()>.45?0x88ae45:0x537839,rand);
    }
  }
}

export function makeLandmark(o:Landmark){
  const g=new T.Group(),rand=stream(701+o.x*51),b=new Outcrop(rand);
  g.name=o.name;g.position.set(o.x,0,o.z);
  g.add(contact(o.halfX,o.halfZ,.43,o.kind==='mesa'?0xa16434:0x535025));
  if(o.kind==='grove'){
    b.rock(0,0,3.1,4.1,.54,soil);
    const trees=[
      [-1.75,-2.6,3.5,1.14],[.06,-2.44,4.7,1.24],[1.93,-2.9,3.08,.9],
      [-1.98,-.65,3.98,1.16],[1.56,-.67,4.17,1.29],[-.23,.08,5.1,1.48],
      [-1.61,1.45,3.47,1.21],[1.45,1.51,3.75,1.14],[-.04,2.08,2.94,.92],
      [-2.13,2.94,1.87,.71],[1.85,3.1,2.12,.81]
    ];
    const needles=[[0x173e36,0x205b48,0x347556,0x5e9a63],[0x143e3c,0x21534d,0x2f7163,0x599272],[0x254736,0x346739,0x50823c,0x82aa52]];
    trees.forEach(([x,z,h,w],i)=>{
      b.rock(x,z,w,w*.97,.47+rand()*.26,i%3===0?moss:soil);
      b.pine(x,z,h,w,.4,needles[i%3]);
    });
    b.stem([-1.46,.4,2.72],[.83,.33,3.72],.24,.21,0x724527,0xe4b678);
    b.stem([.77,.42,3.05],[.81,.81,3.09],.27,.24,0x61391f,0xe6b57b);
  }else if(o.kind==='ridge'){
    for(let i=0;i<8;i++){
      const x=[-5.93,-4.78,-3.01,-1.36,.65,2.6,4.21,5.91][i];
      const h=[1.19,2.27,3.07,1.96,3.18,2.75,1.85,1.35][i];
      const w=[1.09,.78,1.59,1.01,1.56,1.05,1.15,1.12][i];
      b.rock(x,-.43+(rand()-.5)*.33,w,1.53,h,i===0||i===3||i===6?basalt:moss);
      b.rock(x+(rand()-.5)*.47,.86,1.21,1.14,h*(.24+.44*rand()),i%3===2?moss:basalt);
      if(i===1||i===5)b.rock(x+.36,1.42,.68,.54,.84,basalt);
      b.tuft(x,.98*h,-.51,.36,0x97b349,rand,10);
    }
    for(const [x,z] of [[-5.5,1.32],[-2.2,-1.66],[3,1.32],[5.75,.95]]){
      for(let i=0;i<6;i++)b.tuft(x+rand()-.5,.21,z+rand()*.62-.31,.48+rand()*.47,0x688d38,rand);
    }
  }else{
    for(const [x,z,w,d,h] of [[-1.48,-3.4,1.5,1.55,1.8],[.92,-3.15,1.99,1.76,2.32],
      [-.81,-1.24,1.88,1.74,3.84],[1.49,-.69,1.54,2.12,2.55],[-2.23,.6,.74,1.67,1.13],
      [-.54,1.68,1.55,1.89,2.98],[1.65,2.34,1.26,2.18,1.72],[-1.32,3.61,1.47,1.34,1.41],[.36,3.98,1.1,1.02,.81]])
      b.rock(x,z,w,d,h,sandstone,0,true);
    for(let i=0;i<10;i++)b.rock((i%2?-1:1)*(2.29+rand()*.41),-4.3+i*.91,.43,.65,.42+.74*rand(),sandstone);
    for(const [x,z] of [[-2.3,2.7],[2.45,-2.06],[1,4.49],[-1.82,-4.3]]){
      b.tuft(x,.05,z,1.04,0x829453,rand,15);
      b.stem([x,0,z],[x+.08,1.47,z],.045,.027,0x835035);
      b.stem([x+.08,1.37,z],[x+.13,1.73,z],.1,.04,0xf3a03d);
    }
  }
  b.perimeter(o.halfX,o.halfZ,o.kind==='mesa');
  g.add(b.mesh());
  return g;
}

function mineral(b:Outcrop,light:Facets){
  // A blue ore seam with square cleavage, in contrast with the pointed amethysts.
  for(const [x,z,w,h,a] of [[-.81,-.36,.54,1.53,-.48],[.23,-.56,.71,1.94,.34],
    [1.03,.09,.42,1.12,.65],[.07,.57,.56,1.21,.47],[-.81,.53,.34,.83,.22]]){
    const cut=(f:number,k:number)=>ring(x+x*f*.17,h*f,z-.19*f,w*k,w*k,4,a+Math.PI/4);
    b.bridge(cut(0,1),cut(.76,1),0x305276);
    light.bridge(cut(.76,1),cut(.85,1),0x2da5f8,1,.26);
    light.bridge(cut(.85,1),cut(.96,.98),0x5abdff,.81,.32);
    light.bridge(cut(.96,.98),cut(1,.8),0xb8edff);
    light.cap(cut(1,.8),[x*1.17,h,z-.19],0x7acaff);
  }
}
function amethyst(light:Facets){
  for(const [x,z,r,h] of [[0,-.28,.58,3.06],[-.63,.04,.4,2.12],[.72,.06,.39,1.97],
    [-.22,.56,.42,1.53],[.61,.75,.26,1.04],[-.85,.48,.25,.85],[-.72,-.63,.26,1.42]]){
    const top=ring(x*1.48,h*.74,z*1.45,r,r,6,.37);
    light.bridge(ring(x*.78,0,z*.78,r*.7,r*.7,6,.37),top,0x9641d9,.87,.61);
    const tip:Point=[x*1.65,h,z*1.65];
    light.cap(top,tip,0xe7acff,.57);
    light.tri(top[1],tip,[top[1][0]-.1,h*.75,top[1][2]],shade(0xffecff));
  }
}
function spring(b:Outcrop,light:Facets){
  const rim=ring(0,.36,0,1.64,1.54,24);
  b.bridge(ring(0,0,0,1.66,1.61,24),rim,0x235754);
  const inset=ring(0,.38,0,1.26,1.19,24);
  light.bridge(rim,inset,0x128887,1,.23);
  light.cap(inset,[0,.4,0],0x16d5bc,.11);
  for(const r of [.57,1.07]){
    light.bridge(ring(0,.422,0,r,r,28),ring(0,.422,0,r+.069,r+.069,28),0xb1ffec);
  }
  const mid=ring(0,1.38,0,.56,.56,8);
  light.cap(mid,[0,2.13,0],0xa5ffed,.43);
  light.cap([...mid].reverse(),[0,.63,0],0x38ffd8,.41);
  for(let i=0;i<9;i++){
    const x=Math.cos(i*2.4),z=Math.sin(i*2.4),y=.53+i%4*.22;
    light.cap(ring(x,y,z,.079,.079,4),[x,y+.18,z],0xc5fff2);
  }
}

// Share the buffers and materials between every explored chunk and save reload.
const templates=new Map<string,T.Group>();
export function makeDeposit(kind:Deposit['kind']){
  const cached=templates.get(kind);
  if(cached)return cached.clone();
  const g=new T.Group(),b=new Outcrop(stream(926)),light=new Facets();
  g.name=depositStyles[kind].label;
  g.add(contact(1.75,1.64,1));
  if(kind==='energy')spring(b,light);
  else{
    b.rock(0,0,1.84,1.69,.52,basalt);
    if(kind==='mineral')mineral(b,light);else amethyst(light);
  }
  for(let i=0;i<18;i++){
    const a=tau*i/18,r=1.44+.12*b.rand(),s=.14+.23*b.rand();
    b.rock(Math.cos(a)*r,Math.sin(a)*r,s,s*.83,.15+.35*b.rand(),kind==='energy'?moss:basalt);
  }
  g.add(b.mesh(),light.mesh(luminous));
  templates.set(kind,g);
  return g.clone();
}

export function makeRuin(){
  const cached=templates.get('ruin');
  if(cached)return cached.clone();
  const g=new T.Group(),b=new Outcrop(stream(168)),gold=new Facets();
  g.name='古代遺跡';
  g.add(contact(2.9,2.72,1));
  const block=(x:number,z:number,y:number,w:number,d:number,h:number,col:number)=>{
    const a=ring(x,y,z,w*1.414,d*1.414,4,Math.PI/4);
    const r=ring(x,y+h,z,w*1.33,d*1.33,4,Math.PI/4);
    b.bridge(a,r,col);b.cap(r,[x,y+h,z],0xbdb292);
  };
  for(const [x,z,h] of [[-1.52,-1.55,2.87],[1.52,-1.55,2.87],[-2.05,.38,1.48],[2.06,.53,.87],[-1.22,1.91,.63],[1.36,1.91,1.23]]){
    block(x,z,0,.57,.57,.36,0x665e4b);
    block(x,z,.36,.39,.39,h,0x97866b);
    block(x,z,h+.33,.49,.49,.21,0x71654c);
    b.tuft(x+.36,.04,z+.32,.65,0x628346,b.rand);
  }
  block(0,-1.55,3.41,2.18,.53,.51,0x75674d);
  block(0,-1.55,3.07,.38,.58,1,0xafa78a);
  for(const r of [1.36,1.77]){
    gold.bridge(ring(0,.07,0,r,r,12),ring(0,.07,0,r+.082,r+.082,12),0xeabd52);
  }
  for(const z of [-.946,-2.154]){
    const glyph=(r:number)=>ring(0,z,3.59,r,r,4).map(([x,a,y]):Point=>[x,y,a]);
    gold.bridge(glyph(.171),glyph(.284),0xffcf5b);
  }
  g.add(b.mesh(),gold.mesh(luminous));
  templates.set('ruin',g);
  return g.clone();
}
