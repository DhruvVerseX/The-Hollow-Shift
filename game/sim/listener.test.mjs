import test from 'node:test'
import assert from 'node:assert/strict'
import {listener,resolveRun} from './listener.mjs'
import {clockSettings,punchIn} from './punch-in.mjs'
import {createNight} from './night.mjs'
import {hallMap} from './layout.mjs'
import {distance,walkable} from './navigation.mjs'
import {movePlayer} from './move.mjs'
import {noise,footfall,handleCan,newCan,fly,listen,radii} from './noise.mjs'

const map={bounds:[-32,32,-32,32],blocks:[]}
const config={...listener,investigationGrace:0,graceSeconds:0,movement:{...listener.movement,route:[{x:0,z:0},{x:0,z:10}]}}
const player={id:'one',x:0,z:2,light:true,yaw:0,pitch:0}
const setup=()=>createNight(map,[config],clockSettings)
const input=(p,kind)=>({players:[p],sounds:kind?[noise(kind,p,p.id)]:[]})
test('hearing filters distance, loudness, obstruction and sound types',()=>{
  const g={config,x:0,z:0}
  const sample=(kind,z)=>listen(g,[noise(kind,{x:0,z},'A')],map)
  assert.ok(sample('step',4));assert.equal(sample('step',6),undefined)
  assert.ok(sample('clank',20));assert.equal(sample('clank',23),undefined)
  assert.ok(!listen(g,[{x:0,z:1,kind:'rain',radius:20}],map))
  assert.ok(!listen(g,[noise('open',{x:0,z:14},'B')],{blocks:[[-1,1,4,5,3]]}))
  for(const type of Object.keys(radii))assert.ok(!listen({...g,config:punchIn},[noise(type,player,'A')],map))
})
test('no sight-only investigation, grace suppresses noise, dark crouch escapes Hunt',()=>{
  const sim=setup(),g=sim.state.ghosts[0]
  for(let i=0;i<20;i++)sim.step(input(player))
  assert.equal(g.state,'Patrol')
  for(let i=0;i<15;i++)sim.step(input(player,i%5===0?'sprint':null))
  assert.equal(g.state,'Hunt')
  const hidden={...player,z:g.z+.25,crouched:true,light:false}
  for(let i=0;i<45;i++)assert.ok(!sim.step(input(hidden)).some(e=>e.type==='caught'))
  assert.equal(g.seen,false);assert.notEqual(g.state,'Hunt')
  const grace=createNight(hallMap,[listener],clockSettings)
  for(let i=0;i<119;i++)grace.step(input(player,'clank'))
  assert.equal(grace.state.ghosts[0].state,'Patrol')
  grace.step(input(player,'clank'))
  assert.equal(grace.state.ghosts[0].state,'Suspicious')
})
test('nearest simultaneous sound wins, throw redirects pursuit to the actual impact',()=>{
  const sim=setup(),g=sim.state.ghosts[0]
  const far={...player,id:'two',z:7}
  sim.step({players:[far,player],sounds:[noise('sprint',far,far.id),noise('step',player,player.id)]})
  assert.equal(g.target,player.id)
  const can={...newCan(),x:player.x,z:player.z}
  assert.equal(handleCan(can,player,player.id,'pickup',map).kind,'pickup')
  handleCan(can,player,player.id,'throw',map)
  let event
  for(let i=0;i<40&&!event;i++)event=fly(can,map)
  assert.ok(event.z>9&&event.source==='one')
  sim.step({players:[player,far],sounds:[event]})
  assert.equal(g.target,'decoy')
  assert.equal(g.last.z,can.z)
  for(let i=0;i<100;i++)sim.step(input(player))
  assert.ok(g.z>8)
})
test('a wall arrests a throw and unreachable investigation goals are abandoned',()=>{
  const can={...newCan(),holder:player.id}
  const blocked={...map,blocks:[[-32,32,5,6,4]]}
  handleCan(can,player,player.id,'throw',blocked)
  for(let i=0;i<40;i++)fly(can,blocked)
  assert.ok(can.z<5&&can.z>4&&walkable(blocked,can))
  const sim=createNight(blocked,[config],clockSettings)
  sim.step(input({...player,z:8},'clank'))
  assert.equal(sim.state.ghosts[0].state,'Cooldown')
})
test('stamina limits sprint, walking and crouching emit different radii',()=>{
  const p={...player,x:-2,z:1},tracker={},kinds=new Set()
  const step=(sprint,crouched=false)=>{
    const d=movePlayer(p,{a:0,b:1,yaw:0,pitch:0,sprint,crouched,light:false})
    const event=footfall(tracker,p,d,'A')
    if(event)kinds.add(event.kind)
  }
  for(let i=0;i<80;i++)step(true)
  assert.ok(p.exhausted&&p.stamina===0)
  p.z=4
  for(let i=0;i<20;i++)step(false)
  for(let i=0;i<20;i++)step(false,true)
  assert.deepEqual([...kinds],['sprint','step','crouch'])
  assert.ok(!p.exhausted)
})
test('two ghosts and two players stay separate over a full hour with taps and clock resets',()=>{
  const sim=createNight(hallMap,resolveRun(),clockSettings)
  const [w,g]=sim.state.ghosts
  let taps=0,heard=false
  for(let i=0;i<6000;i++){
    const a={...player,x:-5,z:6,crouched:true,light:false}
    const b={...a,id:'two',x:1,z:18}
    const events=sim.step({players:[a,b],sounds:i%53?[]:[noise('clank',i%2?a:b,i%2?a.id:b.id)]})
    taps+=events.filter(e=>e.type==='tap').length
    assert.ok(!w.heard)
    heard||=g.heard
    assert.ok(!w.active||distance(g,w)>=.75)
    assert.ok(walkable(hallMap,g))
  }
  assert.ok(taps>100&&heard)
})

test('listener patrol reaches both ends and a sustained noisy approach can be caught',()=>{
  const sim=createNight(hallMap,[listener],clockSettings)
  const g=sim.state.ghosts[0]
  let north=0,south=32
  for(let i=0;i<3000;i++){
    sim.step({players:[]})
    north=Math.max(north,g.z);south=Math.min(south,g.z)
    assert.ok(walkable(hallMap,g))
  }
  assert.ok(north>27&&south<8)
  const chase=setup(),taps=[],caught=[]
  for(let i=0;i<100;i++){
    const events=chase.step(input({...player,z:4},i%5===0?'step':null))
    for(const e of events){
      if(e.type==='tap')taps.push(e)
      if(e.type==='caught')caught.push(e)
    }
    if(caught.length)break
  }
  assert.equal(caught[0]?.playerId,player.id)
  assert.ok(taps.some(t=>t.state==='Hunt'))
})
