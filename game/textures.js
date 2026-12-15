import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {HDRCubeTexture} from '@babylonjs/core/Materials/Textures/hdrCubeTexture'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'

export function texture(scene,name,width,height,paint){
  const t=new DynamicTexture(name,{width,height},scene,true)
  paint(t.getContext(),width,height)
  t.update()
  return t
}

export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Reuse the same noise at several frequencies for aggregate, stains and wet patches.
export function surfaces(scene){
  const rand=random(94)
  const noise=Float32Array.from({length:65536},()=>rand()-.5)
  function n(x,y){
    const i=x|0,j=y|0,a=x-i,b=y-j
    const k=(i,j)=>noise[(i&255)+256*(j&255)]
    return (k(i,j)*(1-a)+k(i+1,j)*a)*(1-b)+(k(i,j+1)*(1-a)+k(i+1,j+1)*a)*b
  }
  const grain=(x,y)=>n(x,y)*.45+n(x/4,y/4)*.4+n(x/16,y/16)*.55+n(x/64,y/64)*.65
  function pixels(name,w,h,fn){
    return texture(scene,name,w,h,c=>{
      const img=c.createImageData(w,h)
      for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++){
        const [r,g,b]=fn(x,y)
        img.data[i++]=r;img.data[i++]=g;img.data[i++]=b;img.data[i++]=255
      }
      c.putImageData(img,0,0)
    })
  }
  function materialSet(id){
    function map(name){
      const t=new Texture('/assets/'+id+'_'+name+'_1k.jpg',scene)
      t.gammaSpace=name==='diff'
      t.anisotropicFilteringLevel=4
      return t
    }
    return {color:map('diff'),arm:map('arm'),normal:map('nor_gl')}
  }
  const concrete=materialSet('concrete_floor_02')
  const rust=materialSet('rusty_metal_02')
  const night=new HDRCubeTexture('/assets/rogland_clear_night_1k.hdr',scene,64,false,true,false,false)
  // Bake the window projection, contact shadows and broken specular streaks once.
  const floor=pixels('moonlight',1024,2048,(i,j)=>{
    const x=i/64-8,z=32-j/64
    // Back-project the floor sample onto the window wall. Penumbra widens with distance.
    const g=grain(i,j), d=x+8, paneZ=z-d*.34
    const u=(paneZ+42.5)%5, v=d*.57-1.25
    const blur=.055+.021*d
    const smooth=t=>{const a=Math.min(1,Math.max(0,.5+t/(2*blur)));return a*a*(3-2*a)}
    const aperture=smooth(Math.min(u-.5,4.5-u,v,5-v,paneZ-3,32-paneZ))
    const grid=t=>smooth(Math.abs(t-Math.round(t))-.055)
    const patch=aperture*grid(u-.5)*grid(v)
    const contact=Math.min(1,Math.hypot(Math.min(Math.abs(x+7.51),Math.abs(x-3.45)),(z+45)%5-2.5)*.92)
    const wet=Math.min(1,Math.max(0,.27-g*1.9))
    const wash=wet*92*Math.exp(-d*.22)*smooth(2-Math.abs((z+42.5)%5-2.5))
    const blue=(10+patch*137+wash)*contact*(.83+g*.72)
    const red=179*wet*Math.exp(-Math.abs(x-.6+g*.74)*2.4-Math.abs(z-26)*.19)
    return [blue*.44+red,blue*.78+red*.24,blue+red*.06]
  })
  // One continuous treeline behind six bays. Each opening samples its own slice.
  let forest
  const glass=texture(scene,'tree line',3072,640,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#bceaff');sky.addColorStop(.62,'#bbe6ff');sky.addColorStop(1,'#264356')
    c.fillStyle=sky;c.fillRect(0,0,w,h)
    for(const [count,color,scale] of [[82,'#50758c',.6],[38,'#274459',.71],[20,'#0b1924',.94]]){
      c.fillStyle=color
      for(let i=0;i<count;i++){
        const x=rand()*w,height=(365+rand()*345)*scale,tip=h-height
        c.fillRect(x-3,tip,6,height)
        for(let j=0;j<94;j++){
          const radius=height*(.014+j*.00185)*(.54+rand()*.6)
          const y=tip+j*height/101
          for(const sign of [-1,1]){
            c.beginPath();c.moveTo(x,y)
            for(let k=1;k<=12;k++)c.lineTo(x+sign*radius*k/12,y+radius*(k/23+rand()*.24))
            c.lineTo(x,y+radius*.46);c.fill()
          }
        }
      }
    }
    // Sample the undamaged forest for the open yard, before painting glass.
    forest=texture(scene,'yard tree line',512,256,(sky,width,height)=>{
      sky.drawImage(c.canvas,0,0,1280,h,0,0,width,height)
    })
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,128,128);c.clip()
      c.fillStyle='rgba(117,155,171,'+(.08+rand()*.28)+')'
      c.fillRect(0,0,128,128)
      for(let i=0;i<130;i++){
        c.fillStyle='rgba(8,21,29,'+rand()*.14+')'
        c.fillRect(rand()*128,rand()*128,rand()*4,rand()*68)
      }
      if(rand()<.56){
        const cx=rand()*128,cy=rand()*128
        c.strokeStyle='#cee5ec95';c.lineWidth=1.5
        c.beginPath()
        for(let i=0;i<9;i++){
          const angle=i*.698+rand()*.33
          c.moveTo(cx,cy)
          for(let d=0;d<152;d+=15)c.lineTo(cx+d*Math.cos(angle)+rand()*9,cy+d*Math.sin(angle)+rand()*9)
        }
        c.stroke()
        if(rand()<.8){
          c.beginPath()
          for(let i=0;i<15;i++){
            const r=19+rand()*68
            c.lineTo(cx+Math.cos(i*.419)*r,cy+Math.sin(i*.419)*r)
          }
          c.closePath();c.stroke();c.fillStyle='#071521a8';c.fill()
        }
      }
      c.restore()
    }
  })
  const beam=pixels('lamp lens',256,256,(x,y)=>{
    const r=Math.hypot(x-128,y-128)/127
    const v=255*Math.max(0,1-r**2)*(.85+.23*grain(x,y)+.09*Math.cos(32*r)+.09*Math.cos(Math.atan2(y-128,x-128)*12))
    return [v,v*.96,v*.87]
  })
  // One small lightmap per wing. The lamp pools and wet highlights stay
  // on the slab, with no extra real-time lights or screen-space passes.
  function spill(r){
    return pixels(r.id+' light',256,512,(i,j)=>{
      const x=(i/256-.5)*r.width,z=(1-j/512)*r.length
      const g=grain(i,j),wet=Math.max(0,.46-1.3*g)
      const streak=Math.abs(x+g*.9)
      const edge=Math.min(z,r.length-z)
      const fire=r.id==='boiler'?175*wet*Math.exp(-Math.abs(z-8+g*.57)*1.52-Math.abs(x+3.58)*.46):0
      const red=fire+185*wet*Math.exp(-streak*1.9-edge*.42)
      const pool=Math.exp(-.23*(z-6)**2-.24*x*x)
      let blue=14+pool*(75+55*wet)
      if(r.id==='offices'){
        const pane=(z+x*.42+4.05)%4.3
        blue+=Math.max(0,Math.min(1,(1.65-Math.abs(pane-2.15))*3))*
          (48+38*Math.cos(19*pane))*(.72+.4*wet)
      }
      if(r.id==='dock'){
        const gap=Math.abs((z-.24*x+4.5)%5-2.5)
        blue+=Math.max(0,Math.min(1,(2-gap)*2.4))*145*Math.exp(-.185*(x+7))
      }
      for(const [a,b,s,t] of r.collision){
        const d=Math.hypot(Math.max(a-x,0,x-b),Math.max(s-z,0,z-t))
        if(d<.65)blue*=.19+1.24*d
      }
      blue*=.93+g*.65
      return [blue*.42+red,blue*.76+red*.24,blue+red*.06]
    })
  }
  return {brick:materialSet("brick_wall_001"),tile:materialSet("worn_tile_floor"),concrete,rust,night,floor,glass,forest,beam,spill}
}
