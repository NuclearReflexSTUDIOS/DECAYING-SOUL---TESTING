'use strict';
/* ============ MAIN: camera, mood, HUD, loop ============ */
P.aimPoint=new THREE.Vector3(0,1,5);
let T=0,last=0,camYaw=0,camYawT=0,camTilt=0,camMode=0,started=false,paused=false,curArea='';
const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();
let camLift=0,camH=22,camD=15;
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);

function hud(){
  $('hp').style.width=(P.hp/P.maxHp*100)+'%';$('hpt').textContent=Math.ceil(P.hp)+' / '+P.maxHp;
  $('hp').parentElement.classList.toggle('heal',FX.heal>0);
  const by=P.bytes+' B';if($('bytes').textContent!==by)$('bytes').textContent=by;
  const box=$('weps');
  while(box.children.length<W.own.length){const d=document.createElement('div');d.innerHTML='<b></b><small></small><i></i>';const n=box.children.length;d.addEventListener('pointerdown',ev=>{ev.preventDefault();if(W.own[n]!==undefined&&!P.dead&&P.lock<=0)setWeapon(W.own[n]);});box.appendChild(d);}
  W.own.forEach((id,i)=>{
    const w=WEP[id],c=box.children[i],cd=W.scds[w.id];
    const am=!w.mag?'melee':(id===W.cur&&W.reload>0)?'reloading':W.ammo[w.id]+' / ∞';
    const label=(i+1)+' '+w.name;
    if(c.children[0].textContent!==label)c.children[0].textContent=label;
    if(c.children[1].textContent!==am)c.children[1].textContent=am;
    c.children[2].style.width=(1-cd/w.scd)*100+'%';c.classList.toggle('wait',cd>0);
    c.classList.toggle('on',id===W.cur);
  });
  $('quest').hidden=!(Q.state===1||Q.state===2);
  $('questTxt').textContent=Q.state===2?'Test quest: return to NPC ONE.':`Test quest: defeat enemies ${Q.kills} / ${Q.need}`;
}
const AREAS={
  center:{name:'THE PLAZA',   sub:'movement space',           fog:0x1b2430,near:48,far:120,sun:0xfff0d8,hemi:1.9},
  park:  {name:'THE DROP',    sub:'parkour course',           fog:0x0b1426,near:42,far:105,sun:0xbcd8ff,hemi:1.7},
  arena: {name:'KILL PROCESS',sub:'combat test',              fog:0x2a1518,near:42,far:100,sun:0xffc4a8,hemi:1.6},
  town:  {name:'PATCHWORK SQUARE',sub:'npc test',             fog:0x3a3040,near:45,far:110,sun:0xffd2a0,hemi:1.8},
  wild:  {name:'THE OUTSKIRTS',sub:'look test',               fog:0x536070,near:32,far:105,sun:0xffe2c0,hemi:1.7},
  snowy: {name:'WHITE SECTOR', sub:'look test // snow and ice',fog:0x8a9ab4,near:28,far:95, sun:0xdbe8ff,hemi:1.8},
  cave:  {name:'HOLLOW',       sub:'ice cave',                fog:0x0c1220,near:30,far:80, sun:0x88a8ff,hemi:1.1},
  bcity: {name:'SECTOR 9',     sub:'boss one',     fog:0x171a2c,near:55,far:135,sun:0xffd0a0,hemi:1.7},
  bvoid: {name:'THE UNWRITTEN',sub:'boss two',            fog:0x08040f,near:55,far:140,sun:0xd0b0ff,hemi:1.6},
  bsnow: {name:'DEEP FREEZE',  sub:'boss three',      fog:0x6d7f9c,near:45,far:125,sun:0xdbe8ff,hemi:1.7}
};
function areaAt(x,z){
  if(inArenaZone(z))return x<60?'bcity':x<180?'bvoid':'bsnow';
  if(Math.hypot(x-CAVE.x,z-CAVE.z)<10)return'cave';
  if(x>31)return'park';
  if(x<-33&&Math.abs(z)<34)return'arena';
  if(z<-30)return'town';
  if(z>31)return snowAmount(x,z)>.5?'snowy':'wild';
  return'center';
}
const fogCol=new THREE.Color(),sunCol=new THREE.Color();
function mood(dt){
  const id=areaAt(P.pos.x,P.pos.z),a=AREAS[id],k=damp(2.5,dt);
  curArea=id;
  fogCol.setHex(a.fog);scene.fog.color.lerp(fogCol,k);scene.background.copy(scene.fog.color);
  // fog distances are measured from the camera, so push them out when it sits further back
  const extra=Math.max(0,Math.hypot(camH,camD)-34);
  scene.fog.near=lerp(scene.fog.near,a.near+extra,k);scene.fog.far=lerp(scene.fog.far,a.far+extra,k);
  sunCol.setHex(a.sun);sun.color.lerp(sunCol,k);hemi.intensity=lerp(hemi.intensity,a.hemi,k);
  updateSnow(dt,T,P.pos,id==='snowy'||id==='bsnow'?.95:id==='wild'?.3:0);
  audioUpdate(id==='cave'?1.6:1);
}
/* ---- smart camera: turns and reframes itself based on what you are doing ---- */
const SMART={on:false,manual:0,zoom:1,tilt:0,dir:null,travel:0};
try{SMART.on=localStorage.getItem('ds_smartcam')==='1';}catch(e){}
let ctrlYaw=0;   // the heading movement keys are relative to
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function moveInput(){
  const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+stick.y,r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x;
  return Math.hypot(f,r)>.1?Math.atan2(r,f):null;
}
function smartCamera(dt){
  let zoom=1,tilt=0,target=null,rate=0;
  SMART.manual=Math.max(0,SMART.manual-dt);
  if(SMART.on&&started){
    const speed=Math.hypot(P.vel.x,P.vel.z);
    const inside=interiors.some(r=>r.inside);
    const fight=enemies.some(e=>!e.dead&&e.k.spd&&Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z)<24);
    if(D.open||SHOP.open){zoom=.62;tilt=-.12;}
    else if(inside){zoom=.72;tilt=.14;target=0;rate=3;}
    else if(P.pos.x>PIT.x0-6&&Math.abs(P.pos.z)<31){zoom=.95;tilt=-.2;target=-Math.PI/2;rate=2.5;}   // parkour: sit behind, looking down the course
    else if(fight){zoom=1.22;tilt=.12;}
    else{
      zoom=speed>CFG.run*1.2?1.12:speed<2?.86:1;tilt=speed<2?-.06:-.14;
      SMART.travel=speed>8?SMART.travel+dt:0;
      if(SMART.travel>.35){const t=Math.atan2(-P.vel.x,-P.vel.z);if(Math.abs(wrapA(t-camYawT))<2.3){target=t;rate=1.1;}}   // never swings round when you run at it
    }
    if(!P.grounded&&P.vel.y<-14)tilt+=.18;   // look down while falling
    if(target!==null&&!SMART.manual&&!rotating())camYawT+=wrapA(target-camYawT)*damp(rate,dt);
  }
  SMART.zoom=lerp(SMART.zoom,zoom,damp(2.2,dt));SMART.tilt=lerp(SMART.tilt,SMART.manual?0:tilt,damp(2.2,dt));
}
/* while you hold a direction the camera may turn, but your heading does not drift with it */
function updateHeading(){
  const a=moveInput();
  if(!SMART.on||a===null||SMART.manual>0){ctrlYaw=camYaw;SMART.dir=a;return;}
  if(SMART.dir===null||Math.abs(wrapA(a-SMART.dir))>.6){ctrlYaw=camYaw;SMART.dir=a;}
}
function updateCamera(dt){
  if(pressed.KeyQ){camYawT+=Math.PI/4;SMART.manual=3;}if(pressed.KeyF){camYawT-=Math.PI/4;SMART.manual=3;}
  if(pressed.KeyV)camMode=(camMode+1)%4;
  if(mouse.dx||mouse.dy){camYawT-=mouse.dx*.006;camYaw=camYawT;camTilt=clamp(camTilt+mouse.dy*.004,-.75,.65);SMART.manual=3;}
  smartCamera(dt);
  camYaw=lerp(camYaw,camYawT,damp(10,dt));
  const [mh,md,lift]=[[22,15,0],[38,13,0],[13,19,0],[8,26,5]][camMode];
  const tall=camera.aspect<1?1.35:camera.aspect<1.4?1.12:1;   // pull back on narrow screens
  const reach=Math.hypot(mh,md)*SMART.zoom*tall*(1-P.sit*.42)*(BOSS?1.35:1),   // lean in when you sit down
    ang=clamp(Math.atan2(mh,md)+camTilt+SMART.tilt,.2,1.45);
  camH=lerp(camH,Math.sin(ang)*reach,damp(12,dt));camD=lerp(camD,Math.cos(ang)*reach,damp(12,dt));
  const lead=new THREE.Vector3(P.aimPoint.x-P.pos.x,0,P.aimPoint.z-P.pos.z).clampLength(0,16).multiplyScalar(TOUCH.on?.08:.16);
  const focus=P.pos.clone().add(lead);focus.y=Math.max(focus.y,-2)+1;
  if(BOSS){focus.x=lerp(focus.x,BOSS.e.pos.x,.38);focus.z=lerp(focus.z,BOSS.e.pos.z,.38);}   // keep the boss in shot
  camLift=lerp(camLift,lift,damp(4,dt));
  const want=focus.clone().add(new THREE.Vector3(Math.sin(camYaw)*camD,camH,Math.cos(camYaw)*camD));
  if(camSnap){camPos.copy(want);camLook.copy(focus);camSnap=false;}
  else{camPos.lerp(want,damp(9,dt));camLook.lerp(focus,damp(12,dt));}
  camera.position.copy(camPos);camera.lookAt(camLook.x,camLook.y+camLift,camLook.z);
  camera.position.add(FX.kick);FX.kick.multiplyScalar(Math.exp(-11*dt));   // recoil
  if(FX.shake>0){camera.position.x+=rnd(-1,1)*FX.shake*.6;camera.position.y+=rnd(-1,1)*FX.shake*.4;camera.position.z+=rnd(-1,1)*FX.shake*.6;FX.shake*=Math.exp(-9*dt);if(FX.shake<.01)FX.shake=0;}
  const fov=42+(P.dashT>0?7:0)+clamp((Math.hypot(P.vel.x,P.vel.z)-CFG.run)*.18,0,6)+FX.punch;
  FX.punch*=Math.exp(-7*dt);
  if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,damp(14,dt));camera.updateProjectionMatrix();}
  sun.position.set(P.pos.x+22,42,P.pos.z+14);sun.target.position.set(P.pos.x,0,P.pos.z);
  occlude();
}
/* walls between the camera and the player turn see-through */
const faded=new Set();
function occlude(){
  const from=camera.position,to=P.pos.clone().setY(P.pos.y+1.2),d=to.clone().sub(from),len=d.length();d.divideScalar(len);
  const now=new Set();
  for(const b of boxes){
    if(!b.m||!b.m.visible||b.noFade)continue;
    let t0=0,t1=len-1,ok=true;
    for(const [o,c,mn,mx] of [[from.x,d.x,b.x0-.4,b.x1+.4],[from.y,d.y,b.y0,b.y1],[from.z,d.z,b.z0-.4,b.z1+.4]]){
      if(Math.abs(c)<1e-7){if(o<mn||o>mx){ok=false;break;}continue;}
      let a=(mn-o)/c,e=(mx-o)/c;if(a>e){const s=a;a=e;e=s;}
      t0=Math.max(t0,a);t1=Math.min(t1,e);if(t0>t1){ok=false;break;}
    }
    if(ok&&b.y1>P.pos.y+.6){
      now.add(b);
      if(!faded.has(b)){if(!b.ghostMat){b.ghostMat=b.mat.clone();Object.assign(b.ghostMat,{transparent:true,opacity:.25,depthWrite:false});}b.m.material=b.ghostMat;}
    }
  }
  for(const b of faded)if(!now.has(b))b.m.material=b.mat;
  faded.clear();for(const b of now)faded.add(b);
}
let hovering=false;
/* touch: drag the attack button to aim, otherwise it locks on to the closest enemy */
function touchAim(){
  hovering=false;
  const from=P.pos.clone().setY(P.pos.y+1.2);
  if(TOUCH.aim){const a=camYaw,x=TOUCH.aim.x,y=-TOUCH.aim.y;
    P.aimPoint.set(from.x+(x*Math.cos(a)-y*Math.sin(a))*14,from.y,from.z+(-x*Math.sin(a)-y*Math.cos(a))*14);return;}
  let best=null,bd=28;
  for(const e of enemies){if(e.dead)continue;const c=centerOf(e),v=c.clone().sub(from),d=v.length();
    if(d<bd&&rayWorld(from,v.divideScalar(d),d)>=d-1){bd=d;best=c;}}
  if(best){P.aimPoint.copy(best);hovering=true;return;}
  const h=Math.hypot(P.vel.x,P.vel.z),dx=h>1?P.vel.x/h:Math.sin(P.aim),dz=h>1?P.vel.z/h:Math.cos(P.aim);
  P.aimPoint.set(from.x+dx*10,from.y,from.z+dz*10);
}
function updateAim(){
  if(TOUCH.on)touchAim();
  else{
    ndc.set(mouse.x/innerWidth*2-1,-(mouse.y/innerHeight)*2+1);ray.setFromCamera(ndc,camera);
    // prefer the enemy under the cursor, so shots go where you point even on height
    let best=null,bd=1e9;
    for(const e of enemies){
      if(e.dead)continue;const c=centerOf(e);
      if(ray.ray.distanceToPoint(c)<e.r+.5){const d=c.distanceTo(camera.position);if(d<bd){bd=d;best=c;}}
    }
    hovering=!!best;
    if(best)P.aimPoint.copy(best);
    else{plane.constant=-(P.pos.y+1.2);const hit=new THREE.Vector3();if(ray.ray.intersectPlane(plane,hit))P.aimPoint.copy(hit);}
  }
  const dx=P.aimPoint.x-P.pos.x,dz=P.aimPoint.z-P.pos.z;
  if(dx*dx+dz*dz>.04&&!P.dead){P.aim=Math.atan2(dx,dz);P.aimDir.set(dx,0,dz).normalize();}
}
/* ---- pause menu ---- */
function setPaused(v){
  paused=v&&started;$('pause').hidden=!paused;if(!paused)$('settings').hidden=true;
  for(const k in keys)keys[k]=false;mouse.l=mouse.r=mouse.mid=false;stick.x=stick.y=0;
  if(paused)pauseInfo();
}
function pauseInfo(){
  $('pWhere').textContent=AREAS[curArea].name+(P.best?'   |   best parkour time '+P.best.toFixed(2)+'s':'');
}
const pb=(id,fn)=>$(id).addEventListener('click',()=>{fn();sfx('ui_select');$(id).blur();});
pb('pResume',()=>setPaused(false));
pb('pHome',()=>{setPaused(false);warp(0,0,0);closeDialog();closeShop();camYaw=camYawT=camTilt=0;camMode=0;sfx('respawn');});
addEventListener('blur',()=>{if(started)setPaused(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPaused(true);});
function step(dt){
  if(pressed.KeyT&&!P.dead){warp(0,0,0);closeDialog();closeShop();sfx('respawn');}
  updateAim();
  updateNpcs(dt,T);
  updateCamera(dt);      // camera keys keep working during hitstop
  if(FX.stop>0){FX.stop-=dt;endInput();return;}
  let sdt=dt;if(FX.slow>0){FX.slow-=dt;sdt*=.35;}
  T+=sdt;
  updateHeading();
  updatePlayer(sdt,T,SET.move==='compass'?0:ctrlYaw);
  updateIdle(sdt);
  animatePlayer(sdt,T);
  updateWeapons(sdt,T);
  poseArms(sdt,T);
  updateEnemies(sdt,T);
  updateBosses(sdt,T);
  updateHazards(sdt);
  updateFx(sdt);
  for(const f of spins)f(T,sdt);
  mood(sdt);
  SNOW.update(sdt);
  LIS.x=P.pos.x;LIS.z=P.pos.z;
  FX.glitch*=Math.exp(-3*dt);FX.hurt*=Math.exp(-3.5*dt);FX.flash*=Math.exp(-14*dt);FX.mark=Math.max(0,FX.mark-dt);FX.heal=Math.max(0,FX.heal-dt*2.5);
  $('dashes').querySelectorAll('i').forEach((el,i)=>el.style.setProperty('--f',clamp(P.dashes-i,0,1)*100+'%'));
  hud();
  endInput();
}
function render(){
  postMat.uniforms.time.value=T;postMat.uniforms.glitch.value=Math.min(1.4,FX.glitch);postMat.uniforms.hurt.value=Math.min(1,FX.hurt);
  postMat.uniforms.flash.value=Math.min(1,FX.flash);
  postMat.uniforms.speed.value=paused?0:clamp((Math.hypot(P.vel.x,P.vel.z)-CFG.run*1.35)/22+(P.slam?.8:0),0,1);
  draw();
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=clamp((now-last)/1000,0,1/30);last=now;
  try{
    if(MENU.open){menuFrame(dt);endInput();return;}
    if(started&&(pressed.Escape&&!D.open&&!SHOP.open||pressed.KeyP)){setPaused(!paused);endInput();}
    if(paused){audioUpdate(.3);endInput();}
    else{step(dt);uiGlitch(dt);}
    mouseCursor();render();
  }catch(e){console.error(e);}
}
const _sp=new THREE.Vector3();
function mouseCursor(){
  const c=$('cross');let x=mouse.x,y=mouse.y;
  if(TOUCH.on){_sp.copy(P.aimPoint).project(camera);x=(_sp.x+1)/2*innerWidth;y=(1-_sp.y)/2*innerHeight;c.style.display=started&&!paused&&(hovering||TOUCH.aim)?'':'none';}
  c.style.left=x+'px';c.style.top=y+'px';c.classList.toggle('hot',hovering);c.classList.toggle('mark',FX.mark>0);
}
warp(0,0,0);hud();
window.__t={SMART,SHOP,TOUCH,stick,buy,openShop,interiors,WEP,P,W,CFG,enemies,shots,boxes,Q,D,step,render,warp,keys,pressed,mouse,setWeapon,FX,NPCS,openDialog,choose,get T(){return T;},get paused(){return paused;},get cam(){return [camYaw,camH,camD];},setPaused,start(){$('go').click();},SET,WX,get MENU(){return MENU;},showMenu(){showMenu();},setCam(m){camMode=m;},setYaw(y){camYaw=camYawT=y;}};
