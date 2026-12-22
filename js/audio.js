'use strict';
/* =====================================================================
   AUDIO: layered, fully synthesized SFX (no audio files).
   Every effect is a stack of several layers (click + crack + body + sub
   thump + grit + reverb tail + mechanical bits) so nothing is a single tone.
   Entry point: sfx(name, worldX?, worldY?, volumeMul?)
   ===================================================================== */
let AC=null,MG=null,COMP=null,REVIN=null,NB=null,AMB=null;
const Vc={vol:1,pan:0,pr:1};          // per-call volume / pan / pitch multiplier
const distCache={};
function distCurve(k){
  if(distCache[k])return distCache[k];
  const n=512,c=new Float32Array(n);
  for(let i=0;i<n;i++){const x=i/(n/2)-1;c[i]=(1+k)*x/(1+k*Math.abs(x));}
  return distCache[k]=c;
}
function makeIR(dur,decay){
  const sr=AC.sampleRate,len=Math.floor(sr*dur),b=AC.createBuffer(2,len,sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}
  return b;
}
function audioInit(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;return;}
  COMP=AC.createDynamicsCompressor();
  COMP.threshold.value=-16;COMP.knee.value=20;COMP.ratio.value=7;COMP.attack.value=.003;COMP.release.value=.2;
  MG=AC.createGain();MG.gain.value=CFG.volume;MG.connect(COMP);COMP.connect(AC.destination);
  // reverb send
  REVIN=AC.createGain();
  const cv_=AC.createConvolver();cv_.buffer=makeIR(1.8,2.8);
  const rg=AC.createGain();rg.gain.value=.42;REVIN.connect(cv_);cv_.connect(rg);rg.connect(MG);
  // shared noise buffer
  NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);
  const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // ambient drone: two detuned saws + filtered noise, breathing LFO
  const o1=AC.createOscillator(),o2=AC.createOscillator(),lp=AC.createBiquadFilter(),AG=AC.createGain();
  o1.type=o2.type='sawtooth';o1.frequency.value=41;o2.frequency.value=41.4;
  lp.type='lowpass';lp.frequency.value=150;lp.Q.value=3;
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.07;lg.gain.value=70;lfo.connect(lg);lg.connect(lp.frequency);
  const ns=AC.createBufferSource(),nf=AC.createBiquadFilter(),ng=AC.createGain();
  ns.buffer=NB;ns.loop=true;nf.type='bandpass';nf.frequency.value=420;nf.Q.value=.8;ng.gain.value=.5;
  o1.connect(lp);o2.connect(lp);lp.connect(AG);ns.connect(nf);nf.connect(ng);ng.connect(AG);
  AG.gain.value=0;AG.connect(MG);
  o1.start();o2.start();lfo.start();ns.start();
  AMB=AG;
}
function audioUpdate(mul){
  if(!AC)return;
  MG.gain.value=CFG.volume;
  AMB.gain.setTargetAtTime((mul===undefined?1:mul)*CFG.ambience*.09,AC.currentTime,.35);
}

/* ---- layer builders ---- */
function route(node,o){
  if(Vc.pan!==0&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=Vc.pan;node.connect(p);node=p;}
  const dry=o.dry===undefined?1:o.dry,wet=o.wet||0;
  if(dry>0){if(dry<1){const g=AC.createGain();g.gain.value=dry;node.connect(g);g.connect(MG);}else node.connect(MG);}
  if(wet>0){const w=AC.createGain();w.gain.value=wet;node.connect(w);w.connect(REVIN);}
}
// oscillator layer: type, start freq, end freq (exp sweep), duration, volume, delay, options {dist,wet,dry,det,a}
function osc(type,f0,f1,dur,vol,del=0,o={}){
  const t=AC.currentTime+del+.001,os=AC.createOscillator(),g=AC.createGain();
  os.type=type;os.frequency.setValueAtTime(Math.max(18,f0*Vc.pr),t);os.frequency.exponentialRampToValueAtTime(Math.max(18,f1*Vc.pr),t+dur);
  if(o.det)os.detune.value=o.det;
  const v=Math.max(.0002,vol*Vc.vol);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  os.connect(g);let last=g;
  if(o.dist){const sh=AC.createWaveShaper();sh.curve=distCurve(o.dist);last.connect(sh);last=sh;}
  route(last,o);os.start(t);os.stop(t+dur+.05);
}
// noise layer: duration, volume, filter type, f0->f1 sweep, Q, delay, options
function nz(dur,vol,type,f0,f1,Q=.8,del=0,o={}){
  const t=AC.currentTime+del+.001,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=NB;f.type=type;f.frequency.setValueAtTime(Math.max(30,f0),t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);f.Q.value=Q;
  const v=Math.max(.0002,vol*Vc.vol);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);let last=g;
  if(o.dist){const sh=AC.createWaveShaper();sh.curve=distCurve(o.dist);last.connect(sh);last=sh;}
  route(last,o);s.start(t,Math.random()*1.2);s.stop(t+dur+.05);
}
const click=(vol,del=0,hf=4000)=>nz(.014,vol,'highpass',hf,hf*1.6,.7,del);
const tail=(dur,vol,f0,del=.02)=>nz(dur,vol,'lowpass',f0,180,.4,del,{wet:1,dry:.18});
const metal=(vol,del,f)=>{nz(.05,vol,'bandpass',f,f*.7,7,del);osc('square',f*.5,f*.18,.06,vol*.4,del,{dist:3});};

/* ---- the effects ---- */
const S={
  /* weapons: every shot = transient click + crack body + sub thump + grit + sizzle + reverb tail */
  shot_pistol(){
    click(.8,0,3200);nz(.14,.9,'bandpass',4200,700,.7);nz(.05,.3,'highpass',7500,3500,.7);
    osc('square',520,110,.09,.35,0,{dist:3});osc('sine',190,48,.2,.95);osc('sawtooth',330,70,.14,.3,0,{dist:5});
    tail(.55,.38,2300);
  },
  shot_smg(){
    click(.55,0,4500);nz(.07,.7,'bandpass',5000,1600,.8);osc('square',700,200,.05,.25,0,{dist:4});
    osc('sine',155,62,.09,.65);osc('sawtooth',260,90,.06,.2,0,{dist:4});tail(.3,.22,2800);
  },
  shot_shotgun(){
    click(1,0,2500);nz(.3,1,'lowpass',5200,260,.6);nz(.12,.8,'bandpass',3300,600,.5);nz(.06,.4,'highpass',8000,4000,.7);
    osc('sine',115,26,.45,1.15);osc('sawtooth',210,40,.3,.5,0,{dist:8});osc('square',92,40,.18,.4,0,{dist:6});
    tail(1.1,.5,2400,.03);
    metal(.5,.36,2400);metal(.55,.5,1500);osc('sine',210,120,.08,.3,.52);   // pump action
  },
  shot_rifle(){
    click(.9,0,5000);nz(.1,.9,'bandpass',6000,900,.8);nz(.18,.5,'lowpass',3600,500,.6);
    osc('sine',140,40,.18,.85);osc('sawtooth',380,75,.12,.35,0,{dist:6});osc('square',1400,300,.04,.18);
    tail(.75,.36,2600);
  },
  shot_marksman(){
    click(1,0,6500);nz(.05,1,'highpass',9500,5000,.7);                       // sonic crack
    nz(.35,1,'lowpass',4600,150,.6);nz(.12,.7,'bandpass',2800,500,.7);
    osc('sine',95,22,.7,1.35);osc('sawtooth',170,30,.5,.6,0,{dist:10});osc('sine',2600,2400,.4,.12,.01);
    tail(1.7,.55,3000,.04);
    metal(.55,.5,1800);metal(.6,.68,2600);osc('sine',200,120,.08,.3,.8);     // bolt cycle
  },
  hit(){
    if(Math.random()<.5){nz(.05,.5,'bandpass',2600,1400,2);osc('sawtooth',260,110,.07,.3,0,{dist:3});osc('sine',1700,900,.04,.18);}
    else{nz(.06,.55,'bandpass',1800,900,2.5);osc('square',420,160,.06,.25,0,{dist:4});osc('sine',110,60,.08,.35);}
    click(.35,0,3500);
  },
  ricochet(){
    nz(.04,.35,'highpass',6000,3000,.8);osc('sine',3200,1400,.06,.14);
    if(Math.random()<.4)osc('sine',rnd(2400,4000),900,.28,.1,.03,{wet:.5});
  },
  kill(){
    nz(.7,.9,'lowpass',5200,70,.6);osc('sine',105,24,.7,1.1);nz(.18,.8,'bandpass',1400,300,1.2);osc('sawtooth',240,38,.45,.5,0,{dist:9});
    for(let i=0;i<4;i++)nz(.09,.35,'bandpass',rnd(500,1500),300,3,.03+i*.05+rnd(0,.04));          // wet gore splats
    for(let i=0;i<3;i++)osc('sine',rnd(1800,4200),rnd(900,1800),.1,.1,.08+i*.06);                 // debris pings
    tail(1.3,.4,2200,.05);
  },
  kill_big(){
    for(let k=0;k<6;k++){
      const d=k*.26,m=1-k*.1;
      nz(.7,.9*m,'lowpass',5200,70,.6,d);osc('sine',105-k*8,24,.7,1.2*m,d);nz(.18,.8*m,'bandpass',1400,300,1.2,d);osc('sawtooth',240,38,.45,.5*m,d,{dist:9});
      for(let i=0;i<3;i++)nz(.09,.35,'bandpass',rnd(500,1500),300,3,d+.03+i*.05);
    }
    osc('sine',70,16,2.4,1.5,0);osc('sawtooth',600,40,1.8,.5,0,{dist:12});nz(2.6,.6,'lowpass',900,60,.8,0,{wet:.6});
    for(let i=0;i<12;i++)nz(.04,.35,'bandpass',rnd(800,6000),rnd(300,3000),2,.4+i*.08+rnd(0,.05));
    for(let i=0;i<6;i++)osc('sine',rnd(1800,4800),rnd(900,2000),.2,.12,1.2+i*.12,{wet:.5});
    tail(2.4,.55,2500,.1);
  },
  /* enemy volleys */
  e_aimed(){osc('square',1100,260,.09,.2,0,{dist:2});osc('triangle',700,300,.12,.18);nz(.03,.3,'highpass',5000,3000,.7);osc('sine',220,110,.08,.25);},
  e_ring(){nz(.4,.5,'bandpass',300,2600,1.2);osc('sine',90,45,.3,.5);osc('sawtooth',160,520,.3,.18,0,{dist:3});osc('square',880,1320,.08,.12,.15);tail(.5,.2,1800);},
  e_spiral(){osc('square',1500,700,.04,.1);nz(.02,.12,'highpass',6000,4000);osc('sine',400,200,.05,.08);},
  boss_fan(){osc('sawtooth',300,90,.25,.4,0,{dist:5});osc('sine',100,40,.3,.7);nz(.2,.5,'bandpass',2500,500,.8);osc('square',1500,400,.1,.2);tail(.6,.25,2000);},
  boss_ring(){osc('sine',70,28,.6,1.1);nz(.7,.6,'lowpass',1800,120);nz(.5,.4,'bandpass',200,3000,1);osc('sawtooth',110,330,.5,.25,0,{dist:6});tail(1,.3,1500);},
  boss_burst(){osc('square',500,200,.05,.18,0,{dist:3});nz(.03,.2,'bandpass',3000,1500,2);osc('sine',90,50,.06,.25);},
  boss_phase(){
    for(let i=0;i<4;i++)osc('square',i%2?440:330,i%2?430:320,.2,.3,i*.2,{dist:2});                  // klaxon
    osc('sine',120,20,1.4,1.4);nz(1,.6,'bandpass',100,5000,1.5);
    osc('sawtooth',90,45,1.2,.5,0,{dist:12,det:-15});osc('sawtooth',92,47,1.2,.5,0,{dist:12,det:15});
    for(let i=0;i<6;i++)nz(.04,.4,'highpass',3000,6000,.8,.1+i*.1);tail(1.6,.4,2200,.1);
  },
  boss_intro(){
    osc('sine',40,70,2,1,0);osc('sawtooth',55,110,2,.4,0,{dist:4});nz(1.8,.4,'lowpass',100,1500,1);
    osc('sine',80,20,1.5,1.5,.9);nz(.6,.8,'lowpass',3000,100,.6,.9);osc('sawtooth',200,30,1,.5,.9,{dist:10});
    for(let i=0;i<8;i++)nz(.03,.4,'highpass',3000,5000,.8,.2+i*.11+rnd(0,.04));tail(2.2,.45,2000,.9);
  },
  /* player */
  hurt(){
    osc('sine',130,35,.4,1.25);nz(.25,.9,'lowpass',3500,150,.6);osc('sawtooth',420,60,.35,.5,0,{dist:10});nz(.15,.5,'bandpass',1200,500,2);
    osc('sine',60,40,.15,.8,.25);osc('sine',60,40,.15,.6,.4);nz(.5,.2,'highpass',5000,3000,.5,.1);
  },
  death(){
    for(let i=0;i<10;i++)osc('square',600*Math.pow(.78,i),500*Math.pow(.78,i),.08,.22,i*.07,{dist:6});   // stepped glitch fall
    osc('sine',90,18,1.8,1.5,.1);nz(1,.7,'lowpass',5000,60,.5,0,{wet:.6});osc('sawtooth',220,30,1.4,.5,0,{dist:14});
    for(let i=0;i<18;i++)nz(.04,.35,'bandpass',rnd(800,6000),rnd(300,3000),2,i*.055+rnd(0,.03));          // static
    nz(1.2,.4,'lowpass',200,4000,.6,1,{wet:1,dry:.2});osc('sine',55,45,1.6,.5,1);
  },
  death_screen(){osc('sine',110,98,2,.45,0,{wet:.8});osc('sine',165,150,2,.25,0,{det:7,wet:.8});nz(.12,.5,'highpass',3000,6000,.8);osc('sine',60,40,.9,.7);},
  dash(){
    nz(.34,.8,'bandpass',250,4200,1.4);nz(.25,.5,'highpass',2000,7000,.7,.04);osc('sawtooth',110,420,.22,.3,0,{dist:3});
    osc('sine',200,1000,.2,.4);osc('sine',1500,3500,.12,.12,.08);osc('sine',120,50,.12,.5);
  },
  pad(){
    osc('sawtooth',140,1300,.4,.35,0,{dist:4});osc('sine',280,2400,.35,.3);nz(.35,.7,'bandpass',500,5000,1.5);osc('sine',100,40,.2,.8);
    osc('square',1500,3000,.15,.12,.1);nz(.1,.4,'highpass',4000,8000,.7,.3);
  },
  wr(){nz(.1,.3,'bandpass',2800,2000,5);nz(.07,.25,'highpass',6500,4500,.8);osc('sawtooth',90,70,.09,.12,0,{dist:5});if(Math.random()<.4)osc('sine',rnd(3000,5000),rnd(2000,3000),.05,.08);},
  fall(){
    osc('sine',700,35,1,.45);osc('sawtooth',300,25,.9,.3,0,{dist:4});nz(1,.5,'bandpass',3000,100,.8);
    osc('sine',70,25,.4,.9,.6);tail(.6,.35,2000,.6);
  },
  step(){nz(.05,.18,'lowpass',700,250,.8);osc('sine',120,70,.05,.15);click(.1,0,2000);},
  graze(){osc('sine',3400,1800,.06,.1);nz(.05,.12,'highpass',6000,3000,.7);},
  casing(){osc('sine',rnd(3500,5500),rnd(2500,3500),.07,.08);osc('triangle',rnd(5500,7000),4000,.05,.04,.03);},
  /* items / world */
  pick_weapon(){click(.7,0,3000);metal(.6,0,1800);osc('sine',140,70,.12,.5);metal(.7,.1,2600);osc('sine',900,1400,.1,.15,.14);},
  drop(){
    osc('sine',130,55,.15,.8);nz(.1,.5,'lowpass',1500,300,.8);
    for(let i=0;i<3;i++)nz(.03,.3,'bandpass',rnd(2000,4000),rnd(1000,2000),5,.1+i*.07+rnd(0,.03));osc('square',rnd(600,1200),300,.04,.1,.12);
  },
  swap(){nz(.1,.4,'bandpass',800,3500,2);click(.5,.05,3000);osc('square',900,400,.05,.15);},
  heal(){
    [523,659,784,1046].forEach((f,i)=>osc('sine',f,f*1.01,.5,.22,i*.07,{wet:.3}));
    osc('sine',130,130,.4,.3);nz(.4,.2,'highpass',6000,9000,.7,.1,{wet:.6});osc('triangle',1568,1568,.3,.12,.25,{wet:.5});
  },
  key_pick(){
    [880,1108,1318,1760].forEach((f,i)=>{osc('triangle',f,f,.18,.25,i*.06);osc('sine',f*2,f*2,.12,.08,i*.06+.02);});
    nz(.5,.25,'highpass',7000,10000,.7,0,{wet:.8});osc('sine',220,110,.2,.4);
  },
  key_reveal(){osc('sine',500,2000,.5,.2);osc('triangle',1000,3000,.5,.12,.1);osc('sine',2400,2400,.8,.1,.4,{wet:1});nz(.6,.3,'highpass',3000,9000,.7,0,{wet:.8});},
  door(){
    osc('square',700,300,.05,.3);osc('sine',90,50,.15,.8);nz(.04,.6,'bandpass',2000,1500,6);
    osc('sine',70,40,.18,.8,.1);nz(.05,.5,'bandpass',1200,900,6,.1);
    osc('sawtooth',70,190,.55,.25,.15,{dist:3});nz(.55,.3,'bandpass',300,1200,3,.15);nz(.5,.3,'highpass',5000,3000,.6,.2,{wet:.4});
    osc('sine',784,784,.4,.2,.5);osc('sine',1175,1175,.5,.2,.6,{wet:.6});
  },
  checkpoint(){
    [220,277,330].forEach(f=>osc('sawtooth',f,f,.5,.13,0,{dist:2,wet:.5}));
    nz(.4,.3,'bandpass',500,4000,1.2);osc('sine',1320,1320,.6,.2,.1,{wet:.8});osc('sine',110,55,.3,.6);
  },
  respawn(){                                                           // timed to the 1.2s respawn animation
    osc('sawtooth',60,600,.75,.35,0,{dist:3,wet:.3});osc('sine',100,1500,.75,.3);nz(.75,.55,'bandpass',200,6000,1.4);
    for(let i=0;i<10;i++)osc('sine',900+i*140,900+i*140,.03,.15,.35+i*.045);                                 // scan-line ticks
    for(let i=0;i<5;i++)nz(.05,.3,'highpass',3000+i*500,7000,.7,.05+i*.12);                                   // converge zaps
    osc('sine',110,26,.7,1.2,.86);nz(.5,.8,'lowpass',4000,200,.6,.86);                                        // landing impact
    [523,659,784].forEach((f,i)=>osc('square',f,f,.5+i*.05,.17,.86,{wet:.7}));nz(.9,.4,'highpass',4000,9000,.6,.86,{wet:1});
  },
  heartbeat(){osc('sine',58,38,.18,.5);osc('sine',58,38,.2,.35,.2);},
  blip(){osc('sine',300,1200,.15,.12);nz(.05,.15,'highpass',4000,7000,.7);},

  /* ---- 3D test additions ---- */
  jump(){nz(.09,.3,'bandpass',600,2400,1.2);osc('triangle',220,520,.12,.28);osc('sine',120,60,.08,.4);},
  land(){nz(.1,.4,'lowpass',900,200,.8);osc('sine',95,45,.12,.7);click(.2,0,1800);},
  slide(){nz(.45,.4,'bandpass',2400,500,1.6);nz(.3,.2,'highpass',5000,3000,.7);osc('sawtooth',80,45,.35,.2,0,{dist:4});},
  slash(){nz(.16,.7,'bandpass',1200,7000,2.2);nz(.1,.3,'highpass',5000,9000,.7,.03);osc('sine',2600,1500,.22,.09,.04,{wet:.4});osc('triangle',320,110,.1,.2);},
  iaido(){osc('sine',3200,3150,.6,.14,0,{wet:.9});nz(.05,.8,'highpass',7000,9000,.7);nz(.3,.8,'bandpass',900,8000,2,.06);osc('sine',90,30,.5,1,.08);osc('sawtooth',500,60,.3,.3,.08,{dist:8});tail(.9,.35,3000,.08);},
  heavy(){nz(.34,.75,'bandpass',180,1800,1.4);osc('sine',150,45,.3,.6);osc('sawtooth',70,140,.25,.2,0,{dist:4});},
  slam(){osc('sine',85,22,.6,1.4);nz(.5,1,'lowpass',3200,90,.6);nz(.2,.6,'bandpass',1500,300,.8);osc('sawtooth',120,30,.35,.45,0,{dist:10});for(let i=0;i<5;i++)nz(.05,.3,'bandpass',rnd(700,2600),400,3,.08+i*.05);tail(1.1,.45,1800,.04);},
  bow(){click(.6,0,3000);osc('triangle',240,70,.18,.6);osc('square',900,200,.05,.2,0,{dist:3});nz(.2,.4,'bandpass',3500,900,1.4,.01);osc('sine',130,50,.14,.6);},
  boom(){osc('sine',110,28,.5,1.2);nz(.5,.9,'lowpass',4000,100,.6);nz(.15,.6,'bandpass',1800,400,1);tail(1,.45,2400,.04);},
  reload(){metal(.45,0,1600);metal(.4,.22,2600);click(.5,.44,3000);osc('sine',180,90,.08,.35,.44);osc('sine',1200,1600,.06,.08,.5);},
  coin(){osc('square',rnd(1500,1700),2400,.06,.08);osc('sine',2600,3100,.09,.1,.03);},
  hitmark(){click(.45,0,5200);osc('square',1900,1100,.035,.12);},
  talk(){osc('square',rnd(420,640),rnd(420,640),.035,.07);},
  /* ui */
  ui_move(){osc('square',1200,1300,.025,.09);click(.2,0,4000);},
  ui_select(){osc('square',400,400,.07,.2);osc('square',600,600,.09,.2,.06);osc('sine',1200,1800,.15,.15,.1);nz(.12,.3,'bandpass',800,4000,1.5);},
  ui_start(){
    osc('sawtooth',80,700,.5,.3,0,{dist:3});osc('sine',100,30,.5,1);nz(.5,.5,'bandpass',200,5000,1.3);
    [523,659,784,1046].forEach((f,i)=>osc('square',f,f,.3,.14,.3+i*.06,{wet:.6}));nz(.6,.3,'highpass',5000,9000,.7,.3,{wet:.8});
  }
};
const SMIN={coin:45,hitmark:40,talk:45,slide:150,land:90,boom:60,hit:25,ricochet:45,kill:30,wr:85,e_spiral:45,e_aimed:70,graze:60,casing:35,boss_burst:55,step:60,hurt:100,ui_move:30,heal:100};
const NOPITCH={ui_move:1,ui_select:1,ui_start:1,heal:1,key_pick:1,key_reveal:1,checkpoint:1,heartbeat:1,respawn:1,death:1,death_screen:1,boss_phase:1,boss_intro:1,door:1};
const SLAST={};
const LIS={x:0,z:0};
function sfx(name,x,z,v){
  if(!AC||CFG.volume<=0||!S[name])return;
  const now=performance.now();
  if(now-(SLAST[name]||0)<(SMIN[name]||0))return;
  SLAST[name]=now;
  let vol=v===undefined?1:v,pan=0;
  if(x!==undefined){
    const d=Math.hypot(x-LIS.x,z-LIS.z);
    vol*=Math.pow(clamp(1-d/90,0,1),1.3);pan=clamp((x-LIS.x)/30,-.8,.8);
    if(vol<.03)return;
  }
  Vc.vol=vol;Vc.pan=pan;Vc.pr=NOPITCH[name]?1:rnd(.95,1.05);
  try{S[name]();}catch(e){console.error('sfx '+name,e);}
}
