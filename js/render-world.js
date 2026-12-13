'use strict';
/* ================= RENDER ================= */
function poly(pts){ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(pts[i][0],pts[i][1]):ctx.moveTo(pts[i][0],pts[i][1]);ctx.closePath();}
function glowStroke(col,lw){const a=ctx.globalAlpha;ctx.strokeStyle=col;ctx.lineWidth=lw*3;ctx.globalAlpha=a*.16;ctx.stroke();ctx.lineWidth=lw;ctx.globalAlpha=a;ctx.stroke();}
function chamfer(x,y,w,h,c){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w-c,y);ctx.lineTo(x+w,y+c);ctx.lineTo(x+w,y+h);ctx.lineTo(x+c,y+h);ctx.lineTo(x,y+h-c);ctx.closePath();}
function txt(s,x,y,size,col,align='left'){ctx.font=size+'px '+FONT;ctx.fillStyle=col;ctx.textAlign=align;ctx.fillText(s,x,y);}
function seg(p,x0,y0,x1,y1){p.moveTo(x0*T,y0*T);p.lineTo(x1*T,y1*T);}
function inner(p,x0,y0,x1,y1,ox,oy){const dx=Math.sign(x1-x0),dy=Math.sign(y1-y0);p.moveTo(x0*T+dx*8+ox,y0*T+dy*8+oy);p.lineTo(x1*T-dx*8+ox,y1*T-dy*8+oy);}
function drawWorld(){
  const z=CFG.zoom,hw=W/2/z,hh2=H/2/z;
  const x0=Math.max(0,Math.floor((cam.x-hw)/T)-1),x1=Math.min(L.w-1,Math.ceil((cam.x+hw)/T)+1);
  const y0=Math.max(0,Math.floor((cam.y-hh2)/T)-1),y1=Math.min(L.h-1,Math.ceil((cam.y+hh2)/T)+1);
  const pulse=Math.pow(Math.max(0,Math.sin(time*2.4)),8);
  // floor dots + pits
  ctx.fillStyle='rgba(0,240,255,.16)';
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(L.g[ty*L.w+tx]===0)ctx.fillRect(tx*T-1,ty*T-1,2,2);
  ctx.fillStyle='#07000d';
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(L.g[ty*L.w+tx]===3)ctx.fillRect(tx*T,ty*T,T,T);
  ctx.beginPath();
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(L.g[ty*L.w+tx]===3){
    const ph=(time*.6+(tx+ty)*.11)%1,ins=6+ph*14;ctx.rect(tx*T+ins,ty*T+ins,T-ins*2,T-ins*2);}
  ctx.strokeStyle='rgba(255,42,109,.22)';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(L.g[ty*L.w+tx]===3){
    const X=tx*T,Y=ty*T;
    if(tileAt(tx,ty-1)===0){ctx.moveTo(X,Y);ctx.lineTo(X+T,Y);}
    if(tileAt(tx,ty+1)===0){ctx.moveTo(X,Y+T);ctx.lineTo(X+T,Y+T);}
    if(tileAt(tx-1,ty)===0){ctx.moveTo(X,Y);ctx.lineTo(X,Y+T);}
    if(tileAt(tx+1,ty)===0){ctx.moveTo(X+T,Y);ctx.lineTo(X+T,Y+T);}
  }
  ctx.setLineDash([8,6]);ctx.lineDashOffset=-time*14;ctx.strokeStyle=COL.r;ctx.lineWidth=2.5;ctx.globalAlpha=.8;ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  // pads
  for(const p of L.pads){
    const X=p.x*T,Y=p.y*T,w=p.w*T,h=p.h*T;
    ctx.fillStyle='rgba(0,240,255,'+(.07+.04*Math.sin(time*6))+')';ctx.fillRect(X,Y,w,h);
    ctx.strokeStyle=COL.c;ctx.lineWidth=2;ctx.strokeRect(X+2,Y+2,w-4,h-4);
    ctx.save();ctx.beginPath();ctx.rect(X,Y,w,h);ctx.clip();
    const len=Math.abs(p.dx)>0?w:h,cx=X+w/2,cy=Y+h/2;
    ctx.beginPath();
    for(let k=-2;k<len/20+2;k++){
      const s=((k*20+time*80)%(len+40))-20-len/2;
      const px=cx+p.dx*s,py=cy+p.dy*s;
      for(let q=-(Math.abs(p.dx)?h:w)/2+14;q<(Math.abs(p.dx)?h:w)/2;q+=36){
        const ox=p.dx?0:q,oy=p.dy?0:q,bx=px+ox,by=py+oy;
        ctx.moveTo(bx-p.dx*8-p.dy*10,by-p.dy*8-p.dx*10);ctx.lineTo(bx+p.dx*8,by+p.dy*8);ctx.lineTo(bx-p.dx*8+p.dy*10,by-p.dy*8+p.dx*10);
      }
    }
    ctx.strokeStyle=COL.c;ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  // checkpoints
  for(const c of L.cps){
    const on=P.cp.x===c.x&&P.cp.y===c.y,col=on?COL.g:'rgba(255,255,255,.3)';
    ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<6;i++){const a=i*TAU/6+time*(on?1.2:.3);ctx.lineTo(Math.cos(a)*16+c.x,Math.sin(a)*16+c.y);}
    ctx.closePath();ctx.stroke();
    ctx.beginPath();ctx.arc(c.x,c.y,4,0,TAU);ctx.stroke();
    if(on){ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(0,c.y-70,0,c.y);g.addColorStop(0,'rgba(61,255,154,0)');g.addColorStop(1,'rgba(61,255,154,'+(.25+.1*Math.sin(time*4))+')');ctx.fillStyle=g;ctx.fillRect(c.x-3,c.y-70,6,70);ctx.globalCompositeOperation='source-over';}
    if(c.flash>0){ctx.globalAlpha=c.flash;ctx.strokeStyle=COL.g;ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x,c.y,16+(1-c.flash)*80,0,TAU);ctx.stroke();ctx.globalAlpha=1;}
  }
  // gore decals
  ctx.beginPath();
  for(const d of decals){if(!d||d.x<cam.x-hw-30||d.x>cam.x+hw+30||d.y<cam.y-hh2-30||d.y>cam.y+hh2+30)continue;ctx.moveTo(d.x+d.r,d.y);ctx.arc(d.x,d.y,d.r,0,TAU);}
  ctx.fillStyle='rgba(120,6,34,.6)';ctx.fill();
  ctx.beginPath();
  for(const d of decals){if(!d||d.x<cam.x-hw-30||d.x>cam.x+hw+30||d.y<cam.y-hh2-30||d.y>cam.y+hh2+30)continue;ctx.moveTo(d.x+d.r*.55,d.y);ctx.arc(d.x,d.y,d.r*.55,0,TAU);}
  ctx.fillStyle='rgba(209,15,60,.5)';ctx.fill();
  // rock fill + hatching
  ctx.fillStyle='#06060b';
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const t=L.g[ty*L.w+tx];if(t===1||t===4)ctx.fillRect(tx*T,ty*T,T,T);}
  // wall edges (jittered = terrain look)
  const pn=new Path2D(),pr=new Path2D(),pc=new Path2D();
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
    if(solid(tx,ty))continue;
    if(solid(tx,ty-1)){seg(tileAt(tx,ty-1)===4?pr:pn,tx,ty,tx+1,ty);inner(pc,tx,ty,tx+1,ty,0,-8);}
    if(solid(tx,ty+1)){seg(tileAt(tx,ty+1)===4?pr:pn,tx,ty+1,tx+1,ty+1);inner(pc,tx,ty+1,tx+1,ty+1,0,8);}
    if(solid(tx-1,ty)){seg(tileAt(tx-1,ty)===4?pr:pn,tx,ty,tx,ty+1);inner(pc,tx,ty,tx,ty+1,-8,0);}
    if(solid(tx+1,ty)){seg(tileAt(tx+1,ty)===4?pr:pn,tx+1,ty,tx+1,ty+1);inner(pc,tx+1,ty,tx+1,ty+1,8,0);}
  }
  ctx.lineJoin='miter';ctx.strokeStyle='rgba(120,200,255,.2)';ctx.lineWidth=1.2;ctx.stroke(pc);
  ctx.strokeStyle=COL.c;ctx.lineWidth=9;ctx.globalAlpha=.05+.12*pulse;ctx.stroke(pn);
  ctx.globalAlpha=1;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke(pn);
  // run-walls
  ctx.strokeStyle=COL.y;ctx.lineWidth=12;ctx.globalAlpha=.1+.06*Math.sin(time*5);ctx.stroke(pr);
  ctx.globalAlpha=1;ctx.lineWidth=3;ctx.setLineDash([14,9]);ctx.lineDashOffset=-time*60;ctx.stroke(pr);ctx.setLineDash([]);
  // doors (animated)
  for(const d of L.doors){
    if(d.anim>=1)continue;
    const X=d.x*T,Y=d.y*T,w=d.w*T,h=d.h*T,a=d.anim,vert=h>=w;
    ctx.save();ctx.beginPath();
    if(vert){const hh_=h/2*(1-a);ctx.rect(X,Y,w,hh_);ctx.rect(X,Y+h-hh_,w,hh_);}else{const ww=w/2*(1-a);ctx.rect(X,Y,ww,h);ctx.rect(X+w-ww,Y,ww,h);}
    ctx.clip();ctx.fillStyle='#14120a';ctx.fillRect(X,Y,w,h);
    const dc=d.key?KEYC[d.key]:COL.y;ctx.strokeStyle=dc;ctx.lineWidth=7;ctx.globalAlpha=.8;ctx.beginPath();
    const off=(time*18)%20;
    for(let k=-h-20;k<w+h;k+=20){ctx.moveTo(X+k+off,Y+h);ctx.lineTo(X+k+h+off,Y);}
    ctx.stroke();ctx.restore();
    ctx.globalAlpha=1;ctx.strokeStyle=dc;ctx.lineWidth=2;
    ctx.beginPath();if(vert){const hh_=h/2*(1-a);ctx.rect(X,Y,w,hh_);ctx.rect(X,Y+h-hh_,w,hh_);}else{const ww=w/2*(1-a);ctx.rect(X,Y,ww,h);ctx.rect(X+w-ww,Y,ww,h);}ctx.stroke();
    // lock light
    const lx=X+w/2,ly=Y+h/2,ok=d.open;
    ctx.fillStyle=ok?COL.g:(d.key?dc:(Math.sin(time*8)>0?COL.r:'#400'));ctx.beginPath();ctx.arc(lx,ly,5,0,TAU);ctx.fill();
  }
  // exit portal
  if(L.exit&&L.exit.active!==false){
    const e=L.exit,X=e.x*T,Y=e.y*T,w=e.w*T,h=e.h*T;
    ctx.fillStyle='rgba(252,238,10,'+(.06+.05*Math.sin(time*4))+')';ctx.fillRect(X,Y,w,h);
    ctx.save();ctx.beginPath();ctx.rect(X,Y,w,h);ctx.clip();ctx.strokeStyle=COL.y;ctx.lineWidth=3;ctx.beginPath();
    for(let k=-1;k<w/24+2;k++){const cx=X+((k*24+time*70)%(w+48))-24;ctx.moveTo(cx-8,Y+h/2-18);ctx.lineTo(cx+6,Y+h/2);ctx.lineTo(cx-8,Y+h/2+18);}
    ctx.stroke();ctx.restore();
    ctx.strokeStyle=COL.y;ctx.lineWidth=3;
    const c=14+3*Math.sin(time*5);ctx.beginPath();
    ctx.moveTo(X,Y+c);ctx.lineTo(X,Y);ctx.lineTo(X+c,Y);ctx.moveTo(X+w-c,Y);ctx.lineTo(X+w,Y);ctx.lineTo(X+w,Y+c);
    ctx.moveTo(X,Y+h-c);ctx.lineTo(X,Y+h);ctx.lineTo(X+c,Y+h);ctx.moveTo(X+w-c,Y+h);ctx.lineTo(X+w,Y+h);ctx.lineTo(X+w,Y+h-c);ctx.stroke();
    txt(e.label||'',X+w/2,Y-12,13,COL.y,'center');
  }
  // signs (typewriter)
  for(const s of L.signs){
    const d=Math.hypot(s.x-P.x,s.y-P.y);if(d>620)continue;
    ctx.globalAlpha=clamp(1.4-d/450,0,1)*clamp(s.k/3,0,1);if(ctx.globalAlpha<=0.01){ctx.globalAlpha=1;continue;}
    const t=s.text();ctx.font='13px '+FONT;const tw=ctx.measureText(t).width;
    ctx.strokeStyle=COL.y;ctx.lineWidth=1.5;chamfer(s.x-tw/2-10,s.y-12,tw+20,24,7);ctx.fillStyle='rgba(0,0,0,.7)';ctx.fill();ctx.stroke();
    const n=Math.floor(s.k);ctx.textAlign='left';ctx.fillStyle='#fff';ctx.fillText(t.slice(0,n)+((n<t.length||Math.sin(time*8)>0)?'_':''),s.x-tw/2,s.y+4.5);
    ctx.globalAlpha=1;
  }
  // items
  for(const it of items){
    if(it.hidden)continue;
    if(it.rack){
      const sc=it.present?1:0;
      ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=1;ctx.strokeRect(it.x-22,it.y-22,44,44);
      if(it.w==='health'){txt('x'+Math.max(0,it.uses),it.x+28,it.y+4,13,it.dead?'#555':COL.g);if(it.dead)continue;}
      ctx.save();ctx.beginPath();ctx.rect(it.x-22,it.y-22,44,44);ctx.clip();
      const sy=it.y-22+((time*40+it.x)%44);ctx.strokeStyle='rgba(0,240,255,.35)';ctx.beginPath();ctx.moveTo(it.x-22,sy);ctx.lineTo(it.x+22,sy);ctx.stroke();ctx.restore();
      if(!it.present){
        const f=1-it.rt/it.rtime;ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(it.x,it.y,14,-Math.PI/2,-Math.PI/2+TAU*f);ctx.stroke();continue;
      }
    }
    const sc=easeBack(it.age*7),bob=Math.sin(time*3+it.x)*2;
    if(it.w==='key'){
      const kc=KEYC[it.key];
      ctx.save();ctx.translate(it.x,it.y+bob);ctx.scale(sc,sc);ctx.rotate(time*1.5);
      ctx.strokeStyle=kc;ctx.fillStyle='#000';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(-8,0,6,0,TAU);ctx.fill();glowStroke(kc,2.5);
      ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(14,0);ctx.moveTo(9,0);ctx.lineTo(9,5);ctx.moveTo(14,0);ctx.lineTo(14,5);ctx.stroke();ctx.restore();
      ctx.strokeStyle=kc;ctx.globalAlpha=.4+.3*Math.sin(time*4);ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(it.x,it.y,22+3*Math.sin(time*4),0,TAU);ctx.stroke();ctx.globalAlpha=1;
      continue;
    }
    if(it.w==='health'){
      ctx.save();ctx.translate(it.x,it.y+bob);ctx.scale(sc,sc);
      ctx.strokeStyle=COL.g;ctx.fillStyle='#000';ctx.lineWidth=2;ctx.globalAlpha=1;
      ctx.rotate(time*1.2);chamfer(-12,-12,24,24,6);ctx.fill();glowStroke(COL.g,2);ctx.rotate(-time*1.2);
      const ps=1+.1*Math.sin(time*6);ctx.fillStyle=COL.g;ctx.fillRect(-2.5*ps,-8*ps,5*ps,16*ps);ctx.fillRect(-8*ps,-2.5*ps,16*ps,5*ps);
      ctx.restore();
      continue;
    }
    const w=WEAPONS[it.w];
    ctx.save();ctx.translate(it.x,it.y+bob);ctx.rotate(it.a+Math.sin(time*1.5+it.y)*.06);ctx.scale(1.15*sc,1.15*sc);ctx.translate(-w.cx,0);
    drawGun(w,1.6);ctx.restore();
    const d=Math.hypot(it.x-P.x,it.y-P.y);
    if(d<64&&it.cool<=0&&!P.dead){
      ctx.strokeStyle=COL.y;ctx.lineWidth=2;const c=7,r=26+2*Math.sin(time*8),X=it.x,Y=it.y;
      ctx.beginPath();for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.moveTo(X+sx*r,Y+sy*(r-c));ctx.lineTo(X+sx*r,Y+sy*r);ctx.lineTo(X+sx*(r-c),Y+sy*r);}ctx.stroke();
      txt('['+kn('pickup')+'] '+w.name,X,Y-36,12,COL.y,'center');
    }
  }
}
function drawGibs(){
  for(const g of gibs){
    ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.rot);ctx.globalAlpha=clamp(g.l/2,0,1);
    poly(g.pts);ctx.fillStyle='rgba(60,0,16,.9)';ctx.fill();ctx.strokeStyle=g.col;ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
  }
  ctx.globalAlpha=1;
}
