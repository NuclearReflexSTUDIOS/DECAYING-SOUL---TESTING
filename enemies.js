'use strict';
/* ============ ENEMIES: black-and-white ZENYTH / Klubnika look ============ */
const KIND={
  dummy :{name:'DUMMY',bytes:0,            hp:120,r:.6,h:2,  spd:0, blood:0x9fb4c8,splat:0x55606c},
  sinner:{name:'SINNER // runt',bytes:10,   hp:45, r:.5,h:1.6,spd:9, blood:0xff1030,splat:0x8e0a1c,melee:8, reach:1.9,wind:.42},
  guard :{name:'GUARD // ranger',bytes:20,  hp:70, r:.6,h:2.1,spd:6, blood:0x10182e,splat:0x0b1020,shoot:1.9},
  borg  :{name:'BORG // dreadnaught',bytes:40,hp:220,r:1.1,h:3.2,spd:4.2,blood:0x4a0610,splat:0x2c0408,melee:22,reach:3.8,wind:.85},
  angel :{name:'ANGELIC // watcher',bytes:30, hp:80, r:.9,h:2,  spd:4.5,blood:0xffffff,splat:0xe8ecff,shoot:3.2,fly:2.2}
};
const enemies=[],shots=[];
/* health bar: dark back, a pale chip that lags behind each hit, and the fill */
function healthBar(width,color){
  const g=new THREE.Group();scene.add(g);
  const make=(c,w,h,order)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({color:c,depthTest:false,depthWrite:false,fog:false,transparent:true}));
    s.scale.set(w,h,1);s.center.set(.5,.5);s.renderOrder=order;g.add(s);return s;};
  make(0x07080c,width+.16,.34,10);
  return{g,width,chip:make(0xfff2b0,width,.2,11),fill:make(color,width,.2,12),shown:1};
}
function updateBar(e,dt){
  const b=e.bar,k=clamp(e.hp/e.max,0,1);
  b.g.visible=!e.dead&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<45;if(!b.g.visible)return;
  b.g.position.set(e.pos.x,e.pos.y+(e.k.fly||0)+e.h+(e.elite?1.25:.85),e.pos.z);
  b.shown=k>b.shown?k:lerp(b.shown,k,damp(5,dt));
  // sprites shrink toward their left edge by moving the anchor, so this works from any camera angle
  for(const [s,v] of [[b.fill,k],[b.chip,b.shown]]){const w=Math.max(.001,b.width*v);s.scale.x=w;s.center.x=b.width/(2*w);}
}
const SPAWNS=[['dummy',-44,-7],['dummy',-44,0],['dummy',-44,7],
  ['sinner',-62,-10],['sinner',-62,10],['sinner',-74,-4],['sinner',-74,6],
  ['guard',-88,-20],['guard',-88,20,true],['borg',-90,0],['angel',-70,-22],['angel',-70,22]];

function buildEnemyMesh(kind,elite){
  const k=KIND[kind],g=new THREE.Group(),skin=new THREE.MeshLambertMaterial({color:0xffffff,map:TEX.vine,flatShading:true});
  const white=glow(0xffffff),steel=mat(0x26292f,TEX.rock),bone=mat(0xd8d8d0,TEX.rock);
  const eyes=(y,z,s=1)=>{for(const i of [-1,1]){const e=mesh(boxGeo(.26*s,.11*s,.08),white,i*.21*s,y,z,g);e.rotation.z=i*.45;}};
  if(kind==='angel'){
    mesh(new THREE.IcosahedronGeometry(.55,0),glow(0xffffff),0,1.1,0,g);
    mesh(boxGeo(.36,.36,.1),glow(0x05070a),0,1.1,.52,g);
    g.userData.rings=[1.1,1.45,1.8].map((r,i)=>{const t=mesh(new THREE.TorusGeometry(r,.08,4,18),skin,0,1.1,0,g);
      for(let e=0;e<6;e++){const a=e*TAU/6,ey=mesh(boxGeo(.22,.14,.14),white,Math.cos(a)*r,Math.sin(a)*r,0,t);ey.rotation.z=a;}return t;});
  }else{
    const cg=new THREE.CapsuleGeometry(k.r,k.h-k.r*2,3,8);mesh(cg,skin,0,k.h/2,0,g);
    const hull=mesh(cg,glow(0xb8bcc4,{side:THREE.BackSide}),0,k.h/2,0,g);hull.scale.set(1.13,1.06,1.13);
    if(kind==='dummy'){mesh(boxGeo(1.6,.2,.2),steel,0,1.3,0,g);eyes(1.55,.58);}
    else{
      eyes(k.h*.78,k.r+.02,kind==='borg'?1.8:1);
      // spiked white crest
      const n=kind==='sinner'?5:kind==='guard'?3:0;
      for(let i=0;i<n;i++){const c=mesh(new THREE.ConeGeometry(.13,.7,4),bone,(i-(n-1)/2)*.17,k.h+.14,-.05,g);c.rotation.set(-.6,0,-(i-(n-1)/2)*.32);}
    }
    if(kind==='sinner')for(const i of [-1,1]){const c=mesh(new THREE.ConeGeometry(.12,1,4),bone,i*.62,.8,.2,g);c.rotation.x=1.5;}
    if(kind==='guard'){mesh(boxGeo(1.5,.45,.7),mat(0x1a2a55,TEX.concrete),0,1.45,0,g);mesh(boxGeo(.28,.3,1.5),steel,.66,1.05,.5,g);mesh(boxGeo(.3,.1,.1),glow(0x3f7bff),0,1.9,.6,g);}
    if(kind==='borg'){
      for(const i of [-1,1]){mesh(boxGeo(.8,.9,1),steel,i*1.35,2.4,0,g);const arm=mesh(boxGeo(.55,1.7,.55),steel,i*1.4,1.3,.3,g);mesh(boxGeo(.8,.7,.8),mat(0x3a2a24,TEX.brick),0,-1,0,arm);}
      for(let i=0;i<3;i++)mesh(boxGeo(.25,1,.25),mat(0x55402f,TEX.rock),-.6+i*.6,3.3,-.6,g).rotation.z=(i-1)*.3;
    }
  }
  if(elite){g.scale.setScalar(1.3);const halo=mesh(new THREE.TorusGeometry(.7,.07,4,14),glow(0xffd23f),0,k.h+.9,0,g);halo.rotation.x=Math.PI/2;}
  scene.add(g);return{g,skin};
}
function addEnemy(kind,x,z,elite){
  const k=KIND[kind],s=elite?1.3:1,{g,skin}=buildEnemyMesh(kind,elite);
  const hp=k.hp*(elite?2.2:1);
  enemies.push({kind,k,elite,g,skin,pos:new THREE.Vector3(x,0,z),home:new THREE.Vector3(x,0,z),vel:new THREE.Vector3(),r:k.r*s,h:k.h*s,hp,max:hp,
    grounded:true,flash:0,wind:0,cd:rnd(1,2.5),stun:0,dead:0,wob:0,spawnT:.6,
    bar:healthBar(k.r*s*1.6+.9,elite?0xffd23f:kind==='dummy'?0x9fb4c8:0xff2a4f)});
}
SPAWNS.forEach(a=>addEnemy(...a));
function resetEnemies(){
  for(const s of shots)scene.remove(s.m);shots.length=0;
  for(const b of W.bolts)scene.remove(b.m);W.bolts.length=0;
  for(const d of W.discs)scene.remove(d.m);W.discs.length=0;
  if(W.thrown){scene.remove(W.thrown.m);W.thrown=null;M.scythe.visible=curW()==='scythe';}
  W.anim=null;W.charge=0;clearLoot();
  for(const e of enemies){e.hp=e.max;e.dead=0;e.g.visible=true;e.pos.copy(e.home);e.vel.set(0,0,0);e.spawnT=.6;e.wind=0;}
}
const centerOf=e=>new THREE.Vector3(e.pos.x,e.pos.y+(e.k.fly||0)+e.h*.55,e.pos.z);

function damageEnemy(e,dmg,dir,knock=8,up=0){
  if(e.dead)return false;
  e.hp-=dmg;e.flash=.1;e.wob=1;FX.mark=.12;sfx('hitmark');e.stun=Math.max(e.stun,e.kind==='borg'?.04:.18);
  if(dmg>25&&e.kind!=='borg')e.wind=0;
  const heavy=e.kind==='borg'?.25:e.kind==='dummy'?0:1;
  if(dir){e.vel.x+=dir.x*knock*heavy;e.vel.z+=dir.z*knock*heavy;}
  if(up&&heavy===1){e.vel.y=up;e.grounded=false;}
  const c=centerOf(e);burst(c,e.k.blood,Math.min(18,5+dmg/5),9,.2,.6,dir);
  if(Math.random()<.6)decal(c.x+(dir?dir.x:0)*rnd(.5,2.5),c.z+(dir?dir.z:0)*rnd(.5,2.5),e.k.splat,rnd(.3,.8));
  if(e.hp<=0){killEnemy(e,dir);return true;}
  sfx('hit',e.pos.x,e.pos.z);
  return false;
}
function killEnemy(e,dir){
  if(e.kind==='dummy'){e.hp=e.max;sfx('kill',e.pos.x,e.pos.z,.5);burst(centerOf(e),0xffffff,20,10,.2,.5);return;}
  e.dead=7;e.g.visible=false;
  dropBytes(e.pos,e.k.bytes*(e.elite?3:1));gibs(centerOf(e),0xd8d8d0,e.kind==='borg'?18:9,11,dir);FX.flash=Math.max(FX.flash,e.kind==='borg'?.8:.3);
  if(e.kind==='borg'||e.elite)FX.slow=.35;
  const c=centerOf(e);
  burst(c,e.k.blood,24,14,.24,.7,dir);
  burst(c,0x1a1a1e,10,11,.38,1.1,dir);        // chunks
  burst(c,0xdcdcd4,8,10,.28,1.2,dir);
  for(let i=0;i<4;i++)decal(e.pos.x+rnd(-1.6,1.6),e.pos.z+rnd(-1.6,1.6),e.k.splat,rnd(.4,1));
  sfx('kill',e.pos.x,e.pos.z);hitstop(.07);shake(.35);
  healPlayer(8);
  questKill();
}
function areaDamage(p,radius,dmg,up){
  let hit=0;snowBlast(p,radius*.55);
  for(const e of enemies){
    if(e.dead)continue;const d=Math.hypot(e.pos.x-p.x,e.pos.z-p.z);
    if(d<radius+e.r&&Math.abs(e.pos.y-p.y)<5){damageEnemy(e,dmg,new THREE.Vector3(e.pos.x-p.x,0,e.pos.z-p.z).normalize(),14,up);hit++;}
  }
  return hit;
}
const shotGeo=new THREE.OctahedronGeometry(.38),shotGlow=new THREE.OctahedronGeometry(.6);
function fireShot(from,to,speed,color){
  const d=to.clone().sub(from).normalize();
  const m=mesh(shotGeo,glow(color),from.x,from.y,from.z);
  mesh(shotGlow,glow(color,{transparent:true,opacity:.3,depthWrite:false}),0,0,0,m);
  shots.push({m,v:d.multiplyScalar(speed),life:4,mine:false});
}
function updateEnemies(dt,t){
  const inArena=P.pos.x<-33&&Math.abs(P.pos.z)<33&&!P.dead;
  for(const e of enemies){
    if(e.dead){e.bar.g.visible=false;e.dead-=dt;if(e.dead<=0){e.dead=0;e.hp=e.max;e.pos.copy(e.home);e.vel.set(0,0,0);e.g.visible=true;e.spawnT=.6;e.wind=0;sfx('blip',e.pos.x,e.pos.z);ringFx(e.pos.x,.1,e.pos.z,0xffffff,3);}continue;}
    const k=e.k;
    e.flash=Math.max(0,e.flash-dt);e.wob=Math.max(0,e.wob-dt*5);e.stun=Math.max(0,e.stun-dt);e.spawnT=Math.max(0,e.spawnT-dt);
    const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
    let tx=0,tz=0;
    if(inArena&&k.spd&&!e.spawnT){
      e.cd-=dt;
      if(k.melee){
        if(e.wind>0){
          e.wind-=dt;
          if(e.wind<=0){ // strike
            const reach=k.reach+(e.kind==='borg'?1.4:.5);
            if(d<reach+P.r&&Math.abs(P.pos.y-e.pos.y)<2.5)hurtPlayer(k.melee,e.pos);
            if(e.kind==='borg'){ringFx(e.pos.x+nx*2,.12,e.pos.z+nz*2,0xff2a5f,6);shake(.5);sfx('slam',e.pos.x,e.pos.z,.7);}
            else sfx('slash',e.pos.x,e.pos.z,.6);
            e.cd=e.kind==='borg'?1.6:.9;
          }
        }else if(d>k.reach){tx=nx*k.spd;tz=nz*k.spd;}
        else if(e.cd<=0&&!e.stun){e.wind=k.wind;sfx('blip',e.pos.x,e.pos.z,.7);}
      }else{
        const want=d>20?1:d<11?-1:0,orb=Math.sin(t*.6+e.home.z);
        tx=(nx*want-nz*orb*.6)*k.spd;tz=(nz*want+nx*orb*.6)*k.spd;
        if(e.cd<.5&&e.wind<=0&&e.cd>0)e.wind=e.cd;
        e.wind=Math.max(0,e.wind-dt);
        if(e.cd<=0){
          const from=centerOf(e),to=P.pos.clone().setY(P.pos.y+1);
          if(e.kind==='angel'){for(let i=0;i<10;i++){const a=i*TAU/10+t;fireShot(from,from.clone().add(new THREE.Vector3(Math.cos(a),-.12,Math.sin(a))),13,0xffffff);}fireShot(from,to,18,0xffffff);sfx('e_ring',e.pos.x,e.pos.z);}
          else{fireShot(from,to,26,0x3f7bff);if(e.elite){for(const s of [-1,1]){const a=Math.atan2(nz,nx)+s*.22;fireShot(from,from.clone().add(new THREE.Vector3(Math.cos(a),(to.y-from.y)/d,Math.sin(a))),26,0x3f7bff);}}sfx('e_aimed',e.pos.x,e.pos.z);}
          e.cd=k.shoot+rnd(0,.5);
        }
      }
    }else if(!inArena&&k.spd){const hx=e.home.x-e.pos.x,hz=e.home.z-e.pos.z,hd=Math.hypot(hx,hz);if(hd>.6){tx=hx/hd*k.spd*.6;tz=hz/hd*k.spd*.6;}e.wind=0;}
    if(e.stun||e.wind>0&&k.melee){tx*=.1;tz*=.1;}
    const a=damp(e.stun?3:8,dt);e.vel.x+=(tx-e.vel.x)*a;e.vel.z+=(tz-e.vel.z)*a;e.vel.y-=CFG.gravity*dt;
    moveBody(e,dt);
    // soft push so they do not stack
    for(const o of enemies){if(o===e||o.dead)continue;const ox=e.pos.x-o.pos.x,oz=e.pos.z-o.pos.z,od=Math.hypot(ox,oz),m=e.r+o.r;if(od<m&&od>1e-3&&e.kind!=='dummy'){e.pos.x+=ox/od*(m-od)*.5;e.pos.z+=oz/od*(m-od)*.5;}}
    updateBar(e,dt);
    // pose
    const g=e.g,base=e.elite?1.3:1,spawnK=1-e.spawnT/.6;
    g.position.set(e.pos.x,e.pos.y+(k.fly?k.fly+Math.sin(t*2+e.home.x)*.35:0),e.pos.z);
    if(k.spd&&inArena)g.rotation.y=Math.atan2(nx,nz);else if(e.kind==='dummy')g.rotation.y=Math.PI/2;
    const w=e.wind>0&&k.melee?1-e.wind/k.wind:0;
    g.rotation.x=-w*.45+e.wob*.22*Math.sin(t*40);
    g.scale.set(base*(1+w*.15+e.wob*.12),base*(1-w*.12-e.wob*.1)*Math.max(.05,spawnK),base*(1+w*.15));
    if(k.spd&&!k.fly&&Math.hypot(e.vel.x,e.vel.z)>2)g.position.y+=Math.abs(Math.sin(t*12+e.home.x))*.18;
    e.skin.emissive.setHex(e.flash>0?0xffffff:e.wind>0&&Math.floor(t*16)%2?(k.melee?0x99001c:0x2244aa):0x000000);
    if(g.userData.rings)g.userData.rings.forEach((r,i)=>{r.rotation.x=t*(.7+i*.4);r.rotation.y=t*(1.1-i*.3)+i;});
  }
  // enemy projectiles
  const pc=P.pos.clone().setY(P.pos.y+1);
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i],p=s.m.position;s.life-=dt;
    p.addScaledVector(s.v,dt);s.m.rotation.x+=dt*9;s.m.rotation.y+=dt*7;
    let gone=s.life<=0||p.y<groundH(p.x,p.z)||boxes.some(b=>p.x>b.x0&&p.x<b.x1&&p.y>b.y0&&p.y<b.y1&&p.z>b.z0&&p.z<b.z1);
    if(!gone&&!s.mine&&p.distanceTo(pc)<.95&&P.dashT<=0){hurtPlayer(10,p);gone=true;}
    if(!gone&&s.mine)for(const e of enemies){if(!e.dead&&p.distanceTo(centerOf(e))<e.r+.6){damageEnemy(e,40,s.v.clone().normalize(),14);gone=true;break;}}
    if(gone){burst(p,s.m.material.color.getHex(),5,6,.15,.25);scene.remove(s.m);shots.splice(i,1);}
  }
}
