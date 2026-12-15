import {HZ} from './fixed.mjs'

// Durations are real seconds unless marked otherwise. One immutable profile
// per room so concurrent shifts never change each other's tuning.
function profile(minutes,fuses,insert,battery,burn,grace,investigationGrace,alert,curve){
  const [warning,startSpeed,endSpeed,exponent,alertBoost]=curve
  return Object.freeze({
    startHour:22,dawnHour:6,secondsPerSecond:8*60/minutes,
    fuses,valveTicks:2*HZ,insertTicks:insert*HZ,swapTicks:1.5*HZ,burnTicks:burn*HZ,batterySeconds:battery*60,
    graceSeconds:grace,investigationGrace,
    alert:Object.freeze({sight:25*alert,hearing:12*alert,impulse:8*alert,decay:4}),
    pressure:Object.freeze({warning,startSpeed,endSpeed,exponent,alertBoost,
      patrolRate:1.45,lockSeconds:7,lockCooldown:6,contactDelay:2.5})
  })
}
export const difficulties=Object.freeze({
  // night min, fuses, insert s, battery min, burn s, hunt grace, sound grace, alert,
  // [warning s, opening speed, dawn speed, curve exponent, ledger alert]
  Relaxed:profile(48,2,2,20,6,18,12,.65,[8,2,3.25,2.4,28]),
  Normal: profile(40,3,3,15,8,9,6,1,[5,2.45,3.85,2,42]),
  Hard:   profile(32,3,4,12,9,6,4,1.25,[4,2.75,4.35,1.6,52])
})
export const normal=difficulties.Normal
export const difficultyName=name=>typeof name==='string'&&Object.hasOwn(difficulties,name)?name:'Normal'
