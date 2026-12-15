// Metres, Y up. Rectangles are [west,east,south,north,top].
export const spawn={x:-2.46,z:3.62}
export const looms=[[5,6],[5.6,13],[5,21],[5,28]]
export const pillars=[-7.51,3.45]
export const partition={x:.6,z:25.6,halfWidth:1.8}
export const blocks=[
  [-2.95,partition.x-partition.halfWidth,25.25,26.25,6.8],
  [partition.x+partition.halfWidth,4.15,25.25,26.25,6.8]
]
for(let z=2.5;z<32;z+=5)
  for(const x of pillars)blocks.push([x-.45,x+.45,z-.475,z+.475,6.6])
for(const [x,z] of looms)blocks.push([x-1.4,x+1.4,z-1.13,z+1.13,1.76])
// A low bale trolley on the window side makes standing vs crouching testable.
export const trolley=[-5.9,-3.1,9.4,10.5,1.32]
blocks.push(trolley,[.01,1.38,6.8,7.96,.86],[1.38,2.42,6.48,7.86,.94])
export const hallMap={bounds:[-7.43,7.43,.46,31.54],blocks}

