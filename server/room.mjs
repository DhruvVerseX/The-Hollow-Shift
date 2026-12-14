import {Room} from '@colyseus/core'
import {randomInt} from 'node:crypto'
import {ShiftState,Player} from './schema.mjs'
import {createNight} from '../game/sim/night.mjs'
import {fixedLoop,DT,HZ} from '../game/sim/fixed.mjs'
import {clockSettings,punchIn} from '../game/sim/punch-in.mjs'
import {hallMap,spawn} from '../game/sim/layout.mjs'
import {movePlayer} from '../game/sim/move.mjs'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
export const defaults={capacity:2,minimum:2,reconnectSeconds:20,teamWipeOnCatch:false,restartSeconds:5}

function decode(m,round){
  if(!Array.isArray(m)||m.length!==9||m[0]!==round||!m.every(Number.isFinite))return
  const [,seq,a,b,yaw,pitch,crouch,light,noise]=m
  if(!Number.isSafeInteger(seq)||seq<1||seq>0xffffffff||Math.abs(a)>1||Math.abs(b)>1||
    Math.abs(pitch)>1.5||Math.abs(yaw)>Math.PI+.001||![crouch,light,noise].every(v=>v===0||v===1))return
  return {seq,a,b,yaw,pitch,crouched:!!crouch,light:!!light,noise}
}

export class MillRoom extends Room {
  async onCreate(){
    // Rules are supplied by the server, never by the matchmaker request.
    this.rules={...defaults,...this.constructor.rules}
    this.roomId=code()
    this.maxClients=Math.min(4,this.rules.capacity)
    this.inputs=new Map()
    this.setState(new ShiftState())
    this.setPatchRate(1000/HZ)
    await this.setPrivate(true)
    this.onMessage('start',c=>{
      if(c.sessionId===this.state.host&&this.state.phase==='lobby'&&this.connected().length>=this.rules.minimum)this.startShift()
    })
    this.onMessage('restart',c=>{
      if(c.sessionId===this.state.host&&this.state.phase!=='lobby'&&this.state.tick-this.startTick>=HZ)this.startShift()
    })
    this.onMessage('ping',(c,t)=>{if(Number.isFinite(t))c.send('pong',t)})
    this.onMessage('input',(c,data)=>{
      const p=this.state.players.get(c.sessionId)
      if(!p?.connected||p.out||this.state.phase!=='running')return
      const m=decode(data,this.state.round)
      if(!m||m.seq<=p.ack||m.seq>p.ack+256)return
      const buffer=this.inputs.get(c.sessionId)
      if(m.seq<=(buffer.queue.at(-1)?.seq??0))return
      if(buffer.queue.length>=5)buffer.queue.shift()
      buffer.queue.push(m)
    })
    const advance=fixedLoop(()=>this.simulate())
    this.setSimulationInterval(ms=>advance(Math.min(.25,ms/1000)),DT*1000)
  }
  connected(){
    return [...this.state.players].filter(([,p])=>p.connected)
  }
  onJoin(c){
    const {players}=this.state
    const slot=[0,1,2,3].find(i=>![...players.values()].some(p=>p.slot===i))
    if(slot===undefined||this.state.phase!=='lobby')throw new Error('Shift already started')
    players.set(c.sessionId,new Player(slot))
    if(!this.state.host)this.state.host=c.sessionId
  }
  async onLeave(c,consented){
    const id=c.sessionId,p=this.state.players.get(id)
    if(!p)return
    p.connected=false
    this.inputs.delete(id)
    if(this.state.host===id)this.state.host=this.connected()[0]?.[0]??''
    if(!consented){
      try{
        await this.allowReconnection(c,this.rules.reconnectSeconds)
        p.connected=true
        this.inputs.set(id,{queue:[],lastNoise:-Infinity})
        if(!this.state.host)this.state.host=id
        return
      }catch{/* seat expires */}
    }
    this.state.players.delete(id)
    if(!this.state.players.size)this.disconnect()
  }
  startShift(){
    const s=this.state
    this.lock()
    s.phase='running';s.round++;this.startTick=s.tick
    this.night=createNight(hallMap,[punchIn],clockSettings)
    for(const [id,p] of s.players){
      Object.assign(p,{x:spawn.x+1.45*p.slot,z:spawn.z,yaw:.015,pitch:-.022,
        crouched:false,light:true,out:false,ack:0})
      this.inputs.set(id,{queue:[],lastNoise:-Infinity})
    }
    this.syncGhost()
  }
  syncGhost(){
    const {seconds,ghosts:[g]}=this.night.state
    this.state.seconds=Math.floor(seconds)
    Object.assign(this.state.ghost,{x:g.x,z:g.z,yaw:g.yaw,state:g.state,alert:Math.round(g.alert),
      target:g.target??'',travel:g.travel})
  }
  simulate(){
    const s=this.state
    if(s.phase==='lobby')return
    s.tick++
    const connected=this.connected()
    if(s.phase==='over'){
      if(connected.length&&s.tick>=this.resetAt)this.startShift()
      return
    }
    const players=[],sounds=[]
    for(const [id,p] of connected){
      if(p.out)continue
      const b=this.inputs.get(id),input=b.queue.shift()
      // Never integrate more than one sample per player per server tick.
      if(input){
        movePlayer(p,input);p.ack=input.seq
        if(input.noise&&s.tick-b.lastNoise>=6){
          b.lastNoise=s.tick
          const sound={type:'clank',kind:'clank',x:p.x,z:p.z}
          sounds.push(sound);this.broadcast('event',sound)
        }
      }
      players.push({id,x:p.x,z:p.z,crouched:p.crouched,light:p.light})
    }
    const events=this.night.step({players,sounds})
    this.syncGhost()
    for(const e of events){
      if(e.type==='caught'){
        const victim=s.players.get(e.playerId)
        if(victim)victim.out=true
        if(this.rules.teamWipeOnCatch)for(const p of s.players.values())p.out=true
      }else this.broadcast('event',e)
    }
    if(connected.length&&connected.every(([,p])=>p.out)){
      s.phase='over'
      this.resetAt=s.tick+HZ*this.rules.restartSeconds
    }
  }
}
