'use strict';
/* ================= STEP ================= */
function step(dt){
  time+=dt;
  if(scene==='menu'){menuStep(dt);return;}
  if(!P.dead)stats.t+=dt;
  audioUpdate();
  for(const c of L.cps)c.flash=Math.max(0,c.flash-dt*1.5);
  fireHeld=pressed('fire');
  updatePlayer(dt);
  updateGun(dt);
  updateShooting(dt);
  updateEnemies(dt);
  updateBullets(dt);
  for(let i=items.length-1;i>=0;i--){
    const it=items[i];
    it.cool=Math.max(0,it.cool-dt);it.age+=dt;
    if(it.hidden){if(aliveTag(it.reveal)===0){it.hidden=false;it.age=0;sfx('key_reveal');spark(it.x,it.y,16,KEYC[it.key]||COL.y);setBanner('KEY REVEALED',1.6);}continue;}
    if(it.w==='key'&&!P.dead&&Math.hypot(it.x-P.x,it.y-P.y)<30){keys.add(it.key);sfx('key_pick');items.splice(i,1);spark(it.x,it.y,16,KEYC[it.key]);setBanner('KEY // '+it.key.toUpperCase(),1.6);continue;}
    if(it.rack&&!it.present&&!it.dead){it.rt-=dt;if(it.rt<=0){it.present=true;it.age=0;}}
    if(it.w==='health'&&it.present&&it.cool<=0&&!P.dead&&P.hp<MAXHP&&Math.hypot(it.x-P.x,it.y-P.y)<28){
      P.hp=Math.min(MAXHP,P.hp+2);sfx('heal');spark(it.x,it.y,14,COL.g);setBanner('+HEALTH',1);
      if(it.rack){it.present=false;it.rt=it.rtime;if(--it.uses<=0)it.dead=true;}else items.splice(i,1);
      continue;
    }
    if(Math.abs(it.vx)+Math.abs(it.vy)>5){
      const nx=it.x+it.vx*dt,ny=it.y+it.vy*dt;
      if(solid(Math.floor(nx/T),Math.floor(it.y/T)))it.vx*=-.3;else it.x=nx;
      if(solid(Math.floor(it.x/T),Math.floor(ny/T)))it.vy*=-.3;else it.y=ny;
      const f=Math.exp(-5*dt);it.vx*=f;it.vy*=f;
    }
  }
  for(const d of L.doors)if(d.open)d.anim=Math.min(1,d.anim+dt*2.2);
  for(const s of L.signs){const near=Math.hypot(s.x-P.x,s.y-P.y)<460,len=s.text().length;s.k=near?Math.min(len,s.k+dt*70):Math.max(0,s.k-dt*220);}
  for(let i=tracers.length-1;i>=0;i--){tracers[i].l-=dt;if(tracers[i].l<=0)tracers.splice(i,1);}
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const f=Math.exp(-(p.k==='b'?5:6)*dt);p.vx*=f;p.vy*=f;
    if(p.vr)p.rot+=p.vr*dt;
    if(p.l<=0){if(p.k==='c')sfx('casing',p.x,p.y,.7);if(p.k==='b')addDecal(p.x,p.y,p.s*rnd(1,2));parts.splice(i,1);}
  }
  for(let i=gibs.length-1;i>=0;i--){
    const g=gibs[i];g.l-=dt;
    if(Math.abs(g.vx)+Math.abs(g.vy)>12){
      const nx=g.x+g.vx*dt,ny=g.y+g.vy*dt;
      if(solid(Math.floor(nx/T),Math.floor(g.y/T)))g.vx*=-.4;else g.x=nx;
      if(solid(Math.floor(g.x/T),Math.floor(ny/T)))g.vy*=-.4;else g.y=ny;
      const f=Math.exp(-3.2*dt);g.vx*=f;g.vy*=f;g.rot+=g.vr*dt;g.vr*=f;
      if(Math.random()<dt*10)addDecal(g.x,g.y,rnd(2,5));
    }
    if(g.l<=0)gibs.splice(i,1);
  }
  for(let i=ghosts.length-1;i>=0;i--){ghosts[i].l-=dt;if(ghosts[i].l<=0)ghosts.splice(i,1);}
  shake*=Math.exp(-9*dt);hitFlash=Math.max(0,hitFlash-dt*2.2);banner.t=Math.max(0,banner.t-dt);fade=Math.max(0,fade-dt*1.6);xk*=Math.exp(-12*dt);
  for(let s=0;s<2;s++)slotMix[s]+=((act===s?1:0)-slotMix[s])*(1-Math.exp(-14*dt));
  const tx=P.x+(M.x-P.x)*.18,ty=P.y+(M.y-P.y)*.18,k=1-Math.exp(-9*dt);
  cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;
}
