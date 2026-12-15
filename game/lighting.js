import {hallDoor} from './sim/cell.mjs'
import {PointLight,Vector3,Color3} from './babylon'

// Three stationary sources leave the fourth material light slot for the torch.
// Local coordinates follow the shuffled rooms. Colours are linear RGB.
const moon=[.33,.62,1],ember=[1,.105,.022],amber=[1,.49,.19],ice=[.57,.86,1]
const rigs={
  cell:   [[10.65,1.47,2.21,amber,9,5],[11.31,2.36,5.93,moon,17,6],[8.54,2.49,3.96,ember,7,4]],
  hall:   [[-5.1,3.88,9.24,moon,78,14],[1.23,1.7,7.05,amber,24,8],[.6,4,24.3,ember,108,13]],
  break:  [[-1.89,2.56,4.3,amber,33,6],[2.24,2.7,8.25,[.47,1,.85],38,7],[0,2.85,11.42,ember,9,4]],
  offices:[[-2.25,2.36,3.7,moon,26,6],[2.18,2.22,9.6,amber,25,6],[-1.75,2.44,14.8,moon,37,7]],
  dock:   [[-5.68,4.07,6.65,ice,136,13],[2.22,3.58,5.3,amber,67,9],[-.48,3.62,14.65,ember,68,9]],
  boiler: [[-3.05,1.74,8,ember,97,10],[2.81,3.7,9.43,moon,94,11],[-2,4.4,2.18,amber,62,9]],
  dye:    [[-3.84,3.67,4.55,[.22,1,.84],90,11],[3.86,3.57,8.48,moon,120,12],[-3.51,3.5,13.5,ember,94,10]],
  records:[[-1.79,2.68,3.14,ice,32,7],[1.05,1.52,10.07,amber,8,4.7],[-2.04,2.75,8.91,moon,24,6]],
  yard:   [[-2.13,3.1,10.87,amber,46,8],[1.89,5.85,6,moon,145,16],[0,3.56,1.34,ember,31,6]]
}
const mist={
  boiler:[.32,.19,.14],break:[.18,.235,.22],dock:[.19,.22,.26],dye:[.115,.24,.26],
  records:[.23,.2,.17],offices:[.14,.2,.27],hall:[.135,.21,.28],yard:[.16,.23,.31]
}
export function practicals(scene){
  const lamps=Array.from({length:3},(_,i)=>new PointLight('mill lamp '+i,Vector3.Zero(),scene))
  let last,inside
  return (room,powered,outage,blend,p)=>{
    const cell=room.id==='hall'&&p.x>hallDoor.x&&Math.abs(p.z-hallDoor.z)<2.45
    const changed=room!==last||cell!==inside
    last=room;inside=cell
    const id=room.id
    const [r,g,b]=mist[id]
    const fog=scene.fogColor
    fog.set(fog.r+(r-fog.r)*blend,fog.g+(g-fog.g)*blend,fog.b+(b-fog.b)*blend)
    lamps.forEach((lamp,i)=>{
      const [x,y,z,color,power,range]=rigs[cell?'cell':id][i]
      if(changed){
        lamp.position.set(room.x+x,y,room.z+z)
        lamp.diffuse.set(...color)
        lamp.specular=lamp.diffuse.scale(.19)
        lamp.range=range
      }
      const scale=outage ? .12 : powered ? 1.65 : 1
      lamp.intensity+=(power*scale-lamp.intensity)*(changed?1:blend)
    })
  }
}
