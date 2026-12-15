import {HZ} from './fixed.mjs'
import {noise,doorGain} from './noise.mjs'
import {distance} from './navigation.mjs'
import {roomAt} from './world.mjs'

export const messages=['Here','Need help','Fuse found','Danger','Check in']
export const words=['Ash','Elm','Flint','Ivy','Mist','Oak','Rust','Pine','Wren','Moth','Reed','Coal']
export function ping(p,id,index){
  return {...noise('radio',p,id),slot:p.slot,message:messages[index],code:index===4?p.code:''}
}
export const echo={
  id:'echo',name:'Lila Marsh',role:'Intercom Operator',vision:{enabled:false},
  hearing:{radius:Infinity},copies:['radio','step','sprint','splash','crouch'],
  delay:2.6,lead:.38,spacing:.65
}
// The intercom has no body. Only live player actions can enter this queue.
export function intercom(world,config=echo){
  let tick=0,serial=0
  const queue=[],last=new Map()
  return sounds=>{
    tick++
    for(const s of sounds){
      if(s.copy||!config.copies.includes(s.kind))continue
      if(s.kind!=='radio'&&tick-(last.get(s.source)??-Infinity)<config.spacing*HZ)continue
      last.set(s.source,tick)
      const origin=roomAt(world,s)
      const rooms=world.rooms.filter(r=>r!==origin&&!r.locked)
        .sort((a,b)=>Math.abs(a.z+a.length/2-s.z)-Math.abs(b.z+b.length/2-s.z))
      const r=rooms[(world.seed+serial++)%2]
      const [x,z]=r.nav[s.z<r.z?0:1]
      const copy={...s,x:r.x+x,z:r.z+z,copy:true}
      if(s.code)copy.code=words[(words.indexOf(s.code)+1)%words.length]
      queue.push({copy,due:tick+Math.round(config.delay*HZ)+(serial*7%13)})
    }
    const cues=[]
    for(let i=queue.length-1;i>=0;i--){
      const {due,copy}=queue[i]
      if(tick===due-Math.round(config.lead*HZ))cues.push({type:'crackle',x:copy.x,z:copy.z})
      if(tick>=due){sounds.push(copy);queue.splice(i,1)}
    }
    return cues
  }
}
export const recorder={range:24,scan:1.5,hissEvery:2,display:2.5}
export function scan(p,track,sounds,world,tool=recorder){
  if(!p.recorder||track.moving){
    track.still=track.sample=track.flag=0
    p.signal=0;p.static=false
    return
  }
  track.still=(track.still||0)+1
  let level=Math.max(0,p.signal-4)
  for(const s of sounds){
    if(s.kind==='hiss'||s.x===undefined)continue
    const d=distance(p,s)
    const strength=s.kind==='radio'?1:Math.max(0,1-d/tool.range)*doorGain(world,p,s)
    if(!strength)continue
    level=Math.max(level,Math.round(100*strength))
    if(s.copy&&!track.sample)track.sample=track.still+Math.round(tool.scan*HZ)
  }
  if(track.sample&&track.still>=track.sample){
    track.sample=0;track.flag=track.still+tool.display*HZ
  }
  p.static=track.still<(track.flag||0)
  p.signal=level
}
