// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { shapes } from '../src/world/person.js';
import { Figures } from '../src/world/figures.js';
import { ROW, FRAMES, table } from '../src/life/gait.js';

const levels = await shapes();
test('runner fits each level, stands on the ground and has a valid rig', () => {
  for (const [i,g] of levels.entries()) {
    const { position:p, normal:n, aBone:b }=g.attributes;
    assert.equal(g.userData.build,'slender');
    assert.ok(g.index.count/3 <= [8000,1600,330][i]);
    assert.ok(g.index.count>0 && g.index.array.every(k=>k<p.count));
    assert.ok(p.array.every(Number.isFinite) && n.array.every(Number.isFinite));
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(Math.abs(min.y)<.02 && max.y>1.68 && max.y<1.76);
    assert.ok(Math.abs(min.z+max.z)<.001 && max.z<.36);
    for(let j=0;j<p.count;j++) {
      for(const k of [b.getX(j),b.getY(j)]) assert.ok(k>=0 && k<17 && Number.isInteger(k));
      assert.ok(b.getZ(j)>=0 && b.getZ(j)<=1);
    }
  }
});

test('the running and walking poses keep nearby vertices together', () => {
  const {w,d}=table();
  const g=levels[0], I=g.index.array, {position:p,aBone:b}=g.attributes;
  for(const clip of ['walk','jog','stand']) {
    let worst=0, floor=Infinity, highest=-Infinity;
    for(let frame=0;frame<FRAMES;frame++){
      const row=(ROW[clip]+frame)*w*4;
      const vertices=new Float32Array(p.array.length);
      let low=Infinity;
      for(let i=0;i<p.count;i++){
        const dot=(bone,k)=>{
          const j=row+bone*12+4*k;
          return d[j]*p.getX(i)+d[j+1]*p.getY(i)+d[j+2]*p.getZ(i)+d[j+3];
        };
        for(let k=0;k<3;k++)vertices[i*3+k]=dot(b.getX(i),k)*(1-b.getZ(i))+dot(b.getY(i),k)*b.getZ(i);
        low=Math.min(low,vertices[i*3+1]);
      }
      floor=Math.min(low,floor);highest=Math.max(highest,low);
      for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++){
        const l=I[i+j]*3,r=I[i+(j+1)%3]*3;
        const length=v=>Math.hypot(v[l]-v[r],v[l+1]-v[r+1],v[l+2]-v[r+2]);
        worst=Math.max(worst,length(vertices)-length(p.array));
      }
    }
    console.log(clip,{worst,floor,highest});
    assert.ok(worst<.085,clip+' has a stretched edge');
    assert.ok(floor>-.035 && floor<.025);
  }
});

test('guest is optional, stays with one walker and yields to a marked figure',async()=>{
  const prev = globalThis.location;
  try {
    globalThis.location={search:''};
    const normal=new Figures(new Scene());
    await normal.ready;
    assert.equal(normal.runner,undefined);
    globalThis.location={search:'?person=new'};
    const preview=new Figures(new Scene());
    await preview.ready;
    const person=(role)=>({role,seen:true,d:3,draw:Array.from({length:6},()=>[1,.85,.92,1])});
    const a=person('walk'), b=person('jog'), child={...person('walk'),child:true};
    const saved=structuredClone(a.draw);
    assert.equal(preview.runner([child,a],36,11,[2,6]),a);
    assert.equal(preview.runner([b,a],36,11,[2,6]),a);
    b.star=true;
    assert.equal(preview.runner([a,b],36,11,[2,6]),b);
    assert.deepEqual(a.draw,saved);
    preview.draw([a,b],500);
    assert.equal(preview.near.n,1);
    preview.draw([],500);
    assert.equal(preview.near.n,0);
  } finally {
    if(prev===undefined)delete globalThis.location;else globalThis.location=prev;
  }
});

test('the guest is as tall as the women around her, never as a man', async () => {
  const { dress } = await import('../src/life/wardrobe.js'), before = globalThis.location; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  try {
    globalThis.location = { search: '?person=new' };
    const scene = new Scene(), shown = new Figures(scene); await shown.ready;
    const slots = scene.children.filter(m => m.geometry?.userData.build === 'slender'), heights = [];
    const person = role => { const o = dress(rnd, role, { temp: 5, rain: false }); return { ...o, role, holds: '', seen: true, d: 3, draw: [[0, 0, 0, 0], [0, 0, 0, 1], o.body, o.tone, o.tone2, [0, ...o.cut]] }; };
    for (let i = 0; i < 300; i++) {
      const crowd = Array.from({ length: 6 }, (_, k) => person(k % 2 ? 'jog' : 'walk')), guest = shown.runner(crowd, 36, 11, [2, 6]);
      if (!guest) { assert.ok(crowd.every(p => p.elder || p.body[2] >= .97)); continue; }
      assert.ok(guest.body[2] < .97 && !guest.elder); for (const m of slots) if (m.geometry.instanceCount) heights.push(m.geometry.getAttribute('iBody').getX(0) * 1.72);
    }
    heights.sort((a, b) => a - b); const middle = heights[heights.length >> 1];
    assert.ok(heights.length > 200 && heights[0] > 1.54 && heights.at(-1) < 1.74 && middle > 1.60 && middle < 1.67, `${heights[0]} ${middle} ${heights.at(-1)}`);
    const tall = person('walk'); tall.star = true; tall.draw[2] = [1.08, 1, 1, 1]; shown.runner([tall], 36, 11, [2, 6]);
    assert.ok(slots.some(m => m.geometry.instanceCount && m.geometry.getAttribute('iBody').getX(0) < 1.01));
  } finally { if (before === undefined) delete globalThis.location; else globalThis.location = before; }
});

// Exercise the browser-only guest path without an image decoder in Node.
test('one local head map serves all distances and a failed load keeps the usual crowd',async t=>{
  const {TextureLoader,Texture,SRGBColorSpace}=await import('three');
  const previous=globalThis.location, doc=globalThis.document;
  const map=new Texture(), requests=[];
  t.mock.method(TextureLoader.prototype,'loadAsync',async url=>{
    requests.push(url);
    if(requests.length>1)throw Error('unavailable');
    return map;
  });
  try {
    globalThis.document={};
    globalThis.location={search:''};
    await new Figures(new Scene()).ready;
    assert.deepEqual(requests,[]);
    globalThis.location={search:'?person=new'};
    const scene=new Scene(), shown=new Figures(scene);
    await shown.ready;
    assert.deepEqual(requests,['./people/runner.webp']);
    assert.equal(typeof shown.runner,'function');
    const slots=scene.children.filter(m=>m.geometry?.userData.build==='slender'&&!m.castShadow);
    assert.equal(slots.length,3);
    assert.equal(new Set(slots.map(m=>m.material)).size,1);
    assert.equal(map.colorSpace,SRGBColorSpace);
    assert.equal(map.flipY,false);
    const failed=new Figures(new Scene());
    await failed.ready;
    assert.equal(failed.runner,undefined);
    failed.draw([{seen:true,d:3,draw:Array.from({length:6},()=>[1,1,1,1])}],500);
    assert.equal(failed.near.n,1);
  }finally{
    if(previous===undefined)delete globalThis.location;else globalThis.location=previous;
    if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
  }
});

test('phones keep the usual crowd and load no map, as the record of the picture says', async t => {
  const { TextureLoader } = await import('three'), { readFileSync } = await import('node:fs');
  const record = JSON.parse(readFileSync(new URL('../public/people/runner.json', import.meta.url)));
  assert.deepEqual(record.on, ['computer']);
  const load = t.mock.method(TextureLoader.prototype, 'loadAsync', async () => { throw Error('not on a phone'); });
  const before = { location: globalThis.location, document: globalThis.document, matchMedia: globalThis.matchMedia };
  try {
    globalThis.document = {}; globalThis.location = { search: '?person=new' };
    globalThis.matchMedia = q => ({ matches: q === '(pointer: coarse)' });
    const shown = new Figures(new Scene()); await shown.ready;
    assert.equal(shown.runner, undefined); assert.equal(load.mock.callCount(), 0);
  } finally { for (const [k, v] of Object.entries(before)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
});
