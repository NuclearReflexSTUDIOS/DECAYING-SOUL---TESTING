'use strict';
/* ============ MIRROR: boss three is you. Same body, same dashes and jumps, same seven weapons. It makes its own choices ============ */
function mirrorModel(g){
  // copy the player's body and weapons; userData holds object links that must not be deep-copied
  const copy=root=>{
    const saved=[];root.traverse(o=>{saved.push([o,o.userData]);o.userData={};});
    const c=root.clone(true),map=new Map(),a=[],b=[];root.traverse(o=>a.push(o));c.traverse(o=>b.push(o));a.forEach((o,i)=>map.set(o,b[i]));
    for(const [o,u] of saved)o.userData=u;
    return{c,map};
  };
  const {c:bod,map}=copy(body);bod.position.set(0,0,0);bod.rotation.set(0,0,0);bod.visible=true;g.add(bod);
  // negative colours, so you can always tell which one is you
  const negative=m=>{if(!m.map||!m.map.image)return null;const src=m.map.image,cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;const x=cv.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='difference';x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
    const t=m.map.clone();t.image=cv;t.needsUpdate=true;return new THREE.MeshBasicMaterial({map:t,color:0x6a72d8,side:THREE.DoubleSide});};   // dark, so it stands out on the snow
  const swapped=new Map(),pale=new THREE.MeshBasicMaterial({color:0x07071a}),cyan=new THREE.MeshBasicMaterial({color:0x27e8ff});
  const recolour=o=>{if(!o.isMesh)return;const m=o.material;
    if(!swapped.has(m))swapped.set(m,WINMATS.includes(m)?negative(m):m===core?pale:m===red||m===redDark?cyan:null);
    if(swapped.get(m))o.material=swapped.get(m);};
  bod.traverse(recolour);
  const T_=map.get(torso),Lo=map.get(lower),Hd=map.get(head);
  const limbOf=L=>{const o={a:map.get(L.a),b:map.get(L.b),end:map.get(L.end),joint:map.get(L.joint)};o.a.userData={core:map.get(L.a.userData.core)};o.b.userData={core:map.get(L.b.userData.core)};return o;};
  const aR=limbOf(armR),aL=limbOf(armL),lR=limbOf(legR),lL=limbOf(legL);
  const rg=new THREE.Group();g.add(rg);const hd=new THREE.Group();rg.add(hd);const weps={};
  for(const k in M){const w=copy(M[k]).c;w.visible=false;hd.add(w);weps[k]=w;}
  const tails=[-.13,.13].map(x=>{const t=new THREE.Group();t.position.set(x,2.2,-.3);g.add(t);mesh(boxGeo(.22,.07,1.3),cyan,0,0,-.65,t);return t;});
  const aura=new THREE.Mesh(new THREE.RingGeometry(1.15,1.45,6),glow(0x27e8ff,{transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));aura.rotation.x=-Math.PI/2;aura.position.y=.1;g.add(aura);
  const shade=new THREE.Mesh(new THREE.CircleGeometry(1.5,20),new THREE.MeshBasicMaterial({color:0x0a0a30,transparent:true,opacity:.45,depthWrite:false}));shade.rotation.x=-Math.PI/2;g.add(shade);
  const tint=[...swapped.values()].filter(Boolean),base=tint.map(m=>m.color.getHex());
  const from=new THREE.Vector3(),to=new THREE.Vector3(),pole=new THREE.Vector3();
  let gait=0,flashed=false,shown='katana';
  return{
    skin:{emissive:{setHex(){}}},
    reset(e){Object.assign(e,{act:null,gap:1,dashes:3,dashT:0,dashDir:new THREE.Vector3(),aim:0,wep:'katana',recent:[],dodgeCd:0});},
    pose(e,t,dt){
      const f=e.flash>0;if(f!==flashed){flashed=f;tint.forEach((m,i)=>m.color.setHex(f?0xff5a6a:base[i]));}
      if(shown!==e.wep||!weps[shown].visible){weps[shown].visible=false;shown=e.wep;weps[shown].visible=true;}
      const sp=Math.hypot(e.vel.x,e.vel.z),run=e.grounded&&sp>1.5;gait+=dt*(run?Math.max(8,sp*.95):0);
      const bob=run?Math.abs(Math.sin(gait))*.1:Math.sin(t*2.4)*.025;
      T_.position.set(0,-1+bob,0);T_.rotation.set(e.dashT>0?.5:run?.18:0,0,0);Lo.position.y=-1;Hd.rotation.set(-T_.rotation.x*.5,0,0);
      for(const [L,s,ph] of [[lL,-1,0],[lR,1,Math.PI]]){from.set(s*.17,.95+bob,0);
        if(run){const a=gait+ph;to.set(s*.19,.08+Math.max(0,Math.cos(a))*.4,Math.sin(a)*.55);}else if(!e.grounded)to.set(s*.21,.3+(s>0?.25:0),s>0?.2:-.3);else to.set(s*.22,.08,s*.1);
        ik(L,from,to,.47,pole.set(s*.15,0,1));}
      // the weapon: rest pose, or whatever the current attack is doing
      let px=.45,py=1.1,pz=.35,rx=0,ry=0,rz=0;
      const a=e.act;
      if(a){const k=clamp(a.t/a.dur,0,1);
        if(a.style==='slash'){const n=a.swings,i=Math.min(n-1,Math.floor(k*n)),u=ease(clamp((k*n-i-.35)/.45,0,1)),dir=i%2?-1:1;ry=dir*lerp(2.3,-2.3,u);px=Math.sin(ry)*.75;pz=Math.cos(ry)*.75;py=1.2;rz=dir*1.4;T_.rotation.y=clamp(ry*.4,-.9,.9);}
        else if(a.style==='spin'){ry=-a.t*18;px=Math.sin(ry)*.8;pz=Math.cos(ry)*.8;py=1.15;rz=1.5;T_.rotation.y=ry;}
        else if(a.style==='over'){const d=clamp((k-.6)/.2,0,1);px=.15;py=lerp(1.4,2.3,clamp(k/.4,0,1))-d*1.3;rx=lerp(-1.6,.5,d);}
        else if(a.style==='sheathe'){px=-.3;py=.85;pz=.15;ry=-1.3;rx=.15;T_.position.y-=.3;}
        else if(a.style==='gun'){px=.26;py=1.18;pz=.32-(e.swing>0?.2:0);rx=-(e.swing>0?.25:0);}
      }else if(e.wep==='claymore'){px=.4;py=1.2;rx=-.85;ry=-.3;rz=.5;}else if(e.wep==='scythe'){rx=-.55;ry=-.5;rz=-.3;}
      rg.scale.setScalar(1);hd.position.set(px,py,pz);hd.rotation.set(rx,ry,rz,'YXZ');
      g.updateMatrixWorld(true);
      const grip=hd.getWorldPosition(new THREE.Vector3());T_.worldToLocal(grip);
      from.set(.42,1.56,0);ik(aR,from,grip,.46,pole.set(.8,-.6,-.4));
      from.set(-.42,1.56,0);const two={claymore:-.35,crossbow:.7,rifle:.75,shotgun:.7,scythe:.6}[e.wep];
      if(two){const g2=hd.localToWorld(new THREE.Vector3(0,0,two));T_.worldToLocal(g2);ik(aL,from,g2,.46,pole.set(-.8,-.6,-.2));}
      else{to.set(-.55,.9,run?Math.sin(gait)*.4:0);ik(aL,from,to,.46,pole.set(-.8,-.3,-.6));}
      tails.forEach((s,i)=>{s.rotation.x=Math.sin(t*9+i*2)*.12+.3-clamp(sp/30,0,.4);s.rotation.y=Math.sin(t*5+i)*.2;});
      aura.rotation.z=t*1.5;aura.position.y=.1-e.pos.y;shade.position.y=.07-e.pos.y;
    }
  };
}

/* ---- its move set ---- */
const MC=0x38d6e0,MW=0xd8f4ff;
const mYaw=e=>Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
const mDist=e=>Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
const fwd=(a,n)=>[Math.sin(a)*n,Math.cos(a)*n];
function mMelee(e,range,half,dmg,color,thick=.55){
  e.aim=mYaw(e);arcFx(e.pos,e.aim,half,-half,range,color,.22,1.2,thick);arcFx(e.pos,e.aim,half,-half,range*.8,0xffffff,.14,1.3,.2);sfx('slash',e.pos.x,e.pos.z);
  if(mDist(e)<range+P.r&&P.pos.y<e.pos.y+3&&(half>=3||Math.abs(wrapA(mYaw(e)-e.aim))<half))hurtPlayer(dmg,e.pos);
}
function mLunge(e,v){const a=mYaw(e);if(mDist(e)>2.6){e.vel.x=Math.sin(a)*v;e.vel.z=Math.cos(a)*v;}}
function mDash(e,a){
  if(e.dashes<1||e.dashT>0)return false;
  e.dashes--;e.dashT=CFG.dashTime;e.dashDir.set(Math.sin(a),0,Math.cos(a));sfx('dash',e.pos.x,e.pos.z);ringFx(e.pos.x,e.pos.y+.2,e.pos.z,MC,3);return true;
}
const gunShot=(e,a,s,more)=>{const [x,z]=fwd(a,1.7);return bullet(Object.assign({x:e.pos.x+x,z:e.pos.z+z,a,s,color:MC},more));};
/* each move: weapon, pose, length, [time, what happens], and where it likes to stand */
const MOVES={
  katana:(e,ph)=>({wep:'katana',style:'slash',swings:3,dur:.85,near:1,ev:[[.16,()=>{mLunge(e,22);mMelee(e,4,1.8,11,0xbff8ff);}],[.42,()=>{mLunge(e,22);mMelee(e,4,1.8,11,0xbff8ff);}],[.68,()=>{mLunge(e,26);mMelee(e,4.6,3.2,17,0x27e8ff);if(ph>=2)fanShot(e.pos.x,e.pos.z,mYaw(e),5,.9,17,MW);}]]}),
  iai:(e,ph)=>{let a=0;return{wep:'katana',style:'sheathe',dur:.8,still:1,ev:[[.01,()=>{a=e.aim=mYaw(e);warnLine(e.pos.x,e.pos.z,a,Math.min(22,mDist(e)+7),3.2,.55,30,MC);sfx('ui_move');}],
    [.56,()=>{const len=Math.min(22,mDist(e)+7),o=e.pos.clone().setY(1.1);for(let i=0;i<len/.5;i++){const [dx,dz]=fwd(a,.5),x=near(e.pos.x+dx,e.home.x),z=nearZ(e.pos.z+dz);if(boxes.some(b=>x>b.x0-.5&&x<b.x1+.5&&z>b.z0-.5&&z<b.z1+.5&&b.y1>.6))break;e.pos.x=x;e.pos.z=z;if(i%5===0)for(const s of [-1,1])bullet({x,z,a:a+s*Math.PI/2,s:1,acc:9,color:MW,size:.8,life:3.5});}
      lineFx(o,e.pos.clone().setY(1.1),0xffffff,.35,.45);lineFx(o.clone().setY(1.5),e.pos.clone().setY(.7),0x27e8ff,.14,.55);sfx('iaido');shake(.5);FX.flash=.35;}]]};},
  claymore:(e)=>({wep:'claymore',style:'slash',swings:2,dur:1.1,near:1,ev:[[.3,()=>{mLunge(e,20);mMelee(e,5.2,2,19,0x2b6bff,.7);}],[.85,()=>{mLunge(e,20);mMelee(e,5.2,2,19,0x2b6bff,.7);}]]}),
  cyclone:(e,ph)=>{const ev=[];for(let i=0;i<6;i++)ev.push([.55+i*.2,()=>{mMelee(e,5.4,3.2,12,i%2?0x2bff88:0xffffff);ringShot(e.pos.x,e.pos.z,6+ph*2,10,MC,i*.27,{size:.8});shake(.2);}]);
    return{wep:'claymore',style:'spin',dur:1.8,chase:14,near:1,ev};},
  plunge:(e,ph)=>{let x=0,z=0,sx=0,sz=0,air=false;return{wep:'claymore',style:'over',dur:1.45,still:1,
    ev:[[.2,()=>{sx=e.pos.x;sz=e.pos.z;x=near(P.pos.x+P.vel.x*.35,e.home.x);z=nearZ(P.pos.z+P.vel.z*.35);warnCircle(x,z,5.5,.85,30,0x2b6bff);air=true;sfx('jump',e.pos.x,e.pos.z);}],
      [1.05,()=>{air=false;e.pos.set(x,0,z);blast(x,z,0x2b6bff,5.5);shockRing(x,z,16,24,15,MC);ringShot(x,z,14+ph*5,11,MC);sfx('slam',x,z);shake(.9);}]],
    tick(t){if(air){const k=clamp((t-.2)/.85,0,1);e.pos.set(lerp(sx,x,k),Math.sin(k*Math.PI)*9,lerp(sz,z,k));e.vel.set(0,0,0);e.grounded=false;}}};},
  rifle:(e,ph)=>{const ev=[],n=14+ph*5;for(let i=0;i<n;i++)ev.push([.3+i*.075,()=>{const a=e.aim=aimFrom(e.pos.x,e.pos.z,i%2?.9:0,30);gunShot(e,a+rnd(-.05,.05),30,{size:.75,dmg:8});e.swing=.4;if(i%2===0)sfx('shot_rifle',e.pos.x,e.pos.z,.55);}]);
    return{wep:'rifle',style:'gun',dur:.45+n*.075,far:1,strafe:1,ev};},
  lance:(e)=>{let a=0;return{wep:'rifle',style:'gun',dur:1.15,still:1,far:1,ev:[[.05,()=>{a=e.aim=aimFrom(e.pos.x,e.pos.z,.5,60);warnLine(e.pos.x,e.pos.z,a,52,1.5,.7,32,0x8ff3ff);sfx('e_ring',e.pos.x,e.pos.z);}],
    [.75,()=>{const [dx,dz]=fwd(a,52);lineFx(new THREE.Vector3(e.pos.x,1.2,e.pos.z),new THREE.Vector3(e.pos.x+dx,1.2,e.pos.z+dz),0x8ff3ff,.8,.35);sfx('shot_marksman');shake(.6);FX.flash=.45;e.swing=1;
      const [bx,bz]=fwd(a,-20);e.vel.x=bx;e.vel.z=bz;for(let i=3;i<30;i+=3.5){const [ox,oz]=fwd(a,i);for(const s of [-1,1])bullet({x:e.pos.x+ox,z:e.pos.z+oz,a:a+s*Math.PI/2,s:.5,acc:7,color:MC,size:.75,life:3});}}]]};},
  crossbow:(e,ph)=>({wep:'crossbow',style:'gun',dur:1.25,far:1,strafe:1,ev:[[.35,()=>{e.aim=aimFrom(e.pos.x,e.pos.z,.8,44);gunShot(e,e.aim,44,{size:1.7,dmg:18});sfx('bow',e.pos.x,e.pos.z);e.swing=1;}],
    [.95,()=>{e.aim=mYaw(e);for(const s of [-.3,0,.3])gunShot(e,e.aim+s,24,{size:1.6,dmg:16,color:0xff8a2a,boom:10,life:clamp(mDist(e)/24,.3,1.4)});sfx('bow',e.pos.x,e.pos.z);sfx('shot_shotgun',e.pos.x,e.pos.z,.5);e.swing=1;const [bx,bz]=fwd(e.aim,-18);e.vel.x=bx;e.vel.z=bz;}]]}),
  shotgun:(e,ph)=>{const blastOne=(n,spread)=>()=>{e.aim=mYaw(e);for(let i=0;i<n;i++)gunShot(e,e.aim+rnd(-spread,spread),rnd(20,30),{size:.7,life:.75,dmg:17,color:0xffd060});sfx('shot_shotgun',e.pos.x,e.pos.z);e.swing=1;shake(.3);burst(new THREE.Vector3(e.pos.x,1.2,e.pos.z),0xffd060,12,10,.2,.3);};
    return{wep:'shotgun',style:'gun',dur:1.4,near:1,ev:[[.1,()=>mDash(e,mYaw(e))],[.45,blastOne(11,.42)],[1.05,blastOne(18+ph*3,.65)],[1.1,()=>{const [bx,bz]=fwd(mYaw(e),-30);e.vel.x=bx;e.vel.z=bz;e.vel.y=7;e.grounded=false;}]]};},
  scythe:(e)=>({wep:'scythe',style:'slash',swings:2,dur:.9,near:1,ev:[[.28,()=>{mLunge(e,18);mMelee(e,5,2.5,17,0xff2a5f);}],[.72,()=>{mLunge(e,18);mMelee(e,5,2.5,17,0xff2a5f);}]]}),
  reaper:(e,ph)=>({wep:'scythe',style:'slash',swings:1,dur:.7,far:1,ev:[[.35,()=>{for(const off of ph>=2?[-.45,.45]:[0]){
      const a=mYaw(e)+off,m=M.scythe.clone();m.visible=true;m.scale.setScalar(1.4);scene.add(m);const ox=e.pos.x,oz=e.pos.z,len=clamp(mDist(e)+6,12,24);
      lasting(1.5,(dt,t)=>{const k=t/1.5,out=Math.sin(Math.min(1,k)*Math.PI),side=Math.sin(Math.min(1,k)*TAU)*3,[dx,dz]=fwd(a,out*len),x=lerp(ox,e.pos.x,k)+dx+Math.cos(a)*side,z=lerp(oz,e.pos.z,k)+dz-Math.sin(a)*side;
        m.position.set(x,1.1,z);m.rotation.y+=dt*24;if(Math.random()<dt*60)spawn(x+rnd(-1,1),1.1,z+rnd(-1,1),0,0,0,0xff2a5f,.2,.3,0,false);
        if(Math.hypot(P.pos.x-x,P.pos.z-z)<2.1&&P.pos.y<2.6)hurtPlayer(18,m.position);},[m]);}
    sfx('heavy',e.pos.x,e.pos.z);sfx('slash',e.pos.x,e.pos.z);}]]}),
  discs:(e,ph)=>{const ev=[];for(let i=0;i<3+ph;i++)ev.push([.25+i*.22,()=>{e.aim=aimFrom(e.pos.x,e.pos.z,.4,19);gunShot(e,e.aim+(i%2?.25:-.25)*(i>0),19,{size:1.6,dmg:13,color:i%2?0xff2bd6:0x2bff88,bounce:3,life:4.5});sfx('ricochet',e.pos.x,e.pos.z);e.swing=1;}]);
    return{wep:'disc',style:'gun',dur:.5+(3+ph)*.22,strafe:1,ev};},
  shield:(e)=>({wep:'disc',style:'gun',dur:.35,ev:[[.1,()=>{sfx('key_reveal');const d=[0,1,2].map(i=>{const m=discModel(scene,.55);return m;});
    lasting(3.4,(dt,t)=>{d.forEach((m,i)=>{const a=t*7+i*TAU/3,x=e.pos.x+Math.sin(a)*3,z=e.pos.z+Math.cos(a)*3;m.position.set(x,e.pos.y+1.1,z);m.rotation.y+=dt*30;
        if(Math.hypot(P.pos.x-x,P.pos.z-z)<1.1&&P.pos.y<e.pos.y+2.2)hurtPlayer(12,m.position);
        for(let k=W.bolts.length-1;k>=0;k--){const b=W.bolts[k];if(!b.stuck&&b.m.position.distanceTo(m.position)<1.2){burst(m.position,0xffffff,8,8,.15,.25);scene.remove(b.m);W.bolts.splice(k,1);}}});},d);}]]})
};
const NEAR=['katana','claymore','scythe','shotgun','cyclone','iai'],MID=['iai','katana','shotgun','discs','reaper','cyclone','plunge','crossbow'],FAR=['rifle','lance','crossbow','discs','reaper','iai','plunge'];
function mirrorBrain(e,dt,t){
  const d=mDist(e),a=mYaw(e),ph=e.phase;
  e.dashes=Math.min(3,e.dashes+dt/CFG.dashRegen);e.dodgeCd-=dt;
  if(e.spawnT||P.dead){e.act=null;}
  else{
    // reads your swings and your aim, and dashes out of the way
    const lookingAtIt=Math.abs(wrapA(P.aim-(a+Math.PI)))<.3,threat=(W.anim&&d<7)||(mouse.l&&lookingAtIt)||W.bolts.some(b=>!b.stuck&&b.m.position.distanceTo(e.pos)<9);
    if(threat&&e.dodgeCd<=0&&!(e.act&&e.act.still)){
      if(Math.random()<dt*(1.2+ph*.5)&&mDash(e,a+(Math.random()<.5?1:-1)*(Math.PI/2+rnd(-.3,.5))))e.dodgeCd=1.3-ph*.2;
    }
    if(!e.act){
      e.gap-=dt;
      if(e.gap<=0){
        const list=(d<7?NEAR:d<15?MID:FAR).filter(n=>!e.recent.includes(n));
        let name=list[Math.floor(rnd(0,list.length))]||'rifle';
        if(ph>=2&&!e.recent.includes('shield')&&Math.random()<.14)name='shield';
        e.recent=[name,...e.recent].slice(0,3);
        e.act=Object.assign({t:0,i:0},MOVES[name](e,ph));e.wep=e.act.wep;sfx('swap',e.pos.x,e.pos.z,.6);
        // closes in for blades and opens up for guns, the way you would
        if(e.act.near&&d>8)mDash(e,a);else if(e.act.far&&d<7)mDash(e,a+Math.PI+rnd(-.6,.6));
      }
    }
  }
  const act=e.act;
  if(e.dashT>0){
    e.dashT-=dt;e.inv=e.dashT;e.vel.set(e.dashDir.x*CFG.dashSpeed,0,e.dashDir.z*CFG.dashSpeed);
    for(let i=0;i<3;i++)spawn(e.pos.x+rnd(-.5,.5),e.pos.y+rnd(.3,2.4),e.pos.z+rnd(-.5,.5),0,0,0,i?MC:MW,.3,.25,0,false);
    if(e.dashT<=0){e.vel.multiplyScalar(.25);e.inv=0;}
  }else{
    e.inv=0;
    let tx=0,tz=0;const side=Math.sin(t*.8)>0?1:-1;
    if(!e.spawnT){
      if(act&&act.chase){tx=Math.sin(a)*act.chase;tz=Math.cos(a)*act.chase;}
      else if(!act||act.strafe||act.near){const want=act&&act.near?3:11,toward=clamp((d-want)*.5,-1,1),orb=act&&act.near?.2:side*.85,sp=CFG.run*(act&&act.strafe?.55:act&&act.near?.9:1);
        tx=(Math.sin(a)*toward+Math.cos(a)*orb)*sp;tz=(Math.cos(a)*toward-Math.sin(a)*orb)*sp;}
    }
    const k=damp(e.grounded?9:2,dt);e.vel.x=lerp(e.vel.x,tx,k);e.vel.z=lerp(e.vel.z,tz,k);
    if(e.grounded&&!act&&!e.spawnT&&Math.random()<dt*.5){e.vel.y=CFG.jump*.8;e.grounded=false;sfx('jump',e.pos.x,e.pos.z,.6);}
    e.vel.y-=CFG.gravity*dt;
  }
  moveBody(e,dt);e.pos.x=near(e.pos.x,e.def.cx);e.pos.z=nearZ(e.pos.z);
  if(act){
    act.t+=dt;while(act.i<act.ev.length&&act.t>=act.ev[act.i][0])act.ev[act.i++][1]();
    act.tick&&act.tick(act.t);
    if(act.t>=act.dur&&e.act===act){e.act=null;e.gap=[0,.45,.25,.08][ph]*rnd(.6,1.3);}
  }
  const g=e.g,k=1-e.spawnT/1.6;
  g.position.set(e.pos.x,e.pos.y,e.pos.z);
  if(!(act&&act.still))e.aim+=wrapA(a-e.aim)*damp(14,dt);
  g.rotation.y=e.aim;g.scale.set(1.18,Math.max(.05,k)*1.18,1.18);
  e.pose(e,t,dt);
}
