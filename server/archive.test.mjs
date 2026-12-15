import test from 'node:test'
import assert from 'node:assert/strict'
import {placeArchive,collect,archive} from '../game/sim/archive.mjs'
import {buildWorld,wetAt,routes} from '../game/sim/world.mjs'
import {absent,joins,disguise,identify} from '../game/sim/absent.mjs'
import {walkable} from '../game/sim/navigation.mjs'
import {createNight} from '../game/sim/night.mjs'
import {normal} from '../game/sim/balance.mjs'
import {Client} from 'colyseus.js'
import {serve} from './index.mjs'
import {setTimeout as wait} from 'node:timers/promises'

test('four dry discoveries across 100 seeds, no early spoilers and six nights of files',()=>{
  for(let seed=0;seed<100;seed++){
    const w=buildWorld(seed),pages=placeArchive(w)
    assert.deepEqual(pages,placeArchive(buildWorld(seed)))
    assert.equal(pages.length,4)
    for(const p of pages)assert.ok(!wetAt(w,p)&&walkable(w.navMap,p,.37))
  }
  let ids=[]
  for(let night=1;night<=6;night++){
    ids=collect(JSON.parse(JSON.stringify(ids)),15,night)
    assert.equal(ids.length,night*4)
    assert.ok(ids.every(id=>archive[id].night<=night))
  }
  assert.equal(archive.filter(i=>i.tape).length,6)
})
test('rare fifth crew member freezes under observation, confirms on tape and needs prolonged distraction',()=>{
  const n=Array.from({length:10000},(_,i)=>joins(i)).filter(Boolean).length
  assert.ok(n>2450&&n<2550)
  assert.ok(!disguise.blink&&!disguise.flinch&&disguise.shadowAngle)
  const w=buildWorld(5),night=createNight(w,routes(w,[absent]),normal),g=night.state.ghosts[0]
  const p={x:g.x,z:g.z-1.5,yaw:0,id:'a',recorder:true}
  const track={}
  const step=()=>night.step({players:[p]})
  for(let i=0;i<130;i++){assert.equal(step().length,0);identify(p,track,g,w)}
  assert.ok(p.impostor&&g.travel===0)
  p.yaw=Math.PI
  for(let i=0;i<110;i++)assert.equal(step().length,0)
  assert.ok(g.travel>0)
  assert.ok(Array.from({length:20},step).flat().some(e=>e.type==='caught'))
})
test('two clients see identical finds and fifth actor, distant read denied',async t=>{
  const {server,port}=await serve(0,'127.0.0.1',{ghosts:['absent'],seed:9})
  const connect=()=>new Client('ws://127.0.0.1:'+port)
  const a=await connect().create('mill'),b=await connect().joinById(a.roomId)
  t.after(async()=>{await Promise.all([a.leave(),b.leave()]);await server.gracefullyShutdown(false)})
  for(const c of [a,b])c.onMessage('event',()=>{})
  a.send('start')
  for(let i=0;i<80&&b.state.phase!=='running';i++)await wait(50)
  assert.ok(b.state.ghosts.has('absent'))
  a.send('pause',true);b.send('tool','read');await wait(120);assert.equal(a.state.pages,0)
  for(let i=1;i<=14;i++){b.send('input',[1,i,0,1,0,0,0,1,0]);await wait(54)}
  b.send('tool','read');await wait(220)
  assert.equal(a.state.pages,1);assert.equal(b.state.pages,1)
})
