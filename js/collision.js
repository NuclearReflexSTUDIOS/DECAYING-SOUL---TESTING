'use strict';
/* ================= COLLISION / RAYS ================= */
function pushOut(o,r){
  for(let it=0;it<3;it++){
    let moved=false;
    const x0=Math.floor((o.x-r)/T),x1=Math.floor((o.x+r)/T),y0=Math.floor((o.y-r)/T),y1=Math.floor((o.y+r)/T);
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
      if(!solid(tx,ty))continue;
      const nx=clamp(o.x,tx*T,tx*T+T),ny=clamp(o.y,ty*T,ty*T+T);
      let dx=o.x-nx,dy=o.y-ny;const d2=dx*dx+dy*dy;
      if(d2>=r*r)continue;
      let ux,uy,push;
      if(d2<1e-6){
        const l=o.x-tx*T,rr=tx*T+T-o.x,t=o.y-ty*T,b=ty*T+T-o.y,m=Math.min(l,rr,t,b);
        if(m===l){ux=-1;uy=0;}else if(m===rr){ux=1;uy=0;}else if(m===t){ux=0;uy=-1;}else{ux=0;uy=1;}
        push=m+r;
      }else{const d=Math.sqrt(d2);ux=dx/d;uy=dy/d;push=r-d;}
      o.x+=ux*push;o.y+=uy*push;
      const vn=o.vx*ux+o.vy*uy;if(vn<0){o.vx-=vn*ux;o.vy-=vn*uy;}
      moved=true;
    }
    if(!moved)break;
  }
}
function rayWall(ox,oy,dx,dy,max){
  let cx=Math.floor(ox/T),cy=Math.floor(oy/T);
  if(solid(cx,cy))return 0;
  const sx=dx>0?1:-1,sy=dy>0?1:-1;
  const tdx=dx!==0?Math.abs(T/dx):1e9,tdy=dy!==0?Math.abs(T/dy):1e9;
  let tmx=dx!==0?((dx>0?(cx+1)*T-ox:ox-cx*T)/Math.abs(dx)):1e9;
  let tmy=dy!==0?((dy>0?(cy+1)*T-oy:oy-cy*T)/Math.abs(dy)):1e9;
  let t=0;
  while(t<max){
    if(tmx<tmy){t=tmx;tmx+=tdx;cx+=sx;}else{t=tmy;tmy+=tdy;cy+=sy;}
    if(solid(cx,cy))return Math.min(t,max);
  }
  return max;
}
function rayCircle(ox,oy,dx,dy,cx,cy,r){
  const fx=cx-ox,fy=cy-oy,b=fx*dx+fy*dy;if(b<0)return -1;
  const d2=fx*fx+fy*fy-b*b;if(d2>r*r)return -1;
  return b-Math.sqrt(r*r-d2);
}
const losClear=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;return rayWall(a.x,a.y,dx/d,dy/d,d)>=d-1;};
function wallContact(){
  let sx=0,sy=0,n=0,run=false;
  for(let i=0;i<8;i++){
    const a=i*TAU/8,dx=Math.cos(a),dy=Math.sin(a),tx=Math.floor((P.x+dx*(P.r+5))/T),ty=Math.floor((P.y+dy*(P.r+5))/T);
    if(solid(tx,ty)){sx+=dx;sy+=dy;n++;if(tileAt(tx,ty)===4||tileAt(Math.floor((P.x+dx*(P.r+5)+P.vx*.06)/T),Math.floor((P.y+dy*(P.r+5)+P.vy*.06)/T))===4)run=true;}
  }
  if(!n)return null;const l=Math.hypot(sx,sy);if(l<.01)return null;
  return{nx:sx/l,ny:sy/l,run};
}
