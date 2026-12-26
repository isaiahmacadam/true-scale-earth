import fs from 'node:fs';
import {MeshoptSimplifier as S} from 'meshoptimizer';
import {Quaternion as Q,Vector3 as V,Matrix4 as M} from 'three';
import {shrink,slots} from './atlas.mjs';
await S.ready;
const keys=JSON.parse(fs.readFileSync('keys.json'));
const looks=JSON.parse(fs.readFileSync('looks.json'));
const dir='Vancouver/'; fs.mkdirSync(dir,{recursive:true});
const vec=a=>new V(...a),quat=a=>new Q(a[4],a[5],a[6],a[3]).normalize(),dif=(x,y)=>x.clone().sub(y);
const read=p=>JSON.parse(fs.readFileSync(p+'.fbx.json'));
const report=[];
for(const [key,name,motion,height,build] of keys){
 if(process.argv.length>2&&!process.argv.includes(key))continue;
 console.log('start',name);
 const {bind,materials,verts,detail,faces:all}=read(name+'_facial'),frames=read(motion+'.max'),n=frames.length-1;
 // A child has the skeleton of an adult in a smaller size, so the movement of an adult is made smaller to match.
 if(name.includes('Child'))shrink(bind,frames);
 const layout=slots(materials);
 // Without weapons, and without the visor of fine mesh, which at this size is a black plate before the face
 const faces=all.filter(tri=>!/pistol|m111_opacity/.test(materials[verts[tri[0]][3]]));
 const bones=['Pelvis','Spine','Spine1','Spine2','Neck','Head','MJaw'];
 for(const s of ['L ','R '])for(const k of ['Clavicle','UpperArm','Forearm','Hand','Finger0','Finger01','Finger1','Finger11','Finger2','Finger21','Thigh','Calf','Foot','Toe0'])bones.push(s+k);
 const get=k=>{
  if(bones.includes(k))return k;
  const m=k.match(/^([LR] )Finger(\d)(\d?)$/);
  if(m)return m[1]+'Finger'+Math.min(+m[2],2)+(m[3]?'1':'');
  return 'Head';
 };
 const minY=Math.min(...verts.map(v=>v[0][1])),maxY=Math.max(...verts.map(v=>v[0][1])),scale=height/(maxY-minY);
 const pts=verts.map(([p,norm,uv,mi,weights])=>{
    const w={};
    for(const [b,w0] of Object.entries(weights))w[get(b)]=(w[get(b)]||0)+w0;
    const order=Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,4);
    const sum=order.reduce((s,k)=>s+w[k],0);
    if(!sum)throw Error('unweighted '+key);
    const [x,y,size]=layout[mi];
    const v=vec(p).multiplyScalar(scale);
    if(name.startsWith('Sports')&&v.y<.025)v.y=Math.max(v.y,.014);
    const blink=(weights.REyeBlinkTop||0)+(weights.LEyeBlinkTop||0)-.18*((weights.REyeBlinkBottom||0)+(weights.LEyeBlinkBottom||0));
    return {v,norm,uv:[(x+uv[0]*size)/1024,(y+uv[1]*size)/1024],blink:[0,-.0088*blink,.0014*blink],j:[0,1,2,3].map(t=>bones.indexOf(order[t]||'Pelvis')),wt:[0,1,2,3].map(t=>(w[order[t]]||0)/sum)};
 });
 // Nobody carries a weapon here. The empty holster is a loose piece at the right hip.
 if(name==='Security_Female_01'){
  const root=new Map(),find=k=>{while(root.has(k)&&root.get(k)!==k)k=root.get(k);return k},at=i=>verts[i][0].join();
  for(const [a,b,c] of faces)for(const i of [b,c]){const x=find(at(a)),y=find(at(i));if(x!==y)root.set(x,y)}
  const others=new Set(faces.flat().filter(i=>{const {x,y}=pts[i].v;return x>-.16||y<.66||y>.89}).map(i=>find(at(i))));
  faces.splice(0,faces.length,...faces.filter(tri=>others.has(find(at(tri[0])))));
 }
 const base=bones.map(b=>vec(bind[b]).multiplyScalar(scale)),start=vec(frames[0].Pelvis),drift=dif(vec(frames[n].Pelvis),start).multiplyScalar(scale);
 const data=frames.slice(0,n).map((f,i)=>bones.map((b,j)=>{
    const global=f[b]||f.Head;
    const q=quat(global).multiply(quat(bind[b]).invert()).normalize();


    const t=vec(global).multiplyScalar(scale).addScaledVector(drift,-i/n).sub(base[j].clone().applyQuaternion(q));
    if(![...q.toArray(),...t.toArray()].every(Number.isFinite))throw Error(b);
    return {q,t};
 }));
 function skin(pt,frame){
  const o=new V();
  pt.j.forEach((k,i)=>{if(pt.wt[i])o.addScaledVector(pt.v.clone().applyQuaternion(frame[k].q).add(frame[k].t),pt.wt[i])});
  return o;
 }
 const soles=pts.filter(p=>p.v.y<.086);
 const flight=motion.includes('run');
 const floors=data.map(f=>Math.min(...soles.map(p=>skin(p,f).y)));
 const low=[...floors].sort((a,b)=>a-b)[Math.floor(n*.22)];
 data.forEach((f,i)=>{for(const b of f)b.t.y-=flight?Math.min(floors[i],low+.002):floors[i]});
 // Recover the horizontal roll of the supporting sole. Close displacement over a stride.
 const delta=data.map((f,i)=>{
   const g=data[(i+1)%n];let cost=Infinity,best;
   for(const p of soles){
    const a=skin(p,f),b=skin(p,g),c=a.y+b.y;
    if(c<cost){cost=c;best=dif(a,b)}
   }
   return {contact:cost<.018,move:best};
 });
 const speed=drift.z/n,anchor=new V(),residual=new V(),flightFrames=delta.filter(d=>!d.contact).length;
 for(const d of delta){if(!d.contact)d.move.set(0,0,speed);d.move.y=0;d.move.z-=speed;residual.add(d.move)}
 const corr=delta.map(d=>{
   const a=anchor.clone();anchor.add(d.move);
   anchor.addScaledVector(residual,flightFrames>2?(d.contact?0:-1/flightFrames):-1/n);
   return a;
 });
 const mean=corr.reduce((o,v)=>o.add(v),new V()).divideScalar(n);
 for(let i=0;i<n;i++)for(const b of data[i])b.t.add(dif(corr[i],mean).clampLength(0,.042));
 const proxy=new Float32Array(pts.flatMap(({v:{x,y,z}})=>{const a=1+Math.max(0,Math.min(1,(y-height+.31)*9))*.78;return [x*a,y+Math.max(0,y-height+.31),z*a]}));
 const samples=Array.from({length:4},(_,j)=>data[Math.floor(n*j/4)]);
 const aux=new Float32Array(pts.flatMap(p=>[...p.norm,...p.uv,...samples.flatMap(f=>skin(p,f).toArray())]));
 for(const [level,target] of [['near',5350],['mid',1420],['far',310]]){
 const [idx]=S.simplifyWithAttributes(new Uint32Array(faces.flat()),target===310?new Float32Array(pts.flatMap(p=>[p.v.x,p.v.y+Math.max(0,p.v.y-1.43)*.45,p.v.z])):proxy,3,aux,17,target===310?[.003,.003,.003,.003,.003,...Array(12).fill(.4)]:[.009,.009,.009,.14,.14,...Array(12).fill(.19)],level==="near"&&detail?Uint8Array.from(detail):null,target*3,1,target!==310?['RegularizeLight']:['Regularize','Permissive','Prune']);
 const [remap,count]=S.compactMesh(idx),vtx=new Array(count);
 pts.forEach((p,i)=>{if(remap[i]<count)vtx[remap[i]]=p});
 const chunks=[];let length=0;
 const g={asset:{version:'2.0',copyright:'Copyright (c) 2020 Microsoft. MIT, see CREDITS.md.'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:key,children:[1,...bones.map((_,i)=>i+2)]},{name:'body',mesh:0,skin:0},...bones.map(name=>({name:name.replaceAll(' ','_')}))],skins:[{joints:bones.map((_,i)=>i+2)}],accessors:[],bufferViews:[],meshes:[],buffers:[],animations:[],extras:{build,height,speed:drift.z*30/n,source:name,clip:motion}};
 function view(buffer){
   const at=g.bufferViews.push({buffer:0,byteOffset:length,byteLength:buffer.length})-1;
   const pad=(-buffer.length)&3;
   chunks.push(buffer,Buffer.alloc(pad));length+=buffer.length+pad;return at
 }
 function attr(vals,w,Type=Float32Array,range=false){
    const array=new Type(vals),o={bufferView:view(Buffer.from(array.buffer)),componentType:Type===Float32Array?5126:Type===Uint16Array?5123:5121,type:w===16?'MAT4':['','SCALAR','VEC2','VEC3','VEC4'][w],count:array.length/w};
    if(range){const groups=Array.from({length:w},(_,j)=>array.filter((a,i)=>i%w===j));o.min=groups.map(s=>Math.min(...s));o.max=groups.map(s=>Math.max(...s))}
    return g.accessors.push(o)-1
 }

 Object.assign(g,{extensionsUsed:['EXT_texture_webp'],extensionsRequired:['EXT_texture_webp'],images:[{mimeType:'image/webp'}],textures:[{extensions:{EXT_texture_webp:{source:0}}}],materials:[{name:'cloth',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.88,baseColorTexture:{index:0}},alphaMode:'MASK',alphaCutoff:.44,doubleSided:true}]});
 const fields={POSITION:attr(vtx.flatMap(p=>p.v.toArray()),3,Float32Array,true),NORMAL:attr(vtx.flatMap(p=>p.norm),3),TEXCOORD_0:attr(vtx.flatMap(p=>p.uv),2),JOINTS_0:attr(vtx.flatMap(p=>p.j),4,Uint8Array),WEIGHTS_0:attr(vtx.flatMap(p=>p.wt),4)};
 g.meshes.push({primitives:[{attributes:fields,indices:attr(idx,1,Uint16Array),material:0,targets:[{POSITION:attr(vtx.flatMap(p=>p.blink),3,Float32Array,true)}]}],weights:[0],extras:{targetNames:['blink']}});
 const cut=length;g.skins[0].inverseBindMatrices=attr(bones.flatMap(()=>new M().elements),16);
 const anim={name:flight?'run':'walk',channels:[],samplers:[]},times=flight?5:3,total=n*times;
 const input=attr(Array.from({length:total+1},(_,i)=>i/30),1,Float32Array,true);
 bones.forEach((b,j)=>{
  const seq=Array.from({length:total+1},(_,i)=>{
     const ref=data[i%n][j];
     if(!['Head','Neck','MJaw'].includes(b)||flight)return ref;
     const turn={west:.25,cedar:-.16,ferry:-.23,alder:-.27,coal:.14,harbour:-.14}[key]??(keys.findIndex(k=>k[0]===key)%2?.16:-.16);
     const yaw=turn*(b==='Neck'?.41:1)*Math.pow(Math.sin(Math.PI*i/total),6);
     const q=new Q().setFromAxisAngle(new V(0,1,0),yaw).multiply(ref.q);
     const pivot=base[bones.indexOf('Head')];
     return {q,t:ref.t.clone().add(pivot.clone().applyQuaternion(ref.q)).sub(pivot.clone().applyQuaternion(q))};
   });
  for(const [path,w] of [['translation',3],['rotation',4]]){
   const output=attr(seq.flatMap(o=>(w===3?o.t:o.q).toArray()),w);
   const sampler=anim.samplers.push({input,output,interpolation:'LINEAR'})-1;
   anim.channels.push({sampler,target:{node:j+2,path}});
  }
 });
 const startBlink=.44+.12*(keys.findIndex(s=>s[0]===key)%8);
 const sampler=anim.samplers.push({input:attr([0,startBlink,startBlink+.061,startBlink+.105,startBlink+.192,total/30],1,Float32Array,true),output:attr([0,0,1,.9,0,0],1),interpolation:'LINEAR'})-1;
 anim.channels.push({sampler,target:{node:1,path:'weights'}});
 g.animations.push(anim);
 const bytes=Buffer.concat(chunks);
 const body=key+'-'+level+'.bin',animFile=key+'-motion.bin';
 fs.writeFileSync(dir+body,bytes.subarray(0,cut));
 if(level==='near')fs.writeFileSync(dir+animFile,bytes.subarray(cut));
 else if(!bytes.subarray(cut).equals(fs.readFileSync(dir+animFile)))throw Error('motion mismatch');
 g.buffers=[{uri:body,byteLength:cut},{uri:animFile,byteLength:length-cut}];
 for(const v of g.bufferViews)if(v.byteOffset>=cut){v.buffer=1;v.byteOffset-=cut}
 for(const look of looks.filter(l=>l.identity===key)){
   g.images[0].uri='people/'+look.id+'.webp';
   Object.assign(g.extras,{identity:key,id:look.id,level,role:look.role});
   fs.writeFileSync(dir+look.id+'-'+level+'.gltf',JSON.stringify(g));
 }
 report.push({key,source:name,clip:motion,speed:g.extras.speed,height,build,level,triangles:idx.length/3,bytes:cut,motionBytes:length-cut});
 console.log(key,level,idx.length/3,g.extras.speed);
 }
}
fs.writeFileSync(dir+'meshes.json',JSON.stringify(report,null,2));
