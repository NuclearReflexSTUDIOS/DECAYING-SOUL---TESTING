'use strict';
/* ================= UI: buttons, menu, death screen ================= */
function hitRect(rs){for(let i=0;i<rs.length;i++){const r=rs[i];if(mouse.x>=r.x&&mouse.x<=r.x+r.w&&mouse.y>=r.y&&mouse.y<=r.y+r.h)return i;}return -1;}
function btnRects(n,cx,y0,w,h,gap){const r=[];for(let i=0;i<n;i++)r.push({x:cx-w/2,y:y0+i*(h+gap),w,h});return r;}
function drawBtn(r,label,sel,sub,a){
  ctx.globalAlpha=a===undefined?1:a;
  const o=sel?6*Math.sin(time*8)+4:0;
  ctx.fillStyle=sel?'rgba(252,238,10,.14)':'rgba(0,0,0,.6)';chamfer(r.x+(sel?8:0),r.y,r.w,r.h,12);ctx.fill();
  ctx.strokeStyle=sel?COL.y:'#4a4a55';ctx.lineWidth=sel?2:1;ctx.stroke();
  if(sel){ctx.fillStyle=COL.y;ctx.beginPath();ctx.moveTo(r.x-6+o*.3,r.y+r.h/2);ctx.lineTo(r.x-16+o*.3,r.y+r.h/2-7);ctx.lineTo(r.x-16+o*.3,r.y+r.h/2+7);ctx.fill();}
  txt(label,r.x+(sel?26:18),r.y+r.h/2+6,18,sel?'#fff':'#9a9aa5');
  if(sub)txt(sub,r.x+r.w-14,r.y+r.h/2+4,11,sel?COL.c:'#555','right');
  ctx.globalAlpha=1;
}
function scanOverlay(){
  if(!scanPat){const c=document.createElement('canvas');c.width=1;c.height=3;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,1,1);scanPat=ctx.createPattern(c,'repeat');}
  ctx.fillStyle=scanPat;ctx.fillRect(0,0,W,H);
}
function cursorUI(){ctx.strokeStyle=COL.c;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(mouse.x,mouse.y,8,0,TAU);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(mouse.x+dx*12,mouse.y+dy*12);ctx.lineTo(mouse.x+dx*18,mouse.y+dy*18);}ctx.stroke();ctx.fillStyle=COL.c;ctx.fillRect(mouse.x-1,mouse.y-1,2,2);}
function titleText(str,x,y,size,col,gl){
  ctx.font='bold '+size+'px '+FONT;ctx.textAlign='center';
  const j=gl?(Math.random()-.5)*14:0;
  ctx.fillStyle='rgba(0,240,255,.85)';ctx.fillText(str,x-3-(gl?8:0)+j,y);
  ctx.fillStyle='rgba(255,42,109,.85)';ctx.fillText(str,x+3+(gl?8:0)-j,y);
  ctx.fillStyle=col;ctx.fillText(str,x,y);
  if(gl){ctx.save();ctx.beginPath();ctx.rect(x-size*8,y-size*.9+Math.random()*size*.8,size*16,size*.18);ctx.clip();ctx.fillStyle='#fff';ctx.fillText(str,x+rnd(-30,30),y);ctx.restore();}
}
// --- main menu
const mfx={sh:[],bl:[],t:0};
function menuItems(){
  const it=[];
  if(started&&L)it.push({label:'RESUME',sub:L.title,fn:()=>{scene='play';}});
  it.push({label:'TUTORIAL',sub:'start here',fn:()=>startGame('tutorial')},
          {label:'TESTING ROOM',sub:'sandbox',fn:()=>startGame('test')},
          {label:'TEST LEVEL',sub:'5 parts // boss',fn:()=>startGame('level')},
          {label:'CONFIG',sub:'['+kn('panel')+']',fn:togglePanel});
  return it;
}
function startGame(n){loadLevel(n,false);}
function menuRects(){const n=menuItems().length,w=Math.min(400,W-80);return btnRects(n,W/2,H*.47,w,46,12);}
function menuKey(code){
  const n=menuItems().length;
  if(code==='ArrowUp'||code==='KeyW'){msel=(msel+n-1)%n;sfx('ui_move');}
  else if(code==='ArrowDown'||code==='KeyS'){msel=(msel+1)%n;sfx('ui_move');}
  else if(code==='Enter'||code==='Space'||code==='NumpadEnter'){sfx('ui_select');menuItems()[msel].fn();}
  else if(code==='Escape'&&started&&L)scene='play';
}
function menuStep(dt){
  if(!mfx.sh.length)for(let i=0;i<16;i++)mfx.sh.push({x:rnd(0,W),y:rnd(0,H),vx:rnd(-30,30),vy:rnd(-30,30),rot:rnd(0,TAU),vr:rnd(-.8,.8),type:['aimed','ring','spiral','none'][i%4],r:rnd(14,34)});
  for(const s of mfx.sh){s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vr*dt;if(s.x<-60)s.x=W+60;if(s.x>W+60)s.x=-60;if(s.y<-60)s.y=H+60;if(s.y>H+60)s.y=-60;}
  mfx.t-=dt;
  if(mfx.t<=0){mfx.t=2.4;const s=mfx.sh[Math.random()*mfx.sh.length|0],n=20,o=rnd(0,TAU);for(let i=0;i<n;i++)mfx.bl.push({x:s.x,y:s.y,vx:Math.cos(o+i*TAU/n)*110,vy:Math.sin(o+i*TAU/n)*110,l:7});}
  for(let i=mfx.bl.length-1;i>=0;i--){const b=mfx.bl[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;if(b.l<=0)mfx.bl.splice(i,1);}
}
function drawShape(type,x,y,r,rot){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.strokeStyle=ECOL[type];ctx.lineWidth=2;ctx.fillStyle='#000';
  if(type==='aimed')poly([[0,-r*1.2],[r*1.2,0],[0,r*1.2],[-r*1.2,0]]);
  else if(type==='ring'){const p=[];for(let i=0;i<8;i++)p.push([Math.cos(i*TAU/8)*r*1.1,Math.sin(i*TAU/8)*r*1.1]);poly(p);}
  else if(type==='spiral')poly([[r*1.3,0],[-r*.65,r*1.1],[-r*.65,-r*1.1]]);
  else{ctx.beginPath();ctx.rect(-r,-r,r*2,r*2);}
  ctx.fill();ctx.stroke();ctx.restore();
}
function drawMenu(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  // grid
  ctx.strokeStyle='rgba(0,240,255,.07)';ctx.lineWidth=1;ctx.beginPath();
  for(let x=0;x<W;x+=48){ctx.moveTo(x,0);ctx.lineTo(x,H);}
  const oy=(time*30)%48;for(let y=-48+oy;y<H;y+=48){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
  // heartbeat rings
  const pulse=(time*.5)%1;ctx.strokeStyle='rgba(255,42,109,'+(.25*(1-pulse))+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,H*.3,pulse*Math.max(W,H)*.6,0,TAU);ctx.stroke();
  ctx.globalAlpha=.55;for(const s of mfx.sh)drawShape(s.type,s.x,s.y,s.r,s.rot);ctx.globalAlpha=1;
  ctx.fillStyle=COL.r;ctx.beginPath();for(const b of mfx.bl)ctx.rect(b.x-3,b.y-3,6,6);ctx.fill();
  const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // title
  const fs=Math.min(104,W/7),gl=(time%3.7)<.14||Math.sin(time*1.7)>.985;
  titleText('DECAYING',W/2,H*.2,fs,'#fff',gl);titleText('SOUL',W/2,H*.2+fs*.95,fs,COL.y,gl);
  const lw=Math.min(W*.6,520)*(.6+.4*Math.sin(time*1.3)*.5+.2);ctx.strokeStyle=COL.y;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2-lw/2,H*.2+fs*1.18);ctx.lineTo(W/2+lw/2,H*.2+fs*1.18);ctx.stroke();
  txt('VECTOR ROGUELITE  //  A LIVING WORLD, DYING',W/2,H*.2+fs*1.18+22,12,'#8aa','center');
  // buttons
  const its=menuItems(),rs=menuRects();
  its.forEach((it,i)=>drawBtn(rs[i],it.label,i===msel,it.sub));
  txt('W/S + ENTER  //  MOUSE  //  ['+kn('panel')+'] CONFIG  //  ESC = MENU IN-GAME',W/2,H-24,11,'#667','center');
  scanOverlay();cursorUI();
}
// --- death
function glitchFx(g){
  ctx.setTransform(1,0,0,1,0,0);
  const n=Math.floor(6+g*26);
  for(let i=0;i<n;i++){const sy=Math.random()*cv.height,sh=(4+Math.random()*48*g)*DPR,off=(Math.random()-.5)*180*g*DPR;ctx.drawImage(cv,0,sy,cv.width,sh,off,sy,cv.width,sh);}
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<8*g;i++){ctx.fillStyle=Math.random()<.5?'rgba(255,42,109,.22)':'rgba(0,240,255,.22)';ctx.fillRect(0,Math.random()*cv.height,cv.width,(2+Math.random()*16)*DPR);}
  ctx.globalAlpha=.4*g;ctx.drawImage(cv,-10*g*DPR,0);ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
function deadRects(){const w=Math.min(340,W-80);return btnRects(3,W/2,H*.36+210,w,42,10);}
function deadAct(i){
  if(i===0)respawn();
  else if(i===1)loadLevel(curName,false);
  else{scene='menu';msel=0;}
}
function deadKey(code){
  if(code==='ArrowUp'||code==='KeyW'){dsel=(dsel+2)%3;sfx('ui_move');}
  else if(code==='ArrowDown'||code==='KeyS'){dsel=(dsel+1)%3;sfx('ui_move');}
  else if(code==='Enter'||code==='Space'||code==='NumpadEnter'){sfx('ui_select');deadAct(dsel);}
  else if(code==='Escape'){scene='menu';msel=0;}
}
function drawDeath(){
  const t=deathClock;
  if(t<1.9)glitchFx(t<1?t:clamp(1-(t-1)/.9,.1,1));
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const fa=clamp((t-.8)/.9,0,1);
  if(fa>0){ctx.fillStyle='rgba(0,0,0,'+fa+')';ctx.fillRect(0,0,W,H);}
  if(t>=1.9)drawDeathScreen(t-1.9);
}
function drawDeathScreen(a){
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.globalAlpha=.1;ctx.strokeStyle=COL.r;ctx.lineWidth=1;ctx.beginPath();for(let y=((time*20)%32);y<H;y+=32){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();ctx.globalAlpha=1;
  const al=clamp(a*3,0,1);ctx.globalAlpha=al;
  const fs=Math.min(76,W/9),gl=a<.5||(time%2.7)<.1;
  titleText('SIGNAL LOST',W/2,H*.2,fs,COL.r,gl);
  txt((L?L.title:'')+'  //  RUN TERMINATED',W/2,H*.2+30,13,'#9aa','center');
  const pw=Math.min(480,W-60),px=W/2-pw/2,py=H*.36;
  ctx.fillStyle='rgba(0,0,0,.75)';chamfer(px,py,pw,190,16);ctx.fill();ctx.strokeStyle=COL.r;ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=COL.r;ctx.fillRect(px,py,4,26);
  txt('RUN STATS',px+18,py+22,12,COL.r);
  const acc=stats.shots>0?Math.round(stats.hits/stats.shots*100):0,mm=Math.floor(stats.t/60),ss=Math.floor(stats.t%60);
  const rows=[['ENEMIES DESTROYED',stats.kills],['BULLETS FIRED',stats.shots],['ACCURACY',acc,'%'],['TIME ALIVE',null,mm+':'+String(ss).padStart(2,'0')],['DEATHS',stats.deaths]];
  rows.forEach((r,i)=>{
    const k=clamp((a-.3-i*.12)/.6,0,1);if(k<=0)return;
    const y=py+56+i*26,v=r[1]===null?r[2]:Math.round(r[1]*(1-Math.pow(1-k,3)))+(r[2]||'');
    ctx.globalAlpha=al*Math.min(1,k*3);txt(r[0],px+18,y,14,'#aab');txt(String(v),px+pw-18,y,18,'#fff','right');
    ctx.strokeStyle='rgba(255,255,255,.08)';ctx.beginPath();ctx.moveTo(px+18,y+8);ctx.lineTo(px+pw-18,y+8);ctx.stroke();
  });
  ctx.globalAlpha=al;
  const rs=deadRects(),lb=['RESPAWN  [ENTER]','RESTART LEVEL','MAIN MENU'],sb=['last checkpoint','from the top',''];
  rs.forEach((r,i)=>drawBtn(r,lb[i],i===dsel,sb[i],clamp((a-.9-i*.1)*4,0,1)));
  ctx.globalAlpha=1;
  scanOverlay();cursorUI();
}
