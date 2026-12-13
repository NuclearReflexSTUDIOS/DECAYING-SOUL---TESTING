'use strict';
/* ================= PANEL ================= */
const panel=document.getElementById('panel');
function togglePanel(){panel.classList.toggle('hidden');document.getElementById('hk').textContent='['+kn('panel')+']';}
const SL=[['shotVolume','Enemy volume',.2,2.5,.1],['enemyBulletMul','Bullet speed',.4,2,.05],['enemySpeed','Enemy move',.2,2.5,.1],
  ['nearEnemyR','Near radius',40,260,5],['boostTime','Dash time',.1,.6,.01],['gunSwing','Gun swing',6,40,1],['zoom','Zoom',.5,1.6,.05],['volume','Master volume',0,1.5,.05],['ambience','Ambience',0,2,.1]];
(function(){
  const box=document.getElementById('sliders');
  for(const [k,label,mn,mx,st] of SL){
    const r=document.createElement('div');r.className='sl';
    r.innerHTML='<span>'+label+'</span><input type="range" min="'+mn+'" max="'+mx+'" step="'+st+'"><span></span>';
    const inp=r.children[1],val=r.children[2];inp.value=CFG[k];val.textContent=(+CFG[k]).toFixed(2);
    inp.oninput=()=>{CFG[k]=+inp.value;val.textContent=(+inp.value).toFixed(2);saveCfg();};
    box.appendChild(r);
  }
  const sp=document.getElementById('spawn');
  for(const k in WEAPONS){const b=document.createElement('button');b.className='sp';b.textContent=WEAPONS[k].name;b.onclick=()=>{spawnItem(k);b.blur();};sp.appendChild(b);}
  const hb=document.createElement('button');hb.className='hl';hb.textContent='+ HEALTH';hb.onclick=()=>{spawnItem('health');hb.blur();};sp.appendChild(hb);
  panel.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{loadLevel(b.dataset.lv,false);b.blur();});
  document.getElementById('rst').onclick=e=>{loadLevel(curName,false);e.target.blur();};
  document.getElementById('rb').onclick=()=>{binds=JSON.parse(JSON.stringify(DEFB));saveBinds();refreshBinds();};
})();
function refreshBinds(){
  const box=document.getElementById('binds');box.innerHTML='';
  for(const [a,label] of ACTIONS){
    const r=document.createElement('div');r.className='bd';r.innerHTML='<span>'+label+'</span>';
    for(let s=0;s<2;s++){
      const b=document.createElement('button');const c=capture&&capture.a===a&&capture.s===s;
      b.textContent=c?'PRESS…':keyName(binds[a][s]);if(c)b.className='cap';
      b.onclick=()=>{capture={a,s};refreshBinds();};r.appendChild(b);
    }
    box.appendChild(r);
  }
  document.getElementById('hk').textContent='['+kn('panel')+']';
}
refreshBinds();
