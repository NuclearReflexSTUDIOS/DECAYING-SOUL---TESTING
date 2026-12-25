'use strict';
/* ============ FIGURE: the player, a humanoid built out of old desktop windows ============ */
/* little window textures: title bar, buttons, something inside */
function winTex(v){
  _seed=500+v*91;
  return tex(48,(g,s)=>{
    const w=48,h=36;g.setTransform(1,0,0,s/h,0,0);
    g.fillStyle='#10131a';g.fillRect(0,0,w,h);g.fillStyle=['#c3c3c3','#eef1f6','#1c2bd6','#c3c3c3','#1ea866','#46c4dc','#15161c','#eef1f6'][v];g.fillRect(2,2,w-4,h-4);
    g.fillStyle=v===2?'#38d6e0':'#000b80';g.fillRect(3,3,w-6,7);
    for(const [dx,c] of [[9,'#d6143c'],[15,'#e8e8e8'],[21,'#e8e8e8']]){g.fillStyle=c;g.fillRect(w-dx,4,5,5);}
    g.fillStyle=v===2||v===6?'#fff':'#20242c';
    if(v===3){g.fillStyle='#fff';g.beginPath();g.arc(24,23,8,0,TAU);g.fill();g.fillStyle='#111';g.fillRect(23,17,2,7);g.fillRect(24,22,6,2);}
    else for(let y=14;y<h-5;y+=4)g.fillRect(5,y,Math.floor(srnd(10,36)),2);
  },false);
}
const WINTEX=[0,1,2,3,4,5,6,7].map(winTex);
const WINMATS=WINTEX.map(map=>new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));   // self-lit, so the figure reads in dark places
const winMat=i=>WINMATS[i%8];

const body=new THREE.Group();body.scale.setScalar(1.34);scene.add(body);
const figure=new THREE.Group();figure.position.y=1;body.add(figure);   // pivot at the middle, for flips
const lower=new THREE.Group();lower.position.y=-1;figure.add(lower);
const torso=new THREE.Group();torso.position.y=-1;figure.add(torso);
const core=mat(0x17181f);
const bit=(w,h,d,x,y,z,parent)=>mesh(boxGeo(w,h,d),core,x,y,z,parent);
function card(parent,w,v,x,y,z,ry=0,rz=0,rx=0){const o=mesh(new THREE.PlaneGeometry(w*1.08,w*.8),winMat(v),x,y,z,parent);o.rotation.set(rx,ry,rz);return o;}
/* a column of overlapping windows, from y0 downward */
function cloud(parent,n,len,wid,size,y0){
  for(let i=0;i<n;i++){const a=srnd(0,TAU);
    card(parent,size*srnd(.75,1.2),Math.floor(srnd(0,8)),Math.sin(a)*wid*srnd(.3,1),y0-(i+.5)/n*len+srnd(-.04,.04),Math.cos(a)*wid*srnd(.3,1),a+srnd(-.3,.3),srnd(-.25,.25));}
}
_seed=42;
const head=new THREE.Group();head.position.set(0,1.88,0);torso.add(head);
bit(.14,.7,.1,0,1.3,0,torso);
cloud(torso,26,.64,.2,.27,1.62);cloud(torso,6,.16,.17,.22,1.04);
for(let i=0;i<16;i++){const a=i/16*TAU;card(head,.24,((i%4)+(i%3))%8,Math.sin(a)*.14,((i%3)-1)*.11,Math.cos(a)*.14,a,srnd(-.2,.2));}
card(head,.28,1,0,.15,0,0,0,-Math.PI/2);

/* two-bone limbs: a thin core with windows clustered along it */
function limb(parent,thick,len,upper,lower_){
  const bone=([n,wid,size])=>{const g=new THREE.Group();parent.add(g);g.userData.core=bit(thick,1,thick,0,0,0,g);cloud(g,n,len,wid,size,len/2);return g;};
  return{a:bone(upper),b:bone(lower_),end:bit(thick,thick,thick*1.3,0,0,0,parent),joint:bit(thick,thick,thick,0,0,0,parent)};
}
const armR=limb(torso,.075,.46,[9,.07,.18],[9,.05,.15]),armL=limb(torso,.075,.46,[9,.07,.18],[9,.05,.15]);
const legR=limb(lower,.095,.47,[10,.08,.2],[10,.06,.18]),legL=limb(lower,.095,.47,[10,.08,.2],[10,.06,.18]);
/* a few loose windows drifting around */
const loose=[0,1,2,3,4,5].map(i=>({m:card(body,srnd(.14,.28),Math.floor(srnd(0,8)),0,0,0),a:srnd(0,TAU),r:srnd(.55,.95),y:srnd(.4,1.7),sp:srnd(.3,.8)*(i%2?1:-1)}));
const _up=new THREE.Vector3(0,1,0),_d=new THREE.Vector3(),_p=new THREE.Vector3(),_j=new THREE.Vector3(),_e=new THREE.Vector3();
function placeBone(o,a,b){_d.subVectors(b,a);const len=Math.max(.01,_d.length());o.position.addVectors(a,b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(_up,_d.divideScalar(len));o.userData.core.scale.y=len;}
/* from -> to with a knee / elbow that bends toward `pole` */
function ik(L,from,to,len,pole){
  _e.subVectors(to,from);let d=_e.length();const max=len*2*.99;
  if(d>max){_e.multiplyScalar(max/d);d=max;}
  _e.add(from);
  _p.subVectors(_e,from).normalize();
  _j.copy(pole).addScaledVector(_p,-pole.dot(_p)).normalize().multiplyScalar(Math.sqrt(Math.max(0,len*len-d*d/4)));
  _j.add(from).add(_e.clone().sub(from).multiplyScalar(.5));
  placeBone(L.a,from,_j);placeBone(L.b,_j,_e);L.joint.position.copy(_j);L.end.position.copy(_e);
}

/* ---- red scarf: a collar and two tails that are simulated in world space ---- */
const red=mat(0xe01030,null,{emissive:0x55000c}),redDark=mat(0xa0061f,null,{emissive:0x30000a});
mesh(new THREE.TorusGeometry(.2,.084,6,10),red,0,1.68,0,torso).rotation.x=Math.PI/2;
const TAILS=[0,1].map(k=>{
  const n=8,pts=[],prev=[],seg=[];
  for(let i=0;i<n;i++){pts.push(new THREE.Vector3(0,1.6-i*.1,0));prev.push(pts[i].clone());if(i)seg.push(mesh(boxGeo(.2-i*.014,.05,1),k?redDark:red));}
  return{pts,prev,seg,side:k?-.13:.13};
});
const _a=new THREE.Vector3();
function updateScarf(dt,t){
  if(dt<=0)return;
  for(const s of TAILS){
    torso.localToWorld(_a.set(s.side,1.66,-.24));
    if(s.pts[0].distanceTo(_a)>4)s.pts.forEach((p,i)=>{p.copy(_a).y-=i*.1;s.prev[i].copy(p);});   // teleported
    s.pts[0].copy(_a);
    const bx=-Math.sin(P.aim),bz=-Math.cos(P.aim);
    for(let i=1;i<s.pts.length;i++){
      const p=s.pts[i],q=s.prev[i],vx=(p.x-q.x)*.9,vy=(p.y-q.y)*.9,vz=(p.z-q.z)*.9;q.copy(p);
      const flutter=Math.sin(t*9+i*.9+s.side*20)*3.5;
      p.x+=vx+(bx*7-P.vel.x*.5+bz*flutter)*dt*dt*3;p.y+=vy+(-9+Math.abs(flutter))*dt*dt*3;p.z+=vz+(bz*7-P.vel.z*.5-bx*flutter)*dt*dt*3;
    }
    for(let k=0;k<3;k++)for(let i=1;i<s.pts.length;i++){
      const a=s.pts[i-1],b=s.pts[i];_d.subVectors(b,a);const d=_d.length()||1;b.copy(a).addScaledVector(_d,.19/d);
      const g=groundH(b.x,b.z);if(g>-50&&b.y<g+.06&&P.pos.y<g+1)b.y=g+.06;
    }
    s.seg.forEach((m,i)=>{const a=s.pts[i],b=s.pts[i+1];m.position.addVectors(a,b).multiplyScalar(.5);m.lookAt(b);m.scale.z=a.distanceTo(b)+.03;m.visible=body.visible;});
  }
}

/* ---- the glitching window trail for dashes, leaps and dash cuts ---- */
const trail=[];let trailI=0;
for(let i=0;i<90;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:WINTEX[i%6],transparent:true,depthWrite:false}));s.visible=false;scene.add(s);trail.push({s,life:0,x:0,y:0,z:0,w:1,max:.5});}
function ghostFx(n=3){
  for(let i=0;i<n;i++){
    const q=trail[trailI++%trail.length];
    q.x=P.pos.x+rnd(-.45,.45);q.y=P.pos.y+rnd(.3,2);q.z=P.pos.z+rnd(-.45,.45);q.w=rnd(.4,1);q.life=q.max=rnd(.3,.65);q.s.visible=true;
  }
}
function updateTrail(dt){
  for(const q of trail){
    if(q.life<=0)continue;
    q.life-=dt;const k=q.life/q.max,bad=Math.random()<(1-k)*.55;   // glitches harder as it dies
    if(q.life<=0){q.s.visible=false;continue;}
    q.s.position.set(q.x+(bad?rnd(-.6,.6):0),q.y,q.z+(bad?rnd(-.3,.3):0));
    q.s.scale.set(q.w*(bad?rnd(.2,2):1),q.w*.75*(bad?rnd(.1,1.2):1),1);
    q.s.material.color.setHex(bad?[0x2bff88,0xff2bd6,0x38d6e0][Math.floor(rnd(0,3))]:0xffffff);
    q.s.material.opacity=k<.35&&Math.random()<.4?0:Math.min(1,k*1.8);
  }
}

/* ---- jump indicator: a ring that always sits on whatever is below you ---- */
const landRing=new THREE.Group();scene.add(landRing);
const ringMat=glow(0x2bff88,{transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide});
[new THREE.RingGeometry(.6,.78,28),new THREE.CircleGeometry(.12,12)].forEach(g=>{const m=new THREE.Mesh(g,ringMat);m.rotation.x=-Math.PI/2;m.renderOrder=2;landRing.add(m);});
function floorBelow(){
  const p=P.pos;let f=groundH(p.x,p.z);if(f>p.y+.6)f=-100;
  for(const b of boxes)if(!b.noMantle&&p.x>b.x0-.3&&p.x<b.x1+.3&&p.z>b.z0-.3&&p.z<b.z1+.3&&b.y1<=p.y+.3&&b.y1>f)f=b.y1;
  return f;
}
function updateRing(t){
  const f=floorBelow(),over=f<-50,air=Math.max(0,P.pos.y-f);
  landRing.visible=!P.dead;
  landRing.position.set(P.pos.x,(over?Math.min(P.pos.y,0):f)+.09,P.pos.z);
  ringMat.color.setHex(over?0xff2a5f:0x2bff88);
  ringMat.opacity=P.grounded?.45:.95;
  landRing.scale.setScalar(over?1+Math.sin(t*14)*.15:1+Math.min(.5,air*.08));
}

/* ---- idling: after a while you check your weapon, much later you sit down ---- */
const INSPECT_LEN=3.4,SIT_AFTER=24;
function updateIdle(dt){
  const moved=Math.hypot(mouse.x-(P.mx||0),mouse.y-(P.my||0))>6;if(moved){P.mx=mouse.x;P.my=mouse.y;}   // slow mouse drift counts too
  const busy=P.dead||P.lock>0||!P.grounded||P.mantle||P.dashT>0||W.anim||W.reload>0||D.open||SHOP.open
    ||Object.values(keys).some(v=>v)||stick.x||stick.y||mouse.l||mouse.r||mouse.mid||TOUCH.aim
    ||moved||mouse.dx||mouse.wheel||P.iT>0
    ||Math.hypot(P.vel.x,P.vel.z)>1||enemies.some(e=>!e.dead&&e.k.spd&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<22);
  if(busy){P.idle=0;P.inspect=0;P.nextInspect=rnd(6,9);}
  else{
    P.idle+=dt;
    if(P.inspect>0){P.inspect+=dt;if(P.inspect>=INSPECT_LEN){P.inspect=0;P.nextInspect=P.idle+rnd(4,9);}}
    else if(P.idle>P.nextInspect&&P.idle<SIT_AFTER-INSPECT_LEN){P.inspect=.001;}
  }
  const sit=!busy&&P.idle>SIT_AFTER?1:0;
  P.sit=lerp(P.sit,sit,damp(sit?3:14,dt));
  P.low=lerp(P.low,P.crouch?1:0,damp(16,dt));
}
/* how far into the inspect pose we are, 0..1 with a soft start and end */
const inspectK=()=>P.inspect>0?ease(P.inspect/.5)*ease((INSPECT_LEN-P.inspect)/.5):0;

/* ---- posing ---- */
const _from=new THREE.Vector3(),_to=new THREE.Vector3(),_pole=new THREE.Vector3(),_sitFoot=new THREE.Vector3();
function animatePlayer(dt,t){
  body.position.copy(P.pos);body.rotation.y=P.aim;
  P.squash=lerp(P.squash,0,damp(14,dt));
  const c=Math.cos(P.aim),s=Math.sin(P.aim),lf=P.vel.x*s+P.vel.z*c,lr=P.vel.x*c-P.vel.z*s,sp=Math.hypot(P.vel.x,P.vel.z);
  let tx=clamp(lf*.014,-.3,.3),tz=clamp(-lr*.012,-.25,.25),y=0;
  if(P.dashT>0){tx*=2;tz*=2;}
  y-=P.low*.4;tx+=P.low*.42;
  y-=P.sit*.7;tx=lerp(tx,-.24,P.sit);tz*=1-P.sit;
  if(P.mantle){const k=P.mantle.t/P.mantle.dur;tx=Math.sin(Math.min(1,k)*Math.PI)*1.0;}
  const run=P.grounded&&sp>(P.crouch?1:2)&&!P.mantle;
  P.gait=(P.gait||0)+dt*(run?Math.max(8,sp*(P.crouch?1.6:.95)):0);
  const bob=run?Math.abs(Math.sin(P.gait))*(.1-P.low*.06):Math.sin(t*2.4)*.025;
  torso.rotation.x=lerp(torso.rotation.x,tx,damp(14,dt));torso.rotation.z=lerp(torso.rotation.z,tz,damp(14,dt));
  torso.position.set(0,-1+y+bob-P.squash*.35,0);
  lower.position.y=-1;
  if(P.flip>0){P.flip=Math.max(0,P.flip-dt*2.6);figure.rotation.x=ease(1-P.flip)*TAU;}else figure.rotation.x=0;
  const look=inspectK();
  head.rotation.set(-torso.rotation.x*.5+look*.42-P.sit*.12,-torso.rotation.y*.6+look*(.18+Math.sin(P.inspect*2.2)*.14)+P.sit*Math.sin(t*.45)*.5,look*.08);
  /* legs */
  const mx=sp>1?lr/sp:0,mz=sp>1?lf/sp:1;
  [[legL,-1,0],[legR,1,Math.PI]].forEach(([L,side,phase])=>{
    _from.set(side*.17,.95+y+bob-P.squash*.35,0);
    const st=1-P.low*.45;
    if(run){const a=P.gait+phase,str=Math.sin(a)*.55*st,lift=Math.max(0,Math.cos(a))*.4*st;_to.set(side*.19+mx*str,.08+lift,mz*str+P.low*side*.08);}
    else if(P.mantle)_to.set(side*.2,.45+side*.2,-.15);
    else if(!P.grounded)_to.set(side*.21,.3+(side>0?.25:0),side>0?.2:-.3);
    else _to.set(side*(.2+P.low*.06),.08,side*(.04+P.low*.26));
    // seated: one knee up, the other leg stretched out
    if(P.sit>.001){_to.lerp(_sitFoot.set(side*(side>0?.26:.34),.07,side>0?.5:.88),P.sit);}
    ik(L,_from,_to,.47,_pole.set(side*.15,P.sit,1));
  });
  body.visible=!P.dead&&!(P.iT>0&&Math.floor(t*20)%2&&P.hp<P.maxHp&&P.iT<.6);
}
/* arms reach for whatever the weapon is doing; runs after the weapon has moved */
function poseArms(dt,t){
  body.updateMatrixWorld(true);rig.updateMatrixWorld(true);
  const w=WEP[W.cur],grip=hold.getWorldPosition(new THREE.Vector3());
  torso.worldToLocal(grip);
  if(P.sit>.001)grip.lerp(_sitFoot.set(.34,1.42,.5),P.sit);   // hand rests on the raised knee
  _from.set(.42,1.56,0);ik(armR,_from,grip,.46,_pole.set(.8,-.6,-.4));
  _from.set(-.42,1.56,0);
  if(P.sit>.5){_to.set(-.62,.95+.7*P.sit-.62,.12);ik(armL,_from,_to,.46,_pole.set(-.8,-.2,-.6));}
  else if(P.inspect>0){
    // free hand runs along the flat of the weapon
    const g2=hold.localToWorld(new THREE.Vector3(0,.12,.55+Math.sin(P.inspect*2.4)*.35));torso.worldToLocal(g2);
    _to.set(-.55,.9,0).lerp(g2,inspectK());ik(armL,_from,_to,.46,_pole.set(-.8,-.6,-.2));
  }else if(w.two){const g2=hold.localToWorld(new THREE.Vector3(0,0,w.two));torso.worldToLocal(g2);ik(armL,_from,g2,.46,_pole.set(-.8,-.6,-.2));}
  else{const run=P.grounded&&Math.hypot(P.vel.x,P.vel.z)>2,sw=run?Math.sin(P.gait)*.4:0;
    if(P.mantle)_to.set(-.35,2.1,.55);else if(P.dashT>0||!P.grounded)_to.set(-.85,1.35,-.3);else _to.set(-.55,.9,sw);
    ik(armL,_from,_to,.46,_pole.set(-.8,-.3,-.6));}
  for(const f of loose){const a=f.a+t*f.sp-P.aim;f.m.position.set(Math.sin(a)*f.r,f.y+Math.sin(t*1.5+f.a*3)*.1,Math.cos(a)*f.r);f.m.rotation.y=a;}
  updateScarf(dt,t);updateTrail(dt);updateRing(t);
}
