// Original procedural Canvas character art. Pure catalog; no asset downloads.
const skin=["#f2c5a1","#dca17c","#ba805c","#966044","#714735","#4e312a"];
const hair=["#222631","#422b26","#8b573d","#bf965c","#303940","#612f4e"];
const look=(name,shirt,pants,accent,style,hat="none",accessory="none")=>Object.freeze({name,shirt,pants,accent,style,hat,accessory});
export const civilianLooks=Object.freeze({
 ocean_beach:[look("Surfer","#51d7ce","#c6ad78","#f8f0d2","tank","none","sling"),look("Tourist","#ff846c","#e9d9b1","#ffe3aa","shirt","sunhat","bag"),look("Beach runner","#e5f66a","#33475a","#f7f9ee","tank","cap"),look("Resort guest","#f0ecdd","#65a8b7","#f3c96a","dress","sunhat","bag")],
 downtown:[look("Executive","#364760","#242f46","#e1eaf3","suit","none","case"),look("Office worker","#b8d6f0","#4b5265","#e0a76c","shirt","none","bag"),look("Designer","#db7ea9","#312a4d","#f3cc9e","coat","none","bag"),look("Courier","#48b8cd","#354354","#f5d56a","jacket","cap","pack")],
 little_havana:[look("Local resident","#eb9951","#38556b","#ffdfae","shirt"),look("Market vendor","#80c9a0","#6a4e49","#f5d579","shirt","cap","sling"),look("Streetwear","#b97fe8","#303345","#fbd4e8","hoodie","hood"),look("Evening stroll","#d55d74","#594061","#ffe3a2","dress","none","bag")],
 docks:[look("Dock worker","#eea64c","#354758","#f5eea8","vest","helmet"),look("Mechanic","#66869c","#343b4c","#9ec4d1","jacket","cap"),look("Supervisor","#d0d762","#354b59","#fff1b1","vest","helmet","case"),look("Warehouse worker","#a88c70","#344c54","#e4cdb0","shirt","none","pack")],
 suburbs:[look("Neighborhood local","#a4c792","#46556c","#e7dabf","shirt"),look("Jogger","#ef8f9f","#454258","#f5f6fc","tank","cap"),look("Casual hoodie","#7c95d9","#3b4559","#d2e3ff","hoodie","hood"),look("Weekend shopper","#e7cba5","#90677b","#fff3d8","coat","none","bag")]
});
export const factionLooks=Object.freeze({
 gang:[look("Violet crew","#7950b7","#302e46","#f47bd9","hoodie","hood"),look("Magenta crew","#b64c8d","#352a43","#fa9bd4","tank","bandana","chain"),look("Night crew","#35334d","#24263a","#b784f5","jacket","cap","chain"),look("Street crew","#a257d5","#453b56","#f7cf80","vest","bandana"),look("Vice crew","#7648a0","#33354c","#f492bc","shirt","none","chain"),look("Neon crew","#523c77","#292b3b","#c9a0ff","hoodie","hood")],
 police:[look("Patrol officer","#344b72","#26354c","#a7c8fa","uniform","cap"),look("Traffic officer","#455e86","#2c3c52","#e5c779","uniform","cap"),look("Field officer","#385675","#29374e","#b6d7f3","uniform","none"),look("Sergeant","#263a5b","#252f43","#e7c87a","uniform","cap")],
 swat:[look("Tactical unit","#303d4c","#252e3b","#75dbe6","armor","helmet"),look("Heavy unit","#424b55","#292d38","#a6bbcf","armor","helmet"),look("Response unit","#333d45","#252c36","#f3c77b","armor","helmet")]
});
export const playerLooks=Object.freeze([
 look("Neon runner","#00cbdc","#29364e","#ff4fd8","jacket"),look("Midnight","#34436b","#20283b","#8ae5ff","coat"),look("Ocean drive","#f3aa59","#365c73","#71e1d7","shirt","cap"),look("Vice classic","#df5a9b","#3c3852","#ffe29a","jacket"),look("Street sport","#81d7a0","#394353","#e6f6ae","tank","cap"),look("Executive","#e0d9cf","#353d4f","#bd91fa","suit")
]);
export const DIRECTIONS=8;
export function facing8(angle){return ((Math.round((Number.isFinite(angle)?angle:0)/(Math.PI/4))%8)+8)%8;}
function hash(n){let x=(n|0)^0x9e3779b9;x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;}
export function npcLook(type,id,district){
 const n=hash(id||0),pool=factionLooks[type]||civilianLooks[district]||civilianLooks.suburbs;
 return {...pool[n%pool.length],skin:skin[(n>>>8)%skin.length],hair:hair[(n>>>16)%hair.length]};
}
export function playerLook(appearance={}){
 const idx=Number.isInteger(appearance.outfit)&&appearance.outfit>=0&&appearance.outfit<playerLooks.length?appearance.outfit:0;
 const p=playerLooks[idx],valid=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
 return {...p,shirt:valid(appearance.bodyColor,p.shirt),accent:valid(appearance.trimColor,p.accent),skin:skin[Number.isInteger(appearance.skin)&&appearance.skin>=0&&appearance.skin<skin.length?appearance.skin:1],hair:hair[Number.isInteger(appearance.hair)&&appearance.hair>=0&&appearance.hair<hair.length?appearance.hair:0],hat:["none","cap","hood","helmet","sunhat","bandana","crown"].includes(appearance.hat)?appearance.hat:p.hat};
}
export const weaponArt=Object.freeze({
 pistol:[19,4,"sidearm"],silenced:[23,4,"sidearm"],smg:[22,5,"compact"],pump:[29,5,"long"],sawedoff:[23,6,"compact"],m4:[29,5,"long"],sniper:[34,5,"scope"],minigun:[28,9,"heavy"],rpg:[31,8,"launcher"],flamethrower:[27,7,"heavy"],vortex:[30,9,"energy"],arcstorm:[28,8,"energy"]
});
