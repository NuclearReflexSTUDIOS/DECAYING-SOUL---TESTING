'use strict';
/* ============ WEATHER: what it is like outside the player's window ============
   Asks the browser for a rough location, then Open-Meteo (free, no key, CC BY 4.0).
   Coordinates are rounded to about 10 km and are never stored. */
const WX={kind:null,time:null,status:'idle',at:0,sun:null};
const wxKind=code=>code>=95?'storm':(code>=71&&code<=77)||code===85||code===86?'snow':code>=51?'rain':code===45||code===48?'fog':code>=3?'cloudy':'sunny';
function clockTime(){const h=new Date().getHours();return h<6||h>=19?'night':h<8||h>=17?'dusk':'day';}
function sunTime(){
  if(!WX.sun)return null;
  const now=Date.now()/1000,[rise,set,isDay]=WX.sun;
  if(Math.abs(now-rise)<3000||Math.abs(now-set)<3000)return'dusk';
  return isDay?'day':'night';
}
function fetchWeather(force){
  if(WX.status==='asking'||(!force&&WX.status!=='idle'&&Date.now()-WX.at<9e5))return;
  if(WX.status==='denied'&&!force)return;
  WX.status='asking';WX.at=Date.now();
  const fail=s=>{WX.status=s;WX.kind=null;WX.sun=null;};
  if(!navigator.geolocation){fail('error');return;}
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{
      const u='https://api.open-meteo.com/v1/forecast?latitude='+pos.coords.latitude.toFixed(1)+'&longitude='+pos.coords.longitude.toFixed(1)
        +'&current=weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=auto&timeformat=unixtime';
      const r=await fetch(u);if(!r.ok)throw new Error(r.status);
      const j=await r.json();
      if(typeof j.current.weather_code!=='number')throw new Error('no data');
      WX.kind=wxKind(j.current.weather_code);
      WX.sun=j.daily&&j.daily.sunrise?[j.daily.sunrise[0],j.daily.sunset[0],j.current.is_day]:null;
      WX.status='ok';WX.at=Date.now();
    }catch(e){fail('error');}
  },e=>fail(e.code===1?'denied':'error'),{timeout:10000,maximumAge:6e5});
}
/* what the menu should actually show, after the overrides in settings */
const skyWeather=()=>SET.weather!=='auto'?SET.weather:WX.kind||'sunny';
const skyTime=()=>SET.time!=='auto'?SET.time:sunTime()||clockTime();
