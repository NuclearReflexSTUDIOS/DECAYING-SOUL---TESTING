'use strict';
/* ================= WEAPONS: pickup / drop / swap ================= */
function selectSlot(i){if(act!==i)act=i;}
function swapWeapon(){act=1-act;sfx('swap');}
function dropWeapon(slot,toss=true){
  const w=inv[slot];if(!w)return;
  const a=P.aim,sp=toss?340:0;
  items.push({w,x:P.x+Math.cos(a)*30,y:P.y+Math.sin(a)*30,vx:Math.cos(a)*sp+P.vx*.3,vy:Math.sin(a)*sp+P.vy*.3,rack:false,present:true,rt:0,rtime:1.5,cool:.5,age:0,a:rnd(-1,1)});
  inv[slot]=null;sfx('drop');
}
function doDrop(){
  if(P.dead||!inv[act])return;
  dropWeapon(act);
  if(!inv[act]&&inv[1-act])act=1-act;
}
function doPickup(){
  if(P.dead)return;
  let best=null,bd=64;
  for(const it of items){
    if(it.w==='health'||it.w==='key'||it.hidden)continue;
    if(it.rack&&!it.present)continue;if(it.cool>0)continue;
    const d=Math.hypot(it.x-P.x,it.y-P.y);if(d<bd){bd=d;best=it;}
  }
  if(!best)return;
  const slot=inv[act]===null?act:inv[1-act]===null?1-act:act;
  if(inv[slot])dropWeapon(slot,false);
  inv[slot]=best.w;act=slot;
  if(best.rack){best.present=false;best.rt=best.rtime;}else items.splice(items.indexOf(best),1);
  sfx('pick_weapon');setBanner('EQUIPPED // '+WEAPONS[best.w].name,1.4);
}
function spawnItem(w){
  const a=P.aim;items.push({w,x:P.x+Math.cos(a)*54,y:P.y+Math.sin(a)*54,vx:0,vy:0,rack:false,present:true,rt:0,rtime:1.5,cool:0,age:0,a:rnd(-1,1)});
  const it=items[items.length-1];if(solid(Math.floor(it.x/T),Math.floor(it.y/T))){it.x=P.x;it.y=P.y;}
  
}

/* ================= GUN POSE + SHOOTING ================= */
const wLocal=(a,b)=>[P.x+a*Math.cos(P.aim)-b*Math.sin(P.aim),P.y+a*Math.sin(P.aim)+b*Math.cos(P.aim)];
function nearEnemy(){
  for(const e of enemies)if(Math.hypot(e.x-M.x,e.y-M.y)<CFG.nearEnemyR+e.r)return true;
  return false;
}
function updateGun(dt){
  G.heat=Math.max(0,G.heat-6*dt);
  if(G.rapid&&G.heat<2)G.rapid=false;else if(!G.rapid&&G.heat>=CFG.rapidHeat)G.rapid=true;
  G.hold=Math.max(0,G.hold-dt);G.kick*=Math.exp(-28*dt);G.flash=Math.max(0,G.flash-dt);G.fk*=Math.exp(-14*dt);
  const rx=-Math.sin(P.aim),ry=Math.cos(P.aim);
  const pr=(s,d)=>solid(Math.floor((P.x+rx*s*d)/T),Math.floor((P.y+ry*s*d)/T));
  const bR=pr(1,G.side===1?24:28),bL=pr(-1,24);
  if(G.side===1&&bR&&!bL)G.side=-1;else if(G.side===-1&&!bR)G.side=1;
  const both=bR&&bL;
  const near=nearEnemy(),active=fireHeld||G.hold>0;
  let pose;
  if(!near&&!active)pose='idle';else if(near&&!G.rapid)pose='center';else pose=both?'center':'side';
  G.pose=pose;
  const w=WEAPONS[cur()];
  let tx=13,ty=0,tr=0;
  if(pose==='idle'){tx=9;ty=w?-w.cx:0;tr=Math.PI/2;}else if(pose==='side'){tx=10;ty=G.side*16;}
  const k=1-Math.exp(-CFG.gunSwing*dt);
  G.x+=(tx-G.x)*k;G.y+=(ty-G.y)*k;G.rot+=(tr-G.rot)*k;
  if(w){
    const gx=G.x-G.kick;
    const [mx,my]=wLocal(gx+w.muzzle*Math.cos(G.rot),G.y+w.muzzle*Math.sin(G.rot));
    G.mx=mx;G.my=my;
  }
}
function shoot(){
  const id=cur();if(!id)return;const w=WEAPONS[id];stats.shots+=w.pellets;
  let ox=G.mx,oy=G.my;
  if(solid(Math.floor(ox/T),Math.floor(oy/T))){ox=P.x;oy=P.y;}
  let base=P.aim;
  const dm=Math.hypot(M.x-ox,M.y-oy);if(dm>40)base=Math.atan2(M.y-oy,M.x-ox);
  let hitAny=false;
  for(let i=0;i<w.pellets;i++){
    const a=base+(Math.random()*2-1)*w.spread*DEG,dx=Math.cos(a),dy=Math.sin(a);
    let t=rayWall(ox,oy,dx,dy,4000),hit=null;
    for(const e of enemies){if(e.hp<=0)continue;const d=rayCircle(ox,oy,dx,dy,e.x,e.y,e.r);if(d>=0&&d<t){t=d;hit=e;}}
    const ex=ox+dx*t,ey=oy+dy*t;
    tracers.push({x1:ox,y1:oy,x2:ex,y2:ey,l:.09,th:w.pellets>1?1.2:2,col:w.col});
    if(hit){hit.hp-=w.dmg;hit.flash=.08;hit.wob=1;hit.vx+=dx*40;hit.vy+=dy*40;
      blood(ex,ey,a,3+Math.min(6,w.dmg|0),.8);if(Math.random()<.5)addDecal(ex+dx*10,ey+dy*10,rnd(3,8));
      hitAny=true;stats.hits++;if(hit.hp<=0)killEnemy(hit,a);else sfx('hit',ex,ey,.8);}
    else{spark(ex,ey,2,COL.c);if(i<2)sfx('ricochet',ex,ey,.7);}
  }
  enemies=enemies.filter(e=>e.hp>0);
  // casing
  const [cx,cy]=wLocal(G.x,G.y);
  parts.push({k:'c',x:cx,y:cy,vx:Math.cos(P.aim+1.3)*rnd(90,200)+P.vx*.3,vy:Math.sin(P.aim+1.3)*rnd(90,200)+P.vy*.3,l:.7,rot:rnd(0,TAU),vr:rnd(-20,20),col:w.col,sz:id==='shotgun'?5:3});
  sfx('shot_'+id);
  G.kick=5;G.flash=.06;G.fr=rnd(0,TAU);G.heat++;G.hold=.35;G.fk=1;xk=1;shake=Math.max(shake,w.shake);
  
}
function spark(x,y,n,col){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(80,260);parts.push({k:'l',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(.15,.35),col});}}
function killEnemy(e,ang){
  stats.kills++;
  if(e.kind==='boss'){
    sfx('kill_big');gore(e.x,e.y,COL.r,26,3);gore(e.x,e.y,COL.y,12,2);gore(e.x,e.y,COL.c,8,2);shake=14;setBanner('TARGET DESTROYED',3.2);
    if(L.exit)L.exit.active=true;
    for(const x of enemies)if(x.tag==='bossadd'){x.hp=0;spark(x.x,x.y,14,COL.y);}
    return;
  }
  sfx('kill',e.x,e.y);gore(e.x,e.y,e.type==='ring'?COL.r:e.type==='spiral'?COL.c:e.type==='aimed'?COL.y:COL.w,8,e.r/16);
  shake=Math.max(shake,3);
  if(e.respawn)pending.push({spec:e.spec,t:6});
  if(Math.random()<.12)items.push({w:'health',x:e.x,y:e.y,vx:0,vy:0,rack:false,present:true,rt:0,rtime:1,cool:0,age:0,a:0});
}
function updateShooting(dt){
  const id=cur(),w=id&&WEAPONS[id];
  G.cd-=dt;G.buf=Math.max(0,G.buf-dt);
  if(fireHeld&&!fireWas)G.buf=.18;
  if(!w||P.dead||P.spawnT>SPAWN_T*.45){fireWas=fireHeld;return;}
  const want=w.auto?fireHeld:G.buf>0;
  if(want&&G.cd<=0&&Math.abs(G.rot)<.35){shoot();G.cd=1/w.rate;G.buf=0;}
  fireWas=fireHeld;
}
