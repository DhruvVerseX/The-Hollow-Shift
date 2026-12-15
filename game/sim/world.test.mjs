import test from 'node:test'
import assert from 'node:assert/strict'
import {randomInt} from 'node:crypto'
import {buildWorld,routes,operate,tickDoors,roomAt,LOCKED,JAMMED,OPEN,CLOSED,slideTicks} from './world.mjs'
import {navigator,walkable,clear,distance} from './navigation.mjs'
import {listen,noise} from './noise.mjs'
import {resolveRun,listener} from './listener.mjs'
import {clockSettings,punchIn} from './punch-in.mjs'
import {createNight} from './night.mjs'
import {validate,placeItems,interact,nextTarget} from './objectives.mjs'
import {sees} from './brain.mjs'

test('100 seeds reproduce the same chunks and navigable path to the locked threshold',()=>{
  const variations=new Set()
  for(let i=0;i<100;i++){
    const seed=randomInt(0x100000000),w=buildWorld(seed)
    assert.deepEqual(w,buildWorld(seed))
    assert.ok(validate(w,placeItems(w)),String(seed))
    assert.deepEqual(placeItems(w),placeItems(buildWorld(seed)))
    variations.add(w.rooms.map(r=>r.id).join())
    const nav=navigator(w.navMap,.37)
    for(const p of w.spawns)assert.ok(walkable(w,p,.37))
    for(const r of w.rooms.filter(r=>!r.locked))for(const [x,z] of [...r.nav,...r.patrol]){
      assert.ok(nav(w.spawns[0],{x:r.x+x,z:r.z+z}).length,'seed '+seed+' '+r.id)
    }
    const d=w.doors.find(d=>d.requires==='power')
    assert.equal(operate(w,d,'test'),undefined)
    assert.equal(d.value,LOCKED)
    assert.ok(nav(w.spawns[0],{...d,z:d.z-1}).length)
    assert.equal(nav(w.spawns[0],{...d,z:d.z+1}).length,0)
  }
  assert.ok(variations.size>1)
})
test('door blocks movement, sight and distant noise, but its own strikes reach Greta',()=>{
  const w=buildWorld(9),d=w.doors[1],a={x:d.x,z:-4,yaw:0,config:punchIn}
  const b={x:d.x,z:4,light:true},g={...a,config:listener}
  assert.ok(!sees(a,b,w)&&!walkable(w,d))
  const clank=noise('clank',b,'P')
  assert.ok(!listen(g,[clank],w))
  const strike=operate(w,d,'P')
  assert.equal(listen(g,[strike],w),strike)
  assert.ok(sees(a,b,w)&&walkable(w,d)&&listen(g,[clank],w))
  assert.equal(operate(w,d,'P',[d]),undefined)
  assert.equal(d.value,OPEN)
  assert.equal(listen(g,[operate(w,d,'P')],w).kind,'close')
  assert.equal(d.value,CLOSED)
  const jam=w.doors[2]
  assert.equal(jam.value,JAMMED)
  assert.ok(operate(w,jam,'P').radius>strike.radius)
  for(let i=1;i<slideTicks;i++){tickDoors(w);assert.ok(!walkable(w,jam))}
  tickDoors(w);assert.equal(jam.value,OPEN)
})
test('both ghosts visit every unlocked chunk without crossing a solid door, even after replanning',()=>{
  const seen=new Set()
  for(let seed=0;seed<100000&&seen.size<6;seed+=103){
    const w=buildWorld(seed),key=w.rooms.map(r=>r.id).join()
    if(seen.has(key))continue
    seen.add(key)
    const night=createNight(w,routes(w,resolveRun()),clockSettings)
    const ghosts=night.state.ghosts,visited=ghosts.map(()=>new Set())
    assert.equal(new Set([...ghosts,...w.spawns].map(g=>roomAt(w,g).id)).size,3)
    let sounds=[],reclosed=false
    // Allow two clock cycles for Greta to finish the longer loop after investigations.
    for(let i=0;i<12000;i++){
      tickDoors(w)
      if(i===15)operate(w,w.doors[1],'A')
      if(i===103){operate(w,w.doors[1],'B',ghosts);reclosed=w.doors[1].value===CLOSED}
      const before=ghosts.map(g=>({x:g.x,z:g.z}))
      const events=night.step({players:[],sounds})
      sounds=events.filter(e=>e.type==='noise')
      for(const [j,g] of ghosts.entries())if(g.active){
        visited[j].add(roomAt(w,g).id)
        if(distance(g,before[j])<1)assert.ok(clear(w,before[j],g,.3199),key+' tick '+i)
      }
      if(ghosts.every(g=>g.active))assert.ok(distance(...ghosts)>=.75)
      if(visited.every(v=>v.size===7))break
    }
    assert.ok(reclosed)
    for(const v of visited)assert.deepEqual([...v].sort(),['boiler','break','dock','dye','hall','offices','yard'],key)
  }
  assert.equal(seen.size,6)
})

import {difficulties} from './balance.mjs'
test('each profile places the required number of reachable fuses',()=>{
  for(const tuning of Object.values(difficulties))for(let seed=0;seed<12;seed++){
    const w=buildWorld(seed,tuning),items=placeItems(w)
    assert.equal(items.filter(i=>i.kind==='fuse').length,tuning.fuses)
    assert.ok(validate(w,items))
  }
})
test('opposing ghosts pass a player in a jammed shutter without stacking',()=>{
  for(const x of [0,.3,-.3]){
    const map=buildWorld(1994),d=map.doors.find(d=>d.value===JAMMED)
    const configs=[1,-1].map(dir=>{
      const at=n=>({x:d.x+x,z:d.z+dir*n})
      return {...listener,id:String(dir),movement:{route:[at(-2)]},
        decide(g,w,h){h.move(at(2),1.4);return true}}
    })
    const sim=createNight(map,configs,clockSettings)
    const [a,b]=sim.state.ghosts
    for(let i=0;i<190;i++){
      tickDoors(map)
      sim.step({players:[{id:'A',x:d.x,z:d.z+(d.value===OPEN?0:-.6)}]})
      assert.ok(distance(a,b)>=.75)
      if(d.value===OPEN)assert.equal(operate(map,d,'A',[a,b,d]),undefined)
    }
    assert.ok(a.z>d.z+1&&b.z<d.z-1)
  }
})

test('search and pickup follow the crosshair and a miss never drops a held item',()=>{
  const w=buildWorld(1994),items=placeItems(w),p=nextTarget(w,items,[],0)
  const use=()=>interact(w,p,items,w.can,'A',0,0)
  assert.equal(use().act,'search')
  const fuse=use().item
  fuse.storage=2
  assert.equal(use().act,'pickup')
  p.pitch=-.7
  assert.equal(use(),undefined)
  fuse.holder='A'
  assert.equal(use(),undefined)
})

test('opening patrol is visible from spawn and respects the grace period',()=>{
  const w=buildWorld(1994),roster=routes(w,[listener],true)
  roster[0].vision={...listener.vision,angle:95,range:7.5}
  roster[0].movement.walk=1.12
  const night=createNight(w,roster,w.tuning)
  const g=night.state.ghosts[0],p={...w.spawns[0],id:'A',light:true}
  assert.equal(roomAt(w,g).id,'hall')
  assert.ok(clear(w,p,g))
  const step=()=>night.step({players:[p],signals:{single:true}})
  for(let n=0;n<170;n++)step()
  assert.ok(distance(g,p)>4&&distance(g,p)<5)
  assert.ok(Array.from({length:80},step).flat().some(e=>e.type==='caught'))
})
