'use strict';
/* ============ BULLETS: boss projectiles. One instanced pool, so hundreds stay cheap ============ */
const BN=1200;
const bCore=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.34),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),BN);
const bGlow=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.72),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),BN);
for(const m of [bCore,bGlow]){m.frustumCulled=false;m.count=0;m.setColorAt(0,new THREE.Color(1,1,1));scene.add(m);}
const bullets=[],_bo=new THREE.Object3D(),_bc=new THREE.Color(),_bw=new THREE.Color(0xffffff);
/* x z a(angle) s(speed); optional: y turn acc max min life dmg size color wait (hang then aim) bounce boom */
function bullet(o){
  if(bullets.length>=BN)return;
  const b=Object.assign({y:1.15,a:0,s:12,turn:0,acc:0,max:40,min:0,life:6,dmg:9,size:1,color:0xff2a5f,t:0},o);bullets.push(b);return b;
}
const aimFrom=(x,z,lead=0,s=20)=>{const t=Math.hypot(P.pos.x-x,P.pos.z-z)/s;return Math.atan2(P.pos.x+P.vel.x*t*lead-x,P.pos.z+P.vel.z*t*lead-z);};
function ringShot(x,z,n,s,color,off=0,more={}){for(let i=0;i<n;i++)bullet(Object.assign({x,z,a:off+i/n*TAU,s,color},more));}
function fanShot(x,z,a,n,spread,s,color,more={}){for(let i=0;i<n;i++)bullet(Object.assign({x,z,a:a+(n>1?(i/(n-1)-.5)*spread:0),s,color},more));}
function clearBullets(){bullets.length=0;bCore.count=bGlow.count=0;}
/* melee cuts bullets out of the air */
function cutBullets(range,half=Math.PI,yaw=0){
  let n=0;
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i],dx=b.x-P.pos.x,dz=b.z-P.pos.z,d=Math.hypot(dx,dz);
    if(d>range||d>1&&Math.abs(wrapA(Math.atan2(dx,dz)-yaw))>half)continue;
    if(n++<10)spawn(b.x,b.y,b.z,rnd(-5,5),rnd(2,6),rnd(-5,5),0xffffff,.18,.25);
    bullets.splice(i,1);
  }
  if(n){sfx('ricochet',undefined,undefined,.7);FX.flash=Math.max(FX.flash,.15);}
}
function updateBullets(dt){
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];b.t+=dt;
    if(b.wait){                       // drifts to a stop, hangs, then snaps toward the player
      if(b.t<b.wait){b.s*=Math.exp(-3.5*dt);}
      else{b.a=aimFrom(b.x,b.z,.3,b.then||18)+(b.off||0);b.s=b.then||18;b.wait=0;b.turn=0;}
    }else{b.a+=b.turn*dt;b.s=clamp(b.s+b.acc*dt,b.min,b.max);}
    b.x+=Math.sin(b.a)*b.s*dt;b.z+=Math.cos(b.a)*b.s*dt;
    let gone=b.t>=b.life;
    const cx=BOSS?BOSS.cx:0,ox=b.x-cx,oz=b.z-ARENA_Z;
    if(Math.abs(ox)>AH+1||Math.abs(oz)>AH+1){
      if(b.bounce>0){b.bounce--;if(Math.abs(ox)>AH+1){b.a=-b.a;b.x=cx+Math.sign(ox)*(AH+1);}else{b.a=Math.PI-b.a;b.z=ARENA_Z+Math.sign(oz)*(AH+1);}}
      else gone=true;
    }
    if(!gone&&!P.dead&&P.dashT<=0&&Math.hypot(P.pos.x-b.x,P.pos.z-b.z)<.42+.22*b.size&&Math.abs(P.pos.y+1-b.y)<1.25){hurtPlayer(b.dmg);gone=true;burst(new THREE.Vector3(b.x,b.y,b.z),b.color,6,7,.18,.3);}
    if(gone){
      if(b.boom){ringShot(b.x,b.z,b.boom,11,b.color,rnd(0,1),{dmg:8,size:.8,life:2.5});ringFx(b.x,.3,b.z,b.color,4,.3);burst(new THREE.Vector3(b.x,1,b.z),b.color,14,10,.25,.4);sfx('boom',b.x,b.z,.4);}
      bullets.splice(bullets.indexOf(b),1);
    }
    if(P.dead)break;
  }
  const n=Math.min(BN,bullets.length);
  for(let i=0;i<n;i++){
    const b=bullets[i],pulse=1+Math.sin(b.t*22+i)*.13;
    _bo.position.set(b.x,b.y,b.z);_bo.rotation.set(b.t*7,b.a,b.t*5);
    _bo.scale.setScalar(b.size*.8);_bo.updateMatrix();bCore.setMatrixAt(i,_bo.matrix);bCore.setColorAt(i,_bc.set(b.color).lerp(_bw,.62));
    _bo.scale.setScalar(b.size*pulse);_bo.updateMatrix();bGlow.setMatrixAt(i,_bo.matrix);bGlow.setColorAt(i,_bc.set(b.color));
  }
  for(const m of [bCore,bGlow]){m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
}
/* a column of light where something lands */
function pillar(x,z,color,r=1.5,h=14,life=.4){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.55,r,h,10,1,true),glow(color,{transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.set(x,h/2,z);scene.add(m);fade(m,life);
}
