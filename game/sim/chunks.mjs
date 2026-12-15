import {blocks,spawn} from './layout.mjs'

// Local x is centred, z runs south to north. Door sockets are aligned
// during assembly. Obstacles are shared by the renderer and simulation.
function chunk(id,name,width,length,height,fog,collision,options={}){
  return {id,name,width,length,height,fog,light:.94,collision,
    ports:{south:0,north:0},nav:[[0,1],[0,length-1]],
    patrol:[[0,length/2]],spawns:[],items:[[1,length*.3]],...options}
}
export const hall=chunk('hall','Weaving Hall',16,32,6.44,.062,blocks,{
  ports:{south:-1.6,north:-4.9},nav:[[-1.6,1],[-4.9,31]],
  spawns:Array.from({length:4},(_,i)=>[spawn.x+1.45*i,spawn.z]),
  items:[[-1.74,4.43]],patrol:[[-1.6,14],[-4.9,23]]
})
export const wings=[
  chunk('dock','Loading Dock',14,16,5.7,.079,[
    [-6.6,-3.4,2,5,2.6],[-5.3,-2.3,9,12,1.5],[2,5.8,5,8,2.8],[3.1,6.6,12,14,1.5]
  ],{items:[[-2.8,3,4],[-1.7,10,3],[2.5,13,2],[-2.8,4.5,1]],light:1.03,patrol:[[-1,7],[1,12]]}),
  chunk('break','Break Room & Lockers',10,12,3.55,.089,[
    [-4.9,-4,1,11,2.25],[4,4.9,1,11,2.25],
    [-3,-1.3,3,6,.94],[1.3,3,6.5,9.5,.94]
  ],{items:[[3.4,3,4],[-3.4,8,3],[3.4,5,2],[-3.4,10,1]],patrol:[[.4,4],[-.55,8]]}),
  chunk('offices','Offices',6,18,3.35,.084,[
    [-2.9,-1.95,3,5,1.49],[1.9,2.9,9,11,1.49],[-2.9,-1.95,14,16,1.49]
  ],{items:[[-1.35,3.5,2],[1.3,9.5,4],[-1.35,15.5,3],[1.3,10.5,2]],light:.88,patrol:[[0,6],[.5,13]]})
]
export const yard=chunk('yard','Gatehouse & Yard',14,18,7,.055,[
  [-6.8,-2.6,8,14,3.7],[3,6.2,4,7,1.7],[2.5,5,12,15,2.5]
],{items:[],patrol:[[0,5],[1,13]],light:1.08})
export const boiler=chunk('boiler','Boiler Room',14,16,6,.074,[
  [-6.7,-3.7,5,11,4.9],[2.7,6.4,6,10,2.15],[3.6,6.4,12,14,3]
],{items:[],patrol:[[-1.4,8],[1,12]],light:1.04})
// Water bounds and valve anchors in local floor coordinates.
export const dye=chunk('dye','Dye House',14,18,5.6,.086,[
  [-6.5,-4.6,3,6,3],[-6.5,-4.6,12,15,3],[4.6,6.5,7,10,3]
],{items:[],patrol:[[0,4],[0,13]],water:[
  [-4.4,-.85,2,9,-1.15,1.45],[.85,4.4,6,16,1.15,5.45],[-4.4,-.85,10,16,-1.15,9.5]
]})
wings.find(r=>r.id==='dock').water=[[1.3,4,6,8.5]]
wings.find(r=>r.id==='break').water=[[-3,-.95,1,2.7]]
export const records=chunk('records','Records Wing',8,12,3.6,.067,[
  [-3.9,-3,1,5,2.2],[3,3.9,1,5,2.2],[-1.5,1.5,9.6,10.65,.92],
  [-4,-1.25,5.88,6.12,4],[1.25,4,5.88,6.12,4]
],{
  ports:{south:0},items:[],nav:[],patrol:[[0,3],[0,8]],locked:true,
  locks:[{id:'office',key:'key',x:0,z:6,name:'Records Office'}]
})
