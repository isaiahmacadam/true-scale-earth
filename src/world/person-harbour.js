// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import { json } from '../city/format.js';
import { Library, layers } from './person-library.js';
import { Batch } from './person-batch.js';
import { pose } from './person-motion.js';
import { borrow, rig } from './person-rig.js';
import { WEAR } from './figures.js';

const supported=new Set(['stand','standPockets','walk','easy','brisk','neat','walkPockets','easyPockets','jog','trot','jogSpot','winded']);
export function fits(p){
  if(p.child || p.elder || p.key || p.cart || p.build==='heavy' || !supported.has(p.clip))return false;
  if(p.holds && p.holds!=='pockets')return false;
  if(p.wear & WEAR.tote)return false;      // also while they stand or jog, or they would turn into somebody else
  if(p.run!==undefined)return true;
  if(p.moves || p.scene)return false;
  return !p.still && !p.stay && (p.role==='walk'||p.role==='visit'||p.role==='jog');
}

// Weight the clothes, never the neighbourhood. With only one or two people
// in some categories, a strict outfit filter makes a face recur every block.
// These are styling estimates. Layers include sweatshirts, knits and jackets.
const layersForCoolDays=new Set(['female-adult-03','female-adult-08','male-adult-17',
  'male-adult-02','male-adult-06','male-adult-12','male-adult-09','male-adult-03']);
function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
export function choose(catalog,p,cold,neighbors) {
  const running=p.role==='jog',seed=mix(p.n+17);
  const work=!running && !cold && p.build==='average' && seed%32===0;
  // A woman stays a woman and a man a man, or the figure gets the height of the other: women here are up to 1.73 m, men up to 1.86 m.
  // Where no runner has both, the build gives way. In the wardrobe a woman has narrower shoulders for her height than any man.
  const shoulders=p.body?.[2],woman=shoulders===undefined?undefined:shoulders<.97;
  const same=catalog.filter(c=>c.run===running && (woman===undefined || c.woman===woman)),built=same.filter(c=>c.build===p.build);
  let best=Infinity,choice;
  for(const person of built.length||!running?built:same){
    const looks=person.looks,first=looks[0][0];
    if((looks[0][1]==='work')!==work)continue;
    // One draw per identity. Extra colourways do not make a face more likely.
    let weight=1;
    if(running){
      if(person.name==='female-adult-12')weight=cold?1.35:1.12;
      if(person.name==='male-adult-10')weight=cold?1.1:.95;
    }else if(!work){
      if(looks.some(l=>l[1]==='outerwear'))weight=cold?4:1.2;
      else if(looks[0][1]==='office')weight=cold ? .65 : .8;
      else if(layersForCoolDays.has(person.name))weight=cold?1.4:1;
      else if(cold)weight=.08;
    }
    const pool=looks.filter(l=>cold?l[1]==='outerwear':l[1]!=='outerwear');
    const choices=pool.length?pool:looks;
    let index=mix(seed+first)%choices.length;
    for(let i=1;i<choices.length && neighbors.has(choices[index][0]);i++)index=(index+1)%choices.length;
    const look=choices[index],id=look[0];
    const u=(mix(seed^Math.imul(first,389))+.5)/4294967296;
    const score=(neighbors.get(person.name)||0)*2+(neighbors.has(id)?1:0)+1-Math.pow(u,1/weight);
    if(score<best){best=score;choice={person,variant:looks.indexOf(look),id}}
  }
  return choice;
}
export async function harbour(scene,renderer){
  const [catalog,budget]=await Promise.all([json('./characters/catalog.json'),json('./people/load.json')]);
  const maps=layers(budget.atOnce.computer),lib=new Library(maps,renderer,catalog);
  const batch=new Batch(scene,maps),states=new WeakMap(),shown=new Set();
  // Whoever has to hurry runs like one of our runners. Their movement comes along as soon as somebody near walks.
  const runner=[false,true].map(woman=>catalog.find(c=>c.run&&c.woman===woman&&c.build==='slender')||catalog.find(c=>c.run&&c.woman===woman));
  return {batch,lib,states,draw(list,people={time:0},small,most,near){
    batch.begin();lib.begin();shown.clear();
    const T=people.terrain,ground=T?(x,y,z)=>{const g=T.surface(x,y,z+.45);return Math.abs(g-z)<.32?g:z}:undefined;
    this.near=this.mid=0;
    const want=list.filter(p=>p.seen&&p.d<70&&fits(p)).sort((a,b)=>a.d-b.d);
    const used=new Map();
    for(const p of want){
      const s=states.get(p);
      if(s){used.set(s.person.name,(used.get(s.person.name)||0)+1);used.set(s.id,1)}
    }
    for(const p of want){
      let s=states.get(p);
      if(!s){
        s=choose(catalog,p,people.wet||people.temp<10,used);
        if(!s)continue;
        states.set(p,s);used.set(s.id,1);used.set(s.person.name,(used.get(s.person.name)||0)+1);
      }
      const {person,id,variant}=s,key=person.name+'-';
      const close=p.d<near && this.near<Math.min(most[0],5);
      const textured=(close || (p.d<Math.min(small,33)&&this.mid<Math.min(most[1],16))) &&
        (lib.pictures.size<maps.image.depth || lib.pictures.has(id));
      const motion=lib.need(key+'motion');
      let level='far',shape,slot=-1;
      if(textured) {
        lib.pictures.add(id);
        slot=lib.resident.get(id)??-1;
        level=close?'near':'mid';
        shape=lib.need(key+level);
        if(!shape && close && this.mid<Math.min(most[1],16) && (lib.retry(key+'near')||lib.files.get(key+'mid'))){level='mid';shape=lib.need(key+'mid')}
      }
      if(shape && level==='near' && !batch.fits(shape)){level='mid';shape=lib.need(key+'mid')}
      if(shape && !batch.fits(shape)){
        level='far';slot=-1;shape=lib.need(key+'far');
      }
      if(!shape||slot<0){
        if(textured&&!lib.retry(id)&&!lib.retry(key+level)&&!lib.files.has(key+'far'))continue;
        level='far';slot=-1;shape=lib.need(key+'far');
      }
      if(!shape||!motion)continue;
      const row=batch.put(level,p,shape,variant);
      if(row===undefined)continue;
      if(level!=='far')this[level]++;
      const lend=R=>{const r=runner[+person.woman],m=r&&lib.need(r.name+'-motion');if(m)borrow(R,rig(m,r))};
      pose(batch.table.image.data,row,s,p,people.time,motion,slot,{ground,lend});
      shown.add(p);
    }
    batch.end();lib.pump();
    return shown;
  }};
}
