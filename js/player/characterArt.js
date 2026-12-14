// Original procedural Canvas character art. Pure catalog; no asset downloads.
const skin=["#f2c5a1","#dca17c","#ba805c","#966044","#714735","#4e312a"];
const hair=["#222631","#422b26","#8b573d","#bf965c","#303940","#612f4e"];
const look=(name,shirt,pants,accent,style,hat="none",accessory="none")=>Object.freeze({name,shirt,pants,accent,style,hat,accessory});
// Original district wardrobe: 40 civilians and 20 faction looks. Clothing and
// occupation are independent of skin tone, face shape and other personal traits.
export const civilianLooks=Object.freeze({
 ocean_beach:[
 look("Surfer","#5EC8C1","#E7D1AE","#F2EBDB","tank","none","sling"),
 look("Tourist","#F08A80","#F4D6A4","#4F9D99","shirt","sunhat","camera"),
 look("Beach jogger","#67A5D6","#344153","#F4E6CB","sport","cap","watch"),
 look("Hotel guest","#F0ECDF","#81B1BA","#D8AD70","dress","sunhat","bag"),
 look("Lifeguard","#D45E54","#37495B","#F5E7CB","tank","cap","radio"),
 look("Café worker","#F2E5D0","#526B67","#418E85","apron","none","none"),
 look("Vacationer","#EACB76","#77AEB3","#F3ECDD","shirt","none","sunglasses"),
 look("Street performer","#876AA6","#36435B","#E7B46D","jacket","beanie","case")],
 downtown:[
 look("Executive","#34445E","#27354B","#E3E4E1","suit","none","case"),
 look("Office worker","#B9CBD8","#4B5265","#E6CF9E","shirt","none","bag"),
 look("Courier","#4C6D78","#354354","#E6BD72","jacket","cap","pack"),
 look("Businesswoman","#8194A8","#34445E","#F1E4D7","skirt","none","case"),
 look("Designer","#B59A78","#3D4058","#F1DDC6","coat","none","glasses"),
 look("Student","#7986B4","#425A78","#E1E7EB","hoodie","none","pack"),
 look("Street vendor","#699D88","#544C46","#E5D4B5","apron","cap","none"),
 look("Upscale shopper","#C7A0A6","#5A5269","#E9DAC6","dress","none","bag")],
 little_havana:[
 look("Market vendor","#62A58C","#6A4E49","#EAC26B","apron","cap","sling"),
 look("Local resident","#D86B52","#38556B","#F1DDC6","shirt"),
 look("Musician","#956FAD","#303345","#EAC26B","jacket","beanie","case"),
 look("Restaurant employee","#F1DDC6","#514B49","#D86B52","apron"),
 look("Shopper","#EAC26B","#594061","#62A58C","dress","none","bag"),
 look("Café visitor","#6EA2A8","#BFA58A","#F1DDC6","shirt","none","glasses"),
 look("Delivery worker","#BE805E","#34475B","#F1DDC6","jacket","cap","pack"),
 look("Fashionable pedestrian","#B97FE8","#303345","#FBD4E8","hoodie","hood","chain")],
 docks:[
 look("Dock worker","#D8A03C","#354758","#F5EEA8","vest","helmet"),
 look("Mechanic","#56636E","#343B4C","#9EC4D1","coverall","cap","tools"),
 look("Warehouse worker","#748476","#344C54","#E4CDB0","shirt","none","pack"),
 look("Forklift operator","#E57843","#343D46","#F7E9BC","vest","helmet","radio"),
 look("Supervisor","#E4C96A","#354B59","#FFF1B1","vest","helmet","case"),
 look("Truck driver","#9A795F","#405369","#DFD5C2","jacket","cap","none"),
 look("Security guard","#475D72","#343D46","#ACBCCB","uniform","cap","radio"),
 look("Technician","#7498A8","#485563","#E6CC90","coverall","helmet","tools")],
 suburbs:[
 look("Jogger","#A6C4D5","#454258","#F5F6FC","sport","cap","watch"),
 look("Neighborhood resident","#729B83","#46556C","#F0ECE3","shirt"),
 look("Gardener","#D4BDA1","#566951","#E7DCC8","vest","sunhat","tools"),
 look("Dog walker","#A78DAB","#43556A","#E8D6C0","jacket","none","sling"),
 look("Casual shopper","#E7CBA5","#90677B","#FFF3D8","dress","none","bag"),
 look("Student","#7C95D9","#3B4559","#D2E3FF","hoodie","hood","pack"),
 look("Homeowner","#F0ECE3","#758E80","#A6C4D5","shirt","none","glasses"),
 look("Delivery worker","#C78167","#4F6073","#F3DDA7","jacket","cap","pack")]
});
export const factionLooks=Object.freeze({
 gang:[
 look("Violet crew","#7950B7","#302E46","#F47BD9","hoodie","hood"),
 look("Magenta crew","#B64C8D","#352A43","#FA9BD4","tank","bandana","chain"),
 look("Night crew","#35334D","#24263A","#B784F5","jacket","cap","chain"),
 look("Street crew","#A257D5","#453B56","#F7CF80","vest","bandana"),
 look("Vice crew","#7648A0","#33354C","#F492BC","shirt","none","chain"),
 look("Neon crew","#523C77","#292B3B","#C9A0FF","hoodie","hood"),
 look("Lilac jacket","#8D72B9","#333445","#E2A9E9","varsity","beanie"),
 look("Plum runner","#643D65","#434054","#DCA8C7","sport","cap","sling"),
 look("Orchid streetwear","#9C549B","#32313E","#E8B6E1","jacket","none","chain"),
 look("Purple denim","#514568","#45415F","#B8A2DF","coat","none","pack")],
 police:[
 look("Patrol officer","#344B72","#26354C","#A7C8FA","uniform","cap","radio"),
 look("Traffic officer","#455E86","#2C3C52","#E5C779","uniform","cap","radio"),
 look("Field officer","#385675","#29374E","#B6D7F3","uniform","none","radio"),
 look("Sergeant","#263A5B","#252F43","#E7C87A","uniform","cap","radio"),
 look("Coastal officer","#56748B","#354A63","#D1DFE4","uniform","cap","radio"),
 look("Night patrol","#2F4059","#252F43","#BCC8D4","uniform","none","radio")],
 swat:[
 look("Tactical unit","#303D4C","#252E3B","#75DBE6","armor","helmet","radio"),
 look("Heavy unit","#424B55","#292D38","#A6BBCF","armor","helmet","pack"),
 look("Response unit","#333D45","#252C36","#F3C77B","armor","helmet","radio"),
 look("Coastal response","#485A61","#303D46","#A7C4C6","armor","helmet","pack")]
});
export const playerLooks=Object.freeze([
 look("Neon runner","#00cbdc","#29364e","#ff4fd8","jacket"),look("Midnight","#34436b","#20283b","#8ae5ff","coat"),look("Ocean drive","#f3aa59","#365c73","#71e1d7","shirt","cap"),look("Vice classic","#df5a9b","#3c3852","#ffe29a","jacket"),look("Street sport","#81d7a0","#394353","#e6f6ae","tank","cap"),look("Executive","#e0d9cf","#353d4f","#bd91fa","suit"),look("Coastal Walk","#334e4c","#3d3835","#667369","shirt")
]);
export const DIRECTIONS=8;
export function facing8(angle){return ((Math.round((Number.isFinite(angle)?angle:0)/(Math.PI/4))%8)+8)%8;}
function hash(n){let x=(n|0)^0x9e3779b9;x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;}
export function npcLook(type,id,district){
 const n=hash(id||0),pool=factionLooks[type]||civilianLooks[district]||civilianLooks.suburbs;
 const p=pool[n%pool.length],a=hash(n^0x57c84921),b=hash(n^0x173d629b),tones=["#F1D0B5","#E6B78F","#D5A17C","#BE895F","#A66E4B","#8A5438","#6B422E","#493026"],colors=["#211E21","#382B25","#62442F","#90643E","#C0A06A","#D7BD90","#9C5140","#A3A6AD"];
 return {...p,skin:tones[a%8],hair:colors[(a>>>4)%8],body:(a>>>8)%4,face:(a>>>12)%8,hairStyle:(a>>>16)%12,beard:p.style==="dress"||p.style==="skirt"?0:(b%5===0?(b>>>8)%6:0),glasses:["glasses","sunglasses","camera"].includes(p.accessory)?1+(b%4):b%9===0?3:0,footwear:["armor","coverall","vest"].includes(p.style)?5:p.style==="suit"||p.style==="skirt"?4:p.style==="sport"?3:1,heightScale:.94+((b>>>12)%7)*.02,gait:.88+((b>>>20)%9)*.03,personality:b%4};
}
export function playerLook(appearance={}){
 const idx=Number.isInteger(appearance.outfit)&&appearance.outfit>=0&&appearance.outfit<playerLooks.length?appearance.outfit:0;
 const p=playerLooks[idx],valid=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
 return {...p,shirt:valid(appearance.bodyColor,p.shirt),accent:valid(appearance.trimColor,p.accent),skin:skin[Number.isInteger(appearance.skin)&&appearance.skin>=0&&appearance.skin<skin.length?appearance.skin:1],hair:hair[Number.isInteger(appearance.hair)&&appearance.hair>=0&&appearance.hair<hair.length?appearance.hair:0],hat:["none","cap","hood","helmet","sunhat","bandana","crown"].includes(appearance.hat)?appearance.hat:p.hat};
}
export const weaponArt=Object.freeze({
 pistol:[19,4,"sidearm"],silenced:[23,4,"sidearm"],smg:[22,5,"compact"],pump:[29,5,"long"],sawedoff:[23,6,"compact"],m4:[29,5,"long"],sniper:[34,5,"scope"],minigun:[28,9,"heavy"],rpg:[31,8,"launcher"],flamethrower:[27,7,"heavy"],vortex:[30,9,"energy"],arcstorm:[28,8,"energy"]
});
