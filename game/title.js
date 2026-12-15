import {preferences} from './settings'

const $=id=>document.getElementById(id)
export function titleMenu(scene,endings,start,crew){
  const welcome=$('welcome'),loading=$('loading'),name=$('playerName'),warning=$('warning')
  try{name.value=localStorage.getItem('greywater.name')||''}catch{}
  function archive(){
    let count=0
    const entries=Object.entries(endings).map(([key,[title,description]],index)=>{
      let seen=false
      try{seen=!!localStorage.getItem('greywater.ending.'+key)}catch{}
      const row=document.createElement('article'),heading=document.createElement('strong')
      heading.textContent='0'+(index+1)+'  /  '+(seen?title:'Undiscovered')
      row.append(heading)
      if(seen){
        count++
        const text=document.createElement('p')
        text.textContent=description
        row.append(text)
      }
      return row
    })
    $('endingList').replaceChildren(...entries)
    $('endingCount').textContent=count+' / '+entries.length
  }
  function play(action){
    name.value=name.value.trim()
    try{localStorage.setItem('greywater.name',name.value)}catch{}
    if(preferences.acknowledged)return action()
    warning.addEventListener('close',()=>{if(preferences.acknowledged)action()},{once:true})
    warning.showModal()
  }
  $('newGame').onclick=()=>play(start)
  $('crew').onclick=()=>play(crew)
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)$('newGame').click()}
  $('titleSettings').onclick=()=>$('settingsButton').click()
  $('guideButton').onclick=()=>$('guide').showModal()
  $('endingsButton').onclick=()=>$('endings').showModal()
  for(const button of welcome.querySelectorAll('nav button'))button.disabled=false
  let revision=0,until=0
  function home(message=''){
    revision++
    loading.hidden=true
    welcome.hidden=false
    $('boot').textContent=message
    archive()
  }
  function load(stage){
    revision++
    until=performance.now()+800
    $('loadStage').textContent=stage
    loading.hidden=false
    welcome.hidden=true
  }
  home()
  return {home,load,ready(){
    if(loading.hidden)load('Entering the mill')
    const current=revision
    scene.onAfterRenderObservable.addOnce(()=>{
      setTimeout(()=>{if(current===revision)loading.hidden=true},Math.max(0,until-performance.now()))
    })
  }}
}
