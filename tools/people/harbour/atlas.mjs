export function slots(mats){
 let extra=0;
 return mats.map(m=>m.endsWith('body')?[2,450,572]:m.endsWith('head')?[2,2,444]:m.endsWith('opacity')?[578,578,444]:[[578,2,298],[578,304,268],[448,2,126]][extra++]);
}
// Take the positions of a captured movement to the size of the skeleton it is for. The thigh tells how much.
export function shrink(bind,frames){
 const long=p=>Math.hypot(...[0,1,2].map(i=>p['L Thigh'][i]-p['L Calf'][i])),k=long(bind)/long(frames[0]);
 for(const f of frames)for(const b of Object.values(f))for(let i=0;i<3;i++)b[i]*=k;
}
