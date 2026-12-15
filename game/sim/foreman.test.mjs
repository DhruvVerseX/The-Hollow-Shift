import test from 'node:test'
import assert from 'node:assert/strict'
import {createNight} from './night.mjs'
import {buildWorld,unlock,seal,operate,tickDoors,SEALED,OPEN,CLOSED,slideTicks} from './world.mjs'
import {pressure,pursuitSpeed} from './foreman.mjs'
import {clockSettings} from './punch-in.mjs'
import {distance} from './navigation.mjs'
import {noise} from './noise.mjs'
import {HZ} from './fixed.mjs'

test('warning precedes a relentless pursuit, handoff, drop, decoy immunity, pause and contact',()=>{
  const map=buildWorld(1994)
  for(const d of map.doors)if(d.requires)unlock(map,d)
  const night=createNight(map,[],clockSettings)
  const ledger={kind:'ledger',holder:'A',x:map.ledger.x,z:map.ledger.z-1}
  const signals={dawn:108000,bodies:[]}
  const step=opts=>{tickDoors(map);return night.step({players:[],ledger,signals,...opts})}
  for(let i=0;i<30;i++)step({ledger:false})
  assert.equal(night.state.ghosts.length,0)
  assert.ok(step().some(e=>e.type==='bell'))
  for(let i=1;i<pressure.warning*HZ-1;i++)step()
  assert.equal(night.state.ghosts.length,0)
  step()
  const [g]=night.state.ghosts
  assert.equal(g.target,'A');assert.ok(distance(g,ledger)>30)
  assert.ok(map.dark>0)
  const initial=g.travel
  for(let i=0;i<25;i++)step({paused:true})
  assert.equal(g.travel,initial)
  Object.assign(ledger,{holder:'',x:-1.6,z:-4})
  step({sounds:[noise('impact',g,'B')]})
  assert.equal(g.target,'ledger')
  assert.equal(g.last.z,-4)
  const extraTicks=Math.ceil(map.rooms.find(r=>r.id==='dye').length*HZ/pressure.startSpeed)
  for(let i=0;i<650+extraTicks&&distance(g,ledger)>.25;i++)step()
  assert.ok(distance(g,ledger)<.3)
  Object.assign(ledger,{holder:'B',x:map.ledger.x,z:map.ledger.z-1})
  let caught=false,sealed=false
  for(let i=0;i<1300&&!caught;i++){
    caught=step({players:[{...ledger,id:'B'}]}).some(e=>e.type==='caught'&&e.playerId==='B')
    sealed||=map.doors.some(d=>d.value===SEALED)
  }
  assert.equal(g.target,'B');assert.ok(caught&&sealed)
  assert.ok(pursuitSpeed(81000,108000)<pursuitSpeed(107000,108000))
  assert.ok(pursuitSpeed(108000,108000)<5.65)
})
test('seals respect occupants, expire and can be forced loudly',()=>{
  const w=buildWorld(9),d=w.doors[1]
  assert.ok(!seal(w,d,10,[d]))
  assert.ok(seal(w,d,10,[]))
  for(let i=0;i<10;i++)tickDoors(w)
  assert.equal(d.value,CLOSED)
  seal(w,d,100,[])
  const event=operate(w,d,'A')
  assert.ok(event.jammed&&event.radius>=24)
  for(let i=0;i<slideTicks;i++)tickDoors(w)
  assert.equal(d.value,OPEN)
})
