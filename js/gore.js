'use strict';
/* ================= GORE ================= */
function addDecal(x,y,r){
  if(solid(Math.floor(x/T),Math.floor(y/T)))return;
  decals[decI++%DECMAX]={x,y,r};
}
function blood(x,y,ang,n,spd=1){
  for(let i=0;i<n;i++){
    const a=ang===null?rnd(0,TAU):ang+rnd(-.8,.8),s=rnd(60,300)*spd;
    parts.push({k:'b',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(.25,.65),s:rnd(1.5,3.4),col:COL.blood});
  }
}
function gore(x,y,col,n,sizeMul=1){
  blood(x,y,null,26,1.2);
  for(let i=0;i<5;i++)addDecal(x+rnd(-14,14),y+rnd(-14,14),rnd(8,20)*sizeMul);
  for(let i=0;i<n;i++){
    const a=rnd(0,TAU),s=rnd(120,420),r=rnd(5,11)*sizeMul,k=2+(Math.random()*2|0),pts=[];
    for(let j=0;j<k+1;j++){const aa=j*TAU/(k+1)+rnd(-.4,.4),rr=r*rnd(.5,1.1);pts.push([Math.cos(aa)*rr,Math.sin(aa)*rr]);}
    gibs.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,rot:rnd(0,TAU),vr:rnd(-14,14),pts,l:11,col});
  }
  if(gibs.length>140)gibs.splice(0,gibs.length-140);
}
