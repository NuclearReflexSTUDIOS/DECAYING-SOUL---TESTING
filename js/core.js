'use strict';
/* ================= CORE ================= */
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;}
addEventListener('resize',resize);resize();
const TAU=Math.PI*2,DEG=Math.PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const FONT='Consolas,"Courier New",monospace';
const COL={y:'#fcee0a',c:'#00f0ff',r:'#ff2a6d',w:'#ffffff',g:'#3dff9a',blood:'#d10f3c'};
const hh=(x,y,s)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v);};
const easeBack=t=>{const c=1.7;t=clamp(t,0,1);return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};

const DEF={moveSpeed:360,accel:16,boostSpeed:1100,boostTime:0.27,boostCost:34,boostCooldown:0.3,energyRegen:20,
  nearEnemyR:110,rapidHeat:4,gunSwing:18,shotVolume:1,enemyBulletMul:1,enemySpeed:1,hitboxR:3,grazeEnergy:6,zoom:1.0,volume:.8,ambience:1};
const CFG=Object.assign({},DEF);
const CFG_KEY='decayingSoul.cfg.v4',KEY_KEY='decayingSoul.keys.v4';
try{const s=JSON.parse(localStorage.getItem(CFG_KEY)||'{}');for(const k in s)if(k in DEF&&typeof s[k]==='number')CFG[k]=s[k];}catch(e){}
function saveCfg(){try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG));}catch(e){}}
