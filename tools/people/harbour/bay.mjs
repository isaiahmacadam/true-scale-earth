// True Scale Earth, © 2026 Isaiah Macadam and contributors. See LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Adapted from Microsoft Rocketbox (MIT, see CREDITS.md).
// Run in a fresh copy of harbour after fetch.py and sample.py. Builds only Bay.
// node bay.mjs && node make.mjs && node far.mjs && node compact.mjs Vancouver compact
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Vector3} from 'three';
import {slots} from './atlas.mjs';
const save=(file,data)=>fs.writeFileSync(file,JSON.stringify(data));
const read=name=>JSON.parse(fs.readFileSync(name+'_facial.fbx.json'));
const shell=read('Female_Adult_12'), denim=read('Female_Adult_01'), head=read('Sports_Female_02');
const verts=[],faces=[],materials=['shell_body','bay_head','bay_opacity','pack','shoes'];
const clamp=v=>Math.max(0,Math.min(1,v));
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const source='Bay_Female', identity='bay', build='average';
const looks=['van-180','van-181'].map(id=>({id,identity,role:'outerwear',source,build}));

// Keep entire UV islands at cuffs, waist and ankles. No breaks across the face or fingers.
function parts(mesh,choose){
 const vs=mesh.verts, group=vs.map((v,i)=>i);
 const find=i=>group[i]===i?i:group[i]=find(group[i]);
 for(const [a,b,c] of mesh.faces)for(const k of [b,c])group[find(k)]=find(a);
 for(const [root,list] of Map.groupBy(mesh.faces,f=>find(f[0]))){
   const ids=new Map(), points=[...new Set(list.flat())].map(i=>vs[i]);
   const bounds=[0,1,2].map(i=>points.map(v=>v[0][i]));
   const edit=choose(vs[root][3],...bounds.map(a=>Math.min(...a)),...bounds.map(a=>Math.max(...a)));
   if(!edit)continue;
   for(const f of list)faces.push(f.map(i=>{
     if(!ids.has(i)){const v=structuredClone(vs[i]);edit(v);ids.set(i,verts.push(v)-1)}
     return ids.get(i);
   }));
 }
}
parts(shell,(m,x,y,z,X,Y)=>m===0 && y>.90 && (Y>1.03 || (y>.91 && Y>1.01 && z<-.149)) && (([p])=>{
 const [a,b,c]=p, ease=clamp((.31-Math.abs(a))*10)*clamp((1.4-b)*5);
 // Fuller windproof shell with an extended drop tail and room at the hip.
 p[0]*=1+.075*ease;p[2]+=ease*(c+.02)*.105;
 if(b>1.30&&b<1.414&&Math.abs(a)<.085&&c>.015&&c<.068)p[2]-=.010;
 p[1]-=ease*clamp((1.07-b)*8)*(.034-.12*c);
}));
parts(denim,(m,x,y,z,X,Y)=>m===0&&y<.05&& ((v)=>{
 const [p,,uv]=v;
 if(Y<.1){v[3]=4;return}
 uv[1]=.514+(uv[1]-.59)*1.18;
 const tuck=clamp((p[1]-.80)*9);
 p[0]*=1-.055*tuck;p[2]*=1-.08*tuck;
}));
parts(head,(m,x,y,z,X,Y)=>m!==0 && !(z<-.17&&y<1.4) && (m!==2||y>1.59&&Y<1.63) && (([p,,uv])=>{
 const [a,b,c]=p,side=Math.abs(a),front=clamp((c+.02)*25);
 const jaw=bell(b,1.546,.042),cheek=bell(b,1.581,.024);
 if(c>.02 && b>1.595 && b<1.644 && uv[1]<.5){
   p[1]-=.00125*bell(side,.03,.015)*bell(b,1.616,.006);
 }
 if(b<1.466){
   const inset=clamp((1.466-b)*40);
   p[0]*=1-.27*inset;p[2]-=.025*inset;
 }
 p[0]*=1+front*(.054*cheek-.066*jaw);
 p[2]+=front*(.004*cheek*bell(side,.044,.025)-.003*bell(b,1.579,.015)*bell(a,0,.012)+.003*bell(b,1.515,.013));
 p[1]+=front*(.0024*bell(side,.022,.009)*bell(b,1.546,.012)+.002*bell(side,.042,.016)*bell(b,1.614,.015));
 // Pull loose side hair back towards the knot.
 const sweep=clamp((b-1.615)*14)*clamp((.05-c)*14);
 p[2]-=.008*sweep;p[0]*=1-.095*sweep;
 uv[0]=Math.max(.005,Math.min(.995,uv[0]));uv[1]=Math.max(.005,Math.min(.995,uv[1]));
}));

// The pack, straps and chignon travel on the same skin as the clothes.
// Consecutive cross sections give the bag rounded corners and a flat back.
const vec=p=>new Vector3(...p);
function loft(rings,kind,weights){
 const start=verts.length, n=rings[0].length, last=rings.length-1;
 for(const [i,ring] of rings.entries())for(const [j,p] of ring.entries()){
   const tangent=vec(ring[(j+1)%n]).sub(vec(ring[(j+n-1)%n]));
   const up=vec(rings[Math.min(i+1,last)][j]).sub(vec(rings[Math.max(i-1,0)][j]));
   const norm=tangent.cross(up).normalize().toArray();
   const uv=[(.5+kind)/8,.06+.88*i/last];
   verts.push([p.map(x=>x/1000),norm,uv,3,weights(p,i)]);
   if(i){
     const a=start+i*n+j,b=start+i*n+(j+1)%n;
     faces.push([a-n,b-n,a],[a,b-n,b]);
   }
 }
}
const spine=()=>({Spine2:.84,Spine1:.16});
function oval(rings,kind,weights=spine,exp=.42,n=12){
 const pow=x=>Math.sign(x)*Math.abs(x)**exp;
 loft(rings.map(([y,w,d,z,x=0])=>Array.from({length:n},(_,i)=>{
   const a=i*Math.PI*2/n;
   return [x+w*pow(Math.sin(a)),y,z+d*pow(Math.cos(a))];
 })),kind,weights);
}
oval([[1004,2,2,-187],[1006,98,40,-187],[1023,125,66,-187],[1090,129,70,-188],[1238,122,59,-186],[1313,105,45,-182],[1345,76,34,-177],[1354,3,2,-176]],0);
oval([[1043,3,1,-244],[1045,89,16,-242],[1060,104,24,-240],[1155,102,23,-239],[1176,94,17,-241],[1178,6,2,-240]],1);
oval([[1150,102,24,-244],[1160,103,25,-244]],2);
oval([[1149,6,4,-266,63],[1170,6,4,-265,63]],3,spine,.6,6);
for(const side of [-1,1]){
 const path=[[85,1321,-211],[98,1407,-145],[113,1449,-83],[116,1438,-35],[114,1410,13],[111,1366,46],[108,1311,77],[106,1256,99],[112,1208,82],[134,1157,43],[163,1111,-28],[150,1078,-93],[112,1061,-187]];
 const strap=path.map(([x,y,z],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  const t=vec(b).sub(vec(a)).normalize(),out=vec([i>7?(i===12?.6:1):.22,t.z,-t.y]).normalize();
  const cross=t.clone().cross(out).normalize();
  return [[-1,-1],[1,-1],[1,.5],[.8,1],[-.8,1],[-1,.5]].map(([u,v])=>{
    const p=vec([x,y,z]).addScaledVector(cross,u*(i>8?12:18)).addScaledVector(out,v*6);
    return [p.x*side,p.y,p.z];
  });
 });
 if(side<0)for(const r of strap)r.reverse();
 const rig=([,y])=>{const f=clamp((1280-y)/230);return {Spine2:1-.78*f,Spine1:.78*f}};
 loft(strap,2,rig);
 loft(strap.slice(7,9).map(r=>r.map(([x,y,z])=>[x+side*1,y,z+3])),1,rig);
}
const hair=()=>({Head:1});
oval([[1560,6,5,-165],[1567,36,29,-167],[1591,51,44,-172],[1617,46,44,-172],[1639,31,24,-172],[1644,5,4,-172]],4,hair,.88,14);
oval([[1575,4,4,-191],[1585,38,24,-190],[1609,44,32,-187],[1624,25,21,-188],[1631,2,2,-190]],5,hair,.87,12);
oval([[1514,9,7,-129],[1531,34,23,-137],[1570,53,32,-146],[1610,35,22,-144]],4,hair,.94,12);
// Ribbed base layer bridges the two different neck cuts.
const knit=([,y])=>({Spine2:1-clamp((y-1380)/170),Neck:clamp((y-1380)/170)});
oval([[1280,62,78,-16],[1322,72,73,-16],[1371,78,61,-24],[1408,84,62,-34],[1431,94,59,-37],[1446,90,60,-44],[1458,74,60,-49],[1469,64,60,-52],[1470,46,45,-54]],6,knit,.91,20);
oval([[1304,5,2,93],[1329,6,3,90],[1333,4,2,86]],3,spine,.52,6);
const ground=Math.min(...verts.map(v=>v[0][1]));
for(const [p] of verts)p[1]-=ground;
const bind=structuredClone(shell.bind);
for(const joint of Object.values(bind))joint[1]-=ground;
// Preserve the outer lip and eyelid loops at portrait distance.
const detail=verts.map(([[x,y,z],,,m])=>+(m===1 && z>.034 && y>1.531 && y<1.632 || m===0 && Math.abs(x)>.539 && y<1.012 && z>.064 || m===3 && y>1.42));
save(source+'_facial.fbx.json',{bind,materials,verts,faces,detail});
save('keys.json',[[identity,source,'f_walk_neutral_03',1.72,build]]);
save('looks.json',looks);

// Paint the same 512 px atlas layout as the other cast members. Keep the
// original UVs for the eyelids, skin and seams. No baked lights or decals.
const magick=(args,input)=>execFileSync('magick',args,{input,maxBuffer:8e6});
const map=(id,size)=>magick([id+'_color.tga','-resize',size+'x'+size+'!','-depth','8','rgba:-']);
const islands=slots(materials), maps=['f012_body','f013_head','f013_opacity',null,'f001_body'].map((id,i)=>id&&map(id,islands[i][2]));
const jeans=map('f001_body',572);
const rgb=s=>s.match(/../g).map(x=>parseInt(x,16));
fs.mkdirSync('Vancouver/people',{recursive:true});
for(const [k,{id}] of looks.entries()){
 const out=Buffer.alloc(1024*1024*4),coat=rgb(k?'096062':'a3381d');
 const swatch=(k?['b5946a','937655','50473f','dfaa63']:['344759','44576a','202c38','db9645']).concat(['1a1717','241e1d','7e827a']).map(rgb);
 for(const [m,[ox,oy,n]] of islands.entries()){
   for(let i=0;i<n*n;i++){
     const u=(i%n+.5)/n,v=(Math.floor(i/n)+.5)/n,t=Math.abs(u-.5);
     const pos=4*((oy+Math.floor(i/n))*1024+ox+i%n);
     let [r,g,b,a]=maps[m]?.subarray(i*4,i*4+4)??[0,0,0,255];
     let c=[r,g,b],l=.3*r+.6*g+.1*b;
     if(m===0){
       if(t>.18&&v>.50){
         const p=4*(Math.min(571,Math.floor(n*(.59+(v-.514)/1.18)))*n+i%n);
         c=Array.from(jeans.subarray(p,p+3),q=>k?q*.67+4:q*.88+6);
       } else if(!(t>.29&&v<.26)){
         const trim=g>r*1.3&&g>b*1.25;
         const motif=v>.514&&v<.659&&u>.509&&u<.62;
         const pull=t<.003&&v>.58&&v<.813;
         const lined=bell(t,.125,.009)*bell(v,.706,.069);
         const cloth=motif?19+2*Math.sin(v*68):Math.min(l,55);
         const seam=Math.abs(t-.111+(v-.72)*.42)<.003&&v>.674&&v<.763;
         if(r>80&&r>g*1.22&&b<g&&v<.545)c=[126,130,122];else{
           const shade=(v>.815||v<.078||v>.788&&v<.814?.79:1)-.06*lined;
           c=pull||seam?[42,43,42]:trim&&!motif?[180,152,110]:coat.map(x=>x*shade+1.48*(cloth-25));
         }
       }
     }else if(m===1){
       const skin=clamp((r-b-7)/22)*clamp((v-.1)*20)*clamp((.56-v)*8);
       const blush=bell(t,.113,.053)*bell(v,.35,.03);
       const lip=bell(t,0,.043)*bell(v,.406,.013);
       const brow=bell(t,.075,.045)*bell(v,.245,.012);
       const contrast=(l-150)*.13*skin-42*brow;
       c=[r+contrast+7*blush-13+5*lip,g+contrast-16-8*blush-13*lip,b+contrast-15-4*blush-8*lip];
       // Give the irises more room than the few texels left after minification.
       if(v>.65 && v<.8 && t<.238)c=[126,130,122];
       const d=Math.hypot(u-.2635,v-.930);
       if(d<.036){
         const iris=clamp((.0185-d)*440),catchlight=bell(u,.257,.0036)*bell(v,.929,.0041);
         const brown=clamp((d-.009)*190)*clamp((.020-d)*285);
         c=c.map((q,h)=>q*(1-iris)*.91+iris*(13+[57,34,20][h]*brown+195*catchlight));
       }
     }else if(m===3){
       const material=Math.floor(u*8),grain=material>=4?2*Math.sin(45*v):2*Math.sin(475*v);
       c=(swatch[material]||swatch[2]).map(x=>x+grain);
     }else if(m===4)c=c.map(x=>x*.8+19);
     out.set(c.map(x=>Math.round(clamp(x/255)*255)),pos);out[pos+3]=m===2?a:255;
   }
 }
 const file='Vancouver/people/'+id+'.webp';
 for(const q of [92,89,86,82,78]){
   magick(['-size','1024x1024','-depth','8','rgba:-','-resize','512x512','-strip','-quality',String(q),file],out);
   if(fs.statSync(file).size<=35000)break;
 }
 console.log(id,fs.statSync(file).size);
}
