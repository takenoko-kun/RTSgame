import * as T from 'three';

// Decoration has its own deterministic stream, independent of simulation and exploration.
export function stream(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export type Point=[number,number,number];
export type Ring=Point[];
export const tau=Math.PI*2;
export const shade=(hex:number,gain=1)=>new T.Color(hex).multiplyScalar(gain);
export const stoneMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
export const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
const penumbra=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});

// A single flat-shaded buffer per material, including all the small plants and chips.
export class Facets {
  private xyz:number[]=[];
  private rgb:number[]=[];
  tri(a:Point,b:Point,c:Point,tone:T.Color){
    this.xyz.push(...a,...b,...c);
    for(let i=0;i<3;i++)this.rgb.push(tone.r,tone.g,tone.b);
  }
  bridge(bottom:Ring,top:Ring,color:number,gain=1,contrast=.09){
    for(let i=0;i<top.length;i++){
      const j=(i+1)%top.length;
      const tint=shade(color,gain*(1+contrast*Math.sin(17.7*i+.2)));
      this.tri(bottom[i],top[i],bottom[j],tint);
      this.tri(top[i],top[j],bottom[j],tint);
    }
  }
  cap(r:Ring,c:Point,color:number,contrast=.06){
    for(let i=0;i<r.length;i++)this.tri(c,r[(i+1)%r.length],r[i],shade(color,1+contrast*Math.cos(7.5*i)));
  }
  // Branch or fallen log, with cross-sections perpendicular to the stem.
  stem(a:Point,b:Point,ra:number,rb:number,bark:number,end=bark){
    const start=new T.Vector3(...a),stop=new T.Vector3(...b);
    const axis=stop.clone().sub(start).normalize();
    const u=new T.Vector3(Math.abs(axis.x)<.9?1:0,0,Math.abs(axis.x)<.9?0:1).cross(axis).normalize();
    const v=axis.clone().cross(u);
    const circle=(p:T.Vector3,r:number)=>Array.from({length:7},(_,i)=>
      p.clone().addScaledVector(u,Math.cos(tau*i/7)*r).addScaledVector(v,-Math.sin(tau*i/7)*r).toArray() as Point);
    const bottom=circle(start,ra),top=circle(stop,rb);
    this.bridge(bottom,top,bark);
    this.cap(top,b,end);
  }
  tuft(x:number,y:number,z:number,h:number,color:number,rand:()=>number,n=7){
    const phase=rand()*tau;
    for(let i=0;i<n;i++){
      const a=phase+tau*i/n,c=Math.cos(a),s=Math.sin(a),w=h*(.08+.08*rand());
      const l=h*(.42+.58*rand()),d=h*(.25+rand()*.59);
      const px=x+c*h*.18,pz=z+s*h*.18;
      this.tri([px-s*w,y,pz+c*w],[px+s*w,y,pz-c*w],[px+c*d,y+l,pz+s*d],shade(color,.64+.6*rand()));
    }
  }
  mesh(material:T.Material=stoneMaterial){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    if(material!==luminous)g.computeVertexNormals();
    g.computeBoundingSphere();
    const m=new T.Mesh(g,material);
    m.castShadow=m.receiveShadow=material===stoneMaterial;
    return m;
  }
}
export function ring(x:number,y:number,z:number,rx:number,rz:number,n:number,phase=0,power=1):Ring{
  const f=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),power);
  return Array.from({length:n},(_,i)=>{
    const a=tau*i/n+phase;
    return [x+rx*f(Math.cos(a)),y,z+rz*f(Math.sin(a))];
  });
}

// Soft, uneven soil fringe. Alpha falls to zero beyond the silhouette, even with shadows off.
export function contact(rx:number,rz:number,power=.62,soil=0x473c27){
  const g=new T.BufferGeometry(),xyz:number[]=[],rgba:number[]=[],indices:number[]=[];
  const n=48;
  for(const [k,alpha] of [[0,.8],[.86,.77],[1,.6],[1.085,.36],[1.21,.11],[1.35,0]]){
    const offset=xyz.length/3,tint=shade(k>1?soil:0x262917);
    ring(0,.013,0,rx,rz,n,0,power).forEach(([x,y,z],i)=>{
      const r=k*(1+.034*Math.sin(i*1.31)+.027*Math.sin(i*3.14/3));
      xyz.push(x*r,y,z*r);rgba.push(tint.r,tint.g,tint.b,alpha);
      if(offset){
        const a=offset+i,b=offset+(i+1)%n;
        indices.push(a-n,a,b,b,b-n,a-n);
      }
    });
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  return new T.Mesh(g,penumbra);
}
