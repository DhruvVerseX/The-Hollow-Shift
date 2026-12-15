import {isLit,lights} from './sim/objectives.mjs'
import {SEALED,doorLabel} from './sim/world.mjs'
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
  const [, ,south,north]=map.bounds,scale=273/(north-south)
  const x=p=>95+p.x*scale,z=p=>32+(north-p.z)*scale
  for(const r of map.rooms){
    ctx.fillStyle=isLit(map,r,night.stage)?'#274649':r.locked?'#351c22':'#102734'
    ctx.fillRect(x(r)-r.width*scale/2,z(r)-r.length*scale,r.width*scale,r.length*scale)
    text(r.id.toUpperCase(),z(r)-r.length*scale/2+4)
  }
  ctx.fillStyle='#288f97'
  for(const w of map.zones)if(!(w.bit&map.dry))ctx.fillRect(x({x:w.left}),z({z:w.end}),(w.right-w.left)*scale,(w.end-w.start)*scale)
  ctx.fillStyle='#51616a'
  for(const [l,r,a,b] of map.blocks)ctx.fillRect(x({x:l}),z({z:b}),Math.max(1,(r-l)*scale),Math.max(1,(b-a)*scale))
  function dot(p,color,size){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),size,0,Math.PI*2);ctx.fill()
  }
  function line(p){ctx.lineTo(x(p),z(p))}
  function ring(p,r,color,opacity){
    ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.beginPath()
    ctx.arc(x(p),z(p),r*scale,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1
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
    const color=g.config.id==='foreman'?'#eb99ff':g.config.hearing.radius?'#91efbe':'#ff7256'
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
        let lo=0,hi=rangeFor(g.config,{...player,lit:isLit(map,player,night.stage)})
        for(let k=0;k<8;k++){
          const mid=(lo+hi)/2,p=forward(g,angle,mid)
          if(!clear(map,g,p,0,vision.eye,player.crouched?.86:1.64))hi=mid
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
    text(name+' / '+g.state.toUpperCase(),321+i*30,color)
    text('Alert '+g.alert+' · Target '+label,334+i*30)
    if(g.config.id==='foreman'){
      const book=night.items.find(i=>i.kind==='ledger')
      const pos=night.players[book?.holder]??book
      if(pos){ctx.strokeStyle=color;ctx.beginPath();line(g);line(pos);ctx.stroke()}
    }
  }
  for(const d of map.doors){
    ctx.fillStyle=d.value===SEALED?'#fa539a':['#efae6f','#76f9bb','#ff6556','#f9da76'][d.value]??'#bdd6dd'
    ctx.fillRect(x(d)-5,z(d)-1.5,10,3)
    ctx.fillText(d.value===2?d.requires.toUpperCase()+' LOCK':doorLabel(d.value).toUpperCase(),158,z(d)+4)
  }
  const book=night.items.find(i=>i.kind==='ledger')
  const pos=night.players[book?.holder]??book??map.ledger
  for(const i of [...night.items.filter(i=>i.kind!=='ledger'),{...map.panel,kind:'panel'},
    {...map.furnace,kind:'oven'},{...map.exit,kind:'exit'}]){
    if(i.holder)continue
    const color={fuse:'#5bffcf',battery:'#ff8978',key:'#ffdf66',ledger:'#fff2dd',panel:'#b6ccff',oven:'#ff8751',exit:'#e3fdb2'}[i.kind]
    dot(i,color,2)
    ctx.fillText(i.kind[0].toUpperCase(),x(i)+4,z(i)+3)
  }
  dot(player,'#97eeff',4)
  ctx.beginPath();line(player);line(forward(player,player.yaw,1.3));ctx.strokeStyle='#97eeff';ctx.stroke()
  ring(pos,2.9,'#ffe79e',1)
  ctx.fillStyle='#ffe79e';ctx.fillText('L',x(pos)-14,z(pos)-2)
  text(night.roster.toUpperCase(),440)
  text('Director '+night.tension+' / 100 · '+(player.light?'Lamp on':'Lamp off'),455)
  const powered=map.rooms.filter(r=>isLit(map,r,night.stage)).length
  text('SEED '+map.seed+' · '+night.fuses+'/'+map.required+' · '+powered+'/'+lights.length+' lit',473)
  text('L book · O furnace · E exit',490)

}
