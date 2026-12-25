'use strict';
/* ============ RENDER: low-res PS1 pipeline, coded textures, materials ============ */
THREE.ColorManagement.enabled=false;
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.BasicShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x1a222c);
scene.fog=new THREE.Fog(0x1a222c,45,110);
const camera=new THREE.PerspectiveCamera(42,1,.5,600);

const hemi=new THREE.HemisphereLight(0xbcd4ff,0x2a2420,1.9);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,2.1);
sun.castShadow=true;sun.shadow.mapSize.setScalar(TOUCH.on?512:1024);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:140});
sun.shadow.bias=-.002;
scene.add(sun,sun.target);

let PX=SET.px||(TOUCH.on?2:3); // pixel size of the PS1 look
let rt=null;
const post={scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1)};
const postMat=new THREE.ShaderMaterial({
  uniforms:{map:{value:null},res:{value:new THREE.Vector2()},time:{value:0},glitch:{value:0},hurt:{value:0},flash:{value:0},speed:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  uniform sampler2D map;uniform vec2 res;uniform float time,glitch,hurt,flash,speed;varying vec2 v;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float bayer(vec2 p){
    int x=int(mod(p.x,4.)),y=int(mod(p.y,4.));int i=x+y*4;
    float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    return m[i]/16.-.5;
  }
  void main(){
    vec2 uv=v;
    float row=floor(uv.y*48.);
    float g=step(1.-glitch*.35,h(vec2(row,floor(time*18.))));
    uv.x+=g*(h(vec2(row,time))-.5)*.09*glitch;
    float ab=(glitch*.008+hurt*.01);
    vec3 c=vec3(texture2D(map,uv+vec2(ab,0.)).r,texture2D(map,uv).g,texture2D(map,uv-vec2(ab,0.)).b);
    c+=bayer(floor(v*res))/26.;
    c=floor(c*26.+.5)/26.;
    c=mix(c,c*vec3(1.25,.55,.6),hurt*.6);
    c*=1.-.05*step(.5,fract(v.y*res.y*.5));
    vec2 q=v-.5;float ang=atan(q.y,q.x),rad=length(q);
    float streak=step(.93,h(vec2(floor(ang*60.),floor(time*30.))))*smoothstep(.34,.7,rad)*speed;
    c+=streak*.35+flash*.22;
    gl_FragColor=vec4(c,1.);
  }`,
  depthTest:false,depthWrite:false
});
post.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMat));

function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);
  if(rt)rt.dispose();
  const px=typeof MENU!=='undefined'&&MENU.open?Math.min(PX,2):PX;   // the menu view is finer, so far-off things survive
  rt=new THREE.WebGLRenderTarget(Math.max(2,Math.floor(w/px)),Math.max(2,Math.floor(h/px)),{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  postMat.uniforms.map.value=rt.texture;postMat.uniforms.res.value.set(rt.width,rt.height);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
addEventListener('resize',()=>resize());resize();
function draw(s=scene,c=camera){renderer.setRenderTarget(rt);renderer.render(s,c);renderer.setRenderTarget(null);renderer.render(post.scene,post.cam);}

/* ---- coded textures (64px canvases, sampled nearest) ---- */
function tex(size,fn,rep=true){
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');fn(g,size);
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;
  if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  return t;
}
function speckle(g,s,base,amp,n){
  g.fillStyle=`rgb(${base},${base},${base})`;g.fillRect(0,0,s,s);
  for(let i=0;i<n;i++){const v=base+Math.floor(srnd(-amp,amp));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.floor(srnd(0,s)),Math.floor(srnd(0,s)),1+Math.floor(srnd(0,3)),1+Math.floor(srnd(0,3)));}
}
const TEX={
  ground:tex(64,(g,s)=>speckle(g,s,216,38,1100)),
  concrete:tex(64,(g,s)=>{speckle(g,s,200,30,700);g.fillStyle='#777';g.fillRect(0,0,s,2);g.fillRect(0,0,2,s);
    g.strokeStyle='#888';g.beginPath();g.moveTo(10,40);g.lineTo(22,46);g.lineTo(28,60);g.stroke();}),
  brick:tex(64,(g,s)=>{speckle(g,s,200,30,600);g.fillStyle='#6a6a6a';for(let y=0;y<s;y+=16){g.fillRect(0,y,s,2);for(let x=(y/16%2)*16;x<s;x+=32)g.fillRect(x,y,2,16);}}),
  wood:tex(64,(g,s)=>{speckle(g,s,190,20,300);for(let x=0;x<s;x+=10){g.fillStyle='#666';g.fillRect(x,0,1,s);}}),
  rock:tex(64,(g,s)=>{speckle(g,s,180,60,900);}),
  /* enemy skin: ZENYTH / Klubnika style, black with a smeared white vine pattern */
  vine:tex(128,(g,s)=>{g.fillStyle='#141416';g.fillRect(0,0,s,s);g.strokeStyle='#dcdcd4';
    for(let i=0;i<26;i++){let x=srnd(0,s),y=srnd(20,s-20),a=srnd(0,TAU);g.lineWidth=srnd(.8,2.4);g.beginPath();g.moveTo(x,y);
      for(let k=0;k<6;k++){a+=srnd(-1,1);x+=Math.cos(a)*7;y+=Math.sin(a)*7;g.lineTo(x,y);if(srnd()<.6){g.moveTo(x,y);g.lineTo(x+srnd(-6,6),y+srnd(-6,6));g.moveTo(x,y);}}g.stroke();}
    for(let i=0;i<30;i++){g.fillStyle='#141416';g.fillRect(srnd(0,s),srnd(0,s),srnd(3,14),2);}}),
};
/* reel / webcore skin: collage of old-desktop objects */
function iconSkin(base,seedOffset){
  _seed=4000+seedOffset;
  return tex(128,(g,s)=>{
    g.fillStyle=base;g.fillRect(0,0,s,s);
    const cols=['#f2f2f2','#c3c3c3','#1c2bd6','#18b45a','#e8e26a','#38d6e0','#8a8f99'];
    for(let i=0;i<130;i++){
      const x=srnd(-6,s),y=srnd(-6,s),w=srnd(8,20),k=Math.floor(srnd(0,6)),c=cols[Math.floor(srnd(0,cols.length))];
      g.fillStyle='#10131a';g.fillRect(x-1,y-1,w+2,w*.8+2);g.fillStyle=c;g.fillRect(x,y,w,w*.8);
      if(k===0){g.fillStyle='#000b80';g.fillRect(x,y,w,3);g.fillStyle='#fff';g.fillRect(x+w-3,y,2,2);}
      else if(k===1){g.strokeStyle='#222';g.beginPath();g.moveTo(x,y);g.lineTo(x+w/2,y+w*.4);g.lineTo(x+w,y);g.stroke();}
      else if(k===2){g.fillStyle='#fff';g.beginPath();g.arc(x+w/2,y+w*.4,w*.35,0,TAU);g.fill();g.strokeStyle='#c0182f';g.lineWidth=2;g.stroke();g.strokeStyle='#111';g.lineWidth=1;g.beginPath();g.moveTo(x+w/2,y+w*.15);g.lineTo(x+w/2,y+w*.4);g.lineTo(x+w*.72,y+w*.45);g.stroke();}
      else if(k===3){g.fillStyle='#0a7';g.fillRect(x+2,y+2,w-4,w*.8-4);g.fillStyle='#cfe';g.fillRect(x+4,y+4,w*.4,2);}
      else if(k===4){g.fillStyle='#222';for(let r=3;r<w*.7;r+=3)g.fillRect(x+2,y+r,w-4,1);}
    }
  });
}
const SKIN={player:iconSkin('#2638c9',0),npcA:iconSkin('#147a55',1),npcB:iconSkin('#8a8f99',2),npcC:iconSkin('#b8a52e',3)};

const MATS={};
function mat(color,map,extra){
  const key=color+'|'+(map?map.uuid:'')+'|'+JSON.stringify(extra||0);
  return MATS[key]||(MATS[key]=new THREE.MeshLambertMaterial(Object.assign({color,map:map||null,flatShading:true},extra||{})));
}
const glow=(color,extra)=>new THREE.MeshBasicMaterial(Object.assign({color},extra||{}));
function mesh(geo,material,x=0,y=0,z=0,parent=scene){
  const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=!material.isMeshBasicMaterial;m.receiveShadow=true;parent.add(m);return m;
}
const boxGeo=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
/* box whose texture repeats by real size instead of stretching */
function tiledBox(w,h,d,unit=4){
  const g=boxGeo(w,h,d),uv=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*dims[f][0]/unit,uv.getY(k)*dims[f][1]/unit);}
  return g;
}
