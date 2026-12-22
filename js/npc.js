'use strict';
/* ============ NPCs: dialogue and one small quest ============ */
const Q={state:0,kills:0,need:5};   // 0 not taken, 1 active, 2 ready to hand in, 3 done
const NPCS=[];
function addNpc(name,x,z,skin,prop,talk){
  const g=new THREE.Group();g.position.set(x,terrainH(x,z),z);scene.add(g);
  mesh(new THREE.CapsuleGeometry(.6,.8,3,10),mat(0xffffff,skin,{emissive:0x111111}),0,1,0,g);
  for(const s of [-1,1])mesh(boxGeo(.14,.14,.08),glow(0x0a0c10),s*.2,1.5,.58,g);
  prop(g);
  const mark=mesh(new THREE.OctahedronGeometry(.3),glow(0xffd23f),0,3,0,g);
  ghostBox(x,z,1,1,2);
  const ec=document.createElement('canvas');ec.width=ec.height=32;const eg=ec.getContext('2d');
  eg.fillStyle='#000';eg.fillRect(0,0,32,32);eg.strokeStyle='#2bff88';eg.lineWidth=3;eg.strokeRect(2,2,28,28);eg.fillStyle='#fff';eg.font='bold 22px monospace';eg.textAlign='center';eg.textBaseline='middle';eg.fillText('E',16,17);
  const et=new THREE.CanvasTexture(ec);et.magFilter=THREE.NearestFilter;
  const key=new THREE.Sprite(new THREE.SpriteMaterial({map:et,depthTest:false}));key.position.set(0,4.4,0);key.scale.set(1.1,1.1,1);key.visible=false;g.add(key);
  NPCS.push({name,g,mark,key,talk,x,z});
}
const END=[['Bye.',null]];
addNpc('NPC ONE - OLD MAN',-8,-46,SKIN.npcA,g=>{
  const c=mesh(new THREE.CylinderGeometry(.55,.55,.14,12),mat(0xf4f4f4),0,2.35,-.1,g);c.rotation.x=Math.PI/2;
  mesh(boxGeo(.06,.4,.04),glow(0x111111),0,.16,.1,mesh(boxGeo(.01,.01,.01),glow(0x111111),0,2.35,0,g));
  mesh(new THREE.TorusGeometry(.56,.07,4,14),mat(0xc0182f),0,2.35,-.1,g);
},()=>{
  if(Q.state===0)return{text:'This is test dialogue. This is a test quest.',opts:[['Accept quest.',()=>{Q.state=1;Q.kills=0;sfx('key_pick');hud();return{text:'This is test dialogue. Quest accepted.',opts:END};}],['No.',null]]};
  if(Q.state===1)return{text:'This is test dialogue. Quest in progress: '+Q.kills+' of '+Q.need+'.',opts:END};
  if(Q.state===2){Q.state=3;P.maxHp=150;P.hp=150;sfx('heal');hud();return{text:'This is test dialogue. Quest complete. Max health is now 150.',opts:END};}
  return{text:'This is test dialogue.',opts:END};
});
const testTalk=()=>({text:'This is test dialogue.',opts:[['Test option one.',()=>({text:'This is test reply one.',opts:END})],['Test option two.',()=>({text:'This is test reply two.',opts:END})],['Bye.',null]]});
addNpc('NPC TWO - MERCHANT',19,-57.8,SKIN.npcB,g=>{
  mesh(boxGeo(1,.4,.8),mat(0xc9c4b0),0,2.3,0,g);for(let i=0;i<4;i++)mesh(boxGeo(.1,.1,.05),glow(i%2?0x2bff88:0xff2a5f),-.3+i*.2,2.3,.41,g);
  mesh(boxGeo(.06,.8,.06),mat(0x222222),.4,2.8,-.2,g);
},()=>({text:'This is test dialogue. Want to buy something?',opts:[['Show me your stock.',()=>{openShop();return null;}],['Bye.',null]]}));
/* the weapons for sale hang on the shop wall */
[[4,-3.2],[5,0],[6,3.2]].forEach(([i,dx])=>{const m=M[WEP[i].id].clone();m.visible=true;m.position.set(19+dx-(i<6?.7:0),3.5,-60.1);m.rotation.set(0,Math.PI/2,0);if(i===6)m.scale.setScalar(2);scene.add(m);});
addNpc('NPC THREE - COURIER',3,-62,SKIN.npcC,g=>{
  const e=mesh(boxGeo(1,.65,.12),mat(0xfaf6e0),0,2.25,0,g);for(const s of [-1,1]){const l=mesh(boxGeo(.62,.05,.02),glow(0x555555),s*.24,.1,.07,e);l.rotation.z=s*.5;}
},testTalk);

const D={open:false,full:'',shown:0,opts:[],npc:null};
function openDialog(npc){D.npc=npc;D.open=true;$('dlg').hidden=false;$('dlgName').textContent=npc.name;sfx('ui_select');setNode(npc.talk());}
function setNode(n){
  D.full=n.text;D.shown=0;D.opts=n.opts;$('dlgText').textContent='';
  const box=$('dlgOpts');box.textContent='';
  n.opts.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=(i+1)+'.  '+label;b.onclick=()=>choose(i);box.appendChild(b);});
}
function choose(i){
  const o=D.opts[i];if(!o)return;sfx('ui_select');
  const next=o[1]&&o[1]();if(next)setNode(next);else closeDialog();
}
function closeDialog(){D.open=false;$('dlg').hidden=true;}
function questKill(){
  if(Q.state!==1)return;Q.kills++;if(Q.kills>=Q.need){Q.state=2;sfx('key_reveal');}hud();
}
function updateNpcs(dt,t){
  let near=null,nd=4;
  for(const n of NPCS){
    const d=Math.hypot(P.pos.x-n.x,P.pos.z-n.z);
    if(d<nd){nd=d;near=n;}
    const want=d<12?Math.atan2(P.pos.x-n.x,P.pos.z-n.z):Math.sin(t*.5+n.x)*.5;
    let da=want-n.g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));n.g.rotation.y+=da*damp(6,dt);
    n.g.children[0].position.y=1+Math.sin(t*2+n.x)*.06;
    n.mark.position.y=3.6+Math.sin(t*4)*.2;n.mark.rotation.y=t*3;
    n.mark.visible=n===NPCS[0]&&Q.state!==3;
    n.key.visible=false;
    n.mark.visible=n.mark.visible||n===NPCS[1];
    n.mark.material.color.set(n===NPCS[1]?0x27d8ff:Q.state===2?0x2bff88:0xffd23f);
  }
  SHOP.near=near;
  if(SHOP.open){updateShop();return;}
  if(D.open){
    P.lock=Math.max(P.lock,.1);
    if(D.shown<D.full.length){const prev=Math.floor(D.shown);D.shown=Math.min(D.full.length,D.shown+dt*55);$('dlgText').textContent=D.full.slice(0,Math.floor(D.shown));if(Math.floor(D.shown/3)!==Math.floor(prev/3))sfx('talk');}
    for(let i=0;i<3;i++)if(pressed['Digit'+(i+1)]){choose(i);delete pressed['Digit'+(i+1)];}
    if(pressed.KeyE){if(D.shown<D.full.length){D.shown=D.full.length;$('dlgText').textContent=D.full;}else closeDialog();}
    if(pressed.Escape||D.npc&&Math.hypot(P.pos.x-D.npc.x,P.pos.z-D.npc.z)>7)closeDialog();
  }else if(near){
    near.key.visible=true;
    if(pressed.KeyE&&P.grounded){P.vel.set(0,0,0);openDialog(near);}
  }
}

/* ---- the shop ---- */
const SHOP={open:false,near:null};
const ITEMS=[4,5,6].map(i=>({name:WEP[i].name,info:WEP[i].info,price:WEP[i].price,owned:()=>W.own.includes(i),buy:()=>giveWeapon(i)})).concat([
  {name:'REPAIR KIT',info:'restore all health',price:25,owned:()=>false,can:()=>P.hp<P.maxHp,buy:()=>{P.hp=P.maxHp;sfx('heal');}},
  {name:'MEMORY STICK',info:'+25 max health (twice)',price:90,owned:()=>P.hpUps>=2,buy:()=>{P.hpUps++;P.maxHp+=25;P.hp+=25;sfx('heal');}}
]);
function shopList(){
  $('shopBytes').textContent=P.bytes+' bytes';
  const box=$('shopItems');box.textContent='';
  ITEMS.forEach((it,i)=>{
    const b=document.createElement('button'),have=it.owned(),can=!have&&P.bytes>=it.price&&(!it.can||it.can());
    b.innerHTML='<b>'+(i+1)+'. '+it.name+'</b><span>'+(have?'OWNED':it.price+' B')+'</span><small>'+it.info+'</small>';
    b.disabled=!can;b.onclick=()=>buy(i);box.appendChild(b);
  });
}
function buy(i){
  const it=ITEMS[i];if(!it||it.owned()||P.bytes<it.price||it.can&&!it.can())return sfx('ui_move');
  P.bytes-=it.price;it.buy();sfx('key_pick');sfx('coin');shopList();hud();
}
function openShop(){SHOP.open=true;$('shop').hidden=false;$('shop').dataset.at=P.bytes;shopList();}
function closeShop(){SHOP.open=false;$('shop').hidden=true;}
function updateShop(){
  P.lock=Math.max(P.lock,.1);
  if(+$('shop').dataset.at!==P.bytes){$('shop').dataset.at=P.bytes;shopList();}   // bytes still flying in
  for(let i=0;i<ITEMS.length;i++)if(pressed['Digit'+(i+1)]){buy(i);delete pressed['Digit'+(i+1)];}
  const m=NPCS[1];
  if(pressed.KeyE||pressed.Escape||P.dead||Math.hypot(P.pos.x-m.x,P.pos.z-m.z)>7){closeShop();delete pressed.KeyE;}
}
$('shopClose').addEventListener('click',()=>{closeShop();sfx('ui_select');});
