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
  // far away nobody blinks: there the same three numbers are the colour
  bool plain = look.z<0.;
  vec4 pt = vec4((position + (plain ? vec3(0.) : blink * look.w)) / 16000., 1.);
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
  vTint=plain ? (blink+128.)/255. : vec3(0.);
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
// Weights in one byte each, with the rest given to the largest, which comes first. They still add up to one.
// The colour of a silhouette goes where others keep their eyelids. Both save graphics memory, of which the city leaves little.
export function slim(model, variant) {
  if (!model.light) {
    const w=model.weight, l=model.light=new Uint8Array(w.length);
    for(let i=0;i<w.length;i+=4) {
      let rest=255;
      for(let j=1;j<4;j++) rest-=l[i+j]=Math.round(w[i+j]/257);
      l[i]=rest;
    }
  }
  if(!model.color) return {weight:model.light};
  const blink=new Int8Array(model.n*3), from=variant*model.n*4;
  for(let i=0;i<model.n;i++) for(let c=0;c<3;c++) blink[3*i+c]=model.color[from+4*i+c]-128;
  return {weight:model.light,blink};
}
// how many are drawn at once in each version. A place costs 132, 48 and 8 KB, whether somebody is there or not
export const MOST = { near: 4, mid: 14, far: 40 };
export class Batch {
  constructor(scene, layers) {
    const geo=this.geo=new THREE.BufferGeometry();
    this.slots=[];
    let n=0,indices=0;
    for(const [level,cap,vertices,tris] of [['near',MOST.near,4016,5350],['mid',MOST.mid,1584,1420],['far',MOST.far,264,310]]) {
      for(let i=0;i<cap;i++){
        this.slots.push({level,start:n,row:this.slots.length,vertices});
        n+=vertices; indices+=tris*3;
      }
    }
    function attr(name,T,size,normalized=false) {
      geo.setAttribute(name,new THREE.BufferAttribute(new T(n*size),size,normalized).setUsage(THREE.DynamicDrawUsage));
    }
    attr('position',Int16Array,3); attr('normal',Int8Array,3,true); attr('uv',Uint16Array,2);
    attr('joint',Uint8Array,4); attr('weight',Uint8Array,4,true); attr('blink',Int8Array,3);
    attr('row',Uint8Array,1);
    for(const s of this.slots)geo.attributes.row.array.fill(s.row,s.start,s.start+s.vertices);
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(indices),1).setUsage(THREE.DynamicDrawUsage));
    this.table=new THREE.DataTexture(new Float32Array(this.slots.length*107*4),107,this.slots.length,THREE.RGBAFormat,THREE.FloatType);
    const {mat,depth}=materials(this.table,layers);
    const m=this.mesh=new THREE.Mesh(geo,mat);
    m.name='Harbour'; m.frustumCulled=false; m.visible=false; m.receiveShadow=true;
    m.castShadow=true; m.customDepthMaterial=depth;
    scene.add(m);
  }
  begin(){ for(const s of this.slots)s.used=false; }
  put(level,p,model,variant){
    const s=this.slots.find(s=>!s.used && s.level===level && s.owner===p) ||
      this.slots.find(s=>!s.used && s.level===level);
    if(!s || model.n>s.vertices)return;
    s.used=true; s.owner=p;
    if(s.model!==model || s.variant!==variant) {
      s.model=model; s.variant=variant; this.changed=true;
      const small=slim(model,variant);
      for(const key of ['position','normal','joint','weight','blink',...(model.color?[]:['uv'])]) {
        const a=this.geo.attributes[key], offset=s.start*a.itemSize, data=small[key]||model[key];
        a.array.set(data,offset); a.addUpdateRange(offset,data.length); a.needsUpdate=true;
      }
    }
    return s.row;
  }
  end(){
    const g=this.geo;
    for(const s of this.slots)if(s.active!==s.used){this.changed=true;s.active=s.used}
    if(this.changed) {
      let count=0;
      for(const s of this.slots)if(s.used)for(const j of s.model.index)g.index.array[count++]=s.start+j;
      g.setDrawRange(0,count);g.index.clearUpdateRanges();
      if(count){g.index.addUpdateRange(0,count);g.index.needsUpdate=true}
      this.changed=false;
      this.mesh.visible=count>0;
    }
    if(this.mesh.visible)this.table.needsUpdate=true;
  }
}
