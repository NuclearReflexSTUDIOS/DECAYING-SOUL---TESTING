'use strict';
/* ================= ENEMIES ================= */
const ECOL={aimed:COL.y,ring:COL.r,spiral:COL.c,none:COL.w,boss:COL.r};
function emit(x,y,a,sp){if(bullets.length<MAXB)bullets.push({x,y,vx:Math.cos(a)*sp*CFG.enemyBulletMul,vy:Math.sin(a)*sp*CFG.enemyBulletMul,g:false,l:7});}
function updateEnemies(dt){
  const sp=CFG.enemySpeed;
  for(const e of enemies){
    e.age+=dt;e.t+=dt*sp;e.flash=Math.max(0,e.flash-dt);e.wob=Math.max(0,e.wob-dt*4);e.rot+=dt*(e.type==='spiral'?2.2:.6);
    const s=e.spec;
    if(e.kind==='orbit'){e.x=e.hx+Math.cos(e.t*s.w)*s.R;e.y=e.hy+Math.sin(e.t*s.w)*s.R;}
    else if(e.kind==='boss'){e.x=e.hx+Math.cos(e.t*.35)*150;e.y=e.hy+Math.sin(e.t*.5)*90;}
    else if(e.kind==='patrol'){const o=Math.sin(e.t*.6)*s.D;e.x=e.hx+s.vx*o;e.y=e.hy+s.vy*o;}
    const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
    if(e.kind==='kite'){
      const want=d<300?-1:d>450?1:0,tang=Math.sin(e.t*.7);
      const tx=dx/d*want*140*sp+(-dy/d)*tang*110*sp,ty=dy/d*want*140*sp+(dx/d)*tang*110*sp;
      e.vx+=(tx-e.vx)*Math.min(1,4*dt);e.vy+=(ty-e.vy)*Math.min(1,4*dt);
      e.x+=e.vx*dt;e.y+=e.vy*dt;pushOut(e,e.r);
    }
    let da=Math.atan2(dy,dx)-e.face;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;e.face+=da*Math.min(1,5*dt);
    if(e.type==='boss'){const A=e.arena;
      if(e.active)e.barT+=dt;e.phFlash=Math.max(0,e.phFlash-dt*1.5);e.shown+=(e.hp/e.maxhp-e.shown)*(1-Math.exp(-10*dt));if(e.ghost>e.shown)e.ghost=Math.max(e.shown,e.ghost-dt*.14);else e.ghost=e.shown;
if(!P.dead&&P.x/T>=A.x&&P.x/T<=A.x+A.w&&P.y/T>=A.y&&P.y/T<=A.y+A.h){if(!e.active)sfx('boss_intro');e.active=true;bossAI(e,dt,Math.atan2(dy,dx));}continue;}
    if(d>1800||e.type==='none'||P.dead)continue;
    e.cd-=dt;
    const ang=Math.atan2(dy,dx),vol=clamp(1-d/1400,.1,1);
    if(e.type==='spiral'){
      if(e.burst>0){
        if(e.cd<=0){e.sa+=.22;for(let k=0;k<3;k++)emit(e.x,e.y,e.sa+k*TAU/3,260);e.cd=.09;e.burst--;sfx('e_spiral',e.x,e.y,.8);if(e.burst===0)e.cd=1.6;}
      }else if(e.cd<=0&&losClear(e,P)){e.burst=Math.max(1,Math.round(12*CFG.shotVolume));e.cd=0;}
    }else if(e.cd<=0&&losClear(e,P)){
      if(e.type==='aimed'){const n=Math.max(1,Math.round(7*CFG.shotVolume));for(let i=0;i<n;i++)emit(e.x,e.y,ang+(i-(n-1)/2)*.12,330);sfx('e_aimed',e.x,e.y);e.cd=1.1;}
      else if(e.type==='ring'){const n=Math.max(1,Math.round(28*CFG.shotVolume)),o=rnd(0,TAU);for(let i=0;i<n;i++)emit(e.x,e.y,o+i*TAU/n,220);sfx('e_ring',e.x,e.y);e.cd=2.2;}
    }
  }
  for(let i=pending.length-1;i>=0;i--){
    const p=pending[i];p.t-=dt;
    if(p.t<=0){const sx=(p.spec.x+.5)*T,sy=(p.spec.y+.5)*T;if(Math.hypot(sx-P.x,sy-P.y)>420){spawn(p.spec);sfx('blip',sx,sy,.6);pending.splice(i,1);}}
  }
}
function bossAI(e,dt,ang){
  const f=e.hp/e.maxhp,ph=f>.66?0:f>.33?1:2,v=CFG.shotVolume;
  if(ph!==e.ph){e.ph=ph;e.phFlash=1;sfx('boss_phase');setBanner('PHASE '+(ph+1),1.8);shake=Math.max(shake,9);spark(e.x,e.y,30,COL.r);e.cdA=1;e.cdR=1.5;e.cdS=2.5;e.burst=0;}
  e.cdA-=dt;e.cdR-=dt;e.cdS-=dt;
  if(e.cdA<=0){const n=Math.max(1,Math.round([9,11,13][ph]*v));for(let i=0;i<n;i++)emit(e.x,e.y,ang+(i-(n-1)/2)*.1,360);sfx('boss_fan');e.cdA=ph===2?1.1:1.5;}
  if(e.cdR<=0){const n=Math.max(1,Math.round([22,28,36][ph]*v)),o=rnd(0,TAU);for(let i=0;i<n;i++)emit(e.x,e.y,o+i*TAU/n,230);sfx('boss_ring');e.cdR=ph===2?2.2:3.2;}
  if(ph>=1){
    if(e.burst>0){e.cdB-=dt;if(e.cdB<=0){e.sa+=.2;for(let k=0;k<4;k++)emit(e.x,e.y,e.sa+k*TAU/4,270);sfx('boss_burst');e.cdB=ph===2?.07:.09;e.burst--;}}
    else if(e.cdS<=0){e.burst=Math.max(1,Math.round(18*v));e.cdB=0;e.cdS=ph===2?3.2:5;}
  }
  if(ph===2){e.addT-=dt;if(e.addT<=0&&aliveTag('bossadd')===0){
    for(const o of [-4,4])spawn({kind:'kite',type:'aimed',x:Math.floor(e.x/T)+o,y:Math.floor(e.y/T),hp:8,tag:'bossadd'});e.addT=10;}}
}
function updateBullets(dt){
  const hr=CFG.hitboxR+4;let j=0;
  for(let i=0;i<bullets.length;i++){
    const b=bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;
    if(b.l<=0||solid(Math.floor(b.x/T),Math.floor(b.y/T)))continue;
    if(!P.dead){
      const d=Math.hypot(b.x-P.x,b.y-P.y);
      if(d<hr&&P.dashT<=0&&P.iT<=0){hurtPlayer(Math.atan2(b.vy,b.vx));continue;}
      if(!b.g&&d<22){b.g=true;sfx('graze');P.energy=Math.min(100,P.energy+CFG.grazeEnergy);}
    }
    bullets[j++]=b;
  }
  bullets.length=j;
}
