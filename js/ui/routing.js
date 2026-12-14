import { terrainEnabled } from "../map/terrain.js";
import { isMovementClear,isNavigationSegmentClear,environmentRevision } from "../physics/collision.js";
import { roadCenterlines } from "../map/roads-v3.js";
// Lazy, revision-aware grid. NPCs share geometry with GPS, but use a
// smaller search budget. Do not rebuild the entire city on every stream event.
export function pedestrianCost(x,y,cell=416){
 const edge=n=>Math.abs(n-Math.round(n/cell)*cell),a=edge(x),b=edge(y);
 const near=Math.min(a,b),along=Math.max(a,b);
 // Existing straight-grid sidewalk strips sit just outside 48px road edges.
 // Prefer them, and cross near intersections, but allow open plazas.
 return near>=49&&near<=83?1:near<48&&along>84?2.1:near<48?1.12:1.35;
}
// Cost along an unobstructed leg: direct shortcuts should not discard
// sidewalk preferences by repeatedly cutting across a mid-block travel lane.
export function pedestrianSegmentCost(a,b,cell=416){
 const distance=Math.hypot(b.x-a.x,b.y-a.y);
 const n=Math.max(1,Math.ceil(distance/12));let cost=0;
 for(let i=0;i<n;i++){const t=(i+.5)/n;cost+=pedestrianCost(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,cell);}
 return distance*cost/n;
}
export function makeRouter(world,size=4160,cell=416,step=terrainEnabled(world)?26:52,mode="foot",options={}){
 const n=Math.floor(size/step)+1,N=n*n,active=terrainEnabled(world),radius=options.radius??(mode==="vehicle"?18:15),limit=active?size-180:Math.min(size-24,(world.oceanX||size)-24);
 const blocked=new Uint8Array(N),budget=options.budget??N;
 let revision=environmentRevision(world),buildings=world.buildings;
 const sync=()=>{const next=environmentRevision(world);if(next!==revision||buildings!==world.buildings){blocked.fill(0);revision=next;buildings=world.buildings;}};
 const clear=(x,y)=>x>=24&&y>=24&&x<=limit&&y<=size-24&&isMovementClear(world,x,y,mode,radius);
 const edgeClear=(a,b)=>clear(a.x,a.y)&&clear(b.x,b.y)&&isNavigationSegmentClear(world,a,b,mode,radius);
 const pt=i=>({x:i%n*step,y:Math.floor(i/n)*step});
 const free=i=>{if(!blocked[i]){const p=pt(i);blocked[i]=clear(p.x,p.y)?1:2;}return blocked[i]===1;};
 const lines=active&&mode==="vehicle"?roadCenterlines().flatMap(r=>r.points.slice(1).map((b,i)=>[r.points[i],b])):[];
 const onNewRoad=q=>lines.some(([a,b])=>{if(q.x<Math.min(a.x,b.x)-36||q.x>Math.max(a.x,b.x)+36||q.y<Math.min(a.y,b.y)-36||q.y>Math.max(a.y,b.y)+36)return false;const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy)<=32;});
 function nearest(p,connected=false){
  let best=-1,d=Infinity;const x0=Math.round(p.x/step),y0=Math.round(p.y/step);
  for(let y=Math.max(0,y0-8);y<=Math.min(n-1,y0+8);y++)for(let x=Math.max(0,x0-8);x<=Math.min(n-1,x0+8);x++){
   const i=y*n+x,k=Math.hypot(x*step-p.x,y*step-p.y);
   if(k<d&&free(i)&&(!connected||edgeClear(p,pt(i)))){d=k;best=i;}
  }return best;
 }
 function route(start,end){
  sync();
  const a=nearest(start,clear(start.x,start.y)),b=nearest(end);if(a<0||b<0)return [];
  const g=new Map([[a,0]]),prev=new Map(),goal=pt(b),heap=[],h=i=>{const p=pt(i);return Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);};
  function push(v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}heap[i]=v;}
  function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;}
  push([h(a),a,0]);let visits=0,found=false;
  while(heap.length&&visits<budget){const [,i,cost]=pop();if(cost!==g.get(i))continue;visits++;if(i===b){found=true;break;}const p=pt(i),x=i%n,y=Math.floor(i/n);
   for(const j of [x?i-1:-1,x<n-1?i+1:-1,y?i-n:-1,y<n-1?i+n:-1]){
    if(j<0||!free(j))continue;const q=pt(j);if(!edgeClear(p,q))continue;
    const rd=v=>Math.abs(v-Math.round(v/cell)*cell);
    const weight=mode==="foot"?pedestrianCost(q.x,q.y,cell):Math.min(rd(q.x),rd(q.y))<=step/2||onNewRoad(q)?1:1.65;
    const next=cost+step*weight;if(next<(g.get(j)??Infinity)){g.set(j,next);prev.set(j,i);push([next+h(j),j,next]);}
   }
  }
  if(!found)return [];const result=[];for(let i=b;i!==undefined;i=prev.get(i)){result.push(pt(i));if(i===a)break;}return result.reverse();
 }
 return {route,snap:p=>{sync();const i=nearest(p);return i<0?null:pt(i);}};
}
