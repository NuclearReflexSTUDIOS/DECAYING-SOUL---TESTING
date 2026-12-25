'use strict';
/* ============ MODELS: enemy and boss bodies, welded from simple shapes ============
   Each moving part is merged into one mesh per material, plus a pale outline,
   so a detailed enemy costs only a few draw calls. */
const _mm=new THREE.Matrix4(),_mq=new THREE.Quaternion(),_me=new THREE.Euler(),_mv=new THREE.Vector3(),_ms=new THREE.Vector3();
function weld(list,grow=1){
  const pos=[],nor=[],uv=[];
  for(const [geo,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1] of list){
    const g=geo.index?geo.toNonIndexed():geo.clone();
    _mm.compose(_mv.set(x,y,z),_mq.setFromEuler(_me.set(rx,ry,rz)),_ms.set(sx*grow,sy*grow,sz*grow));g.applyMatrix4(_mm);
    for(const v of g.attributes.position.array)pos.push(v);
    for(const v of g.attributes.normal.array)nor.push(v);
    for(const v of g.attributes.uv.array)uv.push(v);
    g.dispose();
  }
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  out.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return out;
}
const G={
  box:(w,h,d)=>new THREE.BoxGeometry(w,h,d),
  cone:(r,h,n=5)=>new THREE.ConeGeometry(r,h,n),
  cyl:(a,b,h,n=6)=>new THREE.CylinderGeometry(a,b,h,n),
  ball:(r,d=0)=>new THREE.IcosahedronGeometry(r,d),
  gem:r=>new THREE.OctahedronGeometry(r),
  torus:(r,t,n=14,arc=TAU)=>new THREE.TorusGeometry(r,t,4,n,arc)
};
/* a part: a pivot at (x,y,z) holding welded meshes. layers is [[material, list, outlineGrow?]] */
function part(parent,x,y,z,layers){
  const p=new THREE.Group();p.position.set(x,y,z);parent.add(p);
  for(const [material,list,outline] of layers){
    const m=new THREE.Mesh(weld(list),material);m.castShadow=!material.isMeshBasicMaterial;m.receiveShadow=true;p.add(m);
    if(outline){const o=new THREE.Mesh(weld(list,outline),OUTLINE);p.add(o);}
  }
  return p;
}
const OUTLINE=glow(0x9aa0ac,{side:THREE.BackSide});

/* ---- the runt: hunched, long clawed arms, horned skull ---- */
function modelSinner(g,skin,bone,dark,white){
  const hips=part(g,0,.72,0,[[skin,[[G.box(.42,.28,.34),0,0,0]],1.14]]);
  const torso=part(hips,0,.1,0,[[skin,[[G.cyl(.4,.22,.66),0,.3,.08,.5],[G.ball(.34),0,.5,.16,0,0,0,1.25,.9,1]],1.1],
    [bone,[[G.cone(.08,.36,4),0,.72,-.1,-.7],[G.cone(.07,.3,4),0,.52,-.2,-1],[G.cone(.06,.26,4),0,.32,-.2,-1.3]]]]);
  const head=part(torso,0,.62,.42,[[bone,[[G.ball(.27),0,.02,0,0,0,0,1,.9,1.05],[G.box(.24,.12,.22),0,-.2,.1,.25]],1.1],
    [dark,[[G.box(.11,.1,.06),-.1,.04,.25,0,0,-.4],[G.box(.11,.1,.06),.1,.04,.25,0,0,.4],[G.box(.2,.03,.04),0,-.14,.22]]],
    [white,[[G.box(.05,.04,.02),-.1,.04,.29],[G.box(.05,.04,.02),.1,.04,.29]]],
    [bone,[[G.cone(.07,.55,4),-.24,.3,-.08,-.5,0,.6],[G.cone(.07,.55,4),.24,.3,-.08,-.5,0,-.6]]]]);
  const arms=[-1,1].map(s=>part(torso,s*.42,.48,.1,[[skin,[[G.box(.13,.6,.13),s*.06,-.26,0,0,0,s*.2],[G.box(.11,.55,.11),s*.1,-.72,.18,-.5]],1.18],
    [bone,[[G.cone(.035,.42,3),s*.02,-1.08,.38,2.4],[G.cone(.035,.46,3),s*.1,-1.1,.4,2.4],[G.cone(.035,.42,3),s*.18,-1.08,.38,2.4]]]]));
  const legs=[-1,1].map(s=>part(g,s*.2,.72,0,[[skin,[[G.box(.16,.42,.18),0,-.14,.13,-.75],[G.box(.11,.46,.12),0,-.46,.1,.7]],1.18],[bone,[[G.box(.2,.09,.32),0,-.67,.04]]]]));
  return(e,t,run)=>{
    const s=Math.sin(t*14+e.seed)*run,w=e.wind>0?1:0;
    legs[0].rotation.x=s*.8;legs[1].rotation.x=-s*.8;
    arms[0].rotation.x=-s*.7-w*2.2-e.swing*1.2;arms[1].rotation.x=s*.7-w*2.2-e.swing*1.2;
    torso.rotation.x=run*.3-w*.35+e.swing*.5+Math.sin(t*3+e.seed)*.04;
    head.rotation.z=Math.sin(t*2.3+e.seed)*.18;head.rotation.x=w*-.3;
  };
}
/* ---- the ranger: tall, coated, masked, long rifle ---- */
function modelGuard(g,skin,bone,dark,white){
  const coat=mat(0x1b2a58,TEX.concrete),steel=mat(0x3a3f4a,TEX.rock),lens=glow(0x3f7bff);
  const body_=part(g,0,0,0,[[coat,[[G.cyl(.27,.55,1,7),0,.82,0]],1.08]]);
  const torso=part(body_,0,1.28,0,[[skin,[[G.cyl(.4,.26,.68,6),0,.34,0]],1.1],
    [coat,[[G.box(.46,.3,.5),-.5,.62,0,0,0,.3],[G.box(.46,.3,.5),.5,.62,0,0,0,-.3],[G.box(.5,.34,.1),0,.82,-.24,-.2]]],
    [bone,[[G.box(.07,.5,.05),0,.35,.34],[G.box(.3,.06,.05),0,.46,.35],[G.box(.24,.05,.05),0,.3,.33]]]]);
  const head=part(torso,0,.94,0,[[dark,[[G.ball(.23),0,0,0,0,0,0,.95,1.1,1]],1.1],
    [bone,[[G.box(.34,.36,.08),0,-.02,.19,-.06],[G.cone(.3,.3,8),0,.28,0],[G.cyl(.48,.48,.04,10),0,.16,0]]],
    [lens,[[G.box(.26,.06,.03),0,.05,.24],[G.box(.05,.16,.03),0,-.04,.24]]]]);
  const gun=part(torso,.42,.3,.2,[[skin,[[G.box(.14,.55,.14),.04,.08,-.14,.9]],1.15],
    [steel,[[G.box(.16,.2,.9),0,0,.3],[G.cyl(.055,.055,1.1),0,.04,1.2,Math.PI/2],[G.box(.1,.34,.16),0,-.22,.3,.2]]],
    [lens,[[G.box(.07,.07,.3),0,.16,.4],[G.ball(.07),0,.04,1.78]]]]);
  const off=part(torso,-.46,.52,0,[[skin,[[G.box(.13,.55,.13),.08,-.2,.2,-.8,0,.3],[G.box(.11,.5,.11),.32,-.34,.55,-1.4,0,.5]],1.18]]);
  const legs=[-1,1].map(s=>part(g,s*.17,.62,0,[[dark,[[G.box(.14,.56,.16),0,-.27,0]],1.2],[bone,[[G.box(.19,.1,.34),0,-.57,.07]]]]));
  return(e,t,run)=>{
    const s=Math.sin(t*11+e.seed)*run;
    legs[0].rotation.x=s*.7;legs[1].rotation.x=-s*.7;
    body_.position.y=Math.abs(s)*.07;torso.rotation.x=run*.1-e.swing*.25;head.rotation.y=Math.sin(t*1.3+e.seed)*.25*(1-run);
    gun.position.z=.2-e.swing*.3;off.visible=true;
  };
}
/* ---- the dreadnaught: slab chest, piston fists, furnace stacks ---- */
function modelBorg(g,skin,bone,dark,white){
  const steel=mat(0x2e3138,TEX.rock),rust=mat(0x6a3b2a,TEX.brick),hot=glow(0xff3a2a);
  const torso=part(g,0,1.45,0,[[skin,[[G.box(1.9,1.25,1.15),0,.72,0,.12],[G.box(1.1,.55,.8),0,-.06,0]],1.07],
    [steel,[[G.box(2.1,.3,1.3),0,1.42,-.05,.12],[G.box(.5,.9,.12),-.55,.75,.66,.12],[G.box(.5,.9,.12),.55,.75,.66,.12],[G.cyl(.18,.22,1.3),-.6,1.8,-.55,-.2],[G.cyl(.18,.22,1.05),.55,1.65,-.55,-.25,0,-.15]]],
    [hot,[[G.box(.3,.5,.08),0,.72,.68,.12],[G.cyl(.14,.14,.06),-.7,2.45,-.69,-.2],[G.cyl(.14,.14,.06),.62,2.16,-.68,-.25]]],
    [bone,[[G.cone(.14,.7,4),-1.0,1.75,.1,0,0,.6],[G.cone(.14,.7,4),1.0,1.75,.1,0,0,-.6]]]]);
  const head=part(torso,0,1.38,.6,[[bone,[[G.box(.56,.46,.46),0,0,0],[G.box(.42,.16,.3),0,-.3,.1,.2]],1.09],
    [dark,[[G.box(.5,.13,.04),0,.04,.24]]],[hot,[[G.box(.12,.08,.03),-.14,.04,.27],[G.box(.12,.08,.03),.14,.04,.27]]]]);
  const arms=[-1,1].map(s=>part(torso,s*1.18,1.05,0,[[steel,[[G.ball(.46),0,0,0],[G.cyl(.2,.2,.9),s*.18,-.55,0,0,0,s*.3]],1.08],
    [skin,[[G.box(.72,1,.72),s*.34,-1.3,.12]],1.08],
    [rust,[[G.box(.86,.55,.86),s*.34,-1.92,.16],[G.box(.2,.2,.2),s*.14,-2.22,.45],[G.box(.2,.2,.2),s*.54,-2.22,.45]]]]));
  const legs=[-1,1].map(s=>part(g,s*.55,1.3,0,[[steel,[[G.box(.5,.75,.55),0,-.3,0,-.2],[G.cyl(.13,.13,.8),0,-.75,.16,.3]],1.1],[skin,[[G.box(.7,.42,.95),0,-1.08,.14]],1.08]]));
  return(e,t,run)=>{
    const s=Math.sin(t*6+e.seed)*run,w=e.wind>0?1:0;
    legs[0].rotation.x=s*.5;legs[1].rotation.x=-s*.5;
    arms[0].rotation.x=s*.4-w*2.4-e.swing*.9;arms[1].rotation.x=-s*.4-w*2.4-e.swing*.9;
    torso.rotation.x=-w*.3+e.swing*.45+(e.charging?.45:0);torso.position.y=1.45+Math.abs(s)*.1;
    head.rotation.y=Math.sin(t+e.seed)*.2;
  };
}
/* ---- the watcher: an eye in spinning rings, with blade wings ---- */
function modelAngel(g,skin,bone,dark,white){
  const core=part(g,0,1.1,0,[[glow(0xf4f4ff),[[G.ball(.55,1),0,0,0]],1.14],[dark,[[G.ball(.24),0,0,.42,0,0,0,1,1,.6]]],[glow(0xff2a5f),[[G.ball(.09),0,0,.57]]]]);
  const wings=[-1,1].map(s=>part(g,s*.6,1.2,-.25,[[bone,[0,1,2].map(i=>[G.cone(.13,1.7-i*.3,3),s*(.62-i*.08),.5-i*.45,0,0,0,-s*(.75+i*.5),1,1,.35])]]));
  const rings=[1.1,1.45,1.8].map((r,i)=>{
    const list=[[G.torus(r,.07,22),0,0,0]],eyes=[];
    for(let k=0;k<6;k++){const a=k*TAU/6;eyes.push([G.box(.2,.12,.14),Math.cos(a)*r,Math.sin(a)*r,0,0,0,a]);}
    return part(g,0,1.1,0,[[skin,list],[white,eyes]]);
  });
  return(e,t)=>{
    rings.forEach((r,i)=>{r.rotation.x=t*(.7+i*.4)+e.seed;r.rotation.y=t*(1.1-i*.3)+i;});
    wings.forEach((w,i)=>{w.rotation.y=(i?1:-1)*(Math.sin(t*3+e.seed)*.35+(e.wind>0?.7:0));});
    core.scale.setScalar(1+(e.wind>0?Math.sin(t*30)*.12:0));
  };
}
/* ---- the practice dummy: a post, straw sack and painted target ---- */
function modelDummy(g,skin){
  const wood=mat(0x7a5a38,TEX.wood),sack=mat(0xbfae82,TEX.ground),paint=glow(0xc0182f),pale=glow(0xf0ead8);
  const top=part(g,0,0,0,[[wood,[[G.cyl(.14,.18,1.9),0,.95,0],[G.box(1.6,.17,.17),0,1.4,0],[G.box(1,.14,.3),0,.07,0],[G.box(.3,.14,1),0,.07,0]]],
    [sack,[[G.cyl(.42,.34,.9,8),0,1.12,0],[G.ball(.3),0,1.9,0,0,0,0,1,1.1,1]]],
    [pale,[[G.cyl(.27,.27,.04,12),0,1.12,.4,Math.PI/2]]],[paint,[[G.torus(.2,.035,14),0,1.12,.43],[G.cyl(.07,.07,.05,8),0,1.12,.43,Math.PI/2],[G.box(.14,.035,.03),-.11,1.94,.29,0,0,.7],[G.box(.14,.035,.03),-.11,1.94,.29,0,0,-.7],[G.box(.14,.035,.03),.11,1.94,.29,0,0,.7],[G.box(.14,.035,.03),.11,1.94,.29,0,0,-.7]]]]);
  return e=>{top.rotation.x=-e.wob*.25*Math.sin(e.wob*14);};
}
const MODELS={sinner:modelSinner,guard:modelGuard,borg:modelBorg,angel:modelAngel,dummy:modelDummy};
