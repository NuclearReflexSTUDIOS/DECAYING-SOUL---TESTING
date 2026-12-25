'use strict';
/* ============ BOSSES: three arenas north of the world, reached through portals in the plaza ============ */
const ARENA_Z=-400,AH=26;   // centre line and half-size of every arena
const inArenaZone=z=>z<-250;

/* ---- portals ---- */
const portals=[];
function makePortal(x,z,color,label,to,exit){
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  const ring=mesh(new THREE.TorusGeometry(1.7,.2,5,20),glow(color),0,2.1,0,g);
  const swirl=[0,1,2].map(i=>{const m=mesh(new THREE.RingGeometry(.25+i*.42,.55+i*.42,5+i*2),glow(color,{transparent:true,opacity:.3+i*.08,side:THREE.DoubleSide,depthWrite:false}),0,2.1,0,g);return m;});
  for(const s of [-1,1])mesh(boxGeo(.5,3.4,.7),mat(0x23262e,TEX.rock),s*2.1,1.7,0,g);
  const pad=flatMesh(new THREE.RingGeometry(1.5,1.75,24),warnMat(color,.8),x,z,.08);
  const sg=sign(label,x,4.9,z,.62,'#'+color.toString(16).padStart(6,'0'));
  const p={x,z,g,pad,sg,ring,swirl,to,exit,t:0,open:!exit};portals.push(p);
  if(exit)g.visible=pad.visible=sg.visible=false;
  return p;
}
function showPortal(p,v){p.open=v;p.g.visible=p.pad.visible=p.sg.visible=v;p.t=0;}
function updatePortals(dt,t){
  for(const p of portals){
    if(!p.open)continue;
    p.swirl.forEach((m,i)=>m.rotation.z=t*(1.4+i*.7)*(i%2?-1:1));
    const on=Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<1.7&&P.pos.y<1&&!P.dead;
    p.t=on?p.t+dt:0;
    p.ring.scale.setScalar(1+Math.min(1,p.t/.7)*.25+Math.sin(t*3)*.02);
    if(on&&Math.random()<dt*40)spawn(p.x+rnd(-1.5,1.5),.2,p.z+rnd(-1,1),0,rnd(4,9),0,p.ring.material.color.getHex(),.2,.4,0,false);
    if(p.t>.7){p.t=0;p.to();break;}
  }
}

/* ---- arena scenery ---- */
function arenaFloor(cx,color,map,rep=8){
  const m=mesh(tiledBox(AH*2+2,1,AH*2+2,rep),mat(color,map),cx,-.5,ARENA_Z);m.castShadow=false;
  for(const [x,z,w,d] of [[0,-AH-2,AH*2+8,4],[0,AH+2,AH*2+8,4],[-AH-2,0,4,AH*2],[AH+2,0,4,AH*2]])ghostBox(cx+x,ARENA_Z+z,w,d,12);
}
const deco=(geo,material,x,y,z,parent)=>{const m=mesh(geo,material,x,y,z,parent);m.castShadow=false;return m;};
function buildCity(cx){
  _seed=8100;arenaFloor(cx,0x4a4d55,TEX.concrete);
  const paint=glow(0xd8c25a),white=glow(0xc8ccd4);
  for(let z=-22;z<=22;z+=6)deco(boxGeo(.35,.04,3),paint,cx,.02,ARENA_Z+z);
  for(let x=-22;x<=22;x+=2.6)for(const z of [-17,17])deco(boxGeo(1.3,.04,3),white,cx+x,.02,ARENA_Z+z);
  const block=(x,z,w,d,h)=>{const col=[0x2c3040,0x3a2f3a,0x27343c][Math.floor(srnd(0,3))];deco(tiledBox(w,h,d,5),mat(col,TEX.brick),cx+x,h/2,ARENA_Z+z);
    for(let y=2;y<h-1;y+=2.6)for(let i=-w/2+1;i<w/2-.5;i+=2.2)if(srnd()<.55)deco(boxGeo(1,1.3,.05),glow(srnd()<.8?0xffcf7a:0x7ad8ff),cx+x+i,y,ARENA_Z+z+d/2+.03);
    deco(boxGeo(w+.4,.5,d+.4),mat(0x15171e),cx+x,h,ARENA_Z+z);};
  for(let x=-30;x<=30;x+=10)block(x,-AH-7,9,8,srnd(10,22));
  for(let z=-22;z<=18;z+=10){block(-AH-7,z,8,9,srnd(6,13));block(AH+7,z,8,9,srnd(6,13));}
  for(let x=-30;x<=30;x+=7)deco(boxGeo(6,1.2,1),mat(x%14?0x9aa0a8:0xd8a23a,TEX.concrete),cx+x,.6,ARENA_Z+AH+1);
  for(const [x,z] of [[-23,-23],[23,-23],[-23,23],[23,23]]){deco(G.cyl(.18,.22,7),mat(0x22252c),cx+x,3.5,ARENA_Z+z);deco(G.ball(.55),glow(0xffd28a),cx+x,7.2,ARENA_Z+z);}
  sign('NO EXIT // SECTOR 9',cx,9,ARENA_Z-AH-2,1.6,'#ff2bd6');
}
function buildVoid(cx){
  _seed=8200;arenaFloor(cx,0x1b1426,TEX.rock);
  const line=glow(0x8a2be2),hot=glow(0xff2bd6);
  for(let i=-24;i<=24;i+=8){deco(boxGeo(.1,.04,AH*2),line,cx+i,.02,ARENA_Z);deco(boxGeo(AH*2,.04,.1),line,cx,.02,ARENA_Z+i);}
  for(const s of [-1,1]){deco(boxGeo(AH*2+2,.3,.3),hot,cx,.1,ARENA_Z+s*(AH+1));deco(boxGeo(.3,.3,AH*2+2),hot,cx+s*(AH+1),.1,ARENA_Z);}
  const bits=[];
  for(let i=0;i<70;i++){const a=srnd(0,TAU),r=srnd(34,70),m=deco(srnd()<.5?G.gem(srnd(.6,3.5)):boxGeo(srnd(1,5),srnd(.4,2),srnd(1,5)),mat(0x2a1c3c,TEX.rock),cx+Math.cos(a)*r,srnd(-18,10),ARENA_Z+Math.sin(a)*r);
    if(i%5===0)deco(G.gem(.5),hot,0,0,0,m).position.set(0,2,0);bits.push({m,y:m.position.y,p:srnd(0,TAU)});}
  spins.push(t=>{if(!inArenaZone(P.pos.z))return;for(const b of bits){b.m.position.y=b.y+Math.sin(t*.6+b.p)*1.4;b.m.rotation.x=t*.2+b.p;b.m.rotation.y=t*.15;}});
}
function buildSnowArena(cx){
  _seed=8300;arenaFloor(cx,0xdbe6f6,TEX.ground);
  const ice=mat(0xa8d8ff,TEX.rock,{emissive:0x1c4466});
  for(let i=0;i<120;i++){const side=i%4,u=srnd(-AH-4,AH+4),o=AH+srnd(1.5,7),x=side<2?u:(side===2?-o:o),z=side<2?(side?o:-o):u,h=side===1?srnd(1,2.6):srnd(2.5,9);
    const m=deco(G.cone(srnd(.6,1.7),h,5),ice,cx+x,h/2-.3,ARENA_Z+z);m.rotation.set(srnd(-.25,.25),srnd(0,3),srnd(-.25,.25));}
  for(let i=0;i<40;i++){const x=srnd(-44,44),z=srnd(-AH-22,-AH-10),h=srnd(5,11);
    deco(G.cone(h*.28,h,6),mat(0x2e4a52,TEX.rock),cx+x,h/2,ARENA_Z+z);deco(G.cone(h*.13,h*.34,6),mat(0xeef4ff),cx+x,h*.86,ARENA_Z+z);}
  for(let i=0;i<26;i++){const m=deco(new THREE.CircleGeometry(srnd(1,3.2),7),mat(0xbcd8f2),cx+srnd(-23,23),.02+i*.001,ARENA_Z+srnd(-23,23));m.rotation.x=-Math.PI/2;}
}

/* ---- boss bodies ---- */
function bossSkin(color){return new THREE.MeshLambertMaterial({color,map:TEX.vine,flatShading:true});}
function foremanModel(g){
  const skin=bossSkin(0xffffff),steel=mat(0x33373f,TEX.rock),yellow=mat(0xd8a23a,TEX.concrete),black=mat(0x14151a),lamp=glow(0xfff3c0),red=glow(0xff3a2a);
  for(const s of [-1,1])part(g,s*1.5,.7,0,[[black,[[G.box(1,1.3,4.2),0,0,0]],1.05],[steel,[0,1,2,3].map(i=>[G.cyl(.5,.5,1.2,8),0,-.25,-1.5+i,0,0,Math.PI/2])]]);
  const torso=part(g,0,1.6,0,[[skin,[[G.box(3.2,2.3,2.4),0,1.1,0],[G.box(2,.7,1.8),0,-.15,0]],1.05],
    [yellow,[[G.box(3.4,.45,2.6),0,2.3,0],[G.box(.8,1.6,.2),-.9,1.05,1.3],[G.box(.8,1.6,.2),.9,1.05,1.3]]],
    [black,[0,1,2,3,4].map(i=>[G.box(.3,.5,.05),-1.4+i*.7,2.3,1.33,0,0,.6])],
    [red,[[G.box(.7,.7,.15),0,1.05,1.28]]],
    [steel,[[G.cyl(.25,.3,1.8),-1.1,3,-.8],[G.cyl(.25,.3,1.4),1.1,2.8,-.8]]]]);
  const head=part(torso,0,2.9,.5,[[steel,[[G.box(1.3,.9,1),0,0,0]],1.08],[lamp,[[G.cyl(.34,.34,.14,10),-.32,.02,.55,Math.PI/2],[G.cyl(.34,.34,.14,10),.32,.02,.55,Math.PI/2]]]]);
  const claw=part(torso,-2.1,1.7,0,[[steel,[[G.ball(.7),0,0,0],[G.box(.55,1.8,.55),-.2,-.9,.2,-.2]],1.07],[skin,[[G.box(1.1,1.1,1.3),-.35,-2,.5]],1.07],[yellow,[[G.cone(.22,.9,4),-.7,-2.5,1.2,2.2],[G.cone(.22,.9,4),0,-2.5,1.2,2.2]]]]);
  const crane=part(torso,2,2,0,[[yellow,[[G.box(.5,.5,2.8),.3,.5,1,-.35],[G.ball(.6),0,0,0]],1.08]]);
  const ball=part(crane,.3,1,2.3,[[black,[[G.ball(1,1),0,-1.9,0]],1.08],[steel,[[G.cyl(.06,.06,1.5),0,-.6,0],...[0,1,2,3,4,5].map(i=>[G.cone(.22,.6,4),Math.cos(i*1.05)*1.05,-1.9,Math.sin(i*1.05)*1.05,Math.sin(i*1.05)*1.57,0,-Math.cos(i*1.05)*1.57])]]]);
  return{skin,pose(e,t,moving){
    torso.position.y=1.6+Math.sin(t*9)*.04*moving+Math.sin(t*2)*.05;
    crane.rotation.x=e.swing>0?-1.6+(1-e.swing)*2.2:e.wind>0?-1.5:0;crane.rotation.y=e.wind>0?Math.sin(t*14)*.3:0;
    ball.rotation.x=-crane.rotation.x+Math.sin(t*3)*.2;claw.rotation.x=e.charging>0||e.wind>0?-1.2:Math.sin(t*2)*.15;
    head.rotation.y=Math.sin(t*1.4)*.4*(e.wind>0?0:1);torso.rotation.x=e.tired>0?.35:e.charging>0?.25:0;
  }};
}
function nullModel(g){
  const skin=bossSkin(0xd8c8ff),white=glow(0xf4f0ff),black=glow(0x04030a),iris=glow(0xff2bd6),shard=mat(0x3a2458,TEX.rock,{emissive:0x200c3a});
  const eye=part(g,0,1.6,0,[[white,[[G.ball(1.7,1),0,0,0]],1.07],[iris,[[G.cyl(.85,.85,.2,14),0,0,1.6,Math.PI/2]]],[black,[[G.cyl(.4,.4,.22,10),0,0,1.68,Math.PI/2]]],[white,[[G.box(.16,.16,.05),.18,.18,1.81]]]]);
  const lids=[1,-1].map(s=>part(eye,0,0,0,[[skin,[[new THREE.SphereGeometry(1.86,12,6,0,TAU,0,Math.PI*.34),0,0,0,s>0?0:Math.PI]]]]));
  const rings=[2.8,3.5,4.2].map((r,i)=>part(g,0,1.6,0,[[i===1?skin:shard,[[G.torus(r,.16,24,TAU*.72),0,0,0],...[0,1,2,3,4].map(k=>[G.gem(.38),Math.cos(k)*r,Math.sin(k)*r,0,0,0,k,1,2.2,1])]]]));
  const tail=part(g,0,0,0,[[shard,[0,1,2,3,4,5].map(i=>[G.cone(.45-i*.05,1.3,4),Math.sin(i*2)*.3,-.3-i*.55,-.2,Math.PI])]]);
  return{skin,pose(e,t){
    rings.forEach((r,i)=>{r.rotation.x=t*(.5+i*.3)+i;r.rotation.y=t*(.8-i*.45);r.rotation.z=t*.4*(i%2?-1:1);r.scale.setScalar(e.wind>0?.7+Math.sin(t*20)*.05:1);});
    const open=e.tired>0?.15:e.wind>0?1.15:.75+Math.sin(t*1.7)*.12-(Math.sin(t*.9)>.985?.75:0);
    lids[0].rotation.x=-open;lids[1].rotation.x=open;tail.rotation.z=Math.sin(t*2)*.3;
    eye.scale.setScalar(1+(e.wind>0?Math.sin(t*30)*.05:0));
  }};
}
/* ---- attacks ---- */
const near=(v,cx)=>clamp(v,cx-AH+3,cx+AH-3),nearZ=v=>clamp(v,ARENA_Z-AH+3,ARENA_Z+AH-3);
const aimAt=e=>Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
function falling(x,z,geo,material,time=.3){
  const m=new THREE.Mesh(geo,material);m.position.set(x,14,z);scene.add(m);m.userData.shared=false;
  lasting(time+.7,(dt,t)=>{if(t>time-.0001)m.position.y=1;else m.position.y=1+13*(1-t/time);},[m]);
}
function fan(e,n,speed,color,off=0,y=1.2){const from=new THREE.Vector3(e.pos.x,y,e.pos.z);for(let i=0;i<n;i++){const a=i/n*TAU+off;fireShot(from,new THREE.Vector3(e.pos.x+Math.sin(a),y,e.pos.z+Math.cos(a)),speed,color);}}
/* ---- summoning: only the four enemy classes that exist ---- */
const minions=()=>enemies.filter(o=>o.minion&&!o.gone&&!o.dead);
function summon(e,kinds,cap=5){
  let room=cap-minions().length;
  kinds.forEach((kind,i)=>{if(room--<=0)return;
    const a=i/kinds.length*TAU+rnd(0,1),x=near(e.pos.x+Math.sin(a)*8,e.home.x),z=nearZ(e.pos.z+Math.cos(a)*8),col=e.def.color;
    warnCircle(x,z,KIND[kind].r+1.1,.8,0,col,()=>{
      if(!BOSS)return;
      addEnemy(kind,x,z);const m=enemies[enemies.length-1];m.minion=true;m.spawnT=.6;m.cd=rnd(1,2);
      pillar(x,z,col,1.8,18,.6);ringFx(x,.2,z,col,6,.4);burst(new THREE.Vector3(x,1,z),col,20,10,.3,.6);sfx('e_spiral',x,z,.7);});
  });
  sfx('boss_phase',e.pos.x,e.pos.z,.6);
}
function canSummon(){return minions().length<2;}
/* a blast that reads from across the room */
function blast(x,z,color,r){pillar(x,z,color,r*.6,16,.45);ringFx(x,.3,z,color,r*1.5,.4);ringFx(x,.35,z,0xffffff,r,.25);burst(new THREE.Vector3(x,.6,z),color,22,13,.32,.6);burst(new THREE.Vector3(x,.6,z),0xffffff,10,9,.22,.4);}

/* each attack returns how long the boss is busy with it */
const ORANGE=0xff8a2a,YELLOW=0xffd23f,PINK=0xff2bd6,VIOLET=0xb46bff,CYAN=0x38d6e0;
const FOREMAN=[
  function wreck(e,ph){e.wind=.75;warnCircle(e.pos.x,e.pos.z,6,.75,26,ORANGE,()=>{const slam=(k)=>{e.swing=1;shake(.9);FX.flash=.35;sfx('slam',e.pos.x,e.pos.z);blast(e.pos.x,e.pos.z,ORANGE,6);shockRing(e.pos.x,e.pos.z,17,34,18,ORANGE);ringShot(e.pos.x,e.pos.z,22+ph*4,9+k*2,k%2?YELLOW:ORANGE,k*.13);};
      slam(0);for(let k=1;k<ph+1;k++)later(.42*k,()=>slam(k));});return 1.3+ph*.45;},
  function charge(e,ph){const one=()=>{e.wind=.6;const a=aimAt(e);e.ax=Math.sin(a);e.az=Math.cos(a);warnLine(e.pos.x,e.pos.z,a,40,5,.6,0,ORANGE);
      later(.6,()=>{e.charging=.95;sfx('heavy');for(let i=0;i<9;i++)later(i*.1,()=>{if(e.charging<=0)return;for(const s of [-1,1])bullet({x:e.pos.x,z:e.pos.z,a:a+s*Math.PI/2,s:2,acc:11,color:YELLOW,life:4});});});};
    one();if(ph>=3)later(1.75,()=>{if(!e.tired)one();});return ph>=3?3.4:1.8;},
  function girders(e,ph){e.wind=.5;const n=6+ph*3;for(let i=0;i<n;i++)later(.2+i*.2,()=>{const lead=i%2?.5:0,x=near(P.pos.x+P.vel.x*lead+rnd(-2,2),e.home.x),z=nearZ(P.pos.z+P.vel.z*lead+rnd(-2,2));
      warnCircle(x,z,2.6,.75,16,YELLOW,()=>{sfx('boom',x,z,.6);shake(.3);blast(x,z,YELLOW,2.6);ringShot(x,z,7+ph,8,ORANGE,rnd(0,1),{size:.85,life:3});});
      later(.45,()=>falling(x,z,boxGeo(.7,.7,4.6),mat(0xa0522d,TEX.brick)));});return .5+n*.2;},
  function rivets(e,ph){e.wind=.5;const n=18+ph*8;for(let i=0;i<n;i++)later(.45+i*.065,()=>{const a=aimAt(e)+Math.sin(i*.45)*.4;bullet({x:e.pos.x,z:e.pos.z,a,s:19,color:YELLOW});
      if(ph>=2&&i%3===0)for(const s of [-1,1])bullet({x:e.pos.x,z:e.pos.z,a:a+s*.55,s:13,color:ORANGE});if(i%4===0)sfx('shot_rifle',e.pos.x,e.pos.z,.4);e.swing=.6;});return .7+n*.065;},
  function barricade(e,ph){e.wind=.9;const cx=e.home.x,rows=2+ph;for(let k=0;k<rows;k++)later(.5+k*.85,()=>{const side=k%2?-1:1,gap=clamp(P.pos.x-cx+rnd(-9,9),-20,20);
      for(let x=-25;x<=25;x+=1.7)if(Math.abs(x-gap)>2.7)bullet({x:cx+x,z:ARENA_Z-side*AH,a:side>0?0:Math.PI,s:13,color:k%2?YELLOW:ORANGE,size:1.1});sfx('heavy');});return 1.2+rows*.85;},
  function traffic(e,ph){e.wind=.8;const cx=e.home.x,lanes=[-16,-8,0,8,16].sort(()=>Math.random()-.5).slice(0,3);const zp=clamp(Math.round((P.pos.z-ARENA_Z)/8)*8,-16,16);if(!lanes.includes(zp))lanes[0]=zp;
    lanes.forEach((o,i)=>{const dir=i%2?1:-1,z=ARENA_Z+o;warnLine(cx-dir*AH,z,dir*Math.PI/2,AH*2,4.4,1,0,YELLOW);
      later(1,()=>{const g=new THREE.Group();g.position.set(cx-dir*(AH+2),0,z);g.rotation.y=dir*Math.PI/2;mesh(boxGeo(2.6,1.2,5),mat([0xc0392b,0x2b6bff,0xd8a23a][i%3],TEX.concrete),0,1,0,g);mesh(boxGeo(2.3,.9,2.4),mat(0x1a1d26),0,2,-.3,g);for(const s of [-1,1]){mesh(boxGeo(.5,.3,.1),glow(0xfff3c0),s*.8,1,2.52,g);mesh(boxGeo(.3,.9,.9),mat(0x0c0d10),s*1.35,.5,1.6,g);mesh(boxGeo(.3,.9,.9),mat(0x0c0d10),s*1.35,.5,-1.6,g);}
        runner(g,dir*44,0,(AH*2+4)/44,22,2.6,1.6);sfx('dash',g.position.x,z);});});return 2.1;},
  function crew(e,ph){e.wind=1;e.swing=1;summon(e,ph>=3?['borg','sinner','sinner','guard']:ph===2?['guard','guard','sinner','sinner']:['sinner','sinner','guard']);return 1.3;}
];
function beam(e,arms,dir){
  const meshes=[],a0=aimAt(e)+1*-dir;
  for(let i=0;i<arms;i++){const g=new THREE.Group();g.position.set(e.pos.x,1,e.pos.z);const m=new THREE.Mesh(boxGeo(.5,.5,34),warnMat(PINK,.9));m.position.z=17;g.add(m);
    const halo=new THREE.Mesh(boxGeo(1.5,1.1,34),glow(PINK,{transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false}));halo.position.z=17;g.add(halo);scene.add(g);meshes.push(g);}
  lasting(.8+3.4,(dt,t)=>{
    const live=t>.8,a=a0+dir*Math.max(0,t-.8)*1.15;
    meshes.forEach((g,i)=>{const b=a+i*TAU/arms;g.position.set(e.pos.x,1,e.pos.z);g.rotation.y=b;g.scale.x=g.scale.y=live?1.3+Math.sin(t*40)*.2:.18;
      if(!live)return;const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,along=dx*Math.sin(b)+dz*Math.cos(b),side=Math.abs(dx*Math.cos(b)-dz*Math.sin(b));
      if(Math.random()<dt*30){const r=rnd(3,30);spawn(e.pos.x+Math.sin(b)*r,1,e.pos.z+Math.cos(b)*r,rnd(-4,4),rnd(2,7),rnd(-4,4),0xffd0f4,.18,.3);}
      if(along>0&&along<34&&side<.85&&P.pos.y<1.3&&P.dashT<=0)hurtPlayer(20);});
  },meshes);
}
const NULLATK=[
  function well(e,ph){e.wind=2.3;warnCircle(e.pos.x,e.pos.z,7,2.3,30,PINK,()=>{blast(e.pos.x,e.pos.z,PINK,8);shake(.8);FX.flash=.4;sfx('boom',e.pos.x,e.pos.z);ringShot(e.pos.x,e.pos.z,28+ph*4,12,PINK);});
    for(let k=0;k<ph+1;k++)later(.2+k*.5,()=>{const n=20,gap=Math.floor(rnd(0,n));for(let i=0;i<n;i++){if((i-gap+n)%n<3)continue;const a=i/n*TAU;bullet({x:e.pos.x+Math.sin(a)*22,z:e.pos.z+Math.cos(a)*22,a:a+Math.PI,s:9,color:VIOLET,life:2.4});}});
    lasting(2.3,dt=>{const dx=e.pos.x-P.pos.x,dz=e.pos.z-P.pos.z,d=Math.hypot(dx,dz)||1;if(d>2&&P.dashT<=0){P.pos.x+=dx/d*8*dt;P.pos.z+=dz/d*8*dt;}
      if(Math.random()<dt*50){const a=rnd(0,TAU),r=rnd(9,18);spawn(e.pos.x+Math.cos(a)*r,1.2,e.pos.z+Math.sin(a)*r,-Math.cos(a)*r*2.2,0,-Math.sin(a)*r*2.2,0xc07bff,.2,.4,0,false);}});return 2.9;},
  function spiral(e,ph){e.wind=2.2;const arms=2+ph,dir=Math.random()<.5?1:-1,n=30;for(let i=0;i<n;i++)later(.3+i*.075,()=>{ringShot(e.pos.x,e.pos.z,arms,11,VIOLET,i*.21*dir);
      if(ph>=2&&i%2===0)ringShot(e.pos.x,e.pos.z,arms,8,PINK,-i*.17*dir,{size:.8});if(i%4===0)sfx('e_spiral',e.pos.x,e.pos.z,.5);});return .5+n*.075;},
  function sweep_(e,ph){e.wind=4;beam(e,ph>=2?3:2,Math.random()<.5?1:-1);for(let k=0;k<3;k++)later(1.1+k*.95,()=>ringShot(e.pos.x,e.pos.z,14+ph*3,7,0xffffff,k*.2,{size:.8}));sfx('e_ring',e.pos.x,e.pos.z);return 4.3;},
  function blink(e,ph){const go=()=>{blast(e.pos.x,e.pos.z,VIOLET,3);const a=rnd(0,TAU);e.pos.x=near(P.pos.x+Math.cos(a)*11,e.home.x);e.pos.z=nearZ(P.pos.z+Math.sin(a)*11);blast(e.pos.x,e.pos.z,PINK,3);sfx('e_spiral',e.pos.x,e.pos.z);
      later(.3,()=>{ringShot(e.pos.x,e.pos.z,18,13,0xffffff,rnd(0,1));fanShot(e.pos.x,e.pos.z,aimAt(e),5,.5,20,PINK);sfx('e_ring',e.pos.x,e.pos.z);});};
    for(let k=0;k<2+ph;k++)later(k*.6,go);return .6*(2+ph)+.3;},
  function bloom(e,ph){e.wind=1.4;const rings=1+ph;for(let k=0;k<rings;k++)later(.3+k*.4,()=>{ringShot(e.pos.x,e.pos.z,16,15+k*2,k%2?PINK:CYAN,k*.2,{wait:1.1,then:17,life:5});sfx('e_ring',e.pos.x,e.pos.z,.8);pillar(e.pos.x,e.pos.z,CYAN,2,10,.3);});return 1.6+rings*.4;},
  function unwrite(e,ph){e.wind=1.5;const cx=e.home.x,s=AH*2/6,odd=Math.floor((P.pos.x-(cx-AH))/s)+Math.floor((P.pos.z-(ARENA_Z-AH))/s)&1;
    for(const [wave,delay] of [[odd,1.4],[1-odd,2.6]])for(let i=0;i<6;i++)for(let j=0;j<6;j++){if((i+j&1)!==wave)continue;const x=cx-AH+s*(i+.5),z=ARENA_Z-AH+s*(j+.5);
      later(delay-1.1,()=>{const m=flatMesh(new THREE.PlaneGeometry(s*.94,s*.94),warnMat(0x8a2be2,.2),x,z,.06);let lit=false;
        lasting(1.45,(dt,t)=>{m.material.opacity=t<1.1?.12+t*.25:.95;if(t>1.1&&!lit){lit=true;pillar(x,z,VIOLET,2,8,.35);}if(t>1.1&&t<1.25&&Math.abs(P.pos.x-x)<s/2&&Math.abs(P.pos.z-z)<s/2&&P.pos.y<1)hurtPlayer(18);},[m]);});}
    later(1.4,()=>{shake(.5);sfx('boom',undefined,undefined,.6);ringShot(e.pos.x,e.pos.z,20,9,PINK);});later(2.6,()=>{shake(.5);sfx('boom',undefined,undefined,.6);ringShot(e.pos.x,e.pos.z,20,9,PINK,.16);});return 3.1;},
  function choir(e,ph){e.wind=1;summon(e,ph>=3?['angel','angel','sinner','sinner','guard']:ph===2?['angel','angel','sinner']:['angel','sinner']);return 1.3;}
];

/* ---- the three of them ---- */
const BOSSES=[
  {id:'city',name:'BOSS ONE',cx:0,hp:3800,r:2.5,h:5.4,fly:0,speed:6,bytes:150,color:ORANGE,blood:0x3a2a24,model:foremanModel,attacks:FOREMAN,build:buildCity,
    pick:(e,ph)=>ph===1?[0,1,2,3,4,6]:[0,1,2,3,4,5,6],
    /* rivets keep coming while it walks */
    idle:(e,ph)=>{fanShot(e.pos.x,e.pos.z,aimAt(e),1+ph*2,.25+ph*.2,15,YELLOW);return 1.15-ph*.18;}},
  {id:'void',name:'BOSS TWO',cx:120,hp:3400,r:2.3,h:3.2,fly:1,speed:6,bytes:180,color:PINK,blood:0x8a2be2,model:nullModel,attacks:NULLATK,build:buildVoid,
    pick:(e,ph)=>ph===1?[0,1,2,3,4,6]:[0,1,2,3,4,5,6],
    idle:(e,ph)=>{e.spin=(e.spin||0)+.47;ringShot(e.pos.x,e.pos.z,1+ph,9,VIOLET,e.spin,{size:.85,turn:.25});return .2;}},
  {id:'snow',name:'BOSS THREE',cx:240,hp:3000,r:.75,h:2.7,fly:0,speed:CFG.run,bytes:220,color:CYAN,blood:0xcfeaff,model:mirrorModel,build:buildSnowArena,brain:mirrorBrain}
];
let BOSS=null;   // the one you are fighting
BOSSES.forEach(B=>{
  B.build(B.cx);
  const g=new THREE.Group();scene.add(g);const m=B.model(g);g.visible=false;
  const e={boss:true,kind:'boss',def:B,k:{spd:B.speed,blood:B.blood,splat:B.blood,bytes:B.bytes,fly:B.fly},g,skin:m.skin,pose:m.pose,rig:m,
    pos:new THREE.Vector3(B.cx,0,ARENA_Z-8),home:new THREE.Vector3(B.cx,0,ARENA_Z-8),vel:new THREE.Vector3(),r:B.r,h:B.h,hp:B.hp,max:B.hp,
    grounded:true,flash:0,stun:0,wob:0,dead:1,spawnT:0,elite:false,bar:healthBar(1,0)};
  e.bar.g.visible=false;enemies.push(e);B.e=e;
  B.exit=makePortal(B.cx,ARENA_Z+15,0x2bff88,'BACK TO THE PLAZA',()=>travel(0,0),true);
});
function travel(x,z){
  clearHazards();endBoss();closeDialog();closeShop();warp(x,0,z);P.iT=1.2;camYaw=camYawT=camTilt=0;FX.glitch=1.1;FX.flash=.6;sfx('checkpoint');
}
BOSSES.forEach((B,i)=>makePortal(-13+i*13,19,B.color,['BOSS ONE','BOSS TWO','BOSS THREE'][i],()=>{travel(B.cx,ARENA_Z+17);P.hp=P.maxHp;startBoss(B);},false));

function startBoss(B){
  const e=B.e;BOSS=B;clearHazards();showPortal(B.exit,false);
  Object.assign(e,{hp:e.max,dead:0,wind:0,swing:0,charging:0,tired:0,air:false,cd:1.4,busy:0,last:-1,phase:1,idleT:2.5,inv:0,spawnT:1.6,flash:0,ax:0,az:0});
  e.pos.copy(e.home);e.vel.set(0,0,0);e.g.visible=true;e.g.rotation.set(0,0,0);
  if(e.rig.reset)e.rig.reset(e);
  $('boss').hidden=false;$('bossName').textContent=B.name;sfx('boss_intro');shake(.6);
  pillar(e.pos.x,e.pos.z,B.color,4,30,1.4);ringFx(e.pos.x,.3,e.pos.z,B.color,14,1);
}
function endBoss(){
  if(!BOSS)return;
  const e=BOSS.e;e.dead=1;e.g.visible=false;BOSS=null;$('boss').hidden=true;P.chill=0;clearHazards();
  for(const o of enemies)if(o.minion){o.gone=true;o.dead=1;o.g.visible=false;o.bar.g.visible=false;}
  for(const s of shots)scene.remove(s.m);shots.length=0;
}
function killBoss(e){
  const B=e.def,c=centerOf(e);
  dropBytes(e.pos,B.bytes);gibs(c,0xd8d8d0,40,17);
  burst(c,B.blood,60,20,.4,1.2);burst(c,0xffffff,40,16,.3,1);ringFx(e.pos.x,.3,e.pos.z,B.color,22,.9);
  pillar(c.x,c.z,B.color,5,34,1.2);pillar(c.x,c.z,0xffffff,2,34,.8);
  for(let i=1;i<7;i++){const x=c.x+rnd(-5,5),z=c.z+rnd(-5,5);let t=0;popups.push(function boom(dt){if((t+=dt)<i*.16)return;blast(x,z,B.color,3);sfx('boom',x,z,.5);popups.splice(popups.indexOf(boom),1);});}
  sfx('boss_phase');sfx('boom');FX.flash=1;FX.slow=1.2;shake(1.4);
  endBoss();showPortal(B.exit,true);P.hp=P.maxHp;
}
function nextPhase(B,e){
  e.phase++;sfx('boss_phase');shake(1.1);FX.glitch=1.3;FX.flash=.7;FX.slow=.5;
  clearBullets();blast(e.pos.x,e.pos.z,B.color,10);pillar(e.pos.x,e.pos.z,0xffffff,3,30,.8);
  later(.45,()=>{ringShot(e.pos.x,e.pos.z,30,10,B.color);ringShot(e.pos.x,e.pos.z,30,7,0xffffff,.1);});
}
function updateBosses(dt,t){
  updateBullets(dt);
  updatePortals(dt,t);
  if(BOSS&&(!inArenaZone(P.pos.z)||Math.abs(P.pos.x-BOSS.cx)>AH+8))endBoss();
  if(!inArenaZone(P.pos.z))for(const B of BOSSES)if(B.exit.open)showPortal(B.exit,false);
  if(!BOSS)return;
  const B=BOSS,e=B.e;
  e.flash=Math.max(0,e.flash-dt);e.wob=Math.max(0,e.wob-dt*5);e.wind=Math.max(0,e.wind-dt);e.swing=Math.max(0,e.swing-dt*2.5);e.tired=Math.max(0,e.tired-dt);
  e.spawnT=Math.max(0,e.spawnT-dt);e.busy=Math.max(0,e.busy-dt);
  if(e.phase<3&&e.hp<e.max*(e.phase===1?.66:.33))nextPhase(B,e);
  const hp=Math.max(0,e.hp/e.max)*100+'%';$('bossHp').style.width=hp;$('bossChip').style.width=hp;
  if(B.brain){B.brain(e,dt,t);return;}
  const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,d=Math.hypot(dx,dz)||1;
  let moving=0;
  if(!e.spawnT&&!e.tired&&!P.dead){
    e.idleT-=dt;if(e.idleT<=0)e.idleT=B.idle(e,e.phase)*(e.busy?2.2:1);
    if(!e.busy){
      e.cd-=dt;
      if(e.cd<=0){
        const list=B.pick(e,e.phase).filter(i=>i!==e.last&&(i!==6||canSummon())),i=list[Math.floor(rnd(0,list.length))];
        e.last=i;e.busy=B.attacks[i](e,e.phase);e.cd=rnd(.25,.6)*(e.phase===3?.5:1);
      }
    }
  }
  if(e.charging>0){
    e.charging-=dt;e.vel.x=e.ax*36;e.vel.z=e.az*36;moving=1;
    const px=e.pos.x,pz=e.pos.z;moveBody(e,dt);
    if(d<e.r+P.r+.6&&P.pos.y<3)hurtPlayer(28,e.pos);
    if(Math.hypot(e.pos.x-px,e.pos.z-pz)<36*dt*.45){e.charging=0;e.tired=1.6;e.busy=0;shake(1);sfx('slam');blast(e.pos.x,e.pos.z,ORANGE,5);ringShot(e.pos.x,e.pos.z,24,10,ORANGE);}   // ran into a wall
    if(Math.random()<dt*40)spawn(e.pos.x+rnd(-2,2),.3,e.pos.z+rnd(-2,2),0,rnd(2,6),0,0x9aa0a8,.3,.4);
  }else{
    let tx=0,tz=0;
    if(!e.tired&&!e.spawnT&&!e.wind){
      if(B.id==='void'){const a=t*.45;tx=clamp(B.cx+Math.cos(a)*11-e.pos.x,-1,1)*B.speed;tz=clamp(ARENA_Z+Math.sin(a*1.3)*11-e.pos.z,-1,1)*B.speed;}
      else if(d>e.r+5){tx=dx/d*B.speed;tz=dz/d*B.speed;}
    }
    e.vel.x=lerp(e.vel.x,tx,damp(5,dt));e.vel.z=lerp(e.vel.z,tz,damp(5,dt));e.vel.y-=CFG.gravity*dt;moveBody(e,dt);
    moving=clamp(Math.hypot(e.vel.x,e.vel.z)/B.speed,0,1);
  }
  e.pos.x=near(e.pos.x,B.cx);e.pos.z=nearZ(e.pos.z);
  // you cannot stand inside it
  const push=e.r+P.r-.5;if(d<push&&P.pos.y<e.h*.8&&!B.fly){P.pos.x+=dx/d*(push-d);P.pos.z+=dz/d*(push-d);}
  const g=e.g,k=1-e.spawnT/1.6;
  g.position.set(e.pos.x,e.pos.y+(B.fly?B.fly+Math.sin(t*1.8)*.4:0),e.pos.z);
  if(!e.charging&&!e.wind&&!e.tired)g.rotation.y+=wrapA(Math.atan2(dx,dz)-g.rotation.y)*damp(5,dt);
  else if(e.charging||B.id==='city'&&e.wind&&e.last===1)g.rotation.y=Math.atan2(e.ax,e.az);
  g.scale.set(1+e.wob*.02,Math.max(.05,k)*(1-e.wob*.02),1+e.wob*.02);
  e.pose(e,t,moving);
  e.skin.emissive.setHex(e.flash>0?0x888888:e.wind>0&&Math.floor(t*14)%2?0x661018:e.tired>0?0x444400:0);
  if(e.wind>0&&Math.random()<dt*60){const a=rnd(0,TAU),r=rnd(3,6);spawn(e.pos.x+Math.cos(a)*r,rnd(.5,4),e.pos.z+Math.sin(a)*r,-Math.cos(a)*r*3,0,-Math.sin(a)*r*3,B.color,.22,.3,0,false);}
}
