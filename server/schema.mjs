import {Schema,MapSchema,defineTypes} from '@colyseus/schema'

export class Player extends Schema {
  constructor(slot){
    super()
    Object.assign(this,{slot,x:0,z:0,yaw:0,pitch:0,crouched:false,light:true,out:false,connected:true,ack:0,sprinting:false,stamina:100,exhausted:false})
  }
}
const pose={x:'float32',z:'float32',yaw:'float32'}
defineTypes(Player,{...pose,slot:'uint8',pitch:'float32',crouched:'boolean',light:'boolean',
  sprinting:'boolean',stamina:'float32',exhausted:'boolean',connected:'boolean',out:'boolean',ack:'uint32'})

export class Ghost extends Schema {}
defineTypes(Ghost,{...pose,state:'string',heard:'boolean',seen:'boolean',alert:'uint8',target:'string',travel:'float32'})
class Can extends Schema {}
defineTypes(Can,{x:'float32',z:'float32',y:'float32',holder:'string',airborne:'boolean'})
export class ShiftState extends Schema {
  constructor(){
    super()
    Object.assign(this,{seed:0,doors:new MapSchema(),players:new MapSchema(),ghosts:new MapSchema(),can:new Can(),host:'',phase:'lobby',round:0,tick:0,seconds:79200})
  }
}
defineTypes(ShiftState,{seed:'uint32',doors:{map:'uint8'},players:{map:Player},ghosts:{map:Ghost},can:Can,host:'string',phase:'string',
  round:'uint32',tick:'uint32',seconds:'uint32'})
