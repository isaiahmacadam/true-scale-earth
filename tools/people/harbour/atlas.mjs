export function slots(mats){
 let extra=0;
 return mats.map(m=>m.endsWith('body')?[2,450,572]:m.endsWith('head')?[2,2,444]:m.endsWith('opacity')?[578,578,444]:[[578,2,298],[578,304,268],[448,2,126]][extra++]);
}
