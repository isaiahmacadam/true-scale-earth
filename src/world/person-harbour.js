// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import { json } from '../city/format.js';
import { Library, layers } from './person-library.js';
import { Batch } from './person-batch.js';
import { carry, pose } from './person-motion.js';
import { THINGS, carried, thing } from './person-things.js';
import { borrow, rig } from './person-rig.js';
import { WEAR } from './figures.js';
import { dateOf } from '../life/calendar.js';
import { CLIPS } from '../life/gait.js';
import { perch } from '../life/perch.js';

// Which clothes belong to whom. Children, police, whoever wears a safety vest and whoever swims have their own, everybody else is dressed for a walk.
const USUAL=new Set(['street','outerwear','office','community']);
// On the sand without swimwear: shorts and short sleeves. And the swimmers with a head of somebody else are that person.
const SUMMER=/^(sports-male-04|female-adult-(08|12|13|17)|male-adult-(01|06|09|11|16))$/;
const FACE={'swim-rose':'female-adult-03','swim-ivy':'female-adult-08','swim-iris':'business-female-01','swim-ash':'male-adult-05','swim-oak':'male-adult-10','swim-elm':'male-adult-12'};
// Older people have outfits of their own, with grey hair (tools/people/harbour/retouch.mjs), and these three look older as they are
const OLDER=/^(male-adult-0[35]|business-female-02)$/;
// Nobody sits down in the grass in a suit, and a skirt or a robe has no folds for sitting cross-legged. So neither comes along to a scene there.
// Whoever plans a scene can say p.easy for the same.
const GRASS=/^(picnic|sand|sunbath|book|dig|strum|throwDisc|take|bump|set|spike|ready|floor|chase)/;
const NONE = /^$/, STIFF = /^(female-adult-(06|10|11|15)|business-.*|harbour|coal|ferry|male-adult-(15|19))$/;
// On a seat only a skirt, a robe or a long coat is in the way: it would hang down through the wood
const SKIRT=/^(female-adult-(06|09|10|11|15)|business-female-03|male-adult-(15|19))$/;
export const face=person=>FACE[person.name]||person.name;
function wears(p,work){
  if(p.child)return 'child';
  if(p.role==='jog')return 'run';
  if(p.role==='police')return 'police';
  if(p.role==='outreach'||p.role==='cleaner')return 'duty';
  if(p.role==='swim'||p.cut?.[2]>6)return 'beach';
  if(p.role==='beach')return 'sand';
  if(p.elder)return 'elder';
  return work?'work':'walk';
}

// How often somebody appears: 1 is ordinary. What is worn in the cold and in the heat is the same everywhere and stands here.
// Everything else belongs to the city: "outfits" in its people.json. These are its defaults, for a city that says nothing.
// A small number is meant: what gets less than a quarter of the most usual one is rare, and is let through exactly as often as its share says.
// Without that, a crowd shows it far too often, because nobody likes to meet the same face twice and so everybody gets a turn.
const OUTFITS={often:{'female-adult-06':.03,'female-adult-10':.003,'female-child-02':.02,'male-adult-15':.003,'male-adult-19':.003},suits:{offices:.35,elsewhere:.05}};
const RARE=.25;
// Sweatshirts, knits, jackets and long sleeves
const layersForCoolDays=new Set(['female-adult-03','female-adult-05','female-adult-06','female-adult-10','male-adult-15','male-adult-19','female-adult-08','female-adult-11','male-adult-17',
  'male-adult-02','male-adult-06','male-adult-12','male-adult-13','male-adult-20','male-adult-09','male-adult-03']);
// Offices: streets that are full by day (peak in people.json), on working days between 7 and 19
const atWork=(people,p)=>p.w?.area?.peak==='day'&&people.hour>=7&&people.hour<19&&dateOf(new Date().getFullYear(),people.day||1).weekday%6>0;
function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
// city: outfits as in people.json, offices: whether p walks between people at work, hot: too warm for a coat,
// visit: a number of its own for each visit, or everybody would meet the same rare person at the same moment
export function choose(catalog,p,cold,neighbors,{city={},offices=false,hot=false,visit=0}={}) {
  const often={...OUTFITS.often,...city.often},suit=(city.suits||OUTFITS.suits)[offices?'offices':'elsewhere'];
  const running=p.role==='jog',seed=mix(p.n+17);
  const kind=wears(p,!running && !cold && p.build==='average' && seed%32===0),own=!/walk|run|work|elder/.test(kind),easy=p.easy||p.moves||p.scene||GRASS.test(p.clip),fits=(l,c)=>kind==='elder'?(l[1]==='elder'||OLDER.test(c.name)&&USUAL.has(l[1])):kind==='sand'?SUMMER.test(c.name)&&/run|street/.test(l[1]):kind==='walk'?USUAL.has(l[1])&&!(p.spared&&l[1]==='office'):l[1]===kind;
  // A woman stays a woman and a man a man, or the figure gets the height of the other: women here are up to 1.73 m, men up to 1.86 m.
  // Where no runner has both, the build gives way. In the wardrobe a woman has narrower shoulders for her height than any man.
  // There is one policewoman. Beside her walks one of the men.
  const shoulders=p.body?.[2],woman=shoulders===undefined?undefined:shoulders<.97;
  // Heavy and muscular walkers are average ones made broader in person-motion.js.
  const build=running || p.build==='slender' ? p.build : 'average';
  const same=catalog.filter(c=>c.looks.some(l=>fits(l,c)) && (woman===undefined || c.woman===woman || kind==='police' && woman) && !(!own && !running && (easy ? STIFF : CLIPS[p.clip]?.seat ? SKIRT : NONE).test(c.name))),fit=same.filter(c=>c.build===build),built=p.elder||own?same:fit;
  const list=[];
  for(const person of built.length||!running?built:same){
    const looks=person.looks.filter(l=>fits(l,person)),first=looks[0][0];
    // One draw per identity. Extra colourways do not make a face more likely.
    let weight=1;
    if(own){if(cold && person.name==='male-child-02')weight=.05;}      // the boy in shorts
    else if(kind==='elder')weight=person.name==='business-female-02'?.5:cold&&!person.looks.some(l=>l[1]==='outerwear')?.25:1;
    else if(running){
      if(person.name==='female-adult-12')weight=cold?1.35:1.12;
      if(person.name==='male-adult-10')weight=cold?1.1:.95;
    }else if(kind==='walk'){
      if(p.spared)weight=looks[0][1]==='street'?.4:1;
      else if(looks.some(l=>l[1]==='outerwear'))weight=cold?2.4:hot?.4:1.2;
      else if(looks[0][1]==='office')weight=suit;
      else if(layersForCoolDays.has(person.name))weight=cold?1.6:1;
      else if(cold)weight=.08;
    }
    if(kind==='walk'||kind==='elder'||kind==='child')weight*=often[person.name]??1;
    if(weight>0)list.push({person,looks,first,weight});
  }
  const top=Math.max(...list.map(o=>o.weight)),all=list.reduce((n,o)=>n+o.weight,0);
  let best=Infinity,choice;
  for(const {person,looks,first,weight} of list){
    const usual=weight/top,met=neighbors.get(face(person))||0,rare=usual<RARE;
    if(rare&&(met||(mix(seed^Math.imul(first,7919)^visit)+.5)/4294967296>=weight/all))continue;
    const pool=looks.filter(l=>!!cold===(l[1]==='outerwear'));
    const choices=pool.length?pool:looks;
    let index=mix(seed+first)%choices.length;
    for(let i=1;i<choices.length && neighbors.has(choices[index][0]);i++)index=(index+1)%choices.length;
    const look=choices[index],id=look[0];
    const u=(mix(seed^Math.imul(first,389))+.5)/4294967296;
    const score=(rare?-1:met*2/usual+(neighbors.has(id)?1:0))+(kind==='police' && woman && !person.woman?1:0)+1-Math.pow(u,1/usual);
    if(score<best){best=score;choice={person,variant:person.looks.indexOf(look),id}}
  }
  return choice;
}
// Beyond 70 m the simple figures stand in. They get the colours and the cut of the same clothes (tones.mjs), so nobody changes on the way.
const KEEP=WEAR.tote|WEAR.umbrella|WEAR.phone|WEAR.cup;
function dressed(p,look){
  if(!look?.[2]||p.draw.length<6)return;
  const [skin,hair,top,legs,shoes,extra,wear,...cut]=look[2],[,,,,old]=p.draw;
  p.draw[3]=[skin,p.elder&&hair!==skin?0x8f8d88:hair,top,legs];
  p.draw[4]=[shoes,old[2]&(WEAR.umbrella|WEAR.tote)?old[1]:extra,wear|old[2]&KEEP,old[3]];
  p.draw[5]=[p.draw[5][0],...cut];
}
// Prepare the nearest three even behind the camera. Keep the exact shape and layer of each
// visible walker. If anything was missing on entry, the original figure lasts for that whole look.
function phoneLineup(list,states,shown,depth,near){
  const keep=[],next=[];
  for(const p of list){
    if(p.seen && shown.has(p))keep.push(p);
    else if(p.d<33)next.push(p);
  }
  let close=keep.some(p=>states.get(p).level==='near'),middle=keep.length-Number(close);
  const levels=new Map(keep.map(p=>[p,states.get(p).level]));
  for(const p of next.sort((a,b)=>a.d-b.d)){
    if(levels.size>=depth)break;
    if(!close && p.d<near){levels.set(p,'near');close=true}
    else if(middle<2){levels.set(p,'mid');middle++}
  }
  return levels;
}

export async function harbour(scene,renderer,light=false){
  const [catalog,budget]=await Promise.all([json('./characters/catalog.json'),json('./people/load.json')]);
  const maps=light?layers(Math.min(3,budget.atOnce.phone),256):layers(budget.atOnce.computer);
  const lib=new Library(maps,renderer,catalog,light);
  const batch=new Batch(scene,maps,light),states=new WeakMap(),shown=new Set(),visit=Math.random()*2**32|0;
  let watched;
  if(light){
    // Prepare a skeleton with its file, so several first poses cannot all build one in the same draw.
    lib.prepare=(key,m)=>{if(key.endsWith('-motion'))rig(m,catalog.find(c=>c.name+'-motion'===key))};
    const mesh=batch.mesh;
    lib.close=()=>{
      if(lib.closed)return;
      lib.closed=true;
      renderer?.domElement.removeEventListener('webglcontextlost',lib.close);
      globalThis.removeEventListener?.('memorypressure',lib.close);
      mesh.removeFromParent();batch.geo.dispose();mesh.material.dispose();mesh.customDepthMaterial.dispose();
      maps.dispose();batch.table.dispose();lib.files.clear();lib.resident.clear();lib.cachedBytes=0;lib.begin();
      for(const s of batch.slots)s.owner=s.held=s.model=null;
      shown.clear();
    };
    renderer?.domElement.addEventListener('webglcontextlost',lib.close,{once:true});
    globalThis.addEventListener?.('memorypressure',lib.close,{once:true});
  }
  // Whoever has to hurry runs like one of our runners. Their movement comes along as soon as somebody near walks.
  const runner=[false,true].map(woman=>catalog.find(c=>c.run&&c.woman===woman&&c.build==='slender')||catalog.find(c=>c.run&&c.woman===woman));
  return {batch,lib,states,draw(list,people={time:0},small,most,near){
    this.near=this.mid=0;
    if(lib.closed)return shown;
    const levels=light && phoneLineup(list,states,shown,maps.image.depth,near);
    if(light)for(const p of shown)if(!levels.has(p)||!p.seen)states.get(p).level=null;
    const previous=watched;
    if(light)watched=new WeakSet(list.filter(p=>p.seen));
    batch.begin();lib.begin();shown.clear();
    const T=people.terrain,ground=T?(x,y,z)=>{const g=T.surface(x,y,z+.45);return Math.abs(g-z)<.32?g:z}:undefined;
    // Everybody is somebody well before they come close
    const want=light?[...levels.keys()]:list.filter(p=>p.seen&&p.d<160).sort((a,b)=>a.d-b.d);
    const used=new Map(),count=s=>{const f=face(s.person);used.set(f,(used.get(f)||0)+1);used.set(s.id,1)};
    for(const p of want){
      const s=states.get(p);
      if(s)count(s);
    }
    for(const p of want){
      let s=states.get(p);
      if(!s){
        s=choose(catalog,p,people.wet||people.temp<10,used,{city:people.place?.outfits,offices:atWork(people,p),hot:people.temp>21,visit});
        if(!s)continue;
        states.set(p,s);if(!light)dressed(p,s.person.looks[s.variant]);count(s);
      }
      if(!light && p.d>=70)continue;
      const {person,id,variant}=s,key=person.name+'-';
      const motion=lib.need(key+'motion');
      let level='far',shape,slot=-1;
      if(light){
        level=levels.get(p);
        shape=lib.need(key+level);
        lib.pictures.add(id);
        slot=lib.resident.get(id)??-1;
        if(!p.seen || slot<0 || (!s.level && (!previous || previous.has(p))))continue;
      }else{
        const close=p.d<near && this.near<Math.min(most[0],5);
        const textured=(close || (p.d<Math.min(small,33)&&this.mid<Math.min(most[1],16))) &&
          (lib.pictures.size<maps.image.depth || lib.pictures.has(id));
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
      }
      if(!shape||!motion)continue;
      const row=batch.put(level,p,shape,variant);
      if(row===undefined)continue;
      if(level!=='far')this[level]++;
      const kind=carried(p),what=THINGS[kind];
      const lend=R=>{const r=runner[+person.woman],m=r&&lib.need(r.name+'-motion');if(m)borrow(R,rig(m,r))};
      if(CLIPS[p.clip]?.seat)s.perch=perch(p,people.seats,ground,s.perch);
      pose(batch.table.image.data,row,s,p,people.time,motion,slot,{ground,lend,thing:what,shape});
      if(what){
        const own=batch.put('far',s.holds||=({}),thing(kind,p.tone2?.[1]??0x33363b),0);
        if(own!==undefined)carry(batch.table.image.data,own,row,what);
      }
      if(light)s.level=level;
      shown.add(p);
    }
    batch.end();lib.pump();
    return shown;
  }};
}
