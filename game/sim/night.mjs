import {warning,advanceWarning} from './foreman.mjs'
import {gateStep} from './world.mjs'
import {DT} from './fixed.mjs'
import {navigator,distance,clear,forward,walkable,point} from './navigation.mjs'
import {createGhost,updateGhost,enter} from './brain.mjs'

export function createNight(map,configs,clock){
  let geometry=map.navMap??map,nav=navigator(geometry),skip=0
  const ghosts=configs.map(createGhost)
  const queues=ghosts.map(()=>[])
  let pendingWarning,summoned=false
  let tick=0,activeTicks=0
  const state={seconds:clock.startHour*3600,ghosts,caught:false}
  function step({player,players,paused=false,sounds=[],ledger=false,signals={}}){
    const events=[]
    if(map.navMap&&geometry!==map.navMap){
      geometry=map.navMap;nav=navigator(geometry)
      for(const g of ghosts){
        g.path=[];g.goal=null
      }
    }
    if(map.doors)nav.allow=(g,next)=>{
      if(!gateStep(map,g,next,events))return false
      passAtDoor(map,ghosts,g,next)
      return true
    }
    if(state.caught)return events
    const previous=state.seconds
    state.seconds=clock.startHour*3600+skip+(++tick)*DT*clock.secondsPerSecond
    const hour=Math.floor(state.seconds/3600)
    const bell=hour>Math.floor(previous/3600)
    if(bell)events.push({type:'bell'})
    if(!signals.single&&ledger?.kind==='ledger'&&!summoned){
      pendingWarning??=warning(map,ghosts,ledger,clock.pressure)
      if(!paused||signals.force){
        const config=advanceWarning(map,pendingWarning,ghosts,events,signals.force)
        if(config){
          const g=createGhost(config)
          Object.assign(g,{active:true,state:'Hunt',target:ledger.holder||'ledger',alert:100})
          ghosts.push(g);queues.push([]);summoned=true
        }
      }
    }
    if(!paused)activeTicks++
    for(const [i,g] of ghosts.entries()){
      const pending=queues[i]
      const free=g.state==='Idle'||g.state==='Patrol'
      const {trigger,movement,id}=g.config
      if(bell&&trigger.resetHourly){
        if(paused)pending.length=0
        pending.push({reset:true})
      }
      for(const slot of trigger.schedule??[]){
        const time=hour*3600+slot.at
        const cue=time-trigger.lead*clock.secondsPerSecond
        if(previous<cue&&cue<=state.seconds){
          if(paused)pending.length=0
          pending.push({index:slot.index,time})
        }
      }
      const job=pending[0]
      if(job&&(!free||paused))job.warned=false
      if(paused)continue
      if(job&&free){
        if(job.reset){
          Object.assign(g,createGhost(g.config))
          pending.shift()
        }else{
          if(!job.warned){
            events.push({type:trigger.tell,id,...movement.route[job.index]})
            job.warned=true
            job.due=Math.max(job.time,state.seconds+(trigger.lead-DT)*clock.secondsPerSecond)
          }
          if(state.seconds>=job.due&&!ghosts.some(other=>other!==g&&other.active&&
            distance(other,movement.route[job.index])<.86)){
            const {index}=pending.shift()
            const alert=g.alert
            Object.assign(g,createGhost(g.config),movement.route[index],{alert,index,active:true,state:'Patrol'})
            const next=movement.route[(index+1)%movement.route.length]
            g.yaw=Math.atan2(next.x-g.x,next.z-g.z)
            events.push({type:'appear',id,x:g.x,z:g.z})
          }
        }
      }
      if(!g.active&&trigger.activate==='clock')continue
      const before=point(g)
      updateGhost(g,{player,players,sounds,ledger,signals,map,nav,elapsed:activeTicks*DT,seconds:state.seconds},events)
      if(g.config.weakness?.dry){
        g.active=g.state!=='Idle'
        continue
      }
      if(g.active){
        separate(g,before,ghosts,map)
        const interval=g.config.taps?.[g.state]
        if(interval){
          g.tapAge=(g.tapAge??0)+DT
          if(g.tapAge>=interval){
            g.tapAge=0
            events.push({type:'tap',id:g.config.id,...point(g),state:g.state})
          }
        }
      }
    }
    state.caught=!players&&events.some(e=>e.type==='caught')
    return events
  }
  return {state,step,advanceHour(){skip+=3600}}
}

// Players collide only with walls and slabs. Give opposing ghosts right-hand
// lanes before separation kicks in, including when one stops in the opening.
function passAtDoor(map,ghosts,g,next){
  const dir=Math.sign(next.z-g.z)
  if(!dir)return
  const door=map.doors.find(d=>!d.sideways&&Math.abs(d.z-g.z)<1.7&&Math.abs(d.x-g.x)<1.2)
  if(!door)return
  const other=ghosts.find(o=>o!==g&&o.active&&Math.abs(o.x-door.x)<1.25&&
    Math.abs(o.z-door.z)<2&&dir*(o.z-g.z)>-.15)
  if(!other)return
  const side=Math.abs(other.x-door.x)<.25?dir:Math.sign(door.x-other.x)
  const target=door.x+side*.84
  const step=distance(g,next)
  const dx=Math.max(-step,Math.min(step,target-g.x))
  const p={x:g.x+dx,z:g.z+dir*Math.sqrt(Math.max(0,step*step-dx*dx))}
  if(clear(map,g,p,.32))Object.assign(next,p)
}

// Actors move sequentially. Test each proposed position against all other
// bodies, including actors that have already moved this tick.
function separate(g,before,ghosts,map){
  const free=p=>ghosts.every(other=>other===g||!other.active||distance(p,other)>=.75)
  if(free(g)){g.blocked=0;return}
  const stride=distance(g,before)
  Object.assign(g,before);g.path=[];g.goal=null
  g.blocked=(g.blocked??0)+DT
  for(const angle of [1.17,1.65,-1.65,Math.PI]){
    const p=forward(before,g.yaw+angle,stride)
    if(free(p)&&walkable(map,p)&&clear(map,before,p,.32)){
      Object.assign(g,p)
      break
    }
  }
  if(g.blocked>1.6&&!g.config.decide){
    if(g.state==='Patrol')g.index=(g.index+1)%g.config.movement.route.length
    else{
      g.focus=g.target=''
      enter(g,'Cooldown')
    }
    g.blocked=0
  }
}
