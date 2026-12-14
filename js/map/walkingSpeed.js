// The reference walk uses the existing Ocean Drive grid and collision footprints.
import { CELL_SIZE as C } from "../core/config.js";
import { canTraverse, canTraverseSegment } from "./terrain.js";

const X=9*C, N=3*C, S=4*C;
const cut=(id,x,y,tx,ty,label)=>Object.freeze({id,x,y,yaw:Math.atan2(ty-y,tx-x),target:{x:tx,y:ty},label});
const anchorSet=Object.freeze({
 crosswalk:cut("crosswalk",X-51,S-10,X-51,N+116,"Ocean Drive crossing"),
 cafe:cut("cafe",X-51,N+117,X-51,N+220,"Coastal Brew Café"),
 passage:cut("passage",X-51,N+43,X-100,N+43,"Service lane"),
 overlook:cut("overlook",X+65,N+24,X+102,N+24,"Blue Hour Overlook"),
 return:cut("return",X-51,S+6,X-58,N+112,"Ocean Drive return"),
});
const segments=[
 anchorSet.crosswalk,anchorSet.cafe,anchorSet.passage,{x:X-51,y:N+10},{x:X+60,y:N+10},
 anchorSet.overlook,{x:X+60,y:S+6},anchorSet.return,anchorSet.crosswalk,
];
const finite=r=>Number.isFinite(r.x)&&Number.isFinite(r.y);
function inside(b,x,y,r){return x+r>b.x&&x-r<b.x+b.w&&y+r>b.y&&y-r<b.y+b.h;}
function walkClear(world,x,y,r=15){return canTraverse(x,y,{radius:r})&&!world.buildings.some(b=>inside(b,x,y,r));}
function segmentClear(world,a,b){
 if(!canTraverseSegment(a,b,{radius:15}))return false;
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4));
 for(let i=0;i<=n;i++)if(!walkClear(world,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
 return true;
}
export function planWalkingSpeed(world){
 const route=segments.map(s=>({...s})),anchors=Object.fromEntries(Object.entries(anchorSet).map(([k,v])=>[k,{...v,target:{...v.target}}]));
 const available=!!world?.buildings&&route.every((a,i)=>finite(a)&&walkClear(world,a.x,a.y)&&(!i||segmentClear(world,route[i-1],a)));
 const props=[],patches=[];
 if(!available)return {anchors,route,props,patches,available};
 function tile(kind,x,y,w,h,color,height,extra={}){
  if(!walkClear(world,x,y,0.5))return;
  const a={kind,x1:x-w/2,x2:x+w/2,y1:y-h/2,y2:y+h/2,color,height,...extra};
  if(!world.buildings.some(b=>a.x1<b.x+b.w&&a.x2>b.x&&a.y1<b.y+b.h&&a.y2>b.y))patches.push(a);
 }
 function prop(kind,x,y,r=3){
  if(walkClear(world,x,y,r))props.push({kind,x,y,r,color:"#53615b"});
 }
 const slabs=["#baa593","#c4b3a0","#c0ad98","#bcac99","#c3ad95"];
 // Main block and two adjacent blocks share a kit, with different tones.
 for(const row of [2,3,4]){
  const cy=row*C,hero=row===3,colors=hero?slabs:row===2?["#b7aa9b","#b1a397"]:["#c2b39e","#b9ac95"];
  for(let j=0;j<22;j++){
   const y=cy+34+j*16.8;
   for(const side of [-1,1]){
    const x=X+side*(side<0?55:64);
    tile("golden-slab",x,y,side<0?20:27,16.35,colors[(j+2*(side>0))%colors.length],.037);
    if(j%6===1)tile("golden-utility",x+side*3,y+1,5.7,6.6,j%2?"#858279":"#706e65",.044);
    if(j%5===2)tile("golden-wear",x+side*5,y+4,1.0,5.1,"#948475",.044);
    if(j===0||j===21){
     tile("golden-ramp",x-side*6,y,13,12,"#ae9a84",.045,{slope:side});
     tile("golden-tactile",x-side*10,y,4,11,"#bc894b",.048);
     for(let a=-3;a<=3;a+=2)for(let b=-1;b<=1;b+=2)tile("golden-tactile-dot",x-side*10+b,y+a,.7,.7,"#d0a260",.055);
    }else{
     tile("golden-curb",x-side*11.5,y,2.5,16.35,"#b8a795",.082,{raised:true});
     tile("golden-gutter",x-side*14,y,2.7,16.1,"#6a6966",.024);
    }
   }
  }
  for(const side of [-1,1]){
   const x=X+side*39,y=cy+58;
   tile("golden-drain",x,y,5.4,9.4,"#51453e",.027);
   for(let n=-3;n<=3;n+=1.5)tile("golden-drain-slot",x,y+n,4.4,.45,"#272b2a",.03);
  }
  // Worn zebra stripes and utility patches sit flush, not as obstacles.
  for(let j=-3;j<=3;j++){
   const x=X+j*10.3,y=cy+15.5;
   tile("golden-crossing",x,y,3.8,15.6,j%2?"#b3afa3":"#c8bfb0",.029);
   tile("golden-paintwear",x+.8,y+(j%2?1.4:-3),1.7,.95,"#7e7872",.031);
  }
  for(const [dx,dy,ww,hh] of [[-24,98,7,13],[18,195,13,10],[-31,263,8,9]]){
   tile("golden-asphalt-patch",X+dx,cy+dy,ww,hh,hero?"#61615c":"#66645f",.027);
  }
 }
 for(let y=N+20;y<=N+68;y+=8)prop("golden-rail-post",X+81,y);
 prop("golden-rail-run",X+81,N+44);
 prop("golden-lookout-lamp",X+57,N+68);
 prop("golden-lane-lamp",X-78,N+41);
 prop("golden-passage-cart",X-106,N+47,4);
 tile("golden-passage",X-87,N+44,57,20,"#b4a58d",.041);
 tile("golden-lookout",X+64,N+43,30,54,"#c8b5a0",.048);
 return {anchors,route,props,patches,available};
}
