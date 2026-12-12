export function createRouter(world, size=4160, cell=416, step=52) {
  const n=Math.floor(size/step)+1, count=n*n, blocked=new Uint8Array(count);
  const limit=Math.min(size-24, (world.oceanX||size)-24);
  const clear=(x,y)=>x>=24&&y>=24&&x<=limit&&y<=size-24&&!world.buildings.some(b=>x>b.x-18&&x<b.x+b.w+18&&y>b.y-18&&y<b.y+b.h+18);
  const point=i=>({x:(i%n)*step,y:Math.floor(i/n)*step});
  for(let i=0;i<count;i++){const p=point(i);blocked[i]=!clear(p.x,p.y);}
  function snap(p) {
    let best=-1,d=Infinity;
    const cx=Math.round(p.x/step),cy=Math.round(p.y/step);
    for(let y=Math.max(0,cy-8);y<=Math.min(n-1,cy+8);y++)for(let x=Math.max(0,cx-8);x<=Math.min(n-1,cx+8);x++){
      const i=y*n+x,dist=Math.hypot(x*step-p.x,y*step-p.y);
      if(!blocked[i]&&dist<d){best=i;d=dist;}
    }
    return best;
  }
  function route(start,end){
    const a=snap(start),b=snap(end);
    if(a<0||b<0)return [];
    const cost=new Float64Array(count);cost.fill(Infinity);cost[a]=0;
    const prev=new Int32Array(count);prev.fill(-1);
    const goal=point(b), heap=[];
    const h=i=>{const p=point(i);return Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);};
    function push(v){let i=heap.length;heap.push(v);while(i){let p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}heap[i]=v;}
    function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;}
    push([h(a),a,0]);
    while(heap.length){
      const [,i,g]=pop();if(g!==cost[i])continue;if(i===b)break;
      const p=point(i),x=i%n,y=Math.floor(i/n);
      for(const j of [x>0?i-1:-1,x<n-1?i+1:-1,y>0?i-n:-1,y<n-1?i+n:-1]){
        if(j<0||blocked[j])continue;const q=point(j);
        if(world.buildings.some(b=>Math.max(p.x,q.x)>b.x-18&&Math.min(p.x,q.x)<b.x+b.w+18&&Math.max(p.y,q.y)>b.y-18&&Math.min(p.y,q.y)<b.y+b.h+18))continue;
        const rd=v=>Math.min(v%cell,cell-v%cell);
        const road=Math.min(rd(q.x),rd(q.y))<=step/2;
        const next=g+step*(road?1:1.65);
        if(next<cost[j]){cost[j]=next;prev[j]=i;push([next+h(j),j,next]);}
      }
    }
    if(!Number.isFinite(cost[b]))return [];
    const result=[];for(let i=b;i>=0;i=prev[i]){result.push(point(i));if(i===a)break;}
    return result.reverse();
  }
  return {route,snap:p=>{const i=snap(p);return i<0?null:point(i);}};
}
