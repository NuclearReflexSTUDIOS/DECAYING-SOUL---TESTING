'use strict';
/* ============ HAZARDS: every telegraphed attack. Warn first, then hit ============ */
const hazards=[];
const warnMat=(color,op)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,fog:false});
function flatMesh(geo,material,x,z,y=.09){const m=new THREE.Mesh(geo,material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=3;scene.add(m);return m;}
function drop(m){scene.remove(m);m.traverse(o=>{if(o.geometry&&!o.userData.shared)o.geometry.dispose();if(o.material&&o.material.transparent)o.material.dispose();});}
function clearHazards(){clearBullets();for(const h of hazards)for(const m of h.meshes)drop(m);hazards.length=0;}
/* a circle that fills up, then erupts */
function warnCircle(x,z,r,delay,dmg,color=0xff2a5f,boom){
  const y=Math.max(0,groundH(x,z));
  const edge=flatMesh(new THREE.RingGeometry(r*.92,r,28),warnMat(color,.9),x,z,y+.1),fill=flatMesh(new THREE.CircleGeometry(r,28),warnMat(color,.32),x,z,y+.08);
  fill.scale.setScalar(.05);
  hazards.push({meshes:[edge,fill],t:0,step(dt){
    this.t+=dt;fill.scale.setScalar(clamp(this.t/delay,.05,1));
    if(this.t<delay)return false;
    if(Math.hypot(P.pos.x-x,P.pos.z-z)<r+.3&&P.pos.y<y+3)hurtPlayer(dmg,new THREE.Vector3(x,y,z));
    boom&&boom(x,y,z,r);return true;
  }});
}
/* a lane from (x,z) along angle a */
function warnLine(x,z,a,len,w,delay,dmg,color=0xff2a5f,boom){
  const cx=x+Math.sin(a)*len/2,cz=z+Math.cos(a)*len/2,g=new THREE.Group();g.position.set(cx,.1,cz);g.rotation.y=a;scene.add(g);
  const plane=(w_,l,op)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w_,l),warnMat(color,op));m.rotation.x=-Math.PI/2;g.add(m);return m;};
  plane(w,len,.2);const fill=plane(w,len,.35);fill.position.y=.02;fill.scale.x=.05;
  for(const s of [-1,1])plane(.18,len,.9).position.set(s*w/2,.03,0);
  hazards.push({meshes:[g],t:0,step(dt){
    this.t+=dt;fill.scale.x=clamp(this.t/delay,.05,1);
    if(this.t<delay)return false;
    const dx=P.pos.x-x,dz=P.pos.z-z,along=dx*Math.sin(a)+dz*Math.cos(a),side=dx*Math.cos(a)-dz*Math.sin(a);
    if(along>-1&&along<len&&Math.abs(side)<w/2+.3&&P.pos.y<3)hurtPlayer(dmg,new THREE.Vector3(P.pos.x-Math.cos(a)*side,0,P.pos.z+Math.sin(a)*side));
    boom&&boom(x,z,a,len,w);return true;
  }});
}
/* an expanding wave along the ground: jump over it (or dash through) */
function shockRing(x,z,speed,max,dmg,color=0xff2a5f){
  const m=flatMesh(new THREE.TorusGeometry(1,.06,4,48),warnMat(color,.95),x,z,.25);
  const skirt=flatMesh(new THREE.RingGeometry(.86,1,48),warnMat(color,.35),x,z,.12);
  let r=1,hit=false;
  hazards.push({meshes:[m,skirt],step(dt){
    r+=speed*dt;m.scale.set(r,r,4);skirt.scale.setScalar(r);
    const d=Math.hypot(P.pos.x-x,P.pos.z-z);
    if(!hit&&Math.abs(d-r)<.85&&P.pos.y<.9&&P.dashT<=0){hit=true;hurtPlayer(dmg,new THREE.Vector3(x,0,z));}
    m.material.opacity=Math.min(.95,(max-r)/5);
    return r>=max;
  }});
}
/* anything that moves on its own and hurts on touch (cars, rolling things) */
function runner(obj,vx,vz,life,dmg,hw,hd){
  scene.add(obj);
  hazards.push({meshes:[obj],step(dt){
    obj.position.x+=vx*dt;obj.position.z+=vz*dt;life-=dt;
    if(Math.abs(P.pos.x-obj.position.x)<hw&&Math.abs(P.pos.z-obj.position.z)<hd&&P.pos.y<2.2)hurtPlayer(dmg,obj.position);
    return life<=0;
  }});
}
function later(delay,fn){hazards.push({meshes:[],t:0,step(dt){if((this.t+=dt)<delay)return false;fn();return true;}});}
function lasting(time,fn,meshes=[]){hazards.push({meshes,t:0,step(dt){this.t+=dt;fn(dt,this.t);return this.t>=time;}});}
function updateHazards(dt){
  for(let i=0;i<hazards.length;i++){
    const h=hazards[i];
    if(h.step(dt)){const k=hazards.indexOf(h);if(k<0)continue;hazards.splice(k,1);for(const m of h.meshes)drop(m);i--;}
    if(P.dead)break;
  }
}
