import {DT} from './fixed.mjs'
import {navigator} from './navigation.mjs'
import {createGhost,updateGhost} from './brain.mjs'

export function createNight(map,configs,clock){
  const nav=navigator(map)
  const ghosts=configs.map(createGhost)
  const queues=ghosts.map(()=>[])
  let tick=0
  const state={seconds:clock.startHour*3600,ghosts,caught:false}
  function step({player,players,sounds=[],ledger=false,signals={}}){
    const events=[]
    if(state.caught)return events
    const previous=state.seconds
    state.seconds=clock.startHour*3600+(++tick)*DT*clock.secondsPerSecond
    const hour=Math.floor(state.seconds/3600)
    const bell=hour>Math.floor(previous/3600)
    if(bell)events.push({type:'bell'})
    for(const [i,g] of ghosts.entries()){
      const pending=queues[i]
      const free=g.state==='Idle'||g.state==='Patrol'
      const {trigger,movement,id}=g.config
      if(bell&&trigger.resetHourly)pending.push({reset:true})
      for(const slot of trigger.schedule??[]){
        const time=hour*3600+slot.at
        const cue=time-trigger.lead*clock.secondsPerSecond
        if(previous<cue&&cue<=state.seconds)pending.push({index:slot.index,time})
      }
      const job=pending[0]
      if(job&&!free)job.warned=false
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
          if(state.seconds>=job.due){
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
      updateGhost(g,{player,players,sounds,ledger,signals,map,nav,elapsed:tick*DT,seconds:state.seconds},events)
    }
    state.caught=!players&&events.some(e=>e.type==='caught')
    return events
  }
  return {state,step}
}
