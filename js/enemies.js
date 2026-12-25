'use strict';
/* ============ ENEMIES: black-and-white ZENYTH / Klubnika look ============ */
const KIND={
  dummy :{name:'DUMMY',bytes:0,            hp:120,r:.6,h:2,  spd:0, blood:0x9fb4c8,splat:0x55606c},
  sinner:{name:'SINNER // runt',bytes:10,   hp:45, r:.5,h:1.6,spd:9, blood:0xff1030,splat:0x8e0a1c,melee:9, reach:2,wind:.34},
  guard :{name:'GUARD // ranger',bytes:20,  hp:70, r:.6,h:2.1,spd:6, blood:0x10182e,splat:0x0b1020,shoot:2.1},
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
  const g=new THREE.Group(),skin=new THREE.MeshLambertMaterial({color:0xffffff,map:TEX.vine,flatShading:true});
  const pose=MODELS[kind](g,skin,mat(0xd8d8d0,TEX.rock),mat(0x101014),glow(0xffffff));
  if(elite){g.scale.setScalar(1.3);const halo=mesh(new THREE.TorusGeometry(.7,.07,4,14),glow(0xffd23f),0,KIND[kind].h+.9,0,g);halo.rotation.x=Math.PI/2;}
  scene.add(g);return{g,skin,pose};
}
function addEnemy(kind,x,z,elite){
  const k=KIND[kind],s=elite?1.3:1,{g,skin,pose}=buildEnemyMesh(kind,elite);
  const hp=k.hp*(elite?2.2:1);
  enemies.push({kind,k,elite,g,skin,pose,seed:rnd(0,9),swing:0,dodge:0,burst:0,charging:0,charge:0,chargeCd:rnd(2,4),ax:0,az:0,side:Math.random()<.5?-1:1,pos:new THREE.Vector3(x,0,z),home:new THREE.Vector3(x,0,z),vel:new THREE.Vector3(),r:k.r*s,h:k.h*s,hp,max:hp,
    grounded:true,flash:0,wind:0,cd:rnd(1,2.5),stun:0,dead:0,wob:0,spawnT:.6,
    bar:healthBar(k.r*s*1.6+.9,elite?0xffd23f:kind==='dummy'?0x9fb4c8:0xff2a4f)});
}
SPAWNS.forEach(a=>addEnemy(...a));
function resetEnemies(){
  for(const s of shots)scene.remove(s.m);shots.length=0;
  for(const b of W.bolts)scene.remove(b.m);W.bolts.length=0;
  for(const d of W.discs)scene.remove(d.m);W.discs.length=0;
  if(W.thrown){scene.remove(W.thrown.m);W.thrown=null;M.scythe.visible=curW()==='scythe';}
  W.anim=null;W.charge=0;clearLoot();endBoss();clearHazards();
  for(const e of enemies){if(e.boss||e.minion)continue;e.hp=e.max;e.charging=e.charge=e.burst=0;e.dead=0;e.g.visible=true;e.pos.copy(e.home);e.vel.set(0,0,0);e.spawnT=.6;e.wind=0;}
}
const centerOf=e=>new THREE.Vector3(e.pos.x,e.pos.y+(e.k.fly||0)+e.h*.55,e.pos.z);

function damageEnemy(e,dmg,dir,knock=8,up=0){
  if(e.dead||e.inv>0)return false;
  if(e.kind==='borg'&&dir&&!e.stun&&!e.tired&&Math.sin(e.g.rotation.y)*dir.x+Math.cos(e.g.rotation.y)*dir.z<-.45){   // front plating
    dmg*=.35;const p=centerOf(e).addScaledVector(dir,-e.r);burst(p,0xfff2b0,7,9,.12,.2);sfx('ricochet',e.pos.x,e.pos.z);
  }
  if(e.boss&&e.tired)dmg*=1.5;
  e.hp-=dmg;e.flash=.1;e.wob=1;FX.mark=.12;sfx('hitmark');if(!e.boss&&e.kind!=='borg')e.stun=Math.max(e.stun,.13);
  if(dmg>30&&!e.boss&&e.kind!=='borg')e.wind=0;
  const heavy=e.boss?0:e.kind==='borg'?.2:e.kind==='dummy'?0:1;
  if(dir){e.vel.x+=dir.x*knock*heavy;e.vel.z+=dir.z*knock*heavy;}
  if(up&&heavy===1){e.vel.y=up;e.grounded=false;}
  const c=centerOf(e);burst(c,e.k.blood,Math.min(18,5+dmg/5),9,.2,.6,dir);
  if(Math.random()<.6)decal(c.x+(dir?dir.x:0)*rnd(.5,2.5),c.z+(dir?dir.z:0)*rnd(.5,2.5),e.k.splat,rnd(.3,.8));
  if(e.hp<=0){killEnemy(e,dir);return true;}
  sfx('hit',e.pos.x,e.pos.z);
  return false;
}
function killEnemy(e,dir){
  if(e.boss){killBoss(e);return;}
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
  killHeal(e.kind==='borg'||e.elite?22:12);
  questKill();
}
function killHeal(v){
  if(P.hp>=P.maxHp||P.dead)return;
  healPlayer(v);FX.heal=1;
  for(let i=0;i<18;i++)spawn(P.pos.x+rnd(-.9,.9),P.pos.y+rnd(.1,1.4),P.pos.z+rnd(-.9,.9),0,rnd(3,8),0,i%3?0x2bff88:0xd8ffe8,.2,.6,0,false);
  ringFx(P.pos.x,P.pos.y+.2,P.pos.z,0x2bff88,3,.35);
  const c=document.createElement('canvas');c.width=128;c.height=48;const g=c.getContext('2d');g.font='bold 40px monospace';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#04140a';g.strokeText('+'+v,64,36);g.fillStyle='#2bff88';g.fillText('+'+v,64,36);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true,fog:false}));s.scale.set(3,1.1,1);s.renderOrder=20;s.position.set(P.pos.x,P.pos.y+3,P.pos.z);scene.add(s);
  let t=0;const rise=dt=>{t+=dt;s.position.set(P.pos.x,P.pos.y+3+t*2.2,P.pos.z);s.material.opacity=Math.min(1,(1-t/.9)*2);if(t>=.9){scene.remove(s);s.material.map.dispose();s.material.dispose();popups.splice(popups.indexOf(rise),1);}};
  popups.push(rise);
}
const popups=[];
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
/* where to shoot so it meets a moving player */
function leadShot(from,speed,much){
  const to=P.pos.clone().setY(P.pos.y+1),t=from.distanceTo(to)/speed;
  to.x+=P.vel.x*t*much;to.z+=P.vel.z*t*much;return to;
}
/* side-step when the player swings or shoots at you */
function tryDodge(e,nx,nz,d,dt){
  e.dodge=Math.max(0,e.dodge-dt);
  if(e.dodge||e.stun||e.wind>0||d>9)return;
  const facing=-(Math.sin(P.aim)*nx+Math.cos(P.aim)*nz)>.8;
  if(facing&&(mouse.l||mouse.lp||W.anim)&&Math.random()<dt*7){
    e.side*=-1;e.vel.x=-nz*e.side*24-nx*4;e.vel.z=nx*e.side*24-nz*4;e.dodge=2.2;e.slip=.2;
    burst(centerOf(e),0xdcdcd4,7,6,.14,.25);
  }
}
const AI={
  /* runts circle wide, then pounce; only two commit at a time */
  sinner(e,dt,t,d,nx,nz){
    tryDodge(e,nx,nz,d,dt);
    if(e.wind>0){e.wind-=dt;if(e.wind<=0){const lead=leadShot(e.pos.clone(),24,.6),dx=lead.x-e.pos.x,dz=lead.z-e.pos.z,l=Math.hypot(dx,dz)||1;
      e.ax=dx/l;e.az=dz/l;e.charging=.26;e.vel.y=5;e.grounded=false;sfx('slash',e.pos.x,e.pos.z,.6);}return[0,0,true];}
    if(e.charging>0){e.charging-=dt;e.swing=1;e.vel.x=e.ax*24;e.vel.z=e.az*24;
      if(!e.bit&&d<e.r+P.r+.6&&Math.abs(P.pos.y-e.pos.y)<2.5){e.bit=true;hurtPlayer(e.k.melee,e.pos);}
      if(e.charging<=0){e.bit=false;e.cd=rnd(.7,1.3);e.side*=-1;}return null;}
    const busy=enemies.filter(o=>o.kind==='sinner'&&!o.dead&&(o.wind>0||o.charging>0)).length;
    if(d<7&&e.cd<=0&&!e.stun&&busy<2){e.wind=e.k.wind;sfx('blip',e.pos.x,e.pos.z,.7);return[0,0];}
    const want=e.cd>0?6.5:4,toward=clamp((d-want)*.4,-1,1),orb=e.side*(d<14?.85:.3);
    return[(nx*toward-nz*orb)*e.k.spd,(nz*toward+nx*orb)*e.k.spd];
  },
  /* rangers keep distance, lead their shots, fire three-round bursts and back-flip away if rushed */
  guard(e,dt,t,d,nx,nz){
    tryDodge(e,nx,nz,d,dt);
    if(d<6&&!e.dodge&&!e.stun){e.vel.x=-nx*30-nz*e.side*10;e.vel.z=-nz*30+nx*e.side*10;e.vel.y=9;e.grounded=false;e.dodge=3;e.slip=.3;sfx('jump',e.pos.x,e.pos.z,.7);}
    const want=d>19?1:d<13?-1:0,orb=Math.sin(t*.9+e.seed)>0?1:-1;
    if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){e.burst--;e.burstT=.14;const from=centerOf(e);fireShot(from,leadShot(from,30,e.burst===1?0:1),30,0x3f7bff);e.swing=1;sfx('e_aimed',e.pos.x,e.pos.z,.7);
      if(e.elite)for(const s of [-1,1]){const a=Math.atan2(nz,nx)+s*.24;fireShot(from,from.clone().add(new THREE.Vector3(Math.cos(a),-.03,Math.sin(a))),26,0x3f7bff);}}}
    if(e.cd<.45&&e.cd>0&&e.wind<=0)e.wind=e.cd;
    e.wind=Math.max(0,e.wind-dt);
    if(e.cd<=0&&!e.stun){e.burst=3;e.burstT=0;e.cd=e.k.shoot+rnd(0,.5);}
    return[(nx*want-nz*orb*.8)*e.k.spd,(nz*want+nx*orb*.8)*e.k.spd];
  },
  /* the dreadnaught: charges from afar, slams up close with a wave you have to jump */
  borg(e,dt,t,d,nx,nz){
    e.chargeCd-=dt;e.tired=Math.max(0,(e.tired||0)-dt);
    if(e.tired)return[0,0];
    if(e.charge>0){e.charge-=dt;if(e.charge<=0){e.charging=.6;sfx('heavy',e.pos.x,e.pos.z);}return[0,0,true];}
    if(e.charging>0){e.charging-=dt;e.vel.x=e.ax*30;e.vel.z=e.az*30;shake(.12);
      if(!e.bit&&d<e.r+P.r+.5&&P.pos.y<2.5){e.bit=true;hurtPlayer(26,e.pos);}
      if(e.charging<=0){e.bit=false;e.tired=1.2;e.chargeCd=rnd(4,6);e.vel.x*=.2;e.vel.z*=.2;}return null;}
    if(e.wind>0){e.wind-=dt;if(e.wind<=0){const x=e.pos.x+nx*2,z=e.pos.z+nz*2;e.swing=1;
      if(d<e.k.reach+1.6+P.r&&P.pos.y<2)hurtPlayer(e.k.melee,e.pos);
      shockRing(x,z,15,13,14);ringFx(x,.12,z,0xff2a5f,5);shake(.5);sfx('slam',e.pos.x,e.pos.z,.8);e.cd=1.4;}return[0,0];}
    if(d>8&&d<28&&e.chargeCd<=0&&!e.stun){e.charge=.75;e.ax=nx;e.az=nz;warnLine(e.pos.x,e.pos.z,Math.atan2(nx,nz),18,e.r*2,.75,0);sfx('blip',e.pos.x,e.pos.z);return[0,0];}
    if(d<e.k.reach+.6&&e.cd<=0&&!e.stun){e.wind=e.k.wind;sfx('blip',e.pos.x,e.pos.z,.7);return[0,0];}
    return d>e.k.reach?[nx*e.k.spd,nz*e.k.spd]:[0,0];
  },
  /* watchers blink away when approached or hurt, and rain spirals */
  angel(e,dt,t,d,nx,nz){
    e.dodge=Math.max(0,e.dodge-dt);
    if((d<8||e.flash>0)&&!e.dodge){
      ringFx(e.pos.x,.15,e.pos.z,0xffffff,3);burst(centerOf(e),0xffffff,14,9,.16,.35);
      for(let i=0;i<8;i++){const a=rnd(0,TAU),x=e.minion?clamp(P.pos.x+Math.cos(a)*14,e.home.x-22,e.home.x+22):clamp(P.pos.x+Math.cos(a)*14,-93,-38),z=e.minion?clamp(P.pos.z+Math.sin(a)*14,ARENA_Z-22,ARENA_Z+22):clamp(P.pos.z+Math.sin(a)*14,-28,28);if(Math.hypot(x-P.pos.x,z-P.pos.z)>9){e.pos.x=x;e.pos.z=z;break;}}
      burst(centerOf(e),0xffffff,14,9,.16,.35);e.dodge=2.5;sfx('e_spiral',e.pos.x,e.pos.z,.6);
    }
    if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){e.burst--;e.burstT=.07;const from=centerOf(e),a=e.burst*.55*e.side;
      for(const o of [0,Math.PI])fireShot(from,from.clone().add(new THREE.Vector3(Math.cos(a+o),-.09,Math.sin(a+o))),14,0xffffff);}}
    if(e.cd<.5&&e.cd>0&&e.wind<=0)e.wind=e.cd;
    e.wind=Math.max(0,e.wind-dt);
    if(e.cd<=0){const from=centerOf(e);e.burst=18;e.burstT=0;fireShot(from,leadShot(from,20,1),20,0xff9ab0);sfx('e_ring',e.pos.x,e.pos.z);e.cd=e.k.shoot+rnd(0,.5);}
    const want=d>18?1:d<11?-1:0,orb=Math.sin(t*.6+e.seed);
    return[(nx*want-nz*orb*.6)*e.k.spd,(nz*want+nx*orb*.6)*e.k.spd];
  }
};
function updateEnemies(dt,t){
  const inArena=P.pos.x<-33&&Math.abs(P.pos.z)<33&&P.pos.z>-200&&!P.dead;
  for(let i=popups.length-1;i>=0;i--)popups[i](dt);
  for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.minion&&(e.gone||e.dead&&e.dead<6.5)){scene.remove(e.g);scene.remove(e.bar.g);e.skin.dispose();enemies.splice(i,1);}}
  for(const e of enemies){
    if(e.boss)continue;
    if(e.dead){e.bar.g.visible=false;e.dead-=dt;if(e.dead<=0){e.dead=0;e.hp=e.max;e.pos.copy(e.home);e.vel.set(0,0,0);e.g.visible=true;e.spawnT=.6;e.wind=e.charge=e.charging=e.burst=e.tired=0;sfx('blip',e.pos.x,e.pos.z);ringFx(e.pos.x,.1,e.pos.z,0xffffff,3);}continue;}
    const k=e.k;
    e.flash=Math.max(0,e.flash-dt);e.wob=Math.max(0,e.wob-dt*5);e.stun=Math.max(0,e.stun-dt);e.spawnT=Math.max(0,e.spawnT-dt);e.swing=Math.max(0,e.swing-dt*4);e.slip=Math.max(0,(e.slip||0)-dt);
    const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
    let move=[0,0];
    if((inArena||e.minion&&!P.dead)&&k.spd&&!e.spawnT){e.cd-=dt;move=AI[e.kind](e,dt,t,d,nx,nz);}
    else if(k.spd){const hx=e.home.x-e.pos.x,hz=e.home.z-e.pos.z,hd=Math.hypot(hx,hz);if(hd>.6)move=[hx/hd*k.spd*.6,hz/hd*k.spd*.6];e.wind=e.charge=e.charging=e.burst=0;}
    if(move){   // null means a lunge or charge is steering
      let [tx,tz]=move;if(e.stun){tx*=.2;tz*=.2;}
      const a=e.slip?0:damp(e.stun?3:9,dt);e.vel.x+=(tx-e.vel.x)*a;e.vel.z+=(tz-e.vel.z)*a;
    }
    e.vel.y-=CFG.gravity*dt;
    moveBody(e,dt);
    if(e.pos.x>-34&&e.home.x<-34){e.pos.x=-34;}
    // soft push so they do not stack
    for(const o of enemies){if(o===e||o.dead)continue;const ox=e.pos.x-o.pos.x,oz=e.pos.z-o.pos.z,od=Math.hypot(ox,oz),m=e.r+o.r;if(od<m&&od>1e-3&&e.kind!=='dummy'){e.pos.x+=ox/od*(m-od)*.5;e.pos.z+=oz/od*(m-od)*.5;}}
    updateBar(e,dt);
    // pose
    const g=e.g,base=e.elite?1.3:1,spawnK=1-e.spawnT/.6,sp=Math.hypot(e.vel.x,e.vel.z);
    g.position.set(e.pos.x,e.pos.y+(k.fly?k.fly+Math.sin(t*2+e.seed)*.35:0),e.pos.z);
    if(k.spd&&(inArena||e.minion)){if(!e.charge&&!e.charging&&!e.tired){const turn=wrapA(Math.atan2(nx,nz)-g.rotation.y);g.rotation.y+=turn*damp(e.kind==='borg'?3:14,dt);}else if(e.charge||e.charging)g.rotation.y=Math.atan2(e.ax,e.az);}
    else if(e.kind==='dummy')g.rotation.y=Math.PI/2;
    g.scale.set(base*(1+e.wob*.08),base*(1-e.wob*.07)*Math.max(.05,spawnK),base);
    e.pose(e,t,clamp(sp/Math.max(3,k.spd*.6),0,1));
    e.skin.emissive.setHex(e.flash>0?0xffffff:(e.wind>0||e.charge>0)&&Math.floor(t*16)%2?(k.melee?0x99001c:0x2244aa):e.tired?0x333300:0x000000);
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
