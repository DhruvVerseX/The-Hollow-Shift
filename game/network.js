import {movementMap,SEARCH,DOWN} from './sim/cell.mjs'
import {titleMenu} from './title'
import {difficulties} from './sim/balance.mjs'
import {preferences,playtest} from './settings'
import {foreman} from './sim/foreman.mjs'
import {Client} from 'colyseus.js'
import {movePlayer} from './sim/move.mjs'
import {DT} from './sim/fixed.mjs'
import {crewModels} from './crew'
import {buildWorld,syncDoors,routes} from './sim/world.mjs'
import {resolveRun} from './sim/listener.mjs'
import {doorGain} from './sim/noise.mjs'
import {clockText} from './debug'

const endings={
  leave:['Silence','At dawn the mill is demolished. The night shift stays missing. Nothing changes.'],
  burn:['Ashes','The last signature turns to ash. For the first time in a year, the Hollow are free.'],
  take:['Bound','The broker pays the crew in full. One name appears on the next shift. The carrier is bound.']
}
const farewell={
  'punch-in':'Walter — “Clock me out.”',listener:'Greta — “All clear.”',
  echo:'Lila — “You can hang up now.”',dyer:'Tomas — “I can feel the sun.”',
  foreman:'Harlow — “Open the gates.”',absent:'The clerk — “Leave my line blank.”'
}
function epilogue(s){
  if(s.ending==='leave')return 'By noon only the clock tower remains. The paper calls it a walkout again. Nobody prints the names.'
  if(s.ending==='take')return 'The broker leaves cash under the gate. At ten that night the carrier wakes to the sound of a time clock. A new line in the ledger bears their name.'
  return ['The Hollow are released. For the first time, each voice answers only once.',...s.roster.split(',').map(id=>farewell[id])].join('\n')
}
function recordEnding(id){
  try{
    localStorage.setItem('greywater.ending.'+id,'seen')
    return Object.keys(endings).filter(k=>localStorage.getItem('greywater.ending.'+k)).length+' / 3 endings seen'
  }catch{return 'Shift complete'}
}
const $=id=>document.getElementById(id)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const now=()=>performance.now()
function interpolate(a,b,t){
  if(!a||Math.hypot(a.x-b.x,a.z-b.z)>2)return b
  const angle=b.yaw-a.yaw
  return {...b,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,
    yaw:a.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*t}
}

export function multiplayer(scene,cam,actions,audio,model){
  const endpoint=document.querySelector('main').dataset.server||
    (location.protocol==='https:'?'wss://'+location.host:'ws://'+location.hostname+':2567')
  const client=new Client(endpoint)
  const lobby=$('lobby'),team=$('team'),network=$('network'),caught=$('caught')
  const peers=crewModels(scene)
  let world,configs,item=0,room,state,local,seq=0,acc=0,noise=false,pending=[],history=[],joining=false,retrying=false
  let ping=0,rx=0,tx=0,corrections=0,error=0,previousTick=0,lastSample=now()
  let renderedLabel=''
  let latest=-1,epoch=0,previousInput='',lastSend=0
  const cacheKey='mill:'+endpoint
  const latency=()=>Number($('delay').value)
  const lost=()=>Math.random()*100<Number($('loss').value)
  const host=()=>room&&state?.host===room.sessionId
  const me=()=>state?.players[room?.sessionId]
  const showMessage=text=>{$('message').textContent=text}
  const toggle=()=>{if(room)network.hidden=!network.hidden}
  for(const id of ['delay','loss']){
    const control=$(id)
    control.oninput=()=>{control.nextElementSibling.value=control.value+(id==='delay'?' ms':'%')}
  }
  function send(type,payload){
    const active=room
    const run=()=>{if(active===room&&active?.connection.isOpen)active.send(type,payload)}
    if(latency())setTimeout(run,latency())
    else run()
  }
  function display(s){
    const crew=Object.entries(s.players)
    if(s.phase==='lobby'){
      if($('welcome').hidden)menu.home()
      if(!lobby.open)lobby.showModal()
      $('match').hidden=true;$('roster').hidden=false
      $('roomCode').textContent=room.roomId
      $('members').textContent=crew.map(([id,p])=>p.name+(id===s.host?' · HOST':'')+
        (id===room.sessionId?' · YOU':'')+(!p.connected?' · OFFLINE':'')).join('\n')
      const full=crew.filter(([,p])=>p.connected).length>=2
      $('startRoom').disabled=!host()||!full
      showMessage(!full?'Waiting for a second player':host()?'Crew ready':'Waiting for host')
      return
    }
    if(lobby.open)lobby.close()
    if(team.hidden)$('hudMenu').setAttribute('aria-expanded','false')
    team.hidden=false
    if(s.phase==='arrival')return
    const other=crew.filter(([id])=>id!==room.sessionId).map(([,p])=>!p.connected?'Offline':p.cell?'Captured':p.out?'Out':'Live')
    const count=crew.filter(([,p])=>p.connected&&!p.out).length+Number(!!s.ghosts.absent)
    const label=room.name==='solo'?'Solo · '+clockText(s.seconds):
      room.roomId+' · '+clockText(s.seconds)+' · '+(other.join('/')||'Alone')+(host()?' · Host':'')
    $('activeDifficulty').textContent=s.difficulty
    const dead=(me().out&&me().cell<SEARCH)||s.phase!=='running'
    caught.classList.toggle('abducted',me().cell===DOWN&&s.phase==='running')
    const key=label+count+s.phase+dead+s.paused+host()
    if(renderedLabel===key)return
    renderedLabel=key
    $('freeze').disabled=!host()||dead
    $('freeze').textContent=s.paused?(host()?'Resume ghost':'Ghost stopped'):(host()?'Stop ghost':'Ghost active')
    team.querySelector('span').textContent=label+' · '+count+' present'
    const ending=endings[s.ending]
    const dawn=s.phase==='dawn'
    caught.dataset.outcome=ending?'ending':dawn?'dawn':'death'
    caught.dataset.story=s.ending||''
    $('summary').textContent=ending||dawn?me().name+' · '+s.difficulty+' · '+clockText(s.seconds):''
    if(dead) caught.querySelector('small').textContent=ending?recordEnding(s.ending):dawn?'Greywater Mill':''
    caught.querySelector('h2').textContent=ending?.[0]??(dawn?'Dawn':'YOU DIED')
    if(dead&&!document.body.classList.contains('lost'))document.exitPointerLock?.()
    document.body.classList.toggle('lost',dead)
    caught.querySelector('p').textContent=ending?epilogue(s):dawn?'Time ran out. Restarting shortly.':''
    $('retry').hidden=!host()
  }
  function accept(snapshot){
    if(!room||!snapshot.players[room.sessionId]||snapshot.tick<latest)return
    const entering=!state&&room.name==='solo'&&!retrying&&!local&&snapshot.tick<20
    const fresh=!state||snapshot.round!==state.round||!local
    const arrived=state?.phase==='arrival'&&snapshot.phase==='running'
    state=snapshot;latest=state.tick
    const player=me()
    if(state.phase!=='lobby'){
      if(fresh){
        menu.ready()
        world=buildWorld(state.seed,difficulties[state.difficulty])
        configs=Object.fromEntries(routes(world,resolveRun(Object.keys(state.ghosts).filter(id=>id!==foreman.id))).map(g=>[g.id,g]))
        pending=[];history=[];acc=0;seq=player.ack;previousInput=''
        if(!entering){noise=false;item=0;actions.resetInput();actions.setPose(player)}
        actions.clear()
        cam.position.x=player.x;cam.position.z=player.z
        $('status').hidden=!!document.pointerLockElement
        $('status').textContent=matchMedia('(pointer:coarse)').matches?'Swipe to look':'Click to look'
      }
      if(!fresh&&(arrived||player.warp!==local.warp)){
        if(player.cell!==local.cell||arrived){actions.clear();noise=false;item=0;acc=0}
        pending=[];history=[];actions.resetInput();actions.setPose(player)
        cam.position.x=player.x;cam.position.z=player.z
      }
      world.dry=state.dry;world.dark=state.dark;world.furnaceOpen=state.furnaceOpen
      syncDoors(world,state.doors)
      pending=pending.filter(i=>i.seq>player.ack)
      const reconciled={...player}
      for(const i of pending)movePlayer(reconciled,i,DT,movementMap(reconciled,world))
      if(!fresh){
        error=Math.hypot(reconciled.x-local.x,reconciled.z-local.z)
        if(error>.015)corrections++
      }
      local=reconciled
      history.push({...state,time:now()})
      if(history.length>12)history.shift()
    }
    display(state)
  }
  window.addEventListener('playtest-toggle',()=>{if(room?.connection.isOpen)room.send('logging',preferences.logging)})
  function attach(next){
    room=next;retrying=false;local=null;latest=-1;previousTick=0
    rx=tx=corrections=error=0;lastSample=now()
    try{sessionStorage.setItem(cacheKey,next.reconnectionToken)}catch{}
    const socket=next.connection.transport.ws
    socket.addEventListener('message',e=>{rx+=e.data.byteLength||0})
    const write=next.connection.send.bind(next.connection)
    next.connection.send=data=>{tx+=data.byteLength;write(data)}
    let revision=0,applied=0
    next.onStateChange(s=>{
      // Always decode Colyseus deltas in order. Impair only presentation snapshots.
      const snapshot=s.toJSON(),version=++revision
      if(local&&snapshot.phase==='running'&&snapshot.round===state.round&&lost())return
      const deliver=()=>{
        if(next===room&&version>applied&&!retrying){applied=version;accept(snapshot)}
      }
      if(latency())setTimeout(deliver,latency())
      else deliver()
    })
    next.onMessage('playtest',e=>{if(next===room)playtest(e)})
    if(preferences.logging)next.send('logging',true)
    next.onMessage('event',e=>{
      setTimeout(()=>{
        if(room!==next)return
        if(e.type==='cell'){audio.play(e);return}
        if(me()?.cell>=SEARCH)return
        if(e.type==='noise'||e.type==='tap'||e.type==='drip'||e.type==='reserve')actions.cue(e)
        if(['noise','foley','tap','bell','punch','heavy','trip','crackle','drip','rattle','reserve'].includes(e.type)){
          const own=e.source===next.sessionId&&!e.copy&&e.kind!=='impact'
          if(own){
            actions.interact(e)
            audio.play({...e,x:undefined})
          }
          else audio.play(e,cam,e.x===undefined||e.kind==='radio'?1:doorGain(world,cam.position,e))
        }
      },latency())
    })
    next.onMessage('pong',t=>{ping=Math.round(now()-t+latency())})
    next.onLeave(async()=>{
      if(room!==next)return
      retrying=true;renderedLabel=''
      if(!lobby.open)menu.load('Reconnecting')
      const key=epoch
      team.querySelector('span').textContent='Reconnecting…'
      showMessage('Reconnecting…')
      const deadline=now()+19500
      while(now()<deadline&&epoch===key){
        await wait(650)
        if(epoch!==key)return
        try{
          const replacement=await client.reconnect(next.reconnectionToken)
          if(epoch!==key){replacement.leave();return}
          attach(replacement)
          return
        }catch{/* retry while the room still holds the seat */}
      }
      if(epoch===key){
        leave()
        lobby.showModal()
        showMessage('Connection expired. Create or join another room.')
      }
    })
    if(next.state?.players?.has(next.sessionId))accept(next.state.toJSON())
  }
  async function join(code,solo=false){
    if(joining)return
    joining=true;audio.enable()
    if(solo)menu.load('Entering the mill')
    const name=$('playerName').value
    const key=++epoch
    showMessage('Connecting…')
    try{
      const params=new URLSearchParams(location.search)
      const next=await (solo?client.create('solo',{name,story:true,difficulty:preferences.difficulty,seed:params.has('seed')?Number(params.get('seed')):undefined,clock:Number(params.get('clock'))}):
        code?client.joinById(code,{name}):client.create('mill',{name,story:true,difficulty:preferences.difficulty}))
      if(epoch!==key){next.leave();return}
      attach(next)
    }catch{
      if(epoch===key&&solo){
        document.exitPointerLock?.()
        return menu.home('Cannot reach the game server. Try again.')
      }
      if(epoch===key)showMessage(code?'Room unavailable. Check the code and try again.':'Cannot reach the game server.')
    }finally{if(epoch===key)joining=false}
  }
  function leave(){
    epoch++;joining=false
    try{sessionStorage.removeItem(cacheKey)}catch{}
    $('hudMenu').setAttribute('aria-expanded','false')
    menu.home()
    renderedLabel='';noise=false;item=0
    const old=room
    $('activeDifficulty').textContent='None'
    room=state=local=null;retrying=false
    if(old?.connection.isOpen)old.leave()
    history=[];peers({},'')
    team.hidden=network.hidden=$('roster').hidden=true
    $('match').hidden=false;$('retry').hidden=false
    showMessage('');lobby.close();actions.solo()
  }
  const menu=titleMenu(scene,endings,()=>join(null,true),()=>{audio.enable();lobby.showModal()})
  // Reloads can reclaim a reserved seat. A fresh tab always has its own choice.
  if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
    try{
      const saved=sessionStorage.getItem(cacheKey)
      if(saved){
        const key=++epoch
        lobby.showModal();showMessage('Rejoining room…');joining=true
        client.reconnect(saved).then(next=>{
          if(epoch===key)attach(next)
          else next.leave()
        }).catch(()=>{
          if(epoch===key){sessionStorage.removeItem(cacheKey);showMessage('Seat expired. Join another room.')}
        }).finally(()=>{joining=false})
      }
    }catch{}
  }
  $('exitShift').onclick=leave
  $('createRoom').onclick=()=>join()
  $('joinRoom').onsubmit=e=>{
    e.preventDefault()
    const code=$('code').value.trim().toUpperCase()
    if(!/^[A-Z2-9]{6}$/.test(code)){showMessage('Enter the six-character room code.');return}
    join(code)
  }
  $('freeze').onclick=()=>{if(host())send('pause',!state.paused)}
  $('startRoom').onclick=()=>send('start')
  $('netToggle').onclick=toggle
  $('back').onclick=$('leave').onclick=leave
  lobby.oncancel=e=>{e.preventDefault();leave()}
  setInterval(()=>{
    if(!room||retrying)return
    send('ping',now())
    const seconds=(now()-lastSample)/1000
    const tick=state?.tick??0
    network.querySelector('pre').textContent=[
      'PING '+ping+' ms    TICK '+Math.round((tick-previousTick)/seconds)+' Hz',
      'IN '+Math.round(rx/seconds)+' B/s   OUT '+Math.round(tx/seconds)+' B/s',
      'CORRECTIONS '+corrections+'   '+error.toFixed(3)+' m'
    ].join('\n')
    previousTick=tick;lastSample=now();rx=tx=0
  },1000)
  function frame(dt){
    if(!local||retrying||!state||!history.length)return
    const active=(!me().out||me().cell>=SEARCH)&&state.phase==='running'
    if(active){
      acc+=dt
      while(acc>=DT){
        acc-=DT
        const sample=actions.sample()
        const signature=[sample.yaw,sample.pitch,sample.crouched,sample.light,sample.hold,sample.swap].join(',')
        // A movement command lasts one tick. Idle clients only need an occasional
        // refresh so a dropped light/crouch change can still be acknowledged.
        if(!noise&&!item&&!sample.hold&&!sample.swap&&!sample.a&&!sample.b&&signature===previousInput&&now()-lastSend<450)continue
        if(pending.length>=128){acc=0;break}
        previousInput=signature;lastSend=now()
        const input={...sample,seq:++seq}
        pending.push(input);movePlayer(local,input,DT,movementMap(local,world))
        if(!lost())send('input',[state.round,seq,input.a,input.b,input.yaw,input.pitch,+input.crouched,+input.light,+noise+(input.sprint?2:0)+item+(input.hold?16:0)+(input.swap?32:0)+64*input.slot])
        noise=false;item=0
      }
      const ahead={...local}
      movePlayer(ahead,actions.sample(),acc,movementMap(ahead,world))
      const smoothing=error>.015?1-Math.exp(-dt*22):1
      cam.position.x+=(ahead.x-cam.position.x)*smoothing
      cam.position.z+=(ahead.z-cam.position.z)*smoothing
    }
    if(state.phase==='arrival')return {sequence:'arrival'}
    const time=now()-100
    while(history.length>2&&history[1].time<=time)history.shift()
    const a=history[0],b=history[1]??a
    const t=Math.max(0,Math.min(1,(time-a.time)/Math.max(1,b.time-a.time)))
    const players={}
    for(const [id,p] of Object.entries(b.players))players[id]=interpolate(a.players[id],p,t)
    const extra=b.ghosts.absent
    const crew=extra?{...players,extra:{...interpolate(a.ghosts.absent,extra,t),connected:true,extra:true,light:true,pitch:0}}:players
    peers(crew,room.sessionId,actions.visible)
    const ghosts=Object.entries(b.ghosts).map(([id,value])=>{
      const g=interpolate(a.ghosts[id],value,t)
      g.config=id===foreman.id?foreman:configs[id];g.active=g.state!=='Idle'
      return g
    })
    const can=interpolate(a.can,b.can,t)
    if(a.can.airborne&&b.can.airborne)can.y=a.can.y+(b.can.y-a.can.y)*t
    const view={world,pages:state.pages,run:room.roomId+'-'+state.round,roster:state.roster,tension:state.tension,ending:state.ending,items:Object.values(state.items),stage:state.stage,fuses:state.fuses,dawn:state.dawn,phase:state.phase,paused:state.paused,seconds:state.seconds,ghosts,can,players,localId:room.sessionId,player:local}
    if(state.phase==='running'&&local.cell>=SEARCH){
      view.sequence='cell'
      view.tick=state.tick
    }
    model(view,dt)
    return view
  }
  return {get active(){return !!room||joining||lobby.open},frame,toggle,
    solo(){if(!room&&!joining&&!lobby.open)join(null,true)},
    arrived:()=>send('arrived'),
    debugKey(key){if(room?.name==='solo')send('debug',key)},
    tool(action){if(state?.phase==='running')send('tool',action)},
    drop(){item=128},
    use(){item=4},
    throw(){if(room&&state?.can?.holder===room.sessionId)item=8},
    restart(){if(!room){join(null,true);return}if(host())send('restart')},noise(){noise=true},lost:()=>me()?.out&&me()?.cell<SEARCH}
}
