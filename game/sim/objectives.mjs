import {HZ} from './fixed.mjs'
import {normal} from './balance.mjs'
import {clear,distance,facing,navigator,walkable} from './navigation.mjs'
import {withinDoor,roomAt,LOCKED,JAMMED,OPEN,doorLabel,SEALED} from './world.mjs'

export const settings=normal
export const lights=['offices','hall','break','dock','records','boiler','yard','dye']
export function isLit(world,p,stage){
  const index=lights.indexOf(roomAt(world,p)?.id)
  return index>=0&&index<stage&&!(world.dark&(1<<index))
}
export const names={fuse:'Fuse',key:'Office key',battery:'Battery',can:'Tin can',ledger:'Ledger'}
export function placeItems(world){
  let seed=(world.seed^0x87acdef1)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const rooms=world.rooms.filter(r=>r.id!=='hall'&&r.items.length>=3)
  const items=[]
  const keyRoom=rooms[Math.floor(rand()*rooms.length)]
  for(const r of rooms){
    const slots=r.items.slice()
    for(const kind of ['fuse','battery',...(r===keyRoom?['key']:[])]){
      let roll=rand()*slots.reduce((n,s)=>n+s[2],0)
      const i=slots.findIndex(s=>(roll-=s[2])<0)
      const [[x,z]]=slots.splice(i,1)
      items.push({id:kind+'-'+r.id,kind,storage:1,x:r.x+x,z:r.z+z,holder:''})
    }
  }
  let remaining=world.required??normal.fuses
  return items.filter(i=>i.kind!=='fuse'||remaining-- > 0)
}

// Operable shutters can be raised from either side. Prove that all tasks
// are reachable in order, without mutating any live locks.
export function validate(world,items){
  const start=world.spawns[0]
  // Require a dry path even before the crew touches a valve.
  const pools=world.zones.map(w=>[w.left,w.right,w.start,w.end,2])
  const reach=navigator({...world.navMap,blocks:world.navMap.blocks.concat(pools)},.37)
  const fuses=items.filter(i=>i.kind==='fuse')
  const rooms=new Set(fuses.map(i=>roomAt(world,i)?.id))
  if(fuses.length!==(world.required??normal.fuses)||rooms.size!==fuses.length||rooms.has('hall')||!items.some(i=>i.kind==='key')||
      !items.some(i=>i.kind==='battery')||!items.every(i=>reach(start,i).length))return false
  const panel={x:world.panel.x-1.15,z:world.panel.z}
  if(!reach(start,panel).length||!clear(world,panel,world.panel))return false
  // Both portals and the desk approach share the same central aisle.
  const power=world.doors.find(d=>d.requires==='power'),office=world.doors.find(d=>d.requires==='key')
  const approach={x:power.x,z:power.z-1},desk={x:world.ledger.x,z:world.ledger.z-1}
  const hearth={x:world.furnace.x+1.15,z:world.furnace.z}
  return !!reach(approach,hearth).length&&!!reach(hearth,world.exit).length&&clear(world,hearth,world.furnace)&&
    !!reach(start,approach).length&&office.z>power.z&&office.z<desk.z&&
    clear({blocks:world.walls},approach,desk,.37)&&clear(world,desk,world.ledger)
}
export function inventory(items,can,id){
  const pack=items.filter(i=>i.holder===id)
  if(can.holder===id)pack.push({...can,kind:'can',id:'can'})
  return pack
}
// Use the same handle and tray coordinates for interaction and drawing.
export function tray(world,i,opened=i.storage===2){
  const side=Math.sign(i.x-roomAt(world,i).x)
  return {side,x:i.x+side*(opened?.175:.35),z:i.z,y:.91}
}

export function interact(world,p,items,can,id,count,slot){
  const bag=inventory(items,can,id)
  const has=kind=>bag.find(i=>i.kind===kind)
  const facingTarget=(t,r=1.85)=>distance(p,t)<r&&(distance(p,t)<.48||Math.cos(facing(p,t)-p.yaw)>.62)
  const near=t=>facingTarget(t)&&clear(world,p,t)
  if(count<(world.required??normal.fuses)&&near(world.panel))return {act:'insert',item:has('fuse'),label:has('fuse')?'Hold E · Insert fuse':'Fuse required'}
  const zone=world.zones.find(w=>w.valve&&!(world.dry&w.bit)&&near(w.valve))
  if(zone)return {act:'valve',item:zone,label:'Hold E · Close valve'}
  if(near(world.furnace)){
    if(!world.furnaceOpen)return {act:'furnace',label:'E · Open furnace'}
    if(has('ledger'))return {act:'burn',item:has('ledger'),label:'Hold E · Burn ledger · '+world.tuning.burnTicks/HZ+'s'}
    return {act:'furnace',label:'E · Close furnace'}
  }
  if(count===(world.required??normal.fuses)&&!items.some(i=>i.kind==='ledger')&&near(world.ledger)&&bag.length<2)
    return {act:'ledger',label:'E · Take Shift Ledger'}
  const candidates=items.filter(i=>!i.holder)
  if(!can.holder&&!can.flight&&!can.airborne)candidates.push({...can,kind:'can',id:'can'})
  let item,best=Infinity
  for(const i of candidates){
    const target=i.storage?tray(world,i):i
    const range=distance(p,target)
    if(range>1.85||!clear(world,p,target))continue
    const down=(p.crouched?.86:1.64)-(target.y??.12)
    const pitch=p.pitch??Math.atan2(down,range)
    const along=range*Math.cos(facing(p,target)-p.yaw)*Math.cos(pitch)+down*Math.sin(pitch)
    const error=Math.sqrt(Math.max(0,range*range+down*down-along*along))
    const tolerance=(i.storage?.32:.19)+.12*along
    if(along<=0||error>tolerance)continue
    const score=error+.06*along
    if(score<best){item=i;best=score}
  }
  if(item?.storage===1)return {act:'search',item,label:'E · Search '+(roomAt(world,item).id==='break'?'locker':'drawer')}
  if(item&&bag.length<2)return {act:'pickup',item,label:'E · Pick up '+names[item.kind]}
  const door=world.doors.find(d=>{
    if(!withinDoor(p,d))return false
    // Wide shutters are reachable at their edges even when cargo blocks the centre.
    const target=d.bay?{x:d.x,z:p.z}:d.id==='exit'?{x:p.x,z:d.z}:d
    return facingTarget(target,2.05)&&clear({blocks:world.walls},p,target)
  })
  if(door){
    if(door.bay||door.id==='exit')return {act:'door',door,
      label:'E · '+(door.value===OPEN?'Close':'Open')+(door.bay?' shutter':' exit gate')}
    if(door.value===LOCKED){
      const key=has(door.requires)
      return {act:'unlock',door,item:key,label:key?'E · Unlock office':door.requires==='power'?'Locked · Restore power':'Office key required'}
    }
    return {act:'door',door,label:door.value===SEALED?'E · Force sealed shutter':door.value>JAMMED?doorLabel(door.value):
      'E · '+(door.value===OPEN?'Close':door.value===JAMMED?'Force jammed door':'Open')}
  }
  if(item)return {act:'full',label:'Pack full · Drop an item first'}
}

export function nextTarget(world,items,bag,count){
  const book=items.find(i=>i.kind==='ledger')
  const target=book?(book.holder?world.furnace:book):count<(world.required??normal.fuses)?(bag.some(i=>i.kind==='fuse')?world.panel:items.find(i=>!i.holder&&i.kind==='fuse')):
    items.find(i=>!i.holder&&i.kind==='key')??world.doors.find(d=>d.requires&&d.value!==OPEN)??world.ledger
  if(!target)return
  const approaches=[[0,-1.2],[-1.2,0],[1.2,0],[0,1.2],[0,-.6],[0,.6]]
  // Approach drawers from the aisle to avoid aiming through adjacent items.
  if(target.storage)approaches.unshift([Math.sign(roomAt(world,target).x-target.x)*1.05,0])
  for(const [dx,dz] of approaches){
    const p={x:target.x+dx,z:target.z+dz}
    if(walkable(world,p,.37)&&clear({blocks:world.walls},p,target))
      return {...p,yaw:facing(p,target),pitch:target.storage ? .49 : target.kind ? .74 : target===world.ledger ? .36 : .1}
  }
}
