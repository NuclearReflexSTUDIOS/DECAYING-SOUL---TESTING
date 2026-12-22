'use strict';
/* ============ CORE: helpers, tuning, input ============ */
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const damp=(k,dt)=>1-Math.exp(-k*dt);
const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
const $=id=>document.getElementById(id);
// seeded random, so the level looks the same every load
let _seed=1337;
const srnd=(a=0,b=1)=>{_seed=(_seed*16807)%2147483647;return a+(_seed/2147483647)*(b-a);};

/* every movement number lives here: tweak these to change the feel */
const CFG={
  run:15, groundAccel:150, airAccel:55, friction:110,
  jump:14, gravity:40, coyote:.11, buffer:.13,
  dashSpeed:52, dashTime:.15, dashRegen:.85, dashJump:32,
  slideSpeed:25, slamSpeed:55,
  volume:.7, ambience:1
};

/* ---- input ---- */
const keys={},pressed={};
const stick={x:0,y:0};          // analog movement from the touch joystick (y = forward)
const TOUCH={on:matchMedia('(pointer: coarse)').matches,aim:null,attack:false};
// Ctrl+W cannot be blocked by a page, so ask before the tab closes mid-game
let inGame=false;
addEventListener('beforeunload',e=>{if(inGame){e.preventDefault();e.returnValue='';}});
const mouse={dx:0,dy:0,mid:false,x:innerWidth/2,y:innerHeight/2,l:false,r:false,lp:false,rp:false,rr:false,wheel:0};
addEventListener('keydown',e=>{
  audioInit();
  if(e.ctrlKey||e.metaKey||e.altKey){e.preventDefault();return;}   // browser shortcuts are not game input
  if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(!keys[e.code])pressed[e.code]=true;
  keys[e.code]=true;
});
addEventListener('keyup',e=>{
  keys[e.code]=false;
  if(e.key==='Control'||e.key==='Meta'||e.key==='Alt'){for(const k in keys)keys[k]=false;}   // shortcuts swallow key-ups
});
addEventListener('blur',()=>{stick.x=stick.y=0;for(const k in keys)keys[k]=false;mouse.l=mouse.r=mouse.mid=false;});
const rotating=()=>keys.KeyM||mouse.mid;
addEventListener('mousemove',e=>{
  if(rotating()){mouse.dx+=e.movementX;mouse.dy+=e.movementY;return;}   // the aim stays put while turning
  mouse.x=e.clientX;mouse.y=e.clientY;
});
addEventListener('mousedown',e=>{
  audioInit();
  if(e.target.id!=='c')return;
  e.preventDefault();
  if(e.button===1)mouse.mid=true;
  if(e.button===0){mouse.l=true;mouse.lp=true;}
  if(e.button===2){mouse.r=true;mouse.rp=true;}
});
addEventListener('mouseup',e=>{if(e.button===1)mouse.mid=false;if(e.button===0)mouse.l=false;if(e.button===2){if(mouse.r)mouse.rr=true;mouse.r=false;}});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{mouse.wheel+=Math.sign(e.deltaY);},{passive:true});
function endInput(){for(const k in pressed)delete pressed[k];mouse.lp=mouse.rp=mouse.rr=false;mouse.wheel=0;mouse.dx=mouse.dy=0;}
