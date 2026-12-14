import {DT} from './fixed.mjs'
import {navigator} from './navigation.mjs'
import {createGhost,updateGhost} from './brain.mjs'

export function createNight(map,configs,clock){
  const nav=navigator(map)
  const ghosts=configs.map(createGhost)
  let tick=0
  const state={seconds:clock.startHour*3600,ghosts,caught:false}
  function step({player,sounds=[],ledger=false,signals={}}){
    const events=[]
    if(state.caught)return events
    const previous=state.seconds
    state.seconds=clock.startHour*3600+(++tick)*DT*clock.secondsPerSecond
    const hour=Math.floor(state.seconds/3600)
    const bell=hour>Math.floor(previous/3600)
    if(bell)events.push({type:'bell'})
    for(const g of ghosts){
      const {trigger,movement,id}=g.config
      if(bell&&trigger.resetHourly)Object.assign(g,createGhost(g.config))
      for(const slot of trigger.schedule??[]){
        const time=hour*3600+slot.at
        const cue=time-trigger.lead*clock.secondsPerSecond
        if(previous<cue&&cue<=state.seconds)
          events.push({type:trigger.tell,id,...movement.route[slot.index]})
        if(previous<time&&time<=state.seconds){
          const alert=g.alert
          Object.assign(g,createGhost(g.config),movement.route[slot.index],
            {alert,index:slot.index,active:true,state:'Patrol'})
          const next=movement.route[(slot.index+1)%movement.route.length]
          g.yaw=Math.atan2(next.x-g.x,next.z-g.z)
          events.push({type:'appear',id,x:g.x,z:g.z})
        }
      }
      if(!g.active&&trigger.activate==='clock')continue
      updateGhost(g,{player,sounds,ledger,signals,map,nav,seconds:state.seconds},events)
    }
    state.caught=events.some(e=>e.type==='caught')
    return events
  }
  return {state,step}
}

