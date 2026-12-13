'use strict';
/* ================= WEAPONS ================= */
// spread = half-angle in degrees (uniform). Close-range guns spread more, so far shots rarely land.
// Models are drawn as seen from ABOVE: rects [x,y,w,h(,accent)] along +x (barrel), centered on y=0.
const WEAPONS={
  pistol:  {name:'PISTOL',  rate:4.5,pellets:1,spread:3,  dmg:3,  auto:false,shake:.5,col:COL.w,muzzle:18,fl:1,
            rects:[[-3,-2.2,4,4.4],[0,-2.8,15,5.6],[15,-1.3,3,2.6]],lines:[[4,-1.6,12,-1.6],[4,1.6,12,1.6],[13,-2.8,13,2.8]]},
  smg:     {name:'SMG',     rate:15, pellets:1,spread:5.5,dmg:1.2,auto:true, shake:.3,col:COL.c,muzzle:26,fl:.8,
            rects:[[-9,-1.2,7,2.4],[-2,-3.2,16,6.4],[14,-2.3,6,4.6],[20,-1,6,2]],lines:[[2,-1.6,11,-1.6],[2,1.6,11,1.6],[16,-1.2,18,-1.2],[16,1.2,18,1.2]]},
  shotgun: {name:'SHOTGUN', rate:1.4,pellets:9,spread:11, dmg:1.6,auto:false,shake:4, col:COL.r,muzzle:36,fl:2.2,
            rects:[[-15,-3,7,6],[-8,-2.2,6,4.4],[-2,-3.2,12,6.4],[10,-1.4,26,2.8],[17,-3.8,9,7.6]],lines:[[-2,0,10,0],[19.5,-3.8,19.5,3.8],[22.5,-3.8,22.5,3.8]]},
  rifle:   {name:'RIFLE',   rate:8,  pellets:1,spread:1.6,dmg:2.2,auto:true, shake:.8,col:COL.y,muzzle:38,fl:1.2,
            rects:[[-12,-3,10,6],[-2,-2.8,14,5.6],[12,-2.4,14,4.8],[26,-1,12,2],[3,-1.6,14,3.2,COL.c]],lines:[[14,-2.4,14,2.4],[20,-2.4,20,2.4],[19,-1.6,19,1.6]]},
  marksman:{name:'MARKSMAN',rate:1.3,pellets:1,spread:.4, dmg:12, auto:false,shake:2.5,col:'#9d7bff',muzzle:47,fl:1.7,
            rects:[[-14,-3,12,6],[-2,-2.6,14,5.2],[12,-1.1,32,2.2],[44,-1.8,3,3.6],[0,-2.2,3,4.4,COL.c],[3,-1.7,17,3.4,COL.c],[20,-3,5,6,COL.c]],lines:[[30,-1.1,30,1.1],[36,-1.1,36,1.1]]}
};
for(const k in WEAPONS){const w=WEAPONS[k];let a=1e9,b=-1e9;for(const r of w.rects){a=Math.min(a,r[0]);b=Math.max(b,r[0]+r[2]);}w.cx=(a+b)/2;}
function drawGun(w,lw,col){
  for(const r of w.rects){ctx.beginPath();ctx.rect(r[0],r[1],r[2],r[3]);ctx.fillStyle='#000';ctx.fill();ctx.strokeStyle=col||r[4]||w.col;ctx.lineWidth=lw;ctx.stroke();}
  ctx.beginPath();for(const d of w.lines){ctx.moveTo(d[0],d[1]);ctx.lineTo(d[2],d[3]);}ctx.strokeStyle=col||w.col;ctx.lineWidth=lw*.6;ctx.stroke();
}
