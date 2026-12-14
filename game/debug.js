import {forward,clear} from './sim/navigation.mjs'
import {rangeFor} from './sim/brain.mjs'

export function clockText(time){
  const hour=Math.floor(time/3600)%24
  const pad=n=>String(Math.floor(n)%60).padStart(2,'0')
  return (hour%12||12)+':'+pad(time/60)+':'+pad(time)+(hour<12?' AM':' PM')
}

export function drawDebug(canvas,map,night,player,sounds){
  const ctx=canvas.getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  ctx.fillStyle='#03090eee';ctx.fillRect(0,0,268,496)
  ctx.font='12px monospace';ctx.letterSpacing='0px'
  const text=(s,y,color='#bdd6dd')=>{ctx.fillStyle=color;ctx.fillText(s,12,y)}
  text(clockText(night.seconds)+'    '+(player.crouched?'CROUCH':'STAND'),20)
  const x=p=>134+p.x*8.7,z=p=>307-p.z*8.7
  ctx.fillStyle='#0e1d27';ctx.fillRect(64,29,140,278)
  ctx.fillStyle='#51616a'
  for(const [l,r,a,b] of map.blocks)ctx.fillRect(134+l*8.7,307-b*8.7,(r-l)*8.7,(b-a)*8.7)
  function dot(p,color,size){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),size,0,Math.PI*2);ctx.fill()
  }
  function line(p){ctx.lineTo(x(p),z(p))}
  function ring(p,r,color,opacity){
    ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.beginPath()
    ctx.arc(x(p),z(p),r*8.7,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1
  }
  ctx.save();ctx.beginPath();ctx.rect(0,27,268,284);ctx.clip()
  for(const s of sounds){
    const t=Math.min(1,(performance.now()-s.start)/1800)
    ring(s,s.radius*t,'#ffc995',1-t)
    dot(s,'#ffc995',1.9)
  }
  for(const [id,p] of Object.entries(night.players))if(p.connected&&!p.out&&id!==night.localId)dot(p,'#63bafe',3)
  if(!night.can.holder)dot(night.can,'#ffd062',3)
  ctx.restore()
  for(const [i,g] of night.ghosts.entries()){
    const {vision,movement,name}=g.config
    const color=g.config.hearing.radius?'#91efbe':'#ff7256'
    ctx.save();ctx.beginPath();ctx.rect(0,27,268,284);ctx.clip()
    if(g.active&&g.config.hearing.radius)ring(g,g.config.hearing.radius,color,.76)
    ctx.strokeStyle=color;ctx.setLineDash([4,4]);ctx.beginPath()
    for(const p of movement.route)line(p)
    ctx.closePath();ctx.stroke();ctx.setLineDash([])
    for(const p of movement.route)dot(p,'#c4ac76',2)
    if(g.active){
      ctx.beginPath();line(g)
      for(let j=0;j<=48;j++){
        const angle=g.yaw+(j/48-.5)*vision.angle*Math.PI/180
        let lo=0,hi=rangeFor(g.config,player)
        for(let k=0;k<8;k++){
          const mid=(lo+hi)/2,p=forward(g,angle,mid)
          if(Math.abs(p.x)>8||p.z<0||p.z>32||!clear(map,g,p,0,vision.eye,player.crouched?.86:1.64))hi=mid
          else lo=mid
        }
        line(forward(g,angle,lo))
      }
      ctx.closePath();ctx.fillStyle=g.seen?'#ff533a9c':'#ff99664a';ctx.fill()
      dot(g,color,4)
    }
    ctx.restore()
    const target=night.players[g.target]
    const label=target?'Crew '+(target.slot+1):g.target||'—'
    text(name+' / '+g.state.toUpperCase(),329+i*58,color)
    text('Alert '+g.alert+' · Target '+label,346+i*58)
    text('Sight '+(g.seen?'YES':'NO')+' · Heard '+(g.heard?'YES':'NO')+' · Ear '+g.config.hearing.radius+'m',363+i*58)
  }
  dot(player,'#97eeff',4)
  ctx.beginPath();line(player);line(forward(player,player.yaw,1.3));ctx.strokeStyle='#97eeff';ctx.stroke()
  const last=sounds.at(-1)
  text('Light '+(player.light?'ON':'OFF')+' · Noise '+(last?last.kind+' '+last.radius+'m':'—'),454)
  text('Shift run · E can · Click throw',478)

}
