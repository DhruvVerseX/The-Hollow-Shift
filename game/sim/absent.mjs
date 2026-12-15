import {clear,distance,facing} from './navigation.mjs'
import {DT} from './fixed.mjs'

export const impostor={chance:.25,confirm:1.5,range:5,triggerSeconds:6,lethal:true,reach:.95}
export function joins(seed){
  return (Math.imul(seed^0x693b,0x9e3779b1)>>>0)/4294967296<impostor.chance
}
export const disguise={blink:false,flinch:false,shadowAngle:1.7}
export const absent={
  id:'absent',name:'The Absent',role:'Clerk',vision:{enabled:false,range:0,angle:0},
  hearing:{radius:0,sounds:[]},weakness:{},trigger:{activate:'always'},
  movement:{route:[],walk:1.35,chase:2.6},
  decide(g,{map,players=[]},helper,events){
    const p=players.reduce((best,p)=>!best||distance(g,p)<distance(g,best)?p:best,null)
    if(!p)return true
    const watched=players.some(o=>clear(map,o,g)&&Math.cos(facing(o,g)-o.yaw)>.55)
    const d=distance(p,g)
    g.target=p.id
    g.yaw=facing(g,p)
    g.unseen=!watched&&d<2&&clear(map,p,g)?(g.unseen??0)+DT:0
    g.alert=Math.min(100,100*g.unseen/impostor.triggerSeconds)
    const armed=impostor.lethal&&g.unseen>=impostor.triggerSeconds
    g.state=armed?'Hunt':'Following'
    if(armed&&d<=impostor.reach){
      events.push({type:'caught',id:g.config.id,playerId:p.id})
      g.unseen=0
    }else if(d>(watched?4:.8))helper.move(p,d>6?g.config.movement.chase:g.config.movement.walk)
    return true
  }
}
export function identify(p,track,g,map){
  const close=p.recorder&&!track.moving&&g?.active&&distance(p,g)<impostor.range&&clear(map,p,g)
  track.confirm=close?(track.confirm??0)+DT:0
  p.impostor=track.confirm>=impostor.confirm
}
