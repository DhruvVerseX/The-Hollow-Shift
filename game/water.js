import {MeshBuilder,Color3,StandardMaterial} from './babylon'
import {texture} from './textures'
import {distance} from './sim/navigation.mjs'

export function water(scene,mill){
  const film=document.getElementById('chemistry')
  const pool=new StandardMaterial('dye runoff',scene)
  pool.emissiveColor=new Color3(.09,.48,.5)
  pool.specularColor=new Color3(.68,.98,1)
  pool.alpha=.66
  pool.diffuseTexture=texture(scene,'surface ripples',256,256,c=>{
    c.fillStyle='#114558';c.fillRect(0,0,256,256)
    for(let i=0;i<160;i++){
      c.fillStyle=i%3?'#00182188':'#88ead944'
      c.fillRect((i*73)%256,(i*47)%256,5+i%32,1+i%2)
    }
  })
  const stain=new StandardMaterial('verdigris',scene)
  stain.disableLighting=true;stain.emissiveColor=new Color3(.1,1.15,.66)
  const pools=[],marks=[]
  function hide(){
    for(const m of pools)m.setEnabled(false)
    for(const m of marks)m.dispose()
    marks.length=0;film.style.opacity=0
  }
  function drip(e){
    if(!mill.inView(e))return
    const m=MeshBuilder.CreateGround('wet print',{width:.14,height:.32},scene)
    m.material=stain;m.rotation.y=e.yaw
    const off=marks.length%2?.105:-.105
    m.position.set(e.x+Math.cos(e.yaw)*off,.046,e.z-Math.sin(e.yaw)*off)
    m.life=3;marks.push(m)
  }
  function draw(view,dt){
    const {world,player}=view
    world.zones.forEach((w,i)=>{
      const m=pools[i]??=MeshBuilder.CreateGround('puddle',{width:1,height:1},scene)
      m.material=pool
      m.position.set((w.left+w.right)/2,.03,(w.start+w.end)/2)
      m.scaling.set(w.right-w.left,1,w.end-w.start)
      m.setEnabled(!(w.bit&world.dry)&&mill.inView(m.position))
    })
    for(let i=marks.length-1;i>=0;i--){
      const m=marks[i]
      if((m.life-=dt)<=0||!mill.inView(m.position)){m.dispose();marks.splice(i,1)}
    }
    const g=view.ghosts.find(g=>g.config.id==='dyer'&&g.active)
    film.style.opacity=g?Math.max(0,1-distance(g,player)/8):0
  }
  return {drip,draw,hide}
}
