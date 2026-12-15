import {SEARCH,PICK,OPEN,tryPick,movementMap,hallExit,hallDoor} from '../game/sim/cell.mjs'
import {walkable} from '../game/sim/navigation.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from 'colyseus.js'
import {setTimeout as wait} from 'node:timers/promises'
import {serve} from './index.mjs'
import {createNight} from '../game/sim/night.mjs'
import {buildWorld,syncDoors} from '../game/sim/world.mjs'
import {hallMap} from '../game/sim/layout.mjs'
import {punchIn,clockSettings} from '../game/sim/punch-in.mjs'

async function until(check,timeout=3500){
  const end=Date.now()+timeout
  while(!check()){
    if(Date.now()>end)throw Error('Timeout waiting for '+check)
    await wait(25)
  }
}
test('nearest visible target wins, even when another player was seen first',()=>{
  const night=createNight(hallMap,[punchIn],clockSettings)
  const far={id:'A',x:-1.6,z:3,light:true}
  for(let i=0;i<110;i++)night.step({players:[far]})
  const g=night.state.ghosts[0]
  assert.equal(g.target,'A')
  night.step({players:[far,{...far,id:'B',z:12}]})
  assert.equal(g.target,'B')
  night.step({players:[]})
  assert.equal(g.target,'')
})

test('two actual clients join, move, make noise, get seen, reconnect and restart',async t=>{
  const {server,port}=await serve(0,'127.0.0.1',{capacity:2,ghosts:['punch-in','listener'],reconnectSeconds:2,restartSeconds:1})
  const endpoint='ws://127.0.0.1:'+port
  const client=new Client(endpoint)
  const a=await client.create('mill')
  let b=await new Client(endpoint).joinById(a.roomId)
  t.after(async()=>{
    await Promise.all([a,b].filter(c=>c.connection.isOpen).map(c=>c.leave()))
    await server.gracefullyShutdown(false)
  })
  const log=[]
  a.onMessage('playtest',e=>log.push(e))
  a.send('logging',true)
  const received=[]
  a.onMessage('event',e=>received.push(e))
  b.onMessage('event',()=>{})
  await until(()=>a.state.players?.size===2&&b.state.players?.size===2)
  await assert.rejects(()=>client.joinById(a.roomId))
  b.send('start');await wait(120)
  assert.equal(a.state.phase,'lobby')
  a.send('start')
  await until(()=>b.state.phase==='running')
  const me=()=>a.state.players.get(a.sessionId)
  const other=()=>a.state.players.get(b.sessionId)
  assert.equal(a.state.seed,b.state.seed)
  assert.deepEqual(buildWorld(a.state.seed),buildWorld(b.state.seed))
  const x=me().x,z=other().z
  a.send('input',[1,1,999,0,0,0,0,1,0])
  b.send('input',[1,1,0,1,0,0,1,1,1])
  await until(()=>other().ack===1)
  assert.equal(me().x,x);assert.ok(other().z>z&&other().crouched)
  a.send('input',[1,1,1,0,0,0,0,1,0])
  await until(()=>me().x>x&&received.some(e=>e.kind==='clank'))
  const token=b.reconnectionToken,id=b.sessionId
  await b.leave(false)
  await until(()=>!other().connected)
  const tick=a.state.tick
  await until(()=>a.state.tick>tick+2)
  b=await client.reconnect(token)
  b.onMessage('event',()=>{})
  assert.equal(b.sessionId,id)
  await until(()=>other().connected)
  a.send('input',[1,2,0,0,0,0,1,0,0])
  for(let i=2;i<=16;i++){
    b.send('input',[1,i,i<=6?-.7:0,-1,0,0,0,1,0])
    await wait(52)
  }
  const both=value=>[a,b].every(c=>c.state.doors.get('1')===value)
  assert.ok(both(0))
  b.send('input',[1,17,0,0,Math.PI,0,0,1,4])
  await until(()=>both(1))
  const replica=buildWorld(a.state.seed)
  syncDoors(replica,b.state.doors.toJSON())
  assert.equal(replica.doors[1].value,1)
  await wait(500)
  b.send('input',[1,18,0,0,Math.PI,0,0,1,4])
  await until(()=>both(0))
  await until(()=>both(1)&&received.some(e=>e.kind==='open'&&e.source==='punch-in'),6500)
  await until(()=>a.state.ghosts.get('punch-in').target===id,6500)
  await until(()=>other().out,11000)
  await until(()=>log.some(e=>e.type==='capture'&&e.player===2&&e.round===1&&e.cause))
  assert.equal(log[0].type,'start')
  assert.equal(a.state.phase,'running')
  assert.equal(me().out,false)
  a.send('restart')
  await until(()=>b.state.round===2)
  assert.ok(!other().out&&!me().out)
  assert.equal(a.state.ghosts.size,2)
  const listener=()=>a.state.ghosts.get('listener')
  assert.ok(listener())
  const echoed=[]
  b.onMessage('event',e=>echoed.push(e))
  const dx=b.state.can.x-other().x,dz=b.state.can.z-other().z
  b.send('input',[2,1,0,0,Math.atan2(dx,dz),Math.atan2(1.52,Math.hypot(dx,dz)),0,1,4])
  await until(()=>a.state.can.holder===id)
  await until(()=>a.state.seconds>=22*3600+74,8000)
  b.send('input',[2,2,0,0,0,0,0,1,8])
  await until(()=>a.state.can.airborne)
  for(let i=3;i<=9;i++)b.send('input',[2,i,1,0,0,0,0,1,2])
  await until(()=>received.some(e=>e.kind==='sprint'&&e.source===id))
  assert.ok(other().stamina<100)
  await until(()=>received.some(e=>e.kind==='impact')&&echoed.some(e=>e.kind==='impact'))
  const impact=received.find(e=>e.kind==='impact')
  assert.ok(impact.z>10&&impact.source===id)
  assert.ok(echoed.some(e=>e.kind==='impact'&&e.z===impact.z))
  assert.ok(received.some(e=>e.type==='tap'&&e.id==='listener'))
  await b.leave()
  await until(()=>a.state.players.size===1)
  await until(()=>a.state.phase==='over',15500)
  await until(()=>a.state.round===3)
  assert.equal(me().out,false)
})

test('the shift clock waits for the entire crew to finish or skip the opening',async t=>{
  const {server,port}=await serve(0,'127.0.0.1')
  const endpoint='ws://127.0.0.1:'+port
  const a=await new Client(endpoint).create('mill',{story:true})
  const b=await new Client(endpoint).joinById(a.roomId)
  t.after(async()=>{
    await Promise.all([a.leave(),b.leave()])
    await server.gracefullyShutdown(false)
  })
  for(const c of [a,b])c.onMessage('event',()=>{})
  await until(()=>a.state.players?.size===2)
  a.send('start')
  await until(()=>b.state.phase==='arrival')
  const clock=b.state.seconds
  a.send('arrived')
  a.send('input',[1,1,0,1,0,0,0,1,0])
  await wait(270)
  assert.equal(a.state.phase,'arrival')
  assert.equal(a.state.seconds,clock)
  assert.equal(a.state.players.get(a.sessionId).ack,0)
  b.send('arrived')
  await until(()=>a.state.phase==='running'&&a.state.seconds>clock)
})

test('private cell needs the bench, three timed inputs at the door and an open path',()=>{
  const p={x:0,z:4.5,cell:SEARCH}
  const outside={x:0,z:5.2}
  tryPick(p,21)
  assert.equal(p.cell,SEARCH)
  Object.assign(p,{x:-.8,z:2})
  tryPick(p,12)
  assert.equal(p.cell,PICK)
  tryPick(p,21)
  assert.equal(p.cell,PICK)
  Object.assign(p,{x:0,z:4.5})
  tryPick(p,1)
  assert.equal(p.cell,PICK)
  for(const tick of [21,51,76]){
    assert.equal(walkable(movementMap(p),outside),false)
    tryPick(p,tick)
  }
  assert.equal(p.cell,OPEN)
  assert.equal(walkable(movementMap(p),outside),true)
  assert.equal(walkable(movementMap(p),{...outside,x:1}),false)
})

test('the cell exit faces the open aisle between the first loom and the corner pillar',()=>{
  for(const seed of [0,7,94]){
    const world=buildWorld(seed)
    for(const x of [-.42,0,.42]){
      const exit=hallExit({x})
      assert.equal(exit.yaw,-Math.PI/2)
      assert.ok(Math.abs(exit.z-hallDoor.z)<hallDoor.halfWidth)
      for(let step=0;step<=5;step+=.1)
        assert.ok(walkable(world,{x:exit.x-step,z:exit.z},.37))
    }
  }
})
