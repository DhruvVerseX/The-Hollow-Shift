import {absent} from './absent.mjs'
import {dyer} from './dyer.mjs'
import {normal} from './balance.mjs'
import {punchIn} from './punch-in.mjs'

export const listener={
  id:'listener',name:'Greta Voss',role:'Floor Inspector',
  vision:{enabled:true,angle:28,range:2.1,eye:1.59},
  hearing:{radius:22,occlusion:.62,sounds:['radio','valve','hiss','splash','burn','insert','swap','crouch','step','sprint','open','close','pickup','drop','clank','impact'],
    memory:1.25,confirmRange:4.5,decoys:['impact'],timeout:17},
  weakness:{darkRange:.38,crouchRange:.56,hiddenWhenDarkAndLow:true},
  movement:{
    route:[{x:-4.8,z:16},{x:-4.8,z:6},{x:.5,z:12},{x:-4,z:23},{x:-5,z:29},{x:2,z:18}],
    wander:.72,walk:.78,investigate:1.8,chase:3.9
  },
  trigger:{activate:'always',investigate:['heard'],hunt:['heard','seen']},
  taps:{Patrol:1.9,Suspicious:.94,Search:1.15,Hunt:.38,Cooldown:1.65},
  investigationGrace:normal.investigationGrace,graceSeconds:normal.graceSeconds,reaction:.4,confirm:.28,searchTime:5,searchRadius:2.6,
  cooldown:2.2,catchRadius:.83
}
export const roster={'punch-in':punchIn,listener,dyer,absent}
export const defaultRun=['punch-in','listener']
export function resolveRun(ids=defaultRun){
  return [...new Set(ids)].map(id=>{
    if(!Object.hasOwn(roster,id))throw Error('Unknown ghost: '+id)
    return roster[id]
  })
}
