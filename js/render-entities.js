'use strict';
function drawEnemy(e){
  const age=Math.min(1,e.age*3.5),sc=easeBack(age)*(1+.04*Math.sin(time*5+e.t));
  const tele=(e.type!=='none'&&e.cd<.3&&e.cd>0&&!P.dead&&Math.hypot(P.x-e.x,P.y-e.y)<1800)?1-e.cd/.3:0;
  ctx.save();ctx.translate(e.x,e.y);
  if(e.age<.5){ctx.strokeStyle=ECOL[e.type];ctx.globalAlpha=1-e.age*2;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r*(1+e.age*5),0,TAU);ctx.stroke();ctx.globalAlpha=1;}
  if(tele>0){ctx.strokeStyle=ECOL[e.type];ctx.globalAlpha=tele*.8;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r*(2.2-tele*1.0),0,TAU);ctx.stroke();ctx.globalAlpha=1;}
  ctx.scale(sc*(1+e.wob*.12),sc*(1-e.wob*.12));ctx.rotate(Math.sin(e.wob*14)*e.wob*.2);
  const hot=e.flash>0,col=hot?'#fff':ECOL[e.type],r=e.r;
  ctx.fillStyle=hot?'rgba(255,255,255,.35)':'#000';
  if(e.type==='aimed'){ctx.rotate(e.face);poly([[0,-r*1.2],[r*1.2,0],[0,r*1.2],[-r*1.2,0]]);ctx.fill();glowStroke(col,2.5);poly([[0,-r*.45],[r*.45,0],[0,r*.45],[-r*.45,0]]);ctx.stroke();}
  else if(e.type==='ring'){ctx.rotate(e.rot*.3);const p=[];for(let i=0;i<8;i++)p.push([Math.cos(i*TAU/8+TAU/16)*r*1.15,Math.sin(i*TAU/8+TAU/16)*r*1.15]);poly(p);ctx.fill();glowStroke(col,2.5);
    ctx.beginPath();ctx.arc(0,0,r*(.4+.08*Math.sin(time*6)),0,TAU);ctx.stroke();}
  else if(e.type==='spiral'){ctx.rotate(e.rot);poly([[r*1.3,0],[-r*.65,r*1.1],[-r*.65,-r*1.1]]);ctx.fill();glowStroke(col,2.5);ctx.beginPath();ctx.arc(0,0,r*.3,0,TAU);ctx.stroke();}
  else if(e.type==='boss'){
    ctx.rotate(e.rot*.25);const p=[];for(let i=0;i<16;i++){const a=i*TAU/16,rr=i%2?r*.82:r;p.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
    poly(p);ctx.fill();glowStroke(col,3.5);
    ctx.rotate(-e.rot*.7);poly([[r*.6,0],[-r*.3,r*.52],[-r*.3,-r*.52]]);ctx.strokeStyle=COL.y;ctx.lineWidth=2.5;ctx.stroke();
    ctx.rotate(e.rot*.7+e.rot*.5);ctx.strokeStyle=COL.c;ctx.beginPath();ctx.arc(0,0,r*.38*(1+.1*Math.sin(time*6)),0,TAU);ctx.stroke();
    for(let i=0;i<3;i++){const a=i*TAU/3+time*1.5;ctx.fillStyle=COL.w;ctx.fillRect(Math.cos(a)*r*1.15-3,Math.sin(a)*r*1.15-3,6,6);}
  }
  else{ctx.beginPath();ctx.rect(-r,-r,r*2,r*2);ctx.fill();glowStroke(col,2.5);ctx.beginPath();ctx.moveTo(-r,-r);ctx.lineTo(r,r);ctx.moveTo(r,-r);ctx.lineTo(-r,r);ctx.globalAlpha=.5;ctx.stroke();ctx.globalAlpha=1;}
  ctx.restore();
  if(e.hp<e.maxhp&&e.kind!=='boss'){const w=34,f=e.hp/e.maxhp;ctx.fillStyle='#222';ctx.fillRect(e.x-w/2,e.y-e.r-14,w,3);ctx.fillStyle=ECOL[e.type];ctx.fillRect(e.x-w/2,e.y-e.r-14,w*f,3);}
}
function armPath(sx,sy,hx,hy){
  const mx=(sx+hx)/2,my=(sy+hy)/2,out=sy>0?1:-1;
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(mx-1,my+out*4);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.fillStyle=COL.c;ctx.beginPath();ctx.arc(hx,hy,2.6,0,TAU);ctx.fill();
}
function drawHeld(id){
  ctx.save();ctx.translate(P.x,P.y);ctx.rotate(P.aim);ctx.translate(G.x-G.kick,G.y);ctx.rotate(G.rot);
  drawGun(WEAPONS[id],1.7);ctx.restore();
}
function drawPlayerBody(){
  if(P.dead)return;
  for(const g of ghosts){ctx.globalAlpha=g.l/.28*.5;ctx.strokeStyle=COL.c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(g.x,g.y,P.r,0,TAU);ctx.stroke();}
  ctx.globalAlpha=1;
  if(P.iT>0&&Math.floor(time*16)%2===0&&P.dashT<=0)ctx.globalAlpha=.35;
  const hid=cur(),below=hid&&Math.abs(G.rot)<.8;
  if(below)drawHeld(hid);
  ctx.save();ctx.translate(P.x,P.y);
  const lean=P.wr&&P.wrN?3:0;if(lean)ctx.translate(P.wrN.nx*lean,P.wrN.ny*lean);
  // legs
  ctx.save();ctx.rotate(P.legAng);
  const sp=Math.hypot(P.vx,P.vy),amp=clamp(sp/360,0,1.6)*10;
  ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.lineCap='round';
  for(const s of [-1,1]){const f=Math.sin(P.stride)*s*amp;ctx.beginPath();ctx.moveTo(0,s*5);ctx.lineTo(f,s*8);ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(f-2,s*8-2,5,4);}
  ctx.restore();ctx.lineCap='butt';
  ctx.rotate(P.aim);
  // backpack (breathing bob)
  const bob=Math.sin(P.sway)*.8;
  ctx.fillStyle='#000';ctx.strokeStyle=COL.c;ctx.lineWidth=2;
  ctx.beginPath();ctx.rect(-P.r-8+bob,-8,11,16);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(-P.r-4+bob,-4);ctx.lineTo(-P.r-4+bob,4);ctx.stroke();
  // body
  ctx.beginPath();ctx.arc(0,0,P.r,0,TAU);ctx.fillStyle='#000';ctx.fill();ctx.strokeStyle='#fff';glowStroke('#fff',2);
  ctx.strokeStyle=COL.c;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,P.r-3.5,-.7,.7);ctx.stroke();
  ctx.fillStyle=P.iT>0?COL.r:COL.y;ctx.beginPath();ctx.arc(0,0,CFG.hitboxR,0,TAU);ctx.fill();
  // arms: armed = gripping the gun, unarmed = relaxed at sides
  const id=cur();
  ctx.strokeStyle='#fff';ctx.lineWidth=2.6;ctx.lineCap='round';
  if(id){
    const w=WEAPONS[id],gx=G.x-G.kick,gy=G.y,c=Math.cos(G.rot),s=Math.sin(G.rot);
    const gp=(px,py)=>[gx+px*c-py*s,gy+px*s+py*c];
    let h1=gp(3,.6),h2=gp(Math.max(8,w.muzzle*.5),-.6);
    if(h1[1]<h2[1]){const t=h1;h1=h2;h2=t;}
    armPath(0,10,h1[0],h1[1]);armPath(0,-10,h2[0],h2[1]);
  }else{
    const sw=Math.sin(P.stride)*Math.min(1,sp/360)*4;
    armPath(0,10,5+sw,16);armPath(0,-10,5-sw,-16);
  }
  ctx.lineCap='butt';
  ctx.restore();
  if(id&&!below)drawHeld(id);
  ctx.globalAlpha=1;
}
function drawPlayer(){
  if(P.dead)return;
  const q=P.spawnT>0?1-P.spawnT/SPAWN_T:1;
  if(q>=1){drawPlayerBody();return;}
  const x=P.x,y=P.y;
  ctx.save();
  if(q<.6){
    const k=q/.6,bw=(1-k)*26+3;
    ctx.globalCompositeOperation='lighter';
    const g=ctx.createLinearGradient(0,y-900,0,y);g.addColorStop(0,'rgba(0,240,255,0)');g.addColorStop(1,'rgba(0,240,255,.55)');
    ctx.fillStyle=g;ctx.fillRect(x-bw,y-900,bw*2,900);
    ctx.fillStyle='rgba(255,255,255,'+(.7*(1-k))+')';ctx.fillRect(x-1.5,y-900,3,900);
    ctx.globalCompositeOperation='source-over';
    const rr=(1-k)*90+16;ctx.strokeStyle=COL.c;ctx.lineWidth=2;ctx.globalAlpha=.9;
    ctx.beginPath();ctx.arc(x,y,rr,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(x,y,rr*.6,0,TAU);ctx.globalAlpha=.5;ctx.stroke();ctx.globalAlpha=1;
  }
  if(q>.25){
    const f=clamp((q-.25)/.5,0,1),top=y-40;
    ctx.save();ctx.beginPath();ctx.rect(x-60,top,120,80*f);ctx.clip();
    ctx.translate((Math.random()-.5)*10*(1-f),0);drawPlayerBody();ctx.restore();
    if(f<1){ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(252,238,10,.8)';ctx.fillRect(x-44,top+80*f-1.5,88,3);ctx.fillStyle='rgba(252,238,10,.18)';ctx.fillRect(x-44,top+80*f-14,88,14);ctx.globalCompositeOperation='source-over';}
  }
  if(q>.72){
    const k=(q-.72)/.28;
    ctx.strokeStyle=COL.y;ctx.lineWidth=3;ctx.globalAlpha=1-k;ctx.beginPath();ctx.arc(x,y,k*150,0,TAU);ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,k*90,0,TAU);ctx.stroke();
    ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,255,255,'+(.5*(1-k))+')';ctx.beginPath();ctx.arc(x,y,40*(1-k)+14,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';
  }
  ctx.restore();
}
function drawFlash(){
  const id=cur();if(!id||G.flash<=0||P.dead)return;
  const w=WEAPONS[id],a=G.flash/.06,sz=w.fl*(.8+.4*a);
  ctx.save();ctx.translate(P.x,P.y);ctx.rotate(P.aim);ctx.translate(G.x-G.kick,G.y);ctx.rotate(G.rot);ctx.translate(w.muzzle,0);
  ctx.globalCompositeOperation='lighter';
  const gr=ctx.createRadialGradient(0,0,0,0,0,46*sz);gr.addColorStop(0,'rgba(255,230,140,'+(.65*a)+')');gr.addColorStop(1,'rgba(255,120,40,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,46*sz,0,TAU);ctx.fill();
  ctx.globalCompositeOperation='source-over';
  ctx.rotate(G.fr*.05);
  // star burst
  ctx.beginPath();const n=6;
  for(let i=0;i<n*2;i++){const ang=(i*Math.PI/n)-Math.PI/2+Math.PI/2*0,r=(i%2?5:(i===0||i===n?22:13))*sz;ctx.lineTo(Math.cos(ang)*r+4*sz,Math.sin(ang)*r);}
  ctx.closePath();ctx.fillStyle=COL.y;ctx.fill();
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(26*sz,0);ctx.lineTo(0,0);
  ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(2,0,4*sz,0,TAU);ctx.fill();
  if(id==='shotgun'){ctx.beginPath();ctx.moveTo(2,-3);ctx.lineTo(54,-26);ctx.lineTo(60,0);ctx.lineTo(54,26);ctx.lineTo(2,3);ctx.closePath();ctx.fillStyle='rgba(252,238,10,.55)';ctx.fill();}
  ctx.restore();
}
function drawFx(){
  ctx.lineCap='round';
  for(const t of tracers){const a=t.l/.09;ctx.globalAlpha=a*.35;ctx.strokeStyle=t.col;ctx.lineWidth=t.th*4;ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke();
    ctx.globalAlpha=a;ctx.strokeStyle='#fff';ctx.lineWidth=t.th;ctx.stroke();}
  ctx.globalAlpha=1;
  for(const p of parts){
    if(p.k==='b'){ctx.globalAlpha=clamp(p.l*4,0,1);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,TAU);ctx.fill();}
    else if(p.k==='c'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=clamp(p.l*3,0,1);ctx.fillStyle=p.col;ctx.fillRect(-p.sz,-1,p.sz*1.6,2);ctx.restore();}
    else{ctx.globalAlpha=clamp(p.l*4,0,1);ctx.strokeStyle=p.col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.03,p.y-p.vy*.03);ctx.stroke();}
  }
  ctx.globalAlpha=1;ctx.lineCap='butt';
}
function drawBullets(){
  const pu=3+Math.sin(time*18);
  ctx.fillStyle=COL.r;ctx.beginPath();for(const b of bullets)ctx.rect(b.x-pu-1,b.y-pu-1,pu*2+2,pu*2+2);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();for(const b of bullets)ctx.rect(b.x-1.5,b.y-1.5,3,3);ctx.fill();
}
