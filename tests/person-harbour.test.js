// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Scene } from 'three';
import { dress } from '../src/life/wardrobe.js';
import { WEAR, pack } from '../src/world/figures.js';
import { choose, face, harbour } from '../src/world/person-harbour.js';
import { decode, Library } from '../src/world/person-library.js';
import { pose } from '../src/world/person-motion.js';

const catalog = JSON.parse(readFileSync('public/characters/catalog.json'));
function file(person, level) {
  const b = gunzipSync(readFileSync('public/characters/' + person.name + '-' + level + '.bin'));
  return decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),level==='motion');
}

test('each Vancouver look has a texture, a build and three compatible weighted shapes', () => {
  assert.equal(catalog.length,69);
  const ids = new Set();
  for(const person of catalog){
    assert.ok(['slender','average','muscular','heavy','child'].includes(person.build));
    for(const [id,role,far] of person.looks){
      assert.equal(role==='run',person.run);
      assert.ok(far.length===10 && far.every(Number.isFinite),'what an outfit looks like from far away: node tools/people/harbour/tones.mjs');
      assert.ok(!ids.has(id)); ids.add(id);
      const tex = readFileSync('public/people/van-'+String(id).padStart(3,'0')+'.webp');
      assert.equal(tex.toString('ascii',8,12),'WEBP');
    }
    for(const [level,vertices,min,max] of [['near',4096,1,5350],['mid',1600,900,1420],['far',272,250,310]]){
      const {n, index, weight, joint, color} = file(person,level);
      const what=person.name+' '+level;
      assert.ok(n<=vertices && index.length%3===0 && index.length/3>=min && index.length/3<=max, what);
      assert.ok(index.every(v=>v<n) && joint.every(j=>j<35),what);
      if(level==='far') assert.equal(color.length,n*person.looks.length*4);
      for(let i=0;i<weight.length;i+=4){
        let sum=0;
        for(let j=0;j<4;j++){
          if(j && weight[i+j]) assert.ok(weight[i+j-1],what);
          sum+=weight[i+j];
        }
        assert.equal(sum,65535,what);
      }
    }
  }
  assert.equal(ids.size,179);
});

test('every actor can stop and restart, and club runners can drop to a walk', () => {
  for(const person of catalog){
    const motion = file(person,'motion'), state={person}, out = new Float32Array(428);
    if(person.run) assert.ok(motion.walk.speed>0);
    const p = {n:9,phase:.7,height:1,grow:1,draw:[[0,0,0,0]]};
    let now=0;
    for(const [clip,v] of [['stand',0],[person.run?'jog':'walk',2.5],['brisk',1.5],['stand',0]]){
      p.clip=clip; p.v=v;
      for(let i=0;i<9;i++){
        p.draw[0][0]+=v*.05; now+=.05; out.fill(NaN);
        pose(out,0,state,p,now,motion,1);
        assert.ok(out.every(Number.isFinite),person.name);
      }
      assert.equal(state.mix,v?1:0);
    }
  }
});

test('children, swimmers, police and workers with a vest wear what belongs to them, and nobody else does',()=>{
  const role=(p,cold=false,seen=new Map())=>{const c=choose(catalog,{n:1,build:'average',...p},cold,seen);return c.person.looks[c.variant][1]}, usual=['street','outerwear','office','community','work'];
  for(let n=0;n<300;n++)for(const cold of [true,false])for(const s of [.93,1.01]){
    const body=[1,1,s,1], is=(want,p)=>assert.equal(role({n,body,...p},cold),want);
    is('child',{child:true,build:''});is('child',{child:true,build:'',role:'play',cut:[.5,1.17,5]});
    is('police',{role:'police',elder:true});is('duty',{role:'cleaner'});is('duty',{role:'outreach',build:'slender',elder:true});
    is('beach',{role:'swim',build:'heavy',elder:n%2>0});is('beach',{role:'beach',cut:[.6,2,7]});is('run',{role:'jog',build:'slender'});
    for(const p of [{role:'walk'},{role:'gather',build:'heavy'},{role:'dog',build:'slender'},{role:'rest',spared:true}])assert.ok(usual.includes(role({n,body,...p},cold)),JSON.stringify(p));
    assert.ok(['run','street'].includes(role({n,body,role:'beach',cut:[.5,1.17,5]},cold)));
    assert.ok(!['office','work'].includes(role({n,body,role:'rest',spared:true},true)));
  }
  const pair=new Map(),her=n=>choose(catalog,{n,role:'police',body:[1,1,.93,1]},false,pair).person;const one=her(1);pair.set(face(one),1);assert.ok(one.woman && her(2)!==one);
  // on a beach nobody meets the same face twice before all have been seen
  const seen=new Map();
  for(let n=0;n<8;n++){const {person,id}=choose(catalog,{n,role:'swim',build:'average',body:[1,1,n%2?.93:1.01,1]},false,seen);assert.ok(!seen.has(face(person)));seen.set(face(person),1);seen.set(id,1)}
});

test('older people have grey hair of their own, and nobody sits in the grass in a suit or a skirt',()=>{
  const grey=new Set(catalog.flatMap(c=>c.looks.filter(l=>l[1]==='elder').map(l=>l[0]))),own=/^(male-adult-0[35]|business-female-02)$/,seen=new Set();
  assert.equal(grey.size,15);
  for(let n=0;n<400;n++)for(const woman of [0,1])for(const cold of [false,true]){
    const body=[1,1,woman?.93:1.02,1],old=choose(catalog,{n,role:'walk',build:'average',elder:true,body},cold,new Map()),young=choose(catalog,{n,role:'walk',build:'average',body},cold,new Map());
    assert.ok(grey.has(old.id)||own.test(old.person.name),old.person.name);assert.equal(old.person.woman,!!woman);assert.ok(!grey.has(young.id));seen.add(old.id);
    for(const more of [{easy:true},{scene:{}},{clip:'picnic'}])for(const elder of [false,true])assert.doesNotMatch(choose(catalog,{n,role:'walk',build:'average',body,elder,...more},cold,new Map()).person.name,/business|harbour|coal|ferry|female-adult-(06|1[015])|male-adult-1[59]/);
  }
  assert.ok(seen.size>=18,`${seen.size} outfits`);
});

test('from far away everybody keeps the colours of what they wear from close by, and what they carry',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('public/'+url.replace(/^\.\//,''))));
  const h=await harbour(new Scene());t.mock.method(h.lib,'pump',()=>{});
  const make=(n,o={})=>({role:'walk',clip:'walk',build:'average',n,phase:.2,v:1.4,height:1,grow:1,d:120,seen:true,body:[1,1,1.01,1],draw:[[0,0,0,0],[0,0,0,1],[1,1,1.01,1],[1,2,3,4],[5,6,WEAR.tote|WEAR.coat|WEAR.hood|WEAR.beard,.5],[.2,.1,.2,3]],...o});
  const p=make(1),q=make(2,{d:200});
  assert.ok(!h.draw([p,q],{time:1,temp:18},60,[4,10],11).has(p));
  const s=h.states.get(p),far=s.person.looks[s.variant][2];
  assert.deepEqual(p.draw[3],[far[0],far[1],far[2],far[3]]);
  assert.deepEqual(p.draw[4],[far[4],6,far[6]|WEAR.tote,.5]);
  assert.deepEqual(p.draw[5],[.2,...far.slice(7)]);
  assert.equal(h.states.get(q),undefined);assert.equal(q.draw[3][0],1);
  p.d=40;h.draw([p],{time:2,temp:18},60,[4,10],11);
  assert.equal(h.states.get(p),s);
});

test('small children have a larger head for their height, and it stays on their neck',()=>{
  const person=catalog.find(c=>c.name==='male-child-01'),motion=file(person,'motion'),head=k=>{const out=new Float32Array(428),p={n:3,phase:.3,height:.6,grow:1,child:true,clip:'stand',v:0,body:[.6,.92,.95,k],draw:[[0,0,0,0]]};pose(out,0,{person},p,1,motion,1);return out};
  const a=head(1),b=head(1.25),size=(o,j)=>Math.cbrt(Math.abs(det(o,j*12))),det=(o,i)=>o[i]*(o[i+5]*o[i+10]-o[i+6]*o[i+9])-o[i+1]*(o[i+4]*o[i+10]-o[i+6]*o[i+8])+o[i+2]*(o[i+4]*o[i+9]-o[i+5]*o[i+8]);
  for(let j=0;j<35;j++)assert.ok(Math.abs(size(b,j)/size(a,j)-(j===5||j===6?1.25:1))<1e-3,`joint ${j}`);
});

// Somebody who is drawn as one of the new people stays that one person, whatever they do next
test('nobody changes into somebody else at a stop, with a bag either',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('public/'+url.replace(/^\.\//,''))));
  const h=await harbour(new Scene());t.mock.method(h.lib,'pump',()=>{});
  const base={role:'walk',build:'average',phase:.2,height:1,grow:1,seen:true,body:[1,1,1.01,1]},one=(n,o={})=>({...base,n,clip:'walk',v:1.4,wear:0,holds:'',d:20+n,draw:[[0,0,0,0],[0,0,0,1],[1,1,1.01,1],[1,2,3,4],[5,6,o.wear||0,.5],[.2,.1,.2,3]],...o});
  const list=[one(1),one(2,{wear:WEAR.tote}),one(3,{holds:'pockets'}),one(4,{build:'slender'}),one(5,{wear:WEAR.tote,build:'slender'}),one(6,{child:true,build:'',wear:WEAR.cap})];
  const draw=()=>{const s=h.draw(list,{time:1,temp:15,hour:14,day:170},60,[6,34],11);return list.map(p=>s.has(p)?h.states.get(p):'old')};
  draw();for(const p of list){const s=h.states.get(p);if(s)for(const k of ['motion','near','mid','far'])h.lib.files.set(s.person.name+'-'+k,file(s.person,k))}
  const first=draw();assert.ok(first.filter(s=>s!=='old').length>=3);
  for(const [clip,v] of [['stand',0],['walkCarry',1.3],['stand',0],['wave',0],['brisk',1.6],['standPockets',0],['walk',1.2]])for(const d of [0,-14,9]){
    for(const p of list)Object.assign(p,{clip,v,d:20+p.n+d});assert.deepEqual(draw(),first,clip);
  }
});

test('children never have a beard, grey hair, or anything else that belongs to grown people',()=>{
  const greys=new Set(['#8c8986','#b5b2ae','#d6d3ce','#6d6a68'].map(pack));let n=0;
  const rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+3266489917>>>0)/4294967296)(3);
  for(let i=0;i<40000;i++){
    const c=dress(rnd,i%2?'child':'play',{temp:i%30,rain:i%7===0});n+=!!(c.wear&WEAR.turban);
    assert.ok(c.child&&!c.elder&&c.build===''&&!(c.wear&(WEAR.beard|WEAR.coat|WEAR.umbrella|WEAR.phone|WEAR.cup)),`wear ${c.wear}`);assert.ok(!greys.has(c.tone[1]));
  }
  assert.ok(n>0);
  for(const c of catalog)assert.equal(c.build==='child',c.looks.every(l=>l[1]==='child'),c.name);
});

test('run clubs prefer different people',()=>{
  const seen = new Map(), p={role:'jog',clip:'trot',run:0,still:'trot',build:'slender'};
  for(let i=0;i<6;i++){
    const build=i<3?'slender':'average';
    const {person} = choose(catalog,{...p,n:i,build},false,seen);
    assert.equal(person.build,build);
    assert.ok(person.run && person.build!=='muscular' && !seen.has(person.name));
    seen.set(person.name,1);
  }
  assert.equal(choose(catalog,{...p,n:7,build:'muscular'},false,seen).person.build,'muscular');
});

// Counts people in crowds of 30, where nobody likes to meet the same face twice
const LOCAL=JSON.parse(readFileSync('cities/vancouver/people.json'));
function crowds(n,{temp=15,offices=false,city=LOCAL.outfits}={}){
  const rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+3266489917>>>0)/4294967296)(11),out=[];
  for(let i=0,near;i<n;i++){
    if(i%30===0)near=new Map();
    const p={...dress(rnd,i%12?'walk':'child',{temp,rain:false,likely:LOCAL.builds.anyone}),role:'walk',clip:'walk',n:i},s=choose(catalog,p,temp<10,near,{city,offices,hot:temp>21}),f=face(s.person);
    out.push({p,name:s.person.name,woman:s.person.woman,kind:s.person.looks[s.variant][1],again:near.get(f)||0});near.set(f,(near.get(f)||0)+1);near.set(s.id,1);
  }
  return out;
}
const share=(list,f)=>list.filter(f).length/list.length;

test('rare clothes stay rare in a crowd',()=>{
  const all=crowds(180000),adults=all.filter(o=>!o.p.child),women=adults.filter(o=>o.woman),men=adults.filter(o=>!o.woman),is=name=>o=>o.name===name;
  // of everybody who is out, about one in 10,000
  for(const name of ['female-adult-10','male-adult-15','male-adult-19']){const s=share(all,is(name));assert.ok(s>1/40000&&s<1/5000,`${name} ${s}`)}
  const robes=[...new Set(Array.from({length:9},(_,i)=>i+1).map(visit=>{for(let n=0;;n++)if(choose(catalog,{n,role:'walk',build:'average',body:[1,1,.93,1]},false,new Map(),{city:LOCAL.outfits,visit:visit*999983}).person.name==='female-adult-10')return n}))];
  assert.ok(robes.length>5,'each visit has its own');
  const scarf=share(women,is('female-adult-06'));assert.ok(scarf>.0005&&scarf<.005,`headscarf ${scarf}`);
  // and the others still take turns: hardly anybody is met a fourth time among 30, and nobody is everywhere
  assert.ok(share(all,o=>o.again>2)<.05,`${share(all,o=>o.again>2)} four times`);
  assert.ok(Math.max(...[...new Set(adults.map(o=>o.name))].map(n=>share(adults,is(n))))<.09);
});

test('suits belong to the offices, coats to the cold, and a city can say otherwise',()=>{
  const suit=o=>o.kind==='office'&&o.name!=='business-female-02',street=crowds(12000),day=crowds(12000,{offices:true});
  assert.ok(share(street,suit)<.03,`${share(street,suit)}`);assert.ok(share(day,suit)>.08&&share(day,suit)<.2,`${share(day,suit)}`);
  const coat=t=>share(crowds(12000,{temp:t}),o=>o.kind==='outerwear');assert.ok(coat(4)>2*coat(24)&&coat(15)>coat(24));
  assert.equal(share(crowds(6000,{city:{often:{cedar:0,'female-adult-10':1},suits:{offices:0,elsewhere:0}}}),o=>o.name==='cedar'||suit(o)),0);
  assert.ok(share(crowds(6000,{city:{often:{'female-adult-10':1}}}),o=>o.name==='female-adult-10')>.03);
  // without a list of its own a city still has them rare, and every name in a list is somebody
  assert.ok(share(crowds(30000,{city:undefined}),o=>o.name==='female-adult-10')<.001);
  const names=new Set(catalog.map(c=>c.name));
  for(const c of readdirSync('cities',{withFileTypes:true}))if(c.isDirectory()&&existsSync(`cities/${c.name}/people.json`)){const o=JSON.parse(readFileSync(`cities/${c.name}/people.json`)).outfits;for(const [k,v] of Object.entries(o?.often||{}))assert.ok(names.has(k)&&v>=0,`${c.name}: ${k}`);if(o?.suits)assert.ok(o.suits.offices>=0&&o.suits.elsewhere>=0)}
});

test('the full roster can be selected in the right weather without changing a build',()=>{
  const ids=new Set(),EVEN=Object.fromEntries(catalog.map(c=>[c.name,1]));       // a city where nobody is rare
  for(let n=0;n<2400;n++){
    for(const [role,build] of [['jog','slender'],['jog','average'],['jog','muscular'],['walk','slender'],['walk','average']]){
      for(const cold of [true,false]){
        const {person,id}=choose(catalog,{role,build,n},cold,new Map(),{city:{often:EVEN},offices:n%2>0,hot:n%3>1});
        assert.equal(person.build,build);
        ids.add(id);
      }
    }
    for(const p of [{child:true},{role:'swim'},{role:'cleaner'},{role:'police'},{role:'walk',elder:true}])ids.add(choose(catalog,{n,build:'average',...p},n%2>0,new Map()).id);
  }
  assert.equal(ids.size,179);
});

test('the same club runner moves between levels and yields the slot when invisible or carrying a prop',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('public/'+url.replace(/^\.\//,''))));
  const h=await harbour(new Scene());
  const p={role:'jog',clip:'jog',run:2,still:'trot',build:'slender',draw:[[0,0,0,0]],n:10,
    phase:.26,v:2.5,height:1,grow:1,d:4,seen:true};
  const draw=()=>h.draw([p],{time:.1,temp:18},60,[4,10],11).has(p);
  const pump=t.mock.method(h.lib,'pump',()=>{});
  assert.equal(draw(),false);
  const state=h.states.get(p), key=state.person.name+'-';
  for(const k of ['motion','near','mid','far'])h.lib.files.set(key+k,file(state.person,k));
  h.lib.resident.set(state.id,0);
  for(const [d,level] of [[4,'near'],[15,'mid'],[42,'far'],[6,'near']]){
    p.d=d;
    assert.ok(draw());
    assert.equal(h.states.get(p),state);
    assert.equal(h.batch.slots.find(s=>s.used).level,level);
    assert.equal(h.batch.geo.drawRange.count,h.lib.files.get(key+level).index.length);
  }
  h.lib.resident.clear();
  h.lib.failed.set(state.id,Infinity);
  assert.ok(draw());
  assert.equal(h.batch.slots.find(s=>s.used).level,'far');
  Object.assign(p,{holds:'umbrella',wear:WEAR.umbrella,clip:'jogUmbrella'});
  assert.ok(draw());
  assert.equal(h.batch.slots.filter(s=>s.used).length,2);
  p.wear=0;p.seen=false;
  assert.equal(draw(),false);
  assert.equal(h.lib.pictures.size,0);
  assert.ok(pump.mock.callCount()>0);
});

test('individual runners and walkers use a broad mix even with no neighbours',()=>{
  for(const cold of [false,true]){
    for(const role of ['jog','walk']){
      const counts=new Map();
      for(let n=0;n<10000;n++){
        const p={role,build:'slender',n};
        const {person}=choose(catalog,p,cold,new Map());
        counts.set(person.name,(counts.get(person.name)||0)+1);
      }
      assert.ok(counts.size>=(role==='jog'?3:7));
      assert.ok(Math.max(...counts.values())<4000,'one outfit should not dominate the whole activity');
    }
  }
});

test('the desktop batch shares a bounded buffer and accepts a two-argument lineup',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('public/'+url.replace(/^\.\//,''))));
  const h=await harbour(new Scene()),g=h.batch.geo;
  t.mock.method(h.lib,'pump',()=>{});
  const bytes=[...Object.values(g.attributes),g.index].reduce((n,a)=>n+a.array.byteLength,0);
  assert.ok(bytes<=1600000);
  assert.equal(h.lib.layers.image.data,null);
  const p={role:'walk',clip:'walk',build:'average',draw:[[0,0,0,0]],n:9,phase:.2,v:1.4,height:1,grow:1,d:5,seen:true};
  h.draw([p],undefined,60,[4,10],11);
  assert.ok(h.states.get(p));
  const actor=catalog[0],near=file(actor,'near'), far=file(actor,'far');
  h.batch.begin();
  for(let i=0;i<4;i++)assert.equal(h.batch.put('near',{},near,0),i);
  while(h.batch.fits(far))assert.notEqual(h.batch.put('far',{},far,0),undefined);
  assert.equal(h.batch.put('near',{},near,0),undefined);
  h.batch.end();
  assert.ok(g.drawRange.count<=g.index.count);
  assert.ok(g.index.array.subarray(0,g.drawRange.count).every(v=>v<g.attributes.position.count));
  h.batch.begin();
  assert.equal(h.batch.put('far',{},far,1),0);
  h.batch.end();
  assert.equal(g.drawRange.count,far.index.length);
  const color=far.color.subarray(4*far.n);
  assert.equal(g.attributes.uv.array[0],color[0]+256*color[1]);
  assert.equal(g.attributes.uv.array[1],color[2]);
});

test('sixteen people close together all have their faces, and passing them sends nothing to the graphics card twice',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('public/'+url.replace(/^\.\//,''))));
  const h=await harbour(new Scene()),{batch}=h,g=batch.geo;
  t.mock.method(h.lib,'pump',()=>{});
  const list=Array.from({length:16},(_,n)=>({role:n%2?'jog':'walk',clip:'walk',run:n%2?1:undefined,build:'slender',draw:[[n,0,0,0]],n,phase:.2,v:1.4,height:1,grow:1,d:4+n*.3,seen:true}));
  const draw=()=>h.draw(list,{time:1,temp:18},60,[6,34],11);
  draw();
  let slot=0;
  for(const p of list){
    const {person,id}=h.states.get(p);
    for(const k of ['motion','near','mid','far'])h.lib.files.set(person.name+'-'+k,file(person,k));
    if(!h.lib.resident.has(id))h.lib.resident.set(id,slot++);
  }
  const all=Object.values(g.attributes).concat(g.index), sent=()=>all.reduce((n,a)=>n+a.updateRanges.length,0), clear=()=>all.forEach(a=>a.clearUpdateRanges());
  assert.equal(draw().size,16);
  assert.deepEqual([h.near,h.mid],[5,11]);
  // every corner that is drawn belongs to the one whose row it reads
  const right=()=>{for(const s of batch.slots.filter(s=>s.used)){assert.equal(s.held,s.model);for(let i=0;i<s.model.index.length;i++){const v=g.index.array[s.offset+i];assert.ok(v>=s.start&&v<s.start+s.model.n);assert.equal(g.attributes.row.array[v],s.row)}}};
  right();clear();
  [list[1].d,list[2].d]=[list[2].d,list[1].d];
  [list[8].d,list[9].d]=[list[9].d,list[8].d];
  assert.equal(draw().size,16);
  assert.equal(sent(),0);
  for(let i=0;i<60;i++){for(const p of list){p.d=3+(p.d*7.3+i*1.7)%60;p.seen=(p.n+i)%5>0}draw();right()}
});

test('a camera move frees old geometry without dropping the current actor',()=>{
  const lib=new Library(null);
  lib.files.set('moving',{bytes:3000000});
  lib.files.set('old',{bytes:2500000});
  lib.cachedBytes=5500000;
  lib.begin();
  lib.need('moving');
  lib.pump();
  assert.equal(lib.files.size,1);
  assert.ok(lib.files.has('moving'));
  assert.equal(lib.cachedBytes,3000000);
});

test('a woman is drawn as a woman and a man as a man, so that nobody gets the height of the other',()=>{
  const both={true:.93,false:1.01}, tall=[];
  for(const role of ['jog','walk'])for(const build of ['slender','average','muscular'])for(const woman of [true,false])for(let n=0;n<60;n++){
    const got=choose(catalog,{role,build,n,body:[1,1,both[woman],1]},n%2>0,new Map());
    if(!got){assert.ok(role==='walk',`${role} ${build}: nobody`);continue}
    assert.equal(got.person.woman,woman,`${role} ${build} ${got.person.name}`);
    if(role==='walk')assert.equal(got.person.build,build==='slender'?build:'average');
  }
  const rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+3266489917>>>0)/4294967296)(5);
  for(let i=0;i<4000;i++){const o=dress(rnd,'walk',{temp:18,rain:false});if(!o.child&&o.body[2]<.97)tall.push(o.height*1.72)}
  assert.ok(tall.length>1000 && Math.max(...tall)<1.74,`${Math.max(...tall)} m`);
});

test('a host that takes few files gets everybody in three packs, byte for byte',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'cast-')), before=k=>readFileSync('public/'+k);
  t.after(()=>rmSync(dir,{recursive:true}));
  for(const d of ['characters','people'])cpSync('public/'+d,join(dir,d),{recursive:true});
  execFileSync('node',['tools/text-data.mjs',dir]);
  const list=JSON.parse(readFileSync(join(dir,'characters/catalog.json'))), all={};
  for(const i of [0,1,2])Object.assign(all,JSON.parse(readFileSync(join(dir,`characters/pack-${i}.json`))));
  assert.equal(Object.keys(all).length,69*4+179);
  for(const k in all){assert.ok(Buffer.from(all[k],'base64').equals(before(k)),k);assert.ok(!existsSync(join(dir,k)),k)}
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(join(dir,url))));
  const lib=new Library(null,null,list), key=list[6].name+'-mid';
  lib.need(key);lib.pump();
  for(let i=0;i<200&&!lib.files.get(key);i++)await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(lib.files.get(key),file(list[6],'mid'));
});

test('every build shows the new people, except one made without them',()=>{
  const code=readFileSync('src/world/figures.js','utf8');
  assert.match(code,/const CAST = import\.meta\.env\?\.VITE_PEOPLE !== 'old'/);
  assert.match(code,/if \(CAST && people && /);
});

test('a lock of hair seen from behind takes its light from the side you look at',()=>{
  // three.js already turns the normal of a side seen from behind. Turned a second time, hair got hard black patches.
  assert.doesNotMatch(readFileSync('src/world/person-batch.js','utf8'),/gl_FrontFacing/);
});
