// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import { json } from '../city/format.js';
import { Library, layers } from './person-library.js';
import { Batch, MOST } from './person-batch.js';
import { pose } from './person-motion.js';

const supported=new Set(['stand','standPockets','walk','easy','brisk','neat','walkPockets','easyPockets','jog','trot','jogSpot','winded']);
export function fits(p){
  if(p.child || p.elder || p.key || p.cart || p.build==='heavy' || !supported.has(p.clip))return false;
  if(p.holds && p.holds!=='pockets')return false;
  if(p.run!==undefined)return true;
  if(p.moves || p.scene)return false;
  return !p.still && !p.stay && (p.role==='walk'||p.role==='visit'||p.role==='jog');
}

// Keep the simulation's seed, builds, routes, speeds and head count. No drawn person
// is picked by their address. Avoid using a second copy of a club member nearby.
export function choose(catalog,p,cold,neighbors) {
  const running=p.role==='jog',seed=Math.imul(p.n+17,2654435761)>>>0;
  const target=running?'run':cold?'outerwear':seed%20===0?'work':seed%4===1?'office':'street';
  // A woman stays a woman and a man a man, or the figure gets the height of the other: women here are up to 1.73 m, men up to 1.86 m.
  // Where no runner has both, the build gives way. In the wardrobe a woman has narrower shoulders for her height than any man.
  const shoulders=p.body?.[2],woman=shoulders===undefined?undefined:shoulders<.97;
  const same=catalog.filter(c=>c.run===running && (woman===undefined || c.woman===woman)),built=same.filter(c=>c.build===p.build);
  let best=-Infinity,choice;
  for(const person of built.length||!running?built:same){
    if(!running && person.looks[0][1]==='work' && target!=='work')continue;
    const options=person.looks.filter(l=>l[1]===target);
    const pool=options.length?options:person.looks;
    const first=(seed>>>8)%pool.length;
    let index=first;
    for(let i=1;i<pool.length && neighbors.has(pool[index][0]);i++)index=(first+i)%pool.length;
    const variant=person.looks.indexOf(pool[index]);
    const id=person.looks[variant][0];
    const repeats=neighbors.get(person.name)||0;
    const shirt=running && (id<=9||id>=14&&id<=19||id>=23);
    const score=(options.length?6:0)+(shirt ? .55 : 0)-(neighbors.has(id)?8:0)
      -repeats*12+(((Math.imul(seed^Math.imul(id,389),1597334677)>>>0)%997)/997);
    if(score>best){best=score;choice={person,variant,id}}
  }
  return choice;
}
export async function harbour(scene){
  const [catalog,budget]=await Promise.all([json('./characters/catalog.json'),json('./people/load.json')]);
  const maps=layers(budget.atOnce.computer),lib=new Library(maps,catalog);
  const batch=new Batch(scene,maps),states=new WeakMap(),shown=new Set();
  return {batch,lib,states,draw(list,people,small,most,near){
    batch.begin();lib.begin();shown.clear();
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
      const close=p.d<near && this.near<Math.min(most[0],MOST.near);
      const textured=(close || (p.d<Math.min(small,33)&&this.mid<Math.min(most[1],MOST.mid))) &&
        (lib.pictures.size<maps.image.depth || lib.pictures.has(id));
      const motion=lib.need(key+'motion');
      let level='far',shape,slot=-1;
      if(textured) {
        lib.pictures.add(id);
        slot=lib.resident.get(id)??-1;
        level=close?'near':'mid';
        shape=lib.need(key+level);
        if(!shape && close && this.mid<Math.min(most[1],MOST.mid) && (lib.retry(key+'near')||lib.files.get(key+'mid'))){level='mid';shape=lib.need(key+'mid')}
      }
      if(!shape||slot<0){
        if(textured&&!lib.retry(id)&&!lib.retry(key+level)&&!lib.files.has(key+'far'))continue;
        level='far';slot=-1;shape=lib.need(key+'far');
      }
      if(!shape||!motion)continue;
      const row=batch.put(level,p,shape,variant);
      if(row===undefined)continue;
      if(level!=='far')this[level]++;
      pose(batch.table.image.data,row,s,p,people.time,motion,slot);
      shown.add(p);
    }
    batch.end();lib.pump();
    return shown;
  }};
}
