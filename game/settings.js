import {difficultyName} from './sim/balance.mjs'

const $=id=>document.getElementById(id)
const key='greywater.settings.v1'
const runs=new Map()
export const preferences={difficulty:'Normal',quality:'Medium',resolution:100,master:100,music:75,effects:90,ambience:85,ghost:80,sensitivity:100}

export function playtest({room,round,seed,players,difficulty,ghosts,...event}){
  if(!preferences.logging)return
  const id=room+'-'+round
  if(!runs.has(id))runs.set(id,{room,round,seed,players,difficulty,ghosts,events:[]})
  runs.get(id).events.push(event)
  $('downloadLog').disabled=false
}
function download(){
  const link=document.createElement('a')
  const json=JSON.stringify({version:1,units:'elapsed in real seconds, clock in game seconds since midnight',runs:[...runs.values()]},null,2)
  link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
  link.download='greywater-'+Date.now()+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export function configure(quality,scale){
  const menu=$('settings'),warning=$('warning')
  let saved={}
  try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
  $('cancelWarning').onclick=()=>warning.close()
  warning.oncancel=e=>e.preventDefault()
  $('acknowledge').onclick=()=>{preferences.acknowledged=true;save();warning.close()}
  function save(){
    const {logging,...persisted}=preferences
    try{localStorage.setItem(key,JSON.stringify(persisted))}catch{}
  }
  function update(id,value){
    const input=$(id)
    if(id==='difficulty')value=difficultyName(value)
    else if(id==='quality'){
      if(!['Low','Medium','High'].includes(value))value='Medium'
      quality(value)
    }else{
      input.value=value
      value=input.valueAsNumber
      input.nextElementSibling.value=value+'%'
      if(id==='resolution')scale(value)
    }
    input.value=value
    preferences[id]=value
    if(['master','music','effects','ambience','ghost'].includes(id))window.dispatchEvent(new Event('volume-change'))
  }
  for(const id of Object.keys(preferences)){
    update(id,saved[id]??preferences[id])
    $(id).oninput=e=>{update(id,e.target.value);save()}
  }
  preferences.acknowledged=!!saved.acknowledged
  const muteButtons=document.querySelectorAll('.muteAudio')
  function setMuted(muted){
    preferences.muted=muted
    for(const button of muteButtons){
      button.setAttribute('aria-pressed',String(muted))
      button.title=(muted?'Unmute':'Mute')+' (Shift+M)'
    }
    window.dispatchEvent(new Event('volume-change'))
  }
  function toggleMute(){setMuted(!preferences.muted);save()}
  setMuted(saved.muted===true)
  for(const button of muteButtons)button.onclick=toggleMute
  function toggle(){
    if(menu.open)return menu.close()
    document.exitPointerLock?.()
    window.dispatchEvent(new Event('settings-open'))
    menu.showModal()
  }
  $('settingsButton').onclick=$('closeSettings').onclick=toggle
  $('downloadLog').onclick=download
  function logging(on){
    preferences.logging=on
    $('logToggle').textContent=(on?'Stop log':'Start log')+' · V'
    $('recording').hidden=!on
    window.dispatchEvent(new Event('playtest-toggle'))
  }
  logging(false)
  $('logToggle').onclick=()=>logging(!preferences.logging)
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches?.('input,textarea,[contenteditable]')){
      e.preventDefault()
      if(!e.repeat)toggleMute()
      return
    }
    if(!$('welcome').hidden||!$('loading').hidden||warning.open||$('lobby').open||e.repeat)return
    if(e.code==='KeyO'){e.preventDefault();toggle()}
    if(e.code==='KeyV'){e.preventDefault();logging(!preferences.logging)}
  },true)
}
