// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-paint.mjs vancouver output.csv [tile ...]
// Cut each drawn triangle of road paint against the triangles that support it. The height
// difference is linear on the intersection, so both extremes are at its corners.
// A row is a tile record, including all dashes, squares or parts of a symbol, at one level.
// Count clearances below -1 mm or over 30 mm, cross-slopes differing by over 1 in 2
// and 30 mm, reversed faces and width loss over 1 mm. Areas under 0.005 mm² are rounding.
import fs from 'node:fs'; import zlib from 'node:zlib';
import {parse} from '../src/city/format.js';
import {Streets} from '../src/play/streets.js';
import {lay} from '../src/city/tile.worker.js';
import {Terrain} from '../src/city/terrain.js';
import {coarse,single} from '../src/city/coarse.js';
import {Crags} from '../src/city/profile.js';
import {pack} from './distant-pack.mjs';
import {unpack} from '../src/city/distant.js';
import {ramps,dip} from '../src/city/ramps.js';
const base='public/data/'+process.argv[2]+'/', man=JSON.parse(fs.readFileSync(base+'city.json')), raw=n=>parse(Uint8Array.from(zlib.gunzipSync(fs.readFileSync(base+n+'.bin'))).buffer);
const S=new Streets(raw('streets')), T=new Terrain(raw('terrain'),man.extent);
await globalThis.onmessage({data:{init:{terrain:T.parts(),extent:man.extent,sea:man.seaLevel,own:man.ownDecks}}});
const {abs,min,max,hypot,floor,round}=Math;
const names=['white','dashes','yellow','zebra','crossing','yellow-dashes','stop','other',...Array(8).fill('arrow')], bike=['bike-edge','bike-middle','bike','green','squares','shared','blocks'];
function tri(p){
 const [[x,y,z],[u,v,w],[a,b,c]]=p,X=u-x,Y=v-y,A=a-x,B=b-y,det=X*B-Y*A;
 return {p,x,y,z,det,gx:((w-z)*B-(c-z)*Y)/det,gy:((c-z)*X-(w-z)*A)/det,l:min(x,u,a),r:max(x,u,a),b:min(y,v,b),t:max(y,v,b)};
}
const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function intersect(t,g){
 let p=t.p;
 for(let i=0;i<3;i++){
  const a=g.p[i],b=g.p[(i+1)%3],out=[];
  let u=p.at(-1),s=area(a,b,u);
  for(const v of p){const e=area(a,b,v);if(s*e<0){const f=s/(s-e);out.push([u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f]);} if(e>=0)out.push(v);s=e;u=v;}
  if(out.length<3)return; p=out;
 }
 let w=0;for(let i=2;i<p.length;i++)w+=abs(area(p[0],p[i-1],p[i]));if(w>1e-8)return p;
}
const cells=(t,f)=>{for(let j=floor(t.b/6);j<=floor(t.t/6);j++)for(let i=floor(t.l/6);i<=floor(t.r/6);i++)f(j*128+i)};
function index({pos,idx,nor,mat},grid){
 const bins=new Map(),at=i=>[round(pos[i*3]*grid)/grid,-round(pos[i*3+2]*grid)/grid,round(pos[i*3+1]*grid)/grid];
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k],m=mat[a*4];if(nor[a*4+1]<=0||m===14||m===16)continue;
  const t=tri([at(a),at(idx[k+1]),at(idx[k+2])]);if(t.det<1e-7)continue;t.mat=m;
  cells(t,key=>{let bin=bins.get(key);if(!bin)bins.set(key,bin=[]);bin.push(t)});
 }
 return bins;
}
const z=(t,x,y)=>t.z+(x-t.x)*t.gx+(y-t.y)*t.gy;
const csv=fs.createWriteStream(process.argv[3]), by={}, levels=['near','mixed-mid','mid','light','packed-light','together-light'], files=process.argv.slice(4);
csv.write('tile,id,kind,deck,ramp,x,y,street,cross,level,low_mm,high_mm,steep,back,narrow,under,float,unsupported\n');
const mm=x=>Math.round(x*10000)/10;
for(const [i,j] of man.tiles){
 const id=i+'_'+j;if(files.length&&!files.includes(id))continue;
 const d=raw('tiles/'+id);if(!d.markn.length)continue;
 const {x:X,y:Y}=d.meta,{paint,ground}=lay(d,true,false),{starts,idx,pos}=paint, r=ramps(d.ramp);
 const baseGround=lay(d,false,false).ground, light=coarse({...baseGround,idx:baseGround.mid}), together=coarse({...ground,idx:ground.mid});
 T.crags=new Crags();T.crags.add(X,Y,d.crag);
 const {arrays,hubs}=pack(light,T,X,Y),packed=unpack({...arrays,meta:{hubs},froad:new Uint8Array(),falley:new Uint8Array(),fpier:[],frail:[]},T,X,Y).light;
 const point=i=>[pos[i*3],-pos[i*3+2],pos[i*3+1]], pieces=[];
 for(let k=0;k<starts.length;k++){
  const lo=starts[k],hi=starts[k+1]??idx.length;if(lo===hi)continue;
  const kind=d.markk[k],m=kind&15,name=kind&32?bike[m]:names[m],deck=+(!!(kind&16)),p=[];
  let ramp=0,back=0,narrow=0;
  for(let n=lo;n<hi;n+=3){
   const t=tri([point(idx[n]),point(idx[n+1]),point(idx[n+2])]); if(t.det<=0)back=1;
   if(t.p.some(([x,y])=>dip(r,x,y)>0))ramp=1;
   const w=kind&32?[.1,.1,1.2,2.7,.4,1.2,1.5][m]:[.11,.11,.11,.6,.2,.11,.45][m];
   if(w&&n%6===lo%6&&n+5<hi){const [a,b,c]=t.p;let length=hypot(a[0]-b[0],a[1]-b[1]);if(kind&32&&(m===2||m===5)?length<w-.001:abs(t.det)<(w-.001)*length)narrow=1;}
   p.push(t);
  }
  const x=X+p[0].x,y=Y+p[0].y,at=[id,k,name,deck,ramp,x.toFixed(2),y.toFixed(2),...S.where(x,y).map(s=>JSON.stringify(s))];
  pieces.push({at,p,back,narrow,deck,name});
 }
 let bins;
 for(const [h,layer] of levels.entries()){
  if(h!==2)bins=h<3?index({...ground,idx:single(h?ground.mid:ground.idx,ground.pos.length/3)},512):index(h===3?light:h===4?packed:together,128);
  for(const {at,p,back,narrow,deck,name} of pieces){
   let lo=Infinity,hi=-Infinity,steep=0,lost=0;
   for(const t of p){
    if(abs(t.det)<1e-9)continue;
    let seen=false;
    cells(t,key=>{for(const g of bins.get(key)||[]){
     if(g.last===t||g.r<t.l||g.l>t.r||g.t<t.b||g.b>t.t)continue;g.last=t;
     if(!deck&&g.mat===17||deck&&g.mat===0)continue;
     const cut=intersect(t,g);if(!cut)continue;
     const gaps=cut.map(([x,y])=>z(t,x,y)-z(g,x,y)+(h>=2?.1:0));if(g.mat!==17&&g.mat!==0&&gaps.every(a=>abs(a)>1))continue;
     seen=true;lo=min(lo,...gaps);hi=max(hi,...gaps);
     if(hypot(g.gx-t.gx,g.gy-t.gy)>.5&&max(...gaps)-min(...gaps)>.03)steep=1;
    }});
    if(!seen&&t.l>=0&&t.b>=0&&t.t<=400&&t.r<=400)lost=1;
   }
   const under=+(lo<-.001),floating=+(hi>.03),bad=steep||back||narrow||under||floating||lost;
   for(const id of [layer,layer+' '+name, ...at[3]?[layer+' decks']:[],...at[4]?[layer+' ramps']:[]]){
    const o=by[id]??={total:0,bad:0,steep:0,back:0,narrow:0,under:0,float:0,lost:0};o.total++;o.bad+=+!!bad;o.steep+=steep;o.back+=back;o.narrow+=narrow;o.under+=under;o.float+=floating;o.lost+=lost;
   }
   csv.write([...at,layer,isFinite(lo)?mm(lo):'',isFinite(hi)?mm(hi):'',steep,back,narrow,under,floating,lost].join(',')+'\n');
  }
 }
 console.log(id,by.near.total,by.near.bad);
}
csv.end();console.table(by);if(Object.values(by).some(o=>o.bad))process.exitCode=1;
