// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Optional runner. 3D made with: GPT Astra 6.3
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { COUNT as n, DATA, LODS, build } from './person-form.js';

// Heights count in figures of 1.72 m, as in life/wardrobe.js. Below WOMAN is the shape of a woman there, and none is above TALLEST.
const WOMAN = .97, TALLEST = 1.005;

export async function shapes() {
  const z = Uint8Array.from(atob(DATA), c => c.charCodeAt(0));
  const stream = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let off = 0;
  function unpack(count, channels, wide) {
    const a = new Int32Array(count * channels);
    for (let c = 0; c < channels; c++) {
      let value = 0;
      for (let i = 0; i < count; i++) {
        const d = bytes[off+i] | (wide ? bytes[off+i+count] << 8 : 0);
        value = wide ? value + ((d >>> 1) ^ -(d & 1)) : (value+d) & 255;
        a[i*channels+c] = value;
      }
      off += count * (wide ? 2 : 1);
    }
    return a;
  }
  const p = unpack(n,3,true), joints = unpack(n,4,false);
  return LODS.map(count => {
    const ids = new Map(), positions = [], bones = [], faces = [], f = unpack(count,1,true);
    function add(i, side) {
      const mid = p[3*i+2] === 0, key = i*2 + Number(side < 0 && !mid);
      if (ids.has(key)) return ids.get(key);
      const j = ids.size, flip = b => side < 0 && b >= 8 ? b-3 : b;
      ids.set(key,j);
      positions.push(p[3*i]/4000,p[3*i+1]/4000,side*p[3*i+2]/4000);
      bones.push(flip(joints[4*i]),flip(joints[4*i+1]),joints[4*i+2]/63,joints[4*i+3]);
      return j;
    }
    for (let j=0;j<count;j+=3) {
      faces.push(add(f[j],1),add(f[j+1],1),add(f[j+2],1),add(f[j],-1),add(f[j+2],-1),add(f[j+1],-1));
    }
    const g = new THREE.InstancedBufferGeometry();
    g.userData.build = build;
    g.setIndex(faces);
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('aBone',new THREE.Float32BufferAttribute(bones,4));
    for (const [k,s] of [['aPart',4],['aSkin',3],['aFem',3]]) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(ids.size*s),s));
    g.computeVertexNormals();
    // Blend vertex normals locally. The throat uses a shared radial field on both shells.
    const normals = g.attributes.normal;
    const sum = new THREE.Vector3(), other = new THREE.Vector3();
    const adj = Array.from({length:ids.size},()=>new Set());
    for(let j=0;j<faces.length;j+=3)for(let k=0;k<3;k++){
      const a=faces[j+k], b=faces[j+(k+1)%3];adj[a].add(b);adj[b].add(a);
    }
    // A second, lighter pass on the brow and jaw avoids hard bands along the mirror seam.
    for(let pass=0;pass<2;pass++){
      const src=normals.clone();
      for(const [j,ring] of adj.entries()) {
        const [x,y,z]=positions.slice(j*3,j*3+3);
        if(y<1.24 || (pass && y<1.47))continue;
        sum.fromBufferAttribute(src,j).multiplyScalar(ring.size*(y<1.425?2.2:.88));
        for(const i of ring)sum.add(other.fromBufferAttribute(src,i));
        sum.normalize();
        const neck=THREE.MathUtils.smoothstep(y,1.427,1.473)*(1-THREE.MathUtils.smoothstep(y,1.52,1.56))*(1-THREE.MathUtils.smoothstep(Math.hypot(x+.005,z),.05,.071));
        sum.lerp(other.set(x+.005,.005,z).normalize(),neck).normalize();
        if(x>.055 && y>1.50 && y<1.69) {
          const cheek = THREE.MathUtils.smoothstep(x,.055,.085)*(1-THREE.MathUtils.smoothstep(x,.098,.122));
          sum.lerp(other.set(x-.021,(y-1.594)*.62,z*1.13).normalize(),.28*cheek).normalize();
        }
        if(Math.abs(z)<.0001)sum.setZ(0).normalize();
        normals.setXYZ(j,sum.x,sum.y,sum.z);
      }
    }
    return g;
  });
}

const color = /* glsl */ `
  float x = vRest.x, y = vRest.y, z = abs(vRest.z), s = sign(vRest.z);
  vec3 skin = vec3(.72,.391,.275), col = skin;
  float aa = clamp(fwidth(y)*.52,.00042,.004);
  rough_ = .86;
  float collar = y - 1.401 - .065*smoothstep(.0,.084,z) - .034*(1.-smoothstep(.0,.055,x));
  if (y>1.488 || (z<.094 && collar>.0)) {
    // Invert the fit in pack-person, then sample the six-view map in bind space.
    float X=(x+max(x-.065,0.)*.06952+.029*smoothstep(1.47,1.54,y)-.027)/.164;
    float Y=(y-1.577)/.164;
    float Z=-vRest.z/.16595;
    float lod=clamp(log2(max(1.,aa*1440.)),0.,4.);
    vec2 front=vec2(.5+.488*Z,.5-.489*Y);
    vec2 side=vec2(s>0.? .5+.488*X : 1.5-.488*X, (s>0.?1.5:.5)-.489*Y);
    vec2 back=vec2(2.5-.488*Z,.5-.489*Y);
    vec3 face=textureLod(uFace,front/vec2(3.,2.),lod).rgb;
    vec3 temple=textureLod(uFace,side/vec2(3.,2.),lod).rgb;
    vec3 nape=textureLod(uFace,back/vec2(3.,2.),lod).rgb;
    // Close the lid from the top. Keep the lashes at the moving edge.
    float blink=1.-smoothstep(.014,.103,abs(mod(uTime+.7,3.97)-1.9));
    if (blink>.0 && x>.067 && y>1.58 && y<1.62) {
      float t=(z-.036)/.019, curve=max(0.,1.-t*t);
      float dy=y-1.600-.0018*t;
      float edge=(.009-.016*blink)*curve;
      float lid=smoothstep(edge-.003-aa,edge-.001+aa,dy)*(1.-smoothstep(.006*curve,.012*curve+.0006,dy));
      vec3 closed=textureLod(uFace,vec2(front.x,.5-.489*(.034/.164))/vec2(3.,2.),lod).rgb;
      float inside=(1.-smoothstep(.83,1.06,abs(t)))*smoothstep(.0,.26,blink);
      face=mix(face,closed,lid*inside);
      face*=1.-.8*inside*(1.-smoothstep(.00042,.00075+aa,abs(dy-edge)));
    }
    float turn=1.-smoothstep(.045,.076,x);
    col=mix(face,temple,turn);
    col=mix(col,nape,1.-smoothstep(-.076,-.048,x));
    float hair=max(smoothstep(1.690,1.727,y),1.-smoothstep(-.087,-.058,x));
    hair=max(hair, (1.-smoothstep(-.054,-.023,x))*smoothstep(1.489,1.556,y));
    hair=max(hair,smoothstep(1.47,1.51,y)*(1.-smoothstep(-.063,-.046,x)));
    col=mix(col,vec3(.018,.021,.027),hair*.9);
    col=mix(skin*.9,col,smoothstep(1.483,1.517,y));
    col*=mix(.79,1.04,smoothstep(1.469,1.52,y));
    col*=mix(.87,1.,smoothstep(.0,.011,collar));
    col*=1.-.12*(1.-smoothstep(1.481,1.542,y))*(1.-smoothstep(.046,.084,x));
    gloss=.37;
  } else if (y < .19) {
    float sole = smoothstep(.024,.029,y-.023*smoothstep(.114,.166,x));
    col = mix(vec3(.64,.63,.56),vec3(.84,.843,.79),sole);
    if(y<.009 || (abs(y-.036)<.004 && x<.04)) col=vec3(.13,.085,.105);
    if(y>.115 && x<.055) col=vec3(.88,.79,.72);
    if(x>.044 && x<.117 && abs(z-.092)<.022 && y>.062) col*=.67+.33*step(.38,fract(x*68.));
  } else if (y < .896 && vArm < .47) {
    if(y>.344) {
      col = vec3(.022,.026,.047);
      if (abs(y-.362)<.004 || (x<-.024 && abs(y-.4+.3*z)<.006)) col=vec3(.34,.36,.37);
      if (y>.852) col*=.71;
    }
  } else if (y>1.238 || (y>.888 && vArm<.50)) {
    float neck = collar;
    float seam = abs(z-.083-(1.39-y)*.49);
    col = mix(vec3(.255,.069,.155),vec3(.131,.031,.084),smoothstep(.145,.17,z));
    col *= .95+.055*sin(203.*x+101.*y+7.*sin(z*44.));
    col *= 1.-.24*(1.-smoothstep(.001,.0035,seam));
    if (z<.094) {
      float rim = (1.-smoothstep(.070,.094,z))*smoothstep(-.012,-.009,neck);
      col = mix(col,vec3(.126,.016,.046),rim);
      col = mix(col,skin*.81,smoothstep(-.002,.0,neck));
    }
    if(x<-.071 && abs(y-1.364)<.005 && z<.052) col=vec3(.71,.56,.51);
    // Curved side panels and a double seam, softened at distance.
    float sideLine=abs(x+.026+.018*sin(10.*y));
    col *= 1.-.15*(1.-smoothstep(.018,.024,sideLine))*smoothstep(.105,.14,z)*(1.-smoothstep(.14,.17,z));
    float cuff = y+.07*(z-.19);
    if(y<.909 || (cuff<1.26 && z>.16))col*=.54;
    if(z>.16 && abs(y-1.266)<.004) col=vec3(.84,.67,.58);
    if(x>.063 && abs(vRest.z+.075)<.013 && abs(y-1.312-.31*vRest.z)<.003)col=vec3(.87,.73,.59);
  } else if (vRest.z<-.158 && abs(y-.873)<.013) {
    col = x>.02 ? vec3(.094,.134,.18) : vec3(.029,.02,.039);
  }
  float ao = skyOpen(vW);
  occ = ambient(ao)*mix(.74,1.,smoothstep(-.9,.5,N.y)); occS=mix(.3,.9,ao);
  diffuseColor.rgb = col;
`;

export async function runner(scene, Crowd, pose, uBones, shadow) {
  // Phones keep the regular crowd for now, as public/people/runner.json says under "on".
  if (globalThis.matchMedia?.('(pointer: coarse)').matches) return undefined;
  const geo = await shapes();
  // The optional guest loads one map. If unavailable, leave the regular crowd in place.
  let face;
  if (typeof document !== 'undefined') {
    try {
      face = await new THREE.TextureLoader().loadAsync('./people/runner.webp');
    } catch {
      return undefined;
    }
    face.flipY = false;
    face.colorSpace = THREE.SRGBColorSpace;
  }
  const mat = patch(new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:.88 }), {
    key:'runner', uniforms:{ uBones, uFace:{value:face} }, vPars:pose+'\nvarying vec4 vRest;varying float vArm;',
    vMain:'transformed=fP; vRest=vec4(fB,aBone.w); vArm=fArm;', fPars:'uniform sampler2D uFace;varying vec4 vRest;varying float vArm;', fColor:color,
    // Keep the exterior normal on short folds, including the eyelids and cuffs.
    fNormal:'if(!gl_FrontFacing)normal=-normal;',
    after:s => { s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','figure(); vec3 objectNormal=fN;'); }
  });
  const slots = geo.map(g=>new Crowd(scene,g,mat,1));
  const silhouette = new Crowd(scene,geo[2].clone(),mat,1,shadow);
  function assign(slot,p) {
    slot.put(p);
    slot.a[2].array.set([Math.min(p.draw[2][0],TALLEST),1,1,1]);
    slot.a[4].array[2]=0;
    slot.end();
  }
  let keep;
  // She takes the place and the height of somebody in the crowd, so only of a grown woman on her feet. Men there reach 1.86 m.
  const fits = p => p.seen && !p.child && !p.elder && !p.key && p.draw[2][2] < WOMAN;
  return (list,small,near,most) => {
    for (const slot of slots) { slot.n=0;slot.m.visible=false; }
    if (!list.includes(keep)) keep=list.find(p=>fits(p) && p.role==='jog') ||
      list.find(p=>fits(p) && p.role==='walk' && !p.holds);
    const p=list.find(p=>p.star) || keep;
    silhouette.n=0;
    silhouette.m.visible=false;
    if (p && p.d<38) {
      assign(silhouette,p);
      silhouette.close=1;
      silhouette.g.instanceCount=0;
    }
    if (p?.seen) {
      let rank=0;
      for(const q of list){ if(q===p) break; if(q.seen)rank++; }
      const slot=slots[p.d<near && rank<most[0]?0:p.d<small && rank<most[0]+most[1]?1:2];
      assign(slot,p);
    }
    return p;
  };
}
