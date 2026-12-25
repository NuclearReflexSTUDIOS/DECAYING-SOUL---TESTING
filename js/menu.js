'use strict';
/* ============ MAIN MENU: a quiet hill above the town, and all the menu screens ============ */
const MENU={open:true,t:0,glitch:0,nextGlitch:3,flash:0,nextBolt:4,key:''};
const menuScene=new THREE.Scene(),menuCam=new THREE.PerspectiveCamera(45,1,.3,1200);
menuScene.fog=new THREE.Fog(0xc8d4dc,80,620);
const mHemi=new THREE.HemisphereLight(0xbcd4ff,0x2a2420,1.6),mSun=new THREE.DirectionalLight(0xfff0d8,1.8);
mSun.position.set(-30,40,10);menuScene.add(mHemi,mSun);

/* ---- sky ---- */
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},glow:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(-.35,.16,-1).normalize()},disc:{value:1}};
menuScene.add(new THREE.Mesh(new THREE.SphereGeometry(900,24,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,glow,sunDir;uniform float disc;varying vec3 d;
  void main(){vec3 n=normalize(d);vec3 c=mix(hor,top,pow(clamp(n.y*2.6,0.,1.),.75));
    float s=max(dot(n,sunDir),0.);c+=glow*(pow(s,40.)*.5+step(.9993,s))*disc;gl_FragColor=vec4(c,1.);}`})));
const stars=(()=>{const p=[];_seed=77;for(let i=0;i<500;i++){const a=srnd(-2.2,2.2),y=srnd(.03,.75);p.push(Math.sin(a)*700,y*700,-Math.cos(a)*700);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  const s=new THREE.Points(g,new THREE.PointsMaterial({color:0xdfe8ff,size:1.6,sizeAttenuation:false,fog:false,transparent:true}));menuScene.add(s);return s;})();
/* ---- layout: everything is placed by where it lands on screen, following R3ctrr313's sketch ----
   u runs left to right and v top to bottom (0..1); D is the distance from the camera */
const CAM={y:6,z:14,pitch:.042,hw:.737,hh:.414};
const spot=(u,v,D)=>new THREE.Vector3((2*u-1)*CAM.hw*D,CAM.y+D*((1-2*v)*CAM.hh-CAM.pitch),CAM.z-D);
const VALLEY=-14;
const noise2=(x,z)=>vnoise(x,z)*2-1;

/* ---- ground: a wooded shelf in the foreground, falling away to the valley and its town ---- */
const groundMat=new THREE.MeshLambertMaterial({color:0x47573a,map:TEX.ground,flatShading:true});
function landH(x,z){
  const D=CAM.z-z,shelf=clamp((44-D)/7,0,1);                 // 1 near the camera, 0 out in the valley
  return lerp(VALLEY,-9.4+noise2(x*.12,z*.12)*.8,shelf)+noise2(x*.05+9,z*.05)*.5;
}
(()=>{
  const g=new THREE.PlaneGeometry(1500,900,260,200);g.rotateX(-Math.PI/2);g.translate(0,0,-420);
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,landH(x,z));uv.setXY(i,x/11,z/11);}
  g.computeVertexNormals();menuScene.add(new THREE.Mesh(g,groundMat));
})();

/* ---- pines: trunk and ragged tiers of needles, swaying with the weather ---- */
const windU={uPhase:{value:0},uAmp:{value:.1},uSnow:{value:0}};
function pineGeometry(seed,tiers=9,n=13){
  _seed=seed;const pos=[],col=[];
  const tri=(a,b,c,ca,cb,cc)=>{pos.push(...a,...b,...c);col.push(...ca,...cb,...cc);};
  const bark=[.16,.11,.08];
  for(let i=0;i<6;i++){const a=i/6*TAU,b=(i+1)/6*TAU,r=.09;tri([Math.cos(a)*r,0,Math.sin(a)*r],[Math.cos(a)*r*.3,2.8,Math.sin(a)*r*.3],[Math.cos(b)*r,0,Math.sin(b)*r],bark,bark,bark);}
  for(let k=0;k<tiers;k++){
    const f=k/(tiers-1),y=.45+f*2.7,R=lerp(.95,.2,f)*srnd(.85,1.12),turn=srnd(0,TAU),top=[0,y+lerp(.66,.5,f),0];
    const shade=.75+f*.45,inner=[.05*shade,.12*shade,.09*shade];
    const rim=[];
    for(let i=0;i<n;i++){const a=turn+i/n*TAU,tip=i%2?1:.55,r=R*tip*srnd(.85,1.15);rim.push([Math.cos(a)*r,y-(i%2?srnd(.1,.24):0),Math.sin(a)*r,i%2]);}
    for(let i=0;i<n;i++){const a=rim[i],b=rim[(i+1)%n],tc=t=>t?[.13*shade,.27*shade,.17*shade]:[.08*shade,.18*shade,.12*shade];
      tri(top,[b[0],b[1],b[2]],[a[0],a[1],a[2]],[.15*shade,.28*shade,.18*shade],tc(b[3]),tc(a[3]));
      tri([0,y+.1,0],[a[0],a[1],a[2]],[b[0],b[1],b[2]],inner,inner,inner);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
const pineMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide});
pineMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,windU);
  sh.vertexShader='uniform float uPhase,uAmp;varying float vH;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.13;
    float bend=pow(max(position.y,0.)/3.6,1.7);
    float sway=sin(uPhase+ph)*.7+sin(uPhase*2.3+ph*1.7)*.3;
    transformed.x+=(sway+.6)*uAmp*bend*2.;
    transformed.z+=sin(uPhase*1.4+ph)*uAmp*bend*.7;
    transformed.y+=sin(uPhase*4.+position.x*7.+position.z*5.+ph)*uAmp*.12*step(.01,abs(position.x));
    vH=position.y;`);
  sh.fragmentShader='uniform float uSnow;varying float vH;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.95),uSnow*smoothstep(.0,.35,fract(vH*3.3))*.75);`);
};
const PINES=[pineGeometry(11),pineGeometry(23),pineGeometry(37)],FAR_PINES=[pineGeometry(11,5,9),pineGeometry(23,5,9),pineGeometry(37,5,9)];
const dummy=new THREE.Object3D();
function forest(list,set=PINES){
  set.forEach((geo,k)=>{
    const mine=list.filter((_,i)=>i%3===k),m=new THREE.InstancedMesh(geo,pineMat,mine.length);m.frustumCulled=false;
    mine.forEach(([x,y,z,s],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,i*2.4,0);dummy.scale.set(s,s*(.92+(i%5)*.06),s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});
    menuScene.add(m);
  });
}
(()=>{
  _seed=4242;const list=[];
  // the near treeline along the bottom of the frame, in front of the town
  for(let i=0;i<430;i++){const D=srnd(27,40),x=srnd(-.3,1.15),p=spot(x,0,D),edge=x<.12?1.3:x>.66?.8:1;list.push([p.x+srnd(-.5,.5),landH(p.x,p.z)-.2,p.z,srnd(.8,1.3)*edge*(D>36?.85:1)]);}
  forest(list);const far=[];
  // woods around the town and up toward the mountains, leaving room for the road
  for(let i=0;i<1700;i++){const x=srnd(-230,210),z=srnd(-185,-46);if(x>-35&&x<-1&&z>-76)continue;if(Math.abs(x-roadAt(z))<4.5)continue;far.push([x,VALLEY-.3,z,srnd(.9,2)]);}
  forest(far,FAR_PINES);
})();
function roadAt(z){return -18+Math.sin((z+62)*.045)*11+(z+62)*.09;}

/* ---- the town ---- */
const winGlow=new THREE.MeshBasicMaterial({color:0xffc35a}),roofCols=[0x8a3b30,0x6b4a3a,0x454e63,0x7a5a32];
const townLights=[],smoke=[],roofMats=[];
(()=>{
  const wall=new THREE.MeshLambertMaterial({color:0xc9b99a,flatShading:true}),stone=new THREE.MeshLambertMaterial({color:0x8d8c92,flatShading:true});
  const roofs=roofCols.map(c=>{const m=new THREE.MeshLambertMaterial({color:c,flatShading:true});m.userData.base=c;roofMats.push(m);return m;}),roof=new THREE.ConeGeometry(.78,1,4);roof.rotateY(Math.PI/4);
  const bx=boxGeo(1,1,1),pane=new THREE.PlaneGeometry(.5,.65),beam=new THREE.MeshLambertMaterial({color:0x4a3626});
  const add=(g,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);menuScene.add(o);return o;};
  _seed=991;const used=[];
  for(let i=0;i<500&&used.length<42;i++){
    const x=srnd(-33,-3),z=srnd(-72,-50);
    if(used.some(u=>Math.hypot(x-u[0],z-u[1])<3.6)||Math.abs(x-roadAt(z))<2.6)continue;used.push([x,z]);
    const w=srnd(1.9,3.1),h=srnd(1.6,2.8),d=srnd(1.8,2.9);
    add(bx,wall,x,VALLEY+h/2,z,w,h,d);add(roof,roofs[i%4],x,VALLEY+h+.85,z,w*1.1,1.7,d*1.1);
    add(bx,beam,x,VALLEY+h-.1,z+d/2,w,.18,.12);add(bx,beam,x,VALLEY+.5,z+d/2+.02,.45,1,.08);
    for(const s of [-.3,.3])if(srnd()<.75)townLights.push(add(pane,winGlow,x+s*w,VALLEY+h*.55,z+d/2+.06,1,1,1));
    add(bx,stone,x+w*.28,VALLEY+h+1.2,z,.35,1,.35);
    if(srnd()<.18)smoke.push({x:x+w*.28,y:VALLEY+h+1.9,z});
  }
  const cx=roadAt(-64)-4;
  add(bx,stone,cx,VALLEY+4,-66,2.6,8,2.6);add(roof,roofs[2],cx,VALLEY+10.4,-66,2.9,4.8,2.9);add(bx,stone,cx+3,VALLEY+1.8,-66,3.6,3.6,3);add(roof,roofs[2],cx+3,VALLEY+4.5,-66,4,1.8,3.4);
  townLights.push(add(pane,winGlow,cx,VALLEY+6.2,-64.6,1.2,2,1));
  const road=new THREE.MeshLambertMaterial({color:0xa08c66});
  for(let z=-46;z>-235;z-=2.4){const x=roadAt(z),n=roadAt(z-2.4),o=add(bx,road,x,VALLEY+.55,z-1.2,2,.12,2.8);o.rotation.y=Math.atan2(x-n,2.4);}
})();
const cloudTex=tex(64,g=>{_seed=91;for(let i=0;i<44;i++){g.fillStyle=`rgba(255,255,255,${srnd(.12,.3)})`;const r=srnd(5,12);g.beginPath();g.arc(srnd(14,50),srnd(27,39),r,0,TAU);g.fill();}},false);
const clouds=[];
_seed=303;
for(let i=0;i<46;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false}));
  s.position.set(srnd(-420,420),srnd(40,170),srnd(-620,-430));s.scale.set(srnd(90,190),srnd(28,55),1);menuScene.add(s);clouds.push(s);}
const smokeMat=new THREE.SpriteMaterial({map:cloudTex,color:0xaaaab0,transparent:true,opacity:.6,depthWrite:false});
const puffs=smoke.flatMap(s=>[0,1,2,3,4].map(i=>{const m=new THREE.Sprite(smokeMat.clone());menuScene.add(m);return{m,s,k:i/5};}));

/* ---- mountains: one long jagged range with ridges, gullies and snow ---- */
const mountMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
function mountains(D,crest,depth,seed,rockA,rockB){
  const pts=crest.map(([u,v])=>spot(u,v,D)),NX=300,NZ=34,pos=[],col=[],grid=[];
  const x0=pts[0].x,x1=pts[pts.length-1].x;
  const crestAt=x=>{let i=0;while(i<pts.length-2&&x>pts[i+1].x)i++;const a=pts[i],b=pts[i+1],k=clamp((x-a.x)/(b.x-a.x),0,1);return lerp(a.y,b.y,k);};
  for(let j=0;j<=NZ;j++){
    const f=j/NZ;          // 0 at the foot nearest us, 1 at the crest, then the back slope
    grid.push([]);
    for(let i=0;i<=NX;i++){
      const x=lerp(x0,x1,i/NX),top=crestAt(x),face=f<.78?Math.pow(f/.78,1.55):1-(f-.78)/.22*.7;
      const spur=Math.abs(noise2(x*.045+seed,f*1.4))*-1+.45,fine=noise2(x*.16+seed,f*13),jag=noise2(x*.1,seed)*5+noise2(x*.33,seed)*2.4;
      const y=VALLEY-1+(top+jag-VALLEY)*face+(spur*16+fine*3.5)*Math.sin(Math.min(1,f/.85)*Math.PI);
      const z=CAM.z-D+depth*(.78-f)+noise2(x*.06,f*6+seed)*7;
      grid[j].push([x,y,z]);
    }
  }
  const c=new THREE.Color();
  const tri=(a,b,d)=>{
    const u=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),w=new THREE.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]),up=Math.abs(u.cross(w).normalize().y);
    const mx=(a[0]+b[0]+d[0])/3,my=(a[1]+b[1]+d[1])/3,snow=my>21+noise2(mx*.07,my*.2)*9&&up>.3;
    c.setHex(snow?0xe9eff9:noise2(mx*.09,my*.17)>.05?rockA:rockB);if(my<-2)c.lerp(new THREE.Color(0x2c4034),clamp((-2-my)/8,0,.85));
    for(const p of [a,b,d]){pos.push(...p);col.push(c.r,c.g,c.b);}
  };
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1];tri(a,b,d);tri(b,e,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  menuScene.add(new THREE.Mesh(g,mountMat));
}
mountains(250,[[-.45,.45],[-.2,.3],[-.02,.17],[.13,.46],[.25,.29],[.34,.47],[.5,.22],[.62,.5],[.75,.27],[.85,.45],[.95,.2],[1.08,.46],[1.22,.24],[1.45,.45]],62,3.7,0x56617a,0x414a62);
mountains(390,[[-.5,.4],[-.15,.25],[.05,.36],[.18,.17],[.3,.4],[.47,.31],[.58,.38],[.68,.14],[.82,.36],[1,.3],[1.2,.18],[1.5,.4]],70,9.1,0x6c7894,0x5b6682);

/* ---- the control tower: gothic stonework wired like a server, too tall for the screen ---- */
const beacons=[],TOWER=spot(.425,.5,300);TOWER.y=VALLEY;
const wireU=[];
(()=>{
  const stone=new THREE.MeshLambertMaterial({color:0x5a6082,flatShading:true,emissive:0x0c0e20,fog:false}),trim=new THREE.MeshLambertMaterial({color:0x969ec4,flatShading:true,emissive:0x1a1e38,fog:false});
  const lit=new THREE.MeshBasicMaterial({color:0x8ff3ff,fog:false}),hot=new THREE.MeshBasicMaterial({color:0xff2a5f,fog:false});
  const g=new THREE.Group();g.position.copy(TOWER);menuScene.add(g);
  const parts=new Map(),put=(geo,m,x,y,z,ry=0,rz=0)=>{if(!parts.has(m))parts.set(m,[]);parts.get(m).push([geo,x,y,z,0,ry,rz]);};
  const radius=y=>lerp(22,12,clamp(y/300,0,1));
  put(G.cyl(19,27,22,8),trim,0,11,0);
  let y=22;
  for(let tier=0;tier<12;tier++){
    const h=tier<6?34:42,r=radius(y),r2=radius(y+h);
    put(G.cyl(r2,r,h,8),stone,0,y+h/2,0);
    for(let k=0;k<8;k++){
      const a=k/8*TAU+Math.PI/8,sx=Math.sin(a),cz=Math.cos(a),rr=r*1.02;
      // buttress and its pinnacle
      put(G.box(1.5,h,2.6),trim,sx*rr,y+h/2,cz*rr,a);put(G.cone(1.5,9,4),trim,sx*(r+1.2),y+h+4,cz*(r+1.2),a);
    }
    for(let k=0;k<8;k++){
      const a=k/8*TAU,sx=Math.sin(a),cz=Math.cos(a),f=(r+r2)/2*.93+.2;
      if(cz<-.3)continue;
      // pointed-arch window: a tall light under a little pyramid, framed in stone
      put(G.box(2,h*.45,.4),(k+tier)%5?lit:hot,sx*f,y+h*.45,cz*f,a);
      put(G.cone(1.42,3.4,4),(k+tier)%5?lit:hot,sx*f,y+h*.675+1.7,cz*f,a);
      put(G.box(.3,h*.45,.6),trim,sx*(f+.1),y+h*.45,cz*(f+.1),a);
      put(G.box(.5,h*.7,.7),trim,sx*f+Math.cos(a)*1.6,y+h*.4,cz*f-sx*1.6,a);put(G.box(.5,h*.7,.7),trim,sx*f-Math.cos(a)*1.6,y+h*.4,cz*f+sx*1.6,a);
    }
    put(G.cyl(r2+3,r2+2,2.2,8),trim,0,y+h,0);
    // the machinery: dishes, antennae, cable ducts
    if(tier%2===0)for(const s of [-1,1]){put(G.box(9,.7,.7),trim,s*(r2+6),y+h,0);put(G.cyl(3,.6,1.6,8),trim,s*(r2+10),y+h+.6,1,0,-s*1.1);put(G.cyl(.18,.18,12),trim,s*(r2+9.5),y+h+6,0);
      const b=new THREE.Mesh(G.box(1.2,1.2,1.2),hot);b.position.set(s*(r2+9.5),y+h+12.5,0);g.add(b);beacons.push({m:b,p:tier*.9+s});}
    for(let k=-2;k<=2;k+=2)put(G.cyl(.35,.35,h,5),trim,k*1.6,y+h/2,(r+r2)/2+1.2);
    y+=h;
  }
  // flying buttresses at the foot
  for(const s of [-1,1])for(const [px,py,len,tilt] of [[24,40,70,.3],[36,22,44,.55]]){put(G.box(3,len,3),trim,s*px,py,0,0,s*tilt);put(G.cone(2.6,16,4),trim,s*(px+11),py+len*.2,0);}
  for(const [m,list] of parts)g.add(new THREE.Mesh(weld(list),m));
  // thousands of wires leaving the tower and climbing into the sky
  _seed=5151;const pos=[],col=[];
  for(let i=0;i<2600;i++){
    const h=srnd(30,400),r=radius(h)+1,a=srnd(-1.9,1.9),sx=Math.sin(a),cz=Math.abs(Math.cos(a));
    const side=sx<0?-1:1,reach=Math.pow(srnd(),1.7)*170+6,rise=srnd(60,380),droop=srnd(4,22),p0=[sx*r,h,cz*r*.6],shade=srnd(.35,1);
    let last=p0;
    for(let k=1;k<=9;k++){
      const t=k/9,q=[p0[0]+side*reach*t*(.55+.45*t)+noise2(i*.7,t*3)*3*t,p0[1]+rise*t*t-droop*Math.sin(t*Math.PI),p0[2]+noise2(i,t*2)*12*t];
      pos.push(...last,...q);const c0=shade*(1-(k-1)/11),c1=shade*(1-k/11);
      col.push(c0*.6,c0*.72,c0,c1*.6,c1*.72,c1);last=q;
    }
    if(i%14===0)wireU.push({p0,side,reach,rise,droop,i,t:srnd(),s:srnd(.05,.16)});
  }
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.3,depthWrite:false,fog:false})));
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(wireU.length*3),3));
  const pulses=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8ff3ff,size:2.2,sizeAttenuation:false}));pulses.frustumCulled=false;g.add(pulses);
  wireU.geo=pg;
})();
function wirePulses(dt){
  const p=wireU.geo.attributes.position.array;
  wireU.forEach((w,n)=>{w.t=(w.t+dt*w.s)%1;const t=w.t;
    p.set([w.p0[0]+w.side*w.reach*t*(.55+.45*t)+noise2(w.i*.7,t*3)*3*t,w.p0[1]+w.rise*t*t-w.droop*Math.sin(t*Math.PI),w.p0[2]+noise2(w.i,t*2)*12*t],n*3);});
  wireU.geo.attributes.position.needsUpdate=true;
}

/* ---- the virus: a jagged tube reaching in from off screen to the side of the tower ---- */
const VIRUS=[];
const virusMat=new THREE.MeshLambertMaterial({color:0x1a0a22,emissive:0x12021c,flatShading:true,side:THREE.DoubleSide,fog:false});
const virusWire=new THREE.MeshBasicMaterial({color:0xd01cff,wireframe:true,transparent:true,opacity:.3,fog:false});
function virusTube(points,R,segs,sides){
  const curve=new THREE.CatmullRomCurve3(points),base=[],idx=[];
  for(let i=0;i<=segs;i++){const t=i/segs,c=curve.getPoint(t),tan=curve.getTangent(t),n=new THREE.Vector3(0,0,1).cross(tan).normalize(),b=tan.clone().cross(n).normalize();base.push({t,c,n,b});}
  for(let i=0;i<segs;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,d=a+sides+1;idx.push(a,d,a+1,a+1,d,d+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((segs+1)*(sides+1)*3),3));g.setIndex(idx);
  for(const m of [virusMat,virusWire]){const o=new THREE.Mesh(g,m);o.frustumCulled=false;menuScene.add(o);}
  VIRUS.push({g,base,R,sides,segs});
}
(()=>{
  const at=(u,v,D)=>spot(u,v,D),side=spot(.45,.23,278);
  virusTube([at(.8,-.22,262),at(.7,-.02,270),at(.72,.09,276),at(.63,.1,280),at(.62,.2,284),at(.53,.17,288),at(.52,.26,290),side],4.6,80,9);
  virusTube([at(.63,.1,280),at(.57,.03,284),at(.53,.07,288),at(.48,.05,291),at(.445,.14,292)],1.5,36,6);
  virusTube([at(.53,.17,288),at(.5,.31,282),at(.47,.29,280),at(.447,.36,278)],1.3,30,6);
})();
const _vv=new THREE.Vector3();
function virusFrame(t){
  for(const v of VIRUS){
    const p=v.g.attributes.position.array,beat=(t*.22)%1.5;     // a pulse runs down the tube every few seconds
    v.base.forEach((s,i)=>{
      const swell=Math.exp(-Math.pow((s.t-beat)*9,2)),taper=s.t>.9?1-(s.t-.9)*4:1;
      const wx=noise2(i*.55,t*.45)*v.R*.7,wy=noise2(i*.55+40,t*.45)*v.R*.7;
      const lump=(1+noise2(i*.9+7,t*.8)*.3+swell*.9)*taper*(1.45-s.t*.65);
      for(let j=0;j<=v.sides;j++){
        const jj=j%v.sides,a=jj/v.sides*TAU,spike=noise2(i*1.7+jj*3.1,t*1.1+jj),r=v.R*lump*(.95+spike*.3+(spike>.68?1.1:0));
        _vv.copy(s.c).addScaledVector(s.n,Math.cos(a)*r+wx).addScaledVector(s.b,Math.sin(a)*r+wy);
        _vv.toArray(p,(i*(v.sides+1)+j)*3);
      }
    });
    v.g.attributes.position.needsUpdate=true;v.g.computeVertexNormals();
  }
  const throb=Math.exp(-Math.pow(((t*.22)%1.5-.5)*4,2));
  virusMat.emissive.setRGB(.07+throb*.3,.01,.11+throb*.35);virusWire.opacity=.22+throb*.5+(Math.random()<.02?.3:0);
}

/* ---- the hero on a crag to the right, the crate beside them ---- */
const heroSet=new THREE.Group();menuScene.add(heroSet);
const HERO={pos:new THREE.Vector3(0,0,0),yaw:-1.76,mats:[],scarf:[]};
const rockMat=new THREE.MeshLambertMaterial({color:0x6b6a70,map:TEX.rock,flatShading:true}),mossMat=new THREE.MeshLambertMaterial({color:0x56703c,map:TEX.ground,flatShading:true});
(()=>{
  _seed=660;const ringN=14;
  const layer=[[0,2.3],[-.5,2.9],[-2,3.1],[-4.5,3.9],[-8,4.5],[-13.5,6.2]].map(([y,r],k)=>Array.from({length:ringN},(_,i)=>{const a=i/ringN*TAU,j=srnd(.82,1.18);return[.9+Math.cos(a)*r*j*1.15,y+(k?srnd(-.45,.45):0),Math.sin(a)*r*j*.8];}));
  const side=[],top=[];
  const push=(arr,...p)=>{for(const q of p)arr.push(...q);};
  for(let i=0;i<ringN;i++){const n=(i+1)%ringN;push(top,[.9,0,0],layer[0][n],layer[0][i]);
    for(let k=0;k<layer.length-1;k++){push(side,layer[k][i],layer[k][n],layer[k+1][i]);push(side,layer[k][n],layer[k+1][n],layer[k+1][i]);}}
  for(const [arr,m] of [[side,rockMat],[top,mossMat]]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
    const uv=[];for(let i=0;i<arr.length;i+=3)uv.push((arr[i]+arr[i+2])/3,(arr[i+1]+arr[i+2])/3);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();heroSet.add(new THREE.Mesh(g,m));}
  for(let i=0;i<14;i++){const m=new THREE.Mesh(G.gem(srnd(.25,.8)),rockMat);m.position.set(.9+srnd(-2.8,3.2),srnd(-3,-.4),srnd(.9,2.2));m.rotation.set(srnd(0,3),srnd(0,3),0);heroSet.add(m);}
  const blade=new THREE.ConeGeometry(.035,.28,3),tufts=[];
  for(let i=0;i<260;i++){const a=srnd(0,TAU),r=Math.sqrt(srnd())*2.2,x=.9+Math.cos(a)*r*1.1,z=Math.sin(a)*r*.75,rx=srnd(-.4,.4),rz=srnd(-.4,.4);
    if(Math.abs(x-.2)>1.9||z>.7)tufts.push([blade,x,.08,z,rx,0,rz]);}
  heroSet.add(new THREE.Mesh(weld(tufts),mossMat));
})();
(()=>{
  const fwd=new THREE.Vector3(Math.sin(HERO.yaw),0,Math.cos(HERO.yaw));
  // pose the real figure, photocopy it, and let the game loop take the original back
  const saved=[torso.position.clone(),torso.rotation.clone(),head.rotation.clone()];
  torso.position.set(0,-1.7,0);torso.rotation.set(-.26,0,0);head.rotation.set(.05,-.4,0);lower.position.y=-1;figure.rotation.set(0,0,0);
  for(const [L,side,foot] of [[legL,-1,[-.34,.07,.9]],[legR,1,[.24,.07,.5]]])ik(L,_from.set(side*.17,.25,0),_to.set(...foot),.47,_pole.set(side*.2,1,.6));
  ik(armR,_from.set(.42,1.56,0),_to.set(.3,1.34,.55),.46,_pole.set(.8,-.5,-.3));      // forearm resting on the raised knee
  ik(armL,_from.set(-.42,1.56,0),_to.set(-.62,.82,.16),.46,_pole.set(-.8,-.2,-.6));   // the other hand on the ground
  for(const f of loose){const a=f.a-HERO.yaw;f.m.position.set(Math.sin(a)*f.r*.8,f.y*.55+.2,Math.cos(a)*f.r*.8);f.m.rotation.y=a;}
  const cores=[];body.traverse(o=>{if(o.userData.core){cores.push([o,o.userData.core]);delete o.userData.core;}});
  torso.name='torso';head.name='head';
  const hero=body.clone(true);
  cores.forEach(([o,c])=>{o.userData.core=c;});
  torso.position.copy(saved[0]);torso.rotation.copy(saved[1]);head.rotation.copy(saved[2]);
  hero.visible=true;hero.position.copy(HERO.pos);hero.rotation.set(0,HERO.yaw,0);heroSet.add(hero);
  hero.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial){const m=o.material.clone();m.userData={base:m.color.clone()};o.material=m;HERO.mats.push(m);}});
  HERO.group=hero;HERO.torso=hero.getObjectByName('torso');HERO.head=hero.getObjectByName('head');
  // crate: beside them, at the same distance from the camera
  const c=HERO.pos.clone().addScaledVector(fwd,-1.28);c.z=HERO.pos.z;const crate=new THREE.Group();crate.position.set(c.x,.55,c.z);crate.rotation.y=.12;heroSet.add(crate);
  const wood=new THREE.MeshLambertMaterial({color:0x9a7a52,map:TEX.wood,flatShading:true}),trim=new THREE.MeshLambertMaterial({color:0x52402c,flatShading:true});
  crate.add(new THREE.Mesh(boxGeo(1.1,1.1,1.1),wood));
  for(const a of [-.53,.53])for(const b of [-.53,.53])for(const [w,h,d,x,y,z] of [[.11,1.16,.11,a,0,b],[1.16,.11,.11,0,a,b],[.11,.11,1.16,a,b,0]]){const m=new THREE.Mesh(boxGeo(w,h,d),trim);m.position.set(x,y,z);crate.add(m);}
  const brace=new THREE.Mesh(boxGeo(1.4,.12,.06),trim);brace.position.set(0,0,.56);brace.rotation.z=-.78;crate.add(brace);
  // katana: tip in the dirt, leaning back across the front of the crate
  const kat=M.katana.clone(true);kat.visible=true;
  const touch=new THREE.Vector3(c.x+.34,1.13,c.z+.66),tip=new THREE.Vector3(c.x-.28,.03,c.z+1.05),dir=tip.clone().sub(touch).normalize();
  kat.position.copy(touch).addScaledVector(dir,-.95);kat.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);heroSet.add(kat);
  // scarf tails lifting in the wind
  for(let k=0;k<2;k++){const seg=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(boxGeo(.2-i*.013,.05,.2),k?redDark:red);menuScene.add(m);seg.push(m);}HERO.scarf.push({seg,side:k?-.14:.14});}
})();
const _ma=new THREE.Vector3(),_mb=new THREE.Vector3(),_mc=new THREE.Vector3();
function heroIdle(t,wind){
  const br=Math.sin(t*1.5);
  HERO.torso.rotation.x=-.26+br*.012;HERO.torso.position.y=-1.7+br*.008;
  HERO.head.rotation.set(.05-br*.01,-.4+Math.sin(t*.23)*.25,0);
  HERO.group.updateMatrixWorld(true);
  for(const s of HERO.scarf){
    HERO.torso.localToWorld(_ma.set(s.side,1.64,-.26));
    s.seg.forEach((m,i)=>{
      const sway=Math.sin(t*(2+wind*4)-i*.7+s.side*9)*(.02+i*.012)*(1+wind);
      _mb.copy(_ma);_mc.set(_ma.x+.13+wind*.05,_ma.y-.035-i*.012+wind*.06+sway,_ma.z+.085+sway*.6);
      m.position.addVectors(_mb,_mc).multiplyScalar(.5);m.lookAt(_mc);m.scale.z=_mb.distanceTo(_mc)*5+.2;_ma.copy(_mc);
    });
  }
}

/* ---- rain, snow, fireflies ---- */
function streaks(n){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));return g;}
const DROPS=Array.from({length:1600},()=>({x:rnd(-24,30),y:rnd(-9,20),z:rnd(-40,12),s:rnd(.7,1.2)}));
const rain=new THREE.LineSegments(streaks(DROPS.length),new THREE.LineBasicMaterial({color:0xaec4e8,transparent:true,opacity:.45}));
const flakeGeo=new THREE.BufferGeometry();flakeGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(DROPS.length*3),3));
const flakes=new THREE.Points(flakeGeo,new THREE.PointsMaterial({color:0xf4f8ff,size:.09}));
const flyGeo=new THREE.BufferGeometry();flyGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60),3));
const flies=new THREE.Points(flyGeo,new THREE.PointsMaterial({color:0xd8ff7a,size:.07}));
for(const o of [rain,flakes,flies]){o.frustumCulled=false;menuScene.add(o);}
function precipitation(dt,t,w){
  rain.visible=w==='rain'||w==='storm';flakes.visible=w==='snow';flies.visible=skyTime()==='night'&&(w==='sunny'||w==='cloudy');
  if(rain.visible){
    const p=rain.geometry.attributes.position.array,fast=w==='storm'?1.35:1,slant=w==='storm'?5:1.5,n=w==='storm'?DROPS.length:1000;
    DROPS.forEach((d,i)=>{d.y-=dt*22*d.s*fast;d.x-=dt*slant;if(d.y<-12){d.y=18;d.x=rnd(-24,30);}
      p.set([d.x,d.y,d.z,d.x+slant*.03,d.y+.55*d.s,d.z],i*6);});
    rain.geometry.setDrawRange(0,n*2);rain.geometry.attributes.position.needsUpdate=true;
  }
  if(flakes.visible){
    const p=flakeGeo.attributes.position.array;
    DROPS.forEach((d,i)=>{d.y-=dt*1.6*d.s;d.x+=Math.sin(t*.8+i)*dt*.6-dt*.4;if(d.y<-12||d.x<-26){d.y=18;d.x=rnd(-24,30);}
      p.set([d.x,d.y,d.z],i*3);});
    flakeGeo.attributes.position.needsUpdate=true;
  }
  if(flies.visible){
    const p=flyGeo.attributes.position.array;
    for(let i=0;i<20;i++)p.set([heroSet.position.x-4+i*.4+Math.sin(t*.5+i*7)*.8,heroSet.position.y+.6+Math.sin(t*.9+i*3)*.5+(i%3)*.3,heroSet.position.z+Math.cos(t*.4+i*5)*1.6],i*3);
    flyGeo.attributes.position.needsUpdate=true;
  }
}

/* ---- mood: time of day first, then the weather washes it out ---- */
const TIMES={
  day:  {top:0x3f6fb0,hor:0xc4d6e4,glow:0xfff2c8,hemi:1.9,sun:1.9,sunCol:0xfff0d8,sunY:.3,stars:0,tint:0xffffff,lights:0},
  dusk: {top:0x2b2455,hor:0xe08a52,glow:0xffc070,hemi:1.35,sun:1.5,sunCol:0xff9a55,sunY:.06,stars:.25,tint:0xffd9c0,lights:1},
  night:{top:0x04060e,hor:0x1d2746,glow:0xcfe0ff,hemi:.85,sun:.55,sunCol:0x9fb8ff,sunY:.24,stars:1,tint:0x8ea0cc,lights:1}
};
const SKIES={ //        grey  near far  clouds  cloud shade  light
  sunny: {mix:0,  near:120,far:760,cl:.3, shade:1,   dim:1},
  cloudy:{mix:.65,near:100,far:640,cl:.9, shade:.82, dim:.8},
  rain:  {mix:.78,near:50, far:500,cl:1,  shade:.55, dim:.65},
  storm: {mix:.9, near:40, far:460,cl:1,  shade:.34, dim:.5},
  snow:  {mix:.6, near:35, far:440,cl:.85,shade:.95, dim:.85},
  fog:   {mix:.85,near:12, far:380,cl:.35,shade:.9,  dim:.8}
};
const _grey=new THREE.Color(),_cc=new THREE.Color();
function applySky(){
  const tn=skyTime(),w=skyWeather(),key=tn+w;
  if(key===MENU.key)return;MENU.key=key;
  const a=TIMES[tn],s=SKIES[w]||SKIES.sunny;
  const lum={day:.62,dusk:.36,night:.11}[tn]*(w==='storm'?.6:w==='rain'?.8:w==='snow'?1.15:1);
  _grey.setRGB(lum*.94,lum,lum*1.1);
  skyU.hor.value.setHex(a.hor).lerp(_grey,s.mix);
  skyU.top.value.setHex(a.top).lerp(_grey.multiplyScalar(.72),s.mix);
  skyU.glow.value.setHex(a.glow);skyU.disc.value=Math.max(0,1-s.mix*1.5);
  skyU.sunDir.value.set(-.3,a.sunY,-1).normalize();
  menuScene.fog.color.copy(skyU.hor.value);menuScene.fog.near=s.near;menuScene.fog.far=s.far;
  mHemi.intensity=MENU.hemi=a.hemi*(.35+.65*s.dim);mSun.intensity=a.sun*Math.max(0,s.dim*1.6-.6);mSun.color.setHex(a.sunCol);
  stars.material.opacity=a.stars*(1-s.mix);stars.visible=stars.material.opacity>.02;
  _cc.copy(skyU.hor.value).lerp(new THREE.Color(0xffffff),tn==='night'?.08:.45).multiplyScalar(s.shade);
  for(const c of clouds){c.material.color.copy(_cc);c.material.opacity=s.cl;}
  const lamps=a.lights||w==='storm'||w==='rain';
  for(const l of townLights)l.visible=!!lamps;
  const snowy=w==='snow';
  groundMat.color.setHex(snowy?0xc2cee0:0x47573a);mossMat.color.setHex(snowy?0xdbe4f0:0x56703c);windU.uSnow.value=snowy?1:0;
  for(const m of roofMats)m.color.setHex(snowy?0xd0d9e8:m.userData.base);
  mountMat.color.setScalar(snowy?1.15:1);
  for(const m of HERO.mats)m.color.copy(m.userData.base).multiply(_cc.setHex(a.tint));
}
function frameCamera(){
  const asp=innerWidth/innerHeight,tall=asp<1;
  menuCam.aspect=asp;menuCam.fov=tall?62:45;
  const hh=Math.tan(menuCam.fov*Math.PI/360),sway=Math.sin(MENU.t*.11)*.14,bob=Math.sin(MENU.t*.17)*.06;
  menuCam.position.set(sway,CAM.y+bob,CAM.z);
  menuCam.lookAt(sway*.4,CAM.y-CAM.pitch*40+(tall?-2.2:0),CAM.z-40);
  menuCam.updateProjectionMatrix();
  // the crag keeps its place near the right edge whatever shape the window is
  const D=tall?12:8.4,spotX=((tall?.68:.79)*2-1)*hh*asp*D;
  heroSet.position.set(spotX,CAM.y-D*((tall?.58:.73)*hh+(tall?.19:.042)),CAM.z-D);
}
function menuFrame(dt){
  MENU.t+=dt;const t=MENU.t;
  if(SET.weather==='auto'||SET.time==='auto')fetchWeather(false);
  applySky();
  const w=skyWeather(),wind=w==='storm'?1:w==='rain'||w==='snow'?.5:.15;
  // the trees lean and thrash harder the worse it gets
  const gale={sunny:[1,.07],cloudy:[1.5,.11],rain:[2.6,.2],storm:[4.4,.38],snow:[1.2,.09],fog:[.6,.035]}[w]||[1,.07];
  MENU.gale=MENU.gale||gale.slice();MENU.gale[0]=lerp(MENU.gale[0],gale[0],damp(1.5,dt));MENU.gale[1]=lerp(MENU.gale[1],gale[1],damp(1.5,dt));
  windU.uPhase.value+=dt*MENU.gale[0];windU.uAmp.value=MENU.gale[1];
  frameCamera();heroIdle(t,wind);precipitation(dt,t,w);virusFrame(t);wirePulses(dt);
  clouds.forEach((c,i)=>{c.position.x+=dt*(1+wind*5)*(1+i%3*.3);if(c.position.x>460)c.position.x=-460;});
  for(const p of puffs){p.k=(p.k+dt*.12)%1;p.m.position.set(p.s.x+p.k*p.k*6*(.4+wind),p.s.y+p.k*6,p.s.z);p.m.scale.setScalar(1+p.k*4);p.m.material.opacity=.65*Math.min(1,p.k/.22)*Math.pow(1-p.k,1.3);}
  for(const b of beacons)b.m.visible=Math.sin(t*2+b.p)>.2;
  // lightning
  MENU.flash*=Math.exp(-9*dt);
  if(w==='storm'){MENU.nextBolt-=dt;if(MENU.nextBolt<=0){MENU.nextBolt=rnd(3,9);MENU.flash=1;if(SET.glitch)setTimeout(()=>{MENU.flash=.7;},120);setTimeout(()=>{if(MENU.open)sfx('boom',undefined,undefined,.25);},700);}}
  mHemi.intensity=(MENU.hemi||1.5)+(SET.glitch?MENU.flash*2.5:MENU.flash*.6);
  uiGlitch(dt);
  audioUpdate(.55);
  postMat.uniforms.time.value=t;postMat.uniforms.glitch.value=MENU.glitch;postMat.uniforms.hurt.value=0;
  postMat.uniforms.flash.value=SET.glitch?MENU.flash*.6:0;postMat.uniforms.speed.value=0;
  MENU.glitch*=Math.exp(-9*dt);
  wxLine();
  draw(menuScene,menuCam);
}

/* ---- the UI tears for a moment every so often ---- */
function uiGlitch(dt){
  if(!SET.glitch)return;
  MENU.nextGlitch-=dt;if(MENU.nextGlitch>0)return;
  MENU.nextGlitch=rnd(2.5,8);
  const all=[...document.querySelectorAll('.gl')].filter(e=>e.offsetParent||e.getClientRects().length);
  if(!all.length)return;
  const el=Math.random()<.45&&MENU.open?$('mTitle'):all[Math.floor(rnd(0,all.length))];
  el.classList.add('glitching');setTimeout(()=>el.classList.remove('glitching'),rnd(140,320));
  if(MENU.open&&Math.random()<.6)MENU.glitch=rnd(.35,.8);
}

/* ---- screens ---- */
const OPT=[
  ['Weather (menu)',()=>SET.weather,d=>{SET.weather=cycle(['auto','sunny','cloudy','rain','storm','snow','fog'],SET.weather,d);if(SET.weather==='auto'&&WX.status!=='ok')fetchWeather(true);}],
  ['Time of day (menu)',()=>SET.time,d=>{SET.time=cycle(['auto','day','dusk','night'],SET.time,d);}],
  ['Movement',()=>SET.move==='compass'?'compass (W = north)':'follows camera',d=>{SET.move=cycle(['compass','screen'],SET.move,d);}],
  ['Smart camera',()=>SMART.on?'on':'off',()=>{SMART.on=!SMART.on;SMART.manual=0;if(!SMART.on)camTilt=0;try{localStorage.setItem('ds_smartcam',SMART.on?'1':'0');}catch(e){}}],
  ['Camera view',()=>['default','high','low','vista'][camMode],d=>{camMode=(camMode+(d<0?3:1))%4;camTilt=0;}],
  ['Pixel size',()=>String(PX),d=>{PX=cycle([1,2,3,4],PX,d);SET.px=PX;resize();}],
  ['Sound',()=>SET.sound?'on':'off',()=>{SET.sound=!SET.sound;CFG.volume=SET.sound?.7:0;audioUpdate(.4);}],
  ['Glitch effects',()=>SET.glitch?'on':'off',()=>{SET.glitch=!SET.glitch;}],
  ['Fullscreen',()=>document.fullscreenElement?'on':'off',()=>{if(document.fullscreenElement)document.exitFullscreen();else goFullscreen();}]
];
const cycle=(list,v,d)=>list[(list.indexOf(v)+(d<0?list.length-1:1))%list.length];
OPT.forEach(([label,get,set])=>{
  const b=document.createElement('button');b.className='opt gl';b.innerHTML='<span></span><em></em>';b.firstChild.textContent=label;
  b.addEventListener('click',()=>{audioInit();set(1);saveSettings();sfx('ui_select');refreshOptions();});
  b.addEventListener('contextmenu',()=>{set(-1);saveSettings();refreshOptions();});
  $('setList').appendChild(b);
});
function refreshOptions(){[...$('setList').children].forEach((b,i)=>{const v=OPT[i][1]();if(b.lastChild.textContent!==v)b.lastChild.textContent=v;});}
document.addEventListener('fullscreenchange',refreshOptions);
function openSettings(){refreshOptions();$('settings').hidden=false;}
function closeSettings(){$('settings').hidden=true;if(paused)pauseInfo();}
const WXNAME={sunny:'clear skies',cloudy:'overcast',rain:'rain',storm:'thunderstorm',snow:'snow',fog:'fog'};
function wxLine(){
  const s=SET.weather!=='auto'?'weather set to '+SET.weather
    :WX.status==='ok'?'outside your window: '+WXNAME[WX.kind]
    :WX.status==='asking'?'looking outside your window...'
    :WX.status==='denied'?'location not shared, showing clear skies'
    :'could not check the weather, showing clear skies';
  if($('wxText').textContent!==s){$('wxText').textContent=s;$('setNote').textContent=s;}
  $('wxBy').hidden=!(SET.weather==='auto'&&WX.status==='ok');
}

let credT=0;
function openCredits(){
  const c=$('credits');c.hidden=false;c.classList.remove('on');void c.offsetWidth;c.classList.add('on');
  clearTimeout(credT);credT=setTimeout(closeCredits,24000);
}
function closeCredits(){clearTimeout(credT);$('credits').hidden=true;}
function showMenu(){
  setPaused(false);closeDialog();closeShop();closeSettings();
  MENU.open=true;MENU.key='';started=false;inGame=false;
  document.body.classList.add('inmenu');$('menu').hidden=false;$('bye').hidden=true;
  MENU.glitch=.9;resize();
}
function startGame(){
  MENU.open=false;document.body.classList.remove('inmenu');$('menu').hidden=true;closeSettings();closeCredits();
  started=true;inGame=true;warp(0,0,0);camYaw=camYawT=camTilt=0;P.idle=P.sit=P.inspect=0;FX.glitch=.9;resize();
  if(TOUCH.on)goFullscreen();
}
const press=(id,fn,snd='ui_select')=>$(id).addEventListener('click',()=>{audioInit();sfx(snd);$(id).blur();fn();});
press('go',startGame,'ui_start');
press('mSettings',openSettings);
press('mCredits',openCredits);
press('mQuit',()=>{inGame=false;window.close();setTimeout(()=>{$('bye').hidden=false;},150);});   // browsers only let a script close tabs it opened itself
press('byeBack',()=>{$('bye').hidden=true;});
press('setBack',closeSettings);
press('credBack',closeCredits);
press('pMenu',showMenu);
press('pSettings',openSettings);
document.querySelectorAll('#mNav button').forEach(b=>b.addEventListener('pointerenter',()=>sfx('ui_move')));
/* keyboard: arrows move between buttons, Escape backs out */
addEventListener('keydown',e=>{
  if(e.code==='Escape'){
    if(!$('credits').hidden)closeCredits();else if(!$('bye').hidden)$('bye').hidden=true;else if(!$('settings').hidden)closeSettings();else return;
    pressed.Escape=false;e.stopImmediatePropagation();return;
  }
  const step_=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0;
  if(!step_||!(MENU.open||paused))return;
  const box=!$('settings').hidden?'#settings':MENU.open?'#mNav':'#pause';
  const b=[...document.querySelectorAll(box+' button')],i=b.indexOf(document.activeElement);
  b[(i<0?(step_>0?0:b.length-1):(i+step_+b.length)%b.length)].focus();sfx('ui_move');
},true);
refreshOptions();
document.body.classList.add('inmenu');
resize();
requestAnimationFrame(frame);   // start the loop only once everything it touches exists
