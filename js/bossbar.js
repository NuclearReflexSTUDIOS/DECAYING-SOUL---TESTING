'use strict';
/* ================= BOSS BAR ================= */
function pill(x,y,w,h){const c=h*.9;ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w-c*.4,y);ctx.lineTo(x+w,y+h*.5);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x+c*.4,y+h);ctx.lineTo(x,y+h*.5);ctx.closePath();}
// segmented slanted cells from x0 to x0+amt; slanted parallelograms so the bar reads angular
function segs(x0,by,w,bh,amt,col){
  const n=Math.max(8,Math.round(w/22)),sw=w/n,sk=bh*.55,gap=3;ctx.fillStyle=col;
  for(let i=0;i<n;i++){const sx=x0+i*sw;if(sx>=x0+amt)break;const e=Math.min(sx+sw-gap,x0+amt);
    ctx.beginPath();ctx.moveTo(sx+sk,by);ctx.lineTo(e+sk,by);ctx.lineTo(e,by+bh);ctx.lineTo(sx,by+bh);ctx.closePath();ctx.fill();}
}
function drawBossBar(bs){
  const bw=Math.min(560,W-90),bh=18,by=98;
  const ip=clamp(bs.barT/.9,0,1),w=bw*(1-Math.pow(1-ip,3)),x0=W/2-w/2;
  if(w<4)return;
  const sk=bs.wob*5;
  ctx.save();ctx.translate((Math.random()-.5)*sk,(Math.random()-.5)*sk*.6);
  const hp=clamp(bs.shown,0,1),gh=clamp(bs.ghost,0,1),ph=bs.ph,pc=['#ff2a6d','#ff8a1a','#ff2adf'][ph];
  const low=bs.hp/bs.maxhp<.33,pul=.5+.5*Math.sin(time*(low?13:4));
  const nm='POLY-GON: THE VOID RENDERER',n=Math.floor(nm.length*clamp((bs.barT-.25)/.7,0,1)),ny=by-11;
  ctx.font='bold 20px '+FONT;ctx.textAlign='left';
  if(Math.sin(time*2.1)>.93||bs.wob>.5){ctx.fillStyle='rgba(0,240,255,.85)';ctx.fillText(nm.slice(0,n),x0-2-bs.wob*3,ny);ctx.fillStyle='rgba(255,42,109,.85)';ctx.fillText(nm.slice(0,n),x0+2+bs.wob*3,ny);}
  ctx.fillStyle='#fff';ctx.fillText(nm.slice(0,n)+(n<nm.length?'_':''),x0,ny);
  ctx.font='12px '+FONT;ctx.textAlign='right';ctx.fillStyle=pc;ctx.fillText('PHASE '+(ph+1)+'/3',x0+w,ny);
  pill(x0-4,by-4,w+8,bh+8);ctx.strokeStyle=pc;ctx.globalAlpha=.12+.18*pul+bs.phFlash*.5;ctx.lineWidth=7;ctx.stroke();ctx.globalAlpha=1;
  ctx.save();pill(x0,by,w,bh);ctx.fillStyle='rgba(0,0,0,.88)';ctx.fill();ctx.clip();
  ctx.strokeStyle='rgba(255,42,109,.14)';ctx.lineWidth=5;ctx.beginPath();const off=(time*24)%16;
  for(let k=-bh;k<w+bh;k+=16){ctx.moveTo(x0+k+off,by+bh);ctx.lineTo(x0+k+off+bh,by);}ctx.stroke();
  if(gh>hp){segs(x0,by,w,bh,w*gh,'rgba(255,255,255,'+(.55+.4*Math.sin(time*30))+')');}
  segs(x0,by,w,bh,w*hp,pc);ctx.save();ctx.globalCompositeOperation='source-atop';
  ctx.restore();ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(x0,by,w*hp,bh*.3);
  ctx.save();ctx.beginPath();ctx.rect(x0,by,w*hp,bh);ctx.clip();
  const xs=x0+((time*260)%(w+160))-80,sg=ctx.createLinearGradient(xs,0,xs+80,0);
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.45)');sg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sg;ctx.fillRect(xs,by,80,bh);ctx.restore();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x0+w*hp+bh*.55,by);ctx.lineTo(x0+w*hp+bh*.55+3,by);ctx.lineTo(x0+w*hp+3,by+bh);ctx.lineTo(x0+w*hp,by+bh);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.9)';ctx.fillRect(x0+w*.33-1,by,2,bh);ctx.fillRect(x0+w*.66-1,by,2,bh);
  if(bs.phFlash>0){ctx.fillStyle='rgba(255,255,255,'+bs.phFlash*.7+')';ctx.fillRect(x0,by,w,bh);}
  ctx.restore();
  pill(x0,by,w,bh);ctx.strokeStyle=pc;ctx.lineWidth=2;ctx.stroke();
  const ao=3*Math.sin(time*5);ctx.fillStyle=pc;
  ctx.beginPath();ctx.moveTo(x0-16+ao,by+bh/2);ctx.lineTo(x0-24+ao,by+bh/2-6);ctx.lineTo(x0-24+ao,by+bh/2+6);ctx.fill();
  ctx.beginPath();ctx.moveTo(x0+w+16-ao,by+bh/2);ctx.lineTo(x0+w+24-ao,by+bh/2-6);ctx.lineTo(x0+w+24-ao,by+bh/2+6);ctx.fill();
  if(bs.barT<.35){ctx.fillStyle='rgba(255,255,255,'+(1-bs.barT/.35)+')';ctx.fillRect(x0-3,by-4,5,bh+8);ctx.fillRect(x0+w-2,by-4,5,bh+8);}
  ctx.restore();
}
