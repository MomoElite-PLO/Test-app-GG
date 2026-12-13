import {setPlayerAppearance} from "./player.js";
import {ART_VERSION,OUTFITS,SKINS,HAIRS,HAIRSTYLES,FACES,BODIES,HATS,BEARDS,GLASSES,SHOES,appearanceHD} from "../render3d/characters/design.js";
import {CLIPS} from "../render3d/characters/animation.js";
import {openCharacterPreview} from "../render3d/characters/preview.js";
export function characterWardrobe(state,hud){
 if(typeof document==="undefined"||!hud?.registerHudAction)return null;
 return hud.registerHudAction({id:"player-wardrobe",label:"STYLE",onClick(){
 const panel=document.createElement("div");panel.style.cssText="display:grid;gap:10px;max-height:72dvh;overflow:auto;padding:8px;touch-action:pan-y;";
 const preview=document.createElement("canvas");preview.width=320;preview.height=340;preview.style.cssText="width:100%;max-width:320px;aspect-ratio:16/17;justify-self:center;background:#172839;border:1px solid #597789;border-radius:12px;touch-action:none;";panel.append(preview);
 const status=document.createElement("p");status.textContent="Loading 3D wardrobe…";status.style.cssText="font-size:12px;color:#a6c9d6;text-align:center;margin:0";panel.append(status);
 let controller=null;
 const change=p=>{const current=appearanceHD(state.player.appearance);setPlayerAppearance(state,{bodyColor:current.shirt,trimColor:current.accent,...p,hdStyle:1});controller?.refresh();};
 const app=state.player.appearance;
 function row(title,control){const l=document.createElement("label");l.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:42px";const t=document.createElement("span");t.textContent=title;l.append(t,control);panel.append(l);}
 function select(items,value,fn){const s=document.createElement("select");s.style.cssText="max-width:62%;min-height:40px;background:#1c2d43;color:#e8f6ff;border:1px solid #58728a;border-radius:6px;";for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;s.append(o);}s.value=String(value);s.addEventListener("change",()=>fn(s.value));return s;}
 const enumerated=arr=>arr.map((t,i)=>[i,t]),heading=t=>{const x=document.createElement("strong");x.textContent=t;x.style.cssText="color:#96eee3;font-size:13px;margin-top:6px;letter-spacing:.08em;";panel.append(x);};
 const swatch=(key,fallback)=>{const i=document.createElement("input");i.type="color";i.value=/^#[0-9a-f]{6}$/i.test(app[key]||"")?app[key]:fallback;i.addEventListener("change",()=>change({[key]:i.value}));return i;};
 const shirt=swatch("bodyColor",OUTFITS[0].shirt),trim=swatch("trimColor",OUTFITS[0].accent);const initial=appearanceHD(app);shirt.value=initial.shirt;trim.value=initial.accent;
 let hat;heading("OUTFIT");
 row("Collection",select(enumerated(OUTFITS.map(p=>p.name)),app.outfit||0,v=>{const p=OUTFITS[+v];change({outfit:+v,bodyColor:p.shirt,trimColor:p.accent,hat:"none",footwear:0});shirt.value=p.shirt;trim.value=p.accent;hat.value="none";}));
 row("Jacket / shirt",shirt);row("Accent",trim);row("Footwear",select(enumerated(SHOES),app.footwear||0,v=>change({footwear:+v})));
 heading("PERSONALIZE");
 row("Build",select(enumerated(BODIES),app.body??1,v=>change({body:+v})));row("Face",select(enumerated(FACES),app.face||0,v=>change({face:+v})));
 row("Skin tone",select(enumerated(SKINS.map((_,i)=>"Tone "+(i+1))),app.skin??1,v=>change({skin:+v})));
 row("Hairstyle",select(enumerated(HAIRSTYLES),app.hairStyle||0,v=>change({hairStyle:+v})));
 row("Hair color",select(enumerated(["Dark","Brown","Chestnut","Auburn","Golden","Blond","Copper","Silver"]),app.hair||0,v=>change({hair:+v})));
 row("Facial hair",select(enumerated(BEARDS),app.beard||0,v=>change({beard:+v})));row("Glasses",select(enumerated(GLASSES),app.glasses||0,v=>change({glasses:+v})));
 hat=select(HATS.map(t=>[t,t]),app.hat||"none",v=>change({hat:v}));row("Headwear",hat);
 heading("ANIMATION STUDIO");const animation=select(Object.keys(CLIPS).map(k=>[k,k.replace(/([A-Z])/g," $1")]),"idle",v=>controller?.setClip(v));row("Preview",animation);
 const note=document.createElement("small");note.textContent="Jump, crouch, landing and vault are animation previews only. Existing gameplay is unchanged.";panel.append(note);
 const exportButton=document.createElement("button");exportButton.type="button";exportButton.className="icon-btn";exportButton.textContent="VIEW MASTER GLB / LIVE";exportButton.addEventListener("click",()=>controller?.toggleAsset());panel.append(exportButton);
 hud.openPluginModal("CHARACTER STUDIO · HD "+ART_VERSION,panel);
 openCharacterPreview(preview,()=>state.player.appearance,status).then(c=>{controller=c;if(c)c.setClip(animation.value);});
 }});
}
