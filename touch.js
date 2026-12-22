'use strict';
/* ============ TOUCH: joystick on the left, buttons on the right ============ */
function goFullscreen(){
  try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();
    if(p)p.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});}catch(e){}
}
(function(){
  const pad=$('touch'),joy=$('joy'),knob=joy.firstElementChild;
  function enable(){
    TOUCH.on=true;document.body.classList.add('touch');pad.hidden=false;
    $('start').querySelector('.dim').textContent='Drag left to run, buttons on the right. Works best sideways.';
  }
  if(TOUCH.on)enable();
  else addEventListener('touchstart',function f(){enable();resize();removeEventListener('touchstart',f);},{passive:true});

  /* every finger is tracked by its own pointer id, so you can run, aim and jump at once */
  function drag(el,down,move,up){
    let id=null;
    el.addEventListener('pointerdown',e=>{
      if(id!==null||e.target!==el||!down(e))return;
      e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id);}catch(_){}audioInit();
    });
    el.addEventListener('pointermove',e=>{if(e.pointerId===id&&move)move(e);});
    const end=e=>{if(e.pointerId===id){id=null;up&&up(e);}};
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
    addEventListener('blur',()=>{if(id!==null){id=null;up&&up();}});
  }
  // left half: a joystick appears where your thumb lands. right half: turns the camera
  let ox=0,oy=0,lx=0,ly=0,mode='';
  const fingers={};
  pad.addEventListener('pointerdown',e=>{
    if(e.target!==pad)return;
    e.preventDefault();audioInit();
    const left=e.clientX<innerWidth*.45;
    if(left&&Object.values(fingers).some(f=>f.left))return;
    fingers[e.pointerId]={left,x:e.clientX,y:e.clientY};
    try{pad.setPointerCapture(e.pointerId);}catch(_){}
    if(left){joy.hidden=false;joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px';knob.style.transform='';}
  });
  pad.addEventListener('pointermove',e=>{
    const f=fingers[e.pointerId];if(!f)return;
    if(f.left){
      let dx=e.clientX-f.x,dy=e.clientY-f.y;const d=Math.hypot(dx,dy),k=d>50?50/d:1;dx*=k;dy*=k;
      knob.style.transform=`translate(${dx}px,${dy}px)`;
      if(d>10){stick.x=dx/50;stick.y=-dy/50;}else stick.x=stick.y=0;
    }else{mouse.dx+=(e.clientX-f.x)*1.3;mouse.dy+=(e.clientY-f.y)*.8;f.x=e.clientX;f.y=e.clientY;}
  });
  const lift=e=>{const f=fingers[e.pointerId];if(!f)return;if(f.left){stick.x=stick.y=0;joy.hidden=true;}delete fingers[e.pointerId];};
  pad.addEventListener('pointerup',lift);pad.addEventListener('pointercancel',lift);
  addEventListener('blur',()=>{for(const k in fingers)delete fingers[k];stick.x=stick.y=0;joy.hidden=true;});

  const button=(id,down,up,move)=>{const b=$(id);drag(b,e=>{b.classList.add('down');down(e);return true;},move,()=>{b.classList.remove('down');up&&up();});};
  const key=(id,code)=>button(id,()=>{pressed[code]=true;keys[code]=true;},()=>{keys[code]=false;});
  key('tJump','Space');key('tDash','ShiftLeft');key('tSlide','KeyC');key('tReload','KeyR');key('tUse','KeyE');
  button('tAtk',e=>{ox=e.clientX;oy=e.clientY;mouse.l=true;mouse.lp=true;},()=>{mouse.l=false;TOUCH.aim=null;},
    e=>{const dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy);TOUCH.aim=d>18?{x:dx/d,y:dy/d}:null;});
  button('tSpc',()=>{mouse.r=true;mouse.rp=true;},()=>{if(mouse.r)mouse.rr=true;mouse.r=false;});
  $('tPause').addEventListener('pointerdown',e=>{e.preventDefault();setPaused(true);});

  // the talk button only shows up when there is someone to talk to
  setInterval(()=>{
    if(!TOUCH.on)return;
    const near=started&&(SHOP.near||D.open||SHOP.open);
    $('tUse').hidden=!near;$('tUse').textContent=D.open||SHOP.open?'OK':SHOP.near===NPCS[1]?'SHOP':'TALK';
    $('tReload').hidden=!WEP[W.cur].mag;
  },120);
})();
