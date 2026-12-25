// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Scene } from 'three';
import { dress } from '../src/life/wardrobe.js';
import { choose, fits, harbour } from '../src/world/person-harbour.js';
import { decode, Library } from '../src/world/person-library.js';
import { pose } from '../src/world/person-motion.js';

const catalog = JSON.parse(readFileSync('public/characters/catalog.json'));
function file(person, level) {
  const b = gunzipSync(readFileSync('public/characters/' + person.name + '-' + level + '.bin'));
  return decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),level==='motion');
}

test('each Vancouver look has a texture, a build and three compatible weighted shapes', () => {
  assert.equal(catalog.length,55);
  const ids = new Set();
  for(const person of catalog){
    assert.ok(['slender','average','muscular','heavy'].includes(person.build));
    for(const [id,role] of person.looks){
      assert.equal(role==='run',person.run);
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
  assert.equal(ids.size,120);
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

test('run clubs prefer different people, while children, props and seated poses keep their rig',()=>{
  const seen = new Map(), p={role:'jog',clip:'trot',run:0,still:'trot',build:'slender'};
  assert.ok(fits(p));
  for(const changes of [{child:true},{holds:'umbrella'},{clip:'sit'},{build:'heavy'}]) assert.ok(!fits({...p,...changes}));
  for(let i=0;i<6;i++){
    const build=i<3?'slender':'average';
    const {person} = choose(catalog,{...p,n:i,build},false,seen);
    assert.equal(person.build,build);
    assert.ok(person.run && person.build!=='muscular' && !seen.has(person.name));
    seen.set(person.name,1);
  }
  assert.equal(choose(catalog,{...p,n:7,build:'muscular'},false,seen).person.build,'muscular');
});

test('the full roster can be selected in the right weather without changing a build',()=>{
  const ids=new Set();
  for(let n=0;n<2400;n++){
    for(const [role,build] of [['jog','slender'],['jog','average'],['jog','muscular'],['walk','slender'],['walk','average']]){
      for(const cold of [true,false]){
        const {person,id}=choose(catalog,{role,build,n},cold,new Map());
        assert.equal(person.build,build);
        ids.add(id);
      }
    }
  }
  assert.equal(ids.size,120);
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
  p.holds='umbrella';
  assert.equal(draw(),false);
  assert.equal(h.batch.mesh.visible,false);
  p.holds='';p.seen=false;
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
    if(role==='walk')assert.equal(got.person.build,build);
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
  assert.equal(Object.keys(all).length,55*4+120);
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
