// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import * as THREE from 'three';
import { patch } from '../core/shared.js';

// Near, mid and coloured silhouettes share one indexed draw. Each slot owns a row of
// matrices. Only a replacement or a change of detail uploads the shape again.
const pose = /* glsl */`
attribute vec4 joint, weight;
attribute vec3 blink;
attribute float row;
uniform highp sampler2D uPose;
varying vec3 vOutfit;
varying vec3 vTint;
void person(out vec3 result, out vec3 norm) {
  int y = int(row);
  vec4 place = texelFetch(uPose, ivec2(105,y),0);
  vec4 look = texelFetch(uPose, ivec2(106,y),0);
  vec4 pt = vec4((position + blink * (look.z<0.?0.:look.w)) / 16000., 1.);
  vec4 a=vec4(0.), b=vec4(0.), c=vec4(0.);
  for(int i=0;i<4;i++) {
    if(weight[i]==0.) break;
    int x=int(joint[i])*3;
    a+=weight[i]*texelFetch(uPose,ivec2(x,y),0);
    b+=weight[i]*texelFetch(uPose,ivec2(x+1,y),0);
    c+=weight[i]*texelFetch(uPose,ivec2(x+2,y),0);
  }
  vec3 p=vec3(dot(a,pt),dot(b,pt),dot(c,pt));
  vec3 n=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
  float co=cos(place.w),si=sin(place.w);
  mat3 face=mat3(-si,0.,-co, 0.,1.,0., co,0.,-si);
  result=place.xyz+face*(p*vec3(look.y,1.,look.y)*look.x);
  norm=normalize(face*n);
  vOutfit=vec3(uv/64000.,look.z);
  // Distant vertices have no UVs. Their two shorts hold packed linear RGB.
  vTint=vec3(mod(uv.x,256.),floor(uv.x/256.),uv.y)/255.;
}
`;
const sample = /* glsl */`
uniform highp sampler2DArray uClothes;
varying vec3 vOutfit;
varying vec3 vTint;
vec3 cloth() {
  if(vOutfit.z<0.) return vTint;
  vec4 pixel=texture(uClothes,vOutfit);
  if(pixel.a<.44) discard;
  return pixel.rgb;
}
`;
function materials(table, layers) {
  const uniforms = {uPose:{value:table},uClothes:{value:layers}};
  const mat = patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide, roughness:.88}), {
    key:'harbour', uniforms, vPars:pose, vMain:'transformed=posed;',
    fPars:sample, fColor:'diffuseColor.rgb=cloth(); float ao=skyOpen(vW); occ=ambient(ao)*mix(.78,1.,smoothstep(-.9,.5,N.y)); occS=mix(.3,.9,ao); rough_-=.14*uWet;',
    fNormal:'if(!gl_FrontFacing) normal=-normal;',
    after(s) { s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 posed,objectNormal; person(posed,objectNormal);'); },
  });
  const depth = new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  depth.onBeforeCompile = s => {
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>', '#include <common>\n'+pose)
      .replace('#include <begin_vertex>', 'vec3 transformed,n; person(transformed,n);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>', '#include <common>\n'+sample)
      .replace('#include <alphatest_fragment>', 'cloth();');
  };
  depth.customProgramCacheKey=()=> 'harbour-shadow';
  return {mat,depth};
}
export class Batch {
  constructor(scene, layers) {
    const geo=this.geo=new THREE.BufferGeometry();
    // One contiguous arena shared between tiers. Let a sidewalk use the
    // space for a handful of close walkers or dozens of distant figures.
    const n=19600,indices=90000;
    this.slots=Array.from({length:69},(_,row)=>({row}));
    function attr(name,T,size,normalized=false) {
      geo.setAttribute(name,new THREE.BufferAttribute(new T(n*size),size,normalized).setUsage(THREE.DynamicDrawUsage));
    }
    attr('position',Int16Array,3); attr('normal',Int8Array,3,true); attr('uv',Uint16Array,2);
    attr('joint',Uint8Array,4); attr('weight',Uint16Array,4,true); attr('blink',Int8Array,3);
    attr('row',Uint8Array,1);
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(indices),1).setUsage(THREE.DynamicDrawUsage));
    this.table=new THREE.DataTexture(new Float32Array(this.slots.length*107*4),107,this.slots.length,THREE.RGBAFormat,THREE.FloatType);
    const {mat,depth}=materials(this.table,layers);
    const m=this.mesh=new THREE.Mesh(geo,mat);
    m.name='Harbour'; m.frustumCulled=false; m.visible=false; m.receiveShadow=true;
    m.castShadow=true; m.customDepthMaterial=depth;
    scene.add(m);
  }
  begin(){
    this.next=this.vertices=this.indices=0;
    for(const s of this.slots)s.used=false;
  }
  fits(model){
    return this.next<this.slots.length && this.vertices+model.n<=this.geo.attributes.position.count &&
      this.indices+model.index.length<=this.geo.index.count;
  }
  put(level,p,model,variant){
    if(!this.fits(model))return;
    const s=this.slots[this.next++], g=this.geo;
    s.used=true; s.owner=p; s.level=level;
    if(s.model!==model || s.variant!==variant || s.start!==this.vertices || s.offset!==this.indices) {
      s.model=model; s.variant=variant; s.start=this.vertices; s.offset=this.indices;
      for(const key of ['position','normal','joint','weight','row','uv','blink']) {
        const a=g.attributes[key], offset=s.start*a.itemSize, n=model.n*a.itemSize;
        if(key==='row') a.array.fill(s.row,offset,offset+n);
        else if(model.color && key==='blink') continue;
        else if(model.color && key==='uv'){
          for(let i=0,j=variant*model.n*4;i<n;i+=2,j+=4){
            a.array[offset+i]=model.color[j]+256*model.color[j+1];
            a.array[offset+i+1]=model.color[j+2];
          }
        }else a.array.set(model[key],offset);
        a.addUpdateRange(offset,n); a.needsUpdate=true;
      }
      for(let i=0;i<model.index.length;i++)g.index.array[s.offset+i]=s.start+model.index[i];
      g.index.addUpdateRange(s.offset,model.index.length); g.index.needsUpdate=true;
    }
    this.vertices+=model.n; this.indices+=model.index.length;
    return s.row;
  }
  end(){
    for(const s of this.slots)if(!s.used)s.owner=s.model=null;
    this.geo.setDrawRange(0,this.indices);
    this.mesh.visible=this.indices>0;
    if(this.mesh.visible)this.table.needsUpdate=true;
  }
}
