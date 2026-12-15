import {door} from './sim/cell.mjs'

// The private capture scene and the walk-in room share local geometry.
export function cellRoom({box,rod,black,steel,amber,red,brick,cement,paint,glow},attached=false){
  box(cement,0,-.11,2.5,5,.22,attached?5:5.5)
  if(!attached)box(steel,0,.018,door.z+.13,1.65,.036,.58)
  box(cement,0,3.37,2.5,5,.22,5.2)
  box(brick,0,1.65,-.1,5,3.3,.2)
  for(const s of [-1,1]){
    box(brick,s*2.43,1.65,2.5,.18,3.3,5.2)
    box(paint,s*2.32,.59,2.5,.11,1.18,5)
    if(!attached)box(brick,s*1.59,1.65,5.12,1.61,3.3,.24)
    box(steel,s*.82,1.24,4.99,.093,2.48,.22)
    rod(steel,2.14,1.61,3.72+s*.17,.094,3.24)
    for(const y of [.4,1.55,2.89])rod(black,2.14,y,3.72+s*.17,.12,.09)
    for(const z of [.53,2.32])rod(black,1.96+s*.35,.34,z,.043,.68)
  }
  if(!attached)box(brick,0,2.89,5.11,1.64,.86,.24)
  box(black,0,2.51,4.98,1.78,.15,.22)
  box(red,0,2.72,4.86,.4,.08,.11)
  box(steel,1.96,.69,1.43,.85,.09,2.19)
  box(paint,1.96,.85,1.43,.84,.23,2.17)
  box(cement,1.96,1.041,.69,.69,.14,.41).rotation.y=.13
  box(glow,2.31,2.54,1.44,.09,.64,1.42)
  for(let i=0;i<=6;i++)box(black,2.22,2.54,.74+i*.234,.065,.77,.05)
  for(const y of [2.18,2.91])box(steel,2.27,y,1.44,.31,.11,1.61)
  for(const z of [1.66,2.5])for(const x of [-2.16,-1.35])rod(steel,x,.42,z,.038,.84)
  box(steel,-1.77,.89,2.08,1.04,.103,1.06)
  box(black,-1.8,1,2.48,.85,.12,.22)
  rod(black,-2.03,1.36,2.47,.024,.71)
  box(black,-1.84,1.71,2.47,.46,.105,.19)
  box(amber,-1.84,1.646,2.47,.43,.027,.17)
}
