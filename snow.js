'use strict';
/* ============ SNOW: a real layer on top of the ground that gets pressed down ============ */
const SNOW=(function(){
  const X0=-68,Z0=40,NX=408,NZ=516,C=.333,CH=24,DEPTH=.6;
  const N=(NX+1)*(NZ+1);
  const base=new Float32Array(N),depth=new Float32Array(N),press=new Float32Array(N);
  const idx=(i,j)=>i*(NZ+1)+j;
  /* height of the ground MESH (not the smooth function), so the ground never pokes through */
  function meshH(x,z){
    const st=2,ox=BOUNDS.x0-8,oz=BOUNDS.z0-8,x0=ox+Math.floor((x-ox)/st)*st,z0=oz+Math.floor((z-oz)/st)*st,fx=(x-x0)/st,fz=(z-z0)/st;
    const a=terrainH(x0,z0),b=terrainH(x0+st,z0),c=terrainH(x0,z0+st),d=terrainH(x0+st,z0+st);
    return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);
  }
  for(let i=0;i<=NX;i++)for(let j=0;j<=NZ;j++){
    const x=X0+i*C,z=Z0+j*C,k=idx(i,j);
    base[k]=meshH(x,z);
    let d=clamp((snowAmount(x,z)-.3)/.45,0,1)*DEPTH*(.85+vnoise(x*.5,z*.5)*.35);
    if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+.5)d=0;
    depth[k]=d;
  }
  const material=new THREE.MeshLambertMaterial({vertexColors:true,map:TEX.ground,flatShading:true});
  const chunks=new Map(),dirty=new Set(),touched=new Set();
  const key=(a,b)=>a*100+b;
  function paint(c){
    const p=c.geo.attributes.position,col=c.geo.attributes.color;let v=0;
    for(let i=c.i0;i<=c.i1;i++)for(let j=c.j0;j<=c.j1;j++,v++){
      const k=idx(i,j),d=depth[k],q=press[k];
      p.setY(v,d>.02?base[k]+.04+d*(1-q):base[k]-.2);
      const s=clamp(q,0,1),r=q<0?-q*.5:0;
      col.setXYZ(v,lerp(.84,.36,s)+r,lerp(.89,.47,s)+r,lerp(.97,.72,s)+r*.3);
    }
    p.needsUpdate=true;col.needsUpdate=true;
  }
  for(let a=0;a*CH<NX;a++)for(let b=0;b*CH<NZ;b++){
    const c={i0:a*CH,i1:Math.min(NX,(a+1)*CH),j0:b*CH,j1:Math.min(NZ,(b+1)*CH)};
    let any=false;const pos=[],uv=[],ind=[],w=c.j1-c.j0+1;
    for(let i=c.i0;i<=c.i1;i++)for(let j=c.j0;j<=c.j1;j++){const x=X0+i*C,z=Z0+j*C;pos.push(x,0,z);uv.push(x/8,z/8);if(depth[idx(i,j)]>.02)any=true;}
    if(!any)continue;
    for(let i=0;i<c.i1-c.i0;i++)for(let j=0;j<c.j1-c.j0;j++){const v=i*w+j;ind.push(v,v+1,v+w,v+w,v+1,v+w+1);}
    const g=c.geo=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(ind);paint(c);g.computeBoundingSphere();g.boundingSphere.radius+=1;
    const m=new THREE.Mesh(g,material);m.receiveShadow=true;scene.add(m);
    chunks.set(key(a,b),c);
  }
  /* push the snow down in a circle, with a small raised rim around it */
  function stamp(x,z,r,amount=.85){
    const R=r*1.4;
    const a0=Math.max(0,Math.ceil((x-R-X0)/C)),a1=Math.min(NX,Math.floor((x+R-X0)/C));
    const b0=Math.max(0,Math.ceil((z-R-Z0)/C)),b1=Math.min(NZ,Math.floor((z+R-Z0)/C));
    let changed=false;
    for(let i=a0;i<=a1;i++)for(let j=b0;j<=b1;j++){
      const k=idx(i,j);if(depth[k]<=.02)continue;
      const d=Math.hypot(X0+i*C-x,Z0+j*C-z)/r;
      let q=press[k];
      if(d<1){const t=amount*(d<.55?1:1-(d-.55)/.45*.7);if(t>q){q=t;}}
      else if(d<1.4&&q<=0&&q>-.22)q=-.22*amount;
      if(q===press[k])continue;
      press[k]=q;changed=true;
      // shared edge vertices belong to two chunks
      for(const ca of [Math.floor(i/CH),Math.floor((i-1)/CH)])for(const cb of [Math.floor(j/CH),Math.floor((j-1)/CH)]){
        const ck=key(ca,cb);if(chunks.has(ck)){dirty.add(ck);touched.add(ck);}
      }
    }
    return changed;
  }
  let refill=0;
  function update(dt){
    refill+=dt;
    if(refill>.7){ // fresh snowfall slowly fills the tracks back in
      const s=refill/55;refill=0;
      for(const ck of touched){
        const c=chunks.get(ck);let left=false;
        for(let i=c.i0;i<=c.i1;i++)for(let j=c.j0;j<=c.j1;j++){
          const k=idx(i,j);if(!press[k])continue;
          // edge vertices are shared: refill them from one chunk only
          if((i===c.i0&&i>0)||(j===c.j0&&j>0)){left=true;continue;}
          press[k]=press[k]>0?Math.max(0,press[k]-s):Math.min(0,press[k]+s);if(press[k])left=true;
        }
        dirty.add(ck);if(!left)touched.delete(ck);
      }
    }
    for(const ck of dirty)paint(chunks.get(ck));
    dirty.clear();
  }
  function at(x,z){
    const i=Math.round((x-X0)/C),j=Math.round((z-Z0)/C);
    if(i<0||j<0||i>NX||j>NZ)return{depth:0,press:0};
    return{depth:depth[idx(i,j)],press:press[idx(i,j)]};
  }
  return{stamp,update,at};
})();
/* carve a continuous track between two points */
function snowTrail(from,to,r,amount){
  const len=Math.hypot(to.x-from.x,to.z-from.z),n=Math.max(1,Math.ceil(len/(r*.4)));
  for(let i=1;i<=n;i++){const k=i/n;SNOW.stamp(lerp(from.x,to.x,k),lerp(from.z,to.z,k),r,amount);}
}
function snowBlast(p,r){if(Math.abs(p.y-terrainH(p.x,p.z))<3&&SNOW.stamp(p.x,p.z,r,.95))burst(new THREE.Vector3(p.x,p.y+.4,p.z),0xeef4ff,30,11,.25,.7);}
