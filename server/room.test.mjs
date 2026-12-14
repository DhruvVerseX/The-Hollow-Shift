import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from 'colyseus.js'
import {setTimeout as wait} from 'node:timers/promises'
import {serve} from './index.mjs'
import {createNight} from '../game/sim/night.mjs'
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
  const {server,port}=await serve(0,'127.0.0.1',{reconnectSeconds:2,restartSeconds:1})
  const endpoint='ws://127.0.0.1:'+port
  const client=new Client(endpoint)
  const a=await client.create('mill')
  let b=await new Client(endpoint).joinById(a.roomId)
  t.after(async()=>{
    await Promise.all([a,b].filter(c=>c.connection.isOpen).map(c=>c.leave()))
    await server.gracefullyShutdown(false)
  })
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
  const x=me().x,z=other().z
  a.send('input',[1,1,999,0,0,0,0,1,0])
  b.send('input',[1,1,0,1,0,0,1,1,1])
  await until(()=>other().ack===1)
  assert.equal(me().x,x);assert.ok(other().z>z&&other().crouched)
  a.send('input',[1,1,1,0,0,0,0,1,0])
  await until(()=>me().x>x&&received.some(e=>e.type==='clank'))
  const token=b.reconnectionToken,id=b.sessionId
  await b.leave(false)
  await until(()=>!other().connected)
  const tick=a.state.tick
  await until(()=>a.state.tick>tick+2)
  b=await client.reconnect(token)
  b.onMessage('event',()=>{})
  assert.equal(b.sessionId,id)
  await until(()=>other().connected)
  b.send('input',[1,2,0,0,0,0,0,1,0])
  await until(()=>a.state.ghost.target===id,6500)
  await until(()=>other().out,11000)
  assert.equal(a.state.phase,'running')
  assert.equal(me().out,false)
  a.send('restart')
  await until(()=>b.state.round===2)
  assert.ok(!other().out&&!me().out)
  await b.leave()
  await until(()=>a.state.players.size===1)
  await until(()=>a.state.phase==='over',15500)
  await until(()=>a.state.round===3)
  assert.equal(me().out,false)
})
