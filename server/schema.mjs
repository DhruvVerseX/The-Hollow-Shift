import {Schema,MapSchema,defineTypes} from '@colyseus/schema'

export class Player extends Schema {
  constructor(slot){
    super()
    Object.assign(this,{slot,x:0,z:0,yaw:0,pitch:0,crouched:false,light:true,out:false,connected:true,ack:0})
  }
}
const pose={x:'float32',z:'float32',yaw:'float32'}
defineTypes(Player,{...pose,slot:'uint8',pitch:'float32',crouched:'boolean',light:'boolean',
  connected:'boolean',out:'boolean',ack:'uint32'})

class Ghost extends Schema {}
defineTypes(Ghost,{...pose,state:'string',alert:'uint8',target:'string',travel:'float32'})
export class ShiftState extends Schema {
  constructor(){
    super()
    Object.assign(this,{players:new MapSchema(),ghost:new Ghost(),host:'',phase:'lobby',round:0,tick:0,seconds:79200})
  }
}
defineTypes(ShiftState,{players:{map:Player},ghost:Ghost,host:'string',phase:'string',
  round:'uint32',tick:'uint32',seconds:'uint32'})
