import {wetAt} from './world.mjs'
import {walkable} from './navigation.mjs'
import {hallMap} from './layout.mjs'
import {DT} from './fixed.mjs'

// Both sides use the same axis sliding and diagonal speed clamp.
export function movePlayer(p,input,dt=DT,map=hallMap){
  const {a,b,yaw,pitch,crouched,light}=input
  const stamina=p.stamina??100
  const running=!!input.sprint&&!crouched&&!!(a||b)&&stamina>0&&!p.exhausted
  const oldX=p.x,oldZ=p.z
  const speed=dt*(wetAt(map,p)?.78:1)*(crouched?1.45:running?5.65:3.15)/Math.max(1,Math.hypot(a,b))
  const x=p.x+(a*Math.cos(yaw)+b*Math.sin(yaw))*speed
  const z=p.z+(b*Math.cos(yaw)-a*Math.sin(yaw))*speed
  if(walkable(map,{x,z:p.z},.37))p.x=x
  if(walkable(map,{x:p.x,z},.37))p.z=z
  const travel=Math.hypot(p.x-oldX,p.z-oldZ)
  p.sprinting=running&&travel>.001
  p.stamina=Math.min(100,Math.max(0,stamina+dt*(p.sprinting?-25:14)))
  p.exhausted=p.stamina<=0||(!!p.exhausted&&p.stamina<25)
  Object.assign(p,{yaw,pitch,crouched,light})
  return travel
}
