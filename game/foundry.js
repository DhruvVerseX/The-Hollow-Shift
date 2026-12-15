import {Vector3 as V} from './babylon'

// The mill batcher merges each material once per chunk. All glow is emissive.
export function boilerRoom(r,{box,rod,wall,base,iron,black,bulb,ink}){
  const pipe=(m,x,y,z,X,Y,Z,d)=>rod(m,new V(x,y,z),new V(X,Y,Z),d)
  box(black,-5.32,2.43,8,3.1,4.86,6)
  for(const side of [-1,1]){
    box(iron,-3.81,2.38,8+side*1.95,.34,4.76,1.76)
    box(wall,-3.77,1.21,8+side*1.13,.32,2.42,.19)
    for(let j=0;j<8;j++)box(iron,-3.49,.23+j*.54,8+side*2.4,.086,.09,.09)
    pipe(iron,-5.2,4.8,8+side*1.45,-5.2,6,8+side*1.45,.48)
  }
  box(iron,-3.8,3.42,8,.36,2.56,2.25)
  box(iron,-3.78,.21,8,.35,.42,2.22)
  box(bulb,-3.73,1.26,8,.12,1.58,1.99)
  for(let j=0;j<9;j++)box(black,-3.65,1.27,7.14+j*.216,.06,1.57,.047)
  for(let j=0;j<12;j++)box(ink,-3.609,2.61,7.1+j*.16,.044,.23,.084).rotation.x=.48
  for(const z of [2.1,3.1,12.3,13.3]){
    pipe(iron,-5.4,.1,z,-5.4,5.15,z,.21)
    for(const y of [.32,1.97,4.75])pipe(black,-5.4,y,z,-5.4,y+.14,z,.28)
    pipe(iron,-5.4,5.15,z,6.3,5.15,z,.21)
    pipe(iron,6.3,5.15,z,6.3,.2,z,.21)
    pipe(iron,-5.4,1.72,z,-4.76,1.72,z,.08)
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6,b=a+Math.PI/6
      pipe(base,-4.76,1.72+.34*Math.cos(a),z+.34*Math.sin(a),-4.76,1.72+.34*Math.cos(b),z+.34*Math.sin(b),.043)
    }
    box(base,-4.76,1.72,z,.06,.67,.048)
  }
  // Ribbed alternator, pressure tank and electrical cabinet.
  box(iron,4.55,.26,8,3.7,.52,4)
  pipe(base,4.4,1.29,6.12,4.4,1.29,9.88,.84)
  for(let i=0;i<14;i++)pipe(iron,4.4,1.29,6.2+i*.26,4.4,1.29,6.26+i*.26,.91)
  box(base,3.12,1.22,8,.74,1.4,2.19)
  for(let i=0;i<6;i++)box(i===0?bulb:black,2.73,1.62,7.3+i*.28,.04,.11,.11)
  for(let i=0;i<8;i++)box(black,2.73,.81+i*.076,8,.06,.04,1.6)
  pipe(iron,5,.1,13,5,2.98,13,1)
}

export function gatehouse(r,{box,iron,wall,black,base,glass,cold,ink,bulb}){
  box(glass,0,4,.14,14,8,.02)
  box(glass,0,7.96,9,14,.04,18)
  for(const s of [-1,1]){
    box(glass,s*6.86,4,9,.03,8,18)
    // Close the fence against each gate post along the solid south boundary.
    box(wall,s*4.8,.34,.4,4.2,.68,.38)
    box(iron,s*4.8,.69,.4,4.2,.08,.44)
    for(const y of [.89,2.49])box(black,s*4.8,y,.43,4.2,.085,.095)
    for(let i=0;i<20;i++){
      const x=s*(2.82+.206*i)
      box(black,x,1.68,.42,i%5?.038:.077,2.02,.067)
    }
    box(wall,s*2.52,2,.3,.47,4,.65)
    box(bulb,s*2.52,3.78,.66,.24,.19,.14)
    for(let j=0;j<10;j++)box(black,s*(.12+j*.22),1.67,.34,.055,3.34,.12)
    for(const y of [.19,1,2.84,3.19])box(iron,s*1.17,y,.34,2.3,.096,.12)
    box(iron,s*1.17,1.9,.38,.085,2.86,.083).rotation.z=s*.81
    for(let i=0;i<8;i++)box(ink,s*1.85,.009,1.7+i*1.85,.072,.009,1.09)
    for(let i=0;i<9;i++)box(black,6.74*s,1.35,1+i*2,.105,2.7,.105)
    for(const y of [.35,1.8,2.6])box(iron,6.73*s,y,9,.071,.072,18)
  }
  box(black,0,3.55,.26,4.62,.95,.3)
  box(base,-4.7,1.74,11,4.2,3.48,6)
  box(black,-4.7,3.58,11,4.56,.21,6.42)
  for(let j=0;j<6;j++){
    box(black,-2.58,2.14,8.58+j*.95,.05,1.28,.87)
    box(black,-2.51,2.14,8.58+j*.95,.08,.074,.96)
  }
  for(let j=0;j<4;j++)box(black,-6.23+j,2.14,14.04,.89,1.28,.04)
  for(const [x,z,h] of [[4.6,5.5,1.7],[3.74,13.5,2.5]]){
    box(base,x,h/2,z,2.5,h,3)
    for(const end of [-1,1]){
      for(let i=0;i<9;i++)box(iron,x-1.14+i*.285,h/2,z+end*1.5,.177,h-.18,.084)
      for(const y of [.09,h-.09])box(black,x,y,z+end*1.5,2.5,.18,.12)
    }
    for(let i=0;i<8;i++)box(black,x-1.26,h/2,z-1.3+i*.37,.09,h,.07)
  }
}

export function dyeHouse(r,{rod,box,iron,base,black,ink,cold}){
  for(const [a,b,c,d] of r.collision){
    const x=(a+b)/2,z=(c+d)/2
    const pipe=(m,y,h,radius)=>rod(m,new V(x,y,z),new V(x,h,z),radius)
    pipe(base,.06,3,.94);pipe(black,3,3.06,.85)
    for(const y of [.15,.38,1.8,2.85,3])pipe(iron,y,y+.09,.98)
    pipe(iron,2.85,5.12,.16)
    rod(iron,new V(x,5,z),new V(0,5,z),.16)
    box(cold,x-Math.sign(x)*.95,1.45,z,.04,.9,.085)
    for(let i=0;i<5;i++)box(ink,x-Math.sign(x)*.96,1.1+i*.17,z,.05,.024,.19)
  }
  for(const side of [-1,1]){
    box(iron,side*.82,.034,9,.07,.065,18)
    box(ink,side*.76,.034,9,.06,.01,18)
    rod(iron,new V(side*.37,5,0),new V(side*.37,5,18),.15)
  }
  for(let i=0;i<108;i++)box(black,0,.016,.08+i/6,1.48,.026,.11)
  for(const [a,b,c,d,x,z] of r.water){
    rod(iron,new V(x,0,z),new V(x,1.27,z),.075)
    rod(iron,new V(x,1.25,z),new V(Math.sign(x)*6.9,1.25,z),.075)
    for(let i=0;i<12;i++){
      const pt=t=>new V(x+.31*Math.cos(t),1.29+.31*Math.sin(t),z-.12)
      rod(ink,pt(i*Math.PI/6),pt((i+1)*Math.PI/6),.042)
    }
    box(iron,x,1.29,z-.12,.06,.6,.055)
    box(iron,x,1.29,z-.12,.6,.06,.055)
    for(let i=0;i<7;i++)box(black,a+.36,.022,c+.15+i*.06,.47,.02,.04)
  }
}
