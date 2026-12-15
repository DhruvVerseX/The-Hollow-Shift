export default function Title({children}){
  return <>
    <section id="welcome" aria-label="Main menu">
      {children}
      <div className="titleColumn">
        <h1 aria-label="The Hollow Shift"><span>The</span> Hollow <b>Shift</b></h1>
        <label className="identity" htmlFor="playerName">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>
          </svg>
          <input id="playerName" aria-label="Player name" autoComplete="off" spellCheck="false" maxLength="16" placeholder="Enter player name"/>
        </label>
        <nav aria-label="Game options">
          <button id="newGame" disabled>New game</button>
          <button id="crew" disabled>Multiplayer <span>2–4</span></button>
          <button id="titleSettings" disabled>Settings</button>
          <button id="guideButton" disabled>How to play</button>
          <button id="endingsButton" disabled>Endings <span id="endingCount"/></button>
        </nav>
        <div id="boot" role="status">Loading the mill…</div>
      </div>
      <div className="millStamp">Greywater Mill <span/> 1994</div>
    </section>
    <section id="loading" hidden role="status">
      <div><small>Greywater Mill</small><h2 id="loadStage">Entering the mill</h2><div className="loadLine"/></div>
    </section>
    <dialog id="guide" className="menuDialog" aria-labelledby="guideTitle">
      <h2 id="guideTitle">How to play</h2>
      <p>Restore power with fuses. Find the office key and recover the ledger before dawn. Burn it, carry it out, or leave it behind.</p>
      <p>Greta follows noise and light. Crouch in the dark or throw a tin to draw her away.</p>
      <dl>
        <dt>WASD · Mouse</dt><dd>Move and look</dd>
        <dt>Shift · C</dt><dd>Sprint or crouch</dd>
        <dt>E · Hold E</dt><dd>Search, take or repair</dd>
        <dt>F · Hold X</dt><dd>Flashlight or change battery</dd>
        <dt>1 / 2 · Del</dt><dd>Select or drop an item</dd>
        <dt>Left click</dt><dd>Throw a tin</dd>
        <dt>Tab · Esc</dt><dd>Journal or shift details</dd>
      </dl>
      <form method="dialog"><button>Back</button></form>
    </dialog>
    <dialog id="endings" className="menuDialog" aria-labelledby="archiveTitle">
      <h2 id="archiveTitle">Endings</h2>
      <div id="endingList"/>
      <form method="dialog"><button>Back</button></form>
    </dialog>
  </>
}
