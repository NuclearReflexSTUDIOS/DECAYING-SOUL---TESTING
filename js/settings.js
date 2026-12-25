'use strict';
/* ============ SETTINGS: everything the player can choose, remembered between visits ============ */
const SET={move:'compass',weather:'auto',time:'auto',glitch:true,sound:true,px:0};
try{Object.assign(SET,JSON.parse(localStorage.getItem('ds_settings')||'{}'));}catch(e){}
function saveSettings(){try{localStorage.setItem('ds_settings',JSON.stringify(SET));}catch(e){}}
CFG.volume=SET.sound?.7:0;
