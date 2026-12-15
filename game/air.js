import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem'
import '@babylonjs/core/Particles/particleSystemComponent'
import {Color4,Vector3} from './babylon'
import {texture} from './textures'

export function millAir(scene){
  const particles=new ParticleSystem('airborne dust',520,scene)
  const speck=texture(scene,'dust',32,32,c=>{
    const g=c.createRadialGradient(16,16,0,16,16,16)
    g.addColorStop(0,'white');g.addColorStop(.42,'#ffffff68');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,32,32)
  })
  speck.hasAlpha=true
  particles.particleTexture=speck
  particles.emitter=new Vector3()
  particles.updateSpeed=.016
  particles.colorDead=new Color4(0,0,0,0)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let current
  return (room,detail)=>{
    const target=detail&&!reduced.matches?room:null
    if(target===current)return
    current=target
    particles.stop();particles.reset()
    if(!target)return
    const rain=room.id==='yard',ash=room.id==='boiler',hall=room.id==='hall'
    const x=ash?-3.04:hall?-4:rain?2:0
    const z=hall?10:room.length/2
    particles.emitter.set(room.x+x,rain?5.6:ash?1.2:2.54,room.z+z)
    const w=ash ? .28:hall?3:rain?4.4:room.width*.36
    const d=ash ? .95:hall?7:room.length*.48
    particles.createBoxEmitter(
      new Vector3(.11,rain?-9:ash ? .46:-.066,-.045),
      new Vector3(rain ? .9:.28,rain?-8:ash?1.12:-.16,.06),
      new Vector3(-w,rain||ash?0:-1.2,-d),new Vector3(w,rain||ash?0:1,d))
    particles.color1=ash?new Color4(1,.33,.067,.7):new Color4(.63,.81,1,.25)
    particles.color2=ash?new Color4(1,.51,.15,.38):new Color4(.84,.85,.91,.12)
    particles.minSize=rain ? .012:.007;particles.maxSize=rain ? .022:.025
    particles.minScaleY=particles.maxScaleY=rain?14:1
    particles.minLifeTime=rain ? .62:ash ? .6:4
    particles.maxLifeTime=rain ? .69:ash?1.9:7
    particles.emitRate=rain?695:ash?19:hall?55:28
    particles.start()
  }
}
