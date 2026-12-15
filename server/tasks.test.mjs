import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from 'colyseus.js'
import {setTimeout as wait} from 'node:timers/promises'
import {serve} from './index.mjs'
import {buildWorld,unlock,LOCKED,CLOSED} from '../game/sim/world.mjs'
import {inventory,settings,validate,placeItems} from '../game/sim/objectives.mjs'
import {listen,newCan} from '../game/sim/noise.mjs'
import {listener} from '../game/sim/listener.mjs'
import {rangeFor} from '../game/sim/brain.mjs'
import {punchIn} from '../game/sim/punch-in.mjs'
import {task,spill,drain,takeBook} from './tasks.mjs'

function setup(kind){
  const world=buildWorld(1994)
  const p={...world.panel,x:world.panel.x-1,yaw:Math.PI/2,progress:0,work:'',light:true}
  const item={id:'I',kind,holder:'A'}
  const room={world,can:newCan(),state:{items:new Map([['I',item]]),fuses:0}}
  const sounds=[],track={}
  const act=input=>task(room,p,'A',track,input,sounds)
  return {act,world,p,room,item,sounds,track}
}
test('insertion requires continuous hold and reach, Greta hears work and a captured carrier drops the fuse',()=>{
  const {act,p,item,world,room,sounds}=setup('fuse')
  for(let i=0;i<59;i++)act({hold:true})
  assert.equal(p.progress,59)
  act({})
  assert.equal(p.progress,0)
  assert.equal(room.state.fuses,0)
  act({hold:true});p.yaw=-1;act({hold:true})
  assert.equal(p.progress,0)
  assert.equal(item.holder,'A')
  spill(room,p,'A',sounds)
  assert.equal(item.holder,'')
  assert.equal(item.x,p.x)
  const g={...p,x:p.x-1,config:listener}
  for(const type of ['insert','drop'])assert.equal(listen(g,sounds.filter(e=>e.kind===type),world).kind,type)
})
test('a caught carrier spills one book for the survivor, including after repeated pickup attempts',()=>{
  const {room,p,world,sounds}=setup('battery')
  Object.assign(p,world.spawns[0])
  takeBook(room,'A');takeBook(room,'B')
  const book=room.state.items.get('ledger')
  assert.equal(book.holder,'A')
  spill(room,p,'A',sounds)
  assert.equal(book.holder,'')
  assert.equal(book.x,p.x);assert.equal(book.z,p.z)
  assert.ok(sounds.every(e=>e.kind==='drop'&&e.radius===10))
  const b={...p,yaw:Math.PI/2,x:p.x-.85}
  task(room,b,'B',{}, {item:'pickup'},sounds)
  task(room,b,'B',{}, {item:'pickup'},sounds)
  assert.equal(book.holder,'B')
  assert.equal(inventory([...room.state.items.values()],room.can,'B').length,2)
})
test('drain while on, cutoff, interrupted and completed battery swap',()=>{
  const {p,act,track,room,sounds}=setup('battery')
  for(let i=0;i<12000;i++)drain(p,track,settings.batterySeconds)
  assert.ok(p.battery>20)
  p.light=false
  const level=p.battery
  for(let i=0;i<500;i++)drain(p,track,900)
  assert.equal(p.battery,level)
  p.light=true
  for(let i=0;i<6000;i++)drain(p,track,900)
  assert.equal(p.battery,0);assert.equal(p.light,false)
  for(let i=0;i<29;i++)act({swap:true})
  act({});assert.equal(p.battery,0)
  for(let i=0;i<30;i++)act({swap:true})
  assert.equal(p.battery,100);assert.equal(room.state.items.size,0)
  assert.equal(sounds.at(-1).kind,'swap')
})
test('inventory caps at two, a key unlocks quietly and light boosts Walter only',()=>{
  const {room,world,p,act,sounds,item}=setup('key')
  const door=world.doors.at(-1)
  Object.assign(p,{x:door.x,z:door.z-1,yaw:0})
  item.holder='other'
  act({item:'pickup'});assert.equal(door.value,LOCKED)
  item.holder='A';act({item:'pickup'})
  assert.equal(door.value,CLOSED);assert.equal(sounds.length,0)
  assert.equal(room.state.items.size,0)
  room.can.holder='A'
  room.state.items.set('a',{holder:'A',kind:'battery'})
  const third={kind:'fuse',holder:'',x:p.x,z:p.z+.4}
  room.state.items.set('b',third)
  act({item:'pickup'})
  assert.equal(third.holder,'')
  assert.ok(inventory([...room.state.items.values()],room.can,'A').length<=2)
  assert.ok(rangeFor(punchIn,{...p,lit:true})>rangeFor(punchIn,p))
  assert.equal(rangeFor(listener,{...p,lit:true}),rangeFor(listener,p))
  const w=buildWorld(4),items=placeItems(w)
  items[0].z=w.ledger.z
  assert.equal(validate(w,items),false)
})
async function until(check,ms=4000){
  const end=Date.now()+ms
  while(!check()){if(Date.now()>end)throw Error(String(check));await wait(20)}
}
async function pair(t,rules){
  const {server,port}=await serve(0,'127.0.0.1',{debug:true,seed:1994,...rules})
  const client=()=>new Client('ws://127.0.0.1:'+port)
  const a=await client().create('mill'),b=await client().joinById(a.roomId)
  t.after(async()=>{await Promise.all([a.leave(),b.leave()]);await server.gracefullyShutdown(false)})
  for(const c of [a,b])c.onMessage('event',()=>{})
  await until(()=>a.state.players?.size===2)
  a.send('start');await until(()=>a.state.phase==='running'&&b.state.phase==='running')
  return [a,b]
}
const me=c=>c.state.players.get(c.sessionId)
async function warp(c){
  const n=me(c).warp
  c.send('debug','next')
  await until(()=>me(c).warp>n)
}
function input(c,flags){
  c.send('input',[1,c.seq=(c.seq??0)+1,0,0,me(c).yaw,me(c).pitch,0,0,flags])
}
async function searchAndTake(c,observer){
  await warp(c);input(c,4)
  await until(()=>[...observer.state.items.values()].some(i=>i.storage===2&&!i.holder))
  input(c,4)
}
test('two clients share power, lock stages, ledger and dawn restart',async t=>{
  const [a,b]=await pair(t,{ghosts:[],restartSeconds:1})
  const events=[]
  b.onMessage('playtest',e=>events.push(e))
  b.send('logging',true)
  for(let i=1;i<=3;i++){
    await searchAndTake(a,b)
    await until(()=>[...b.state.items.values()].some(item=>item.kind==='fuse'&&item.holder===a.sessionId))
    await warp(a)
    for(let j=0;j<60;j++){input(a,16);await wait(52)}
    input(a,0)
    await until(()=>[a,b].every(c=>c.state.fuses===i))
  }
  assert.deepEqual(events.filter(e=>e.type==='fuse_inserted').map(e=>e.count),[1,2,3])
  await until(()=>b.state.doors.get('4')===CLOSED&&b.state.stage>=1)
  await searchAndTake(b,a)
  await until(()=>[...a.state.items.values()].some(i=>i.kind==='key'&&i.holder===b.sessionId))
  for(const [door,value] of [['4',1],['office',0],['office',1]]){
    await warp(b);input(b,4)
    await until(()=>a.state.doors.get(door)===value)
  }
  await warp(b);input(b,4)
  await until(()=>[a,b].every(c=>c.state.items.get('ledger')?.holder===b.sessionId))
  assert.ok(!a.state.ghosts.has('foreman'))
  assert.equal(a.state.carrier,b.sessionId)
  a.send('restart');await until(()=>a.state.round===2)
  assert.equal(a.state.fuses,0)
  for(let i=0;i<8;i++)a.send('debug','hour')
  await until(()=>a.state.phase==='dawn'&&b.state.phase==='dawn')
  await until(()=>a.state.round===3)
})
test('shared exit outcomes require the book holder at the gate if someone carries it',async t=>{
  const [a,b]=await pair(t,{ghosts:[]})
  for(const result of ['leave','take']){
    if(result==='take')b.send('debug','book')
    const c=result==='leave'?a:b
    c.send('debug','gate')
    await until(()=>me(c).warp===1)
    for(let i=1;i<=9;i++){
      c.send('input',[c.state.round,i,0,1,Math.PI,0,0,1,0])
      await wait(52)
    }
    await until(()=>a.state.ending===result&&b.state.ending===result)
    if(result==='leave'){a.send('restart');await until(()=>b.state.round===2)}
  }
})
test('a teammate draws Greta while the carrier burns the book under live Foreman pressure',async t=>{
  const [a,b]=await pair(t,{ghosts:['listener']})
  await searchAndTake(a,b)
  await until(()=>[...a.state.items.values()].some(i=>i.holder===a.sessionId))
  await warp(b)
  a.send('debug','boiler')
  await until(()=>me(a).warp===2)
  a.send('debug','book')
  await until(()=>a.state.carrier===a.sessionId)
  input(a,4)
  await until(()=>b.state.furnaceOpen)
  for(let i=0;i<24;i++){input(a,16);await wait(52)}
  input(a,0)
  await until(()=>me(a).progress===0)
  await until(()=>b.state.ghosts.has('foreman'),6000)
  const h=()=>b.state.ghosts.get('foreman')
  const travel=h().travel
  assert.equal(h().target,a.sessionId)
  await until(()=>a.state.seconds>=79274)
  input(b,1)
  await until(()=>a.state.ghosts.get('listener').target===b.sessionId)
  for(let i=0;i<165;i++){input(a,16);await wait(52)}
  await until(()=>a.state.ending==='burn'&&b.state.ending==='burn')
  assert.ok(h().travel>travel)
  assert.ok(!b.state.items.has('ledger'))
})
test('only the host can pause both ghosts, time keeps running, resume restores movement',async t=>{
  const [a,b]=await pair(t,{ghosts:['punch-in','listener']})
  b.send('pause',true)
  await wait(180);assert.equal(a.state.paused,false)
  a.send('pause',true)
  await until(()=>a.state.paused&&b.state.paused)
  const before=b.state.ghosts.toJSON(),seconds=b.state.seconds
  await wait(400)
  assert.deepEqual(b.state.ghosts.toJSON(),before)
  assert.ok(b.state.seconds>seconds)
  a.send('pause',false)
  await until(()=>!b.state.paused&&b.state.ghosts.get('listener').travel>before.listener.travel)
})
test('one player carries a fuse while Greta investigates their teammate',async t=>{
  const [a,b]=await pair(t,{ghosts:['listener']})
  await searchAndTake(a,b)
  await until(()=>[...b.state.items.values()].some(i=>i.holder===a.sessionId))
  await warp(b)
  await until(()=>b.state.seconds>=79274,7500)
  input(b,1)
  await until(()=>a.state.ghosts.get('listener').target===b.sessionId)
  assert.ok([...b.state.items.values()].some(i=>i.kind==='fuse'&&i.holder===a.sessionId))
})

test('shared difficulty and private timestamped playtest events',async t=>{
  const [a,b]=await pair(t,{difficulty:'Relaxed'})
  assert.equal(b.state.difficulty,'Relaxed')
  assert.equal([...a.state.items.values()].filter(i=>i.kind==='fuse').length,2)
  const log=[],other=[]
  a.onMessage('playtest',e=>log.push(e))
  b.onMessage('playtest',e=>other.push(e))
  a.send('logging',true)
  a.send('debug','spawn')
  await until(()=>log.some(e=>e.type==='ledger_taken'))
  await until(()=>b.state.ghosts.get('listener').target===a.sessionId)
  assert.deepEqual([...b.state.ghosts.keys()],['listener'])
  assert.deepEqual(log.map(e=>e.type),['logging_started','ledger_taken'])
  assert.ok(log.every(e=>e.players===2&&e.seed===1994&&e.elapsed>=0&&e.clock>=79200))
  assert.equal(other.length,0)
})
