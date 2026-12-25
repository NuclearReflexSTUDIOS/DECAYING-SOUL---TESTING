'use strict';
/* ============ PLAYER: movement and the pill body ============ */
const P={
  pos:new THREE.Vector3(0,0,0),vel:new THREE.Vector3(),r:.6,h:2,grounded:true,wall:null,
  hp:100,maxHp:100,dashes:3,dashT:0,dashDir:new THREE.Vector3(),afterDash:0,coyote:0,buffer:0,
  mantle:null,last:new THREE.Vector3(),crouch:false,low:0,idle:0,sit:0,inspect:0,nextInspect:7,slam:false,iT:0,flip:0,squash:0,step:0,aim:0,aimDir:new THREE.Vector3(0,0,1),
  safe:new THREE.Vector3(),safeT:0,dead:0,lock:0,run:null,best:null,ghostT:0,bytes:60,hpUps:0
};
function warp(x,y,z){P.pos.set(x,y,z);P.vel.set(0,0,0);P.safe.copy(P.pos);P.mantle=null;P.dashT=0;P.slam=false;P.crouch=false;P.low=0;P.sit=0;P.idle=0;P.inspect=0;P.last.copy(P.pos);camSnap=true;}
let camSnap=true;

function hurtPlayer(dmg,from){
  if(P.iT>0||P.dead||P.dashT>0)return;
  P.hp-=dmg*(W.anim&&W.anim.armor?.6:1);P.iT=.6;FX.hurt=1;shake(.6);hitstop(.05);sfx('hurt');
  burst(P.pos.clone().setY(P.pos.y+1.2),0xe0173c,14,8,.18,.5);
  if(from){const d=P.pos.clone().sub(from).setY(0).normalize();P.vel.addScaledVector(d,10);}
  if(P.hp<=0){P.hp=0;P.dead=1.6;sfx('death');burst(P.pos.clone().setY(1),0x2b6bff,60,14,.3,1);gibs(P.pos,0xc3c3c3,14,12);FX.glitch=1.4;body.visible=false;}
}
function healPlayer(v){P.hp=Math.min(P.maxHp,P.hp+v);}

/* camera-relative wish direction from WASD */
function wishDir(yaw){
  const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  if(stick.x||stick.y){const v=new THREE.Vector3(stick.x*Math.cos(yaw)-stick.y*Math.sin(yaw),0,-stick.x*Math.sin(yaw)-stick.y*Math.cos(yaw));return v.normalize();}
  const v=new THREE.Vector3(r*Math.cos(yaw)-f*Math.sin(yaw),0,-r*Math.sin(yaw)-f*Math.cos(yaw));
  return v.lengthSq()>0?v.normalize():v;
}
function updatePlayer(dt,t,camYaw){
  if(P.dead){P.dead-=dt;if(P.dead<=0){P.dead=0;P.hp=P.maxHp;body.visible=true;warp(0,0,0);P.iT=1.5;sfx('respawn');resetEnemies();}return;}
  P.iT=Math.max(0,P.iT-dt);P.chill=Math.max(0,(P.chill||0)-dt);const runSpd=CFG.run*(P.chill>0?.55:1);P.afterDash=Math.max(0,P.afterDash-dt);
  if(P.dashes<3){const before=Math.floor(P.dashes);P.dashes=Math.min(3,P.dashes+dt/CFG.dashRegen);if(Math.floor(P.dashes)>before)sfx('ui_move',undefined,undefined,.5);}
  const locked=P.lock>0;if(locked)P.lock-=dt;
  const wish=locked?new THREE.Vector3():wishDir(camYaw),v=P.vel;
  if(P.mantle){updateMantle(dt);parkourTimer(dt);return;}
  P.coyote=P.grounded?CFG.coyote:Math.max(0,P.coyote-dt);
  P.buffer=!locked&&pressed.Space?CFG.buffer:Math.max(0,P.buffer-dt);
  let hs=Math.hypot(v.x,v.z);

  /* dash */
  if(!locked&&(pressed.ShiftLeft||pressed.ShiftRight)&&P.dashes>=1&&P.dashT<=0){
    P.dashes-=1;P.dashT=CFG.dashTime;P.dashDir.copy(wish.lengthSq()?wish:P.aimDir);
    P.slam=false;sfx('dash');shake(.15);ringFx(P.pos.x,P.pos.y+.2,P.pos.z,0x27d8ff,3);
  }
  /* crouch / slam */
  const low=!locked&&keys.KeyC,lowNew=!locked&&pressed.KeyC;
  if(lowNew&&!P.grounded&&!P.slam){P.slam=true;P.dashT=0;v.set(0,-CFG.slamSpeed,0);sfx('heavy');}
  P.crouch=low&&P.grounded&&!P.slam&&P.dashT<=0;

  if(P.dashT>0){
    P.dashT-=dt;v.set(P.dashDir.x*CFG.dashSpeed,0,P.dashDir.z*CFG.dashSpeed);
    P.ghostT-=dt;if(P.ghostT<=0){P.ghostT=.018;ghostFx(3);}
    if(P.dashT<=0){const s=CFG.run*1.25;v.x=P.dashDir.x*s;v.z=P.dashDir.z*s;P.afterDash=.14;}
  }else if(P.crouch){
    // no momentum carried into a crouch: you simply drop to a sneaking walk
    const tx=wish.x*CFG.crouchSpeed,tz=wish.z*CFG.crouchSpeed,dx=tx-v.x,dz=tz-v.z,d=Math.hypot(dx,dz),m=CFG.groundAccel*2*dt;
    if(d<=m){v.x=tx;v.z=tz;}else{v.x+=dx/d*m;v.z+=dz/d*m;}
  }else{
    if(P.grounded){
      // quick to reach run speed, momentum above it bleeds off instead of vanishing
      const tx=wish.x*Math.max(runSpd,hs-CFG.friction*.45*dt),tz=wish.z*Math.max(runSpd,hs-CFG.friction*.45*dt);
      const dx=tx-v.x,dz=tz-v.z,d=Math.hypot(dx,dz),m=(wish.lengthSq()?CFG.groundAccel:CFG.friction)*dt;
      if(d<=m){v.x=tx;v.z=tz;}else{v.x+=dx/d*m;v.z+=dz/d*m;}
    }else if(wish.lengthSq()){
      const cap=Math.max(CFG.run,hs);v.x+=wish.x*CFG.airAccel*dt;v.z+=wish.z*CFG.airAccel*dt;
      const n=Math.hypot(v.x,v.z);if(n>cap){v.x*=cap/n;v.z*=cap/n;}
    }
  }

  /* jumping (Space next to a low ledge vaults it) */
  if(P.buffer>0){
    const ledge=P.grounded&&findLedge(P,wish.lengthSq()?wish:P.aimDir);
    if(ledge){P.buffer=0;startMantle(ledge);return;}
    if(P.coyote>0||P.dashT>0){
      const long=P.dashT>0||P.afterDash>0;
      if(long){const d=P.dashDir;v.x=d.x*CFG.dashJump;v.z=d.z*CFG.dashJump;P.dashT=0;P.afterDash=0;P.flip=1;ringFx(P.pos.x,P.pos.y+.1,P.pos.z,0x2bff88,5);sfx('pad',undefined,undefined,.5);}
      v.y=CFG.jump*(long?.95:1);P.grounded=false;P.coyote=0;P.buffer=0;P.crouch=false;P.squash=-.3;sfx('jump');
      burst(P.pos,0x9fb4c8,6,4,.14,.3);
    }
  }

  /* gravity */
  if(P.dashT<=0&&!P.slam){v.y-=CFG.gravity*(v.y>0&&!keys.Space?1.5:1)*dt;v.y=Math.max(v.y,-50);}
  const wasSlam=P.slam;
  P.last.copy(P.pos);
  moveBody(P,dt);
  hs=Math.hypot(v.x,v.z);

  /* any fast movement leaves windows behind */
  if(P.dashT<=0&&(hs>CFG.run*1.3||P.slam)){P.ghostT-=dt;if(P.ghostT<=0){P.ghostT=.035;ghostFx(P.slam?3:1);}}

  /* mantle: push into a ledge while airborne */
  if(!P.grounded&&!P.slam&&wish.lengthSq()&&v.y<9){
    const ledge=findLedge(P,wish);
    if(ledge){startMantle(ledge);return;}
  }

  /* landing */
  if(P.grounded){
    if(wasSlam){P.slam=false;shake(.8);sfx('slam');ringFx(P.pos.x,P.pos.y+.15,P.pos.z,0xffffff,9,.4);burst(P.pos,0x9fb4c8,26,12,.3,.6);areaDamage(P.pos,7,35,16);P.squash=.55;}
    else if(P.landed){P.squash=clamp(P.landed/45,0,.45);SNOW.stamp(P.pos.x,P.pos.z,1+P.landed/22,.95);sfx('land');burst(P.pos,0x9fb4c8,5,4,.12,.3);}
    // remember a safe spot only if there is solid footing all around
    P.safeT-=dt;
    if(P.safeT<=0&&[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].every(([a,b])=>solidUnder(P.pos.x+a,P.pos.y,P.pos.z+b))){P.safe.copy(P.pos);P.safeT=.15;}
    if(hs>(P.crouch?3:6)){P.step-=dt*hs;if(P.step<=0){P.step=P.crouch?3:4.2;sfx('step',undefined,undefined,P.crouch?.3:.7);}}
  }
  if(P.pos.y<-11){P.pos.copy(P.safe);P.vel.set(0,0,0);P.slam=false;P.iT=.8;FX.glitch=.7;sfx('fall');camSnap=true;hurtFall();}

  /* leave tracks in the snow */
  if(P.grounded&&Math.abs(P.pos.y-terrainH(P.pos.x,P.pos.z))<.3&&Math.hypot(P.pos.x-P.last.x,P.pos.z-P.last.z)<6){
    const r=P.dashT>0?1.05:P.crouch?.9:.75;
    snowTrail(P.last,P.pos,r,P.dashT>0?.95:.82);
    const s=SNOW.at(P.pos.x,P.pos.z);
    if(s.depth>.15&&hs>5&&Math.random()<dt*(P.dashT>0?90:14))spawn(P.pos.x+rnd(-.5,.5),P.pos.y+.4,P.pos.z+rnd(-.5,.5),v.x*.15+rnd(-3,3),rnd(2,6),v.z*.15+rnd(-3,3),0xeef4ff,.18,.45);
  }
  parkourTimer(dt);
}
function startMantle(l){
  const rise=l.y-P.pos.y;
  P.mantle={t:0,dur:.2+rise*.05,from:P.pos.clone(),to:new THREE.Vector3(l.x,l.y,l.z),speed:Math.max(CFG.run*.8,Math.hypot(P.vel.x,P.vel.z)*.7),dx:-l.nx,dz:-l.nz};
  P.vel.set(0,0,0);P.dashT=0;P.slam=false;P.crouch=false;P.grounded=false;P.flip=0;sfx('land',undefined,undefined,.8);sfx('jump',undefined,undefined,.6);
  burst(new THREE.Vector3(P.pos.x-l.nx*.6,l.y,P.pos.z-l.nz*.6),0xffd23f,8,6,.14,.35);
}
/* first go up the face, then roll forward over the lip */
function updateMantle(dt){
  const m=P.mantle;m.t+=dt;const k=clamp(m.t/m.dur,0,1),up=ease(k/.65),fwd=clamp((k-.45)/.55,0,1);
  P.pos.set(lerp(m.from.x,m.to.x,fwd*fwd*(3-2*fwd)),lerp(m.from.y,m.to.y+.05,up),lerp(m.from.z,m.to.z,fwd*fwd*(3-2*fwd)));
  if(k>=1){P.mantle=null;P.pos.copy(m.to);P.vel.set(m.dx*m.speed,0,m.dz*m.speed);P.grounded=true;P.coyote=CFG.coyote;P.squash=.3;P.last.copy(P.pos);}
}
function hurtFall(){P.hp=Math.max(1,P.hp-8);FX.hurt=.7;}
function solidUnder(x,y,z){
  const g=groundH(x,z);if(g>-50&&Math.abs(g-y)<1.2)return true;
  return boxes.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&Math.abs(b.y1-y)<.6);
}
function parkourTimer(dt){
  const x=P.pos.x;
  if(x<PIT.x0-.5){P.run=null;P.ready=true;return;}
  if(P.ready&&x>PIT.x0){P.ready=false;P.run=0;}
  if(P.run!==null){
    P.run+=dt;
    if(x>283&&Math.abs(P.pos.z)<12&&P.grounded){P.best=P.best?Math.min(P.best,P.run):P.run;sfx('key_pick');burst(P.pos,0xffd23f,50,14,.3,1.2);P.run=null;}
  }
}
