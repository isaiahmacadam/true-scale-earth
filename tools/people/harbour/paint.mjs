import fs from 'node:fs';
import {execFileSync as cmd} from 'node:child_process';
import {slots} from './atlas.mjs';
const colours={teal:'197f82',bone:'e2dece',berry:'903556',slate:'3d536b',coral:'ce6048',fog:'b3bfc2',navy:'24334d',ochre:'c38b3e',plum:'663d61',pine:'1d584b',sky:'699ac2',mulberry:'8b4969',butter:'e2be61',lake:'2977ac',clay:'b2523c',ink:'252837',moss:'687746',violet:'7568a1',rust:'ab4a32',onepiece:'2b3f66',suit:'7d2f3f',oxide:'ab3533',ice:'a3cdd0',sage:'719183',copper:'b26946',grey:'6c737a',blue:'42638a',rose:'b56575',wine:'7d3648',lilac:'9682b5',smoke:'625c65',jade:'328779',lavender:'a882ad',oat:'beb198',mist:'93a7b6',denim:'436889',charcoal:'30323c',pearl:'c8bcae',indigo:'3e496e',red:'af363c',mustard:'c99535',forest:'245549',olive:'656846',camel:'b39168',steel:'475b73'};
const clip=x=>Math.max(0,Math.min(255,Math.round(x)));
// What the clothes need to know about a dot of the picture: where on the body it lies (metres, 1.72 m tall, z to the front) and how much of it is arm.
function where({verts,faces,materials},n){
 const out=new Float32Array(n*n*4).fill(NaN),ys=verts.map(v=>v[0][1]),low=Math.min(...ys),k=1.72/(Math.max(...ys)-low),mid=(Math.max(...verts.map(v=>v[0][2]))+Math.min(...verts.map(v=>v[0][2])))/2;
 for(const tri of faces){
  const V=tri.map(i=>verts[i]);if(!materials[V[0][3]].endsWith('body'))continue;
  const P=V.map(v=>[v[2][0]*n,v[2][1]*n]),D=V.map(([p,,,,w])=>[p[0]*k,(p[1]-low)*k,(p[2]-mid)*k,Object.entries(w).reduce((s,[b,x])=>s+(/UpperArm|Forearm|Hand|Finger/.test(b)?x:0),0)]);
  const [a,b,c]=P,area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(!area)continue;
  const at=i=>[Math.max(0,Math.floor(Math.min(a[i],b[i],c[i])-1)),Math.min(n-1,Math.ceil(Math.max(a[i],b[i],c[i])+1))],[x0,x1]=at(0),[y0,y1]=at(1),edge=1.5/Math.sqrt(Math.abs(area)+1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const X=x+.5,Y=y+.5,s=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/area,t=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/area,r=1-s-t,o=4*(y*n+x);
   if(Math.min(r,s,t)<0&&(Math.min(r,s,t)<-edge||!Number.isNaN(out[o])))continue;
   for(let i=0;i<4;i++)out[o+i]=D[0][i]*r+D[1][i]*s+D[2][i]*t;
  }
 }
 return out;
}
// A safety vest over whatever somebody wears: two silver bands around it and one over each shoulder
const vests={yellow:[205,222,46],orange:[238,104,34]};
function vest([x,y,z,arm],l,col){
 const neck=z>0?1.40-Math.max(0,.13-Math.abs(x))*1.9:1.455,edge=!(arm<.42)||y<.90||y>1.53||(Math.abs(x)<.13&&y>neck);
 if(edge)return;
 const shade=.80+Math.min(1,l/140)*.24,band=y>.965&&y<1.01||y>1.115&&y<1.16||y>=1.16&&Math.abs(Math.abs(x)-.115)<.022;
 if(z>0&&Math.abs(x)<.005||y<.912)return col.map(c=>c*shade*.72);
 return (band?[198,203,200]:col).map(c=>c*shade);
}
// The skin beside the neck in the picture of a head, to give a body the skin of the head it gets
const skin=(im,n)=>[0,1,2].map(c=>{const l=[];for(let y=Math.floor(n*.60);y<n*.65;y++)for(let x=Math.floor(n*.35);x<n*.65;x++)if(Math.abs(x/n-.5)>.08)l.push(im[4*(y*n+x)+c]);return l.sort((a,b)=>a-b)[l.length>>1]});
function dye(m,u,v,r,g,b,col,palette,at){
 if(palette==='yellow'||palette==='orange'){const over=vest(at,.3*r+.59*g+.11*b,vests[palette]);if(over)return over;col=null}
 const l=.3*r+.59*g+.11*b,t=Math.abs(u-.5),warm=r-g>18&&g-b>7&&r-b>36;
 const tint=(med,f=.72,k=1)=>col.map(c=>clip(c*k+(l-med)*f));
 const orig=[r,g,b];
 if(m==='m300'||m==='m301'){
  if(t>.21&&v<.208)return (v>.197?[109,136,150]:[27,38,51]).map(c=>c+Math.min(l,50)*.15);
  if(t>.232&&v>.31&&v<.578)return (v>.47?[210,213,207]:[45,56,68]).map(c=>c+(l-125)*.05);
  if((t<.17&&v<.91)||(v>=.305&&v<.61&&t<.24)){
    const ripple=4*Math.sin(u*41+Math.sin(v*59)*1.7)+3*Math.sin(177*v+u*55);
    const trim=r>65&&g<r*.43&&b<r*.44&&v<.54&&v>.31&&t<.17;
    let k=trim?.56:t>.153?.78:1;
    if((v>.74&&v<.751||v>.104&&v<.115)&&t<.15)k+=.19;
    return col.map(c=>c*k+ripple);
  }
  // The shoes lie beside the arms. The dividing line follows the edge of the arm, or its inside would be painted like a shoe.
  const shoe=v<.7925?.23+(v-.637)*.212:v<.935?.263+(v-.7925)*.077:.29;
  if(v>.62&&t<shoe)return [158,172,177].map(c=>c+(l-60)*.5);
  return orig
 }
 if(m==='m002'&&col){const core=t<.166;
  if(core&&v<.845||v>.441&&v<.572&&!warm)return col.map(c=>c+(.058*(l-166))+4*Math.sin(u*57+Math.sin(v*30)));
  if(v<.247&&t>.177)return [46,53,62].map(c=>c+(l-158)*.36);
 }
 if(m==='f170'&&v>.2&&v<.297&&t<.09)return [26,27,32];
 if(m==='m017'&&(v>.515&&v<.729&&t<.112))return [40,39,48];
 if(m==='f012'&&v>.516&&v<.657&&u>.495&&u<.62&&r>g+6&&b>g+6)return col.map(c=>c*.73);
 if(m==='m017'&&u>.505&&u<.565&&v>.489&&v<.516&&r>28)return [18,19,24]; // no emblem on the jacket
 if(!col)return orig;
 const male=m[0]==='m',core=t<.166;
 if(!male&&t>.28&&v<.245||male&&t>.26&&v>.848)return orig;
 switch(m){
 // The children. The small print and the red tab on her trousers are taken off.
 case 'cf00':return r>g*1.35&&b>g*1.2&&v>.05&&v<.88&&t<.18?tint(92,.8):t<.18&&v>.05&&v<.78&&l>150?col.map(c=>c*.98):t>.17&&v>.6&&r>g*1.5?[126,146,172]:orig;
 case 'cf01':return g>=r&&g>b?tint(80,.9):orig;
 case 'cm00':return (t<.17||v>.42&&v<.85)&&b>r+30&&!warm?tint(82,.78):orig;
 case 'cm01':return (t<.18||v>.42&&v<.588)&&r>b*1.8&&r>84&&Math.hypot(u-.5,v-.47)>.07?tint(116,.8):orig;
 case 'f021':{
  const one=palette==='onepiece'||palette==='suit',[x,y,z,arm]=at;
  if(r>g*1.7&&b>g*1.2)return tint(75,one?.08:.8);
  if(one&&arm<.3&&y>.885&&(z<0?y<1.19:y<1.345-Math.max(0,.085-Math.abs(x))*.7&&(y<1.24||Math.abs(x)<.155)))return col.map(c=>c*(.72+Math.min(1,l/190)*.36));
  return orig;
 }
 case 'm021':return t>.215&&v<.143&&!(warm&&v<.05)?col.map(c=>c*(.62+Math.min(l,60)/120)):orig;
 case 'm175':case 'm176':{
  const word=m==='m175'?t<.085&&(v>.555&&v<.62||v>.30&&v<.352):u>.49&&u<.585&&v>.55&&v<.60||t<.075&&v>.255&&v<.315;
  if(word)return orig;
  if(!warm&&l>96&&Math.max(r,g,b)-Math.min(r,g,b)<46&&v<.92)return tint(200,.32);
  return m==='m175'&&t>.17&&v<.43&&b>r?[27,30,38].map(c=>c+(l-60)*.35):orig;
 }
 case 'f013':return (t<.185&&v<.816&&!warm&&l>44)?tint(106):orig;
 case 'm026':return (t<.19&&b>r+10&&v<.87)?tint(42,.9):orig;
 case 'f012':return ((core&&v<.79||v>.263&&v<.493)&&!warm&&l<102)?tint(28,.8):orig;
 case 'm024':return r>g*1.38&&r>42&&v<.84?tint(72,.74):orig;
 case 'm022':return b>r*1.46&&b>55?tint(49,.85):orig;
 case 'f001':return r>g+9&&b>g-9&&v<.8?tint(140):orig;
 case 'f003':return b>g+11&&r>g&&v<.83?tint(70):orig;
 case 'f005':return core&&v<.83&&!warm||v>.294&&v<.499&&!warm?tint(166,.56):orig;
 case 'f006':return g>r+9&&g>b+3?tint(131):orig;
 case 'f007':return ((core&&v<.82||v>.305&&v<.527)&&l<84&&r>=b&&r-g<27&&!warm&&l>12)?tint(34,.84):orig;
 case 'f008':return core&&v<.81&&!warm&&l>16?tint(100):orig;
 case 'f009':return (core&&v<.92||v>.26&&v<.515)&&r>b&&l>46&&!warm?tint(83):orig;
 case 'f017':return (core&&v<.75||v>.245&&v<.505)&&l>57&&!warm?tint(131):orig;
 case 'f018':return b>r+8&&v<.8?tint(58):orig;
 case 'f019':return core&&v<.79&&!warm&&l>24?tint(67):orig;
 case 'm001':return (core&&v<.8||v>.439&&v<.531)&&l<58?tint(25):orig;
 case 'm002':return core&&v<.84&&l>29||v>.445&&v<.57&&l>62&&!warm?tint(164):orig;
 case 'm003':return (core||v>.46)&&v<.84&&l>79?tint(160):orig;
 case 'm007':return (core&&v<.83||v>.44&&v<.84&&!core)&&b>r&&l>14&&l<134?tint(60):orig;
 case 'm009':return v<.845&&(core&&l>67||v>.46&&g>b+6&&l>42)?tint(139,.65):orig;
 case 'm010':return (core&&v<.425||v>.445&&v<.84)&&!warm&&l>32?tint(91):orig;
 case 'm011':return r>g+35&&v<.87?tint(107):orig;
 case 'm019':return b>r+12&&(core&&v<.84||v>.434&&v<.535)?tint(83):orig;
 case 'm023':return (core||v>.44)&&v<.84&&!warm&&l>28?tint(120):orig;
 case 'm027':return (core||v>.47)&&v<.816&&r>b+6&&l>22?tint(45):orig;
 case 'm204':case 'm250':return l>80&&(v<.84||t<.223)&&!warm?tint(194,.72):orig;
 case 'f014':case 'f015':case 'f016':case 'f020':return l<152&&l>6&&!warm?tint(({f014:27,f015:46,f016:111,f020:24})[m],.83):orig;
 case 'm008':case 'm020':return v<.84&&l>10&&l<75&&!warm?tint(27,.88):orig;
 case 'm013':return v>.427&&v<.84&&Math.abs(r-b)<20&&l>21?tint(62,.86):orig;
 }
 return orig;
}
const looks=JSON.parse(fs.readFileSync('looks.json')),dir='Vancouver/people/';
fs.mkdirSync(dir,{recursive:true});
for(const [key,name] of JSON.parse(fs.readFileSync('keys.json'))){
 if(process.argv.length>2&&!process.argv.includes(key))continue;
 const model=JSON.parse(fs.readFileSync(name+'_facial.fbx.json')),{materials:mats}=model,layout=slots(mats);
 const imgs=mats.map((m,i)=>{const n=layout[i][2],file=({f110_a_head:'f110_head_color_a',f015_glasses:'f015_glasses_opacity_color'})[m]||m+'_color';
 return cmd('magick',[file+'.tga','-resize',n+'x'+n+'!','-depth','8','rgba:-'],{maxBuffer:4e6})});
 const heads=name.includes('+')&&[imgs[mats.findIndex(m=>m.endsWith('head'))],cmd('magick',[mats[0].replace('body','head')+'_color.tga','-resize','444x444!','-depth','8','rgba:-'],{maxBuffer:4e6})].map(i=>skin(i,444)),tan=heads&&heads[0].map((v,c)=>v/heads[1][c]);
 const body=where(model,layout[mats.findIndex(m=>m.endsWith('body'))][2]);
 for(const look of looks.filter(l=>l.identity===key)){
 const col=look.palette==='source'||look.palette in vests?null:colours[look.palette].match(/../g).map(s=>parseInt(s,16)),b=Buffer.alloc(1024*1024*4,0);
 for(const [i,m] of mats.entries()){
  const [ox,oy,n]=layout[i],im=imgs[i];
  if(m.includes('pistol'))continue;
  for(let j=0;j<n*n;j++){
   const x=j%n,y=Math.floor(j/n),a=4*j,o=4*((oy+y)*1024+ox+x);
   let r=im[a],g=im[a+1],z=im[a+2];
   if(m.endsWith('body')){const was=[r,g,z];[r,g,z]=dye(m.slice(0,4),x/n,y/n,r,g,z,col,look.palette,body.subarray(a,a+4));if(tan&&r===was[0]&&g===was[1]&&z===was[2]&&r-z>14)[r,g,z]=was.map((v,c)=>v*tan[c])}
   if(m.endsWith('head')){const l=.29*r+.6*g+.11*z;r=r*.94+l*.06;g=g*.96+l*.04;z=z*.95+l*.05}
   // Outside of what is used a picture is black. At the edge of somebody's skin that would be seen as a dark line.
   if(tan&&r+g+z<30&&(m.endsWith('head')?y/n>.44&&x/n>.2:m.endsWith('body')&&y/n>.15))[r,g,z]=heads[0];
   b[o]=clip(r);b[o+1]=clip(g);b[o+2]=clip(z);b[o+3]=m.includes('opacity')||m.includes('glasses')?im[a+3]:255;
  }
 }
 const file=dir+look.id+'.webp';
 for(const q of [92,88,82,76,65]){
  cmd('magick',['-size','1024x1024','-depth','8','rgba:-','-resize','512x512','-strip','-quality',String(q),file],{input:b});
  if(fs.statSync(file).size<=64000)break;
 }
 console.log(look.id,key,fs.statSync(file).size);
 }
}
