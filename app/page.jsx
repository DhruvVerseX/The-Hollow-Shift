import Script from 'next/script'

export default function Hall() {
  return <main>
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
      <label>Scale <input type="range" min="60" max="75" defaultValue="75"/><output>75%</output></label>
      <span id="fps" hidden/>
    </aside>
    <div className="dot"/>
    <div id="status" role="status">Entering the mill…</div>
    <footer><span><kbd>W A S D</kbd> Move</span><span><kbd>Mouse</kbd> Look</span><span><kbd>C</kbd> Crouch</span><span><kbd>G</kbd> Debug</span><span><kbd>Esc</kbd> Release</span></footer>
    <div id="stick"><div/></div>
    <button id="lamp" aria-label="Flashlight" aria-pressed="true">
      <kbd>F</kbd><svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 9h11l5-4h3v14h-3l-5-4H2zM13 9v6M25 12h6M24 7l5-3m-5 13 5 3"/></svg>
      <span>Flashlight</span><i/>
    </button>
    <canvas id="radar" width="484" height="840" hidden aria-label="Patrol debug map" />
    <button id="duck" aria-pressed="false">Crouch</button>
    <div id="caught" role="alert"><small>Greywater Mill · Timekeeping</small>
      <h2>Clocked out</h2><p/><button>Restart shift · R</button>
    </div>
    <Script src="/hall.js"/>
  </main>
}
