'use strict';
let scanPat=null;
function drawHUD(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  // top-left
  ctx.fillStyle='rgba(0,0,0,.72)';chamfer(14,14,250,84,14);ctx.fill();ctx.strokeStyle=COL.y;ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=COL.y;ctx.fillRect(14,14,4,24);
  txt('DECAYING SOUL // '+L.title,28,32,12,COL.y);
  const low=P.hp<=2&&!P.dead;
  for(let i=0;i<MAXHP;i++){ctx.globalAlpha=(low&&i<P.hp)?.5+.5*Math.sin(time*9):1;ctx.fillStyle=i<P.hp?COL.r:'#2a1018';chamfer(28+i*22,42,18,10,4);ctx.fill();}
  ctx.globalAlpha=1;
  for(let i=0;i<10;i++){const on=P.energy>=(i+1)*10-5;ctx.fillStyle=on?COL.c:'#0a2a2e';ctx.fillRect(28+i*13,60,10,7);}
  const mk=28+CFG.boostCost/100*130;ctx.fillStyle=COL.y;ctx.fillRect(mk-1,57,2,13);
  const st=P.dashT>0?'DASH':P.padT>0?'LAUNCH':P.wr===2?'WALL-RUN+':P.wr?'WALL-RUN':'';
  txt('HOSTILES '+String(enemies.length).padStart(2,'0')+'   ['+kn('panel')+'] CONFIG',28,88,11,'#9aa');
  if(st)txt(st,254,32,11,COL.c,'right');
  let ki=0;
  for(const k of keys){const x=34+ki*30,y=118;ctx.strokeStyle=KEYC[k];ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(x-8,y,5,0,TAU);ctx.moveTo(x-3,y);ctx.lineTo(x+12,y);ctx.moveTo(x+8,y);ctx.lineTo(x+8,y+4);ctx.moveTo(x+12,y);ctx.lineTo(x+12,y+4);ctx.stroke();ki++;}
  // slots
  const sw=190,sh=52,gx=W/2-sw-8;
  for(let s=0;s<2;s++){
    const m=slotMix[s],x=gx+s*(sw+16),y=H-sh-18-m*6,on=act===s;
    ctx.fillStyle='rgba(0,0,0,.78)';chamfer(x,y,sw,sh,12);ctx.fill();
    ctx.strokeStyle='#555';ctx.lineWidth=1;ctx.stroke();
    ctx.globalAlpha=m;ctx.strokeStyle=COL.y;ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1;
    txt(s===0?'PRIMARY':'SECONDARY',x+10,y+16,10,on?COL.y:'#777');
    txt(String(s+1),x+sw-14,y+16,11,on?COL.y:'#777','right');
    const id=inv[s];
    if(id){const w=WEAPONS[id];txt(w.name,x+10,y+40,15,on?'#fff':'#999');
      ctx.save();ctx.translate(x+sw-62,y+34);ctx.scale(.85,.85);ctx.translate(-w.cx,0);drawGun(w,1.4,on?null:'#666');ctx.restore();}
    else txt('— EMPTY —',x+10,y+40,13,'#555');
  }
  // banner (slide in/out)
  if(banner.t>0){
    const p=Math.min(1,(banner.dur-banner.t)*7,banner.t*4);
    ctx.globalAlpha=p;
    ctx.font='20px '+FONT;const tw=ctx.measureText(banner.text).width,by=24-(1-p)*36;
    ctx.fillStyle='rgba(0,0,0,.75)';chamfer(W/2-tw/2-24,by,tw+48,40,10);ctx.fill();ctx.strokeStyle=COL.y;ctx.lineWidth=1.5;ctx.stroke();
    txt(banner.text,W/2,by+27,20,COL.y,'center');ctx.globalAlpha=1;
  }
  const bs=enemies.find(e=>e.kind==='boss'&&e.active);
  if(bs)drawBossBar(bs);
  // hit vignette
  if(hitFlash>0){const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(255,42,109,0)');g.addColorStop(1,'rgba(255,42,109,'+(hitFlash*.55)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  // scanlines
  if(!scanPat){const c=document.createElement('canvas');c.width=1;c.height=3;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,1,1);scanPat=ctx.createPattern(c,'repeat');}
  ctx.fillStyle=scanPat;ctx.fillRect(0,0,W,H);
  // level fade-in
  if(fade>0){ctx.fillStyle='rgba(0,0,0,'+fade+')';ctx.fillRect(0,0,W,H);}
  // crosshair (spins on enemy, kicks on fire)
  const near=nearEnemy(),col=near?COL.r:COL.c,mx=mouse.x,my=mouse.y,rot=near?time*3:0,kk=xk*6;
  ctx.save();ctx.translate(mx,my);ctx.rotate(rot);ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,9+kk*.6,0,TAU);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(dx*(13+kk),dy*(13+kk));ctx.lineTo(dx*(20+kk),dy*(20+kk));}
  ctx.stroke();ctx.restore();ctx.fillStyle=col;ctx.fillRect(mx-1,my-1,2,2);
}
function render(){
  if(scene==='menu'){drawMenu();return;}
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  const z=CFG.zoom,sx=(Math.random()-.5)*shake*2,sy=(Math.random()-.5)*shake*2;
  ctx.setTransform(DPR*z,0,0,DPR*z,DPR*(W/2-(cam.x+sx)*z),DPR*(H/2-(cam.y+sy)*z));
  drawWorld();
  drawGibs();
  for(const e of enemies)drawEnemy(e);
  drawFx();drawBullets();drawPlayer();drawFlash();
  drawHUD();
  if(P.dead)drawDeath();
}
