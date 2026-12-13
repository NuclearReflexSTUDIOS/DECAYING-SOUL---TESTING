'use strict';
/* ================= PLAYER ================= */
function updatePlayer(dt){
  M.x=cam.x+(mouse.x-W/2)/CFG.zoom;M.y=cam.y+(mouse.y-H/2)/CFG.zoom;
  P.aim=Math.atan2(M.y-P.y,M.x-P.x);
  P.iT=Math.max(0,P.iT-dt);P.spawnT=Math.max(0,P.spawnT-dt);
  if(P.dead){const pc=deathClock;deathClock+=dt;if(pc<1.9&&deathClock>=1.9)sfx('death_screen');return;}
  const lock=P.spawnT>SPAWN_T*.45;
  if(P.spawnT>0&&1-P.spawnT/SPAWN_T<.6){for(let i=0;i<3;i++){const a=rnd(0,TAU),r=rnd(70,140);parts.push({k:'l',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,vx:-Math.cos(a)*420,vy:-Math.sin(a)*420,l:.22,col:Math.random()<.5?COL.c:COL.w});}}
  let ix=lock?0:(pressed('right')?1:0)-(pressed('left')?1:0),iy=lock?0:(pressed('down')?1:0)-(pressed('up')?1:0);
  const il=Math.hypot(ix,iy);if(il>0){ix/=il;iy/=il;}
  // wall-run detection
  P.wr=0;P.wrN=null;
  if(P.dashT<=0&&P.padT<=0&&il>0){
    const c=wallContact(),sp=Math.hypot(P.vx,P.vy);
    if(c){const tan=Math.abs(ix*(-c.ny)+iy*c.nx),toward=ix*c.nx+iy*c.ny;
      if(toward>-.25&&tan>.55&&sp>140){P.wr=c.run?2:1;P.wrN=c;}}
  }
  const bh=lock?false:pressed('boost');
  P.dashCd-=dt;P.padCd-=dt;
  if(bh&&!boostWas&&P.dashCd<=0&&P.energy>=CFG.boostCost&&P.dashT<=0){
    let dx=ix,dy=iy;if(il===0){dx=Math.cos(P.aim);dy=Math.sin(P.aim);}
    P.vx=dx*CFG.boostSpeed;P.vy=dy*CFG.boostSpeed;P.dashT=CFG.boostTime;P.padT=0;P.energy-=CFG.boostCost;sfx('dash');P.dashCd=CFG.boostCooldown+CFG.boostTime;ghostD=99;shake=Math.max(shake,1.5);
  }
  boostWas=bh;
  if(P.dashT>0)P.dashT-=dt;
  else if(P.padT>0)P.padT-=dt;
  else{
    const k=Math.min(1,CFG.accel*dt),ms=CFG.moveSpeed*(P.wr===2?1.7:P.wr===1?1.25:1);
    P.vx+=(ix*ms-P.vx)*k;P.vy+=(iy*ms-P.vy)*k;
    P.energy=Math.min(100,P.energy+CFG.energyRegen*dt);
  }
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  for(let i=0;i<n;i++){P.x+=P.vx*h;P.y+=P.vy*h;pushOut(P,P.r);}
  const sp=Math.hypot(P.vx,P.vy);
  // air / pits
  if(P.dashT>0||P.padT>0||P.wr===2)P.air=.15;else P.air=Math.max(0,P.air-dt);
  const under=tileAt(Math.floor(P.x/T),Math.floor(P.y/T));
  if(under===3){if(P.air<=0)fallPit();}else{P.safeX=P.x;P.safeY=P.y;}
  // wall-run fx
  if(P.wr){
    wrSpark-=dt;if(wrSpark<=0){wrSpark=.045;sfx('wr');const c=P.wrN;parts.push({k:'l',x:P.x+c.nx*(P.r+2),y:P.y+c.ny*(P.r+2),vx:-P.vx*.3+rnd(-60,60),vy:-P.vy*.3+rnd(-60,60),l:.25,col:P.wr===2?COL.y:COL.w});}
  }
  // pads
  if(P.padCd<=0)for(const p of L.pads){
    const tx=P.x/T,ty=P.y/T;
    if(tx>=p.x&&tx<=p.x+p.w&&ty>=p.y&&ty<=p.y+p.h){P.vx=p.dx*1100;P.vy=p.dy*1100;sfx('pad');P.padT=.4;P.padCd=.7;P.dashT=0;ghostD=99;shake=Math.max(shake,2);break;}
  }
  if(P.dashT>0||P.padT>0||P.wr===2){ghostD+=sp*dt;if(ghostD>34){ghostD=0;ghosts.push({x:P.x,y:P.y,l:.28,a:P.aim});}}
  if(sp>20){let d=Math.atan2(P.vy,P.vx)-P.legAng;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;P.legAng+=d*Math.min(1,14*dt);}
  const sg0=Math.sin(P.stride);P.stride+=sp*dt*.065;if(sp>120&&P.dashT<=0&&P.padT<=0&&sg0*Math.sin(P.stride)<0)sfx('step',undefined,undefined,.8);P.sway+=dt*(2+sp*.01);
  for(const c of L.cps){if(Math.hypot(c.x-P.x,c.y-P.y)<54&&(P.cp.x!==c.x||P.cp.y!==c.y)){P.cp={x:c.x,y:c.y};c.flash=1;sfx('checkpoint');setBanner('CHECKPOINT',1.4);}}
  // level logic
  for(const d of L.doors){
    if(!d.open&&d.cond()){d.open=true;sfx('door',(d.x+d.w/2)*T,(d.y+d.h/2)*T);if(d.key)keys.delete(d.key);for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++)L.g[(d.y+j)*L.w+d.x+i]=0;setBanner('DOOR UNLOCKED',1.6);}
  }
  if(L.exit&&L.exit.active!==false){const e=L.exit,tx=P.x/T,ty=P.y/T;if(tx>=e.x&&tx<=e.x+e.w&&ty>=e.y&&ty<=e.y+e.h)loadLevel(e.to,true);}
}
function respawn(){
  P.dead=false;P.hp=MAXHP;P.energy=100;P.x=P.cp.x;P.y=P.cp.y;P.vx=P.vy=0;P.dashT=0;P.padT=0;P.air=0;P.iT=2.2;P.spawnT=SPAWN_T;P.safeX=P.x;P.safeY=P.y;
  bullets.length=0;cam.x=P.x;cam.y=P.y;deathClock=0;fade=.6;
  enemies=enemies.filter(e=>e.tag!=='bossadd');
  for(const e of enemies)if(e.kind==='boss'){e.hp=e.maxhp;e.ph=0;e.active=false;e.burst=0;e.barT=0;e.shown=1;e.ghost=1;}
  sfx('respawn');setBanner('RESPAWNED',1.4);
}
function fallPit(){
  sfx('fall');spark(P.x,P.y,12,COL.r);P.x=P.safeX;P.y=P.safeY;P.vx=P.vy=0;P.dashT=0;P.padT=0;P.iT=.8;hitFlash=.45;P.spawnT=.5;
  setBanner('FELL INTO THE VOID',1.4);
}
function hurtPlayer(a){
  P.hp--;sfx(P.hp<=0?'death':'hurt');P.iT=1;hitFlash=1;shake=Math.max(shake,6);blood(P.x,P.y,null,12,1);addDecal(P.x,P.y,10);
  if(P.hp<=0){
    P.dead=true;deathClock=0;stats.deaths++;
    gore(P.x,P.y,COL.w,9,.9);gore(P.x,P.y,COL.c,3,.8);
  }
}
