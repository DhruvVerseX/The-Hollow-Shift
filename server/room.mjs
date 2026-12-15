import {DOWN,SEARCH,PICK,OPEN,nearLock,movementMap,tryPick,hallExit} from '../game/sim/cell.mjs'
import {identify} from '../game/sim/absent.mjs'
import {placeArchive,findPage} from '../game/sim/archive.mjs'
import {Room} from '@colyseus/core'
import {randomInt} from 'node:crypto'
import {ShiftState,Player,Ghost,Item} from './schema.mjs'
import {createNight} from '../game/sim/night.mjs'
import {fixedLoop,DT,HZ} from '../game/sim/fixed.mjs'
import {noise,footfall,newCan,fly} from '../game/sim/noise.mjs'
import {intercom,ping,messages,words,scan,recorder} from '../game/sim/intercom.mjs'
import {direct,nudge,pacing} from '../game/sim/director.mjs'
import {wetAt,roomAt} from '../game/sim/world.mjs'
import {resolveRun} from '../game/sim/listener.mjs'
import {difficultyName,difficulties} from '../game/sim/balance.mjs'
import {buildWorld,routes,tickDoors,operate,OPEN as DOOR_OPEN} from '../game/sim/world.mjs'
import {settings,validate,placeItems,isLit,inventory,nextTarget} from '../game/sim/objectives.mjs'
import {takeBook,checkExit,finish,task,cancel,drain,spill,powerStage} from './tasks.mjs'
import {movePlayer} from '../game/sim/move.mjs'

const stalking={...pacing,safe:18,cooldown:26}
const position=p=>({x:p.x,z:p.z})
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
export const defaults={...settings,ghosts:null,capacity:4,minimum:2,reconnectSeconds:20,teamWipeOnCatch:false,restartSeconds:5}

function decode(m,round){
  if(!Array.isArray(m)||m.length!==9||m[0]!==round||!m.every(Number.isFinite))return
  const [,seq,a,b,yaw,pitch,crouch,light,flags]=m
  if(!Number.isSafeInteger(seq)||seq<1||seq>0xffffffff||Math.abs(a)>1||Math.abs(b)>1||
    Math.abs(pitch)>1.5||Math.abs(yaw)>Math.PI+.001||!Number.isInteger(flags)||flags<0||flags>255||![crouch,light].every(v=>v===0||v===1))return
  return {seq,a,b,yaw,pitch,crouched:!!crouch,light:!!light,hold:!!(flags&16),swap:!!(flags&32),slot:flags&64?1:0,noise:flags&1,sprint:!!(flags&2),item:flags&128?'drop':flags&8?'throw':flags&4?'pickup':null}
}

export class MillRoom extends Room {
  async onCreate(options={}){
    // Rules are supplied by the server, never by the matchmaker request.
    const difficulty=difficultyName(this.constructor.rules?.difficulty??options.difficulty)
    this.rules={...defaults,...difficulties[difficulty],...this.constructor.rules}
    this.clockSettings={...difficulties[difficulty]}
    if(this.rules.solo){
      if(Number.isInteger(options.seed)&&options.seed>=0&&options.seed<=0xffffffff)this.rules.seed=options.seed
      const scale=Number(options.clock)
      if(scale>=1&&scale<=40)this.clockSettings.secondsPerSecond=scale
    }
    this.story=options.story===true
    this.roomId=code()
    this.maxClients=Math.min(4,this.rules.capacity)
    this.inputs=new Map()
    this.setState(new ShiftState())
    this.state.difficulty=difficulty
    this.onMessage('logging',(client,on)=>{
      if(typeof on!=='boolean'||client.logging===on)return
      client.logging=on
      if(on&&this.state.round)this.record('logging_started',{},client)
    })
    this.setPatchRate(1000/HZ)
    await this.setPrivate(true)
    this.onMessage('start',c=>{
      if(c.sessionId===this.state.host&&this.state.phase==='lobby'&&this.connected().length>=this.rules.minimum)this.startShift()
    })
    this.onMessage('arrived',c=>{
      if(this.state.phase==='arrival')this.arrived.add(c.sessionId)
    })
    this.onMessage('restart',c=>{
      if(this.state.phase==='running'&&this.state.players.get(c.sessionId)?.cell)return
      if(c.sessionId===this.state.host&&!['arrival','lobby'].includes(this.state.phase)&&(this.state.phase==='ended'||this.state.tick-this.startTick>=HZ))this.startShift()
    })
    this.onMessage('pause',(c,value)=>{
      if(this.state.host===c.sessionId&&typeof value==='boolean'&&this.state.phase==='running')this.state.paused=value
    })
    this.onMessage('debug',(c,key)=>{
      const id=c.sessionId,p=this.state.players.get(id)
      if(!(this.rules.solo||this.rules.debug)||!p?.connected||p.out||this.state.phase!=='running')return
      if(key==='hour')this.night.advanceHour()
      if(key==='book'||key==='spawn'){
        takeBook(this,id)
        if(key==='spawn'&&this.state.items.has('ledger'))this.force=true
        return
      }
      if(!['next','boiler','gate','dye'].includes(key))return
      const items=[...this.state.items.values()]
      const {furnace,exit}=this.world
      const dye=this.world.rooms.find(r=>r.id==='dye')
      const pose=key==='dye'?{x:dye.x,z:dye.z+.65,yaw:0,pitch:.12}:key==='boiler'?{x:furnace.x+1.2,z:furnace.z,yaw:-Math.PI/2,pitch:.1}:
        key==='gate'?{x:exit.x,z:exit.z+2.4,yaw:Math.PI,pitch:0}:nextTarget(this.world,items,inventory(items,this.can,id),this.state.fuses)
      if(!pose)return
      const track=this.inputs.get(id)
      track.queue.length=0;track.done=false
      cancel(p);Object.assign(p,pose);p.warp++
    })
    this.onMessage('tool',(c,action)=>{
      const p=this.state.players.get(c.sessionId),track=this.inputs.get(c.sessionId)
      if(!p?.connected||p.out||!track||this.state.phase!=='running')return
      if(action==='read'){
        const page=findPage(this.world,p,this.archive,this.state.pages)
        if(page)this.state.pages|=1<<page.index
        return
      }
      if(action==='recorder'){
        if(this.state.tick<(track.equipAt??0))return
        track.still=track.sample=track.flag=0
        track.equipAt=this.state.tick+5;p.recorder=!p.recorder
      }else if(Number.isInteger(action)&&action>=0&&action<messages.length&&this.state.tick>=(track.radioAt??0)){
        track.radioAt=this.state.tick+HZ
        this.deferred.push(ping(p,c.sessionId,action))
      }
    })
    this.onMessage('ping',(c,t)=>{if(Number.isFinite(t))c.send('pong',t)})
    this.onMessage('input',(c,data)=>{
      const p=this.state.players.get(c.sessionId)
      if(!p?.connected||(p.out&&p.cell<SEARCH)||this.state.phase!=='running')return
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
  record(type,data={},only){
    const s=this.state
    for(const c of this.clients)if(c.logging&&(!only||c===only)){
      c.send('playtest',{room:this.roomId,round:s.round,seed:s.seed,players:this.playerCount,
        difficulty:s.difficulty,ghosts:s.roster.split(',').filter(Boolean),elapsed:(s.tick-this.startTick)/HZ,clock:s.seconds,type,...data})
    }
  }
  connected(){
    return [...this.state.players].filter(([,p])=>p.connected)
  }
  onJoin(c,options={}){
    const {players}=this.state
    const slot=[0,1,2,3].find(i=>![...players.values()].some(p=>p.slot===i))
    if(slot===undefined||this.state.phase!=='lobby')throw new Error('Shift already started')
    const player=new Player(slot)
    const raw=typeof options?.name==='string'?options.name.slice(0,64):''
    const clean=raw.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'').trim()
    player.name=Array.from(clean).slice(0,16).join('')||'Crew 0'+(slot+1)
    players.set(c.sessionId,player)
    if(!this.state.host)this.state.host=c.sessionId
    if(this.rules.solo)this.startShift()
  }
  async onLeave(c,consented){
    const id=c.sessionId,p=this.state.players.get(id)
    if(!p)return
    if(this.can)spill(this,p,id,this.deferred)
    p.connected=false
    const old=this.inputs.get(id)
    this.inputs.delete(id)
    if(this.state.host===id)this.state.host=this.connected()[0]?.[0]??''
    if(!consented){
      try{
        await this.allowReconnection(c,this.rules.reconnectSeconds)
        p.connected=true
        this.inputs.set(id,{queue:[],lastNoise:-Infinity,charge:old?.charge})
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
    s.phase=this.story&&!s.round?'arrival':'running'
    this.arrived=new Set()
    s.round++;this.startTick=s.tick
    s.seed=this.rules.seed??randomInt(0x100000000)
    this.playerCount=this.connected().length
    this.world=buildWorld(s.seed,this.rules)
    this.archive=placeArchive(this.world);s.pages=0
    this.tapeBit=1<<this.archive.find(a=>a.tape).index
    const items=placeItems(this.world)
    if(!validate(this.world,items))throw Error('Unreachable objectives for seed '+s.seed)
    s.items.clear()
    for(const item of items)s.items.set(item.id,Object.assign(new Item(),item))
    s.ghosts.clear()
    const ids=this.rules.ghosts??['listener']
    s.roster=ids.join(',')
    this.replay=ids.includes('echo')?intercom(this.world):null
    s.dry=s.tension=0
    this.director={safe:0,chase:0,cooldown:0,tension:0}
    const first=randomInt(words.length)
    s.ending='';s.dark=0;s.furnaceOpen=false;this.burner=null;this.force=false
    s.paused=false;s.fuses=s.stage=0;s.carrier=''
    s.dawn=(this.rules.dawnHour+(this.rules.dawnHour<=this.clockSettings.startHour?24:0))*3600
    const roster=routes(this.world,resolveRun(ids.filter(id=>id!=='echo')),!this.rules.ghosts)
    if(!this.rules.ghosts){
      const greta=roster[0]
      greta.vision={...greta.vision,angle:95,range:7.5}
      greta.movement.walk=1.12
    }
    this.night=createNight(this.world,roster,this.clockSettings)
    this.can={...newCan(),...this.world.can};this.deferred=[]
    for(const g of this.night.state.ghosts)if(!s.ghosts.has(g.config.id))s.ghosts.set(g.config.id,new Ghost())
    for(const [id,p] of s.players){
      Object.assign(p,{impostor:false,code:words[(first+p.slot)%words.length],recorder:false,static:false,signal:0,...this.world.spawns[p.slot],yaw:.015,pitch:-.022,
        cell:0,warp:0,progress:0,work:'',battery:100,crouched:false,light:true,out:false,ack:0,stamina:100,exhausted:false,sprinting:false})
      this.inputs.set(id,{queue:[],lastNoise:-Infinity})
    }
    this.syncGhost()
    this.record('start')
  }
  syncGhost(){
    const {seconds,ghosts}=this.night.state
    this.state.seconds=Math.floor(seconds)
    this.state.dark=this.world.dark
    this.state.carrier=this.state.items.get('ledger')?.holder??''
    for(const d of this.world.doors)this.state.doors.set(d.id,d.value)
    const {x,z,y,holder,flight}=this.can
    Object.assign(this.state.can,{x,z,y,holder,airborne:!!flight})
    for(const g of ghosts){
      if(!this.state.ghosts.has(g.config.id))this.state.ghosts.set(g.config.id,new Ghost())
      Object.assign(this.state.ghosts.get(g.config.id),{x:g.x,z:g.z,yaw:g.yaw,state:g.state,
        alert:Math.round(g.alert),target:g.target??'',travel:g.travel,heard:g.heard,seen:g.seen})
    }
  }
  simulate(){
    const s=this.state
    if(s.phase==='lobby'||s.phase==='ended')return
    s.tick++
    const connected=this.connected()
    if(s.phase==='arrival'){
      if(connected.length&&(connected.every(([id])=>this.arrived.has(id))||s.tick-this.startTick>=HZ*40)){
        s.phase='running';this.startTick=s.tick
      }
      return
    }
    if(s.phase==='over'||s.phase==='dawn'){
      if(connected.length&&s.tick>=this.resetAt)this.startShift()
      return
    }
    if(this.night.state.seconds+DT*this.clockSettings.secondsPerSecond>=s.dawn){
      s.seconds=s.dawn;s.phase='dawn';this.record('ending',{ending:'dawn'});this.resetAt=s.tick+HZ*this.rules.restartSeconds
      return
    }
    const players=[],sounds=this.deferred.splice(0)
    tickDoors(this.world)
    const impact=fly(this.can,this.world)
    if(impact)sounds.push(impact)
    for(const [id,p] of connected){
      if(s.phase!=='running')break
      const b=this.inputs.get(id),input=b.queue.shift()
      if(p.cell){
        if(p.cell===DOWN&&s.tick>=b.wake){
          Object.assign(p,{cell:SEARCH,x:0,z:.62,yaw:0,pitch:.14,light:false,crouched:false})
          p.warp++
        }else if(p.cell>=SEARCH&&input){
          const travel=movePlayer(p,input,DT,movementMap(p))
          const step=footfall(b,p,travel,id)
          const privateCue=kind=>this.clients.find(c=>c.sessionId===id)?.send('event',{type:'cell',kind})
          if(step)privateCue(step.kind)
          p.ack=input.seq
          if(input.item==='pickup'&&s.tick>=(b.pickAt??0)){
            const before=p.cell
            tryPick(p,s.tick)
            if(p.cell!==before){
              privateCue(p.cell===PICK?'pickup':p.cell===OPEN?'open':'unlock')
              if(p.cell===OPEN)privateCue('insert')
            }else if(nearLock(p)&&p.cell!==OPEN)privateCue('locked')
            b.pickAt=s.tick+5
          }
          if(p.cell===OPEN&&p.z>5.17){
            const door=this.world.doors.find(d=>d.id==='cell')
            if(door.value!==DOOR_OPEN){
              const event=operate(this.world,door,id)
              if(event)sounds.push(event)
              if(door.value!==DOOR_OPEN)continue
            }
            Object.assign(p,hallExit(p),{out:false,cell:0,pitch:0,crouched:false,light:p.battery>0})
            p.warp++
            b.queue.length=0;b.safeUntil=s.tick+HZ*6
            this.record('escaped_cell',{player:p.slot+1})
          }
        }
        continue
      }
      if(p.out)continue
      b.moving=false
      // Never integrate more than one sample per player per server tick.
      if(input){
        const travel=movePlayer(p,input,DT,this.world);p.ack=input.seq
        if(!(s.pages&this.tapeBit)&&roomAt(this.world,p)?.id==='break')s.pages|=this.tapeBit
        const step=footfall(b,p,travel,id)
        b.moving=travel>.0001
        if(step)sounds.push(wetAt(this.world,p)?noise('splash',p,id):step)
        b.last=s.tick
        if(input.item||input.hold||input.swap||p.work||b.done)task(this,p,id,b,input,sounds)
        if(input.noise&&s.tick-b.lastNoise>=6){
          b.lastNoise=s.tick
          sounds.push(noise('clank',p,id))
        }
      }else{
        if(p.work&&s.tick-b.last>3)cancel(p)
        p.sprinting=false
        if(p.stamina<100){
          p.stamina=Math.min(100,p.stamina+14*DT)
          if(p.stamina>=25)p.exhausted=false
        }
      }
      if(p.recorder&&!b.moving&&!((b.still??0)%(recorder.hissEvery*HZ)))sounds.push(noise('hiss',p,id))
      drain(p,b,this.rules.batterySeconds)
      if(s.tick<(b.safeUntil??0))continue
      players.push({id,lit:isLit(this.world,p,s.stage),x:p.x,z:p.z,yaw:p.yaw,crouched:p.crouched,light:p.light})
    }
    const cues=!s.paused&&this.replay?this.replay(sounds):[]
    for(const event of [...sounds,...cues])this.broadcast('event',event)
    s.stage=powerStage(s,this.powerTick,this.world.required)
    const waiting=!s.ghosts.has('foreman')
    const book=s.items.get('ledger')
    const ledger=book&&{kind:'ledger',holder:book.holder,...position(book.holder?s.players.get(book.holder):book)}
    const bodies=[...players,...this.night.state.ghosts.filter(g=>g.active),...[...s.items.values()].filter(i=>!i.holder),this.can]
    const events=this.night.step({players,sounds,ledger,paused:s.paused,signals:{single:!this.rules.ghosts,force:this.force,dawn:s.dawn,bodies}})
    this.force=false
    this.syncGhost()
    const extra=this.night.state.ghosts.find(g=>g.config.id==='absent')
    for(const [id,p] of connected)if(!p.out){
      const track=this.inputs.get(id)
      scan(p,track,[...sounds,...events,...cues],this.world)
      identify(p,track,extra,this.world)
    }
    if(!s.paused&&players.length){
      const result=direct(this.director,this.night.state.ghosts.some(g=>g.active&&g.state==='Hunt'),this.rules.ghosts?undefined:stalking)
      s.tension=Math.round(this.director.tension)
      const p=players.reduce((a,b)=>s.players.get(a.id).battery<s.players.get(b.id).battery?a:b)
      if(result==='rattle'&&!nudge(this.world,this.night.state.ghosts,p))this.broadcast('event',{type:'rattle',x:p.x+2,z:p.z-3})
      if(result==='battery'&&!s.items.has('reserve')){
        s.items.set('reserve',Object.assign(new Item(),position(p),{id:'reserve',kind:'battery',holder:''}))
        this.broadcast('event',{type:'reserve',...position(p)})
      }
    }
    if(waiting&&s.ghosts.has('foreman'))this.record('foreman_spawn')
    if(s.seconds>=s.dawn){
      s.seconds=s.dawn;s.phase='dawn';this.record('ending',{ending:'dawn'});this.resetAt=s.tick+HZ*this.rules.restartSeconds
      return
    }
    for(const e of events){
      if(e.type==='noise')this.deferred.push(e)
      else if(e.type==='caught'){
        const victim=s.players.get(e.playerId)
        if(victim&&!victim.out){
          this.record('capture',{player:victim.slot+1,cause:e.id})
          victim.out=true;victim.sprinting=false
          spill(this,victim,e.playerId,this.deferred)
          if(!this.rules.ghosts&&!this.rules.teamWipeOnCatch){
            victim.cell=DOWN
            const track=this.inputs.get(e.playerId)
            track.queue.length=0;track.done=false;track.wake=s.tick+HZ*3
          }
        }
        this.broadcast('event',e)
        if(this.rules.teamWipeOnCatch)for(const p of s.players.values())p.out=true
      }else this.broadcast('event',e)
    }
    if(book)s.carrier=book.holder
    if(this.burner){
      if(s.carrier===this.burner&&!s.players.get(this.burner)?.out)finish(this,'burn')
      this.burner=null
      if(s.phase==='ended')return
    }
    checkExit(this)
    if(connected.length&&connected.every(([,p])=>p.out&&!p.cell)){
      s.phase='over'
      this.record('ending',{ending:'wipe'})
      this.resetAt=s.tick+HZ*this.rules.restartSeconds
    }
  }
}
