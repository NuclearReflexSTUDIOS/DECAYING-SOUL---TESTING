'use strict';
/* ================= LOOP ================= */
let last=performance.now();
function frame(ts){
  const dt=clamp((ts-last)/1000,0,.05);last=ts;
  try{step(dt);render();}catch(err){console.error(err);}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__t={stats,respawn,get scene(){return scene;},set scene(v){scene=v;},get deathClock(){return deathClock;},P,G,CFG,step,render,loadLevel,shoot,tryAssign,pressed,spawnItem,
  get inv(){return inv;},set inv(v){inv=v;},get act(){return act;},set act(v){act=v;},get enemies(){return enemies;},get bullets(){return bullets;},
  get tracers(){return tracers;},get items(){return items;},get L(){return L;},get binds(){return binds;},get cam(){return cam;},get M(){return M;},
  get keys(){return keys;},get decals(){return decals;},get gibs(){return gibs;},get parts(){return parts;},doPickup,doDrop,swapWeapon,solid,tileAt,killEnemy};
