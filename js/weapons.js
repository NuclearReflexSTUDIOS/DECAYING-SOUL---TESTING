'use strict';
/* ============ WEAPONS: seven of them, balanced around the same damage per second ============
   two = where the second hand sits (distance along the weapon), 0 for one-handed
   scd = special attack cooldown in seconds                                          */
const WEP=[
  {id:'katana',  name:'KATANA',  two:0,   scd:3},
  {id:'claymore',name:'CLAYMORE',two:-.35,scd:4},
  {id:'crossbow',name:'CROSSBOLT',two:.7, scd:4,  mag:1, reload:.62},
  {id:'rifle',   name:'RIFLE',   two:.75, scd:3,  mag:30,reload:1.1},
  {id:'shotgun', name:'SCATTER', two:.7,  scd:4,  mag:6, reload:1.2,price:120,info:'short range blast. special kicks you backward'},
  {id:'scythe',  name:'SCYTHE',  two:.6,  scd:3.5,price:150,info:'wide sweeps that drag enemies in. special throws it'},
  {id:'disc',    name:'CD-ROM',  two:0,   scd:6,  price:450,info:'discs that bounce between enemies. special: orbiting shield'}
];
const W={cur:0,own:[0,1,2,3],anim:null,combo:0,comboT:0,cds:{},scds:{},sw:1,charge:0,ammo:{},reload:0,reloadMax:1,bolts:[],kick:0,flash:0,discs:[],thrown:null};
WEP.forEach(w=>{W.cds[w.id]=0;W.scds[w.id]=0;if(w.mag)W.ammo[w.id]=w.mag;});
const rig=new THREE.Group();scene.add(rig);   // follows the player, faces the aim
const hold=new THREE.Group();rig.add(hold);   // the thing that gets animated (the right hand holds its origin)
const M={};
// shared shapes for everything that is spawned over and over
const GEO={disc:{},boltShaft:boxGeo(.12,.12,1.5),boltFin:boxGeo(.38,.05,.28)};
const steel=()=>mat(0xdfe8f5,null,{emissive:0x39465c}),dark=()=>mat(0x1b1d24),win=()=>mat(0xc3c3c3),blue=()=>mat(0x1c2bd6,null,{emissive:0x0a1150});
function discModel(parent,r){
  const g=new THREE.Group();parent.add(g);
  const G=GEO.disc[r]||(GEO.disc[r]=[new THREE.CylinderGeometry(r,r,.05,18),new THREE.CylinderGeometry(r*.32,r*.32,.07,10),boxGeo(r*.55,.02,r*.16)]);
  mesh(G[0],mat(0xdfe8f5,null,{emissive:0x55667a}),0,0,0,g);
  mesh(G[1],dark(),0,0,0,g);
  for(let i=0;i<3;i++){const s=mesh(G[2],glow([0xff2bd6,0x2bff88,0x38d6e0][i]),0,.04,0,g);s.position.set(Math.cos(i*2.1)*r*.65,.04,Math.sin(i*2.1)*r*.65);s.rotation.y=-i*2.1;}
  return g;
}
/* all weapons are built pointing along +Z from the grip */
(function(){
  let g=M.katana=new THREE.Group();
  mesh(boxGeo(.12,.12,.55),dark(),0,0,0,g);mesh(boxGeo(.36,.3,.06),glow(0x2bff88),0,0,.3,g);
  for(let i=0;i<10;i++){const s=mesh(boxGeo(.055,.17-i*.004,.22),steel(),0,i*i*.0026,.43+i*.21,g);s.rotation.x=-i*.022;mesh(boxGeo(.06,.022,.22),glow(0x8ff3ff),0,-.09,0,s);}
  g=M.claymore=new THREE.Group();
  mesh(boxGeo(.16,.16,.9),dark(),0,0,-.05,g);mesh(boxGeo(1.15,.18,.2),win(),0,0,.45,g);mesh(boxGeo(1.15,.19,.06),blue(),0,0,.52,g);
  mesh(boxGeo(.46,.11,2.1),steel(),0,0,1.6,g);mesh(boxGeo(.13,.13,1.7),blue(),0,0,1.45,g);
  const tip=mesh(new THREE.ConeGeometry(.31,.6,4),steel(),0,0,2.95,g);tip.rotation.x=Math.PI/2;tip.scale.z=.25;
  for(let i=0;i<4;i++)mesh(boxGeo(.18,.15,.18),glow(i%2?0xe0173c:0xff5a78),0,0,.8+i*.4,g);
  g=M.crossbow=new THREE.Group();
  mesh(boxGeo(.2,.18,1.3),mat(0x6a513a,TEX.wood),0,0,.35,g);mesh(boxGeo(.26,.24,.45),win(),0,0,.05,g);
  g.userData.limbs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(0,.06,.95);g.add(l);mesh(boxGeo(.75,.09,.13),blue(),s*.37,0,0,l);mesh(boxGeo(.09,.13,.16),glow(0x2bff88),s*.75,0,0,l);
    const str=mesh(boxGeo(1,.025,.025),glow(0xffffff),0,0,0,g);return{l,str,s};});
  g.userData.bolt=mesh(boxGeo(.07,.07,.95),glow(0xffd23f),0,.14,.72,g);
  g=M.rifle=new THREE.Group();
  mesh(boxGeo(.24,.3,1),win(),0,0,.4,g);mesh(boxGeo(.25,.08,1.02),blue(),0,.14,.4,g);
  mesh(boxGeo(.11,.11,.9),dark(),0,.03,1.3,g);mesh(boxGeo(.19,.19,.2),dark(),0,.03,1.75,g);
  mesh(boxGeo(.18,.24,.45),dark(),0,-.02,-.3,g);mesh(boxGeo(.15,.11,.36),glow(0x2bff88),0,.24,.35,g);
  g.userData.mag=mesh(boxGeo(.16,.5,.28),mat(0x2a2f3a),0,-.35,.5,g);
  g.userData.orb=mesh(new THREE.OctahedronGeometry(.25),glow(0x8ff3ff),0,.03,2,g);g.userData.orb.visible=false;
  g=M.shotgun=new THREE.Group();
  mesh(boxGeo(.3,.26,.6),mat(0x6a513a,TEX.wood),0,0,.05,g);mesh(boxGeo(.34,.24,.5),win(),0,.02,.5,g);mesh(boxGeo(.35,.07,.51),blue(),0,.14,.5,g);
  for(const s of [-1,1])mesh(boxGeo(.14,.14,1),dark(),s*.09,.05,1.2,g);
  g.userData.pump=mesh(boxGeo(.4,.16,.36),mat(0x8a3a2a,TEX.wood),0,-.07,.95,g);
  g=M.scythe=new THREE.Group();
  mesh(boxGeo(.12,.12,2.5),mat(0x2a2f3a),0,0,.65,g);mesh(boxGeo(.26,.26,.22),win(),0,0,1.85,g);
  for(let i=0;i<7;i++){const s=mesh(boxGeo(.3,.07,.3-i*.03),steel(),-.2-i*.24,0,1.95-i*i*.022,g);s.rotation.y=-i*.11;mesh(boxGeo(.3,.075,.05),glow(0xff2a5f),0,0,-.14+i*.015,s);}
  g=M.disc=new THREE.Group();
  mesh(boxGeo(.22,.14,.3),win(),0,-.08,0,g);g.userData.disc=discModel(g,.34);g.userData.disc.position.z=.34;
  for(const k in M){hold.add(M[k]);M[k].visible=false;}
  M.katana.visible=true;
})();

const curW=()=>WEP[W.cur].id;
function setWeapon(i){
  if(!W.own.includes(i)||i===W.cur)return;
  M[curW()].visible=false;W.cur=i;M[curW()].visible=true;
  W.anim=null;W.sw=0;W.charge=0;W.reload=0;W.cds[curW()]=Math.max(W.cds[curW()],.18);sfx('swap');hud();
}
function cycleWeapon(d){const n=W.own.indexOf(W.cur);setWeapon(W.own[(n+d+W.own.length)%W.own.length]);}
function giveWeapon(i){if(!W.own.includes(i)){W.own.push(i);setWeapon(i);hud();}}
const flat=a=>new THREE.Vector3(Math.sin(a),0,Math.cos(a));
/* hit everything inside a wedge in front of the player */
function sweep(range,half,dmg,knock,up,yaw=P.aim){
  let n=0;cutBullets(range,half,yaw);
  for(const e of enemies){
    if(e.dead)continue;
    const dx=e.pos.x-P.pos.x,dz=e.pos.z-P.pos.z,d=Math.hypot(dx,dz);
    let a=Math.atan2(dx,dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));
    if(d<range+e.r&&(Math.abs(a)<half||d<e.r+1)&&Math.abs(e.pos.y-P.pos.y)<4.5){damageEnemy(e,dmg,new THREE.Vector3(dx,0,dz).normalize(),knock,up);n++;}
  }
  return n;
}
function deflect(range){
  for(const s of shots){
    if(s.mine||s.m.position.distanceTo(P.pos.clone().setY(P.pos.y+1))>range)continue;
    s.mine=true;s.life=3;const sp=s.v.length()*2.2;s.v.copy(P.aimPoint.clone().sub(s.m.position).normalize().multiplyScalar(sp));
    s.m.material=glow(0x2bff88);burst(s.m.position,0xffffff,8,9,.15,.2);sfx('ricochet');hitstop(.06);FX.flash=.5;
  }
}
function start(name,dur,data){W.anim=Object.assign({name,dur,t:0,done:false},data||{});}

/* move the player up to `len` along dir in small steps, following the ground; walls stop it. returns the distance covered */
function dashCut(dir,len){
  const p=P.pos;let done=0,step=0;
  while(done<len){
    const d=Math.min(.4,len-done);let x=p.x+dir.x*d,z=p.z+dir.z*d;
    if(!inArenaZone(p.z)){x=clamp(x,BOUNDS.x0,BOUNDS.x1);z=clamp(z,BOUNDS.z0,BOUNDS.z1);}   // the boss arenas sit outside these borders
    const g=groundH(x,z);
    let y=p.y;if(g>-50)y=P.grounded?(g>y-1.2?g:y):Math.max(y,g);   // hug slopes, never end up beneath them
    if(boxes.some(b=>x>b.x0-P.r&&x<b.x1+P.r&&z>b.z0-P.r&&z<b.z1+P.r&&y+.55<b.y1&&y+P.h>b.y0))break;
    p.set(x,y,z);done+=d;cutBullets(2.2);if(++step%3===0)ghostFx(3);
  }
  return done;
}
/* ---- shooting ---- */
function muzzle(){return P.pos.clone().add(flat(P.aim).multiplyScalar(1.9)).setY(P.pos.y+1.2);}
function chest(){return P.pos.clone().setY(P.pos.y+1.2);}
/* first enemy a ray would hit, and how far */
function rayEnemies(o,dir,max){
  const hits=[];
  for(const e of enemies){
    if(e.dead)continue;const to=centerOf(e).sub(o),t=to.dot(dir);
    if(t<0||t>max)continue;
    if(to.addScaledVector(dir,-t).length()<e.r+.3)hits.push({e,t});
  }
  return hits.sort((a,b)=>a.t-b.t);
}
function hitscan(dir,dmg,pierce,color,width,range=90,knock=3){
  const o=chest(),max=Math.min(range,rayWorld(o,dir,range)),hits=rayEnemies(o,dir,max);
  const used=pierce?hits:hits.slice(0,1),end=o.clone().addScaledVector(dir,!pierce&&used.length?used[0].t:max);
  for(const h of used)damageEnemy(h.e,dmg,dir.clone().setY(0).normalize(),pierce?16:knock);
  lineFx(muzzle(),end,color,width,pierce?.3:.07);
  if(!used.length||pierce)burst(end,0xffe9a0,4,7,.12,.22);
}
function aimVec(spread=0){
  const d=P.aimPoint.clone().sub(chest()).normalize();
  d.x+=rnd(-spread,spread);d.z+=rnd(-spread,spread);return d.normalize();
}
function fireBolt(dir,boom){
  const m=new THREE.Group();mesh(GEO.boltShaft,glow(boom?0xff5a2a:0xffd23f),0,0,0,m);mesh(GEO.boltFin,glow(0xffffff),0,0,-.65,m);
  m.position.copy(chest()).addScaledVector(dir,1);m.lookAt(m.position.clone().add(dir));scene.add(m);
  W.bolts.push({m,v:dir.clone().multiplyScalar(85),life:1.6,boom,hit:new Set()});
}
function explode(p){
  sfx('boom',p.x,p.z);ringFx(p.x,p.y,p.z,0xff8a2a,5,.35);burst(p,0xff8a2a,24,13,.3,.6);burst(p,0xffe9a0,10,9,.2,.4);shake(.45);FX.flash=.4;
  areaDamage(new THREE.Vector3(p.x,Math.max(0,p.y-1),p.z),4,45,12);
}
function updateBolts(dt){
  for(let i=W.bolts.length-1;i>=0;i--){
    const b=W.bolts[i],p=b.m.position,d=b.v.clone().normalize(),step=b.v.length()*dt;
    b.life-=dt;
    if(b.stuck){if(b.life<=0){scene.remove(b.m);W.bolts.splice(i,1);}continue;}
    const wall=rayWorld(p,d,step+.1),end=p.clone().addScaledVector(d,Math.min(step,wall));
    let gone=b.life<=0;
    for(const e of enemies){
      if(e.dead||b.hit.has(e))continue;
      const to=centerOf(e).sub(p),t=clamp(to.dot(d),0,p.distanceTo(end));
      if(to.addScaledVector(d,-t).length()<e.r+.45){
        b.hit.add(e);
        if(b.boom){explode(centerOf(e));gone=true;break;}
        damageEnemy(e,60,d.clone().setY(0).normalize(),28);hitstop(.05);   // bolts pierce and launch
      }
    }
    p.copy(end);
    if(!gone&&wall<=step){if(b.boom){explode(p);gone=true;}else{burst(p,0xffd23f,8,7,.14,.3);b.stuck=true;b.life=2.5;continue;}}
    if(Math.random()<.7)spawn(p.x,p.y,p.z,0,0,0,b.boom?0xff8a2a:0xfff2b0,.14,.16,0,false);
    if(gone){scene.remove(b.m);W.bolts.splice(i,1);}
  }
}
/* ---- discs: bounce from enemy to enemy, or circle you as a shield ---- */
function throwDisc(dir,orbit){
  const m=discModel(scene,.42);m.position.copy(chest()).addScaledVector(dir,.8);
  W.discs.push({m,v:dir.clone().multiplyScalar(42),life:orbit?4:1.6,orbit,hit:new Map(),bounces:3,a:Math.atan2(dir.x,dir.z)});
}
function updateDiscs(dt){
  for(let i=W.discs.length-1;i>=0;i--){
    const d=W.discs[i],p=d.m.position;d.life-=dt;d.m.rotation.y+=dt*30;
    for(const [e,t] of d.hit)if(t>0)d.hit.set(e,t-dt);
    let gone=d.life<=0;
    if(d.orbit){
      d.a+=dt*7.5;p.set(P.pos.x+Math.sin(d.a)*2.6,P.pos.y+1.1,P.pos.z+Math.cos(d.a)*2.6);
      for(const e of enemies)if(!e.dead&&!(d.hit.get(e)>0)&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<e.r+.55){damageEnemy(e,14,new THREE.Vector3(e.pos.x-P.pos.x,0,e.pos.z-P.pos.z).normalize(),10);d.hit.set(e,.5);}
      for(let k=bullets.length-1;k>=0;k--){const b=bullets[k];if(Math.hypot(b.x-p.x,b.z-p.z)<1){burst(p,0xffffff,5,7,.15,.2);bullets.splice(k,1);}}
      for(let k=shots.length-1;k>=0;k--){const s=shots[k];if(!s.mine&&s.m.position.distanceTo(p)<1){burst(p,0xffffff,8,8,.15,.25);scene.remove(s.m);shots.splice(k,1);sfx('ricochet');}}
    }else{
      const dir=d.v.clone().normalize(),step=d.v.length()*dt,wall=rayWorld(p,dir,step+.2);
      if(wall<step+.19){ // ricochet off the wall
        const nx=rayWorld(p,new THREE.Vector3(Math.sign(dir.x),0,0),.8)<.8,nz=rayWorld(p,new THREE.Vector3(0,0,Math.sign(dir.z)),.8)<.8;
        if(nx||!nz)d.v.x*=-1;if(nz)d.v.z*=-1;d.v.y=0;d.bounces--;sfx('ricochet',p.x,p.z);burst(p,0x8ff3ff,6,7,.13,.25);
      }else p.addScaledVector(d.v,dt);
      for(const e of enemies){
        if(e.dead||d.hit.has(e))continue;
        const c=centerOf(e);if(c.distanceTo(p)>e.r+.75)continue;
        damageEnemy(e,38,dir.clone().setY(0).normalize(),8);d.hit.set(e,9);d.bounces--;
        let next=null,nd=14;for(const o of enemies){if(o.dead||d.hit.has(o))continue;const dd=centerOf(o).distanceTo(c);if(dd<nd){nd=dd;next=o;}}
        if(next){d.v.copy(centerOf(next).sub(p).normalize().multiplyScalar(48));d.life=1;}else gone=true;
        break;
      }
      if(d.bounces<0)gone=true;
    }
    if(Math.random()<.5)spawn(p.x,p.y,p.z,0,0,0,0x8ff3ff,.12,.15,0,false);
    if(gone){burst(p,0xdfe8f5,8,7,.14,.3);scene.remove(d.m);W.discs.splice(i,1);}
  }
}
/* ---- the thrown scythe: goes out, hangs, comes back ---- */
function updateThrown(dt){
  const s=W.thrown;if(!s)return;
  s.t+=dt;const k=s.t/1.1,out=Math.sin(Math.min(1,k)*Math.PI);
  s.m.position.set(P.pos.x+s.dir.x*out*14,P.pos.y+1.1,P.pos.z+s.dir.z*out*14);s.m.rotation.y+=dt*24;
  const phase=k<.5?0:1;
  for(const e of enemies){
    if(e.dead||s.hit.get(e)===phase||Math.hypot(e.pos.x-s.m.position.x,e.pos.z-s.m.position.z)>e.r+2)continue;
    s.hit.set(e,phase);damageEnemy(e,35,new THREE.Vector3(P.pos.x-e.pos.x,0,P.pos.z-e.pos.z).normalize(),12);hitstop(.03);
  }
  if(Math.random()<.8)spawn(s.m.position.x+rnd(-1,1),s.m.position.y,s.m.position.z+rnd(-1,1),0,0,0,0xff2a5f,.14,.18,0,false);
  if(k>=1){scene.remove(s.m);W.thrown=null;M.scythe.visible=curW()==='scythe';sfx('swap');}
}

/* ---- primary attacks ---- */
function casing(){const s=flat(P.aim+Math.PI/2),m=muzzle(),f=flat(P.aim);spawn(m.x-f.x,m.y,m.z-f.z,s.x*5+rnd(-1,1),rnd(3,6),s.z*5+rnd(-1,1),0xffc04a,.14,.8);}
function muzzleFlash(size){
  const m=muzzle();const q=mesh(new THREE.OctahedronGeometry(.45*size),glow(0xfff2b0,{transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}),m.x,m.y,m.z);
  q.rotation.set(rnd(0,3),rnd(0,3),0);fade(q,.06);burst(m,0xffd060,3,9,.12,.15,flat(P.aim));
}
function needAmmo(){const id=curW();if(W.reload>0)return true;if(!W.ammo[id]){reload();return true;}return false;}
function primary(){
  const id=curW();
  if(W.cds[id]>0)return;
  if(id==='katana'){
    const step=W.comboT>0?(W.combo+1)%3:0;W.combo=step;W.comboT=.8;
    start('k'+step,step===2?.36:.21);W.cds[id]=step===2?.45:.22;sfx('slash');
    P.vel.addScaledVector(flat(P.aim),step===2?9:5);
  }else if(id==='claymore'){
    if(!P.grounded&&P.pos.y-floorBelow()>2.2){P.slam=true;P.vel.set(flat(P.aim).x*10,-CFG.slamSpeed,flat(P.aim).z*10);start('plunge',.5,{armor:true});W.cds[id]=.7;sfx('heavy');return;}
    const step=W.comboT>0?(W.combo+1)%3:0;W.combo=step;W.comboT=1.2;
    start('c'+step,step===2?.75:.52,{armor:true});W.cds[id]=step===2?.85:.52;sfx('heavy');
  }else if(id==='crossbow'){
    if(needAmmo())return;
    fireBolt(aimVec(),false);W.ammo.crossbow=0;W.kick=1;W.cds[id]=.2;shake(.25);camKick(P.aim,.5);sfx('bow');
    P.vel.addScaledVector(flat(P.aim),-6);reload();
  }else if(id==='rifle'){
    if(W.charge>0||needAmmo())return;
    hitscan(aimVec(.022),11.5,false,0xfff2b0,.07);W.ammo.rifle--;W.kick=Math.min(1,W.kick+.45);W.cds[id]=.085;shake(.1);camKick(P.aim,.12);muzzleFlash(.8);sfx('shot_rifle',undefined,undefined,.55);casing();
    if(!W.ammo.rifle)reload();
  }else if(id==='shotgun'){
    if(needAmmo())return;
    for(let i=0;i<8;i++){const d=aimVec();d.applyAxisAngle(_up,rnd(-.17,.17));hitscan(d,9.5,false,0xffd060,.05,17,5);}
    W.ammo.shotgun--;W.kick=1.6;W.cds[id]=.75;shake(.4);camKick(P.aim,.9);muzzleFlash(2);sfx('shot_shotgun',undefined,undefined,.8);casing();P.vel.addScaledVector(flat(P.aim),-7);
    if(!W.ammo.shotgun)reload();
  }else if(id==='scythe'){
    if(W.thrown)return;
    const step=W.comboT>0?(W.combo+1)%2:0;W.combo=step;W.comboT=1;
    start('s'+step,.4);W.cds[id]=step?.45:.4;sfx('heavy',undefined,undefined,.7);sfx('slash');
  }else if(id==='disc'){
    throwDisc(aimVec(),false);W.kick=1;W.cds[id]=.43;camKick(P.aim,.2);sfx('slash');sfx('ricochet');
  }
  hud();
}
function reload(){
  const w=WEP[W.cur];if(!w.mag||W.reload>0||W.ammo[w.id]===w.mag)return;
  W.reload=W.reloadMax=w.reload;sfx('reload',undefined,undefined,.8);
}
/* ---- specials (right click), all on a cooldown ---- */
function useSpecial(){const w=WEP[W.cur];W.scds[w.id]=w.scd;hud();}
function special(dt){
  const id=curW(),ready=W.scds[id]<=0&&W.cds[id]<=0;
  if(id==='katana'){
    if(mouse.rp&&ready){start('iai',.55);W.cds[id]=.6;P.lock=.3;P.vel.multiplyScalar(.15);sfx('ui_move');useSpecial();}
  }else if(id==='claymore'){
    if(mouse.r&&ready){W.charge=Math.min(1,W.charge+dt*1.2);if(Math.random()<dt*30){const a=rnd(0,TAU);spawn(P.pos.x+Math.cos(a)*2.5,P.pos.y+.3,P.pos.z+Math.sin(a)*2.5,-Math.cos(a)*7,rnd(2,6),-Math.sin(a)*7,0x2bff88,.18,.3,0,false);}}
    else if(!mouse.r&&W.charge>.25&&ready){start('spin',.55+W.charge*.6,{power:W.charge,next:0,armor:true});W.cds[id]=1;W.charge=0;sfx('heavy');useSpecial();}
    else W.charge=0;
  }else if(id==='crossbow'){
    if(mouse.rp&&ready){for(const s of [-.18,0,.18]){const d=aimVec();d.applyAxisAngle(_up,s);fireBolt(d,true);}W.ammo.crossbow=0;W.kick=1.6;shake(.45);camKick(P.aim,1.1);sfx('bow');sfx('shot_shotgun',undefined,undefined,.4);P.vel.addScaledVector(flat(P.aim),-16);W.reload=W.reloadMax=1.1;sfx('reload');useSpecial();}
  }else if(id==='rifle'){
    if(mouse.r&&ready&&W.reload<=0&&W.ammo.rifle>=8){W.charge=Math.min(1,W.charge+dt*1.4);}
    else if(!mouse.r&&W.charge>.95&&ready&&W.ammo.rifle>=8){hitscan(aimVec(),75,true,0x8ff3ff,.45);W.ammo.rifle-=8;W.charge=0;W.kick=2;W.cds[id]=.3;shake(.7);camKick(P.aim,1.4);hitstop(.06);FX.flash=.6;muzzleFlash(2.4);sfx('shot_marksman');P.vel.addScaledVector(flat(P.aim),-18);ringFx(muzzle().x,muzzle().y,muzzle().z,0x8ff3ff,3);if(!W.ammo.rifle)reload();useSpecial();}
    else W.charge=0;
  }else if(id==='shotgun'){
    if(mouse.rp&&ready&&W.reload<=0&&W.ammo.shotgun>=2){
      for(let i=0;i<16;i++){const d=aimVec();d.applyAxisAngle(_up,rnd(-.3,.3));hitscan(d,8,false,0xff8a2a,.06,14,9);}
      W.ammo.shotgun-=2;W.kick=2.4;W.cds[id]=.6;shake(.8);camKick(P.aim,1.8);hitstop(.07);FX.flash=.6;muzzleFlash(3.2);sfx('shot_shotgun');sfx('boom',undefined,undefined,.5);
      P.vel.copy(flat(P.aim)).multiplyScalar(-30);P.vel.y=7;P.grounded=false;ghostFx(8);if(!W.ammo.shotgun)reload();useSpecial();}
  }else if(id==='scythe'){
    if(mouse.rp&&ready&&!W.thrown){
      const m=M.scythe.clone();m.visible=true;m.position.copy(chest());scene.add(m);W.thrown={m,t:0,dir:flat(P.aim),hit:new Map()};M.scythe.visible=false;sfx('heavy');sfx('slash');useSpecial();}
  }else if(id==='disc'){
    if(mouse.rp&&ready){for(let i=0;i<3;i++)throwDisc(flat(P.aim+i*TAU/3),true);sfx('key_reveal',undefined,undefined,.6);useSpecial();}
  }
}

/* ---- per frame: input, timed hits, animation ---- */
function updateWeapons(dt,t){
  for(const w of WEP){W.cds[w.id]=Math.max(0,W.cds[w.id]-dt);W.scds[w.id]=Math.max(0,W.scds[w.id]-dt);}
  W.comboT=Math.max(0,W.comboT-dt);W.kick*=Math.exp(-12*dt);W.sw=Math.min(1,W.sw+dt*5);
  if(W.reload>0){W.reload-=dt;if(W.reload<=0){W.ammo[curW()]=WEP[W.cur].mag;W.reload=0;sfx('swap',undefined,undefined,.5);hud();}}
  if(!P.dead&&P.lock<=0&&!P.mantle){
    for(let i=0;i<W.own.length;i++)if(pressed['Digit'+(i+1)])setWeapon(W.own[i]);
    if(mouse.wheel)cycleWeapon(Math.sign(mouse.wheel));
    if(pressed.KeyR)reload();
    const id=curW(),auto=id!=='crossbow'||TOUCH.on;
    if(auto?mouse.l||mouse.lp:mouse.lp)primary();
    special(dt);
  }
  rig.position.copy(P.pos);rig.rotation.y=P.aim;rig.visible=!P.dead;
  // rest pose per weapon: where the right hand is, and how the weapon is angled
  const id=curW(),bob=Math.sin(t*3)*.03;
  let px=.45,py=1.05,pz=.3,rx=0,ry=0,rz=0;
  if(id==='katana'){px=.55;py=1.0;pz=.25;rx=.35;ry=.45;}
  if(id==='claymore'){px=.4;py=1.2;pz=.2;rx=-.85;ry=-.3;rz=.5;}
  if(id==='crossbow'){px=.28;py=1.2;pz=.35;}
  if(id==='rifle'||id==='shotgun'){px=.26;py=1.18;pz=.32;}
  if(id==='scythe'){px=.45;py=1.15;pz=.15;rx=-.55;ry=-.5;rz=-.3;}
  if(id==='disc'){px=.55;py=1.15;pz=.3;}
  py-=P.low*.34;
  const a=W.anim;
  if(a){
    a.t+=dt;const k=clamp(a.t/a.dur,0,1),e=ease(k);
    if(a.name==='k0'||a.name==='k1'){
      const dir=a.name==='k0'?1:-1,sw=ease(k*1.6);
      ry=dir*lerp(2.3,-2.3,sw);px=Math.sin(ry)*.75;pz=Math.cos(ry)*.75;py=1.2+dir*lerp(.35,-.35,sw);rx=0;rz=dir*1.4;
      torso.rotation.y=clamp(ry*.35,-.8,.8);
      if(!a.done&&a.t>a.dur*.2){a.done=true;arcFx(P.pos,P.aim,dir*2.1,-dir*2.1,3.8,0xbff8ff);if(sweep(3.7,1.8,26,9,0))hitstop(.04);}
    }else if(a.name==='k2'){
      ry=-e*TAU*1.5+1.5;px=Math.sin(ry)*.75;pz=Math.cos(ry)*.75;py=1.2;rx=0;rz=1.5;
      torso.rotation.y=-e*TAU;
      if(!a.done&&a.t>a.dur*.25){a.done=true;arcFx(P.pos,P.aim,-Math.PI,Math.PI,4.2,0x2bff88,.28);arcFx(P.pos,P.aim,-Math.PI,Math.PI,3,0xffffff,.2,.8);if(sweep(4.2,Math.PI,42,14,7))hitstop(.07);deflect(4.8);shake(.2);}
    }else if(a.name==='iai'){
      if(a.t<.24){ // sheathe and crouch
        px=-.3;py=.85;pz=.15;ry=-1.3;rx=.15;torso.position.y-=.3*Math.min(1,a.t*8);
        if(Math.random()<dt*40)spawn(P.pos.x+rnd(-1,1),P.pos.y+rnd(.3,2),P.pos.z+rnd(-1,1),0,3,0,0x8ff3ff,.12,.2,0,false);
      }else{
        if(!a.done){
          a.done=true;const dir=flat(P.aim),from=P.pos.clone(),o=from.clone().setY(P.pos.y+1.1);
          const dist=dashCut(dir,13);P.iT=Math.max(P.iT,.35);P.last.copy(P.pos);
          let n=0;for(const en of enemies){if(en.dead)continue;const to=en.pos.clone().sub(from).setY(0),al=clamp(to.dot(dir),0,dist+1.5);if(to.addScaledVector(dir,-al).length()<en.r+1.6&&Math.abs(en.pos.y-from.y)<4){damageEnemy(en,60,dir,6,9);n++;}}
          lineFx(o,P.pos.clone().setY(o.y),0xffffff,.3,.4);lineFx(o.clone().setY(o.y+.4),P.pos.clone().setY(o.y-.4),0x8ff3ff,.12,.5);
          sfx('iaido');shake(.5);FX.punch=8;FX.flash=.5;hitstop(n?.13:.05);FX.slow=n?.25:0;
        }
        ry=-1.9;px=Math.sin(ry)*.75;pz=Math.cos(ry)*.75;py=1.3;rx=-.2;rz=1.5;torso.rotation.y=-.7;
      }
    }else if(a.name==='c0'||a.name==='c1'){
      const dir=a.name==='c0'?1:-1,wind=clamp(k/.38,0,1),sw=ease((k-.38)/.3);
      ry=dir*(k<.38?lerp(.8,2.5,ease(wind)):lerp(2.5,-2.4,sw));px=Math.sin(ry)*.7;pz=Math.cos(ry)*.7;py=1.15;rx=k<.38?-.5*wind:0;rz=dir*1.4;
      torso.rotation.y=clamp(ry*.45,-1,1);
      if(!a.done&&k>.45){a.done=true;arcFx(P.pos,P.aim,dir*2.3,-dir*2.3,5,0xffffff,.25,1.1,.6);arcFx(P.pos,P.aim,dir*2,-dir*2,4.1,0x2b6bff,.3,1.0,.3);P.vel.addScaledVector(flat(P.aim),8);if(sweep(5,2,52,18,0)){hitstop(.09);shake(.45);camKick(P.aim+Math.PI,.6);}}
    }else if(a.name==='c2'){ // overhead slam
      const up=clamp(k/.45,0,1),down=clamp((k-.45)/.14,0,1);
      px=.15;pz=.45-(1-down)*.5;py=lerp(1.3,2.25,ease(up))-down*1.3;rx=k<.45?lerp(-.8,-2,ease(up)):lerp(-2,.45,down*down);ry=0;
      if(!a.done&&k>.59){
        a.done=true;const c=P.pos.clone().addScaledVector(flat(P.aim),3);
        sfx('slam');shake(.9);FX.punch=6;hitstop(.1);ringFx(c.x,c.y+.15,c.z,0xffffff,6.5,.4);ringFx(c.x,c.y+.1,c.z,0x2bff88,4.5,.5);burst(c.clone().setY(c.y+.3),0x9fb4c8,26,13,.35,.7);
        for(let i=1;i<5;i++){const q=P.pos.clone().addScaledVector(flat(P.aim),i*1.5);burst(q.setY(q.y+.2),0xffffff,4,5,.3,.45);}
        areaDamage(c,4.2,90,15);
      }
    }else if(a.name==='plunge'){
      px=0;py=1.1;pz=.6;rx=1.45;ry=0;
      if(!a.done&&P.grounded){a.done=true;a.t=a.dur*.7;const c=P.pos.clone().addScaledVector(flat(P.aim),2);areaDamage(c,5.5,65,17);ringFx(c.x,c.y+.2,c.z,0x2b6bff,8,.5);FX.punch=7;}
      if(!a.done)a.t=Math.min(a.t,a.dur*.6);
    }else if(a.name==='spin'){
      const turns=2+Math.round(a.power*2);ry=-k*TAU*turns;px=Math.sin(ry)*.8;pz=Math.cos(ry)*.8;py=1.15;rx=0;rz=1.5;
      torso.rotation.y=ry;
      a.next-=dt;
      if(a.next<=0&&k<.92){a.next=a.dur/(turns+1);arcFx(P.pos,P.aim+ry,-Math.PI,Math.PI*.8,5,a.power>.9?0x2bff88:0xffffff,.22,1.1,.45);sweep(5,Math.PI,18+a.power*10,11,a.power>.9?8:0,P.aim);deflect(5);sfx('heavy',undefined,undefined,.6);shake(.2);}
      if(Math.random()<dt*50)burst(P.pos,0x9fb4c8,2,8,.16,.3);
    }else if(a.name==='s0'||a.name==='s1'){ // scythe: wide hooking sweeps
      const dir=a.name==='s0'?1:-1,sw=ease(k*1.5);
      ry=dir*lerp(2.6,-2.6,sw);px=Math.sin(ry)*.7;pz=Math.cos(ry)*.7;py=1.15;rx=0;rz=dir*.15;
      torso.rotation.y=clamp(ry*.4,-.9,.9);
      if(!a.done&&a.t>a.dur*.28){a.done=true;arcFx(P.pos,P.aim,dir*2.5,-dir*2.5,4.8,0xff2a5f,.26,1.1,.45);arcFx(P.pos,P.aim,dir*2.5,-dir*2.5,4.9,0xffffff,.16,1.15,.12);if(sweep(4.8,2.4,dir>0?40:44,-9,0))hitstop(.055);}
    }
    if(a.t>=a.dur)W.anim=null;
  }else torso.rotation.y=lerp(torso.rotation.y%TAU,0,damp(16,dt));

  if(W.charge>0){
    if(id==='claymore'){ry=-1.6-.9*W.charge;rx=-.3;px=-.2;pz=.1;py=1.15+Math.sin(t*60)*.04*W.charge;torso.rotation.y=.8*W.charge;}
    else pz-=.1*W.charge;
  }
  // recoil and reload flourishes
  const gun=id==='rifle'||id==='crossbow'||id==='shotgun';
  if(gun){
    pz-=W.kick*.22;rx-=W.kick*.2;
    const rk=W.reload>0?1-W.reload/W.reloadMax:1;
    if(id==='rifle'){
      const u=M.rifle.userData;
      u.orb.visible=W.charge>0;u.orb.scale.setScalar(.3+W.charge*1.6+Math.sin(t*50)*.1);u.orb.rotation.y=t*9;
      if(W.reload>0){rz=ease(clamp((rk-.55)/.4,0,1))*TAU;rx+=Math.sin(rk*Math.PI)*.4;
        u.mag.position.y=rk<.3?-.35-rk*7:rk<.55?lerp(-2.3,-.35,ease((rk-.3)/.25)):-.35;}
      else u.mag.position.y=-.35;
    }else if(id==='shotgun'){
      const u=M.shotgun.userData,cyc=W.cds.shotgun;
      u.pump.position.z=.95-(cyc>.1&&cyc<.5?Math.sin((cyc-.1)/.4*Math.PI)*.35:0);
      if(W.reload>0){rx+=.45+Math.sin(rk*TAU*3)*.12;rz=-.5*Math.sin(rk*Math.PI);u.pump.position.z=.95-Math.abs(Math.sin(rk*TAU*3))*.3;}
    }else{
      const u=M.crossbow.userData;
      const drawn=W.reload>0?ease(clamp(rk/.6,0,1)):W.ammo.crossbow?1:0;
      for(const q of u.limbs){
        q.l.rotation.y=q.s*(.12+drawn*.42);
        const tipx=q.s*.75*Math.cos(q.l.rotation.y*q.s),tipz=.95-.75*Math.sin(q.l.rotation.y*q.s),nockz=lerp(.9,.3,drawn);
        q.str.position.set(tipx/2,.08,(tipz+nockz)/2);q.str.scale.x=Math.hypot(tipx,tipz-nockz);q.str.rotation.y=Math.atan2(-(tipz-nockz),tipx);
      }
      u.bolt.visible=W.ammo.crossbow>0||(W.reload>0&&rk>.55);
      u.bolt.position.y=W.reload>0?.14+(1-ease(clamp((rk-.55)/.35,0,1)))*1.2:.14;
      if(W.reload>0){rx+=Math.sin(rk*Math.PI)*.35;rz=Math.sin(rk*Math.PI)*-.5;}
    }
  }
  if(id==='disc'){const u=M.disc.userData;u.disc.rotation.y=t*14;u.disc.scale.setScalar(W.cds.disc>0?clamp(1-W.cds.disc/.4,.01,1):1);px+=W.kick*.1;pz+=W.kick*.5;}
  if(P.mantle){px=.4;py=1.7;pz=.45;rx=-1.1;}
  // idle: bring the weapon up and turn it over, or lay it down while sitting
  if(!W.anim){
    const k=inspectK();
    if(k>0){const turn=Math.sin(P.inspect*2.2);
      px=lerp(px,.5,k);py=lerp(py,1.38,k);pz=lerp(pz,.62,k);rx=lerp(rx,-.22,k);ry=lerp(ry,-1.3,k);rz=lerp(rz,turn*1.2,k);}
    if(P.sit>0){const q=P.sit;px=lerp(px,1.05,q);py=lerp(py,.12,q);pz=lerp(pz,-.35,q);rx=lerp(rx,0,q);ry=lerp(ry,.22,q);rz=lerp(rz,Math.PI/2,q);}
  }
  // swap flourish: spins in from behind
  const s=ease(W.sw);
  hold.position.set(px*s,py+(W.anim?0:bob)+(1-s)*1.2,pz*s);
  hold.rotation.set(rx+(1-s)*-4,ry,rz,'YXZ');
  hold.scale.setScalar(.4+.6*s);
  updateBolts(dt);updateDiscs(dt);updateThrown(dt);updateLaser(t);
}
/* ---- laser sights on the two long range weapons ---- */
const laser=new THREE.Mesh(boxGeo(1,1,1),glow(0xff2a5f,{transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));
const laserDot=new THREE.Mesh(new THREE.OctahedronGeometry(.17),glow(0xff2a5f,{depthWrite:false}));
scene.add(laser,laserDot);
function updateLaser(t){
  const id=curW(),on=(id==='rifle'||id==='crossbow')&&!P.dead&&!P.mantle;
  laser.visible=laserDot.visible=on;if(!on)return;
  const o=chest(),dir=aimVec();
  let max=rayWorld(o,dir,70);const hit=rayEnemies(o,dir,max)[0];if(hit)max=Math.max(.5,hit.t-hit.e.r);
  const from=muzzle(),end=o.clone().addScaledVector(dir,max),len=Math.max(.01,from.distanceTo(end));
  const col=id==='rifle'?0xff2a5f:0x2bff88;laser.material.color.setHex(col);laserDot.material.color.setHex(col);
  laser.visible=max>1.9;
  laser.position.copy(from).add(end).multiplyScalar(.5);laser.lookAt(end);laser.scale.set(.04,.04,len);
  laserDot.position.copy(end);laserDot.scale.setScalar((hit?1.7:1)+Math.sin(t*18)*.15);
}
