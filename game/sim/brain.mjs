import {DT} from './fixed.mjs'
import {distance,point,forward,facing,clear,walkable} from './navigation.mjs'

export function createGhost(config){
  const {route}=config.movement
  return {config,...route[0],yaw:facing(route[0],route[1]??route[0]),index:0,
    state:'Idle',age:0,alert:0,active:false,travel:0,path:[],last:null,goal:null,search:null,sweep:0,seen:false,heard:false}
}
function enter(g,state){
  g.state=state;g.age=0;g.path=[];g.goal=null;g.search=null;g.sweep=0
}

export function rangeFor(config,p){
  const {vision,weakness}=config
  return vision.enabled?vision.range*(p.light?1:weakness.darkRange)*(p.crouched?weakness.crouchRange:1):0
}
export function sees(g,p,map){
  const {vision}=g.config,d=distance(g,p)
  return vision.enabled&&d<=rangeFor(g.config,p)&&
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
    Object.assign(g,forward(g,g.yaw,step))
    g.travel+=step
  }
  if(step>=d)g.path.shift()
}
function patrol(g,nav){
  const {route,walk,wander}=g.config.movement
  if(wander>0){
    if(!g.goal||!g.path.length)g.goal=forward(route[0],++g.sweep*2.4,wander)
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
  const sound=hearing.radius>0&&sounds.find(s=>hearing.sounds.includes(s.kind)&&distance(g,s)<=hearing.radius)
  g.heard=!!sound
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
  g.alert=Math.max(0,Math.min(100,g.alert+DT*(g.seen?25:g.heard?12:-4)+(sound?8:0)))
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
