// Bodies in swimwear with the heads of others: both have the same skeleton, so the head goes where the neck is. The skin around the collarbones belongs to
// a head. Not every one of the others has as much of it, so the body keeps its own below, 4 mm deeper except where it joins the body, and with the colour of its thigh or chest.
import fs from 'node:fs';
const read=n=>JSON.parse(fs.readFileSync(n+'_facial.fbx.json')),far=(a,b)=>Math.hypot(...[0,1,2].map(i=>a[i]-b[i]));
for(const [,name] of JSON.parse(fs.readFileSync('keys.json'))){
 if(!name.includes('+'))continue;
 const [A,B]=name.split('+').map(read),body=A.materials.findIndex(m=>m.endsWith('body')),k=far(A.bind.Neck,A.bind.Spine1)/far(B.bind.Neck,B.bind.Spine1);
 const materials=[A.materials[body],...B.materials.filter(m=>!m.endsWith('body'))],verts=[],faces=[];
 for(const [who,from,keep] of [[A,A.materials,i=>i===body],[B,B.materials,i=>!B.materials[i].endsWith('body')]]){
  const to=new Map();
  for(const tri of who.faces){
   if(!keep(who.verts[tri[0]][3]))continue;
   faces.push(tri.map(i=>{
    if(!to.has(i)){const [p,...rest]=who.verts[i];rest[2]=materials.indexOf(from[rest[2]]);to.set(i,verts.push([who===A?p:p.map((v,n)=>A.bind.Neck[n]+(v-B.bind.Neck[n])*k),...rest])-1)}
    return to.get(i);
   }));
  }
 }
 const patch=A.materials[body][0]==='m'?[.43,.60]:[.12,.85],edge=new Set(A.verts.filter(v=>v[3]===body).map(v=>v[0].map(x=>x.toFixed(4)).join())),deep=new Map(),clip=x=>Math.max(-1,Math.min(1,x))*.035;
 for(const tri of A.faces){
  if(!A.materials[A.verts[tri[0]][3]].endsWith('head')||!tri.every(i=>A.verts[i][0][1]<A.bind.Neck[1]+.06&&!A.verts[i][4].MJaw))continue;
  faces.push(tri.map(i=>{
   if(!deep.has(i)){const [p,norm,,,w]=A.verts[i];deep.set(i,verts.push([edge.has(p.map(x=>x.toFixed(4)).join())?p:p.map((v,n)=>v-norm[n]*.004),norm,[patch[0]+clip(p[0]*7),patch[1]+clip((A.bind.Neck[1]-p[1])*7-1)],0,w])-1)}
   return deep.get(i);
  }));
 }
 fs.writeFileSync(name+'_facial.fbx.json',JSON.stringify({bind:A.bind,materials,verts,faces}));console.log(name,k,verts.length,faces.length);
}
