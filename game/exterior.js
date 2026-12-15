import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {Vector3} from './babylon'
import {texture,random} from './textures'

// Project by sight line, not by window UV. The distant ridge stays aligned
// across all bays while nearby cables and mullions move past it.
export function exterior(scene,yard=false){
  const sky=new Texture('/assets/mill-horizon.png',scene)
  sky.wrapU=sky.wrapV=Texture.CLAMP_ADDRESSMODE
  sky.anisotropicFilteringLevel=4
  const horizon=new ShaderMaterial('valley',scene,{
    vertexSource:`
      attribute vec3 position;
      uniform mat4 world, worldViewProjection;
      varying vec3 point;
      void main(){
        point=(world*vec4(position,1.)).xyz;
        gl_Position=worldViewProjection*vec4(position,1.);
      }`,
    fragmentSource:`
      varying vec3 point;
      uniform vec3 cameraPosition;
      uniform sampler2D landscape;
      uniform float yard;
      void main(){
        vec3 ray=normalize(point-cameraPosition);
        float azimuth=atan(ray.z,-ray.x)-.17+yard*1.57;
        // Mirror the rear half of the panorama around the yard.
        float u=0.5+asin(sin(azimuth))/3.141593;
        float pitch=asin(clamp(ray.y,-1.,1.));
        float v=mix(.19,.23,yard)+pitch*mix(.96,.64,yard)+(cameraPosition.y-1.64)*.013;
        vec3 image=texture2D(landscape,vec2(u,clamp(v,.001,.999))).rgb;
        vec3 night=pow(image,vec3(1.85))*vec3(.64,.75,.79);
        night=mix(night,vec3(.026,.051,.089),smoothstep(.86,1.,v));
        night=mix(vec3(.002,.005,.008),night,smoothstep(-.06,.085,v));
        gl_FragColor=vec4(night,1.);
      }`
  },{attributes:['position'],uniforms:['world','worldViewProjection','cameraPosition','yard'],samplers:['landscape']})
  horizon.backFaceCulling=false
  horizon.setFloat('yard',yard?1:0)
  horizon.setTexture('landscape',sky)
  return horizon
}

export function glazing(scene){
  const rand=random(630)
  const grime=texture(scene,'rain on old glass',3072,640,(c,w,h)=>{
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
      if(rand()<.09)continue
      c.save()
      c.translate(x,y)
      c.beginPath();c.rect(0,0,128,128);c.clip()
      c.fillStyle='rgba(43,64,78,'+(.055+rand()*.1)+')'
      c.fillRect(0,0,128,128)
      const edge=c.createRadialGradient(64,64,31,64,64,85)
      edge.addColorStop(0,'#14212b00');edge.addColorStop(1,'#070f19a0')
      c.fillStyle=edge;c.fillRect(0,0,128,128)
      for(let i=0;i<85;i++){
        const a=rand()*128,b=rand()*128
        c.fillStyle='rgba(8,20,28,'+rand()*.18+')'
        c.fillRect(a,b,.4+rand()*1.4,rand()**3*60)
        c.fillStyle='#c0deea32';c.fillRect(a,b,1,1.3)
      }
      if(rand()<.11){
        c.beginPath()
        const a=rand()*128,b=rand()*128
        for(let k=0;k<6;k++){
          const angle=k*1.047+rand()*.86
          c.moveTo(a,b)
          for(let j=1;j<10;j++)c.lineTo(a+Math.cos(angle)*j*8+rand()*3,b+Math.sin(angle)*j*8+rand()*3)
        }
        c.strokeStyle='#b7d6e65e';c.lineWidth=.72;c.stroke()
      }
      c.restore()
    }
  })
  grime.hasAlpha=true
  return grime
}

export function serviceLine(silhouette,rod,box){
  const v=(x,y,z)=>new Vector3(x,y,z)
  for(const z of [-9,9,27,45]){
    rod(silhouette,v(-11,-1,z),v(-11,5.65,z),.086)
    box(silhouette,-11,5.2,z,1.67,.095,.1)
    for(const dx of [-.7,-.33,.67]){
      const x=-11+dx
      rod(silhouette,v(x,5.2,z),v(x,5.44,z),.038)
      if(z===45)continue
      const cable=t=>v(x,5.42-(dx+.05)*.12-(.78+dx*.25)*4*t*(1-t),z+t*18)
      for(let i=0;i<18;i++)rod(silhouette,cable(i/18),cable((i+1)/18),.013)
    }
  }
  for(let z=-5;z<42;z+=3.25)box(silhouette,-13,.67,z,.077,1.9,.074)
  for(const y of [1.24,1.49])box(silhouette,-13,y,17,.05,.041,48)
}
