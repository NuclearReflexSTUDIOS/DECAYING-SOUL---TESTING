'use strict';
/* ============ WORLD: terrain, collision boxes, the five areas ============ */
const boxes=[];          // solid AABBs {x0,x1,y0,y1,z0,z1}
const spins=[];          // decorative things that animate: fn(time,dt)
const BOUNDS={x0:-104,x1:299,z0:-84,z1:212};
const PIT={x0:34,x1:284,z0:-30,z1:30};
const CAMP={x:-24,z:66};
const CAVE={x:30,z:86};
const LAKE={x:-28,z:132,r:17};
const FLATS=[[LAKE.x,LAKE.z,LAKE.r+2],[28,134,17],[-44,160,9],[-24,180,13],[0,199,13]];   // ground levelled for the far landmarks

const smooth=t=>t*t*(3-2*t);
function vnoise(x,z){
  const h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
  const xi=Math.floor(x),zi=Math.floor(z),fx=smooth(x-xi),fz=smooth(z-zi);
  return lerp(lerp(h(xi,zi),h(xi+1,zi),fx),lerp(h(xi,zi+1),h(xi+1,zi+1),fx),fz);
}
const inPit=(x,z)=>x>PIT.x0&&x<PIT.x1&&z>PIT.z0&&z<PIT.z1;
/* rolling terrain only in the south "look test" area */
function terrainH(x,z){
  const fade=clamp((z-34)/14,0,1)*clamp((70-Math.abs(x))/10,0,1);
  if(!fade)return 0;
  const road=clamp((Math.abs(x-roadX(z))-4)/8,0,1);
  const flat=Math.min(road,clamp((Math.hypot(x-CAVE.x,z-CAVE.z)-9)/6,0,1),clamp((Math.hypot(x+20,z-48)-10)/6,0,1),clamp((Math.hypot(x-CAMP.x,z-CAMP.z)-6)/6,0,1),...FLATS.map(([a,b,r])=>clamp((Math.hypot(x-a,z-b)-r)/6,0,1)));
  return fade*flat*(vnoise(x*.085,z*.085)*4.6+vnoise(x*.25,z*.25)*.9-1.4);
}
const roadX=z=>Math.sin(z*.07)*6;
const groundH=(x,z)=>inPit(x,z)?-100:terrainH(x,z);
const snowAmount=(x,z)=>clamp((z-58+(x*.35))/14+(vnoise(x*.12,z*.12)-.5)*.6,0,1)*clamp((z-44)/8,0,1);

function groundColor(x,z,c){
  const n=vnoise(x*.3,z*.3)*.12-.06;
  if(z>31&&Math.abs(x)<72){                              // wild land -> snow
    c.setRGB(.24+n,.27+n,.19+n);
    if(Math.abs(x-roadX(z))<4)c.setRGB(.17+n,.165+n,.17+n);
    const s=snowAmount(x,z);c.r=lerp(c.r,.86+n,s);c.g=lerp(c.g,.9+n,s);c.b=lerp(c.b,.98+n,s);
  }else if(x<-33&&Math.abs(z)<34)c.setRGB(.36+n,.28+n,.25+n);   // arena
  else if(z<-31)c.setRGB(.33+n,.31+n,.28+n);                    // town
  else{const chk=((Math.floor(x/4)+Math.floor(z/4))&1)*.025;c.setRGB(.27+n+chk,.30+n+chk,.33+n+chk);} // center
}
function buildGround(){
  const st=2,pos=[],col=[],uv=[],c=new THREE.Color();
  const vert=(x,z)=>{pos.push(x,terrainH(x,z),z);groundColor(x,z,c);col.push(c.r,c.g,c.b);uv.push(x/8,z/8);};
  for(let x=BOUNDS.x0-8;x<BOUNDS.x1+8;x+=st)for(let z=BOUNDS.z0-8;z<BOUNDS.z1+40;z+=st){
    if(inPit(x+st/2,z+st/2))continue;
    vert(x,z);vert(x,z+st);vert(x+st,z);vert(x+st,z);vert(x,z+st);vert(x+st,z+st);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const m=mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:TEX.ground,flatShading:true}));
  m.castShadow=false;
}
/* solid box: centre x/z, size, height, optional base y */
function solid(x,z,w,d,h,material,y=0,unit=4){
  const m=mesh(tiledBox(w,h,d,unit),material,x,y+h/2,z);
  const b={x0:x-w/2,x1:x+w/2,y0:y,y1:y+h,z0:z-d/2,z1:z+d/2,m,mat:material};
  boxes.push(b);return b;
}
function ghostBox(x,z,w,d,h,y=0){const b={x0:x-w/2,x1:x+w/2,y0:y,y1:y+h,z0:z-d/2,z1:z+d/2,m:null,noMantle:true};boxes.push(b);return b;}

function sign(text,x,y,z,scale=1,color='#2bff88'){
  const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,256,48);g.strokeStyle=color;g.lineWidth=3;g.strokeRect(2,2,252,44);
  g.fillStyle=color;g.font='bold 24px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,25);
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false}));s.position.set(x,y,z);s.scale.set(8*scale,1.5*scale,1);scene.add(s);return s;
}

/* ---- center: flat movement space with sparse obstacles ---- */
function buildCenter(){
  const m=mat(0x8d98a6,TEX.concrete),m2=mat(0x5d6a7a,TEX.concrete);
  solid(-12,-9,4,4,2,m);solid(-12,-9,2,2,1.6,m2,2);
  solid(13,-11,7,3,1.2,m);
  solid(16,10,3,3,3.6,m2);
  solid(-16,12,4,5,1.8,m);     // three steps to practise mantling
  solid(-12,12,4,5,3.6,m2);
  solid(-8,12,4,5,5.4,m);
  solid(4,16,6,2,.5,m);solid(6,18.5,3,2,1.4,m);
  solid(1,-18,2,2,5,m2);
  const ring=mesh(new THREE.RingGeometry(3.2,3.6,24),glow(0x2bff88,{transparent:true,opacity:.7}),0,.04,0);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
  const signs=[sign('< COMBAT',-27,4,0),sign('PARKOUR >',27,4,0),sign('^ NPC TOWN',0,4,-27),sign('v LOOK TEST',0,4,27)];
  spins.push(()=>{for(const s of signs){s.material.transparent=true;s.material.opacity=clamp((Math.hypot(P.pos.x-s.position.x,P.pos.z-s.position.z)-8)/9,.12,1);}});   // never in your way up close
}
/* ---- east: parkour over a pit ---- */
function buildParkour(){
  const m=mat(0x7c8796,TEX.concrete),m2=mat(0x46586e,TEX.brick),hi=glow(0x27d8ff),ledge=glow(0xffd23f);
  // platform from x0 to x1 with its top at `top`; yellow edge = a ledge you mantle
  const plat=(x0,x1,top,z=0,d=12,material=m,edge=hi)=>{
    solid((x0+x1)/2,z,x1-x0,d,14+top,material,-14);
    mesh(boxGeo(.25,.12,d),edge,x0+.15,top+.06,z);mesh(boxGeo(.25,.12,d),hi,x1-.15,top+.06,z);
  };
  plat(40,46,0);                        // 1  hop
  plat(52,58,1.6);                      // 2  higher hop
  plat(64,73,4.6,0,12,m2,ledge);        // 3  jump and mantle
  plat(73,79,7.4,0,12,m,ledge);         // 4  step up
  plat(93,106,5);                       // 5  long gap: dash jump (wide landing)
  plat(112,115,5,0,3);                  // 6  pillars
  plat(120,123,6.6,-4,3.4,m2,ledge);
  plat(128,131,8.2,3,3.4,m2,ledge);
  plat(136,141,8,0,10);                 // 7  climb
  plat(146,150,11.4,0,10,m2,ledge);
  plat(150,154,14,0,10,m,ledge);
  plat(162,168,9,-5,8);                 // 8  zig zag down
  plat(173,178,9.5,5,8,m,ledge);
  plat(190,203,3,0,12,m,ledge);         // 9  rest stop
  plat(209,214,3,0,6);                  // 10 hop
  plat(219,223,5.5,4,6,m2,ledge);       // 11 climbing switchback
  plat(228,232,8,-3,6,m2,ledge);
  plat(237,251,8,0,2.4);                // 12 narrow beam
  plat(265,277,5,0,12);                 // 13 last long gap
  plat(282,299,6,0,24,m,ledge);         // finish
  const beam=mesh(new THREE.CylinderGeometry(1.4,1.4,30,10,1,true),glow(0xffd23f,{transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),292,21,0);
  spins.push(t=>{beam.rotation.y=t;});
  const voidPlane=mesh(new THREE.PlaneGeometry(282,70),glow(0x020306),168.5,-14,0);voidPlane.rotation.x=-Math.PI/2;
  for(let i=0;i<180;i++){const s=srnd(.3,1.6),c=mesh(boxGeo(s,s,s),glow(i%3?0x0d3b2a:0x10305a),srnd(36,282),srnd(-13,-7),srnd(-28,28));spins.push(t=>{c.rotation.x=c.rotation.y=t*.3+i;});}
  // cliffs on both long sides
  solid(166.5,-31,267,2,30,m2,-14);solid(166.5,31,267,2,18,m2,-14);
}
/* ---- west: combat arena ---- */
function buildArena(){
  const w=mat(0x6b5048,TEX.brick),m=mat(0x8a7266,TEX.concrete);
  solid(-67,-33,66,2,4,w);solid(-67,33,66,2,4,w);solid(-101,0,2,68,6,w);
  solid(-34,-21,2,24,3,w);solid(-34,21,2,24,3,w);
  for(const [x,z] of [[-52,-14],[-52,14],[-80,-14],[-80,14]]){solid(x,z,4,4,7,m);const l=mesh(boxGeo(4.2,.4,4.2),glow(0xff2a5f),x,6.2,z);l.castShadow=false;}
  solid(-66,0,7,7,1.2,m);
}
/* ---- north: town square ---- */
/* is this block between the camera and the player? */
function hidesPlayer(x0,x1,y0,y1,z0,z1){
  const o=camera.position,t=[P.pos.x,P.pos.y+1.2,P.pos.z],from=[o.x,o.y,o.z],lo=[x0,y0,z0],hi=[x1,y1,z1];
  let a=0,b=.97;
  for(let i=0;i<3;i++){const d=t[i]-from[i];if(Math.abs(d)<1e-6){if(from[i]<lo[i]||from[i]>hi[i])return false;continue;}
    let u=(lo[i]-from[i])/d,v=(hi[i]-from[i])/d;if(u>v){const s=u;u=v;v=s;}a=Math.max(a,u);b=Math.min(b,v);if(a>b)return false;}
  return true;
}
/* a gabled roof: two slopes with the ridge along X, and the wall that fills each end */
function gable(x,y,z,w,d,rh,roofCol,wallCol,opts){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
  const W2=w/2+.55,D2=d/2+.55,h1=rh*(1-(d/2)/D2);
  const make=(c,map)=>new THREE.MeshLambertMaterial(Object.assign({color:c,map,flatShading:true,side:THREE.DoubleSide},opts||{}));
  const roofM=make(roofCol,TEX.wood),endM=make(wallCol,TEX.brick),trimM=make(0x241a18,TEX.wood);
  const tris=(v,uv,m)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh(geo,m,0,0,0,g);};
  for(const s of [1,-1]){
    tris([-W2,0,s*D2, W2,0,s*D2, W2,rh,0, -W2,0,s*D2, W2,rh,0, -W2,rh,0],[0,0,w/3,0,w/3,2, 0,0,w/3,2,0,2],roofM);
    for(let i=1;i<4;i++){const k=i/4;mesh(boxGeo(W2*2,.09,.14),trimM,0,rh*k+.05,s*D2*(1-k),g);}
    mesh(boxGeo(W2*2,.2,.2),trimM,0,.02,s*D2,g);
    const e=s*w/2,A=[e,0,d/2],B=[e,0,-d/2],C=[e,h1,-d/2],E=[e,h1,d/2],F=[e,rh-.05,0];
    tris([A,B,C,A,C,E,E,C,F].flat(),[0,0,2,0,2,1, 0,0,2,1,0,1, 0,1,2,1,1,2],endM);
  }
  mesh(boxGeo(W2*2+.1,.24,.34),trimM,0,rh+.04,0,g);
  g.userData.mats=[roofM,endM,trimM];
  return g;
}
function chimney(x,y,z){
  mesh(tiledBox(.9,2.2,.9,2),mat(0x6a4a42,TEX.brick),x,y+1.1,z);mesh(boxGeo(1.1,.22,1.1),mat(0x2c2422),x,y+2.25,z);
  const smoke=[];for(let i=0;i<5;i++){const p=mesh(new THREE.IcosahedronGeometry(.32,0),mat(0xb0b4bc,null,{transparent:true,opacity:.28,depthWrite:false}).clone(),x,y+2.4,z);p.castShadow=false;smoke.push(p);}
  spins.push(t=>smoke.forEach((p,i)=>{const k=(t*.2+i/5)%1;p.position.set(x+k*1.8+Math.sin(k*9)*.2,y+2.4+k*4,z);p.scale.setScalar(.4+k*1.3);p.material.opacity=.34*Math.min(1,k/.22)*Math.pow(1-k,1.3);}));
  return smoke;
}
function windowPane(x,y,z,facing,lit=0xffd98a){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=facing;scene.add(g);
  const frame=mat(0x2a1d14,TEX.wood);
  mesh(boxGeo(1.25,1.35,.1),frame,0,0,0,g);mesh(boxGeo(1,1.1,.06),glow(lit),0,0,.04,g);
  mesh(boxGeo(.08,1.1,.05),frame,0,0,.08,g);mesh(boxGeo(1,.08,.05),frame,0,0,.08,g);
  mesh(boxGeo(1.45,.14,.34),mat(0x8a8378,TEX.concrete),0,-.74,.1,g);
  return g;
}
/* solid house: plinth, corner beams, framed windows, door and a gable roof */
function house(x,z,w,d,h,color,roof){
  const y=terrainH(x,z),wood=mat(0x2f2119,TEX.wood);
  solid(x,z,w,d,h,mat(color,TEX.brick),y,3).noMantle=true;
  mesh(tiledBox(w+.3,.5,d+.3,3),mat(0x55524e,TEX.concrete),x,y+.25,z);
  for(const sx of [-1,1])for(const sz of [-1,1])mesh(boxGeo(.3,h,.3),wood,x+sx*w/2,y+h/2,z+sz*d/2);
  mesh(boxGeo(w+.2,.25,d+.2),wood,x,y+h-.1,z);
  const top=gable(x,y+h,z,w,d,Math.min(3.2,d*.38),roof,color,{transparent:true});let fade=1;
  spins.push((t,dt=.016)=>{fade=lerp(fade,hidesPlayer(x-w/2-.6,x+w/2+.6,y+h-1,y+h+3.4,z-d/2-.6,z+d/2+.6)?.2:1,damp(9,dt));for(const m of top.userData.mats){m.opacity=fade;m.depthWrite=fade>.9;}});
  mesh(boxGeo(1.7,2.5,.14),wood,x,y+1.25,z+d/2+.02);mesh(boxGeo(1.3,2.2,.1),mat(0x6a4428,TEX.wood),x,y+1.1,z+d/2+.09);
  mesh(boxGeo(.12,.12,.1),glow(0xffd23f),x+.42,y+1.1,z+d/2+.16);mesh(boxGeo(2.2,.18,.9),mat(0x66625c,TEX.concrete),x,y+.09,z+d/2+.45);
  for(const s of [-1,1]){windowPane(x+s*w*.31,y+2.1,z+d/2+.05,0);windowPane(x+s*(w/2+.05),y+2.1,z,s*Math.PI/2);}
  chimney(x+w*.27,y+h+.3,z-d*.18);
}
/* a house you can walk into: the roof and the walls facing the camera drop away when you do */
const interiors=[];
function room(x,z,w,d,color,roof,furnish){
  const h=4.6,TH=.45,door=3,wm=mat(color,TEX.brick),wood=mat(0x2f2119,TEX.wood);
  const walls=[];
  const wall=(cx,cz,ww,dd,nx,nz)=>{const b=solid(cx,cz,ww,dd,h,wm,0,3);b.noMantle=true;b.noFade=true;const cap=mesh(boxGeo(ww+.06,.18,dd+.06),wood,cx,h,cz);walls.push({b,cap,nx,nz,cur:1});};
  wall(x,z-d/2,w+TH,TH,0,-1);wall(x-w/2,z,TH,d-TH,-1,0);wall(x+w/2,z,TH,d-TH,1,0);
  const side=(w-door)/2;wall(x-door/2-side/2,z+d/2,side+TH,TH,0,1);wall(x+door/2+side/2,z+d/2,side+TH,TH,0,1);
  mesh(tiledBox(w,.08,d,3),mat(0x8a6a4a,TEX.wood),x,.04,z).castShadow=false;
  mesh(boxGeo(door+.2,.16,1),mat(0x66625c,TEX.concrete),x,.08,z+d/2+.5);
  const lintel=mesh(boxGeo(door+.5,.5,TH+.2),wood,x,h-.3,z+d/2);
  const windows=[[x-w*.32,z+d/2+TH/2+.02,0,0,1],[x+w*.32,z+d/2+TH/2+.02,0,0,1],[x-w/2-TH/2-.02,z,-Math.PI/2,-1,0],[x+w/2+TH/2+.02,z,Math.PI/2,1,0]]
    .map(([wx,wz,f,nx,nz])=>({g:windowPane(wx,2.1,wz,f),nx,nz}));
  const top=gable(x,h+.05,z,w+TH,d+TH,Math.min(3.2,d*.36),roof,color,{transparent:true});
  const light=new THREE.PointLight(0xffc880,28,14,1.5);light.position.set(x,3.6,z);scene.add(light);
  if(furnish)furnish(x,z,w,d);
  const info={x,z,w,d,inside:false,open:0};interiors.push(info);
  spins.push((t,dt=.016)=>{
    const p=P.pos;info.inside=Math.abs(p.x-x)<w/2+.1&&Math.abs(p.z-z)<d/2+.6&&p.y<h;
    const behind=!info.inside&&hidesPlayer(x-w/2-.6,x+w/2+.6,0,h+3.4,z-d/2-.6,z+d/2+.6);
    info.open=lerp(info.open,info.inside?1:behind?.85:0,damp(9,dt));
    for(const m of top.userData.mats){m.opacity=1-info.open;m.depthWrite=info.open<.1;}
    top.visible=info.open<.97;
    const cx=Math.sin(camYaw),cz=Math.cos(camYaw);   // toward the camera
    for(const q of walls){const low=behind||info.inside&&q.nx*cx+q.nz*cz>.35;q.cur=lerp(q.cur,low?.22:1,damp(10,dt));q.b.m.scale.y=q.cur;q.b.m.position.y=h*q.cur/2;q.cap.position.y=h*q.cur;}
    for(const q of windows)q.g.visible=!(behind||info.inside&&q.nx*cx+q.nz*cz>.35);
    lintel.visible=!(behind||info.inside&&cz>.35);
  });
}
/* ---- props ---- */
function crate(x,z,s=1.1,y=0){solid(x,z,s,s,s,mat(0x9a7448,TEX.wood),y,1.5);const band=mat(0x5a3f26,TEX.wood);mesh(boxGeo(s+.04,.12,s+.04),band,x,y+s-.1,z);mesh(boxGeo(s+.04,.12,s+.04),band,x,y+.1,z);}
function barrel(x,z){mesh(new THREE.CylinderGeometry(.55,.55,1.35,9),mat(0x6a4a30,TEX.wood),x,.68,z);for(const h of [.25,1.1])mesh(new THREE.CylinderGeometry(.59,.59,.12,9),mat(0x2c2f36),x,h,z);ghostBox(x,z,1,1,1.35);}
function bench(x,z){const m=mat(0x6a4a30,TEX.wood);solid(x,z,2.6,.8,.5,m);mesh(boxGeo(2.6,.7,.18),m,x,1,z-.35);}
function bush(x,z,s){for(let i=0;i<3;i++){const b=mesh(new THREE.IcosahedronGeometry(s*(1-i*.18),0),mat([0x274a32,0x315a3a,0x203c2c][i],TEX.rock),x+srnd(-.5,.5)*s,s*.55+i*.12,z+srnd(-.5,.5)*s);b.rotation.set(srnd(0,3),srnd(0,3),0);}}
function screen(x,y,z,w,h,parent){const sc=mesh(boxGeo(w,h,.06),glow(0x19c97a),x,y,z,parent),ph=srnd(0,9);spins.push(t=>sc.material.color.setHSL(.38,.8,.28+.1*Math.sin(t*5+ph)));return sc;}
function crtPile(x,z){for(const [dx,y,dz,s] of [[0,.55,0,1.1],[1.1,.4,.2,.8],[.35,1.45,0,.75]]){const g=new THREE.Group();g.position.set(x+dx,y,z+dz);g.rotation.y=srnd(-.5,.5);scene.add(g);
  mesh(boxGeo(s,s,s*.9),mat(0xc9c4b0,TEX.concrete),0,0,0,g);screen(0,s*.04,s*.46,s*.72,s*.56,g);}
  ghostBox(x+.4,z,2.1,1.2,1.8);}
function stringLights(x0,z0,x1,z1){
  for(const [x,z] of [[x0,z0],[x1,z1]]){mesh(boxGeo(.2,4.6,.2),mat(0x2b2f36),x,2.3,z);ghostBox(x,z,.3,.3,4.6);}
  const at=k=>new THREE.Vector3(lerp(x0,x1,k),4.5-Math.sin(k*Math.PI)*.8,lerp(z0,z1,k));
  for(let i=0;i<=14;i++){const p=at(i/14);mesh(boxGeo(.17,.22,.17),glow([0xffc46a,0xff5a78,0x6fd8ff,0x2bff88][i%4]),p.x,p.y-.15,p.z);
    if(i<14){const b=at((i+1)/14),l=mesh(boxGeo(.03,.03,p.distanceTo(b)),glow(0x14161c));l.position.copy(p).add(b).multiplyScalar(.5);l.lookAt(b);l.castShadow=false;}}
}
function stall(x,z,cloth){const wood=mat(0x6a4a30,TEX.wood);solid(x,z,3.4,1.2,1.05,wood);for(const sx of [-1.6,1.6])for(const sz of [-.55,.55])mesh(boxGeo(.14,2.9,.14),wood,x+sx,1.45,z+sz);
  for(let i=0;i<6;i++){const s=mesh(boxGeo(.57,.1,2),mat(i%2?0xe8e4d8:cloth),x-1.45+i*.58,2.95,z+.1);s.rotation.x=.22;}
  for(let i=0;i<7;i++)mesh(boxGeo(.3,.28,.3),mat([0xd94a3a,0xe8b83a,0x4aa85a,0x3a6ad9][i%4]),x-1.3+i*.43,1.2,z+srnd(-.2,.2));}
function path(x,z,w,d){const m=mesh(tiledBox(w,.04,d,2.5),mat(0x8d877c,TEX.brick),x,.02,z);m.castShadow=false;}
/* ---- what is inside the three open buildings ---- */
function shopInside(x,z){
  const wood=mat(0x6a4a30,TEX.wood);
  const counter=solid(x,z-.3,6,1,1.15,wood);counter.noMantle=true;counter.noFade=true;
  mesh(boxGeo(6.3,.14,1.3),mat(0x3a2718,TEX.wood),x,1.2,z-.3);
  mesh(boxGeo(.8,.5,.6),mat(0xc9c4b0),x+2,1.5,z-.3);screen(x+2,1.55,z+.02,.55,.3);
  mesh(boxGeo(7,.14,.6),wood,x,2.4,z-4);
  for(let i=0;i<14;i++)mesh(boxGeo(.3,.45,.3),mat([0xd94a3a,0xe8b83a,0x4aa85a,0x3a6ad9][i%4]),x-3.2+i*.49,2.7,z-4);
  mesh(boxGeo(4,.02,2.4),mat(0x7a2430,TEX.ground),x,.1,z+2);
  crate(x-4.4,z-3.4);crate(x-4.4,z-2.2,.9);crate(x+4.4,z-3.4);
}
function homeInside(x,z){
  const wood=mat(0x5a3f26,TEX.wood);
  solid(x-3.8,z-2.6,2.4,3.2,.7,wood);mesh(boxGeo(2.2,.25,2.9),mat(0x8a2a3a,TEX.ground),x-3.8,.82,z-2.5);mesh(boxGeo(1.6,.25,.7),mat(0xe8e4d8),x-3.8,.95,z-3.7);
  solid(x+2.6,z-1,2.4,1.6,1,wood);mesh(boxGeo(.8,.7,.6),mat(0xc9c4b0),x+2.6,1.35,z-1.2);screen(x+2.6,1.4,z-.87,.6,.45);
  mesh(boxGeo(.8,.6,.8),wood,x+2.6,.3,z+.5);
  solid(x+4.6,z-3.2,1,1.8,2.6,wood).noMantle=true;
  for(let i=0;i<9;i++)mesh(boxGeo(.14,.5,.3),mat([0xd94a3a,0xe8b83a,0x4aa85a,0x3a6ad9][i%4]),x+4.05,1.3+Math.floor(i/5)*.8,z-3.9+(i%5)*.3);
  mesh(boxGeo(4,.02,3),mat(0x2a4a6a,TEX.ground),x,.1,z+.6);
}
function labInside(x,z){
  for(let i=0;i<4;i++){const rx=x-5+i*1.5;solid(rx,z-3.3,1.2,1,3.2,mat(0x2c3038,TEX.concrete)).noMantle=true;
    for(let j=0;j<6;j++){const l=mesh(boxGeo(.8,.1,.05),glow(0x2bff88),rx,.6+j*.45,z-2.77),ph=srnd(0,9);spins.push(t=>{l.visible=Math.sin(t*(3+j)+ph)>-.6;});}}
  solid(x+3.4,z-2.4,4,1.4,1,mat(0x6f7884,TEX.concrete));
  for(const dx of [-1.2,.2,1.5]){mesh(boxGeo(1,.8,.7),mat(0xc9c4b0),x+3.4+dx,1.45,z-2.6);screen(x+3.4+dx,1.5,z-2.22,.75,.5);}
  const disc=mesh(new THREE.OctahedronGeometry(.5),glow(0x6ff7ff),x+2,2,z+.6);spins.push(t=>{disc.rotation.y=t*2;disc.position.y=2+Math.sin(t*2)*.2;});
  solid(x+2,z+.6,1.4,1.4,.9,mat(0x3a404a,TEX.concrete));
}

function lamp(x,z,color=0xffc46a,light=true){
  const y=terrainH(x,z),m=mat(0x2b2f36);
  mesh(boxGeo(.3,5,.3),m,x,y+2.5,z);mesh(boxGeo(1.4,.25,.3),m,x+.5,y+5,z);
  mesh(boxGeo(.6,.35,.6),glow(color),x+1.1,y+4.8,z);ghostBox(x,z,.4,.4,5,y);
  if(light){const p=new THREE.PointLight(color,40,18,1.6);p.position.set(x+1.1,y+4.4,z);scene.add(p);}
}
function buildTown(){
  // streets
  path(0,-40,5,18);path(0,-52,18,14);path(0,-62,5,8);path(-13,-48,26,3.4);path(14,-49.5,12,3.4);path(-20,-48,4,3);path(19,-50,4,4);path(-4,-63,6,4);
  // three you can walk into
  room(19,-56,11,9,0x8a8f7a,0x2f4a5a,shopInside);
  room(-20,-54,11,9,0xa0705a,0x5a2f2f,homeInside);
  room(-4,-70,13,9,0x9a8a72,0x4a3550,labInside);
  // and some you cannot
  house(-30,-70,8,7,5,0x788a96,0x3a3a3a);house(28,-73,8,7,5.5,0x96786a,0x3f4f36);house(14,-74,7,6,4.6,0x7d6a80,0x5a3a2a);house(-29,-41,6,5,4,0x8a7a62,0x2f3a5a);
  lamp(-10,-42);lamp(10,-42);lamp(-12,-61,0xffc46a,false);lamp(12,-62,0xffc46a,false);lamp(26,-45,0x9fd4ff,false);
  // old-CRT fountain in the square
  solid(0,-52,6,6,.8,mat(0x6f7884,TEX.concrete));
  const water=mesh(boxGeo(5.2,.08,5.2),mat(0x1f6a8a,TEX.ground,{emissive:0x0a3040}),0,.82,-52);
  solid(0,-52,2.4,2,2.4,mat(0xc9c4b0),.8);screen(0,2.1,-50.96,1.9,1.5);
  for(const sx of [-1,1])for(const sz of [-1,1]){mesh(boxGeo(.4,1.3,.4),mat(0x55524e,TEX.concrete),sx*3,.65,-52+sz*3);mesh(boxGeo(.3,.3,.3),glow(0x27d8ff),sx*3,1.45,-52+sz*3);}
  spins.push(t=>{water.position.y=.82+Math.sin(t*2)*.03;if(Math.random()<.2)spawn(rnd(-1.4,1.4),3.3,-52+rnd(-1.2,1.2),rnd(-1,1),rnd(1,3),rnd(-1,1),0x8ff3ff,.09,.7,9,false);});
  // life around the square
  stall(-9,-59,0xc0392b);stall(9,-61,0x2f6ab0);bench(-6,-46);bench(6,-57.5);
  crate(12,-49.5);crate(13.3,-49.7,.9);crate(12.4,-49.6,.8,1.1);barrel(26,-50);barrel(27.2,-50.6);barrel(-12.5,-57);
  crtPile(-12,-66);crtPile(23,-64);
  for(const [x,z,r] of [[-27,-50,.9],[-13,-51,.7],[12,-55,.7],[-14,-72,1.1],[6,-72,1],[20,-66,.9],[-24,-62,1.2],[27,-60,.8],[-9,-38,.7],[9,-38,.7]])bush(x,z,r);
  tree(-27,-58,1.1,false);tree(25,-64,1,false);tree(-16,-76,1.3,false);tree(5,-77,1.2,false);tree(22,-79,1.4,false);
  stringLights(-11,-45,11,-45);stringLights(-11,-58,11,-58);
  // picket fence along the front, open in the middle
  for(let i=0;i<34;i++){const x=-31+i*1.9;if(Math.abs(x)<6)continue;solid(x,-33.5,.35,.35,1.2,mat(0x6a513a,TEX.wood));}
  for(const [x,w] of [[-18.5,25],[18.5,25]])mesh(boxGeo(w,.14,.14),mat(0x5a4430,TEX.wood),x,.9,-33.5);
}
/* ---- south: the look test ---- */
function tree(x,z,s,snowy){
  const y=terrainH(x,z)-.15;
  mesh(new THREE.CylinderGeometry(.22*s,.34*s,1.6*s,5),mat(0x3a2b20,TEX.wood),x,y+.8*s,z);
  for(let i=0;i<3;i++){const c=mesh(new THREE.ConeGeometry((1.9-i*.45)*s,(2.1-i*.3)*s,6),mat(0x1f3a2c,TEX.rock),x,y+(2+i*1.05)*s,z);c.rotation.y=srnd(0,TAU);
    if(snowy){const cap=mesh(new THREE.ConeGeometry((1.1-i*.28)*s,(.9-i*.12)*s,6),mat(0xe8eefc,TEX.ground),x,y+(2.66+i*1.02)*s,z);cap.rotation.y=c.rotation.y;}}
  ghostBox(x,z,.8*s,.8*s,5*s,y);
}
function rock(x,z,s,color=0x6c6a70,y){
  const gy=y===undefined?terrainH(x,z):y;
  const r=mesh(new THREE.DodecahedronGeometry(s,0),mat(color,TEX.rock),x,gy+s*.45,z);r.rotation.set(srnd(0,3),srnd(0,3),srnd(0,3));
  if(y===undefined&&s>.9)ghostBox(x,z,s*1.45,s*1.45,s*1.3,gy);
  return r;
}
function iceSpike(x,z,h){
  const y=terrainH(x,z)-.2;
  const m=mat(0xaee4ff,TEX.rock,{transparent:true,opacity:.82,emissive:0x1b4f7a});
  const c=mesh(new THREE.ConeGeometry(h*.17,h,5),m,x,y+h/2,z);c.rotation.set(srnd(-.18,.18),srnd(0,3),srnd(-.18,.18));
  if(h>2.5)ghostBox(x,z,h*.22,h*.22,h*.7,y);
}
/* past the cave: a frozen lake, an empty hamlet, a watchtower, standing windows, an ice canyon and the gate to the tower */
function buildFarSouth(){
  const wood=mat(0x4a3322,TEX.wood),stone=mat(0x59647c,TEX.rock),metal=mat(0x2b2f36,TEX.concrete);
  // frozen lake with a pier and something half sunk in it
  const ice=mesh(new THREE.CircleGeometry(LAKE.r,28),mat(0x8fc6e8,TEX.ground,{emissive:0x123048}),LAKE.x,.05,LAKE.z);ice.rotation.x=-Math.PI/2;ice.castShadow=false;
  for(let i=0;i<22;i++){const a=srnd(0,TAU),r=Math.sqrt(srnd())*14,c=mesh(boxGeo(srnd(1.5,5),.02,.07),glow(0xdff4ff),LAKE.x+Math.cos(a)*r,.08,LAKE.z+Math.sin(a)*r);c.rotation.y=srnd(0,TAU);c.castShadow=false;}
  for(let i=0;i<26;i++){const a=i*TAU/26+srnd(-.1,.1);if(Math.abs(Math.sin(a))>.3||Math.cos(a)<0)rock(LAKE.x+Math.cos(a)*(LAKE.r+.6),LAKE.z+Math.sin(a)*(LAKE.r+.6),srnd(.4,.85),0xaab4c8);}
  for(let i=0;i<8;i++){mesh(boxGeo(1,.18,3),wood,LAKE.x+LAKE.r-i*1.05,.3,LAKE.z);if(i%3===0)for(const s of [-1,1])mesh(boxGeo(.25,1.1,.25),wood,LAKE.x+LAKE.r-i*1.05,.55,LAKE.z+s*1.6);}
  {const g=new THREE.Group();g.position.set(LAKE.x-5,.9,LAKE.z-3);g.rotation.set(.35,.5,.25);scene.add(g);
    mesh(boxGeo(5,3.6,.3),mat(0xc3c3c3,TEX.concrete),0,0,0,g);mesh(boxGeo(4.7,.6,.34),mat(0x000b80),0,1.35,0,g);mesh(boxGeo(4.5,2.5,.32),glow(0x0d2244),0,-.25,0,g);mesh(boxGeo(.45,.4,.38),glow(0xd6143c),1.95,1.35,0,g);
    ghostBox(LAKE.x-5,LAKE.z-3,4,1.6,2.6);}
  // the empty hamlet
  house(22,126,8,7,5,0x8b93a6,0x37425a);house(37,133,7,7,4.6,0x7d7486,0x2f3a4a);house(21,144,7,6,4.4,0x8a7f78,0x44323a);
  lamp(17,134,0x9fd4ff,false);lamp(33,144,0xffc46a,false);
  solid(29,136,2.6,2.6,1.1,stone);mesh(boxGeo(1.7,.06,1.7),glow(0x0a1830),29,1.14,136);
  for(const s of [-1,1])mesh(boxGeo(.2,2.4,.2),wood,29+s*1.1,2.2,136);mesh(boxGeo(3,.2,1.8),mat(0x37425a,TEX.wood),29,3.5,136);
  solid(33,121,3.4,1.8,1,wood);for(const s of [-1,1]){const wh=mesh(new THREE.CylinderGeometry(.7,.7,.2,9),metal,33+s*1.2,.7,122);wh.rotation.x=Math.PI/2;}
  crate(27,127);crate(28.3,127.2,.9);barrel(17,141);barrel(18.2,141.6);
  for(let i=0;i<12;i++)if(i!==5&&i!==6)solid(14+i*2.1,118,.35,.35,1.2,wood);
  // watchtower: three ledges to climb
  solid(-48,160,4,4,2.7,stone);solid(-44,160,4,4,5.4,stone);solid(-40,160,4,4,8.1,stone);
  for(const [x,y] of [[-48,2.7],[-44,5.4],[-40,8.1]])mesh(boxGeo(4.1,.14,4.1),glow(0xffd23f),x,y-.1,160);
  for(const s of [-1,1])for(const t of [-1,1])mesh(boxGeo(.25,2.6,.25),wood,-40+s*1.7,9.4,160+t*1.7);
  mesh(new THREE.ConeGeometry(3.2,1.8,4),mat(0x44323a,TEX.wood),-40,11.6,160).rotation.y=Math.PI/4;
  {const beacon=mesh(new THREE.OctahedronGeometry(.6),glow(0x2bff88),-40,9.6,160);spins.push(t=>{beacon.rotation.y=t*2;beacon.position.y=9.6+Math.sin(t*2)*.2;});}
  // standing stones with windows cut into them, around a floating disc
  for(let i=0;i<8;i++){const a=i*TAU/8+.39,x=-24+Math.cos(a)*10,z=180+Math.sin(a)*10,h=srnd(4,6.5);
    const b=mesh(tiledBox(2,h,.9,3),stone,x,h/2,z);b.rotation.y=-a+Math.PI/2;b.rotation.z=srnd(-.08,.08);ghostBox(x,z,1.5,1.5,h);
    const p=mesh(boxGeo(1.3,1,.96),glow(0x2a6ad9),x,h*.68,z);p.rotation.copy(b.rotation);const bar=mesh(boxGeo(1.3,.22,.98),glow(0xdfe8f5),x,h*.68+.5,z);bar.rotation.copy(b.rotation);
    spins.push(t=>p.material.color.setHSL(.6,.7,.34+.14*Math.sin(t*1.7)));}
  solid(-24,180,4,4,.5,stone);
  {const disc=new THREE.Group();disc.position.set(-24,4,180);scene.add(disc);
    mesh(new THREE.CylinderGeometry(1.8,1.8,.12,22),mat(0xdfe8f5,null,{emissive:0x55667a}),0,0,0,disc);mesh(new THREE.CylinderGeometry(.55,.55,.16,12),glow(0x10131a),0,0,0,disc);
    for(let i=0;i<3;i++)mesh(boxGeo(1,.04,.25),glow([0xff2bd6,0x2bff88,0x38d6e0][i]),Math.cos(i*2.1)*1.1,.09,Math.sin(i*2.1)*1.1,disc).rotation.y=-i*2.1;
    spins.push(t=>{disc.rotation.set(Math.sin(t*.7)*.4,t,.3);disc.position.y=4+Math.sin(t*1.3)*.4;if(Math.random()<.2)spawn(-24+rnd(-1.5,1.5),1,180+rnd(-1.5,1.5),0,rnd(2,4),0,0x8ff3ff,.1,.9,-1,false);});}
  // ice canyon
  for(let i=0;i<18;i++){const x=10+i*3.2;iceSpike(x+srnd(-.6,.6),160+Math.sin(i*.6)*3+srnd(-1,1),srnd(4,9));iceSpike(x+srnd(-.6,.6),171+Math.sin(i*.6)*3+srnd(-1,1),srnd(4,9));
    if(i%3===1)rock(x,156+Math.sin(i*.6)*3,srnd(1.6,2.8),0x66718c);if(i%3===2)rock(x,176+Math.sin(i*.6)*3,srnd(1.6,2.8),0x66718c);}
  // tower outskirts: the gate
  const gx=roadX(198);
  for(const s of [-1,1]){solid(gx+s*8,199,3,3,11,metal);mesh(boxGeo(3.2,.3,3.2),glow(0x27d8ff),gx+s*8,8,199);mesh(boxGeo(3.2,.3,3.2),glow(0x27d8ff),gx+s*8,4,199);
    solid(gx+s*13,199,7,1,2.4,metal);lamp(gx+s*5.5,190,0x6fd8ff,false);}
  mesh(boxGeo(19,1.2,1.6),metal,gx,11.2,199);mesh(boxGeo(13,.18,1.7),glow(0xd6143c),gx,10.6,199);
  {const beam=mesh(boxGeo(13,6,.1),glow(0x27d8ff,{transparent:true,opacity:.18,depthWrite:false}),gx,3.2,199);ghostBox(gx,199,13,.6,12);spins.push(t=>{beam.material.opacity=.14+.08*Math.sin(t*3);});}
  for(let z=116;z<196;z+=6){const x=roadX(z),m=mesh(boxGeo(.3,.04,2),glow(0xb8a860),x,terrainH(x,z)+.06,z);m.castShadow=false;}
  for(let z=122;z<196;z+=18){const x=roadX(z)-7.5,y=terrainH(x,z);mesh(boxGeo(.3,8,.3),metal,x,y+4,z);mesh(boxGeo(2.2,.18,.18),metal,x,y+7.6,z);ghostBox(x,z,.4,.4,8,y);
    for(const s of [-1,1])mesh(boxGeo(.04,.04,18),glow(0x0a0c12),x+s,y+7.6,z+9).castShadow=false;}
  // woods and rocks filling the gaps
  for(let i=0;i<170;i++){const x=srnd(-68,68),z=srnd(110,212);
    if(Math.abs(x-roadX(z))<9||FLATS.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+2)||(x>6&&z>152&&z<180))continue;
    if(srnd()<.65)tree(x,z,srnd(.9,1.7),true);else if(srnd()<.6)rock(x,z,srnd(.5,2),0xaab4c8);else iceSpike(x,z,srnd(1,4));
  }
}
function buildLookArea(){
  // village at the roadside
  house(-20,48,9,8,5.5,0x7d5c4e,0x332a30);house(17,45,7,7,5,0x6d7468,0x3a2a22);
  lamp(roadX(40)-6,40);lamp(roadX(56)+5,56,0xffc46a,false);lamp(roadX(72)-6,72,0x9fd4ff,true);
  for(let i=0;i<14;i++)solid(-34+i*1.9,40,.35,.35,1.3,mat(0x5a4430,TEX.wood),terrainH(-34+i*1.9,40));
  // wrecked car on the road
  const cx=roadX(50)+1,car=mat(0x8d3b2e,TEX.rock),dk=mat(0x151619);
  solid(cx,50,2.6,5,1,car,.4);mesh(boxGeo(2.3,.9,2.4),mat(0x2a333d),cx,1.85,49.6);mesh(boxGeo(2.4,.18,2.5),car,cx,2.38,49.6);
  for(const [a,b] of [[-1.3,-1.6],[1.3,-1.6],[-1.3,1.6],[1.3,1.6]]){const wh=mesh(new THREE.CylinderGeometry(.55,.55,.4,9),dk,cx+a,.55,50+b);wh.rotation.z=Math.PI/2;}
  mesh(boxGeo(.5,.25,.12),glow(0xfff2b0),cx-.8,1,52.55);
  // forest and rocks
  for(let i=0;i<110;i++){
    const x=srnd(-66,66),z=srnd(36,108);
    if(Math.abs(x-roadX(z))<7||Math.hypot(x-CAMP.x,z-CAMP.z)<9||Math.hypot(x-CAVE.x,z-CAVE.z)<15||Math.hypot(x+20,z-48)<10||Math.hypot(x-17,z-45)<9||(z<50&&Math.abs(x)<14))continue;
    if(srnd()<.72)tree(x,z,srnd(.8,1.5),snowAmount(x,z)>.45);else rock(x,z,srnd(.4,1.8),snowAmount(x,z)>.45?0xaab4c8:0x66645f);
  }
  // grass tufts that sway
  const blade=new THREE.ConeGeometry(.09,.9,3);blade.translate(0,.45,0);
  const gm=new THREE.MeshLambertMaterial({color:0xffffff}),grass=new THREE.InstancedMesh(blade,gm,900),o=new THREE.Object3D(),gc=new THREE.Color(),bl=[];
  for(let i=0;i<900;i++){let x,z,n=0;do{x=srnd(-60,60);z=srnd(35,74);n++;}while(n<20&&(Math.abs(x-roadX(z))<4.5||snowAmount(x,z)>.3||Math.hypot(x-CAMP.x,z-CAMP.z)<6));
    bl.push({x,y:terrainH(x,z),z,s:srnd(.6,1.3),p:srnd(0,TAU)});gc.setHSL(srnd(.17,.27),.35,srnd(.28,.44));grass.setColorAt(i,gc);}
  scene.add(grass);
  spins.push(t=>{if(P.pos.z<15)return;bl.forEach((b,i)=>{o.position.set(b.x,b.y,b.z);o.scale.setScalar(b.s);const w=Math.sin(t*2.2+b.x*.25+b.z*.15+b.p*.2);o.rotation.set(w*.22,b.p,w*.18);o.updateMatrix();grass.setMatrixAt(i,o.matrix);});grass.instanceMatrix.needsUpdate=true;});
  // ice spikes
  for(let i=0;i<60;i++){const x=srnd(2,64),z=srnd(60,108);if(Math.abs(x-roadX(z))<6||Math.hypot(x-CAVE.x,z-CAVE.z)<12)continue;iceSpike(x,z,srnd(.8,i%9===0?9:4));}
  // cave: ring of boulders, open to the north, translucent roof that clears when you walk in
  for(let a=0;a<TAU;a+=.34){if(Math.abs(Math.atan2(Math.sin(a+Math.PI/2),Math.cos(a+Math.PI/2)))<.6)continue;
    const x=CAVE.x+Math.cos(a)*9,z=CAVE.z+Math.sin(a)*9;rock(x,z,2.8,0x56607a);rock(x,z,2,0x66718c,2.8);const cb=solid(x,z,3,3,4,mat(0x4a536b,TEX.rock));cb.m.visible=false;cb.noMantle=true;}
  const roofM=new THREE.MeshLambertMaterial({color:0x5b6682,map:TEX.rock,flatShading:true,transparent:true,opacity:1});
  for(let i=0;i<26;i++){const a=srnd(0,TAU),r=Math.sqrt(srnd())*8,d=mesh(new THREE.DodecahedronGeometry(srnd(2.2,3.6),0),roofM,CAVE.x+Math.cos(a)*r,srnd(6,7.4),CAVE.z+Math.sin(a)*r);d.scale.y=.55;}
  spins.push((t,dt)=>{const inside=Math.hypot(P.pos.x-CAVE.x,P.pos.z-CAVE.z)<10;roofM.opacity=lerp(roofM.opacity,inside?.08:1,damp(8,dt));roofM.depthWrite=roofM.opacity>.9;});
  for(let i=0;i<9;i++){const a=srnd(0,TAU),r=srnd(3,7),c=mesh(new THREE.OctahedronGeometry(srnd(.3,.9)),glow(i%2?0x6ff7ff:0x9a7bff),CAVE.x+Math.cos(a)*r,.6,CAVE.z+Math.sin(a)*r);c.scale.y=2;}
  const cl=new THREE.PointLight(0x6fd8ff,90,22,1.5);cl.position.set(CAVE.x,3,CAVE.z);scene.add(cl);
  // a quiet campsite
  {const y=terrainH(CAMP.x,CAMP.z),log=mat(0x4a3322,TEX.wood);
  for(let i=0;i<8;i++){const a=i*TAU/8;rock(CAMP.x+Math.cos(a)*1.1,CAMP.z+Math.sin(a)*1.1,.28,0x55535a,y);}
  for(let i=0;i<3;i++)mesh(boxGeo(1.6,.22,.22),log,CAMP.x,y+.25,CAMP.z).rotation.y=i*1.05;
  const flames=[0xff5a1a,0xffa01a,0xffe04a].map((col,i)=>mesh(new THREE.ConeGeometry(.5-i*.13,1.3-i*.25,5),glow(col),CAMP.x,y+.7,CAMP.z));
  const fl=new THREE.PointLight(0xff8a30,60,18,1.6);fl.position.set(CAMP.x,y+2,CAMP.z);scene.add(fl);
  spins.push(t=>{flames.forEach((f,i)=>{f.scale.set(1,1+Math.sin(t*13+i*2)*.22,1);f.rotation.y=t*(2+i);});fl.intensity=55+Math.sin(t*17)*8+Math.sin(t*7.3)*6;
    if(Math.random()<.25)spawn(CAMP.x+rnd(-.3,.3),y+1,CAMP.z+rnd(-.3,.3),rnd(-.5,.5),rnd(2,4),rnd(-.5,.5),0xffa040,.09,.8,-1,false);});
  solid(CAMP.x-3.2,CAMP.z,1,3,.5,log,y);solid(CAMP.x+3,CAMP.z+1,1,2.4,.5,log,y);
  const tent=mesh(new THREE.ConeGeometry(2.3,2.4,4),mat(0x5a6a4a,TEX.wood),CAMP.x-1,y+1.2,CAMP.z+4.6);tent.rotation.y=Math.PI/4;ghostBox(CAMP.x-1,CAMP.z+4.6,3,3,2.4,y);}
  buildFarSouth();
  // the control tower, far off
  const tw=new THREE.Group();tw.position.set(-6,0,282);scene.add(tw);
  const tm=new THREE.MeshBasicMaterial({color:0x111a2a,fog:false});
  for(let i=0;i<7;i++){const s=16-i*1.9;mesh(boxGeo(s,11,s),tm,0,5.5+i*11,0,tw).rotation.y=i*.4;
    const ring=mesh(new THREE.TorusGeometry(s*.75,.35,4,12),new THREE.MeshBasicMaterial({color:0x27d8ff,fog:false}),0,11+i*11,0,tw);ring.rotation.x=Math.PI/2;spins.push(t=>{ring.rotation.z=t*(i%2?.5:-.4);});}
  const core=mesh(new THREE.OctahedronGeometry(3.5),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),0,86,0,tw);spins.push(t=>{core.rotation.y=t*2;core.position.y=86+Math.sin(t)*1.5;});
}
buildGround();buildCenter();buildParkour();buildArena();buildTown();buildLookArea();
for(const b of boxes)b.ghostMat=null;

/* ---- collision: a vertical pill against boxes ---- */
function moveBody(e,dt){
  const r=e.r,h=e.h,p=e.pos,v=e.vel;
  e.landed=0;
  const steps=Math.max(1,Math.ceil(Math.hypot(v.x,v.y,v.z)*dt/(r*.6))),s=dt/steps;
  let grounded=false;
  for(let i=0;i<steps;i++){
    p.x+=v.x*s;p.z+=v.z*s;
    for(const b of boxes){
      if(p.y+.55>=b.y1||p.y+h<=b.y0)continue;
      pushOut(e,b);
    }
    const prevY=p.y;
    p.y+=v.y*s;
    let floor=groundH(p.x,p.z);
    if(floor<-50||prevY<floor-1.2&&prevY<-3)floor=-100;   // only a fall into the pit goes under the ground
    for(const b of boxes){
      if(p.x<b.x0-r*.7||p.x>b.x1+r*.7||p.z<b.z0-r*.7||p.z>b.z1+r*.7)continue;
      if(prevY>=b.y1-.56&&b.y1>floor)floor=b.y1;
    }
    const snap=e.grounded&&v.y<=0&&p.y-floor<.55;
    if(p.y<=floor||snap){if(!e.grounded&&v.y<-6)e.landed=-v.y;p.y=floor;if(v.y<0)v.y=0;grounded=true;}
  }
  if(p.z>-250){p.x=clamp(p.x,BOUNDS.x0,BOUNDS.x1);p.z=clamp(p.z,BOUNDS.z0,BOUNDS.z1);}   // boss arenas lie further north, inside their own walls
  e.grounded=grounded;
}
function pushOut(e,b){
  const p=e.pos,r=e.r;
  const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);
  let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
  if(d>=r)return;
  let nx,nz,depth;
  if(d>1e-4){nx=dx/d;nz=dz/d;depth=r-d;}
  else{ // centre is inside: leave by the nearest face
    const l=p.x-b.x0,rr=b.x1-p.x,n=p.z-b.z0,so=b.z1-p.z,m=Math.min(l,rr,n,so);
    nx=m===l?-1:m===rr?1:0;nz=nx?0:m===n?-1:1;depth=m+r;
  }
  p.x+=nx*depth;p.z+=nz*depth;
  const into=e.vel.x*nx+e.vel.z*nz;
  if(into<0){e.vel.x-=into*nx;e.vel.z-=into*nz;}
}
/* a ledge in front of this body that it can climb: returns where it would end up */
function findLedge(e,dir){
  const p=e.pos;
  for(const b of boxes){
    const rise=b.y1-p.y;
    if(b.noMantle||rise<.55||rise>2.4||p.y+e.h<=b.y0)continue;
    const dx=p.x-clamp(p.x,b.x0,b.x1),dz=p.z-clamp(p.z,b.z0,b.z1),d=Math.hypot(dx,dz);
    if(d<1e-4||d>e.r+.5)continue;
    const nx=dx/d,nz=dz/d;
    if(-(dir.x*nx+dir.z*nz)<.45)continue;
    const mx=Math.min(.5,(b.x1-b.x0)/2),mz=Math.min(.5,(b.z1-b.z0)/2);
    const tx=clamp(p.x-nx*(d+.7),b.x0+mx,b.x1-mx),tz=clamp(p.z-nz*(d+.7),b.z0+mz,b.z1-mz);
    // nothing else may be sitting where we want to stand
    if(boxes.some(o=>o!==b&&tx>o.x0-.2&&tx<o.x1+.2&&tz>o.z0-.2&&tz<o.z1+.2&&o.y1>b.y1+.55&&o.y0<b.y1+e.h))continue;
    return{x:tx,y:b.y1,z:tz,nx,nz};
  }
  return null;
}
/* distance along a ray to the first solid, or max */
function rayWorld(o,d,max){
  let best=max;
  for(const b of boxes){
    let t0=0,t1=best,ok=true;
    for(const [oc,dc,mn,mx] of [[o.x,d.x,b.x0,b.x1],[o.y,d.y,b.y0,b.y1],[o.z,d.z,b.z0,b.z1]]){
      if(Math.abs(dc)<1e-7){if(oc<mn||oc>mx){ok=false;break;}continue;}
      let a=(mn-oc)/dc,c=(mx-oc)/dc;if(a>c){const t=a;a=c;c=t;}
      if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1){ok=false;break;}
    }
    if(ok&&t0<best)best=t0;
  }
  for(let t=2;t<best;t+=1){const x=o.x+d.x*t,z=o.z+d.z*t;if(o.y+d.y*t<groundH(x,z)-.3){best=t;break;}}
  return best;
}
