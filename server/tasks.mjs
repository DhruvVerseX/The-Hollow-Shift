import {Item} from './schema.mjs'
import {distance,forward,walkable,clear} from '../game/sim/navigation.mjs'
import {settings,interact,lights,inventory} from '../game/sim/objectives.mjs'
import {noise,handleCan} from '../game/sim/noise.mjs'
import {unlock,operate,OPEN,roomAt} from '../game/sim/world.mjs'
import {HZ} from '../game/sim/fixed.mjs'

export function drain(p,track,seconds){
  const capacity=Math.max(600,seconds)*HZ
  track.charge??=capacity
  if(p.light&&track.charge>0)track.charge--
  p.battery=Math.ceil(100*track.charge/capacity)
  if(!p.battery)p.light=false
}
export function cancel(p){
  p.work='';p.progress=0
}
export function spill(room,p,id,sounds){
  cancel(p)
  if(room.can.holder===id)sounds.push(handleCan(room.can,p,id,'drop',room.world))
  for(const item of room.state.items.values())if(item.holder===id){
    Object.assign(item,{holder:'',x:p.x,z:p.z})
    sounds.push(noise('drop',p,id))
  }
}
export function takeBook(room,id){
  const s=room.state,items=[...s.items.values()]
  if(s.items.has('ledger')||items.filter(i=>i.holder===id).length+Number(room.can.holder===id)>=2)return
  s.items.set('ledger',Object.assign(new Item(),room.world.ledger,{kind:'ledger',id:'ledger',holder:id}))
  s.carrier=id
  room.record?.('ledger_taken',{player:s.players.get(id).slot+1})
}
export function finish(room,ending){
  const s=room.state
  s.phase='ended';s.ending=ending
  room.record?.('ending',{ending})
  if(ending==='burn'){
    s.items.delete('ledger');s.carrier='';s.stage=0;s.dark=255
  }
}
export function checkExit(room){
  const s=room.state,holder=s.items.get('ledger')?.holder
  const gate=room.world.gate
  if(gate&&gate.value!==OPEN)return
  for(const [id,p] of s.players){
    if(!p.connected||p.out)continue
    const atExit=gate?Math.abs(p.x-gate.x)<=2.1&&p.z<=gate.z+.35:distance(p,room.world.exit)<=1.6
    if(!atExit)continue
    if(!holder||id===holder)return finish(room,holder?'take':'leave')
  }
}
export function task(room,p,id,b,input,sounds){
  const {state:s,world,can}=room
  // Audible interactions that do not generate an AI investigation.
  const foley=kind=>room.broadcast?.('event',{type:'foley',kind,source:id,x:p.x,z:p.z})
  const items=[...s.items.values()]
  const bag=inventory(items,can,id)
  const action=input.item==='drop'?{act:'drop',item:bag[input.slot]??bag[0]}:input.swap?{act:'swap',item:items.find(i=>i.holder===id&&i.kind==='battery')}:
    interact(world,p,items,can,id,s.fuses,input.slot)
  const hold=input.swap?'swap':input.hold?(['burn','valve'].includes(action?.act)?action.act:'insert'):''
  if(!hold)b.done=false
  if(!hold||input.a||input.b||p.work!==hold)cancel(p)
  if(input.item==='throw'){
    cancel(p)
    const held=can.holder===id
    handleCan(can,p,id,'throw',world)
    if(held&&can.flight)foley('swap')
    return
  }
  if(!action){cancel(p);return}
  const {act,item,door}=action
  if(act===hold&&item&&!input.a&&!input.b){
    if(b.done)return
    p.work=act
    if(++p.progress===1||(['burn','valve'].includes(act)&&p.progress%HZ===0))sounds.push(noise(act,p,id))
    if(p.progress<world.tuning[act+'Ticks'])return
    cancel(p);b.done=true
    foley(act==='valve'?'clank':act==='burn'?'crackle':'switch')
    if(act==='valve'){world.dry|=item.bit;s.dry=world.dry;return}
    if(act==='burn'){room.burner=id;return}
    s.items.delete(item.id)
    if(act==='swap'){
      b.charge=undefined;p.battery=100
    }else{
      s.fuses++
      room.record?.('fuse_inserted',{player:p.slot+1,count:s.fuses})
      if(s.fuses!==world.required)return
      room.powerTick=s.tick
      unlock(world,world.doors.find(d=>d.requires==='power'))
    }
    return
  }
  cancel(p)
  if(!input.item)return
  if(act==='search'){
    item.storage=2
    sounds.push({...noise('open',item,id),sound:roomAt(world,item)?.id==='break'?'open':'drawer'})
  }else if(act==='ledger'){
    takeBook(room,id);foley('page')
  }else if(act==='furnace'){
    s.furnaceOpen=world.furnaceOpen=!world.furnaceOpen
    sounds.push(noise(world.furnaceOpen?'open':'close',world.furnace,id))
  }else if(act==='unlock'){
    if(!item){foley('locked');return}
    foley('unlock')
    unlock(world,door);s.items.delete(item.id)
  }else if(act==='door'&&s.tick>=(door.ready??0)){
    const bodies=[...s.players.values()].filter(p=>!p.out)
    bodies.push(...room.night.state.ghosts.filter(g=>g.active),...items.filter(i=>!i.holder))
    if(!can.holder)bodies.push(can)
    const event=operate(world,door,id,bodies)
    if(event){sounds.push(event);door.ready=s.tick+8}
    else foley('locked')
  }else if(act==='pickup'||act==='drop'){
    // A second drop can arrive after the last item has already left the bag.
    if(!item)return
    if(item.kind==='can'){
      const event=handleCan(can,p,id,act,world)
      if(event)sounds.push(event)
    }else{
      if(act==='pickup'){
        item.storage=0
        item.holder=id
        if(item.kind==='ledger')room.record?.('ledger_taken',{player:p.slot+1})
      }
      else{
        const spot=forward(p,p.yaw,.82)
        const landing=walkable(world,spot,.14)&&clear(world,p,spot,.14)?spot:p
        Object.assign(item,{holder:'',x:landing.x,z:landing.z})
      }
      const event=noise(act,act==='pickup'?item:p,id)
      if(item.kind==='ledger')event.sound='page'
      else if(act==='pickup'&&item.kind!=='key')event.sound='swap'
      sounds.push(event)
    }
  }
}
export function powerStage(s,start,required=settings.fuses){
  return s.fuses===required?Math.min(lights.length,1+Math.floor((s.tick-start)/HZ)):0
}
