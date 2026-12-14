import {Room} from '@colyseus/core'
import {randomInt} from 'node:crypto'
import {ShiftState,Player,Ghost} from './schema.mjs'
import {createNight} from '../game/sim/night.mjs'
import {fixedLoop,DT,HZ} from '../game/sim/fixed.mjs'
import {noise,footfall,handleCan,newCan,fly} from '../game/sim/noise.mjs'
import {resolveRun,defaultRun} from '../game/sim/listener.mjs'
import {clockSettings} from '../game/sim/punch-in.mjs'
import {buildWorld,routes,nearbyDoor,operate,tickDoors} from '../game/sim/world.mjs'
import {movePlayer} from '../game/sim/move.mjs'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
export const defaults={ghosts:defaultRun,capacity:2,minimum:2,reconnectSeconds:20,teamWipeOnCatch:false,restartSeconds:5}

function decode(m,round){
  if(!Array.isArray(m)||m.length!==9||m[0]!==round||!m.every(Number.isFinite))return
  const [,seq,a,b,yaw,pitch,crouch,light,flags]=m
  if(!Number.isSafeInteger(seq)||seq<1||seq>0xffffffff||Math.abs(a)>1||Math.abs(b)>1||
    Math.abs(pitch)>1.5||Math.abs(yaw)>Math.PI+.001||!Number.isInteger(flags)||flags<0||flags>15||![crouch,light].every(v=>v===0||v===1))return
  return {seq,a,b,yaw,pitch,crouched:!!crouch,light:!!light,noise:flags&1,sprint:!!(flags&2),item:flags&8?'throw':flags&4?'pickup':null}
}

export class MillRoom extends Room {
  async onCreate(options={}){
    // Rules are supplied by the server, never by the matchmaker request.
    this.rules={...defaults,...this.constructor.rules}
    this.clockSettings={...clockSettings}
    if(this.rules.solo){
      if(Number.isInteger(options.seed)&&options.seed>=0&&options.seed<=0xffffffff)this.rules.seed=options.seed
      const scale=Number(options.clock)
      if(scale>=1&&scale<=40)this.clockSettings.secondsPerSecond=scale
      const selected=this.rules.ghosts.filter(id=>options.ghosts?.includes?.(id))
      if(selected.length)this.rules.ghosts=selected
    }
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
    if(this.rules.solo)this.startShift()
  }
  async onLeave(c,consented){
    const id=c.sessionId,p=this.state.players.get(id)
    if(!p)return
    if(this.can?.holder===id)this.deferred.push(handleCan(this.can,p,id,'drop',this.world))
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
    s.seed=this.rules.seed??randomInt(0x100000000)
    this.world=buildWorld(s.seed)
    this.night=createNight(this.world,routes(this.world,resolveRun(this.rules.ghosts)),this.clockSettings)
    this.can={...newCan(),...this.world.can};this.deferred=[]
    for(const g of this.night.state.ghosts)if(!s.ghosts.has(g.config.id))s.ghosts.set(g.config.id,new Ghost())
    for(const [id,p] of s.players){
      Object.assign(p,{...this.world.spawns[p.slot],yaw:.015,pitch:-.022,
        crouched:false,light:true,out:false,ack:0,stamina:100,exhausted:false,sprinting:false})
      this.inputs.set(id,{queue:[],lastNoise:-Infinity})
    }
    this.syncGhost()
  }
  syncGhost(){
    const {seconds,ghosts}=this.night.state
    this.state.seconds=Math.floor(seconds)
    for(const d of this.world.doors)this.state.doors.set(d.id,d.value)
    const {x,z,y,holder,flight}=this.can
    Object.assign(this.state.can,{x,z,y,holder,airborne:!!flight})
    for(const g of ghosts){
      Object.assign(this.state.ghosts.get(g.config.id),{x:g.x,z:g.z,yaw:g.yaw,state:g.state,
        alert:Math.round(g.alert),target:g.target??'',travel:g.travel,heard:g.heard,seen:g.seen})
    }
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
    const players=[],sounds=this.deferred.splice(0)
    tickDoors(this.world)
    const impact=fly(this.can,this.world)
    if(impact)sounds.push(impact)
    for(const [id,p] of connected){
      if(p.out)continue
      const b=this.inputs.get(id),input=b.queue.shift()
      // Never integrate more than one sample per player per server tick.
      if(input){
        const travel=movePlayer(p,input,DT,this.world);p.ack=input.seq
        const step=footfall(b,p,travel,id)
        if(step)sounds.push(step)
        if(input.item){
          const door=input.item==='pickup'&&nearbyDoor(this.world,p,this.can)
          if(door){
            if(s.tick>=(door.ready??0)){
              const bodies=[...s.players.values()].filter(p=>!p.out)
              bodies.push(...this.night.state.ghosts.filter(g=>g.active))
              if(!this.can.holder)bodies.push(this.can)
              const event=operate(this.world,door,id,bodies)
              if(event){sounds.push(event);door.ready=s.tick+8}
            }
          }else{
            const action=input.item==='pickup'&&this.can.holder===id?'drop':input.item
            const item=handleCan(this.can,p,id,action,this.world)
            if(item)sounds.push(item)
          }
        }
        if(input.noise&&s.tick-b.lastNoise>=6){
          b.lastNoise=s.tick
          sounds.push(noise('clank',p,id))
        }
      }else{
        p.sprinting=false
        if(p.stamina<100){
          p.stamina=Math.min(100,p.stamina+14*DT)
          if(p.stamina>=25)p.exhausted=false
        }
      }
      players.push({id,x:p.x,z:p.z,crouched:p.crouched,light:p.light})
    }
    for(const event of sounds)this.broadcast('event',event)
    const events=this.night.step({players,sounds})
    this.syncGhost()
    for(const e of events){
      if(e.type==='noise')this.deferred.push(e)
      else if(e.type==='caught'){
        const victim=s.players.get(e.playerId)
        if(victim){
          victim.out=true;victim.sprinting=false
          if(this.can.holder===e.playerId)this.deferred.push(handleCan(this.can,victim,e.playerId,'drop',this.world))
        }
        this.broadcast('event',e)
        if(this.rules.teamWipeOnCatch)for(const p of s.players.values())p.out=true
      }else this.broadcast('event',e)
    }
    if(connected.length&&connected.every(([,p])=>p.out)){
      s.phase='over'
      this.resetAt=s.tick+HZ*this.rules.restartSeconds
    }
  }
}
