import { canTraverse, canTraverseSegment, terrainEnabled } from "../map/terrain.js";
import { roadCenterlines } from "../map/roads-v3.js";
export function makeRouter(world,size=4160,cell=416,step=terrainEnabled(world)?26:52,mode="foot"){
 const n=Math.floor(size/step)+1,N=n*n,blocked=new Uint8Array(N),active=terrainEnabled(world),radius=mode==="vehicle"?18:15,limit=active?size-180:Math.min(size-24,(world.oceanX||size)-24);
 const clear=(x,y)=>x>=24&&y>=24&&x<=limit&&y<=size-24&&!world.buildings.some(b=>x>b.x-18&&x<b.x+b.w+18&&y>b.y-18&&y<b.y+b.h+18)&&(!active||canTraverse(x,y,{mode,radius}));
 const pt=i=>({x:i%n*step,y:Math.floor(i/n)*step});
 const lines=active?roadCenterlines().flatMap(r=>r.points.slice(1).map((b,i)=>[r.points[i],b])):[];
 const onNewRoad=(q)=>lines.some(([a,b])=>{if(q.x<Math.min(a.x,b.x)-36||q.x>Math.max(a.x,b.x)+36||q.y<Math.min(a.y,b.y)-36||q.y>Math.max(a.y,b.y)+36)return false;const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy)<=32;});
 for(let i=0;i<N;i++){const p=pt(i);blocked[i]=!clear(p.x,p.y);}
 function nearest(p){let best=-1,d=Infinity;const x0=Math.round(p.x/step),y0=Math.round(p.y/step);for(let y=Math.max(0,y0-8);y<=Math.min(n-1,y0+8);y++)for(let x=Math.max(0,x0-8);x<=Math.min(n-1,x0+8);x++){const i=y*n+x,k=Math.hypot(x*step-p.x,y*step-p.y);if(!blocked[i]&&k<d){d=k;best=i;}}return best;}
 function route(start,end){
  const a=nearest(start),b=nearest(end);if(a<0||b<0)return [];
  const g=new Float64Array(N);g.fill(Infinity);g[a]=0;const prev=new Int32Array(N);prev.fill(-1);
  const goal=pt(b),heap=[],h=i=>{const p=pt(i);return Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);};
  function push(v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}heap[i]=v;}
  function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;}
  push([h(a),a,0]);while(heap.length){const [,i,cost]=pop();if(cost!==g[i])continue;if(i===b)break;const p=pt(i),x=i%n,y=Math.floor(i/n);
   for(const j of [x?i-1:-1,x<n-1?i+1:-1,y?i-n:-1,y<n-1?i+n:-1]){if(j<0||blocked[j])continue;const q=pt(j);if(!clear((p.x+q.x)/2,(p.y+q.y)/2)||(active&&!canTraverseSegment(p,q,{mode,radius})))continue;
    const rd=v=>Math.min(v%cell,cell-v%cell),next=cost+step*(Math.min(rd(q.x),rd(q.y))<=step/2||onNewRoad(q)?1:1.65);
    if(next<g[j]){g[j]=next;prev[j]=i;push([next+h(j),j,next]);}
   }
  }
  if(!Number.isFinite(g[b]))return [];const result=[];for(let i=b;i>=0;i=prev[i]){result.push(pt(i));if(i===a)break;}return result.reverse();
 }
 return {route,snap:p=>{const i=nearest(p);return i<0?null:pt(i);}};
}
