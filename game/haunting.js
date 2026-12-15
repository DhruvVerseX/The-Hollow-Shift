import {clear,distance,facing,forward,walkable,point} from './sim/navigation.mjs'
import {roomAt} from './sim/world.mjs'

// Private glimpses borrow the existing model only while the real ghost is hidden.
// Nothing here enters the simulation, attracts the hunter or blocks a route.
export function haunting(cam,audio,mill){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let previous,wait,travel,still,scene,trigger,first
  function reset(){
    previous=scene=null
    wait=9+Math.random()*6
    travel=still=trigger=0
    first=true
  }
  reset()
  function interact(event){
    if(!event.copy&&['open','pickup','insert','valve'].includes(event.kind))trigger=1.6
  }
  function spot(view,edge){
    const sign=Math.random()<.5?-1:1
    const halfFov=Math.atan(Math.tan(cam.fov/2)*cam.getEngine().getAspectRatio(cam))
    const angle=edge ? .78*halfFov : 2.34
    const p=cam.position
    for(const offset of [angle,-angle,angle*.79,-angle*.79]){
      for(const r of [5.4,3.9,2.65]){
        const at=forward(p,cam.rotation.y+offset*sign,r)
        if(!walkable(view.world,at,.46)||!mill.inView(at)||!clear(view.world,p,at,.06,1.5,1.4))continue
        if(Object.values(view.players).some(other=>other.connected&&!other.out&&distance(other,at)<1.45))continue
        return {...at,yaw:facing(at,p)}
      }
    }
  }
  function tick(view,dt){
    const p=cam.position
    const moved=previous?distance(p,previous):0
    previous=point(p)
    trigger=Math.max(0,trigger-dt)
    if(view.phase!=='running'||view.paused||view.player.out||view.ending||view.sequence){
      scene=null;travel=0
      return
    }
    wait-=dt
    if(moved>.006){
      travel+=moved;still=0
    }else still+=dt
    if(still>1.5)travel=0
    if(wait>0&&!scene)return
    const unsafe=view.ghosts.some(g=>g.active&&(g.state==='Hunt'||distance(p,g)<6||
      (mill.inView(g)&&clear(view.world,p,g,0,1.5,1.5))))
    if(unsafe||roomAt(view.world,p)?.id==='break'||document.querySelector('dialog[open]')){
      scene=null;wait=Math.max(wait,3)
      return
    }
    if(!scene){
      const stopped=travel>2.5&&still>.24
      if(!stopped&&!trigger&&wait>-7)return
      const edge=!stopped&&!trigger
      const at=spot(view,edge)??spot(view,!edge)
      if(!at){wait=2;return}
      const cues=stopped?[[.22,'step',.81],[.72,'step',1],[1.85,'creak',.76]]:
        trigger?[[.7,'tap',.87],[.94,'tap',.62],[2.4,'step',.91]]:
        [[.46,'creak',1.08],[1.95,'paper',.67]]
      scene={at,cues,age:0,seen:0,show:!reduced.matches&&(first||Math.random()<.63)}
      first=false
      wait=34+Math.random()*40
      travel=trigger=0
    }
    const s=scene,{at}=s
    s.age+=dt
    if(s.age>4.6||distance(at,p)<1.7||!mill.inView(at)||!clear(view.world,p,at,0,1.5,1.5)){
      scene=null
      return
    }
    function sound(kind,gain){
      audio.play({...at,type:'haunt',kind},cam,gain)
    }
    if(s.cues.length&&s.age>=s.cues[0][0]){
      const [,kind,gain]=s.cues.shift()
      sound(kind,gain)
    }
    const aim=Math.cos(facing(p,at)-cam.rotation.y)
    s.seen=aim>.97&&Math.abs(cam.rotation.x)<.57?s.seen+dt:0
    if(s.seen>.32){
      if(s.show&&s.age>.5)sound('paper',.8)
      scene=null
      return
    }
    const dim=reduced.matches?0:Math.sin(Math.PI*Math.min(1,s.age/2.4))**2
    return {glimpse:s.show&&s.age>.38?at:null,light:1-.35*dim}
  }
  return {reset,interact,tick}
}
