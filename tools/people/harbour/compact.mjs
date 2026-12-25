// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3
import {Quaternion,Vector3} from 'three';
// Convert the Harbour review files into independent quality tiers with one motion stream per identity.
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import path from 'node:path';
import {shrink} from './atlas.mjs';
const [src='Vancouver',dest='compact',...only]=process.argv.slice(2);
const read=f=>fs.readFileSync(path.join(src,f)), json=f=>JSON.parse(read(f));
fs.mkdirSync(dest,{recursive:true});
let total=0;
function emit(file,chunks){
 const zipped=gzipSync(Buffer.concat(chunks.map(c=>Buffer.from(c.buffer,c.byteOffset,c.byteLength))),{level:9});
 fs.writeFileSync(path.join(dest,file),zipped);total+=zipped.length;
}
function quant(array,Type,k){
 const out=Type.from(array,x=>Math.round(x*k));
 out.forEach((x,i)=>assert(Math.abs(array[i]-x/k)<.50001/k));return out
}
const roster=json('../looks.json').filter(l=>!only.length||only.includes(l.identity)).map(look=>{
 const near=look.id+'-near.gltf';
 return {...look,near,mid:look.id+'-mid.gltf',far:look.id+'-far.gltf',speed:json(near).extras.speed};
});
const groups=Map.groupBy(roster,row=>row.identity);
const catalog=[];
for(const [identity,people] of groups){
 const look=people[0], name=identity.toLowerCase().replaceAll('_','-');
 const entry={name,build:look.build,speed:Math.round(look.speed*1e5)/1e5,run:look.role==='run',woman:look.source.includes('Female'),looks:people.map(p=>[Number(p.id.slice(4)),p.role])};
 for(const level of ['near','mid','far']){
  const g=json(look[level]),b=g.buffers.map(r=>read(r.uri));
  function get(i){
   const a=g.accessors[i],v=g.bufferViews[a.bufferView],d=b[v.buffer],Type=({5121:Uint8Array,5123:Uint16Array,5126:Float32Array})[a.componentType];
   return new Type(d.buffer,d.byteOffset+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
  }
  const m=g.meshes[0].primitives[0],a=m.attributes,I=get(m.indices),J=get(a.JOINTS_0),W=get(a.WEIGHTS_0),count=J.length/4;
  const w=quant(W,Uint16Array,65535);
  for(let i=0;i<w.length;i+=4){
    let j=i,sum=0;
    for(let t=i;t<i+4;t++){sum+=w[t];if(w[t]>w[j]) j=t}
    w[j]+=65535-sum;
  }
  const data=[new Uint16Array([35,count,I.length,level==='far'?people.length:0]),I,quant(get(a.POSITION),Int16Array,16000),w];
  if(level!=='far')data.push(quant(get(a.TEXCOORD_0),Uint16Array,64000));
  data.push(J,quant(get(a.NORMAL),Int8Array,127));
  if(level==='far')for(const p of people)data.push(read(p.id+'-rgb.bin'));
  else data.push(quant(get(m.targets[0].POSITION),Int8Array,16000));
  emit(name+'-'+level+'.bin',data);
  if(level!=='near')continue;
  const tracks=g.animations[0].samplers,n=get(tracks[0].input).length;
  assert.equal(tracks.length,71);assert.equal(g.skins[0].joints.length,35);
  const frames=new Int16Array((n-1)*35*7);
  for(let bone=0;bone<35;bone++){
   const t=quant(get(tracks[2*bone].output),Int16Array,16000),q=quant(get(tracks[2*bone+1].output),Int16Array,32767);
   for(let i=0;i<n-1;i++){
    const at=(i*35+bone)*7;
    frames.set(t.subarray(i*3,i*3+3),at);frames.set(q.subarray(i*4,i*4+4),at+3);
   }
  }
  const blink=get(tracks[70].input);
  emit(name+'-motion.bin',[new Uint16Array([35,n-1,30,Math.round(blink[1]*1000)]),frames,...extra(g,look,get,entry.run)]);
 }
 catalog.push(entry);
}
fs.writeFileSync(path.join(dest,'catalog.json'),JSON.stringify(catalog));
console.log(groups.size,'identities',roster.length,'looks',total,'bytes');
// Extra Microsoft takes for stopping and for the runner who drops to a walk.
function extra(g,look,get,run){
 const j=JSON.parse(fs.readFileSync(path.join(src,'..',look.source+'_facial.fbx.json')));
 const y=j.verts.map(([v])=>v[1]), scale=1.72/(Math.max(...y)-Math.min(...y));
 const female=look.source.includes('Female');
 const names=g.skins[0].joints.map(i=>g.nodes[i].name.replaceAll('_',' '));
 const a=g.meshes[0].primitives[0].attributes, P=get(a.POSITION),W=get(a.WEIGHTS_0),J=get(a.JOINTS_0);
 const v=b=>new Vector3(...b).multiplyScalar(scale),q=b=>new Quaternion(b[4],b[5],b[6],b[3]).normalize();
 function take(clip,step){
  const frames=JSON.parse(fs.readFileSync(path.join(src,'..',clip+'.max.fbx.json')));
  if(look.source.includes('Child'))shrink(j.bind,frames);
  const n=frames.length-1,d=v(frames[n].Pelvis).sub(v(frames[0].Pelvis)),rows=[];
  for(let i=0;i<n;i+=step){
   const frame=frames[i],bones=names.map(k=>{
    const b=j.bind[k],f=frame[k]||frame.Head;
    const rot=q(f).multiply(q(b).invert()).normalize();
    return {t:v(f).addScaledVector(d,-i/n).sub(v(b).applyQuaternion(rot)),rot};
   });
   let floor=Infinity;
   for(let h=0;h<P.length/3;h++)if(P[3*h+1]<.105){
    let low=0;
    for(let l=4*h;l<4*h+4;l++)if(W[l]){
     const b=bones[J[l]];
     low+=W[l]*(new Vector3().fromArray(P,3*h).applyQuaternion(b.rot).y+b.t.y)
    }
    floor=Math.min(floor,low)
   }
   for(const {t,rot} of bones){
    t.y-=floor;
    rows.push(...quant(t.toArray(),Int16Array,16000),...quant(rot.toArray(),Int16Array,32767))
   }
  }
  return [new Uint16Array([rows.length/245,n,Math.round(d.z*30000/n),step]),new Int16Array(rows)]
 }
 return [...take(female?'f_idle_look_around_01':'m_idle_breathe_01',4),...(run?take(female?'f_walk_neutral_03':'m_walk_neutral_02',1):[])];
}
