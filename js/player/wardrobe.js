import { playerLooks, playerLook } from "./characterArt.js";
import { drawHumanoid, CHARACTER_ART_VERSION } from "./characterVisuals.js";
import { setPlayerAppearance } from "./player.js";
export function characterWardrobe(state,hud){
 if(typeof document==="undefined"||!hud?.registerHudAction)return null;
 return hud.registerHudAction({id:"player-wardrobe",label:"STYLE",onClick(){
  const panel=document.createElement("div");panel.style.cssText="display:grid;gap:12px;max-height:65dvh;overflow:auto;padding:8px;";
  const preview=document.createElement("canvas");preview.width=240;preview.height=190;preview.style.cssText="width:100%;max-width:240px;align-self:center;justify-self:center;background:#101b2a;border:1px solid #536779;border-radius:12px;";panel.append(preview);
  const description=document.createElement("p");description.textContent="Select a look, colors and headwear. Changes save with your existing profile.";panel.append(description);
  function redraw(){const c=preview.getContext("2d");c.clearRect(0,0,240,190);c.save();c.translate(120,112);c.scale(3.1,3.1);const actor={x:0,y:0,radius:15,angle:Math.PI/2,speed:235,appearance:state.player.appearance};drawHumanoid(c,actor,0,{player:true,appearance:playerLook(actor.appearance),pose:{heading:Math.PI/2,aim:Math.PI/2,step:0,bob:0,hit:0,recoil:0,exit:1}});c.restore();}
  const row=(title,control)=>{const l=document.createElement("label");l.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:42px;";const t=document.createElement("span");t.textContent=title;l.append(t,control);panel.append(l);};
  const select=(items,value,fn)=>{const s=document.createElement("select");s.style.cssText="max-width:62%;min-height:38px;background:#1c2d43;color:#e8f6ff;border:1px solid #58728a;border-radius:6px;";items.forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;s.append(o);});s.value=String(value);s.addEventListener("change",()=>{fn(s.value);redraw();});return s;};
  const change=p=>setPlayerAppearance(state,p),app=state.player.appearance;
  const color=(key,fallback)=>{const i=document.createElement("input");i.type="color";i.value=/^#[0-9a-f]{6}$/i.test(app[key]||"")?app[key]:fallback;i.addEventListener("change",()=>{change({[key]:i.value});redraw();});return i;};
  const shirt=color("bodyColor","#00cbdc"),trim=color("trimColor","#ff4fd8");
  let hat;
  row("Outfit",select(playerLooks.map((p,i)=>[i,p.name]),app.outfit||0,v=>{const p=playerLooks[+v];change({outfit:+v,bodyColor:p.shirt,trimColor:p.accent,hat:p.hat});shirt.value=p.shirt;trim.value=p.accent;hat.value=p.hat;}));
  row("Jacket / shirt",shirt);row("Accent",trim);
  row("Skin tone",select(Array.from({length:6},(_,i)=>[i,"Tone "+(i+1)]),app.skin??1,v=>change({skin:+v})));
  row("Hair color",select(["Dark","Brown","Chestnut","Blond","Slate","Plum"].map((t,i)=>[i,t]),app.hair??0,v=>change({hair:+v})));
  hat=select(["none","cap","hood","helmet","sunhat","bandana","crown"].map(t=>[t,t]),app.hat||"none",v=>change({hat:v}));row("Headwear",hat);
  redraw();hud.openPluginModal("CHARACTER STYLE · ART "+CHARACTER_ART_VERSION,panel);
 }});
}
