import {MeshBuilder,Color3,StandardMaterial} from './babylon'
import {texture,random} from './textures'
import {distance} from './sim/navigation.mjs'

export function water(scene,mill){
  const film=document.getElementById('chemistry')
  const pool=new StandardMaterial('dye runoff',scene)
  pool.emissiveColor=new Color3(.026,.19,.21)
  pool.specularColor=new Color3(.68,.98,1)
  pool.alpha=.77
  pool.useAlphaFromDiffuseTexture=true
  // Keep the playable wet area legible, breaking up its boundary with dry islands.
  pool.diffuseTexture=texture(scene,'dye film',384,640,(c,w,h)=>{
    const rand=random(576)
    const data=c.createImageData(w,h)
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
      const edge=Math.min(i,w-i,j,h-j)
      const vein=Math.sin(i*.09+j*.025)+Math.sin(j*.13+Math.sin(i*.07)*2)+Math.sin((j-i)*.043)
      const ripple=Math.sin(j*.56+vein)*7+rand()*17
      const fade=Math.min(1,Math.max(0,(edge-15+vein*6+ripple*.4)/12))
      data.data[k++]=11+ripple*.7
      data.data[k++]=71+ripple+vein*9
      data.data[k++]=78+ripple+vein*7
      data.data[k++]=fade*(210+vein*15)
    }
    c.putImageData(data,0,0)
    for(let i=0;i<46;i++){
      const x=rand()*(w-76)+38,y=rand()*(h-76)+38
      c.strokeStyle='#b8efed38'
      for(const r of [4,9,13]){
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
      }
    }
  })
  pool.diffuseTexture.hasAlpha=true
  const stain=new StandardMaterial('verdigris',scene)
  stain.disableLighting=true;stain.emissiveColor=new Color3(.1,1.15,.66)
  stain.opacityTexture=texture(scene,'tread',64,128,c=>{
    c.fillStyle='#fff'
    for(let j=0;j<11;j++){
      if(j===7)continue
      const width=26-Math.abs(3-j)*1.55
      for(const sign of [-1,1]){
        c.save();c.translate(32+sign*2,8+j*11);c.rotate(.23*sign)
        c.fillRect(0,0,width*sign,7);c.restore()
      }
    }
  })
  stain.opacityTexture.hasAlpha=true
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
