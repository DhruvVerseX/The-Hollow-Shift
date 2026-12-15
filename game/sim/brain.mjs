import {normal} from './balance.mjs'
import {listen} from './noise.mjs'
import {DT} from './fixed.mjs'
import {distance,point,forward,facing,clear,walkable} from './navigation.mjs'

export function createGhost(config){
  const {route}=config.movement
  return {config,...route[0],yaw:facing(route[0],route[1]??route[0]),index:0,
    state:'Idle',age:0,alert:0,active:false,travel:0,path:[],last:null,goal:null,search:null,sweep:0,seen:false,heard:false}
}
export function enter(g,state){
  if(state!=='Patrol')g.nudge=null
  g.state=state;g.age=0;g.path=[];g.goal=null;g.search=null;g.sweep=0
}

export function rangeFor(config,p){
  const {vision,weakness}=config
  if(weakness.hiddenWhenDarkAndLow&&p.crouched&&!p.light)return 0
  return vision.enabled?vision.range*(p.lit?vision.litMultiplier??1:1)*(p.light?1:weakness.darkRange)*(p.crouched?weakness.crouchRange:1):0
}
export function sees(g,p,map){
  const {vision}=g.config,d=distance(g,p)
  return vision.enabled&&rangeFor(g.config,p)>0&&d<=rangeFor(g.config,p)&&
    (d<.001||Math.cos(facing(g,p)-g.yaw)>=Math.cos(vision.angle*Math.PI/360))&&
    clear(map,g,p,0,vision.eye,p.crouched?.86:1.64)
}
function move(g,goal,speed,nav){
  if(!g.goal||distance(g.goal,goal)>.16||!g.path.length){
    g.goal=point(goal)
    g.path=nav(g,goal)
  }
  const next=g.path[0]
  if(!next)return
  const d=distance(g,next),step=Math.min(d,speed*DT)
  if(d>.0001){
    g.yaw=facing(g,next)
    const dest=forward(g,g.yaw,step)
    if(nav.allow&&!nav.allow(g,dest))return
    Object.assign(g,dest)
    g.travel+=step
  }
  if(step>=d)g.path.shift()
}
function patrol(g,nav){
  const {route,walk,wander}=g.config.movement
  if(g.nudge){
    move(g,g.nudge,walk,nav)
    if(!g.path.length)g.nudge=null
    return
  }
  if(wander>0){
    // Visit anchors across the room, varying the approach on each pass.
    // Skip a blocked sample and fall back to its anchor before moving on.
    if(!g.path.length){
      g.index=(g.index+1)%route.length
      const anchor=route[g.index]
      const candidate=forward(anchor,++g.sweep*2.4,wander)
      g.goal=nav(g,candidate).length?candidate:anchor
    }
    move(g,g.goal,walk,nav)
  }else{
    if(distance(g,route[g.index])<.08)g.index=(g.index+1)%route.length
    move(g,route[g.index],walk,nav)
  }
}

export function updateGhost(g,world,events){
  const {map,nav,sounds,ledger,signals={}}=world
  const c=g.config,{trigger,hearing,movement}=c
  g.age+=DT
  const crew=world.players??[world.player]
  let player=null,best=Infinity
  for(const candidate of crew){
    const d=distance(g,candidate)
    if(d<best&&sees(g,candidate,map)){player=candidate;best=d}
  }
  g.seen=!!player
  g.target=player?.id??''
  player??=crew[0]
  let sound=world.elapsed<(c.investigationGrace??0)?undefined:listen(g,sounds,map)
  // Let the crew break sight before the first charge.
  if(signals.single&&g.active&&g.seen&&world.elapsed<c.graceSeconds&&best<4.7){
    g.yaw=facing(g,player)
    g.heard=false;g.path=[];g.goal=null
    return
  }
  // A lit player crossing her field of view can draw her into the aisle.
  if(signals.single&&world.elapsed>=c.investigationGrace&&!sound&&g.seen){
    sound={...point(player),source:player.id,kind:'sight'}
  }
  // The ledger gives away its carrier once per second, even across rooms.
  if(signals.single&&ledger?.holder&&Math.floor(world.elapsed)!==Math.floor(world.elapsed-DT)){
    sound={...ledger,source:ledger.holder,kind:'ledger'}
  }
  g.heard=!!sound&&sound.kind!=='sight'
  if(hearing.memory){
    // Keep the current focus until a new stimulus takes over.
    g.target=g.focus??''
    if(g.seen&&player.id!==g.focus)g.seen=false
  }
  const stimuli={...signals,seen:g.seen&&player,heard:sound,ledger:ledger&&player}
  const stimulus=keys=>keys.map(k=>stimuli[k]).find(Boolean)
  if(!g.active){
    if(trigger.activate==='clock'||!(trigger.activate==='always'||stimuli[trigger.activate]))return
    g.active=true;enter(g,'Patrol')
  }
  // New config modules can provide their own non-hunting decisions or
  // sensory cues while sharing clock, navigation, and state transitions.
  const helper={move:(goal,speed)=>move(g,goal,speed,nav),enter:state=>enter(g,state)}
  if(c.decide?.(g,world,helper,events))return
  const evidence=stimulus(trigger.investigate),confirmed=stimulus(trigger.hunt)
  const rates=c.alertRates??normal.alert
  g.alert=Math.max(0,Math.min(100,g.alert+DT*(g.seen?rates.sight:g.heard?rates.hearing:-rates.decay)+(sound?rates.impulse:0)))
  if(hearing.memory&&trigger.investigate.includes('heard')){
    return investigateSound(g,world,sound,crew,events)
  }
  if(g.state==='Cooldown'){
    if(g.age>=c.cooldown)enter(g,'Patrol')
    return
  }
  if(evidence){
    g.last=point(evidence)
    if(g.state==='Patrol')enter(g,'Suspicious')
  }
  const reaction=1+g.alert/100
  switch(g.state){
    case 'Patrol':patrol(g,nav);break
    case 'Suspicious':
      g.yaw=facing(g,g.last)
      if(g.age>=c.reaction/reaction)enter(g,'Search')
      break
    case 'Search':{
      if(confirmed&&world.elapsed<(c.graceSeconds??0)){
        g.yaw=facing(g,g.last)
      }else if(confirmed&&g.age>=c.confirm/reaction){
        g.last=point(confirmed);enter(g,'Hunt')
      }else if(!evidence&&g.age>=c.searchTime*reaction){
        enter(g,'Cooldown')
      }else{
        if(!g.search||evidence)g.search=g.last
        if(!evidence&&distance(g,g.search)<.1){
          const probe=forward(g.last,++g.sweep*2.4,c.searchRadius*reaction)
          if(walkable(map,probe))g.search=probe
        }
        move(g,g.search,movement.investigate,nav)
      }
      break
    }
    case 'Hunt':
      if(!confirmed){
        enter(g,'Search');g.search=g.last
      }else{
        g.last=point(confirmed)
        if(distance(g,player)<=c.catchRadius&&clear(map,g,player))
          events.push({type:'caught',id:c.id,playerId:player.id})
        else move(g,g.last,movement.chase,nav)
      }
  }
}

// Acoustic pursuit is anchored to the last stimulus. Never seek a silent
// player's live coordinates unless the short confirmation cone sees them.
function investigateSound(g,world,sound,crew,events){
  const {nav,map,elapsed}=world
  const c=g.config,{hearing,movement}=c
  const reaction=1+g.alert/100
  const decoy=sound&&(sound.copy||hearing.decoys.includes(sound.kind))
  if(sound){
    const focus=decoy?'decoy':sound.source
    const changed=focus!==g.focus
    g.focus=g.target=focus
    g.last=point(sound);g.contact=elapsed
    if(changed||decoy||g.state==='Patrol'||g.state==='Cooldown'){
      enter(g,'Suspicious');g.engaged=elapsed
    }
  }
  if(g.state==='Patrol')return patrol(g,nav)
  if(g.state==='Cooldown'){
    if(g.age>=c.cooldown)enter(g,'Patrol')
    return
  }
  const target=crew.find(p=>p.id===g.focus)
  const visible=target&&sees(g,target,map)
  g.seen=!!visible
  const concealed=target&&c.weakness.hiddenWhenDarkAndLow&&target.crouched&&!target.light
  if(visible){g.last=point(target);g.contact=elapsed}
  const contact=target&&!concealed&&elapsed-g.contact<hearing.memory&&
    (c.trigger.hunt.includes('heard')||(visible&&c.trigger.hunt.includes('seen')))
  const close=distance(g,g.last)<hearing.confirmRange
  if(g.state==='Suspicious'){
    if(elapsed-g.engaged>hearing.timeout||!walkable(map.navMap??map,g.last)){
      g.target=g.focus='';enter(g,'Cooldown');return
    }
    move(g,g.last,movement.investigate,nav)
    if(!g.path.length&&distance(g,g.last)>.32){
      g.target=g.focus='';enter(g,'Cooldown');return
    }
    if(distance(g,g.last)<.22||(contact&&close&&g.age>=c.reaction/reaction))enter(g,'Search')
    return
  }
  if(g.state==='Hunt'){
    if(!contact){
      enter(g,'Search')
    }else{
      if(distance(g,target)<=c.catchRadius&&clear(map,g,target)&&
        (visible||distance(target,g.last)<c.catchRadius)){
        events.push({type:'caught',id:c.id,playerId:target.id})
      }else move(g,g.last,movement.chase,nav)
      return
    }
  }
  if(g.state==='Search'){
    if(contact&&close&&g.age>=c.confirm/reaction&&elapsed>=c.graceSeconds){
      enter(g,'Hunt');return
    }
    if(sound&&!close){g.engaged=elapsed;enter(g,'Suspicious');return}
    if(g.age>=c.searchTime*reaction){
      g.focus=g.target='';enter(g,'Cooldown');return
    }
    if(!g.search||sound||visible)g.search=g.last
    if(!contact&&distance(g,g.search)<.18){
      const probe=forward(g.last,++g.sweep*2.4,c.searchRadius*reaction)
      if(walkable(map,probe))g.search=probe
    }
    move(g,g.search,movement.investigate,nav)
    if(!g.path.length&&distance(g,g.search)>.18)g.search=g.last
  }
}
