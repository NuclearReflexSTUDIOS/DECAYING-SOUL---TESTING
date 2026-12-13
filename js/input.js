'use strict';
/* ================= INPUT ================= */
const ACTIONS=[['up','Move up'],['down','Move down'],['left','Move left'],['right','Move right'],['fire','Fire'],['boost','Dash'],
  ['pickup','Pick up'],['drop','Drop weapon'],['swap','Swap weapon'],['slot1','Slot 1'],['slot2','Slot 2'],['restart','Restart'],['panel','Config panel']];
const DEFB={up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],
  fire:['Mouse0','Space'],boost:['Mouse2','ShiftLeft'],pickup:['KeyE',''],drop:['KeyG',''],swap:['KeyQ',''],
  slot1:['Digit1',''],slot2:['Digit2',''],restart:['KeyR',''],panel:['KeyH','']};
let binds=JSON.parse(JSON.stringify(DEFB));
try{const s=JSON.parse(localStorage.getItem(KEY_KEY)||'null');if(s)for(const a in DEFB)if(Array.isArray(s[a])&&s[a].length===2)binds[a]=s[a].map(String);}catch(e){}
function saveBinds(){try{localStorage.setItem(KEY_KEY,JSON.stringify(binds));}catch(e){}}
const down={};
const mouse={x:W/2,y:H/2};
function keyName(c){if(!c)return '—';if(c.startsWith('Mouse'))return ['LMB','MMB','RMB'][+c.slice(5)]||'M'+c.slice(5);
  if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);
  return ({Space:'SPACE',ShiftLeft:'L-SHIFT',ShiftRight:'R-SHIFT',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ControlLeft:'L-CTRL',Tab:'TAB'})[c]||c.toUpperCase();}
const kn=a=>keyName(binds[a][0]||binds[a][1]);
const pressed=a=>binds[a].some(k=>k&&down[k]);
let capture=null;
function tryAssign(a,slot,code){
  for(const o in binds)binds[o]=binds[o].map(k=>(k===code&&!(o===a&&binds[o].indexOf(k)===slot))?'':k);
  binds[a][slot]=code;saveBinds();refreshBinds();
}
function isUI(t){return t&&(t.tagName==='INPUT'||t.tagName==='SELECT');}
addEventListener('keydown',e=>{
  audioInit();
  
  if(capture){e.preventDefault();if(e.code!=='Escape')tryAssign(capture.a,capture.s,e.code);capture=null;refreshBinds();return;}
  if(isUI(e.target))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();
  down[e.code]=true;if(!e.repeat)trigger(e.code);
});
addEventListener('keyup',e=>{down[e.code]=false;});
addEventListener('blur',()=>{for(const k in down)down[k]=false;});
addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;
  if(scene==='menu'){const i=hitRect(menuRects());if(i>=0)msel=i;}
  else if(scene==='play'&&P.dead&&deathClock>1.9){const i=hitRect(deadRects());if(i>=0)dsel=i;}});
cv.addEventListener('mousedown',e=>{e.preventDefault();audioInit();
  if(scene==='menu'){const i=hitRect(menuRects());if(i>=0){msel=i;menuItems()[i].fn();}return;}
  if(scene==='play'&&P.dead){if(deathClock>1.9){const i=hitRect(deadRects());if(i>=0){dsel=i;deadAct(i);}}return;}
  if(scene!=='play')return;
const c='Mouse'+e.button;down[c]=true;trigger(c);});
addEventListener('mousedown',e=>{if(capture&&e.target!==cv){return;}if(capture){e.preventDefault();tryAssign(capture.a,capture.s,'Mouse'+e.button);capture=null;refreshBinds();}},true);
addEventListener('mouseup',e=>{down['Mouse'+e.button]=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();swapWeapon();},{passive:false});
function trigger(code){
  const has=a=>binds[a].includes(code);
  if(has('panel'))togglePanel();
  if(scene==='menu'){menuKey(code);return;}
  if(scene!=='play')return;
  if(P.dead){if(deathClock>1.9)deadKey(code);return;}
  if(code==='Escape'){scene='menu';msel=0;return;}
  if(has('pickup'))doPickup();
  if(has('drop'))doDrop();
  if(has('swap'))swapWeapon();
  if(has('slot1'))selectSlot(0);
  if(has('slot2'))selectSlot(1);
  if(has('restart'))loadLevel(curName,false);
}
