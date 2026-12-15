import {normal} from './balance.mjs'
export const clockSettings={startHour:normal.startHour,secondsPerSecond:normal.secondsPerSecond}
export const punchIn={
  id:'punch-in',name:'Walter Pruett',role:'Timekeeper',
  vision:{enabled:true,angle:34,range:16,litMultiplier:1.35,eye:1.72},
  hearing:{radius:0,sounds:[]},
  weakness:{darkRange:.48,crouchRange:.72},
  movement:{
    route:[{x:-1.6,z:18},{x:-1.6,z:3},{x:1.6,z:3},{x:1.6,z:22},{x:-1.6,z:22}],
    wander:0,walk:1.12,investigate:1.86,chase:3.75
  },
  trigger:{
    activate:'clock',investigate:['seen'],hunt:['seen'],resetHourly:true,
    tell:'punch',lead:1.25,
    // Seconds past each hour and index of the first waypoint.
    schedule:[{at:60,index:0},{at:1260,index:2},{at:2460,index:4}]
  },
  graceSeconds:normal.graceSeconds, // real seconds from the start of each shift
  reaction:.72,confirm:.48,searchTime:5,searchRadius:2.4,cooldown:3,catchRadius:.88
}
