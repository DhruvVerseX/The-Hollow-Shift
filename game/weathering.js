import {MeshBuilder,StandardMaterial,Color3} from './babylon'
import {texture,random} from './textures'

// Bake contact darkening into a single overlay per loaded room. Using the
// collision footprints keeps the shadows attached when the wings shuffle.
export function weathering(scene,r){
  const scale=32,w=r.width*scale,h=r.length*scale
  const rand=random(w+h)
  const map=texture(scene,'contact '+r.id,w,h,c=>{
    c.translate(w/2,h);c.scale(scale,-scale)
    function contact(x,z,width,depth){
      c.fillStyle='#05040092'
      c.shadowColor='#010000bd';c.shadowBlur=12
      c.fillRect(x,z,width,depth)
      c.shadowBlur=4;c.fillRect(x,z,width,depth)
    }
    for(const [a,b,s,t,height] of r.collision){
      if(r.id==='hall'&&height<1.5){contact(a+.11,s+.08,b-a-.22,t-s-.16);continue}
      if(r.id==='records'&&height<1){
        for(const x of [-1.48,.82])contact(x,9.64,.66,.96)
        continue
      }
      if(height<1&&r.id==='break'){
        for(const dx of [-.48,.48])for(const dz of [-1.29,1.29])
          contact((a+b)/2+dx-.05,(s+t)/2+dz-.05,.1,.1)
      }else if(r.id==='dye'){
        c.beginPath();c.arc((a+b)/2,(s+t)/2,.97,0,Math.PI*2)
        c.shadowBlur=15;c.shadowColor='#000';c.fillStyle='#000';c.fill()
      }else contact(a,s,b-a,t-s)
    }
    if(r.id!=='yard'){
      for(const x of [-r.width/2,r.width/2])contact(x-.16,0,.32,r.length)
      for(const z of [0,r.length])contact(-r.width/2,z-.1,r.width,.2)
    }
    c.shadowBlur=0;c.shadowColor='transparent'
    for(let i=0;i<r.length*3;i++){
      const x=(rand()-.5)*r.width,z=rand()*r.length
      c.save();c.translate(x,z);c.rotate(rand()*6.28)
      c.fillStyle='#11090450'
      for(let j=0;j<64;j++){
        const a=rand()*6.28,d=rand()**2*.72
        c.fillRect(Math.cos(a)*d,Math.sin(a)*d*.72,rand()*.12,rand()*.073)
      }
      c.beginPath();c.moveTo(0,0)
      for(let j=0;j<9;j++)c.lineTo(.12*j,rand()*.17)
      c.strokeStyle='#130f0c74';c.lineWidth=.022;c.stroke()
      c.restore()
    }
    if(r.id==='yard'||r.id==='dock'){
      c.fillStyle='#08060465'
      for(const x of [-.8,.8])for(let j=0;j<h;j+=4){
        c.save();c.translate(x+.36*Math.sin(j*.014),j/scale)
        c.rotate(-.17);c.fillRect(0,0,.18,.074);c.restore()
      }
    }
  })
  map.hasAlpha=true
  const mat=new StandardMaterial('floor wear',scene)
  mat.alpha=.78;mat.disableLighting=true;mat.diffuseColor=Color3.Black()
  mat.opacityTexture=map
  const mesh=MeshBuilder.CreateGround('contact',{width:r.width,height:r.length},scene)
  mesh.material=mat;mesh.position.set(0,.003,r.length/2);mesh.isPickable=false
  mesh.alphaIndex=-1
  return mesh
}
