import {distance} from './navigation.mjs'
import {HZ} from './fixed.mjs'

// Each captive occupies a private copy of this room, outside the AI map.
export const DOWN=1,SEARCH=2,PICK=3,OPEN=6
export const bench={x:-1.52,z:2.08},door={x:0,z:5}
// In the hall the cell faces west. Cell-local right points north along the wall.
export const hallDoor={x:7.89,z:3.96,halfWidth:.78,height:2.43}
export function hallExit(p){
  const offset=Math.max(-.39,Math.min(.39,p.x))
  return {x:hallDoor.x-.78,z:hallDoor.z+offset,yaw:-Math.PI/2}
}
const blocks=[[-2.4,-1.23,1.54,2.62,.94],[1.55,2.4,.3,2.58,1.12]]
export const cellMap={bounds:[-1.96,1.96,.37,4.64],blocks}
export const openMap={bounds:[-1.96,1.96,.37,5.65],blocks:[...blocks,[-2.4,-.79,5,6,3.3],[.79,2.4,5,6,3.3]]}
export const movementMap=(p,world)=>p.cell>=SEARCH?(p.cell===OPEN?openMap:cellMap):world
export const nearPick=p=>distance(p,bench)<1.32
export const nearLock=p=>distance(p,door)<1.46
export const needle=tick=>Math.abs(tick%(HZ*3)/(HZ*1.5)-1)
export const target=stage=>[.3,.71,.46][stage-PICK]
export const tolerance=.156
export function tryPick(p,tick){
  if(p.cell===SEARCH&&nearPick(p))p.cell=PICK
  else if(p.cell>=PICK&&p.cell<OPEN&&nearLock(p)&&Math.abs(needle(tick)-target(p.cell))<=tolerance)p.cell++
}
