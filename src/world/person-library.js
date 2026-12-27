// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import * as THREE from 'three';
import { bytes, json, loosen, unpack } from '../city/format.js';

// A movement is an array of 35 rotations and translations per sample.
// Offsets are in 1/16000 metres. Quaternion components are signed unit shorts.
// The first number is 35, the count of joints, plus 256 for each list that is stored as steps with their bytes sorted (tools/people/squeeze.py): 1 corners, 2 places, 4 uv, 8 movements.
export function decode(buffer, motion) {
  let at = 0;
  function take(Type, n, list, step) {
    let a = new Type(buffer, at, n);
    at += a.byteLength;
    if (tight & list) { a = loosen(a); for (let i = step; i < n; i++) a[i] += a[i - step]; }
    return a;
  }
  let tight = 0;
  const [head, n, count, variants] = take(Uint16Array, 4);
  tight = head >> 8;
  if ((head & 255) !== 35 || !n) throw Error('Unexpected character data');
  let result;
  if (motion) {
    const move = take(Int16Array, n * 245, 8, 245);
    function clip() {
      const [frames, ticks, rate] = take(Uint16Array, 4);
      return { data: take(Int16Array, frames * 245, 8, 245), frames, ticks, speed: rate / 1000 };
    }
    result = { move: { data: move, frames: n, ticks: n }, blink: variants / 1000, idle: clip() };
    if (at < buffer.byteLength) result.walk = clip();
  } else {
    if (n > 4096 || count > 24000) throw Error('Character too large');
    result = { n, index: take(Uint16Array, count, 1, 1), position: take(Int16Array, 3*n, 2, 3), weight: take(Uint16Array, 4*n),
      uv: variants ? null : take(Uint16Array, 2*n, 4, 2), joint: take(Uint8Array, 4*n), normal: take(Int8Array, 3*n),
      blink: variants ? null : take(Int8Array, 3*n), color: variants ? take(Uint8Array, 4*n*variants) : null };
  }
  if (at !== buffer.byteLength) throw Error('Unexpected character length');
  result.bytes = buffer.byteLength;
  return result;
}

// Some hosts take few files. For them tools/text-data.mjs joins the people into a few packs, and the catalog says which one holds whom.
const packs = new Map();
async function file(path, pack) {
  if (pack === undefined) return bytes('./' + path);
  if (!packs.has(pack)) {
    const p = json(`./characters/pack-${pack}.json`);
    packs.set(pack, p); p.catch(() => packs.delete(pack));
  }
  return unpack((await packs.get(pack))[path]);
}

async function mesh(name, pack) {
  const buf = await file('characters/' + name + '.bin', pack);
  const data = new Uint8Array(buf);
  const raw = data[0] === 31 ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buf;
  return decode(raw, name.endsWith('-motion'));
}

// A frame supplies the queue in priority order again. Cancel obsolete work before it starts.
// At most three files and one picture in flight. Decoded meshes are shared across outfits.
export class Library {
  constructor(layers,renderer,catalog = [], light = false) {
    this.light = light;
    this.pack = new Map();
    for (const p of catalog) if (p.pack !== undefined) for (const k of [p.name, ...p.looks.map(l => l[0])]) this.pack.set(k, p.pack);
    this.renderer = renderer;
    renderer?.domElement.addEventListener("webglcontextrestored", () => this.resident.clear());
    this.files = new Map();
    this.cachedBytes = 0;
    this.wanted = new Set();
    this.layers = layers;
    this.resident = new Map();
    this.failed = new Map();
    this.busy = 0;
    this.queue = new Set();
    this.pictures = new Set();
  }
  begin() { this.wanted.clear(); this.queue.clear(); this.pictures.clear(); }
  need(name) {
    this.wanted.add(name);
    const file = this.files.get(name);
    if (!file && file !== null) this.queue.add(name);
    return file;
  }
  // Retain active files and at most 5 MB total when the camera moves on.
  // Large crowds may temporarily require more until they leave the frame.
  trim() {
    for (const [key,file] of this.files) {
      if (this.cachedBytes <= 5000000) break;
      if (!file || this.wanted.has(key)) continue;
      this.cachedBytes -= file.bytes;
      this.files.delete(key);
    }
  }
  pump() {
    // A phone starts just one job per draw, including motion, geometry and picture decoding.
    if (this.closed || this.light && (this.loading || this.busy)) return;
    if (this.cachedBytes > 5000000) this.trim();
    for (const key of this.queue) {
      if (this.busy >= 3) break;
      if (this.files.has(key) || this.retry(key)) continue;
      this.files.set(key, null);
      this.busy++;
      mesh(key, this.pack.get(key.slice(0, key.lastIndexOf('-')))).then(m => {
        if (this.closed) return;
        this.prepare?.(key, m);
        this.cachedBytes += m.bytes;
        this.files.set(key, m);
        this.failed.delete(key);
      }).catch(e => {
        if (this.closed) return;
        if (this.light && e instanceof RangeError) return this.close();
        this.files.delete(key); this.failed.set(key, performance.now() + 30000);
      }).finally(() => this.busy--);
      if (this.light) return;
    }
    if (this.loading) return;
    for (const id of this.pictures) {
      if (this.resident.has(id) || this.retry(id)) continue;
      this.loading = true;
      this.texture(id).catch(() => this.failed.set(id, performance.now() + 30000)).finally(() => { this.loading = false; });
      break;
    }
  }
  retry(k) { return this.failed.get(k) > performance.now(); }
  async texture(id) {
    const picture = await file('people/van-' + String(id).padStart(3, '0') + '.webp', this.pack.get(id));
    if (this.closed) return;
    const size = this.layers.image.width;
    const options = { premultiplyAlpha:'none', colorSpaceConversion:'none' };
    if (this.light) Object.assign(options, { resizeWidth:size, resizeHeight:size });
    let image;
    try {
      image = await createImageBitmap(new Blob([picture], { type: 'image/webp' }), options);
      if (this.closed || !this.pictures.has(id)) return;
      let pixels = image;
      if (this.light && image.width === 512 && image.height === 512) {
        // Some browsers ignore the resize options. Never send a full layer into a smaller array.
        pixels = document.createElement('canvas');
        pixels.width = pixels.height = size;
        pixels.getContext('2d').drawImage(image, 0, 0, size, size);
      }
      if (pixels.width !== size || pixels.height !== size) throw Error('Unexpected outfit size');
      const map = this.layers, held = this.resident;
      let slot = held.size;
      if (slot === map.image.depth) {
        const drop = [...held.keys()].find(k => !this.pictures.has(k));
        if (drop === undefined) return;
        slot = held.get(drop); held.delete(drop);
      }
      // Copy directly from the decoded bitmap. Retaining sixteen CPU layers
      // would duplicate the entire GPU array in the browser heap.
      const source = new THREE.Texture(pixels);
      try { this.renderer.copyTextureToTexture(source,map,null,new THREE.Vector3(0,0,slot)); }
      finally { source.dispose(); }
      if (this.light) {
        const gl = this.renderer.getContext();
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return this.close();
      }
      held.set(id, slot); this.failed.delete(id);
    } catch (e) {
      if (this.light) this.close();
      throw e;
    } finally { image?.close(); }
  }
}

export function layers(n, size = 512) {
  const t = new THREE.DataArrayTexture(null, size, size, n);
  t.source.dataReady = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
