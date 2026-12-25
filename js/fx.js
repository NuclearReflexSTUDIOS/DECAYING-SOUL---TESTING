'use strict';
/* ============ FX: particles, slash arcs, tracers, decals, shake, hitstop ============ */
const FX={shake:0,stop:0,glitch:0,hurt:0,slow:0,flash:0,punch:0,kick:new THREE.Vector3(),mark:0,heal:0};
function camKick(yaw,power){FX.kick.x-=Math.sin(yaw)*power;FX.kick.z-=Math.cos(yaw)*power;}
/* solid chunks that tumble and bounce */
const chunks=[];
const chunkGeo=boxGeo(1,1,1);
function gibs(p,color,n,speed,dir){
  for(let i=0;i<n;i++){
    const m=mesh(chunkGeo,mat(color,TEX.vine,{emissive:0x222222}),p.x+rnd(-.4,.4),p.y+rnd(.4,1.6),p.z+rnd(-.4,.4));
    const a=rnd(0,TAU),u=rnd(.3,1)*speed;m.scale.set(rnd(.15,.45),rnd(.15,.4),rnd(.15,.4));
    chunks.push({m,vx:Math.cos(a)*u+(dir?dir.x*speed:0),vy:rnd(5,14),vz:Math.sin(a)*u+(dir?dir.z*speed:0),sx:rnd(-12,12),sz:rnd(-12,12),life:rnd(1.6,2.6)});
  }
  while(chunks.length>70)scene.remove(chunks.shift().m);
}
/* bytes: money that pops out of enemies and flies to you */
const orbs=[];
const orbGeo=new THREE.OctahedronGeometry(.22),orbMat=glow(0xffd23f);
function dropBytes(p,total){
  const n=Math.min(8,Math.ceil(total/5));
  for(let i=0;i<n;i++){const m=new THREE.Mesh(orbGeo,orbMat);m.position.set(p.x,p.y+1,p.z);scene.add(m);
    orbs.push({m,v:new THREE.Vector3(rnd(-7,7),rnd(6,12),rnd(-7,7)),t:0,val:Math.floor(total/n)+(i<total%n?1:0)});}
}
function updateLoot(dt){
  for(let i=chunks.length-1;i>=0;i--){
    const c=chunks[i],p=c.m.position;c.life-=dt;c.vy-=35*dt;p.x+=c.vx*dt;p.y+=c.vy*dt;p.z+=c.vz*dt;
    c.m.rotation.x+=c.sx*dt;c.m.rotation.z+=c.sz*dt;
    const g=groundH(p.x,p.z);if(g>-50&&p.y<g+.15){p.y=g+.15;c.vy*=-.4;c.vx*=.65;c.vz*=.65;c.sx*=.6;c.sz*=.6;}
    if(c.life<.3)c.m.scale.multiplyScalar(Math.exp(-8*dt));
    if(c.life<=0){scene.remove(c.m);chunks.splice(i,1);}
  }
  const target=P.pos.clone().setY(P.pos.y+1.1);
  for(let i=orbs.length-1;i>=0;i--){
    const o=orbs[i],p=o.m.position;o.t+=dt;o.m.rotation.y+=dt*9;
    if(o.t<.35){o.v.y-=30*dt;p.addScaledVector(o.v,dt);}
    else{const d=target.clone().sub(p),len=d.length();
      if(len<.8||o.t>4){P.bytes+=o.val;scene.remove(o.m);orbs.splice(i,1);sfx('coin');continue;}
      p.addScaledVector(d.divideScalar(len),Math.min(len,(14+o.t*40)*dt));}
  }
}
const PN=900;
const pMesh=new THREE.InstancedMesh(boxGeo(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff}),PN);
pMesh.frustumCulled=false;scene.add(pMesh);
const parts=[];let pi=0;
const _o=new THREE.Object3D(),_c=new THREE.Color();
for(let i=0;i<PN;i++){parts.push({life:0});_o.scale.setScalar(0);_o.updateMatrix();pMesh.setMatrixAt(i,_o.matrix);pMesh.setColorAt(i,_c.set(0xffffff));}
function spawn(x,y,z,vx,vy,vz,color,size,life,grav=30,bounce=true){
  const i=pi;pi=(pi+1)%PN;
  Object.assign(parts[i],{x,y,z,vx,vy,vz,size,life,max:life,grav,bounce});
  pMesh.setColorAt(i,_c.set(color));pMesh.instanceColor.needsUpdate=true;
}
function burst(p,color,n,speed,size=.2,life=.5,dir){
  for(let i=0;i<n;i++){
    const a=rnd(0,TAU),u=rnd(.3,1)*speed;
    spawn(p.x,p.y,p.z,Math.cos(a)*u+(dir?dir.x*speed*.8:0),rnd(.1,1)*speed*.7,Math.sin(a)*u+(dir?dir.z*speed*.8:0),color,size*rnd(.5,1.4),life*rnd(.6,1.3));
  }
}
const fades=[];   // meshes that fade out and get removed
function fade(m,life,grow=0){fades.push({m,life,max:life,grow,base:m.material.opacity});return m;}
function ringFx(x,y,z,color,r,life=.35){
  const m=mesh(new THREE.RingGeometry(.82,1,28),glow(color,{transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}),x,y,z);
  m.rotation.x=-Math.PI/2;m.scale.setScalar(.5);fade(m,life,r);
}
/* crescent slash: radius, sweep, starting angle (all flat on the ground plane) */
function arcFx(pos,yaw,from,to,radius,color,life=.18,y=1.2,thick=.55){
  const n=22,v=[],idx=[];
  for(let i=0;i<=n;i++){
    const k=i/n,a=yaw+from+(to-from)*k,w=Math.sin(k*Math.PI*.9+.1)*thick;
    v.push(Math.sin(a)*radius,0,Math.cos(a)*radius,Math.sin(a)*radius*(1-w),0,Math.cos(a)*radius*(1-w));
    if(i<n){const b=i*2;idx.push(b,b+1,b+2,b+2,b+1,b+3);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);
  const m=new THREE.Mesh(g,glow(color,{transparent:true,opacity:.92,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(pos.x,pos.y+y,pos.z);scene.add(m);fade(m,life);
}
function lineFx(a,b,color,w=.08,life=.09){
  const len=a.distanceTo(b);if(len<.01)return;
  const m=new THREE.Mesh(boxGeo(w,w,len),glow(color,{transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b);scene.add(m);fade(m,life);
}
const decals=[];
function clearLoot(){for(const c of chunks)scene.remove(c.m);chunks.length=0;for(const o of orbs){P.bytes+=o.val;scene.remove(o.m);}orbs.length=0;}
const decalGeo=new THREE.CircleGeometry(1,7);
function decal(x,z,color,size){
  const y=groundH(x,z);if(y<-50)return;
  const m=mesh(decalGeo,mat(color,null,{polygonOffset:true,polygonOffsetFactor:-2,transparent:true,opacity:.85,depthWrite:false}),x,y+.03+Math.random()*.02,z);
  m.rotation.set(-Math.PI/2,0,rnd(0,TAU));m.scale.set(size,size*rnd(.5,1.2),1);m.castShadow=false;
  decals.push(m);if(decals.length>140)scene.remove(decals.shift());
}
function shake(v){FX.shake=Math.max(FX.shake,v);}
function hitstop(t){FX.stop=Math.max(FX.stop,t);}
function updateFx(dt){
  updateLoot(dt);
  for(let i=0;i<PN;i++){
    const p=parts[i];if(p.life<=0)continue;
    p.life-=dt;p.vy-=p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    const g=groundH(p.x,p.z);
    if(p.bounce&&g>-50&&p.y<g+.06){p.y=g+.06;p.vy*=-.35;p.vx*=.6;p.vz*=.6;}
    _o.position.set(p.x,p.y,p.z);_o.scale.setScalar(p.life>0?p.size*Math.min(1,p.life/p.max*2):0);_o.rotation.set(p.life*9,p.life*7,0);_o.updateMatrix();pMesh.setMatrixAt(i,_o.matrix);
  }
  pMesh.instanceMatrix.needsUpdate=true;
  for(let i=fades.length-1;i>=0;i--){
    const f=fades[i];f.life-=dt;const k=Math.max(0,f.life/f.max);
    f.m.material.opacity=f.base*k;
    if(f.grow)f.m.scale.setScalar(.5+(f.grow-.5)*ease(1-k));
    if(f.life<=0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();fades.splice(i,1);}
  }
}
/* snow that falls around the player in the snowy part */
const SN=1400,snowPos=new Float32Array(SN*3);
for(let i=0;i<SN;i++){snowPos[i*3]=rnd(-40,40);snowPos[i*3+1]=rnd(0,26);snowPos[i*3+2]=rnd(-40,40);}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
const snowMat=new THREE.PointsMaterial({color:0xffffff,size:.2,transparent:true,opacity:0});
const snow=new THREE.Points(snowGeo,snowMat);snow.frustumCulled=false;scene.add(snow);
function updateSnow(dt,t,center,amount){
  snowMat.opacity=lerp(snowMat.opacity,amount,damp(2,dt));
  snow.visible=snowMat.opacity>.02;if(!snow.visible)return;
  for(let i=0;i<SN;i++){
    snowPos[i*3]+=(Math.sin(t+i)*.8+2.5)*dt;snowPos[i*3+1]-=(3+(i%5)*.6)*dt;
    if(snowPos[i*3+1]<0){snowPos[i*3+1]=rnd(20,26);snowPos[i*3]=rnd(-40,40);}
    if(snowPos[i*3]>40)snowPos[i*3]-=80;
  }
  snow.position.set(center.x,0,center.z);snowGeo.attributes.position.needsUpdate=true;
}
