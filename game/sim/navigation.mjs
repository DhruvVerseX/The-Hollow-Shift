export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
export const point=p=>({x:p.x,z:p.z})
export const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const forward=(p,angle,r)=>({x:p.x+r*Math.sin(angle),z:p.z+r*Math.cos(angle)})

// Clip a segment against each footprint. The lower endpoint of its overlap
// determines whether the sight line clears the top of the obstacle.
export function clear(map,a,b,pad=0,eye=0,target=0){
  for(const [left,right,near,far,top] of map.blocks){
    const dx=b.x-a.x,dz=b.z-a.z
    let lo=0,hi=1
    if(dx===0){
      if(a.x<left-pad||a.x>right+pad)continue
    }else{
      const u=(left-pad-a.x)/dx,v=(right+pad-a.x)/dx
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
    }
    if(dz===0){
      if(a.z<near-pad||a.z>far+pad)continue
    }else{
      const u=(near-pad-a.z)/dz,v=(far+pad-a.z)/dz
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
    }
    if(lo<=hi&&eye+(target-eye)*(eye>target?hi:lo)<=top)return false
  }
  return true
}

export function walkable(map,p,r=.32){
  const [a,b,c,d]=map.bounds
  return p.x>a&&p.x<b&&p.z>c&&p.z<d&&clear(map,p,p,r)
}

// Cache a visibility graph around expanded obstacle corners. Direct legs need
// just one segment test. Only blocked legs use shortest-path routing.
export function navigator(map,r=.32){
  const corners=[]
  for(const [a,b,c,d] of map.blocks)
    for(const x of [a-r-.02,b+r+.02])for(const z of [c-r-.02,d+r+.02])
      if(walkable(map,{x,z},r))corners.push({x,z})
  const visible=(a,b)=>clear(map,a,b,r)
  const edges=corners.map(a=>corners.flatMap((b,i)=>a!==b&&visible(a,b)?[i]:[]))
  return (from,to)=>{
    if(!walkable(map,to,r))return []
    if(visible(from,to))return [point(to)]
    const cost=corners.map(p=>visible(from,p)?distance(from,p):Infinity)
    const prev=[],done=new Set()
    let best=Infinity,last=-1
    while(true){
      let next=-1,min=best
      for(let i=0;i<cost.length;i++)if(!done.has(i)&&cost[i]<min){min=cost[i];next=i}
      if(next<0)break
      done.add(next)
      const a=corners[next],total=min+distance(a,to)
      if(total<best&&visible(a,to)){best=total;last=next}
      for(const i of edges[next]){
        const alt=min+distance(a,corners[i])
        if(alt<cost[i]){cost[i]=alt;prev[i]=next}
      }
    }
    if(last<0)return []
    const path=[point(to)]
    for(let i=last;i!==undefined;i=prev[i])path.unshift(corners[i])
    return path
  }
}

