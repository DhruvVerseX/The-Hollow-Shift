import test from 'node:test'
import assert from 'node:assert/strict'
import {hallMap,spawn} from './layout.mjs'
import {createGhost,sees} from './brain.mjs'
import {navigator,clear,walkable} from './navigation.mjs'
import {clockSettings,punchIn} from './punch-in.mjs'
import {createNight} from './night.mjs'
import {fixedLoop} from './fixed.mjs'

const night=(config=punchIn)=>createNight(hallMap,[config],clockSettings)
const hidden={x:0,z:30,light:false}
const lit={...spawn,light:true}
function play(sim,player,n,sounds=[]){
  const events=[]
  for(let i=0;i<n;i++)events.push(...sim.step({player,sounds}))
  return events
}
test('fixed steps at different frame rates give the same clock and decisions',()=>{
  function run(rate){
    const sim=night(),loop=fixedLoop(()=>sim.step({player:hidden}))
    for(let i=0;i<rate*40;i++)loop(1/rate)
    return sim.state
  }
  assert.deepEqual(run(30),run(144))
})
test('tells precede three appointments, bell clears contact and starts a fresh hour',()=>{
  const sim=night()
  const events=play(sim,hidden,75)
  assert.equal(events[0].type,'punch')
  assert.equal(sim.state.ghosts[0].active,false)
  const rest=play(sim,hidden,5925)
  assert.deepEqual(rest.map(e=>e.type),['appear','punch','appear','punch','appear','bell'])
  assert.deepEqual(rest.filter(e=>e.type==='appear').map(({x,z})=>[x,z]),[[-1.6,18],[1.6,3],[-1.6,22]])
  assert.equal(sim.state.ghosts[0].state,'Idle')
  assert.deepEqual(play(sim,hidden,100).map(e=>e.type),['punch','appear'])
})
test('cone, darkness, tall obstacles and low cover',()=>{
  const g=Object.assign(createGhost(punchIn),{x:0,z:4,yaw:0})
  const check=(x,z,light=true,crouched=false)=>sees(g,{x,z,light,crouched},hallMap)
  assert.ok(check(0,17));assert.ok(!check(0,17,false))
  assert.ok(!check(3,8));assert.ok(!check(0,2));assert.ok(!check(0,21))
  g.x=3.45;assert.ok(!check(3.45,9))
  g.x=5;assert.ok(!check(5,9))
  g.x=-4.5;assert.ok(check(-4.5,11.2));assert.ok(!check(-4.5,11.2,true,true))
})
test('noise never changes Walter or pulls him off route',()=>{
  const a=night(),b=night()
  play(a,hidden,1600,[{x:0,z:5,kind:'clank'}]);play(b,hidden,1600)
  assert.deepEqual(a.state,b.state)
  assert.equal(a.state.ghosts[0].alert,0)
})
test('confirmed sight leads to a single catch, with warning states',()=>{
  const sim=night(),states=new Set(),events=[]
  for(let i=0;i<300;i++){
    events.push(...sim.step({player:lit}))
    states.add(sim.state.ghosts[0].state)
  }
  assert.deepEqual([...states],['Idle','Suspicious','Search','Hunt'])
  assert.equal(events.filter(e=>e.type==='caught').length,1)
})
test('lost contact searches last known area, then cools down and rejoins patrol',()=>{
  const sim=night(),g=sim.state.ghosts[0]
  play(sim,lit,185);assert.equal(g.state,'Hunt')
  const high=g.alert
  play(sim,hidden,1);assert.equal(g.state,'Search')
  assert.ok(g.alert<high);assert.equal(g.last.z,lit.z)
  play(sim,hidden,181);assert.equal(g.state,'Cooldown')
  play(sim,hidden,75);assert.equal(g.state,'Patrol')
})
test('detours are collision free around trolley and door',()=>{
  const path=navigator(hallMap)
  for(const [start,end] of [[{x:-4,z:6},{x:-4,z:13}],[{x:0,z:22},{x:0,z:29}]]){
    const points=path(start,end)
    assert.ok(points.length>1)
    let last=start
    for(const p of points){assert.ok(walkable(hallMap,p)&&clear(hallMap,last,p,.32));last=p}
    assert.deepEqual(last,end)
  }
})
test('a config can enable filtered hearing, disable sight and require a ledger trigger',()=>{
  const cfg=structuredClone(punchIn)
  cfg.trigger={activate:'ledger',investigate:['heard'],hunt:[]}
  cfg.vision.enabled=false;cfg.hearing={radius:4,sounds:['clank']}
  const sim=night(cfg),g=sim.state.ghosts[0]
  play(sim,lit,5);assert.equal(g.active,false)
  sim.step({player:lit,ledger:true,sounds:[{kind:'step',x:g.x,z:g.z}]})
  assert.equal(g.state,'Patrol')
  sim.step({player:lit,sounds:[{kind:'clank',x:g.x,z:g.z}]})
  assert.equal(g.state,'Suspicious');assert.ok(g.alert>0)
})


test('high alert shortens suspicion and expands the sweep',()=>{
  function trial(alert){
    const sim=night(),g=sim.state.ghosts[0]
    play(sim,hidden,100)
    g.alert=alert
    let ticks=0
    do{play(sim,lit,1);ticks++}while(g.state==='Suspicious'&&ticks<40)
    assert.equal(g.state,'Search')
    g.last={x:g.x,z:g.z}
    play(sim,hidden,1)
    return {ticks,radius:Math.hypot(g.search.x-g.last.x,g.search.z-g.last.z)}
  }
  const calm=trial(0),alarmed=trial(90)
  assert.ok(alarmed.ticks<calm.ticks)
  assert.ok(alarmed.radius>calm.radius)
})

test('a crouched player can stay behind the trolley at the first appointment',()=>{
  const sim=night(),g=sim.state.ghosts[0]
  const player={x:-4.08,z:8.85,light:true,crouched:true}
  play(sim,player,100)
  assert.equal(g.state,'Patrol')
  assert.ok(sees(g,{...player,crouched:false},hallMap))
  play(sim,player,120)
  assert.equal(g.alert,0)
})

test('appointments and bell reset wait for pursuit and cooldown to finish',()=>{
  const cfg=structuredClone(punchIn)
  cfg.trigger.schedule.push({at:74,index:3})
  const sim=night(cfg),g=sim.state.ghosts[0]
  const events=play(sim,lit,182)
  assert.equal(g.state,'Hunt')
  assert.equal(events.filter(e=>e.type==='appear').length,1)
  const released=play(sim,hidden,400)
  assert.ok(released.some(e=>e.type==='appear'&&e.z===22))
  const late=structuredClone(punchIn)
  late.trigger.schedule=[{at:3580,index:0}]
  const end=night(late)
  play(end,lit,6000)
  assert.equal(end.state.ghosts[0].state,'Hunt')
})

test('grace period is real time and tunable',()=>{
  const sim=night({...punchIn,graceSeconds:12})
  play(sim,lit,239)
  assert.equal(sim.state.ghosts[0].state,'Search')
  play(sim,lit,1)
  assert.equal(sim.state.ghosts[0].state,'Hunt')
})
