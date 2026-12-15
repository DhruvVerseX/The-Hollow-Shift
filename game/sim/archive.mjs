import {clear,distance} from './navigation.mjs'

// Three papers and a recording per shift. Physical locations never depend on a local save.
export const archive=[
  ['Gate notice','CLOSED UNTIL FURTHER NOTICE. Greywater Mill has suspended production after a dye line leak. Leave pay enquiries at the south gate.'],
  ['County Gazette','Alder & Pike blamed the empty floor on a walkout. Outside the fence a woman waited with her husband’s lunch. His bicycle was still inside.'],
  ['Salvage slip','One bound volume, black spine, SHIFT LEDGER in brass. Records keeps it behind two locks. Bring gloves.'],
  ['Lila · Line test','Intercom test. This is Lila Marsh. The line is still talking after I let go of the switch. If you hear me twice, ask for the code.'],
  ['Carbon copy','Replace “chemical release” with “temporary loss of pressure” on every copy sent to County. Return the original to Holdings.'],
  ['Purchase order','Six masks charged to the executive stairwell. Floor requisition rejected. Reason given in pencil — no incident.'],
  ['Telegram','HARLOW. KEEP NIGHT SHIFT IN PLACE. NO OUTSIDE CALLS. ACKNOWLEDGE BY BELL. — ALDER & PIKE'],
  ['Lila · Switchboard','I put the owners through to Harlow myself. He asked about the smell. They told him to unplug the outside line.'],
  ['Inspection card','Remain at your station. This inspection includes a count of personnel. Do not leave until your name is called.'],
  ['Maintenance ticket','South shutter secured from the yard at 22:13. North shutter secured at 22:15. Both jobs signed off before the inspector arrived.'],
  ['Greta’s pocket list','I tried every handle with the end of my stick. On the other side someone tried them back.'],
  ['Lila · Return signal','The exits are sealed. A second voice on my line keeps asking for help by the dock. It sounds like me. Listen for the crackle first.'],
  ['Clause seven','By signing below, the worker agrees to remain on duty until properly relieved. Closure or destruction of the premises shall not terminate this agreement.'],
  ['Overtime query','Pruett punched out at six. His card came back stamped IN. He made me watch him do it three more times.'],
  ['Scorched margin','A corner caught in the furnace. For a second the tapping stopped. Someone on the other side of the grating took a breath.'],
  ['Lila · Roll call','We thought it was an attendance sheet. Every time I read a signature, somebody answers from the empty floor. Burn the book.'],
  ['Stationery issue','Received by Ansel Reeve, clerk. One binding press, one ledger, twelve bottles of permanent black ink.'],
  ['Correction sheet','One line scraped clean on every page. Hold it against the window. The nib cut deep enough to leave the name underneath.'],
  ['Payroll discrepancy','Ansel Reeve drew no final wages. His employee number is missing. His handwriting continues to the last page.'],
  ['Lila · Carbon ribbon','I found the clerk’s name under the crossing out. Ansel Reeve. He wrote the terms, signed them, then scratched himself out.'],
  ['Collection receipt','Payment to bearer on delivery of the intact book. The courier shall assume the duties of the last registered clerk.'],
  ['Telephone account','The number on the broker’s envelope paid for exactly one call. It originated at the desk in Records.'],
  ['Unsent letter','I can get as far as the gate. The ledger cannot cross in my hands. I need somebody warm to carry it the last few feet. — A. Reeve'],
  ['Lila · Last transmission','That broker on your radio is Ansel Reeve. He needs a living carrier. Once you take the ledger out, you take his place.']
].map(([title,text],id)=>({id,title,text,night:1+Math.floor(id/4),tape:id%4===3}))

export function placeArchive(w){
  const slots={hall:[-1.22,6.3],dock:[.3,10],offices:[-.8,10],boiler:[1,4],yard:[-1.4,10],break:[0,6]}
  const pool=['dock','offices','boiler','yard']
  const n=w.seed%4
  return ['hall',pool[n],pool[(n+1+(w.seed%3))%4],'break'].map((room,index)=>{
    const r=w.rooms.find(r=>r.id===room),[x,z]=slots[room]
    return {x:r.x+x,z:r.z+z,index,tape:index===3}
  })
}
export function findPage(w,p,layout,mask){
  return layout.find(a=>!a.tape&&!(mask&(1<<a.index))&&distance(p,a)<1.6&&clear(w,p,a)&&
    (distance(p,a)<.6||Math.cos(Math.atan2(a.x-p.x,a.z-p.z)-p.yaw)>.38))
}
export function collect(saved,mask,night){
  const ids=new Set(saved)
  for(let i=0;i<4;i++)if(mask&(1<<i)){
    // The current chapter is always present. Later visits also recover missed sheets.
    for(let n=1;n<=night;n++)ids.add((n-1)*4+i)
  }
  return [...ids].sort((a,b)=>a-b)
}
