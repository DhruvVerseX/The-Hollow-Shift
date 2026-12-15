import {archive,placeArchive,findPage,collect} from './sim/archive.mjs'
import {MeshBuilder,StandardMaterial,Color3} from './babylon'

const $=id=>document.getElementById(id)
const key='greywater.files.1'
export function journal(scene,mill,audio,read){
  const dialog=$('journal'),prompt=$('read'),index=$('fileList')
  let save={night:1,ids:[]},run,chapter,layout,mask=0,world
  try{
    const raw=JSON.parse(localStorage.getItem(key))
    if(Number.isInteger(raw?.night)&&raw.night>=1&&raw.night<=6&&Array.isArray(raw.ids))
      save={...raw,ids:raw.ids.filter(i=>Number.isInteger(i)&&archive[i])}
  }catch{}
  const props=[]
  const paint=(name,r,g,b)=>{
    const m=new StandardMaterial(name,scene)
    m.disableLighting=true;m.emissiveColor=new Color3(r,g,b);return m
  }
  const paper=paint('carbon paper',.84,.71,.41),steel=paint('deck',.09,.16,.18),light=paint('deck light',1,.29,.04)
  function block(w,h,d,m){
    const box=MeshBuilder.CreateBox(m.name,{width:w,height:h,depth:d},scene)
    box.material=m;return box
  }
  for(let i=0;i<4;i++){
    const deck=i===3
    const m=deck?block(.65,.32,.38,steel):block(.32,.016,.42,paper)
    for(let j=0;j<3;j++){
      const line=block(deck?.105:.22,.012,deck?.095:.018,deck?(j?paper:light):steel)
      line.parent=m;line.position.set(deck?(j-1)*.15:0,deck?.17:.012,deck?0:.12-j*.055)
    }
    props.push(m)
  }
  function hide(){
    for(const m of props)m.setEnabled(false)
    $('journalButton').hidden=prompt.hidden=true
    if(dialog.open)dialog.close()
    audio.eject()
  }
  hide()
  function select(id){
    audio.eject()
    const item=archive[id]
    $('fileName').textContent=item?.title??'No files yet'
    $('fileText').textContent=item?.text??'Look for folded memos and the cassette deck in the Break Room.'
    $('playTape').hidden=!item?.tape
    $('playTape').textContent='Play cassette'
    $('playTape').onclick=async()=>{
      if(!await audio.cassette(item.night))$('playTape').textContent='Audio unavailable'
    }
    for(const node of index.children)node.setAttribute('aria-pressed',String(node.value===String(id)))
  }
  function open(){
    if(dialog.open)return dialog.close()
    if($('journalButton').hidden||document.querySelector('dialog[open]'))return
    document.exitPointerLock?.();window.dispatchEvent(new Event('settings-open'))
    index.replaceChildren()
    for(const id of save.ids){
      const f=archive[id],button=document.createElement('button')
      button.textContent='0'+f.night+' / '+f.title;button.value=id;button.onclick=()=>select(id)
      index.append(button)
    }
    $('night').textContent='Night '+chapter+'   /   '+save.ids.length+' of 24 files'
    select(save.latest??save.ids.at(-1));dialog.showModal()
  }
  $('journalButton').onclick=open
  $('fileClose').onclick=()=>dialog.close()
  dialog.onclose=()=>audio.eject()
  prompt.onclick=read
  window.addEventListener('keydown',e=>{
    if(e.repeat||document.querySelector('dialog[open]'))return
    if(e.code==='Tab'&&!$('journalButton').hidden){e.preventDefault();open()}
    if(e.code==='Digit8'&&!prompt.hidden)read()
  })
  function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
  function draw(v){
    if(v.world!==world){
      world=v.world;layout=placeArchive(world);mask=0;run=v.run
      chapter=save.completed===run?save.lastChapter:save.night
      $('journalButton').textContent='Journal · Tab'
    }
    if(mask!==v.pages){
      const added=v.pages&~mask
      save.ids=collect(save.ids,v.pages,chapter);mask=v.pages
      const latest=layout.find(l=>added&(1<<l.index))
      if(latest){
        save.latest=(chapter-1)*4+latest.index
        $('journalButton').textContent='Filed · '+archive[save.latest].title+' · Tab'
        if(latest.tape)audio.cassette(chapter)
      }
      persist()
    }
    if(v.phase!=='running'&&save.completed!==run){
      save.completed=run;save.lastChapter=chapter;save.night=Math.min(6,chapter+1);persist()
      if(dialog.open)dialog.close()
    }
    $('journalButton').hidden=v.phase!=='running'
    const page=findPage(world,v.player,layout,mask)
    prompt.hidden=!page||v.player.out||v.phase!=='running'
    if(page)prompt.textContent=page.tape?'8 · Play deck':'8 · File note'
    for(const l of layout){
      const m=props[l.index]
      m.position.set(l.x,l.tape?.16:.018,l.z)
      m.setEnabled(mill.inView(l)&&(l.tape||!(mask&(1<<l.index))))
    }
  }
  return {draw,hide}
}
