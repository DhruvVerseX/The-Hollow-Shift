import {HZ,DT} from './fixed.mjs'
import {distance,clear,point} from './navigation.mjs'
import {roomAt,seal,LOCKED} from './world.mjs'
import {lights} from './objectives.mjs'
import {noise} from './noise.mjs'

import {normal} from './balance.mjs'
export const pressure=normal.pressure
export function pursuitSpeed(seconds,dawn,start=normal.startHour*3600,curve=pressure){
  const fraction=Math.max(0,Math.min(1,(seconds-start)/(dawn-start)))
  return curve.startSpeed+(curve.endSpeed-curve.startSpeed)*fraction**curve.exponent
}
export const foreman={
  id:'foreman',name:'Edmund Harlow',role:'Foreman',
  vision:{enabled:false,angle:0,range:0},hearing:{radius:0,sounds:[]},
  trigger:{activate:'always'},weakness:{},catchRadius:.88,
  movement:{route:[],walk:pressure.startSpeed,chase:pressure.endSpeed},
  decide(g,world,helper,events){
    const pressure=g.config.pressure??normal.pressure
    const {map,players,ledger,signals,seconds}=world
    if(g.state!=='Hunt')helper.enter('Hunt')
    g.alert=100
    g.target=ledger.holder||'ledger'
    g.last=point(ledger)
    g.delay=Math.max(0,(g.delay??0)-DT)
    if(g.delay)return true
    // Physical contact can catch a blocker. Only moving the book redirects pursuit.
    const victim=players.find(p=>distance(g,p)<=g.config.catchRadius&&clear(map,g,p))
    if(victim){
      events.push({type:'caught',id:g.config.id,playerId:victim.id})
      g.delay=pressure.contactDelay
      return true
    }
    helper.move(ledger,pursuitSpeed(seconds,signals.dawn,undefined,pressure))
    if(g.travel>=(g.stepAt??0)){
      g.stepAt=g.travel+1.38
      events.push({type:'heavy',...point(g)})
    }
    const here=roomAt(map,g)
    if(here)blackout(map,here,events)
    g.lockDelay=(g.lockDelay??0)-DT
    if(g.lockDelay<=0){
      const d=map.doors.find(d=>distance(g,d)<2.8&&distance(g,d)>.92&&
        (d.z-g.z)*(ledger.z-g.z)<0&&d.value!==LOCKED)
      if(d&&seal(map,d,HZ*pressure.lockSeconds,signals.bodies)){
        g.lockDelay=pressure.lockCooldown
        events.push(noise('close',d,g.config.id))
      }
    }
    return true
  }
}
function blackout(world,room,events){
  const bit=1<<lights.indexOf(room.id)
  if(world.dark&bit)return
  world.dark|=bit
  events.push({type:'trip',x:room.x,z:room.z+room.length/2})
}

// A single per-run warning. Choose a clear spawn in the connected component
// that contains the book, including for early debug grants before power.
export function warning(world,ghosts,book,pressure=normal.pressure){
  const rooms=world.rooms.filter(r=>!r.locked||world.doors.find(d=>d.requires==='power').value!==LOCKED)
  const candidates=rooms.flatMap(r=>r.patrol.map(([x,z])=>({x:r.x+x,z:r.z+z})))
  const office=world.doors.find(d=>d.requires==='key')
  const ranked=candidates.filter(p=>(office.value!==LOCKED||p.z<office.z)&&ghosts.every(g=>!g.active||distance(p,g)>2))
    .sort((a,b)=>Math.abs(distance(a,book)-48)-Math.abs(distance(b,book)-48))
  const spawn=ranked[0]
  const first=rooms.indexOf(roomAt(world,spawn)),last=rooms.indexOf(roomAt(world,book))
  const line=rooms.slice(Math.min(first,last),Math.max(first,last)+1)
  if(first>last)line.reverse()
  for(const g of ghosts){
    g.alert=Math.min(100,g.alert+pressure.alertBoost)
    const {movement,trigger}=g.config
    const schedule=trigger.schedule
    // Add intermediate appointments without mutating another room's configs.
    const extra=schedule?.flatMap((s,i)=>{
      const interval=(schedule[i+1]?.at??3600+schedule[0].at)-s.at
      const at=s.at+interval/pressure.patrolRate
      return at<3600?[s,{...s,at}]:[s]
    })
    g.config={...g.config,trigger:{...trigger,schedule:extra},movement:{...movement,walk:movement.walk*pressure.patrolRate}}
  }
  return {pressure,spawn,line,age:0}
}
export function advanceWarning(world,w,ghosts,events,force){
  const {pressure}=w
  if(!w.age)events.push({type:'bell'})
  const duration=HZ*pressure.warning
  w.age++
  // Trip successive relays toward the carrier, leaving the final rooms
  // for Harlow to extinguish on his actual approach.
  const line=w.line.slice(0,Math.max(1,w.line.length-1))
  const n=force?line.length:Math.ceil(w.age*line.length/duration)
  for(const room of line.slice(0,n))blackout(world,room,events)
  if(!force&&w.age<duration)return
  if(ghosts.some(g=>g.active&&distance(g,w.spawn)<.8))return
  return {...foreman,pressure,movement:{...foreman.movement,route:[w.spawn]}}
}
