import { makeArsenalMenu } from "./arsenalMenu.js";
import { getActiveWeapon } from "./selection.js";
import { ammoRemaining } from "./sandboxSettings.js";
export const features=[{
  id:"weapons:arsenal",
  init({state,events,hud}){
    if(!state||!hud||!events||typeof document==="undefined")return {};
    const button=hud.registerHudAction({id:"weapons-arsenal",label:"ARSENAL",onClick(){hud.openPluginModal("COMBAT ARSENAL",makeArsenalMenu(state,hud));}});
    const sync=()=>{
      const w=getActiveWeapon(state),n=ammoRemaining(state,w.id),label=n!==Infinity?"ARSENAL · "+n:w.energy?"ARSENAL · "+w.key:"ARSENAL";
      const title=w.name+" · Ammo: "+(n===Infinity?"unlimited":n);
      if(button.textContent!==label)button.textContent=label;
      if(button.title!==title){button.title=title;button.setAttribute("aria-label",title+"; open combat arsenal");}
    };
    const off=events.on("weapon:changed",sync);sync();
    return {update:sync,dispose(){off();button.remove();}};
  },
}];
