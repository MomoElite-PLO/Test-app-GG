// A compact gameplay HUD. Reuse the actual registered action buttons rather
// than duplicating their callbacks; late plugins appear on the next menu open.
export const MENU_GROUPS=Object.freeze([
 {name:"Explore",items:[["btn-map","City map & GPS","Navigate to landmarks"],["plugin-btn-missions-activities","City activities","Find local challenges"],["plugin-btn-environment-living-city","World & graphics","Time, weather and rendering quality"]]},
 {name:"Customize",items:[["plugin-btn-player-wardrobe","Character studio","Outfits, skin, hair and accessories"],["plugin-btn-vehicles-motor-studio","Motor Studio","Preview and save vehicle builds"],["plugin-btn-weapons-arsenal","Arsenal & equipment","Weapon settings and upgrades"]]},
 {name:"Settings",items:[["plugin-btn-render3d","Camera & graphics","Camera mode and quality"],["plugin-btn-ui-controls","Touch & driving options","Steering inversion, sensitivity and camera"],["plugin-btn-ui-layout3d","Control layout","Position, size and handedness"],["btn-mute","Sound effects","Toggle game audio"],["plugin-btn-audio-walking","Street sound","Adjust street ambience and footsteps"],["plugin-btn-ios-haptics","iPhone haptics","Toggle touch feedback"]]}
]);
export function menuSections(actions){
 const byId=new Map(actions.map(a=>[a.id,a])),seen=new Set(),sections=[];
 for(const g of MENU_GROUPS){const entries=[];for(const [id,title,subtitle] of g.items){if(byId.has(id)){entries.push({id,title,subtitle});seen.add(id);}}if(entries.length)sections.push({name:g.name,entries});}
 const remaining=actions.filter(a=>!seen.has(a.id)&&a.id.startsWith("plugin-btn-")).map(a=>({id:a.id,title:a.label||a.id,subtitle:"Game module"}));if(remaining.length)sections.push({name:"More",entries:remaining});
 return sections;
}
export function compactStatus(player,lastChange,now){
 const health=Number.isFinite(player.hp)&&player.maxHp>0&&player.hp/player.maxHp<=.55;
 return {vitals:health||now-lastChange<4,pursuit:player.wanted>0};
}
export function startMenu({state,hud,input}){
 if(typeof document==="undefined")return {};
 const $=id=>document.getElementById(id),shell=$("game-shell"),status=$("hud-top-right"),radar=$("minimap-wrap"),actions=$("hud-actions"),registry=$("hud-plugin-actions");
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const sheet=el("link");sheet.rel="stylesheet";sheet.href=new URL("./startMenu.css?v=compact-hud-1",import.meta.url).href;document.head.append(sheet);shell.classList.add("vg35");
 const dock=el("nav","vg35-dock");dock.setAttribute("aria-label","Game quick actions");
 const start=el("button","vg35-start");start.type="button";start.setAttribute("aria-label","Open start menu");start.append(el("span","vg35-menu-icon","☰"),el("span","","START"));
 const weapon=$("active-weapon-pill"),weaponHome=weapon.parentNode;weapon.classList.add("vg35-weapon");weapon.setAttribute("aria-label","Open weapon wheel; swipe to change weapon");const weaponLabel=el("span","vg35-weapon-label","◉ WEAPONS");weapon.prepend(weaponLabel);
 dock.append(start,weapon);shell.append(dock);
 // Place status in normal layout immediately below the minimap, so varying
 // safe areas, GPS strings and orientation never require guessed offsets.
 const left=el("div","vg35-left");shell.append(left);left.append(radar,status);
 const clearInput=()=>{input.mobileReset?.();input.resetTouchMotion?.();input.keys?.clear();input.mouseDown=false;input.manualFiring=false;};
 function open(){
  clearInput();hud.closeAllModals();start.setAttribute("aria-expanded","true");const panel=el("section","vg35-menu"),hero=el("div","vg35-menu-hero");
  hero.append(el("span","vg35-kicker","VICE GRID VI"),el("strong","","MOTOR CITY"),el("small","","V4.1 · Free roam"));panel.append(hero);
  const stats=el("div","vg35-menu-stats");for(const [label,value] of [["CASH","$"+Math.floor(state.player.cash).toLocaleString()],["HEALTH",Math.ceil(state.player.hp)],["ARMOR",Math.ceil(state.player.armor)],["KO",state.player.kills]]){const stat=el("div");stat.append(el("small","",label),el("strong","",String(value)));stats.append(stat);}panel.append(stats);
  const resume=el("button","vg35-resume","RESUME GAME");resume.type="button";resume.addEventListener("click",()=>{hud.closePluginModal();start.focus();});panel.append(resume);
  const original=[$("btn-map"),$("btn-mute"),...registry.querySelectorAll("button")].filter(Boolean);
  for(const g of menuSections(original.map(b=>({id:b.id,label:b.textContent})))){const section=el("section","vg35-menu-section");section.append(el("h3","",g.name));const grid=el("div","vg35-menu-grid");
   for(const item of g.entries){const b=el("button","vg35-menu-entry");b.type="button";b.append(el("strong","",item.title),el("small","",item.subtitle));b.addEventListener("click",()=>{const target=$(item.id);if(!target||target.disabled)return;start.setAttribute("aria-expanded","false");hud.closePluginModal();target.click();if(item.id==="btn-mute")open();});grid.append(b);}section.append(grid);panel.append(section);}
  hud.openPluginModal("START MENU",panel);
  resume.focus({preventScroll:true});
 }
 start.addEventListener("click",open);
 // Registry and original actions stay in the DOM for keyboard/context supply.
 actions.setAttribute("aria-hidden","true");
 const modal=$("plugin-modal");
 start.setAttribute("aria-expanded","false");
 if(modal)start.setAttribute("aria-controls",modal.id);
 const observer=modal&&typeof MutationObserver!=="undefined"?new MutationObserver(()=>{
  if(!modal.classList.contains("hidden")||start.getAttribute("aria-expanded")!=="true")return;
  start.setAttribute("aria-expanded","false");
  if(modal.contains(document.activeElement))start.focus({preventScroll:true});
 }):null;
 observer?.observe(modal,{attributes:true,attributeFilter:["class"]});
 let hp=state.player.hp,armor=state.player.armor,lastChange=-Infinity;
 function update(){
  const p=state.player,now=state.time||0;
  if(p.hp!==hp||p.armor!==armor){hp=p.hp;armor=p.armor;lastChange=now;}
  const indicators=compactStatus(p,lastChange,now);
  status.classList.toggle("vg35-vitals",indicators.vitals);
  status.classList.toggle("vg35-pursuit",indicators.pursuit);
 }
 update();
 return {update,dispose(){observer?.disconnect();status.classList.remove("vg35-vitals","vg35-pursuit");sheet.remove();weaponLabel.remove();weapon.classList.remove("vg35-weapon");weaponHome.prepend(weapon);shell.append(radar,status);left.remove();dock.remove();actions.removeAttribute("aria-hidden");shell.classList.remove("vg35");}};
}
