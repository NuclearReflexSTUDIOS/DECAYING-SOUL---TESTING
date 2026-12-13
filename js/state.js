'use strict';
/* ================= STATE ================= */
const P={x:0,y:0,vx:0,vy:0,r:13,hp:5,energy:100,dashT:0,dashCd:0,iT:0,legAng:0,stride:0,aim:0,dead:false,deadT:0,
  wr:0,wrN:null,wrT:0,air:0,padT:0,padCd:0,safeX:0,safeY:0,cp:{x:0,y:0},spawnT:0,sway:0};
const G={x:9,y:0,rot:Math.PI/2,side:1,kick:0,hold:0,heat:0,rapid:false,mx:0,my:0,flash:0,fr:0,pose:'idle',cd:0,buf:0,fk:0};
let inv=[null,null],act=0,keys=new Set();
let scene='menu',msel=0,dsel=0,started=false,deathClock=0;
const stats={kills:0,shots:0,hits:0,deaths:0,t:0};
function resetStats(){stats.kills=stats.shots=stats.hits=stats.deaths=0;stats.t=0;}
const SPAWN_T=1.2;
let enemies=[],bullets=[],tracers=[],parts=[],ghosts=[],items=[],pending=[],gibs=[];
const DECMAX=700;let decals=[],decI=0;
let time=0,shake=0,hitFlash=0,banner={t:0,dur:1,text:''},cam={x:0,y:0},fade=1,xk=0;
let M={x:0,y:0},fireHeld=false,fireWas=false,boostWas=false,ghostD=0,wrSpark=0;
const slotMix=[1,0];
const MAXB=3500,MAXHP=5,KEYC={cyan:'#00f0ff',yellow:'#fcee0a',pink:'#ff2a6d',green:'#3dff9a'};
const cur=()=>inv[act];
function setBanner(t,s=2.4){banner.text=t;banner.t=s;banner.dur=s;}

function loadLevel(name,keep){
  curName=name;L=({tutorial:buildTutorial,test:buildTest,level:buildLevel})[name]();
  P.x=(L.start[0]+.5)*T;P.y=(L.start[1]+.5)*T;P.vx=P.vy=0;P.hp=MAXHP;P.energy=100;P.dashT=0;P.dashCd=0;P.iT=1;P.dead=false;
  P.air=0;P.padT=0;P.padCd=0;P.wr=0;P.safeX=P.x;P.safeY=P.y;keys=new Set();P.spawnT=SPAWN_T;P.cp={x:P.x,y:P.y};scene='play';started=true;deathClock=0;sfx('ui_start');if(!keep)resetStats();
  enemies=[];bullets=[];tracers=[];parts=[];ghosts=[];pending=[];gibs=[];decals=[];decI=0;
  items=L.items.map(i=>({w:i.w,x:(i.x+.5)*T,y:(i.y+.5)*T,vx:0,vy:0,rack:!!i.rack,present:true,rt:0,rtime:i.rtime||1.5,key:i.key,reveal:i.reveal,hidden:!!i.reveal,uses:(i.w==='health'&&i.rack)?3:0,dead:false,cool:0,age:9,a:(i.x*7+i.y*13)%6*.3-.9}));
  L.enemies.forEach(spawn);
  if(!keep){inv=name==='tutorial'?[null,null]:['pistol',null];act=0;}
  slotMix[0]=act===0?1:0;slotMix[1]=act===1?1:0;
  G.x=9;G.rot=Math.PI/2;G.y=0;G.heat=0;G.rapid=false;G.hold=0;G.cd=0;
  cam.x=P.x;cam.y=P.y;fade=1;
  setBanner(L.title,2.2);
}
function spawn(s){
  enemies.push({spec:s,kind:s.kind,type:s.type,x:(s.x+.5)*T,y:(s.y+.5)*T,hx:(s.x+.5)*T,hy:(s.y+.5)*T,hp:s.hp,maxhp:s.hp,tag:s.tag,
    r:s.kind==='dummy'?20:s.kind==='boss'?46:16,barT:0,shown:1,ghost:1,phFlash:0,ph:0,cdA:2,cdR:3,cdS:5,cdB:0,addT:0,active:false,arena:s.arena,t:rnd(0,6),cd:rnd(.4,1.4),burst:0,sa:rnd(0,TAU),rot:0,face:0,flash:0,wob:0,vx:0,vy:0,age:0,respawn:!!s.respawn});
}
