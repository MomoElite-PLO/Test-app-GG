// Original Vice Coastal character art. Scene units intentionally preserve V2.3 scale.
export const ART_VERSION="3.1.0";
export const HEIGHT=2.38;
export const SKINS=["#F1D0B5","#E6B78F","#D5A17C","#BE895F","#A66E4B","#8A5438","#6B422E","#493026"];
export const HAIRS=["#211E21","#382B25","#62442F","#90643E","#C0A06A","#D7BD90","#9C5140","#A3A6AD"];
export const HAIRSTYLES=["Side sweep","Textured crop","Curly top","Close cut","Pompadour","Wavy part","Buzz","Long sweep","High fade","Soft curls","Slick back","Bun"];
export const FACES=["Oval","Square","Soft","Angular","Long","Round","Defined","Broad"];
export const BODIES=["Slim","Average","Athletic","Broad"];
export const OUTFITS=[
 {name:"Vice Original",style:"bomber",shirt:"#22B8B5",pants:"#343945",accent:"#F2E5D0",shoe:"#F3F3ED"},
 {name:"Midnight Runner",style:"hoodie",shirt:"#20252E",pants:"#39404D",accent:"#7865A5",shoe:"#ADB3BD"},
 {name:"Ocean Drive",style:"tropical",shirt:"#EF8979",pants:"#E7D1AE",accent:"#4F9D99",shoe:"#F2EBDB"},
 {name:"Vice Classic",style:"varsity",shirt:"#B83D4F",pants:"#42678D",accent:"#F1E1C8",shoe:"#DADDE1"},
 {name:"Street Athlete",style:"sport",shirt:"#EC9148",pants:"#344153",accent:"#E1E7EB",shoe:"#248D9C"},
 {name:"Downtown Executive",style:"suit",shirt:"#27354B",pants:"#27354B",accent:"#F3E9D8",shoe:"#463B35"},
 {name:"Coastal Walk",style:"casual",shirt:"#334e4c",pants:"#3d3835",accent:"#667369",shoe:"#414744"}
];
export const HATS=["none","cap","hood","helmet","sunhat","bandana","crown","beanie"];
export const SHOES=["Outfit default","Classic sneaker","High top","Runner","Loafer","Boot","Canvas","Deck shoe"];
export const BEARDS=["Clean","Stubble","Short beard","Goatee","Moustache","Full beard"];
export const GLASSES=["None","Aviator","Round","Square","Sport"];
const hex=(v,d)=>typeof v==="string"&&/^#[a-f0-9]{6}$/i.test(v)?v:d;
const idx=(v,n,d=0)=>Number.isInteger(v)&&v>=0&&v<n?v:d;
export function appearanceHD(a={},npc=null){
 if(!a||typeof a!=="object")a={};
 const i=idx(a.outfit,OUTFITS.length),base=OUTFITS[i],modern=a.hdStyle===1;
 const body=idx(a.body,4,1),face=idx(a.face,8),hairStyle=idx(a.hairStyle,12),skin=idx(a.skin,8,1),hair=idx(a.hair,8),foot=idx(a.footwear,8);
 // Preserve deliberate old custom colors. Migrate only the legacy factory defaults.
 const shirt=(!modern&&i===0&&["#00f0ff","#00cbdc"].includes(String(a.bodyColor).toLowerCase()))?base.shirt:hex(a.bodyColor,base.shirt);
 const accent=(!modern&&i===0&&String(a.trimColor).toLowerCase()==="#ff4fd8")?base.accent:hex(a.trimColor,base.accent);
 if(npc){const footwear=idx(npc.footwear,8,1);return {...base,...npc,style:({jacket:"bomber",coat:"coat",shirt:"casual",tank:"tank",vest:"vest",uniform:"uniform",armor:"armor",dress:"dress",skirt:"skirt",suit:"suit",hoodie:"hoodie",apron:"apron",coverall:"coverall",sport:"sport",varsity:"varsity"})[npc.style]||"bomber",shoe:["#343943","#e8e3d6","#303b50","#4c8ca5","#594338","#393e43","#d5b999","#eee1c8"][footwear],body:idx(npc.body,4,1),face:idx(npc.face,8),hairStyle:idx(npc.hairStyle,12),beard:idx(npc.beard,6),glasses:idx(npc.glasses,5),footwear,hat:HATS.includes(npc.hat)?npc.hat:"none"};}
 return {...base,shirt,accent,skin:SKINS[skin],hair:HAIRS[hair],body,face,hairStyle,beard:idx(a.beard,6),glasses:idx(a.glasses,5),footwear:foot,shoe:foot?["", "#f4eee2","#303b50","#4c8ca5","#594338","#393e43","#d5b999","#eee1c8"][foot]:base.shoe,hat:HATS.includes(a.hat)?a.hat:"none"};
}
export function lodFor(distance,quality,previous=0){
 const a=quality===0?12:quality===1?22:30,b=quality===0?27:quality===1?44:57;
 if(previous===0)return distance>a+2?distance>b+3?2:1:0;
 if(previous===1)return distance<a-2?0:distance>b+3?2:1;
 return distance<a-2?0:distance<b-3?1:2;
}
