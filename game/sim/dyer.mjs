import {wetAt} from './world.mjs'
import {DT} from './fixed.mjs'
import {point,distance,facing,forward} from './navigation.mjs'

export const dyer={
  id:'dyer',name:'Tomas Brandt',role:'Vat Worker',
  vision:{enabled:false,range:0,angle:0},hearing:{radius:0,sounds:[]},weakness:{dry:true},
  movement:{route:[],chase:2.85},trigger:{activate:'always'},surface:1.35,catchRadius:.78,
  decide(g,{map,players=[],elapsed,signals},helper,events){
    const c=g.config
    const target=elapsed<c.graceSeconds?null:players.filter(p=>wetAt(map,p))
      .sort((a,b)=>distance(g,a)-distance(g,b))[0]
    if(!target){
      g.state='Idle';g.target='';g.alert=0;g.zone=null
      return true
    }
    const zone=wetAt(map,target)
    const occupied=p=>signals.bodies?.some(o=>o!==g&&o.active&&distance(o,p)<.8)
    g.target=target.id
    if(zone!==g.zone){
      const points=[zone.left+.3,zone.right-.3].flatMap(x=>[zone.start+.3,zone.end-.3].map(z=>({x,z})))
      const drain=points.filter(p=>!occupied(p)).sort((a,b)=>distance(b,target)-distance(a,target))[0]
      if(!drain)return true
      Object.assign(g,drain,{zone,state:'Surfacing',age:0,alert:65,nextDrip:0})
    }
    g.yaw=facing(g,target)
    if(g.age>=g.nextDrip){
      events.push({type:'drip',...point(g),yaw:g.yaw})
      g.nextDrip=g.age+.48
    }
    if(g.age<c.surface)return true
    g.state='Hunt';g.alert=100
    if(distance(g,target)<=c.catchRadius){
      events.push({type:'caught',id:c.id,playerId:target.id})
      g.zone=null
    }else{
      const step=c.movement.chase*DT,next=forward(g,g.yaw,step)
      if(wetAt(map,next)===zone&&!occupied(next)){Object.assign(g,next);g.travel+=step}
    }
    return true
  }
}
