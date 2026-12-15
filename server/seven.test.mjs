import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {Client} from 'colyseus.js'
import {serve} from './index.mjs'
import {buildWorld,wetAt,roomAt,routes} from '../game/sim/world.mjs'
import {choose,direct,nudge} from '../game/sim/director.mjs'
import {noise,listen,newCan} from '../game/sim/noise.mjs'
import {listener,resolveRun} from '../game/sim/listener.mjs'
import {intercom,ping,scan} from '../game/sim/intercom.mjs'
import {createNight} from '../game/sim/night.mjs'
import {normal} from '../game/sim/balance.mjs'
import {task} from './tasks.mjs'
import {movePlayer} from '../game/sim/move.mjs'

test('intercom delays and displaces copies, spoofs codes and can draw Greta',()=>{
  const w=buildWorld(1994),p={...w.spawns[0],slot:0,code:'Ash'}
  const replay=intercom(w),sounds=[noise('step',p,'a'),ping(p,'a',4)]
  replay(sounds)
  assert.equal(sounds.length,2)
  let cracks=0
  const copies=[]
  for(let i=0;i<150;i++){
    const next=[]
    cracks+=replay(next).length
    if(next.length)assert.ok(i>=50&&cracks)
    copies.push(...next)
  }
  assert.equal(copies.length,2)
  for(const c of copies){
    assert.notEqual(roomAt(w,c),roomAt(w,p))
    assert.equal(listen({...c,config:listener},[c],w),c)
  }
  assert.notEqual(copies.find(c=>c.kind==='radio').code,p.code)
})
test('recorder requires continuous stillness and flags only copies after 30 ticks',()=>{
  const w=buildWorld(1),p={...w.spawns[0],signal:0,recorder:true},t={}
  const sample=noise('step',p,'c')
  for(const copy of [false,true]){
    scan(p,t,[{...sample,copy}],w)
    assert.equal(p.signal,100)
    for(let i=0;i<29;i++)scan(p,t,[],w)
    assert.equal(p.static,false)
    scan(p,t,[],w)
    assert.equal(p.static,copy)
    scan(p,{...t,moving:true},[],w)
    assert.equal(p.static,false)
  }
})
test('Dyer stays submerged on dry ground, follows water, pauses and loses a drained target',()=>{
  const world=buildWorld(1994),sim=createNight(world,routes(world,resolveRun(['dyer'])),normal)
  const p={id:'A',...world.spawns[0]},g=sim.state.ghosts[0]
  const step=paused=>sim.step({players:[p],paused})
  for(let i=0;i<210;i++)step()
  assert.ok(!g.active)
  const zones=world.zones.filter(z=>z.valve)
  for(const z of zones){
    Object.assign(p,{x:z.left+1,z:z.start+.3})
    assert.ok(step().some(e=>e.type==='drip'))
    assert.equal(wetAt(world,g),z)
    assert.equal(g.target,p.id)
    const before=g.age
    for(let i=0;i<40;i++)step(true)
    assert.equal(g.age,before)
    for(let i=0;i<30;i++)step()
    assert.equal(g.state,'Hunt')
  }
  const zone=zones.at(-1)
  const operator={...zone.valve,z:zone.valve.z-.6,yaw:0,work:'',progress:0}
  const room={world,state:{items:new Map(),fuses:0},can:newCan()}
  const sounds=[],track={}
  for(let i=0;i<40;i++)task(room,operator,'B',track,{hold:true},sounds)
  assert.ok(sounds.some(s=>s.kind==='valve'))
  assert.equal(room.state.dry,zone.bit)
  step()
  assert.ok(!g.active&&!wetAt(world,p))
  const input={a:0,b:1,yaw:0}
  assert.ok(movePlayer({...p},input,.05,world)>movePlayer({...p},input,.05,{...world,dry:0}))
})
test('all ten combinations use the same traversable map and difficulty controls count',()=>{
  const sets=new Set()
  for(let i=0;i<100;i++){
    assert.equal(choose(i,'Relaxed').length,2)
    assert.equal(choose(i,'Hard').length,3)
    const ids=choose(i,'Normal').sort(),key=ids.join()
    if(sets.has(key))continue
    sets.add(key)
    const w=buildWorld(i),before=JSON.stringify(w.blocks)
    const n=createNight(w,routes(w,resolveRun(ids.filter(id=>id!=='echo'))),normal)
    n.step({players:[]})
    assert.equal(JSON.stringify(w.blocks),before)
  }
  assert.equal(sets.size,10)
})
test('director raises and lowers tension and grants relief',()=>{
  const map=buildWorld(1994),g={config:listener,state:'Hunt',active:true}
  assert.ok(!nudge(map,[g],map.spawns[0]))
  g.state='Patrol'
  assert.ok(nudge(map,[g],map.spawns[0]))
  assert.equal(roomAt(map,g.nudge).id,'hall')
  assert.notDeepEqual(g.nudge,map.spawns[0])
  const d={chase:0,safe:0,tension:0,cooldown:0},events=[]
  for(let i=0;i<1200;i++)events.push(direct(d,false))
  assert.ok(events.includes('rattle'))
  for(let i=0;i<1800;i++)events.push(direct(d,true))
  assert.ok(events.includes('battery'))
  const before=d.tension
  for(let i=0;i<100;i++)direct(d,false)
  assert.ok(d.tension<before)
})
test('four clients share a roster, radio, pause and delayed copy with recorder verdict',async t=>{
  const {server,port}=await serve(0,'127.0.0.1',{ghosts:['echo','dyer']})
  const crew=[],events=[]
  t.after(async()=>{await Promise.all(crew.map(c=>c.leave()));await server.gracefullyShutdown(false)})
  for(let i=0;i<4;i++){
    const c=new Client('ws://127.0.0.1:'+port)
    const room=i?await c.joinById(crew[0].roomId):await c.create('mill')
    events.push([])
    room.onMessage('event',e=>{if(e.kind==='radio')events[i].push(e)})
    crew.push(room)
  }
  const [a,b]=crew
  const until=async fn=>{for(let i=0;i<250&&!fn();i++)await wait(25);assert.ok(fn())}
  a.send('start')
  await until(()=>crew.every(c=>c.state.phase==='running'))
  assert.ok(crew.every(c=>c.state.roster==='echo,dyer'))
  assert.equal(new Set([...a.state.players.values()].map(p=>p.code)).size,4)
  b.send('tool','recorder')
  a.send('tool',4)
  await until(()=>events.every(x=>x.length===1))
  a.send('pause',true)
  await until(()=>b.state.paused)
  await wait(3400)
  assert.ok(events.every(x=>x.length===1))
  a.send('pause',false)
  await until(()=>events.every(x=>x.length===2))
  await until(()=>crew.every(c=>c.state.players.get(b.sessionId).static))
  for(const [live,fake] of events){
    assert.equal(live.code,b.state.players.get(a.sessionId).code)
    assert.notEqual(fake.code,live.code)
  }
})
