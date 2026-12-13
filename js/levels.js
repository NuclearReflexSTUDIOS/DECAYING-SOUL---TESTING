'use strict';
/* ================= LEVELS ================= */
// tiles: 0 floor, 1 wall, 2 door, 3 pit (void, non-solid), 4 run-wall (solid, wall-run safe over pits)
const T=48;
let L=null,curName='tutorial';
function newLevel(name,w,h,title){return{name,title,w,h,g:new Uint8Array(w*h).fill(1),items:[],enemies:[],doors:[],signs:[],pads:[],cps:[],exit:null,start:[2,2]};}
function carve(l,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)l.g[(y+j)*l.w+x+i]=0;}
function setT(l,x,y,w,h,v){for(let j=0;j<h;j++)for(let i=0;i<w;i++)l.g[(y+j)*l.w+x+i]=v;}
function door(l,x,y,w,h,cond,key){setT(l,x,y,w,h,2);
  if(key)cond=()=>keys.has(key)&&Math.hypot(P.x-(x+w/2)*T,P.y-(y+h/2)*T)<110;
  l.doors.push({x,y,w,h,cond,key,open:false,anim:0});}
function en(l,kind,type,x,y,o){l.enemies.push(Object.assign({kind,type,x,y,hp:12},o||{}));}
function sign(l,x,y,text){l.signs.push({x:(x+.5)*T,y:(y+.5)*T,text,k:0});}
function cp(l,x,y){l.cps.push({tx:x,ty:y,x:(x+.5)*T,y:(y+.5)*T,flash:0});}
function pad(l,x,y,w,h,dx,dy){l.pads.push({x,y,w,h,dx,dy});}
const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=L.w||ty>=L.h)?1:L.g[ty*L.w+tx];
const solid=(tx,ty)=>{const t=tileAt(tx,ty);return t===1||t===2||t===4;};
const aliveTag=t=>enemies.filter(e=>e.tag===t).length;
function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function freeTile(l,x,y){
  if(Math.hypot(x-l.start[0],y-l.start[1])<2.5)return false;
  for(const e of l.enemies)if(Math.hypot(x-e.x,y-e.y)<(e.kind==='dummy'?1.8:2.2))return false;
  for(const i of l.items)if(Math.hypot(x-i.x,y-i.y)<2)return false;
  for(const p of l.pads)if(x>=p.x-1&&x<p.x+p.w+1&&y>=p.y-1&&y<p.y+p.h+1)return false;
  for(const c of l.cps)if(Math.hypot(x-c.tx,y-c.ty)<2)return false;
  return true;
}
// organic terrain blob (not a shape): noisy radius, only replaces floor
function rock(l,cx,cy,rad,seed){
  const r=rng(seed),p0=r()*6,p1=r()*6,p2=r()*6;
  for(let j=-rad-1;j<=rad+1;j++)for(let i=-rad-1;i<=rad+1;i++){
    const a=Math.atan2(j,i),lim=rad*(.75+.3*Math.sin(a*2+p0)+.2*Math.sin(a*3+p1)+.1*Math.sin(a*5+p2))+.35;
    const x=cx+i,y=cy+j;
    if(Math.hypot(i,j)<=lim&&x>0&&y>0&&x<l.w-1&&y<l.h-1&&l.g[y*l.w+x]===0&&freeTile(l,x,y))l.g[y*l.w+x]=1;
  }
}
// jagged ridge: wandering line of wall tiles
function ridge(l,x0,y0,x1,y1,seed){
  const r=rng(seed),n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
  for(let i=0;i<=n;i++){
    const t=i/n,x=Math.round(x0+(x1-x0)*t+(r()-.5)*1.6),y=Math.round(y0+(y1-y0)*t+(r()-.5)*1.6);
    if(x>0&&y>0&&x<l.w-1&&y<l.h-1&&l.g[y*l.w+x]===0&&freeTile(l,x,y))l.g[y*l.w+x]=1;
    if(r()<.45){const ox=r()<.5?1:0,oy=1-ox;if(l.g[(y+oy)*l.w+x+ox]===0&&freeTile(l,x+ox,y+oy))l.g[(y+oy)*l.w+x+ox]=1;}
  }
}
function block(l,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)l.g[(y+j)*l.w+x+i]=1;}

function buildTutorial(){
  const l=newLevel('tutorial',112,50,'TUTORIAL');
  carve(l,2,18,16,12);carve(l,18,23,10,3);carve(l,28,16,18,18);carve(l,46,23,8,3);carve(l,54,14,20,22);carve(l,74,23,6,3);
  carve(l,80,12,26,26);carve(l,106,23,6,3);
  l.start=[6,24];
  l.items.push({w:'pistol',x:14,y:24});
  door(l,18,23,1,3,()=>!!(inv[0]||inv[1]));
  l.items.push({w:'smg',x:30,y:19,rack:true},{w:'shotgun',x:30,y:30,rack:true});
  for(const [x,y] of [[34,20],[39,19],[41,25],[36,28],[40,31]])en(l,'dummy','none',x,y,{hp:24,tag:'r2'});
  door(l,46,23,1,3,()=>aliveTag('r2')===0);
  l.items.push({w:'health',x:50,y:24,rack:true,rtime:60});
  en(l,'turret','aimed',62,18,{tag:'r3'});en(l,'turret','ring',66,25,{tag:'r3'});en(l,'turret','spiral',62,32,{tag:'r3'});
  en(l,'patrol','aimed',58,22,{tag:'r3',vx:0,vy:1,D:150});
  l.items.push({w:'rifle',x:56,y:16,rack:true});
  door(l,74,23,1,3,null,'yellow');l.items.push({w:'key',key:'yellow',x:64,y:25,reveal:'r3'});
  l.items.push({w:'health',x:77,y:24,rack:true,rtime:60});
  // parkour hall: pit A (run-wall above/below it), pad, pit B
  setT(l,88,12,5,26,3);setT(l,88,11,5,1,4);setT(l,88,38,5,1,4);
  setT(l,100,12,4,26,3);
  pad(l,95,22,2,5,1,0);
  
  l.items.push({w:'health',x:97,y:30,rack:true,rtime:60});
  l.exit={x:110,y:23,w:2,h:3,to:'test',label:'TESTING ROOM'};
  // terrain
  rock(l,10,20,1,1);rock(l,11,28,1,2);rock(l,15,20,1,3);rock(l,4,28,1,12);
  rock(l,37,24,2,4);rock(l,43,18,1,5);rock(l,31,26,1,6);rock(l,43,31,1,13);
  rock(l,61,22,2,7);rock(l,61,28,1,8);rock(l,68,20,2,9);rock(l,69,31,2,10);rock(l,57,33,1,11);
  rock(l,82,16,1,14);rock(l,83,32,2,15);rock(l,97,16,2,16);rock(l,98,35,1,17);
  ridge(l,34,32,38,33,18);
  cp(l,30,25);cp(l,52,24);cp(l,57,26);cp(l,78,25);cp(l,84,24);cp(l,94,29);cp(l,104,24);
  sign(l,6,21,()=>'MOVE  '+kn('up')+kn('left')+kn('down')+kn('right')+'   //   AIM WITH CURSOR');
  sign(l,14,26,()=>'['+kn('pickup')+'] PICK UP THE WEAPON');
  sign(l,22,21,()=>'DOOR UNLOCKS WHEN ARMED');
  sign(l,36,17,()=>'2 SLOTS  //  ['+kn('drop')+'] DROP  ['+kn('swap')+'] SWAP  //  FIRE '+kn('fire'));
  sign(l,36,22,()=>'RAYS SPREAD. STAY CLOSE.  DESTROY ALL DUMMIES');
  sign(l,50,21,()=>'ENEMY BULLETS ARE REAL  //  WALK OVER + TO HEAL');
  sign(l,62,16,()=>'DASH ['+kn('boost')+'] = I-FRAMES.  CLEAR THE ROOM = KEY');
  sign(l,83,22,()=>'PARKOUR  //  PITS = VOID.  FALLING = BACK TO LAST FOOTING');
  sign(l,86,18,()=>'WALL-RUN: HUG A GLOWING WALL, MOVE ALONG IT');
  sign(l,94,19,()=>'DASH ALSO CLEARS PITS.  PADS LAUNCH YOU');
  sign(l,108,21,()=>'TESTING ROOM  >>>');
  return l;
}
function buildTest(){
  const l=newLevel('test',124,50,'TESTING ROOM');
  carve(l,2,2,66,46);carve(l,68,23,4,3);carve(l,72,6,48,38);l.start=[6,24];
  for(const [x,y,w,h] of [[30,22,2,2],[52,23,2,3],[12,22,2,4]])block(l,x,y,w,h);
  ['pistol','smg','shotgun','rifle','marksman'].forEach((w,i)=>l.items.push({w,x:8+i*4,y:5,rack:true}));
  for(const [x,y] of [[10,40],[34,44],[60,40],[30,8],[90,30],[103,12],[118,24]])l.items.push({w:'health',x,y,rack:true,rtime:20});
  for(let y=8;y<=40;y+=4)en(l,'dummy','none',63,y,{hp:24,respawn:true});
  en(l,'turret','aimed',48,5,{respawn:true});en(l,'turret','ring',54,5,{respawn:true});en(l,'turret','spiral',60,5,{respawn:true});
  en(l,'orbit','ring',38,28,{respawn:true,R:130,w:.8});
  en(l,'patrol','aimed',42,16,{respawn:true,vx:1,vy:0,D:180});
  en(l,'patrol','spiral',42,40,{respawn:true,vx:1,vy:0,D:180});
  en(l,'kite','aimed',50,24,{respawn:true});en(l,'kite','aimed',30,12,{respawn:true});
  // parkour wing
  setT(l,76,6,13,38,3);setT(l,76,5,13,1,4);setT(l,76,44,13,1,4);          // pit 1: wall-run lanes
  pad(l,92,18,2,14,1,0);setT(l,94,6,8,38,3);                               // pad + pit 2 (8 wide)
  setT(l,105,6,12,38,3);setT(l,107,24,9,1,4);                              // pit 3 with floating run-wall
  
  en(l,'turret','aimed',90,10,{respawn:true});en(l,'turret','ring',103,38,{respawn:true});en(l,'turret','spiral',118,12,{respawn:true});
  en(l,'dummy','none',118,30,{hp:24,respawn:true});en(l,'dummy','none',118,34,{hp:24,respawn:true});
  // terrain (organic)
  const R=[[21,13,2],[21,36,2],[45,13,2],[45,36,2],[53,29,2],[13,30,2],[36,10,3],[26,28,2],[36,38,3],[58,16,2],[16,12,1],[8,36,2],[24,20,1],[48,30,1],[40,32,1],[56,42,1],[28,40,1],[6,12,1],[34,17,1],[60,28,1]];
  R.forEach((r,i)=>rock(l,r[0],r[1],r[2],20+i));
  ridge(l,22,22,28,18,60);ridge(l,38,20,44,24,61);ridge(l,14,16,18,18,62);ridge(l,46,40,52,44,63);
  rock(l,90,16,2,80);rock(l,90,36,2,81);rock(l,103,18,1,82);rock(l,103,32,1,83);rock(l,118,18,2,84);rock(l,118,38,1,85);rock(l,74,14,1,86);rock(l,74,36,1,87);
  l.exit={x:62,y:45,w:4,h:2,to:'level',label:'TEST LEVEL >>>'};
  cp(l,74,24);cp(l,90,24);cp(l,103,24);cp(l,118,24);
  return l;
}

function buildLevel(){
  const l=newLevel('level',190,60,'TEST LEVEL');
  l.start=[5,30];
  carve(l,2,22,20,16);carve(l,22,29,6,2);
  carve(l,28,18,30,24);carve(l,58,29,6,2);
  carve(l,64,14,28,32);carve(l,92,29,6,2);
  carve(l,98,20,34,20);carve(l,132,29,6,2);
  carve(l,138,10,44,40);
  // PART 1: landing zone (combat intro)
  l.items.push({w:'pistol',x:5,y:26,rack:true},{w:'smg',x:5,y:34,rack:true},{w:'health',x:18,y:24,rack:true,rtime:30});
  for(const [x,y] of [[12,26],[12,34],[16,30]])en(l,'dummy','none',x,y,{hp:24});
  en(l,'turret','aimed',19,24,{tag:'p1'});en(l,'turret','ring',19,36,{tag:'p1'});
  l.items.push({w:'key',key:'cyan',x:9,y:30,reveal:'p1'});
  door(l,24,29,1,2,null,'cyan');
  // PART 2: the chasm (parkour)
  setT(l,34,18,7,24,3);setT(l,34,17,7,1,4);setT(l,34,42,7,1,4);
  pad(l,42,24,2,12,1,0);setT(l,47,18,5,24,3);
  en(l,'turret','aimed',54,22,{tag:'p2'});en(l,'turret','aimed',54,37,{tag:'p2'});en(l,'turret','ring',56,30,{tag:'p2'});
  l.items.push({w:'key',key:'yellow',x:53,y:30,reveal:'p2'},{w:'health',x:30,y:20,rack:true,rtime:30},{w:'health',x:44,y:39,rack:true,rtime:30},{w:'shotgun',x:30,y:39,rack:true});
  door(l,60,29,1,2,null,'yellow');
  // PART 3: broken ground (cover fight)
  en(l,'kite','aimed',80,22,{tag:'p3'});en(l,'kite','aimed',80,38,{tag:'p3'});en(l,'orbit','ring',77,30,{tag:'p3',R:120,w:.7});
  en(l,'patrol','aimed',72,19,{tag:'p3',vx:0,vy:1,D:150});en(l,'patrol','aimed',86,41,{tag:'p3',vx:0,vy:-1,D:150});
  en(l,'turret','spiral',88,18,{tag:'p3'});en(l,'turret','spiral',88,42,{tag:'p3'});en(l,'turret','aimed',87,30,{tag:'p3'});
  l.items.push({w:'key',key:'pink',x:83,y:30,reveal:'p3'},{w:'health',x:68,y:16,rack:true,rtime:30},{w:'health',x:68,y:43,rack:true,rtime:30},{w:'rifle',x:66,y:30,rack:true});
  door(l,94,29,1,2,null,'pink');
  // PART 4: the gauntlet (two pits, crossfire)
  setT(l,108,20,6,20,3);setT(l,108,19,6,1,4);setT(l,108,40,6,1,4);
  pad(l,115,24,2,12,1,0);setT(l,120,20,5,20,3);
  en(l,'turret','spiral',103,24,{tag:'p4'});en(l,'turret','spiral',103,35,{tag:'p4'});
  en(l,'turret','ring',118,22,{tag:'p4'});en(l,'turret','ring',118,38,{tag:'p4'});
  en(l,'turret','ring',128,24,{tag:'p4'});en(l,'turret','aimed',128,35,{tag:'p4'});en(l,'kite','aimed',127,30,{tag:'p4'});
  l.items.push({w:'key',key:'green',x:130,y:30,reveal:'p4'},{w:'health',x:100,y:22,rack:true,rtime:30},{w:'health',x:117,y:30,rack:true,rtime:30},{w:'marksman',x:100,y:37,rack:true});
  door(l,134,29,1,2,null,'green');
  // PART 5: boss arena
  l.items.push({w:'health',x:142,y:14,rack:true,rtime:25},{w:'health',x:142,y:46,rack:true,rtime:25},{w:'health',x:178,y:14,rack:true,rtime:25},{w:'health',x:178,y:46,rack:true,rtime:25});
  en(l,'boss','boss',160,30,{hp:420,tag:'boss',arena:{x:138,y:10,w:44,h:40}});
  l.exit={x:178,y:29,w:2,h:3,to:'test',label:'RETURN',active:false};
  cp(l,30,30);cp(l,65,31);cp(l,100,30);cp(l,141,30);
  // terrain
  [[9,24,1],[9,36,1],[14,30,1],[5,38,1]].forEach((r,i)=>rock(l,r[0],r[1],r[2],100+i));
  [[30,22,1],[30,37,1],[44,21,1],[56,38,1],[56,21,1]].forEach((r,i)=>rock(l,r[0],r[1],r[2],110+i));
  [[70,18,2],[70,41,2],[76,24,2],[76,36,2],[82,20,2],[82,40,2],[72,30,1],[88,25,1],[88,36,1],[66,22,1],[66,38,1]].forEach((r,i)=>rock(l,r[0],r[1],r[2],120+i));
  [[101,22,1],[101,37,1],[127,22,1],[127,38,1]].forEach((r,i)=>rock(l,r[0],r[1],r[2],140+i));
  rock(l,140,12,4,150);rock(l,180,12,4,151);rock(l,140,47,4,152);rock(l,180,47,4,153);
  [[152,20,2],[152,40,2],[168,20,2],[168,40,2],[160,13,1],[160,47,1],[148,30,1],[172,30,1]].forEach((r,i)=>rock(l,r[0],r[1],r[2],160+i));
  return l;
}
