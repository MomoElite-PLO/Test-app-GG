// Bounded screen-area particles drawn in world coordinates after the game layers.
const hash=(n)=>{const v=Math.sin(n*78.233+9.123)*43758.5453;return v-Math.floor(v);};
const mod=(x,n)=>((x%n)+n)%n;
export function renderWeather(c,v,s){
 c.save();const w=v.maxX-v.minX,h=v.maxY-v.minY,t=s.elapsed;
 if(s.fog>.01){
  const coast=Math.max(0,Math.min(1,(v.maxX-2800)/900));
  c.fillStyle="rgba(170,197,210,"+(.08*s.fog*(.55+coast)) +")";c.fillRect(v.minX,v.minY,w,h);
  for(let i=0;i<s.budget.fog;i++){
   const x=v.minX+mod(hash(i+11)*w+t*(9+i),w),y=v.minY+mod(hash(i+29)*h+t*3,h);
   const r=Math.min(270,w*.38),g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,"rgba(200,219,226,"+(.065*s.fog)+")");g.addColorStop(1,"rgba(200,219,226,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
 }
 if(s.rain>.01){
  const count=Math.ceil(s.budget.rain*s.rain);
  c.strokeStyle="rgba(181,222,242,"+(.18+.13*s.rain)+")";c.lineWidth=s.quality==="low"?1:1.25;c.beginPath();
  for(let i=0;i<count;i++){
   const x=v.minX+mod(hash(i+37)*w+t*(50+90*s.windX),w),y=v.minY+mod(hash(i+173)*h+t*(360+300*s.rain),h);
   c.moveTo(x,y);c.lineTo(x-5-13*s.windX,y-13-15*s.rain);
  }c.stroke();
  c.strokeStyle="rgba(174,222,235,"+(.16*s.rain)+")";c.lineWidth=1;
  for(let i=0;i<Math.min(16,Math.ceil(count/8));i++){
   const x=v.minX+hash(i+600)*w,y=v.minY+hash(i+700)*h,r=1+5*mod(t*.8+hash(i+900),1);
   c.beginPath();c.ellipse(x,y,r,r*.45,0,0,Math.PI*2);c.stroke();
  }
 }
 if(s.lightning>0){c.fillStyle="rgba(204,221,255,"+s.lightning+")";c.fillRect(v.minX,v.minY,w,h);}
 c.restore();
}
