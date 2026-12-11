const $=s=>document.querySelector(s);
const WX={0:["☀️","Clear sky"],1:["🌤️","Mostly clear"],2:["⛅","Partly cloudy"],3:["☁️","Overcast"],45:["🌫️","Fog"],48:["🌫️","Rime fog"],
51:["🌦️","Light drizzle"],53:["🌦️","Drizzle"],55:["🌦️","Heavy drizzle"],56:["🌧️","Freezing drizzle"],57:["🌧️","Freezing drizzle"],
61:["🌧️","Light rain"],63:["🌧️","Rain"],65:["🌧️","Heavy rain"],66:["🌧️","Freezing rain"],67:["🌧️","Freezing rain"],
71:["🌨️","Light snow"],73:["🌨️","Snow"],75:["❄️","Heavy snow"],77:["🌨️","Snow grains"],
80:["🌦️","Rain showers"],81:["🌧️","Rain showers"],82:["⛈️","Violent showers"],85:["🌨️","Snow showers"],86:["🌨️","Snow showers"],
95:["⛈️","Thunderstorm"],96:["⛈️","Thunderstorm, hail"],99:["⛈️","Thunderstorm, hail"]};
const wx=c=>WX[c]||["❔","Unknown"];
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let units=LS.get("units")||{t:"celsius",w:"kmh",p:"mm"};
let place=LS.get("place")||{name:"Berlin",country:"Germany",latitude:52.52,longitude:13.41};
let data=null,timer=null;

/* units */
const imperial=()=>units.t==="fahrenheit"&&units.w==="mph"&&units.p==="inch";
function syncUnits(){
  $("#toggle").textContent=imperial()?"Switch to Metric":"Switch to Imperial";
  document.querySelectorAll("[data-u]").forEach(b=>b.setAttribute("aria-pressed",units[b.dataset.u]===b.dataset.v));
}
$("#ub").onclick=e=>{const o=$("#um").classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",o)};
document.addEventListener("click",e=>{if(!e.target.closest(".units"))$("#um").classList.remove("open");if(!e.target.closest(".field"))$("#sg").hidden=true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("#um").classList.remove("open");$("#sg").hidden=true}});
$("#toggle").onclick=()=>{units=imperial()?{t:"celsius",w:"kmh",p:"mm"}:{t:"fahrenheit",w:"mph",p:"inch"};changed()};
document.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{units[b.dataset.u]=b.dataset.v;changed()});
function changed(){LS.set("units",units);syncUnits();load()}

/* status */
function show(kind,title,msg,retry){
  const s=$("#status");s.hidden=false;$("#app").hidden=true;
  s.innerHTML=`<b></b><span></span>`;s.firstChild.textContent=title;s.lastChild.textContent=msg||"";
  if(retry){const r=document.createElement("button");r.className="btn";r.textContent="Try again";r.style.marginTop="14px";r.style.display="block";r.style.marginInline="auto";r.onclick=load;s.append(r)}
  s.className="status"+(kind==="load"?" sk":"");
}

/* search */
async function geocode(q){
  const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name="+encodeURIComponent(q));
  if(!r.ok)throw new Error("geo");
  return (await r.json()).results||[];
}
let st;
$("#q").addEventListener("input",e=>{
  clearTimeout(st);const q=e.target.value.trim();
  if(q.length<2){$("#sg").hidden=true;return}
  st=setTimeout(async()=>{try{renderSugg(await geocode(q))}catch{}},250);
});
function renderSugg(list){
  const ul=$("#sg");ul.innerHTML="";
  if(!list.length){ul.hidden=true;return}
  list.forEach(p=>{
    const li=document.createElement("li"),b=document.createElement("button"),sm=document.createElement("small");
    b.type="button";b.append(p.name+" ");sm.textContent=[p.admin1,p.country].filter(Boolean).join(", ");b.append(sm);
    b.onclick=()=>pick(p);li.append(b);ul.append(li);
  });
  ul.hidden=false;
}
function pick(p){place=p;LS.set("place",{name:p.name,country:p.country,latitude:p.latitude,longitude:p.longitude});$("#sg").hidden=true;$("#q").value="";load()}
$("#f").onsubmit=async e=>{
  e.preventDefault();const q=$("#q").value.trim();if(!q)return;
  show("load","Searching…");
  try{const l=await geocode(q);
    if(!l.length){show("err","No search result found","Check the spelling or try a nearby city.");return}
    pick(l[0]);
  }catch{show("err","Search failed","We couldn't reach the location service. Check your connection and try again.")}
};

/* weather */
async function load(){
  show("load","Loading weather…");
  const u=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,timezone:"auto",forecast_days:7,
    temperature_unit:units.t,wind_speed_unit:units.w,precipitation_unit:units.p,
    current:"temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code",
    hourly:"temperature_2m,weather_code",daily:"weather_code,temperature_2m_max,temperature_2m_min"});
  try{
    const r=await fetch("https://api.open-meteo.com/v1/forecast?"+u);
    if(!r.ok)throw new Error(r.status);
    data=await r.json();render();
  }catch{show("err","Something went wrong","We couldn't connect to the weather service. Check your connection and try again.",true)}
}
const deg=n=>Math.round(n)+"°";
const fmtDay=(s,o)=>new Date(s+"T12:00:00").toLocaleDateString("en-US",o);
function render(){
  const c=data.current,cu=data.current_units,d=data.daily;
  $("#status").hidden=true;$("#app").hidden=false;
  const [ic,label]=wx(c.weather_code);
  $("#hero").innerHTML=`<div><div class="place"></div><div class="date"></div><div class="date" id="lbl"></div></div><div class="temp"><span class="ico" aria-hidden="true">${ic}</span><span>${deg(c.temperature_2m)}</span></div>`;
  $("#hero .place").textContent=[place.name,place.country].filter(Boolean).join(", ");
  $("#hero .date").textContent=fmtDay(c.time.slice(0,10),{weekday:"long",month:"short",day:"numeric",year:"numeric"});
  $("#lbl").textContent=label;
  const stat=(k,v)=>`<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  $("#stats").innerHTML=stat("Feels like",deg(c.apparent_temperature))+stat("Humidity",c.relative_humidity_2m+cu.relative_humidity_2m)+
    stat("Wind",Math.round(c.wind_speed_10m)+" "+cu.wind_speed_10m)+stat("Precipitation",c.precipitation+" "+cu.precipitation);
  $("#days").innerHTML=d.time.map((t,i)=>`<div class="card day"><div class="n">${fmtDay(t,{weekday:"short"})}</div><div class="i" title="${wx(d.weather_code[i])[1]}">${wx(d.weather_code[i])[0]}</div><div class="t"><span>${deg(d.temperature_2m_max[i])}</span><span>${deg(d.temperature_2m_min[i])}</span></div></div>`).join("");
  const sel=$("#ds");sel.innerHTML=d.time.map((t,i)=>`<option value="${t}">${fmtDay(t,{weekday:"long"})}</option>`).join("");
  hourly();
}
function hourly(){
  const day=$("#ds").value,h=data.hourly,ul=$("#hrs");ul.innerHTML="";
  h.time.forEach((t,i)=>{
    if(!t.startsWith(day))return;
    const li=document.createElement("li"),hr=new Date(t).toLocaleTimeString("en-US",{hour:"numeric"});
    li.innerHTML=`<span class="i" aria-hidden="true">${wx(h.weather_code[i])[0]}</span><span class="h"></span><span></span>`;
    li.children[1].textContent=hr;li.children[2].textContent=deg(h.temperature_2m[i]);
    li.title=wx(h.weather_code[i])[1];ul.append(li);
  });
}
$("#ds").onchange=hourly;
syncUnits();load();
