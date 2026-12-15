import {hallDoor,door as cellDoor,cellMap} from './cell.mjs'
import {partition} from './layout.mjs'
import {normal} from './balance.mjs'
import {hall,wings,dye,records,boiler,yard} from './chunks.mjs'
import {clear,distance} from './navigation.mjs'
import {noise} from './noise.mjs'
import {HZ} from './fixed.mjs'

export const halfDoor=1.25
export const CLOSED=0,OPEN=1,LOCKED=2,JAMMED=3,slideTicks=2*HZ
export const SEALED=JAMMED+slideTicks+1
export const sliding=d=>d.value>JAMMED&&d.value<SEALED
export const doorLabel=value=>value===SEALED?'Sealed':['Closed','Open','Locked','Jammed'][value]??'Opening'
const place=(room,[x,z])=>({x:room.x+x,z:room.z+z})
export function wetAt(world,p){
  return world.zones?.find(w=>!(world.dry&w.bit)&&p.x>=w.left&&p.x<=w.right&&p.z>=w.start&&p.z<=w.end)
}
export function roomAt(world,p){
  if(p.x>8&&p.x<=hallDoor.x+cellDoor.z&&Math.abs(p.z-hallDoor.z)<=2.4)
    return world.rooms.find(r=>r.id==='hall')
  return world.rooms.find(r=>p.z>=r.z&&p.z<r.z+r.length&&Math.abs(p.x-r.x)<=r.width/2)
}
export function buildWorld(seed,tuning=normal){
  const order=[...wings]
  let n=seed>>>0
  for(let i=order.length-1;i>0;i--){
    n=(Math.imul(n,1664525)+1013904223)>>>0
    const j=Math.floor((n/4294967296)*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  const rooms=[yard,order[0],hall,order[1],boiler,order[2],dye,records].map(c=>({...c,links:[]}))
  const doors=[],walls=[]
  let left=Infinity,right=-Infinity
  for(const [i,r] of rooms.entries()){
    const prev=rooms[i-1]
    r.x=prev?prev.x+prev.ports.north-r.ports.south:hall.ports.south-r.ports.north
    r.z=prev?prev.z+prev.length:-r.length-order[0].length
    const {x,z,length,width}=r,a=x-width/2,b=x+width/2,end=z+length
    left=Math.min(left,a);right=Math.max(right,b)
    walls.push([a-.12,a+.12,z,end,8])
    if(r.id!=='hall')walls.push([b-.12,b+.12,z,end,8])
    else{
      const {x:dx,z:dz,halfWidth:h}=hallDoor
      const back=dx+cellDoor.z
      right=Math.max(right,back+.1)
      walls.push([b-.24,b+.12,z,dz-h,8],[b-.24,b+.12,dz+h,end,8],
        [back,back+.2,dz-2.4,dz+2.4,3.3])
      for(const side of [-1,1]){
        const v=dz+side*2.4
        walls.push([b,back,v-.1,v+.1,3.3])
      }
      for(const [u,v,start,stop,height] of cellMap.blocks)
        walls.push([back-stop,back-start,dz+u,dz+v,height])
    }
    for(const [l,h,s,t,y] of r.collision)walls.push([l+x,h+x,s+z,t+z,y])
    for(const [side,edge,linked] of [['south',z,prev],['north',end,rooms[i+1]]]){
      if(linked){
        const mid=x+r.ports[side]
        walls.push([a,mid-halfDoor,edge-.12,edge+.12,8],[mid+halfDoor,b,edge-.12,edge+.12,8])
      }else walls.push([a,b,edge-.12,edge+.12,8])
    }
    if(prev){
      const mid=x+r.ports.south
      const door={id:r.id==='boiler'?'boiler':r.id==='dye'?'dye':r.locked?'4':String(i-(i>4?2:1)),x:mid,z,from:prev.id,to:r.id,
        requires:r.locked?'power':null,value:r.locked?LOCKED:r===rooms[3]?JAMMED:CLOSED,
        block:[mid-halfDoor,mid+halfDoor,z-.12,z+.12,3.2]}
      doors.push(door);prev.links.push(door);r.links.push(door)
    }
  }
  const end=rooms.at(-1)
  for(const lock of end.locks){
    const x=end.x+lock.x,z=end.z+lock.z
    doors.push({...lock,x,z,from:end.id,to:end.id,requires:lock.key,value:LOCKED,
      block:[x-halfDoor,x+halfDoor,z-.12,z+.12,3.2]})
  }
  // Internal hall doors share the normal server-side collision and sound rules.
  for(const [id,position,sideways] of [['cell',hallDoor,true],['double',partition,false]]){
    const {x,z,halfWidth:h}=position
    doors.push({id,x,z,halfWidth:h,sideways,internal:true,from:'hall',to:'hall',value:CLOSED,
      block:sideways?[x-.12,x+.12,z-h,z+h,3]:[x-h,x+h,z-.16,z+.16,3.5]})
  }
  const yardRoom=rooms[0],dock=rooms.find(r=>r.id==='dock')
  const gate={id:'exit',x:yardRoom.x,z:yardRoom.z+.34,halfWidth:2.3,internal:true,from:'yard',to:'yard',value:CLOSED}
  gate.block=[gate.x-2.3,gate.x+2.3,gate.z-.1,gate.z+.1,3.34]
  doors.push(gate)
  for(const bay of [3,8,13]){
    const x=dock.x-6.73,z=dock.z+bay
    doors.push({id:'bay'+bay,bay,x,z,halfWidth:2.12,sideways:true,internal:true,from:'dock',to:'dock',
      value:CLOSED,block:[x-.03,x+.03,z-2.12,z+2.12,4.4]})
  }
  const bounds=[left,right,rooms[0].z,rooms.at(-1).z+records.length]
  const navMap={bounds,blocks:[...walls,...doors.filter(d=>d.value===LOCKED).map(d=>d.block)]}
  const offices=rooms.find(r=>r.id==='offices')
  const world={seed,gate,tuning,required:tuning.fuses,dark:0,furnaceOpen:false,furnace:place(rooms[4],[-3.58,8]),exit:place(rooms[0],[0,.75]),panel:place(offices,[2.62,6]),ledger:place(end,[0,9.49]),rooms,doors,walls,bounds,navMap,spawns:hall.spawns.map(p=>place(rooms[2],p)),
    can:place(rooms[2],hall.items[0])}
  world.dry=0
  world.zones=rooms.flatMap(r=>(r.water??[]).map(([a,b,c,d,x,z])=>({
    room:r.id,left:r.x+a,right:r.x+b,start:r.z+c,end:r.z+d,
    valve:x===undefined?null:place(r,[x,z])
  })))
  world.zones.forEach((zone,i)=>{zone.bit=1<<i})
  refresh(world)
  return world
}
export function unlock(world,door){
  if(door.value!==LOCKED)return
  door.value=CLOSED
  const end=world.rooms.at(-1)
  const anchor=end.patrol[door.requires==='power'?0:1]
  for(const config of world.roster??[])config.movement.route.push(place(end,anchor))
  world.navMap={bounds:world.bounds,blocks:world.walls.concat(world.doors.filter(d=>d.value===LOCKED).map(d=>d.block))}
  refresh(world)
}
function refresh(world){
  world.barriers=world.doors.filter(d=>d.value!==OPEN).map(d=>d.block)
  world.blocks=world.walls.concat(world.barriers)
}
export function syncDoors(world,values){
  let changed=false
  for(const d of world.doors){
    if(d.value===values[d.id])continue
    if(d.value===LOCKED)unlock(world,d)
    d.value=values[d.id];changed=true
  }
  if(changed)refresh(world)
}
export function withinDoor(p,d){
  return Math.abs(d.sideways?p.z-d.z:p.x-d.x)<(d.halfWidth??halfDoor)
}
export function nearbyDoor(world,p,can){
  if(can&&!can.holder&&!can.airborne&&!can.flight&&distance(can,p)<=1.85&&clear(world,p,can)&&
    world.doors.some(d=>!clear({blocks:[d.block]},can,can,.4)))return
  return world.doors.find(d=>distance(p,d)<2.05&&withinDoor(p,d)&&clear({blocks:world.walls},p,d))
}
export function seal(world,d,ticks,bodies){
  if(d.internal||![OPEN,CLOSED].includes(d.value)||bodies.some(p=>!clear({blocks:[d.block]},p,p,.41)))return false
  d.value=SEALED;d.remaining=ticks;refresh(world)
  return true
}
export function operate(world,d,source,bodies=[]){
  if(d.value===LOCKED||sliding(d))return
  const closing=d.value===OPEN,jammed=d.value===JAMMED||d.value===SEALED
  if(closing&&bodies.some(p=>!clear({blocks:[d.block]},p,p,.4)))return
  d.value=closing?CLOSED:jammed?JAMMED+slideTicks:OPEN
  refresh(world)
  const event=noise(closing?'close':'open',d,source)
  if(jammed){event.radius=24;event.jammed=true}
  return event
}
export function tickDoors(world){
  for(const d of world.doors){
    if(d.value===SEALED&&--d.remaining<=0)d.value=CLOSED
    if(sliding(d)&&--d.value===JAMMED){d.value=OPEN;refresh(world)}
  }
}
// Plan through operable doors. Gate each actual step against the live slab,
// including when a player closes it after the path was computed.
export function gateStep(world,g,next,events){
  for(const d of world.doors){
    if(d.bay||d.id==='exit'||d.value===OPEN||clear({blocks:[d.block]},g,next,.32))continue
    const sound=operate(world,d,g.config.id)
    if(sound)events.push(sound)
    return d.value===OPEN
  }
  return true
}
export function routes(world,configs,opening=false){
  const tuning=world.tuning
  const [yard,south,centre,north,boiler,far,dye]=world.rooms
  const points=r=>r.patrol.map(p=>place(r,p))
  const route=[place(south,south.nav[1]),...points(centre)]
  const slots=[0,route.length]
  route.push(...points(north))
  route.push(...points(far),...points(dye),...points(boiler),...points(south))
  slots.push(route.length)
  route.push(...points(yard))
  world.roster=configs.map(c=>{
    const path=c.id==='absent'?[place(centre,[-.95,7])]:c.trigger.activate==='clock'?route:[...points(north),...points(boiler),...points(far),...points(dye),...points(centre).reverse(),...points(south),...points(yard)]
    if(opening)path.unshift(place(centre,[-2.38,11.8]),place(centre,[-2.3,6.9]),...points(south),...points(centre))
    const trigger=c.trigger.schedule?{...c.trigger,schedule:c.trigger.schedule.map((s,i)=>({...s,index:slots[i]??s.index}))}:c.trigger
    return {...c,graceSeconds:tuning.graceSeconds,investigationGrace:tuning.investigationGrace,alertRates:tuning.alert,trigger,movement:{...c.movement,route:path}}
  })
  return world.roster
}
