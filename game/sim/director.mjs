import {roomAt} from './world.mjs'
import {DT} from './fixed.mjs'

export const pool=['punch-in','listener','echo','dyer']
export function choose(seed,difficulty){
  const ids=pool.slice()
  let n=Math.imul(seed^0x1e35a7bd,0x9e3779b1)>>>0
  for(let i=3;i>0;i--){
    n=(Math.imul(n,1664525)+1013904223)>>>0
    const j=Math.floor((n/4294967296)*(i+1))
    ;[ids[i],ids[j]]=[ids[j],ids[i]]
  }
  return ids.slice(0,difficulty==='Relaxed'?2:difficulty==='Hard'?3:2+(n>>>31))
}
// Route a free patrol to an existing anchor, never to a hidden player's exact position.
export function nudge(map,ghosts,player){
  const room=roomAt(map,player)
  const g=ghosts.find(g=>g.active&&g.state==='Patrol'&&!g.config.decide)
  if(!room||!g)return false
  const [x,z]=room.patrol[0]
  g.nudge={x:room.x+x,z:room.z+z}
  g.path=[];g.goal=null
  return true
}
export const pacing={safe:55,chase:18,cooldown:75,rise:5,fall:2}
export function direct(d,hunted,tune=pacing){
  d.tension=Math.max(0,Math.min(100,d.tension+DT*(hunted?tune.rise:-tune.fall)))
  d.cooldown=Math.max(0,d.cooldown-DT)
  d.safe=hunted?0:d.safe+DT
  d.chase=hunted?d.chase+DT:0
  if(d.cooldown)return
  if(d.chase>=tune.chase){
    d.chase=0;d.cooldown=tune.cooldown;d.tension=40
    return 'battery'
  }
  if(d.safe>=tune.safe){
    d.safe=0;d.cooldown=tune.cooldown;d.tension=20
    return 'rattle'
  }
}
