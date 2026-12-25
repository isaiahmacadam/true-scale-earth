// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3. Microsoft Rocketbox adaptations, see CREDITS.md.
import {Quaternion,Vector3,Matrix4} from 'three';

const q=new Quaternion(),r=new Quaternion(),move=new Vector3(),one=new Vector3(1,1,1),matrix=new Matrix4();
const clamp=x=>Math.max(0,Math.min(1,x));

// Clock the feet by metres travelled, including the change in stride with stature.
// Hold the last sample during pauses and ease into the idle take at crossings.
export function advance(state,p,now,motion){
  const [x,,z,a]=p.draw[0], dt=Math.max(0,Math.min(.25,now-(state.last??now)));
  const d=(x-state.x)*Math.cos(a)-(z-state.z)*Math.sin(a);
  const metres=dt && d>=0 && d<2?d:0;
  state.x=x;state.z=z;state.last=now;
  const spot=p.clip==='jogSpot', active=spot||p.v>.12;
  state.mix=state.mix===undefined?+active:clamp(state.mix+(active?1:-1)*dt*5);
  state.time=(state.time??p.phase*1.7)+(spot?dt:metres/(p.height*state.person.speed));
  if(motion.walk) {
    state.walk=(state.walk??p.phase)+(metres/(p.height*motion.walk.speed));
    const slower=p.clip==='brisk'||p.clip==='walk';
    state.slow=state.slow===undefined?+slower:clamp(state.slow+(slower?1:-1)*dt*5);
  }
}
function sample(track,t) {
  const f=(t*30%track.ticks)*track.frames/track.ticks, i=Math.floor(f);
  return {d:track.data,a:i*245,b:((i+1)%track.frames)*245,k:f-i};
}
function joint(t,j,amount){
  const a=t.a+7*j,b=t.b+7*j,D=t.d,k=t.k;
  // The two possible quaternion signs describe the same joint orientation.
  const flip=D[a+3]*D[b+3]+D[a+4]*D[b+4]+D[a+5]*D[b+5]+D[a+6]*D[b+6]<0?-k:k;
  r.set(D[a+3]*(1-k)+D[b+3]*flip,D[a+4]*(1-k)+D[b+4]*flip,
    D[a+5]*(1-k)+D[b+5]*flip,D[a+6]*(1-k)+D[b+6]*flip).normalize();
  if(amount===1)q.copy(r);else q.slerp(r,amount);
  for(let c=0;c<3;c++) {
    const v=(D[a+c]*(1-k)+D[b+c]*k)/16000;
    move.setComponent(c,move.getComponent(c)*(1-amount)+v*amount);
  }
}
export function pose(out,row,state,p,now,clip,layer){
  advance(state,p,now,clip);
  const run=sample(clip.move,state.time),idle=state.mix<1 && sample(clip.idle,now+p.n*.31);
  const walk=state.slow>0 && sample(clip.walk,state.walk);
  let offset=row*428;
  for(let j=0;j<35;j++) {
    joint(run,j,1);
    if(walk)joint(walk,j,state.slow);
    if(idle)joint(idle,j,1-state.mix);
    const m=matrix.compose(move,q,one).elements;
    for(let i=0;i<3;i++){
      out[offset++]=m[i];out[offset++]=m[4+i];out[offset++]=m[8+i];out[offset++]=m[12+i];
    }
  }
  out.set(p.draw[0],offset);
  const blink=(now+p.n*.47)%(3.1+clip.blink);
  out[offset+4]=p.height;out[offset+5]=p.grow;out[offset+6]=layer;
  out[offset+7]=clamp(Math.min(blink/.061,(.192-blink)/.087));
}
