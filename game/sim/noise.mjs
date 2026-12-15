import {distance,clear,forward,walkable} from './navigation.mjs'
import {DT} from './fixed.mjs'

export const radii={radio:14,hiss:4,splash:15,valve:23,burn:28,insert:11,swap:4,crouch:.22,step:5,sprint:19,open:18,close:18,pickup:8,drop:10,clank:22,impact:24}
export function noise(kind,position,source){
  if(!Object.hasOwn(radii,kind))throw Error('Unknown noise: '+kind)
  return {type:'noise',kind,source,x:position.x,z:position.z,radius:radii[kind]}
}
export function doorGain(map,a,b){
  if(!map?.barriers?.length)return 1
  for(const block of map.barriers){
    // The strike itself radiates to both sides of its own door.
    if((b.kind==='open'||b.kind==='close')&&b.z===(block[2]+block[3])/2)continue
    if(!clear({blocks:[block]},a,b))return .18
  }
  return 1
}
export function listen(g,sounds,map){
  const {hearing}=g.config
  if(!hearing.radius)return
  let best,nearest=Infinity
  for(const sound of sounds){
    if(sound.source===g.config.id||!hearing.sounds.includes(sound.kind))continue
    const d=distance(g,sound)
    const reach=Math.min(hearing.radius,sound.radius??radii[sound.kind]??hearing.radius)
    if(d>=nearest||d>reach)continue
    const gain=doorGain(map,g,sound)
    if(d>reach*(gain<1?gain:clear(map,g,sound)?1:hearing.occlusion??1))continue
    best=sound;nearest=d
  }
  return best
}

// Measure actual displacement. Holding sprint into a wall cannot generate footfalls.
export function footfall(track,p,travel,id){
  track.stride=(track.stride??0)+travel
  if(!travel||track.stride<(p.sprinting?1.35:.95))return
  track.stride=0
  return noise(p.crouched?'crouch':p.sprinting?'sprint':'step',p,id)
}

export const newCan=()=>({x:-1.74,z:4.43,y:.12,holder:'',flight:null})
export function handleCan(can,p,id,action,map){
  if(can.flight)return
  if(action==='pickup'&&!can.holder&&distance(can,p)<=1.85&&clear(map,p,can)){
    can.holder=id
    return noise('pickup',can,id)
  }
  if(can.holder!==id)return
  if(action==='drop'){
    Object.assign(can,{holder:'',x:p.x,z:p.z,y:.12})
    return noise('drop',can,id)
  }
  if(action!=='throw')return
  // Integrate the toss on the server. Sweep a padded footprint for each
  // short segment, then fall vertically if a pillar or wall stops the can.
  Object.assign(can,{holder:'',x:p.x,z:p.z,y:p.crouched?.8:1.44,
    flight:{source:id,yaw:p.yaw,speed:11*Math.cos(p.pitch),vy:3.2-5*Math.sin(p.pitch)}})
}
export function fly(can,map){
  const f=can.flight
  if(!f)return
  const next=forward(can,f.yaw,f.speed*DT)
  if(walkable(map,next,.36)&&clear(map,can,next,.36))Object.assign(can,next)
  else f.speed=0
  can.y+=f.vy*DT-4.905*DT*DT
  f.vy-=9.81*DT
  if(can.y<=.12){
    can.y=.12;can.flight=null
    return noise('impact',can,f.source)
  }
}
