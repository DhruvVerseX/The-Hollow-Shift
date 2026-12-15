import {Color3,MeshBuilder,Vector3 as V} from './babylon'
import {random,texture} from './textures'

// Small printed surfaces are shared between rooms and batched with their frames.
export function dressings(scene,{box,rod,group,pbr,base,black,wall,iron,paper,bulb,lit}){
  const tungsten=lit('work light',new Color3(4,2.18,.81))
  const enamel=pbr('oxblood enamel','#822e21',.44)
  const timber=pbr('timber','#b28c60',.52)
  const cloth=pbr('cotton','#bfb4a0',.72)
  cloth.backFaceCulling=false;cloth.twoSidedLighting=true
  function printed(name,paint){
    const mat=pbr(name,'#ffffff',.8)
    const rand=random(53)
    mat.albedoTexture=texture(scene,name,512,512,c=>{
      paint(c,rand)
      for(let i=0;i<16000;i++){
        c.fillStyle=rand()<.54?'#1c100929':'#fff9ce15'
        c.fillRect(rand()*512,rand()*512,rand()*2,rand()*4)
      }
    })
    mat.emissiveTexture=mat.albedoTexture
    mat.bumpTexture=null
    mat.roughness=1
    mat.printed=true
    return mat
  }
  const notices=printed('time cards',(c,rand)=>{
    c.fillStyle='#432f21';c.fillRect(0,0,512,512)
    for(let j=0;j<17;j++){
      c.save();c.translate(60+j%5*96,85+Math.floor(j/5)*116+rand()*42);c.rotate(rand()*.32-.16)
      c.fillStyle='#0007';c.fillRect(-38,-55,87,124)
      c.fillStyle=['#bda678','#c7c0a8','#927755'][j%3];c.fillRect(-41,-60,84,121)
      c.fillStyle='#5b3021';c.fillRect(-30,-45,52,8)
      for(let i=0;i<13;i++)c.fillRect(-30,-28+i*6,32+rand()*29,2)
      c.fillStyle='#7a1c12';c.fillRect(-3,-57,5,5)
      c.restore()
    }
  })
  const dial=printed('clock face',c=>{
    c.fillStyle='#cabfa2';c.fillRect(0,0,512,512);c.translate(256,256)
    c.fillStyle='#241d16'
    for(let i=0;i<60;i++){c.fillRect(-4,-231,8,i%5?14:40);c.rotate(Math.PI/30)}
    c.rotate(-1.04);c.fillRect(-11,-140,22,160);c.rotate(1.38);c.fillRect(-6,-183,12,210)
    c.rotate(2.53);c.fillStyle='#922214';c.fillRect(-3,-216,6,270)
  })
  function board(x,y,z,w,h){
    box(timber,x,y,z,w+.1,h+.1,.085)
    box(notices,x,y,z-.049,w,h,.016)
  }
  function clock(x,y,z){
    rod(black,new V(x,y,z),new V(x,y,z-.085),.36)
    group(MeshBuilder.CreateDisc('clock',{radius:.32,tessellation:36},scene),dial,x,y,z-.088)
  }
  function pipe(m,x,y,z,X,Y,Z,r){rod(m,new V(x,y,z),new V(X,Y,Z),r)}
  function wire(x,y,z,X,Y,Z,sag,r=.015){
    const at=t=>new V(x+(X-x)*t,y+(Y-y)*t-sag*4*t*(1-t),z+(Z-z)*t)
    for(let i=0;i<12;i++)rod(black,at(i/12),at((i+1)/12),r)
  }
  function shade(x,y,z,ceiling,lit){
    pipe(black,x,y,z,x,ceiling,z,.021)
    pipe(iron,x,y-.08,z,x,y+.15,z,.085)
    group(MeshBuilder.CreateCylinder('shade',{diameterTop:.17,diameterBottom:.58,height:.19,tessellation:20},scene),base,x,y-.16,z)
    pipe(lit,x,y-.29,z,x,y-.25,z,.233)
  }
  function files(x,y,z,n){
    for(let i=0;i<n;i++){
      const h=.28+(i*13%7)*.013
      const m=[enamel,base,black,timber][i%4]
      box(m,x+i*.077,y+h/2,z,.073,h,.25)
      box(paper,x+i*.077,y+h*.67,z-.127,.049,.086,.008)
      box(black,x+i*.077,y+.052,z-.127,.021,.022,.009)
    }
  }
  function linen(x,y,z,w,h,angle,seed){
    const rand=random(seed)
    const paths=Array.from({length:31},(_,i)=>{
      const u=i/30,fold=.085*Math.sin(u*32)+.04*Math.sin(u*64),drop=rand()*.17
      return Array.from({length:9},(_,j)=>{
        const t=j/8
        return new V((u-.5)*w+.08*t*t,-t*(h-drop)+.18*t*Math.sin(u*5),fold*(.55+t)+.15*t*t)
      })
    })
    const mesh=MeshBuilder.CreateRibbon('hanging linen',{pathArray:paths},scene)
    group(mesh,cloth,x,y,z).rotation.y=angle
  }
  function hallDetails(){
    pipe(iron,-7.48,4.69,11.5,3.45,4.69,11.5,.046)
    for(const x of [-6.74,-3.38,2.52])pipe(black,x,4.69,11.5,x,6.42,11.5,.016)
    linen(-5.89,4.69,11.5,1.52,2.67,0,117)
    linen(-4.19,4.69,11.5,1.44,2.31,0,123)
    linen(2.38,4.69,11.5,1.33,2.14,0,149)
    for(const z of [12.5,22.5]){
      pipe(iron,3.45,4.28,z,3.45,4.28,z+5,.046)
      linen(3.45,4.28,z+1.56,2.5,2.62,Math.PI/2,z*10)
      linen(3.45,4.28,z+3.75,1.49,2.17,Math.PI/2,z*20)
    }
    for(const z of [11.8,17.6,23.2])wire(-7.5,5.8,z,3.4,5.7,z+1.8,1.3)
    for(const x of [-5.53,-5.08,-4.63]){
      pipe(cloth,x,.13,9.95,x,1.16,9.95,.2)
      pipe(timber,x,1.16,9.95,x,1.24,9.95,.055)
    }
    for(const x of [-2.52,3.73])pipe(iron,x,0,25.6,x,6.37,25.6,.11)
    clock(.6,5.09,25.74)
  }
  function decorate(r,cold){
    const rand=random(197+r.length)
    const {id,width:w,height:h,length:l}=r
    if(id==='yard'){
      for(const s of [-1,1]){
        for(let z=2;z<18;z+=2)pipe(iron,6.73*s,2.6,z-1,6.73*s,.35,z+1,.021)
        for(let i=0;i<2;i++)wire(s*6.54,6.5-i*.18,5,-s*6.54,6.52-i*.18,5,1.28+i*.1)
      }
      for(const s of [-1,1]){
        pipe(black,s*6.54,0,5,s*6.54,6.7,5,.12)
        pipe(iron,s*6.54,6.45,5,s*4.92,6.45,5,.07)
        box(black,s*5.06,6.29,5,.69,.28,.49)
        box(cold,s*5.06,6.13,5,.62,.055,.41)
        for(let j=0;j<3;j++)wire(s*6.55,6.3-j*.18,5,s*6.58,5.7-j*.23,18,1.2)
        for(let i=0;i<8;i++){
          const z=1+i*2
          box(iron,s*6.71,1.47,z+1,.037,.049,3).rotation.x=.83
        }
      }
      for(let i=0;i<6;i++){
        const z=8.1+i*.95
        box(iron,-2.48,2.13,z,.1,1.42,.065)
        for(let j=0;j<7;j++)box(black,-2.49,2.7-j*.13,z+.47,.05,.038,.91).rotation.x=.025*i
      }
      box(iron,-2.39,3.23,10.9,.68,.1,.68)
      box(tungsten,-2.28,3.15,10.9,.34,.059,.48)
      return
    }
    if(h>4){
      for(const side of [-1,1]){
        const x=side*(w/2-.28)
        for(let i=0;i<3;i++)pipe(i===1?enamel:iron,x,h-.64-.22*i,.2,x,h-.64-.22*i,l-.2,.075)
        for(let z=2;z<l;z+=4){
          box(iron,x,h/2,z,.32,h,.24)
          box(black,x,h-.89,z,.4,.76,.34)
          wire(x,h-.73,z,side*.8,h-.23,z,rand()*1.3+.68)
        }
      }
    }
    if(id==='records'){
      board(0,2.01,11.82,2.85,1.51)
      clock(-2.21,2.52,11.83)
      files(-1.39,.92,10.39,6)
      pipe(black,1.08,.92,9.92,1.08,.965,9.92,.166)
      pipe(iron,1.08,.96,9.92,1.08,1.46,9.92,.022)
      pipe(base,.83,1.43,9.92,1.33,1.43,9.92,.102)
      box(tungsten,1.08,1.353,9.92,.44,.034,.146)
      for(const side of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        if(rand()<.22)continue
        const x=side*3.45,z=7.9+i*.6,y=.22+j*.62
        box(timber,x,y+.173,z,.61,.346,.43)
        box(paper,x-side*.308,y+.21,z,.013,.1,.23)
        box(black,x-side*.308,y+.09,z,.014,.042,.14)
      }
    }
    if(id==='offices'){
      clock(2.11,2.39,17.82)
      files(-2.58,1.49,3.54,7);files(2.05,1.49,10.23,5)
      for(const z of [4,12,16]){
        wire(-2.84,3.1,z,2.85,3.1,z+.45,.46)
        wire(-2.84,3.1,z+.18,2.85,3.1,z+.45,.69)
      }
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const z=2.5+i*4.3
        for(const offset of [-1.41,1.41])box(black,s*2.67,2.01,z+offset,.024,1.37,.023)
      }
    }
    if(id==='break'){
      board(-2.63,1.75,11.82,1.98,1.29);clock(2.48,2.39,11.82)
      for(const [x,z,m] of [[-2.12,4.32,tungsten],[2.13,8.29,cold]]){
        shade(x,2.92,z,h,m)
        wire(x,3.07,z,0,h-.05,z-.48,.42)
        for(const s of [-1,1]){
          for(const dz of [-1.12,1.12])box(black,x+s*.75,.22,z+.18+dz,.063,.44,.087)
          const u=x+s*.32,v=z+.13+s*1.05
          pipe(base,u,.94,v,u,1.14,v,.069)
          pipe(iron,u,1.14,v,u,1.21,v,.04)
          pipe(enamel,u,1.21,v,u,1.25,v,.037)
        }
      }
    }
    if(id==='dock'){
      shade(2.23,4.1,5.32,h,tungsten)
      for(let i=0;i<3;i++){
        const z=3+i*5
        for(let j=0;j<3;j++)box(cold,-6.69,4.26-j*.135,z,.042,.052,4.09)
        for(const s of [-1,1])for(let j=0;j<8;j++)
          box(j%2?black:timber,-6.48,.2+j*.34,z+s*2.18,.14,.34,.24).rotation.x=.32
      }
      for(let i=0;i<2;i++)wire(-1.5,4.78,2,1.5,4.75,9,1.54+i*.37)
    }
    if(id==='dye'){
      for(const [a,b,c,d] of r.collision){
        const x=(a+b)/2,z=(c+d)/2,s=Math.sign(x)
        pipe(iron,x,4.1,z-2,x,4.1,z+2,.052)
        for(const offset of [-1.9,1.9])pipe(black,x,4.1,z+offset,x,h,z+offset,.019)
        linen(x,4.1,z,3.65,1.27,Math.PI/2,z*10)
        for(const k of [-1,1]){
          pipe(iron,x-s*.79,.12,z+k*.7,x-s*.79,3.25,z+k*.7,.076)
          for(const y of [.21,1.18,2.65])pipe(enamel,x-s*.79,y,z+k*.7,x-s*.79,y+.14,z+k*.7,.118)
        }
        shade(x-s*1.65,4.14,z,h,z>10?bulb:cold)
      }
    }
    if(id==='boiler'){
      shade(-2,4.89,2.2,h,tungsten)
      for(const z of [5.38,6.27,9.74,10.61]){
        pipe(iron,-3.42,.16,z,-3.42,4.43,z,.139)
        for(const y of [.35,2.34,4.07])pipe(black,-3.42,y,z,-3.42,y+.13,z,.18)
      }
      for(const z of [7.32,8,8.68]){
        pipe(black,-3.58,3.32,z,-3.4,3.32,z,.245)
        pipe(paper,-3.39,3.32,z,-3.38,3.32,z,.187)
        box(enamel,-3.36,3.35,z,.025,.21,.027).rotation.x=z
      }
      for(const y of [.3,2.23,3.96])box(iron,-5.24,y,4.97,3.12,.17,.18)
      for(let i=0;i<7;i++)box(black,-5.23,1.21+i*.12,4.97,2.32,.069,.11)
      for(let i=0;i<5;i++)pipe(iron,-3.41,.42,7.09+i*.46,-2.86,.065,7.09+i*.46,.049)
    }
  }
  return {decorate,hallDetails,timber,enamel,cloth}
}
