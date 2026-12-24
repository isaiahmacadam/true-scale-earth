// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3
// Run from the project root with meshoptimizer 1.3.0 available to Node (or MESHOPT pointing to its index.js).
// Source mesh fitted from two CC0 Mint models. See runner.obj. No rasters or motion data in the shape.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT || 'meshoptimizer');
await M.ready;
const raw = [], parts = [];
for (const line of readFileSync('tools/people/runner.obj', 'utf8').split('\n')) {
  const [tag, ...fields] = line.split(' ');
  if (tag === 'o') parts.push([]);
  if (tag === 'v') raw.push(fields.filter(x=>x!=='#').map(Number));
  if (tag === 'f') parts.at(-1).push(fields.map(i => raw[i - 1]));
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t*t*(3-2*t); };
const all = { p: [], b: [], lod: [[], [], []] };
for (const [head, triangles] of parts.entries()) {
  const points = [], ids = new Map(), indices = [];
  function vertex([x,y,z,mark,b,c,w]) {
    // Flatten the join at the throat. Put the ear above the shoulder rather than over the chest.
    const join = smooth(1.435,1.515,y) * (1-smooth(1.51,1.558,y)) * (1-smooth(.042,.091,x));
    if (head) {
      x -= .029 * smooth(1.47,1.54,y);
      z *= .959;
      if (x > .065) x -= (x-.065)*.065;
    }
    if (!head && y>1.44) mark=0;
    const radius = Math.hypot(x+.005,z);
    if(radius>.01 && radius<.079) {
      x += join*(.046/radius-1)*(x+.005);
      z += join*(.046/radius-1)*z;
    }
    // Close grip around the palm without moving the wrist.
    if(!head && z>.17 && y<.827){
      const curl=smooth(.827,.699,y);
      z-=(.018+.008*Math.cos((x+.04)*31))*curl;
      y+=.022*curl*curl;
      x+=.013*curl;
    }
    // A rolled edge on the tee, raised stitching and a firmer shoe sole.
    if(!head && z<.158) {
      const rib = .004*Math.exp(-(((y-.899)/.006)**2)) + .002*Math.exp(-(((y-.911)/.009)**2));
      const hem = .003*Math.exp(-(((y-1.407-.32*z)/.008)**2));
      x += Math.sign(x)*(rib+hem);
    }
    if(y<.165) {
      const foot=1-smooth(.071,.158,y);
      x*=1-.14*foot;
      // Round the toe up to the ball-of-foot pivot used by gait.js.
      y=Math.max(0,y-.002*foot)+.027*foot*smooth(.114,.166,x);
    }
    const key=[x,y,z].map(u=>Math.round(10000*u)).join();
    if(ids.has(key)) return ids.get(key);
    const i=points.length;
    ids.set(key,i);
    points.push([x,y,z,mark,b,c,w]); return i;
  }
  // Clip crossing faces exactly on the sagittal plane before mirroring.
  for (const tri of triangles) {
    const ring=[];
    for(let i=0;i<3;i++){
      const a=tri[i], b=tri[(i+1)%3];
      if(a[2]>=0) ring.push(vertex(a));
      if(a[2]*b[2]<0){
        const t=a[2]/(a[2]-b[2]), v=a.map((u,j)=>u+t*(b[j]-u));
        v.splice(4,3,...(a[2]>0 ? a:b).slice(4));v[2]=0;ring.push(vertex(v));
      }
    }
    for(let i=2;i<ring.length;i++){
      const f=[ring[0],ring[i-1],ring[i]];
      if(new Set(f).size===3)indices.push(...f);
    }
  }
  if(!head) {
    // Fill the neckline left by removing the original ponytail. Shared edges cancel in pairs.
    const border=new Map();
    for(let j=0;j<indices.length;j+=3)for(let k=0;k<3;k++){
      const a=indices[j+k],b=indices[j+(k+1)%3],key=Math.min(a,b)+','+Math.max(a,b);
      if(border.has(key))border.delete(key); else border.set(key,[a,b]);
    }
    // Bridge the open cut from the nape across the shoulder to the spine.
    // A single fan from the spine folds over itself near the sleeve.
    const edge=new Map();
    for(const [a,b] of border.values()) {
      if([a,b].every(i=>points[i][0]<-.032 && points[i][1]>1.325 && points[i][1]<1.495)
         && (points[a][2]>0 || points[b][2]>0)) edge.set(a,b);
    }
    const link=(x,y,z,b,c,w)=>points.push([x,y,z,0,b,c,w])-1;
    const nape=link(-.052,1.494,0,3,4,12);
    const spine=link(-.069,1.458,0,2,3,25);
    const upper=link(-.102,1.412,0,2,3,7);
    const blade=link(-.098,1.414,.078,2,3,7);
    const rear=link(-.086,1.401,.142,2,8,15);
    let i=[...edge.keys()].find(k=>points[k][1]>1.49);
    if(i==null) throw Error('Missing nape');
    const start=i, ring=[i];
    while(edge.has(i)){
      i=edge.get(i);
      if(ring.length>edge.size) throw Error('Back boundary is cyclic');
      ring.push(i);
    }
    if(points[i][2]!==0 || ring.length!==edge.size+1) throw Error('Unjoined back');
    const split=ring.findIndex(j=>points[j][2]>.112);
    const join=ring.findLastIndex(j=>points[j][2]>.115);
    if(split<1||join<=split)throw Error('Missing shoulder seam');
    for(let j=0;j<ring.length-1;j++){
      indices.push(ring[j+1],ring[j],j<split||j>=join?blade:rear);
    }
    indices.push(start,nape,spine, start,spine,blade, spine,upper,blade,
      upper,i,blade, ring[split],blade,rear, ring[join],rear,blade);
  }
  const skin=points.map(([x,y,z,mark,b,c,w])=>{
    if (head || y>1.48 && z<.07) return [3,4,Math.round(63*smooth(1.467,1.535,y)),head?Math.round(mark):0];
    // Pelvis carries the middle of the waistband across the mirror plane.
    if (y>.77 && y<.936 && z<.162) {
      const leg=(1-smooth(.79,.924,y)) * smooth(0,.036,z);
      return [0,14,Math.round(63*leg),0];
    }
    // Blend the inner sleeve into the chest. Keep this region on the upper arm, above the elbow.
    if (y>1.144 && y<1.36 && z>.122 && z<.178) {
      const sleeve=smooth(.113,.18,z);
      return [2,8,Math.round(63*sleeve),0];
    }
    // Fit uses four influences. Keep the two principal weights per vertex.
    const right = j => j>=5 && j<=7 || j>=11 && j<=13 ? j+3 : j;
    return [right(b),right(c),w,0];
  });
  const pos=Float32Array.from(points.flatMap(([x,y,z])=>[x,y,z]));
  const attr=Float32Array.from(skin.flatMap(([b,c,w,m])=>[b+(c-b)*w/63,m]));
  const budgets=head?[1360,262,48]:[2530,528,110], map=new Map();
  let idx=Uint32Array.from(indices);
  for(let level=0;level<3;level++){
    const count=budgets[level]*3;
    idx=M.simplifyWithAttributes(idx,pos,3,attr,2,[.007,.024],null,count,1,['Permissive','Prune'])[0];
    if(idx.length>count)throw Error('reduction failed');
    for(const i of idx){
      if(!map.has(i)){
        map.set(i,all.p.length/3);
        all.p.push(...points[i].slice(0,3));all.b.push(...skin[i]);
      }
      all.lod[level].push(map.get(i));
    }
  }
}
const n=all.p.length/3, out=[];
function write(values, channels, wide){
  for(let k=0;k<channels;k++){
    let prev=0; const high=[];
    for(let i=k;i<values.length;i+=channels){
      const d=values[i]-prev; prev=values[i];
      const z=wide ? d>=0 ? 2*d : -2*d-1 : d;
      out.push(z&255); if(wide) high.push(z>>8);
    }
    out.push(...high);
  }
}
write(all.p.map(x=>Math.round(x*4000)),3,true);
write(all.b,4,false);
for(const faces of all.lod)write(faces,1,true);
const data=deflateSync(Buffer.from(out),{level:9});
console.log(n,all.lod.map(f=>f.length*2/3),data.length);
writeFileSync('src/world/person-form.js',`// 3D made with: GPT Astra 6.3. Written by tools/people/pack-person.mjs from runner.obj (Mint, CC0).
export const build = 'slender', COUNT = ${n}, LODS = [${all.lod.map(l=>l.length)}], DATA = '${data.toString('base64')}';
`);
