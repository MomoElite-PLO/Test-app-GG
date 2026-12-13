// Original fictional makes. Length/width in simulation pixels; height in scene units.
const car=(id,name,kind,color,accent,w,h,height,maxSpeed,accel,hp,art)=>Object.freeze({id,name,kind,color,accent,w,h,height,maxSpeed,accel,hp,...art});
export const VEHICLE_CATALOG=Object.freeze([
 car("cheetah","CHEETAH NEON","exotic","#D93483","#58E7DE",52,29,1.15,460,420,160,{make:"AUREL",cabin:[-.30,.12],roof:.98,belt:.56,hood:.49,tail:.61,wheel:.28,axles:[-.31,.31],doors:2,lights:"blade",rim:"turbine",trim:"#20252F",seat:"#34333A"}),
 car("vice-gt","VICE GT","gt","#159DCB","#E3BF65",55,29,1.25,440,390,175,{make:"VANTAGE",cabin:[-.30,.18],roof:1.08,belt:.65,hood:.57,tail:.65,wheel:.29,axles:[-.32,.32],doors:2,lights:"swept",rim:"split",trim:"#252E3B",seat:"#D0B38C"}),
 car("palm","PALM MUSCLE","muscle","#E38B39","#E4DCCE",57,30,1.28,400,360,200,{make:"PALM",cabin:[-.32,.10],roof:1.10,belt:.68,hood:.67,tail:.68,wheel:.30,axles:[-.33,.33],doors:2,lights:"round",rim:"classic",trim:"#26282D",seat:"#473A32"}),
 car("vcpd","VCPD INTERCEPTOR","police","#253348","#E9ECE8",58,29,1.42,455,410,210,{make:"VCPD",cabin:[-.32,.25],roof:1.22,belt:.73,hood:.65,tail:.72,wheel:.29,axles:[-.33,.33],doors:4,lights:"swept",rim:"steel",trim:"#273440",seat:"#37434D",police:true}),
 car("tempest","TEMPEST X","hyper","#EDEDE7","#9A79E8",53,30,1.09,490,465,145,{make:"TEMPEST",cabin:[-.27,.15],roof:.94,belt:.51,hood:.44,tail:.59,wheel:.29,axles:[-.32,.32],doors:2,lights:"blade",rim:"turbine",trim:"#22252D",seat:"#303039"}),
 car("spyder","COASTAL SPYDER","convertible","#419D98","#D8C3A1",50,27,1.12,415,370,165,{make:"MARIN",cabin:[-.25,.18],roof:.95,belt:.60,hood:.56,tail:.61,wheel:.27,axles:[-.31,.31],doors:2,lights:"round",rim:"classic",trim:"#BFC8CE",seat:"#D3B58D",open:true}),
 car("midnight","MIDNIGHT R","tuner","#6548A3","#D05D91",53,29,1.28,445,410,170,{make:"KAIRO",cabin:[-.32,.18],roof:1.08,belt:.62,hood:.54,tail:.64,wheel:.29,axles:[-.33,.33],doors:2,lights:"swept",rim:"split",trim:"#222833",seat:"#373341"}),
 car("monarch","MONARCH LX","sedan","#22272F","#C2C9CD",59,29,1.39,385,335,215,{make:"MONARCH",cabin:[-.34,.25],roof:1.27,belt:.72,hood:.65,tail:.70,wheel:.29,axles:[-.34,.34],doors:4,lights:"slim",rim:"luxury",trim:"#B0B9BE",seat:"#E3D4B5"}),
 car("metro","METRO COMPACT","compact","#E6BC43","#F2EEE4",46,25,1.37,345,315,145,{make:"METRO",cabin:[-.43,.28],roof:1.23,belt:.65,hood:.52,tail:.71,wheel:.25,axles:[-.34,.31],doors:4,lights:"round",rim:"steel",trim:"#353C42",seat:"#5A6467"}),
 car("atlantic","ATLANTIC SUV","suv","#E4E5DE","#BDA77E",59,32,1.61,385,340,245,{make:"ATLANTIC",cabin:[-.43,.23],roof:1.48,belt:.91,hood:.82,tail:.89,wheel:.34,axles:[-.34,.33],doors:4,lights:"slim",rim:"luxury",trim:"#35424C",seat:"#D3C5AE"}),
 car("frontier","FRONTIER UTILITY","pickup","#527E9B","#D8C5A0",62,32,1.65,355,355,260,{make:"FRONTIER",cabin:[-.10,.29],roof:1.48,belt:.90,hood:.84,tail:.85,wheel:.35,axles:[-.34,.32],doors:2,lights:"square",rim:"utility",trim:"#303B43",seat:"#5A5147",bed:true}),
 car("tactical","VCPD TACTICAL RESPONSE","tactical","#495660","#C6D4D4",61,32,1.67,310,280,320,{make:"VCPD",cabin:[-.43,.24],roof:1.49,belt:.94,hood:.88,tail:.92,wheel:.35,axles:[-.34,.33],doors:4,lights:"square",rim:"utility",trim:"#26343D",seat:"#444D50",police:true})
]);
export function vehicleSpec(v){return VEHICLE_CATALOG.find(m=>m.id===v?.modelId||m.name===v?.name)||(v?.police?VEHICLE_CATALOG[3]:VEHICLE_CATALOG[0]);}
export function vehicleClearance(v){return Math.max(18,Math.min(22,(v.h||26)*.64));}
export function vehicleHeight(v){return v.height||vehicleSpec(v).height;}

export const ENTRY_SECONDS=.92,EXIT_SECONDS=.82;
