export const HZ=20
export const DT=1/HZ

export function fixedLoop(tick){
  let remainder=0
  return seconds=>{
    remainder+=seconds
    while(remainder+1e-9>=DT){
      tick()
      remainder-=DT
    }
    return remainder/DT
  }
}

