import Title from './title'
import Script from 'next/script'

function MuteButton(){
  return <button type="button" className="muteAudio" aria-label="Mute game audio" aria-pressed="false" aria-keyshortcuts="Shift+M" title="Mute (Shift+M)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z"/>
      <path className="waves" d="M16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>
      <path className="silent" d="m16 10 5 5m0-5-5 5"/>
    </svg>
  </button>
}

export default function Hall() {
  return <main data-server={process.env.NEXT_PUBLIC_GAME_URL || ''}>
    <Title><MuteButton/></Title>
    <canvas id="view" aria-label="Weaving Hall, click for mouse look" />
    <section id="arrival" hidden>
      <p id="caption" role="status"/>
      <button id="skip">Skip <kbd>Space</kbd></button>
    </section>
    <button id="cellLeave">Exit shift</button>
    <section id="cell" hidden>
      <div id="tumbler" hidden><div id="pins"/><div id="track"><div id="zone"/><div id="needle"/></div></div>
      <button id="pickAction"><kbd>E</kbd> <span id="cellHint"/></button>
    </section>
    <header>
      <div className="location">Weaving Hall</div>
    </header>
    <aside>
      <MuteButton/>
      <button id="settingsButton" aria-label="Settings" title="Settings (O)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2"/><circle cx="14" cy="17" r="2"/></svg>
      </button>
      <button id="hudMenu" aria-label="Shift details" title="Shift details" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
      <span id="fps" hidden/>
    </aside>
    <small id="recording" hidden>● Recording · V</small>
    <dialog id="warning" aria-labelledby="warningTitle">
      <div className="place"><i/> Greywater Mill / Safety</div>
      <h2 id="warningTitle">Photosensitivity warning</h2>
      <p>This game contains flickering lights, sudden changes in brightness and moving grain. There are sudden close-up scares and loud screams. Your device’s reduced motion setting disables these close-ups. These effects may trigger seizures or discomfort. Stop playing if you feel unwell.</p>
      <button id="cancelWarning">Back</button>
      <button id="acknowledge">Continue</button>
    </dialog>
    <dialog id="settings" aria-labelledby="settingsTitle">
      <div className="place"><i/> Greywater Mill / Controls</div>
      <MuteButton/>
      <h2 id="settingsTitle">Shift settings</h2>
      <label>New room difficulty<select id="difficulty">{['Relaxed','Normal','Hard'].map(v=><option key={v}>{v}</option>)}</select></label>
      <small>Current room · <span id="activeDifficulty">None</span></small>
      <label>Quality<select id="quality">{['Low','Medium','High'].map(v=><option key={v}>{v}</option>)}</select></label>
      {Object.entries({resolution:'Resolution scale',master:'Master',music:'Music',ambience:'Environment',effects:'Effects',ghost:'Ghost / screams',sensitivity:'Look sensitivity'}).map(([id,name])=>
        <label key={id}>{name}<input id={id} type="range" min={id==='resolution'?50:id==='sensitivity'?10:0} max={id==='resolution'?100:id==='sensitivity'?250:100}/><output/></label>)}
      <div><button id="logToggle"/><button id="downloadLog" disabled>Download JSON</button></div>
      <p>Live shifts continue while this menu is open. Download your playtest before reloading.</p>
      <button id="closeSettings">Done · O</button>
    </dialog>
    <div id="chemistry"/>
    <section id="comms" hidden aria-label="Crew radio">
      <div id="transmission" role="status"/>
      <div id="scan" hidden><meter max="100" aria-label="Sound level"/><b/></div>
      <button id="radioButton">Radio · Z</button><button id="recorder">Recorder · Q</button>
      <div id="dial" hidden>
        {['Here','Need help','Fuse found','Danger','Check in'].map((m,i)=>
          <button key={m} data-radio={i}>{i+3} · {m}</button>)}
        <div id="codes"/>
      </div>
    </section>
    <button id="journalButton" hidden>Journal · Tab</button>
    <button id="read" hidden>8 · File note</button>
    <dialog id="journal" aria-label="Crew journal">
      <div className="place" id="night"/>
      <h2>Shift journal</h2>
      <nav id="fileList"/>
      <article><h3 id="fileName"/><p id="fileText"/><button id="playTape" hidden>Play cassette</button></article>
      <button id="fileClose">Return · Esc</button>
    </dialog>
    <div className="dot"/>
    <div id="status" role="status">Entering the mill…</div>
    <section id="mission" hidden>
      <strong id="goal"/><span id="remaining"/>
    </section>
    <div id="kit" hidden>
      <div id="pack"><button id="slot0"/><button id="slot1"/><span id="charge"/><button id="drop" hidden>Del · Drop</button></div>
      <button id="swap" hidden>Hold X · Swap battery</button>
      <progress id="work" hidden max="100" aria-label="Interaction progress"/>
      <div><meter min="0" max="100" value="100" aria-label="Stamina"/></div>
      <button id="run">Sprint</button>
      <button id="useCan">E · Pick up can</button>
      <button id="toss" hidden>Throw</button>
    </div>
    <div id="stick"><div/></div>
    <button id="lamp" aria-label="Flashlight" aria-pressed="true">
      <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 9h11l5-4h3v14h-3l-5-4H2zM13 9v6M25 12h6M24 7l5-3m-5 13 5 3"/></svg>
      <i/>
    </button>
    <canvas id="radar" width="536" height="992" hidden aria-label="Patrol debug map" />
    <button id="duck" aria-pressed="false">Crouch</button>
    <section id="caught" aria-labelledby="resultTitle">
      <div className="result">
        <div role="status" aria-live="polite">
          <small/>
          <h2 id="resultTitle"/>
          <p/>
        </div>
        <div id="summary"/>
        <div className="resultActions">
          <button id="retry">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 4v6h6M4 10a8.4 8.4 0 1 1 .8 6"/>
            </svg>
            Retry <kbd>R</kbd>
          </button>
          <button id="exitShift">Main menu</button>
        </div>
      </div>
    </section>
    <dialog id="lobby" aria-label="Crew lobby">
      <div className="place"><i/> Greywater Mill / Personnel</div>
      <h2>Multiplayer</h2>
      <div id="match">
        <button id="createRoom">Create room</button>
        <form id="joinRoom">
          <input id="code" maxLength="6" placeholder="Room code" aria-label="Room code" autoComplete="off" required/>
          <button>Join</button>
        </form>
      </div>
      <div id="roster" hidden>
        <small>Room code</small>
        <strong id="roomCode"/>
        <div id="members"/>
        <button id="startRoom" disabled>Start shift</button>
      </div>
      <p id="message" role="status"/>
      <button id="back">Main menu</button>
    </dialog>
    <div id="team" hidden><span/><button id="freeze">Stop ghost</button><button id="netToggle">Net · M</button><button id="leave">Leave</button></div>
    <section id="network" hidden>
      <pre/>
      <label>Latency <input id="delay" type="range" min="0" max="400" step="10" defaultValue="0"/><output>0 ms</output></label>
      <label>Loss <input id="loss" type="range" min="0" max="40" defaultValue="0"/><output>0%</output></label>
    </section>
    <Script src="/hall.js"/>
  </main>
}
