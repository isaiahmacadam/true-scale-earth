import fs from 'node:fs';
import {execFileSync as cmd} from 'node:child_process';
import {slots} from './atlas.mjs';
const colours={teal:'197f82',bone:'e2dece',berry:'903556',slate:'3d536b',coral:'ce6048',fog:'b3bfc2',navy:'24334d',ochre:'c38b3e',plum:'663d61',pine:'1d584b',sky:'699ac2',mulberry:'8b4969',butter:'e2be61',lake:'2977ac',clay:'b2523c',ink:'252837',moss:'687746',violet:'7568a1',rust:'ab4a32',oxide:'ab3533',ice:'a3cdd0',sage:'719183',copper:'b26946',grey:'6c737a',blue:'42638a',rose:'b56575',wine:'7d3648',lilac:'9682b5',smoke:'625c65',jade:'328779',lavender:'a882ad',oat:'beb198',mist:'93a7b6',denim:'436889',charcoal:'30323c',pearl:'c8bcae',indigo:'3e496e',red:'af363c',mustard:'c99535',forest:'245549',olive:'656846',camel:'b39168',steel:'475b73'};
const clip=x=>Math.max(0,Math.min(255,Math.round(x)));
function dye(m,u,v,r,g,b,col){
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
 const {materials:mats}=JSON.parse(fs.readFileSync(name+'_facial.fbx.json')),layout=slots(mats);
 const imgs=mats.map((m,i)=>{const n=layout[i][2],file=({f110_a_head:'f110_head_color_a',f015_glasses:'f015_glasses_opacity_color'})[m]||m+'_color';
 return cmd('magick',[file+'.tga','-resize',n+'x'+n+'!','-depth','8','rgba:-'],{maxBuffer:4e6})});
 for(const look of looks.filter(l=>l.identity===key)){
 const col=look.palette==='source'?null:colours[look.palette].match(/../g).map(s=>parseInt(s,16)),b=Buffer.alloc(1024*1024*4,0);
 for(const [i,m] of mats.entries()){
  const [ox,oy,n]=layout[i],im=imgs[i];
  if(m.includes('pistol'))continue;
  for(let j=0;j<n*n;j++){
   const x=j%n,y=Math.floor(j/n),a=4*j,o=4*((oy+y)*1024+ox+x);
   let r=im[a],g=im[a+1],z=im[a+2];
   if(m.endsWith('body'))[r,g,z]=dye(m.slice(0,4),x/n,y/n,r,g,z,col);
   if(m.endsWith('head')){const l=.29*r+.6*g+.11*z;r=r*.94+l*.06;g=g*.96+l*.04;z=z*.95+l*.05}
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
