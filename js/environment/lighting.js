// World-space ground lighting; invoked by map before actors, projectiles and HUD.
import { CELL_SIZE, WORLD_SIZE } from "../core/config.js";
import { surfaceAt, blockedRects } from "../map/terrain.js";
const TAU=Math.PI*2;
const waterRects=blockedRects("foot");
const lightCache=new WeakMap();
const inside=(v,x,y,r=0)=>x+r>=v.minX&&x-r<=v.maxX&&y+r>=v.minY&&y-r<=v.maxY;
const hash=(x,y,n=0)=>{const z=Math.sin(x*12.9898+y*78.233+n*19.19)*43758.5453;return z-Math.floor(z);};
const rgba=(rgb,a)=>"rgba("+rgb.join(",")+","+Math.max(0,Math.min(1,a))+")";
const fill=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
function glow(c,x,y,r,rgb,a){
 if(a<.006)return;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,rgba(rgb,a));g.addColorStop(.35,rgba(rgb,a*.54));g.addColorStop(1,rgba(rgb,0));
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function drawBuildingShadow(c,b,sample){
 const h=b.districtId==="downtown"?1.45:b.districtId==="docks"?.9:.65;
 const dx=sample.shadowX*h,dy=sample.shadowY*h;
 c.fillStyle=rgba([9,17,29],.18+.14*sample.day+.13*sample.night);
 // Extrude the rectangle along the solar vector; draw a convex hull for every quadrant.
 const pts=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
 pts.push(...pts.map(([x,y])=>[x+dx,y+dy]));pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,d)=>(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
 const chain=arr=>{const h=[];for(const p of arr){while(h.length>=2&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h;};
 const hull=[...chain(pts).slice(0,-1),...chain([...pts].reverse()).slice(0,-1)];
 c.beginPath();c.moveTo(...hull[0]);for(const p of hull.slice(1))c.lineTo(...p);c.closePath();c.fill();
}
export function drawPalmShadow(c,p,sample){
 const x=p.x+sample.shadowX*.65,y=p.y+sample.shadowY*.65;
 c.fillStyle=rgba([11,27,28],.12+.16*sample.day);c.beginPath();c.ellipse(x,y,p.r*.85,p.r*.48,Math.atan2(sample.shadowY,sample.shadowX),0,TAU);c.fill();
}
function lightSources(state,v){
 const world=state.world;let cached=lightCache.get(world);
 if(!cached||cached.buildings!==world.buildings){
  const result=[];
  // Static fixture placement is cached until the building array changes.
  for(let y=0;y<10;y++)for(let x=0;x<10;x++)for(const [dx,dy] of [[39,112],[-39,264],[112,39],[264,-39]]){
   const px=x*CELL_SIZE+dx,py=y*CELL_SIZE+dy;
   if(px<15||py<15||px>WORLD_SIZE-15||py>WORLD_SIZE-15||surfaceAt(px,py)==="water")continue;
   if(world.buildings.some(b=>px>b.x&&px<b.x+b.w&&py>b.y&&py<b.y+b.h))continue;
   result.push({x:px,y:py,r:60,rgb:[255,214,142],kind:"street"});
  }
  for(const b of world.buildings){
   if(b.districtId==="downtown"||b.districtId==="ocean_beach")result.push({x:b.x+b.w*.5,y:b.y+b.h*.5,r:Math.min(86,Math.max(b.w,b.h)*.40),rgb:b.districtId==="downtown"?[234,107,218]:[80,215,230],kind:"neon"});
  }
  // Several lights are deliberately located near the water-facing edges of decks.
  for(const [x,y,r,rgb] of [[3900,1108,85,[244,128,204]],[3963,3101,72,[250,205,137]],[3958,3461,75,[250,199,123]],[3808,3760,58,[252,238,180]],[3110,1708,50,[125,210,233]],[3120,2124,50,[245,188,124]],[3120,2540,50,[139,209,239]],[3328,2368,52,[245,206,138]],[3744,2368,52,[95,210,228]]])result.push({x,y,r,rgb,kind:"landmark"});
  cached={buildings:world.buildings,lights:result};lightCache.set(world,cached);
 }
 const cx=(v.minX+v.maxX)/2,cy=(v.minY+v.maxY)/2;
 return cached.lights.filter(l=>inside(v,l.x,l.y,l.r+60)).sort((a,b)=>(a.x-cx)**2+(a.y-cy)**2-((b.x-cx)**2+(b.y-cy)**2));
}
function reflections(c,v,lights,s){
 if(s.night+s.rain<.05)return;
 c.save();c.beginPath();for(const r of waterRects)if(r.x2>=v.minX&&r.x1<=v.maxX&&r.y2>=v.minY&&r.y1<=v.maxY)c.rect(r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);c.clip();
 let n=0;for(const l of lights){
  if(n>=s.budget.reflections)break;
  for(let j=0;j<7&&n<s.budget.reflections;j++){
   const x=l.x+Math.sin(j*2.2+s.elapsed*.9)*9,y=l.y+16+j*9;
   // Only actual water receives highlights; clip protects deck/bridge surfaces.
   if(surfaceAt(x,y)!=="water")continue;
   const w=(l.r*.28)*(1-j/9);
   fill(c,rgba(l.rgb,(.13+s.night*.19)*(1-j/9)),x-w/2,y,w,2.2);n++;
  }
 }
 c.restore();
}
function headlights(c,state,v,s){
 if(s.night+s.cloud<.15)return;
 let n=0;for(const car of state.vehicles||[]){
  if(car.wrecked||!inside(v,car.x,car.y,180)||n>=s.budget.headlights)continue;
  if(state.player.inVehicleId!==car.id&&Math.abs(car.speed||0)<4)continue;
  n++;c.save();c.translate(car.x,car.y);c.rotate(car.angle);
  for(const dy of [-8,8]){
   const x=car.w/2-2,r=125,g=c.createLinearGradient(x,dy,x+r,dy);
   g.addColorStop(0,rgba([255,240,190],.29*(s.night+.35*s.cloud)));
   g.addColorStop(1,rgba([255,240,190],0));c.fillStyle=g;
   c.beginPath();c.moveTo(x,dy-4);c.lineTo(x+r,dy-33);c.lineTo(x+r,dy+33);c.lineTo(x,dy+4);c.closePath();c.fill();
  }
  c.restore();
 }
}
export function drawSurfaceDetails(c,v,s){
 if(!s.budget.texture)return;
 const step=s.quality==="high"?92:156;
 // Sparse stable asphalt seams and wear; only on the original road corridors.
 for(let y=Math.max(0,Math.floor(v.minY/step)*step);y<=Math.min(WORLD_SIZE,v.maxY);y+=step)for(let x=Math.max(0,Math.floor(v.minX/step)*step);x<=Math.min(WORLD_SIZE,v.maxX);x+=step){
  if(x<8||y<8||x>WORLD_SIZE-8||y>WORLD_SIZE-8)continue;
  const rd=n=>Math.min(n%CELL_SIZE,CELL_SIZE-n%CELL_SIZE);
  if(Math.min(rd(x),rd(y))>29||surfaceAt(x,y)!=="land")continue;
  const k=hash(x,y);
  fill(c,"rgba(112,129,137,.12)",x,y,8+k*17,1);
  if(k>.76)fill(c,"rgba(4,12,22,.13)",x+3,y+3,13,4);
 }
}
export function drawGroundAtmosphere(c,state,v,s){
 c.save();const w=v.maxX-v.minX,h=v.maxY-v.minY;
 // Mild ground-only grading preserves actors, pickups, projectile and HUD readability.
 if(s.day>.02)fill(c,rgba([244,216,169],.065*s.day),v.minX,v.minY,w,h);
 if(s.twilight>.02)fill(c,rgba(s.hour<12?[247,166,99]:[225,112,132],.13*s.twilight),v.minX,v.minY,w,h);
 if(s.night>.01||s.cloud>.01)fill(c,rgba([10,22,53],.32*s.night+.14*s.cloud),v.minX,v.minY,w,h);
 const lights=s.night+s.cloud+s.rain>.015?lightSources(state,v).slice(0,s.budget.lamps):[];
 if(s.rain>.02){
  // Wet road glaze and sparse puddle highlights, not a physics/friction change.
  for(let y=Math.max(0,Math.floor(v.minY/104)*104);y<=Math.min(WORLD_SIZE,v.maxY);y+=104)for(let x=Math.max(0,Math.floor(v.minX/104)*104);x<=Math.min(WORLD_SIZE,v.maxX);x+=104){
   if(x<12||y<12||x>WORLD_SIZE-12||y>WORLD_SIZE-12||surfaceAt(x,y)!=="land")continue;
   const rd=n=>Math.min(n%CELL_SIZE,CELL_SIZE-n%CELL_SIZE);if(Math.min(rd(x),rd(y))>30||hash(x,y)<.50)continue;
   c.fillStyle=rgba([102,158,183],.10*s.rain);c.beginPath();c.ellipse(x,y,12+hash(x,y,2)*16,4,0,0,TAU);c.fill();
  }
 }
 reflections(c,v,lights,s);
 for(const l of lights){glow(c,l.x,l.y,l.r,l.rgb,(l.kind==="neon"?.18:.30)*(s.night+.24*s.cloud));if(l.kind==="street"&&s.night>.12)fill(c,rgba(l.rgb,.65*s.night),l.x-1.7,l.y-1.7,3.4,3.4);}
 headlights(c,state,v,s);c.restore();
}
