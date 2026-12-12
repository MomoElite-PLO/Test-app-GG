import { markShot } from "./characterVisuals.js";
import { characterWardrobe } from "./wardrobe.js";
export const features=[{id:"player:character-art",init({state,events,hud}){
 const off=events.on("player:shoot",()=>markShot(state.player,state.time));
 const wardrobe=characterWardrobe(state,hud);
 return {dispose(){off();wardrobe?.remove();}};
}}];
