import { getActiveVehicle } from "../vehicles/vehicles.js";
import { getActiveWeapon, selectWeapon } from "../weapons/selection.js";
import { ammoRemaining } from "../weapons/sandboxSettings.js";
import { getDistrictAt } from "../map/districts.js";

const byId=id=>document.getElementById(id);
function node(tag,cls,text=""){
  const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e;
}
function action(text,title,fn){
  const b=node("button","vg-action",text);b.type="button";b.title=title;b.setAttribute("aria-label",title);b.addEventListener("click",fn);return b;
}
function write(el,value){value=String(value);if(el.textContent!==value)el.textContent=value;}
function ammo(state,w){const n=ammoRemaining(state,w.id);return n===Infinity?"∞":String(n);}
export function mountPremiumHud({state,events,input}){
  if(typeof document==="undefined")return {};
  const shell=byId("game-shell");if(!shell)return {};
  const style=node("link");style.rel="stylesheet";style.href=new URL("./premium.css",import.meta.url).href;document.head.append(style);
  shell.classList.add("vg-premium");
  const status=byId("hud-top-right"),wanted=byId("wanted-stars"),weaponWrap=byId("weapon-bar-wrap"),drawer=byId("weapon-drawer"),grid=byId("weapon-grid");
  const carButton=byId("btn-mobile-car"),prompt=byId("interact-prompt");
  function activateVehicle(){if(prompt.classList.contains("vg-interact-action"))input.justPressedCar=true;}
  function keyActivate(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();activateVehicle();}}
  prompt.addEventListener("click",activateVehicle);prompt.addEventListener("keydown",keyActivate);
  const heat=node("div","vg-heat","VCPD · CLEAR");heat.setAttribute("aria-live","polite");wanted.after(heat);
  const amount=node("div","vg-cash-change");amount.hidden=true;status.append(amount);
  const district=node("div","vg-district-entry");district.hidden=true;district.setAttribute("aria-live","polite");shell.append(district);
  const vehicle=node("section","vg-vehicle-hud");vehicle.hidden=true;vehicle.setAttribute("aria-label","Vehicle dashboard");
  const vehicleName=node("strong","vg-vehicle-name"),gauge=node("div","vg-speed-gauge"),speed=node("span","vg-speed-value"),unit=node("small","","u/s");
  gauge.append(speed,unit);const condition=node("div","vg-condition"),conditionFill=node("span"),conditionText=node("small","vg-condition-text");condition.append(conditionFill);
  const exit=action("EXIT","Exit vehicle",()=>{input.justPressedCar=true;});
  vehicle.append(vehicleName,gauge,condition,conditionText,exit);shell.append(vehicle);
  const weaponTitle=node("div","vg-weapon-title","QUICK EQUIP");
  const ammoLabel=node("span","vg-ammo","∞");byId("active-weapon-pill").append(ammoLabel);
  let previous=state.player.weaponIndex,active=state.player.weaponIndex;
  const wheel=action("WHEEL","Open weapon selection wheel",()=>drawer.classList.toggle("hidden"));
  const quick=action("SWAP","Switch to last equipped conventional weapon",()=>selectWeapon(state,previous));
  const quickRow=node("div","vg-quick-row");quickRow.append(wheel,quick);weaponWrap.append(quickRow);
  const cards=[...grid.children];
  grid.classList.add("vg-wheel");grid.setAttribute("aria-label","Choose a weapon");
  const center=node("div","vg-wheel-center"),centerName=node("strong"),centerRole=node("small"),centerAmmo=node("span");
  center.append(weaponTitle,centerName,centerRole,centerAmmo);grid.append(center);
  const cardInfo=cards.map((card,i)=>{
    const w=state.weapons[i],angle=-Math.PI/2+i*Math.PI*2/cards.length;
    card.style.setProperty("--wx",(50+39*Math.cos(angle))+"%");
    card.style.setProperty("--wy",(50+39*Math.sin(angle))+"%");
    const key=node("span","vg-wheel-key",w.key),name=node("strong","vg-wheel-name",w.short),count=node("small","vg-wheel-ammo");
    card.replaceChildren(key,name,count);card.title=w.name+" · "+w.role;card.setAttribute("aria-label",w.name+" "+w.role);return {card,w,count};
  });
  let cashBefore=state.player.cash,hpBefore=state.player.hp,armorBefore=state.player.armor,delta=0,damageUntil=0,cashUntil=0,districtUntil=0;
  let districtName=getDistrictAt(state.player.x,state.player.y).name;
  const off=events.on("weapon:changed",({index,weapon})=>{if(weapon.id===state.weapons[index]?.id&&index!==active){previous=active;active=index;}});
  function update(){
    const p=state.player,w=getActiveWeapon(state),car=getActiveVehicle(state),t=state.time;
    shell.classList.toggle("vg-driving",!!car);
    const movingWanted=p.wanted>0&&p.wantedDecayTimer<=0;
    write(heat,p.wanted===0?"VCPD · CLEAR":movingWanted?"HEAT FALLING ↓":"VCPD · PURSUIT");
    wanted.classList.toggle("vg-cooling",movingWanted);
    wanted.setAttribute("aria-label","Wanted level "+p.wanted+" of 5"+(movingWanted?", decreasing":""));
    if(p.cash!==cashBefore){delta=t<cashUntil?delta+p.cash-cashBefore:p.cash-cashBefore;cashBefore=p.cash;cashUntil=t+2.5;write(amount,(delta>=0?"+$":"−$")+Math.abs(Math.round(delta)).toLocaleString("en-US"));amount.classList.toggle("vg-negative",delta<0);}
    amount.hidden=t>=cashUntil;
    if(p.hp<hpBefore||p.armor<armorBefore)damageUntil=t+.35;
    hpBefore=p.hp;armorBefore=p.armor;status.classList.toggle("vg-damaged",t<damageUntil);
    const current=getDistrictAt(p.x,p.y).name;
    if(current!==districtName){districtName=current;districtUntil=t+2.5;write(district,current);}
    district.hidden=t>=districtUntil;
    vehicle.hidden=!car;
    if(car){
      write(vehicleName,car.name);write(speed,Math.round(Math.abs(car.speed)));
      gauge.style.setProperty("--speed",Math.min(1,Math.abs(car.speed)/Math.max(1,car.maxSpeed))*100+"%");
      const pct=Math.max(0,Math.min(100,car.hp/Math.max(1,car.maxHp)*100));conditionFill.style.width=pct+"%";write(conditionText,"CONDITION "+Math.round(pct)+"%");
    }
    const canInteract=!!car||state.vehicles.some(v=>!v.wrecked&&Math.hypot(v.x-p.x,v.y-p.y)<58);
    prompt.classList.toggle("vg-interact-action",canInteract);if(canInteract){prompt.setAttribute("role","button");prompt.tabIndex=0;}else{prompt.removeAttribute("role");prompt.removeAttribute("tabindex");}
    write(carButton,car?"EXIT":"CAR");carButton.setAttribute("aria-label",car?"Exit vehicle":"Enter nearby vehicle");
    write(ammoLabel,ammo(state,w));write(centerName,w.name);write(centerRole,w.role);write(centerAmmo,"AMMO "+ammo(state,w));
    if(!drawer.classList.contains("hidden"))for(const {card,w:slot,count} of cardInfo){const selected=w.id===slot.id;card.classList.toggle("active",selected);card.setAttribute("aria-pressed",String(selected));write(count,ammo(state,slot));}
  }
  update();
  return {update,dispose(){
    off();prompt.removeEventListener("click",activateVehicle);prompt.removeEventListener("keydown",keyActivate);prompt.classList.remove("vg-interact-action");prompt.removeAttribute("role");prompt.removeAttribute("tabindex");style.remove();shell.classList.remove("vg-premium","vg-driving");status.classList.remove("vg-damaged");wanted.classList.remove("vg-cooling");
    for(const e of [heat,amount,district,vehicle,ammoLabel,quickRow,center])e.remove();
    grid.classList.remove("vg-wheel");
    for(const {card,w} of cardInfo){card.style.removeProperty("--wx");card.style.removeProperty("--wy");card.replaceChildren(node("h3","",w.key+". "+w.name),node("div","w-role",w.role),node("p","",w.description));}
    write(carButton,"CAR");
  }};
}
