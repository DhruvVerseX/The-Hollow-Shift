import Script from 'next/script'

export default function Hall() {
  return <main data-server={process.env.NEXT_PUBLIC_GAME_URL || ''}>
    <canvas id="view" aria-label="Weaving Hall, click for mouse look" />
    <header>
      <div className="place"><i/> Greywater Mill &nbsp; / &nbsp; 1994</div>
      <h1>The Hollow Shift</h1>
      <div className="location">Weaving Hall</div>
    </header>
    <aside>
      <div role="group" aria-label="Quality">
        {['Low','Medium','High'].map(x=><button key={x} data-tier={x} aria-pressed={x==='Medium'}>{x}</button>)}
      </div>
      <label>Scale <input type="range" id="scale" min="50" max="75" defaultValue="75"/><output>75%</output></label>
      <button id="settingsButton">Settings · O</button>
      <span id="fps" hidden/>
    </aside>
    <small id="recording" hidden>● Recording · V</small>
    <dialog id="warning" aria-labelledby="warningTitle">
      <div className="place"><i/> Greywater Mill / Safety</div>
      <h2 id="warningTitle">Photosensitivity warning</h2>
      <p>This game contains flickering lights, sudden changes in brightness and moving grain. There are sudden close-up scares. Your device’s reduced motion setting disables these close-ups. These effects may trigger seizures or discomfort. Stop playing if you feel unwell.</p>
      <button id="acknowledge">Continue</button>
    </dialog>
    <dialog id="settings" aria-labelledby="settingsTitle">
      <div className="place"><i/> Greywater Mill / Controls</div>
      <h2 id="settingsTitle">Shift settings</h2>
      <label>New room difficulty<select id="difficulty">{['Relaxed','Normal','Hard'].map(v=><option key={v}>{v}</option>)}</select></label>
      <small>Current room · <span id="activeDifficulty">None</span></small>
      <label>Quality<select id="quality">{['Low','Medium','High'].map(v=><option key={v}>{v}</option>)}</select></label>
      {Object.entries({resolution:'Resolution scale',master:'Master',music:'Music / ambience',effects:'Effects',sensitivity:'Look sensitivity'}).map(([id,name])=>
        <label key={id}>{name}<input id={id} type="range" min={id==='resolution'?50:id==='sensitivity'?10:0} max={id==='resolution'?75:id==='sensitivity'?250:100}/><output/></label>)}
      <div><button id="logToggle"/><button id="downloadLog" disabled>Download JSON</button></div>
      <p>Live shifts continue while this menu is open. Download your playtest before reloading.</p>
      <button id="closeSettings">Done · O</button>
    </dialog>
    <div id="chemistry"/>
    <section id="comms" hidden aria-label="Crew radio">
      <div id="briefing"/>
      <div id="transmission" role="status"/>
      <div id="scan" hidden><meter max="100" aria-label="Sound level"/><b/></div>
      <button id="radioButton">Radio · Z</button><button id="recorder">Recorder · Q</button>
      <div id="dial" hidden>
        {['Here','Need help','Fuse found','Danger','Check in'].map((m,i)=>
          <button key={m} data-radio={i}>{i+3} · {m}</button>)}
        <div id="codes"/>
      </div>
    </section>
    <section id="broker">Unlisted caller · 21:59<br/>“Bring me the Shift Ledger before dawn. Cash at the gate. Keep the book closed.”</section>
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
    <footer><span><kbd>W A S D</kbd> Move</span><span><kbd>Mouse</kbd> Look</span><span><kbd>C</kbd> Crouch</span><span><kbd>G</kbd> Debug</span><span><kbd>Esc</kbd> Release</span></footer>
    <section id="mission" hidden>
      <strong id="goal"/><span id="remaining"/>
    </section>
    <div id="kit" hidden>
      <div id="pack"><button id="slot0"/><button id="slot1"/><span id="charge"/><button id="drop" hidden>Del · Drop</button></div>
      <button id="swap" hidden>Hold X · Swap battery</button>
      <progress id="work" hidden max="100" aria-label="Interaction progress"/>
      <div><span id="pace">Stamina</span><meter min="0" max="100" value="100" aria-label="Stamina"/></div>
      <button id="run">Sprint</button>
      <button id="useCan">E · Pick up can</button>
      <button id="toss" hidden>Throw</button>
    </div>
    <div id="stick"><div/></div>
    <button id="lamp" aria-label="Flashlight" aria-pressed="true">
      <kbd>F</kbd><svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 9h11l5-4h3v14h-3l-5-4H2zM13 9v6M25 12h6M24 7l5-3m-5 13 5 3"/></svg>
      <span>Flashlight</span><i/>
    </button>
    <canvas id="radar" width="536" height="992" hidden aria-label="Patrol debug map" />
    <button id="duck" aria-pressed="false">Crouch</button>
    <div id="caught" role="alert"><small>Greywater Mill · Timekeeping</small>
      <h2>Clocked out</h2><p/><button>Restart shift · R</button>
    </div>
    <button id="crew" hidden>Co-op · 2–4 players</button>
    <dialog id="lobby" aria-label="Crew lobby">
      <div className="place"><i/> Greywater Mill / Personnel</div>
      <h2>Night shift</h2>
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
      <button id="back">Back to solo</button>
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
