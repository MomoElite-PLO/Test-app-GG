import {buildCharacterMesh,meshStats} from "../js/render3d/characters/mesh.js";
import {appearanceHD} from "../js/render3d/characters/design.js";
import {RIG,localRest} from "../js/render3d/characters/rigMath.js";
import {CLIPS,previewMotion,samplePose} from "../js/render3d/characters/animation.js";
// glTF 2.0 export from the original native geometry; no asset downloads.
export function buildMasterGLB(){
 const g={asset:{version:"2.0",generator:"VICE GRID VI Character Studio 3.1"},scene:0,scenes:[{nodes:[0,1]}],nodes:[{name:"Vice Original",mesh:0,skin:0}],meshes:[{name:"Vice Original HD",primitives:[]}],skins:[],materials:[],animations:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]},chunks=[];let length=0;
 function acc(arr,componentType,type,count,target,min,max){
  const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),padding=(4-length%4)%4;
  if(padding){chunks.push(new Uint8Array(padding));length+=padding;}
  const view=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length,...(target?{target}:{})});chunks.push(bytes);length+=bytes.length;
  const i=g.accessors.length;g.accessors.push({bufferView:view,componentType,count,type,...(min?{min,max}:{})});return i;
 }
 const rh=v=>[v[0],v[1],-v[2]],rhq=q=>[-q[0],-q[1],q[2],q[3]],groups=buildCharacterMesh(appearanceHD({}),0);
 for(const [name,m] of Object.entries(groups)){
  const pos=[],normals=[],colors=[],indices=[];for(let i=0;i<m.positions.length;i+=3){pos.push(...rh(m.positions.slice(i,i+3)));normals.push(...rh(m.normals.slice(i,i+3)));}
  for(let i=0;i<m.colors.length;i+=4){for(let k=0;k<3;k++){const v=m.colors[i+k];colors.push(Math.round((v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))*255));}colors.push(255);}
  for(let i=0;i<m.indices.length;i+=3)indices.push(m.indices[i],m.indices[i+2],m.indices[i+1]);
  const count=pos.length/3,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<pos.length;i++){min[i%3]=Math.min(min[i%3],pos[i]);max[i%3]=Math.max(max[i%3],pos[i]);}
  const material=g.materials.length;g.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:name==="cloth"?.88:name==="skin"?.63:.47},doubleSided:true});
  const color=acc(new Uint8Array(colors),5121,"VEC4",count,34962);g.accessors[color].normalized=true;
  g.meshes[0].primitives.push({attributes:{POSITION:acc(new Float32Array(pos),5126,"VEC3",count,34962,min,max),NORMAL:acc(new Float32Array(normals),5126,"VEC3",count,34962),COLOR_0:color,TEXCOORD_0:acc(new Float32Array(m.uvs),5126,"VEC2",count,34962),JOINTS_0:acc(new Uint8Array(m.joints),5121,"VEC4",count,34962),WEIGHTS_0:acc(new Float32Array(m.weights),5126,"VEC4",count,34962)},indices:acc(new Uint16Array(indices),5123,"SCALAR",indices.length,34963),material});
 }
 const bind=[];
 for(let i=0;i<RIG.length;i++){const [name,parent,p]=RIG[i],children=RIG.map((b,j)=>b[1]===i?j+1:0).filter(Boolean);g.nodes.push({name,translation:rh(localRest(i)),...(children.length?{children}:{})});const q=rh(p);bind.push(1,0,0,0,0,1,0,0,0,0,1,0,-q[0],-q[1],-q[2],1);}
 g.skins.push({name:"Vice Humanoid 25",skeleton:1,joints:RIG.map((_,i)=>i+1),inverseBindMatrices:acc(new Float32Array(bind),5126,"MAT4",RIG.length)});
 for(const [name,duration] of Object.entries(CLIPS)){
  const n=Math.max(3,Math.ceil(duration*10)+1),times=Array.from({length:n},(_,i)=>i/(n-1)*duration),poses=times.map(t=>samplePose(previewMotion(name,t),{armed:["aim","recoil"].includes(name),preview:name})),input=acc(new Float32Array(times),5126,"SCALAR",n,undefined,[0],[Math.fround(duration)]),anim={name,samplers:[],channels:[]};
  const channel=(node,path,values,type)=>{const output=acc(new Float32Array(values),5126,type,n),sampler=anim.samplers.length;anim.samplers.push({input,output,interpolation:"LINEAR"});anim.channels.push({sampler,target:{node,path}});};
  for(let j=0;j<RIG.length;j++){const rot=[];for(const p of poses){const q=rhq(p.q[j]);if(rot.length&&q.reduce((sum,v,k)=>sum+v*rot[rot.length-4+k],0)<0)q.forEach((_,k)=>q[k]*=-1);rot.push(...q);}if(rot.some((v,i)=>Math.abs(v-([0,0,0,1][i%4]))>1e-5))channel(j+1,"rotation",rot,"VEC4");}
  channel(1,"translation",poses.flatMap(p=>rh(localRest(0).map((v,i)=>v+p.offset[i]))),"VEC3");
  if(name==="collapse")channel(0,"rotation",poses.flatMap(p=>[0,0,Math.sin(p.rootTilt/2),Math.cos(p.rootTilt/2)]),"VEC4");
  g.animations.push(anim);
 }
 const binLength=Math.ceil(length/4)*4;g.buffers[0].byteLength=binLength;const json=JSON.stringify(g),encoded=new Uint8Array(json.length);for(let i=0;i<json.length;i++)encoded[i]=json.charCodeAt(i);const jsonLength=Math.ceil(encoded.length/4)*4;
 const output=new Uint8Array(28+jsonLength+binLength),view=new DataView(output.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,output.length,true);view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jsonLength);output.set(encoded,20);view.setUint32(20+jsonLength,binLength,true);view.setUint32(24+jsonLength,0x004e4942,true);let offset=28+jsonLength;for(const c of chunks){output.set(c,offset);offset+=c.length;}
 return {bytes:output,stats:{...meshStats(groups),joints:RIG.length,clips:g.animations.length,bytes:output.length},json:g};
}