import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir='Vancouver/',looks=JSON.parse(fs.readFileSync('looks.json'));
function open(id,l){
 const g=JSON.parse(fs.readFileSync(dir+id+'-'+l+'.gltf'));
 const b=fs.readFileSync(dir+g.buffers[0].uri),a=g.meshes[0].primitives[0].attributes;
 const get=k=>{const v=g.bufferViews[g.accessors[a[k]].bufferView];return new Float32Array(b.buffer,b.byteOffset+v.byteOffset,v.byteLength/4)};
 return {g,p:get('POSITION'),uv:l==='near'?get('TEXCOORD_0'):null,norm:get('NORMAL')};
}
for(const [key] of JSON.parse(fs.readFileSync('keys.json'))){
 if(process.argv.length>2&&!process.argv.includes(key))continue;
 const group=looks.filter(l=>l.identity===key);
 const {p,uv,norm}=open(group[0].id,'near'),lo=open(group[0].id,'far');
 const count=lo.p.length/3;
 const weights=Array.from({length:count},(_,i)=>{
  const x=lo.p[3*i],y=lo.p[3*i+1],z=lo.p[3*i+2],s=y>1.47?.042:.057,neighbors=[];
  for(let j=0;j<p.length/3;j++){
   const d=((x-p[3*j])**2+(y-p[3*j+1])**2+(z-p[3*j+2])**2)/(s*s);
   if(d>3)continue;
   const dot=lo.norm[i*3]*norm[j*3]+lo.norm[i*3+1]*norm[j*3+1]+lo.norm[i*3+2]*norm[j*3+2];
   neighbors.push([4*(Math.min(511,Math.max(0,Math.floor(512*uv[j*2+1])))*512+Math.min(511,Math.max(0,Math.floor(512*uv[j*2])))),Math.exp(-d*1.45)*Math.max(.06,dot)]);
  }
  return neighbors
 });
 for(const {id} of group){
  const {g}=open(id,'far'),file=id+'-rgb.bin';
  const rgba=execFileSync('magick',[dir+'people/'+id+'.webp','-depth','8','rgba:-'],{maxBuffer:2000000});
  const rgb=Buffer.alloc(count*4,255);
  weights.forEach((neighbors,i)=>{
   const sum=[0,0,0];let w=0;
   for(const [k,t] of neighbors){
    const a=t*(.015+.985*rgba[k+3]/255);
    for(let c=0;c<3;c++)sum[c]+=a*Math.pow((rgba[k+c]+14)/269,2.4);
    w+=a;
   }
   if(!w)throw Error('missing colour');
   for(let c=0;c<3;c++)rgb[4*i+c]=Math.min(255,Math.round(sum[c]*255/w));
  });
  fs.writeFileSync(dir+file,rgb);
  if(g.images){
   const buffer=g.buffers.push({uri:file,byteLength:rgb.length})-1;
   const bufferView=g.bufferViews.push({buffer,byteOffset:0,byteLength:rgb.length})-1;
   const att=g.meshes[0].primitives[0].attributes;
   att.COLOR_0=g.accessors.push({bufferView,count,componentType:5121,type:'VEC4',normalized:true})-1;
   delete att.TEXCOORD_0;delete g.materials[0].pbrMetallicRoughness.baseColorTexture;
   for(const k of ['images','textures','extensionsUsed','extensionsRequired'])delete g[k];
   g.materials[0].alphaMode='OPAQUE';delete g.materials[0].alphaCutoff;
   fs.writeFileSync(dir+id+'-far.gltf',JSON.stringify(g));
  }
 }
}
