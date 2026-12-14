import {forward,clear} from './sim/navigation.mjs'
import {rangeFor} from './sim/brain.mjs'

export function clockText(time){
  const hour=Math.floor(time/3600)%24
  const pad=n=>String(Math.floor(n)%60).padStart(2,'0')
  return (hour%12||12)+':'+pad(time/60)+':'+pad(time)+(hour<12?' AM':' PM')
}

export function drawDebug(canvas,map,night,player,noise){
  const ctx=canvas.getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  ctx.fillStyle='#03090eee';ctx.fillRect(0,0,242,420)
  ctx.font='12px monospace';ctx.letterSpacing='0px'
  const text=(s,y,color='#bdd6dd')=>{ctx.fillStyle=color;ctx.fillText(s,12,y)}
  text(clockText(night.seconds)+'    '+(player.crouched?'CROUCH':'STAND'),20)
  const x=p=>121+p.x*9,z=p=>323-p.z*9
  ctx.fillStyle='#0e1d27';ctx.fillRect(49,35,144,288)
  ctx.fillStyle='#51616a'
  for(const [l,r,a,b] of map.blocks)ctx.fillRect(121+l*9,323-b*9,(r-l)*9,(b-a)*9)
  function dot(p,color,size){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),size,0,Math.PI*2);ctx.fill()
  }
  function line(p){ctx.lineTo(x(p),z(p))}
  for(const [i,g] of night.ghosts.entries()){
    const {vision,movement,name}=g.config
    ctx.strokeStyle='#c4ac76';ctx.setLineDash([4,4]);ctx.beginPath()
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
      dot(g,'#ff664a',4)
    }
    text(name+' / '+g.state.toUpperCase(),344+i*36,'#ffe4c6')
    text('Alert '+Math.round(g.alert)+'   LOS '+(g.seen?'YES':'NO')+'   Heard '+(g.heard?'YES':'NO'),361+i*36)
  }
  dot(player,'#97eeff',4)
  ctx.beginPath();line(player);line(forward(player,player.yaw,1.3));ctx.strokeStyle='#97eeff';ctx.stroke()
  text('Light '+(player.light?'ON':'OFF')+'    Noise '+noise,386)
  text('C crouch   N clank   R reset',406)
}
