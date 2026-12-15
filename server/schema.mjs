import {Schema,MapSchema,defineTypes} from '@colyseus/schema'

export class Player extends Schema {
  constructor(slot){
    super()
    Object.assign(this,{slot,cell:0,warp:0,work:'',progress:0,battery:100,x:0,z:0,yaw:0,pitch:0,crouched:false,light:true,out:false,connected:true,ack:0,sprinting:false,stamina:100,exhausted:false})
  }
}
const pose={x:'float32',z:'float32',yaw:'float32'}
defineTypes(Player,{...pose,cell:'uint8',name:'string',impostor:'boolean',code:'string',recorder:'boolean',signal:'uint8',static:'boolean',warp:'uint16',work:'string',progress:'uint8',battery:'uint8',slot:'uint8',pitch:'float32',crouched:'boolean',light:'boolean',
  sprinting:'boolean',stamina:'float32',exhausted:'boolean',connected:'boolean',out:'boolean',ack:'uint32'})

export class Ghost extends Schema {}
defineTypes(Ghost,{...pose,state:'string',heard:'boolean',seen:'boolean',alert:'uint8',target:'string',travel:'float32'})
export class Item extends Schema {}
defineTypes(Item,{storage:'uint8',id:'string',kind:'string',x:'float32',z:'float32',holder:'string'})
class Can extends Schema {}
defineTypes(Can,{x:'float32',z:'float32',y:'float32',holder:'string',airborne:'boolean'})
export class ShiftState extends Schema {
  constructor(){
    super()
    Object.assign(this,{ending:'',dark:0,furnaceOpen:false,paused:false,seed:0,items:new MapSchema(),fuses:0,stage:0,dawn:0,carrier:'',doors:new MapSchema(),players:new MapSchema(),ghosts:new MapSchema(),can:new Can(),host:'',phase:'lobby',round:0,tick:0,seconds:79200})
  }
}
defineTypes(ShiftState,{pages:'uint8',roster:'string',tension:'uint8',dry:'uint8',difficulty:'string',ending:'string',dark:'uint8',furnaceOpen:'boolean',paused:'boolean',seed:'uint32',items:{map:Item},fuses:'uint8',stage:'uint8',dawn:'uint32',carrier:'string',doors:{map:'uint8'},players:{map:Player},ghosts:{map:Ghost},can:Can,host:'string',phase:'string',
  round:'uint32',tick:'uint32',seconds:'uint32'})
