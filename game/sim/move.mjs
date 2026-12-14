import {walkable} from './navigation.mjs'
import {hallMap} from './layout.mjs'
import {DT} from './fixed.mjs'

// Both sides use the same axis sliding and diagonal speed clamp.
export function movePlayer(p,input,dt=DT){
  const {a,b,yaw,pitch,crouched,light}=input
  const speed=dt*(crouched?1.45:3.15)/Math.max(1,Math.hypot(a,b))
  const x=p.x+(a*Math.cos(yaw)+b*Math.sin(yaw))*speed
  const z=p.z+(b*Math.cos(yaw)-a*Math.sin(yaw))*speed
  if(walkable(hallMap,{x,z:p.z},.37))p.x=x
  if(walkable(hallMap,{x:p.x,z},.37))p.z=z
  Object.assign(p,{yaw,pitch,crouched,light})
}
