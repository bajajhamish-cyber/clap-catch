// ======================================================================
//  minigame.js: the daily minigame (Play tab card + its own game screen).
//  The server runs everything; this file shows it and sends key presses.
// ======================================================================
let MG_WATCH = null;                // watching a friend's minigame: { friend, mode } (the next one, you play together)
let MG_INFO = null, MG = null, MG_SOCK = null, MG_ME = null, MG_KEY = null, mgJoined = false, mgOffsets = [], mgDir = { x: 0, y: 0 };
const MG_DRAW = {};                 // smoothed positions: id -> { x, y }
const mgKeys = { up: 0, down: 0, left: 0, right: 0 };
const mgNow = () => { const o = mgOffsets.slice().sort((a, b) => a - b); return Date.now() + (o.length ? o[o.length >> 1] : 0); };
const mgClock = ms => { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s).padStart(2, "0")}`; };

// ---------------------------------------------------------------- Play tab card
async function loadMiniInfo() {
  try { MG_INFO = await api("mini"); MG_INFO.got = Date.now(); } catch (e) { MG_INFO = MG_INFO || null; }
  renderMiniCard();
}
function renderMiniCard() {
  const box = el("miniCard"); if (!box) return;
  if (typeof lk === "function" && lk("mini")) {           // new players: the daily minigame opens at level 3
    box.innerHTML = `<div class="miniHead"><span class="miniIcon">🎮</span><div style="flex:1"><div class="muted small">Daily minigame</div><h3>A new minigame every day</h3></div><span class="lockTag">🔒 Level ${lk("mini")}</span></div>
      <div class="muted small">Level up to play it. Check the Level tab to see how.</div>`;
    return;
  }
  const m = MG_INFO;
  if (!m) { box.innerHTML = `<div class="muted small">Loading today's minigame…</div>`; return; }
  const id = m.today, t = Date.now(), nextIn = mgClock(m.nextAt - t);
  if (m.off) {
    box.innerHTML = `<div class="miniHead"><span class="miniIcon">💤</span><div style="flex:1"><div class="muted small">Daily minigame</div><h3>Switched off for now</h3></div></div>
      <div class="muted small">An admin has turned the daily minigame off. Check back later!</div>`;
    return;
  }
  let btn = "", note = "";
  if (id === "ultra" && m.ultra) {
    const u = m.ultra;
    if (t < u.joinAt) { btn = `<button type="button" disabled>Doors open at 11:15 am</button>`; note = `Opens in ${mgClock(u.joinAt - t)}`; }
    else if (t < u.startAt) { btn = `<button type="button" id="miniPlay">Join the Ultra Boss</button>`; note = `The boss wakes up in ${mgClock(u.startAt - t)}`; }
    else if (t < u.endAt) { btn = `<button type="button" disabled>Already started</button>`; note = `It's on now. Ends in ${mgClock(u.endAt - t)}`; }
    else { btn = `<button type="button" disabled>Over for today</button>`; }
  } else if (id === "clicker") btn = `<button type="button" id="miniPlay">Play Idle Clicker</button>`;
  else btn = `<button type="button" id="miniPlay">Find a match</button>`;
  // bajajhamish's extras: a 2nd minigame for today, and an Ultra Boss run (any time)
  let more = "";
  if (m.extra) {
    const x = m.extra;
    more += `<div class="miniHead miniMore"><span class="miniIcon">${MINI.ICONS[x]}</span><div style="flex:1"><div class="muted small">Also on today${m.extraBy ? ` (added by ${esc(m.extraBy)})` : ""}</div><h3>${MINI.NAMES[x]}</h3><div class="small">${MINI.DESC[x]}</div></div>
      <div class="miniGo"><button type="button" id="miniPlay2">${x === "clicker" ? "Play Idle Clicker" : "Find a match"}</button></div></div>`;
  }
  if (m.ultraRun) {
    const u = m.ultraRun, open = t < u.startAt, on = t < u.endAt;
    more += `<div class="miniHead miniMore"><span class="miniIcon">🐉</span><div style="flex:1"><div class="muted small">Ultra Boss run${u.by ? ` (started by ${esc(u.by)})` : ""}</div><h3>Ultra Boss</h3>
      <div class="small">${open ? `The boss wakes up in <b>${mgClock(u.startAt - t)}</b>, then fights for 10 minutes. ${MINI.ULTRA_LIVES} lives each. Survivors get ${MINI.ULTRA_PTS} points.` : on ? `It's on now. Ends in ${mgClock(u.endAt - t)}.` : "It's over."}</div></div>
      <div class="miniGo">${open ? `<button type="button" id="miniPlayU">Join the Ultra Boss</button>` : `<button type="button" disabled>${on ? "Already started" : "Over"}</button>`}</div></div>`;
  }
  box.innerHTML = `<div class="miniHead"><span class="miniIcon">${MINI.ICONS[id]}</span>
      <div style="flex:1"><div class="muted small">Today's minigame</div><h3>${MINI.NAMES[id]}</h3></div>
      <div class="miniGo">${btn}${note ? `<div class="muted small">${note}</div>` : ""}</div></div>
    <div class="small">${MINI.DESC[id]}</div>${more}
    <div class="muted small miniNext">Tomorrow: ${MINI.ICONS[m.tomorrow]} ${MINI.NAMES[m.tomorrow]} · changes at midnight, in ${nextIn}${m.lastClicker ? ` · Last Idle Clicker winner: <b>${esc(m.lastClicker.name)}</b>` : ""}</div>`;
  const b = el("miniPlay"); if (b) b.onclick = () => playMini();
  const b2 = el("miniPlay2"); if (b2) b2.onclick = () => playMini(m.extra);
  const bu = el("miniPlayU"); if (bu) bu.onclick = () => playMini("ultraRun");
}
setInterval(() => {
  if (!PROFILE || !el("miniCard") || el("menuScreen").hidden) return;
  if (MG_INFO && Date.now() >= MG_INFO.nextAt) loadMiniInfo(); else renderMiniCard();
}, 1000);

async function playMini(which) {
  const m = MG_INFO; if (!m || busy) return;
  busy = true;
  try {
    let key; const id = which || m.today;
    if (id === "ultraRun") key = m.ultraRun.key;
    else if (id === "ultra") key = m.ultra.key;
    else if (id === "clicker") key = m.clicker.key;
    else key = (await api("miniMatch", { mode: id })).key;
    await joinMini(key);
  } catch (e) { toast(e.message, true); showScreen("menuScreen"); if (/today's minigame/.test(e.message)) loadMiniInfo(); }   // it was switched: show the new one
  finally { busy = false; }
}

// ---------------------------------------------------------------- connection
function joinMini(key, watch) {
  return new Promise(async (resolve, reject) => {
    let settled = false;
    const tok = await token();
    if (!watch) MG_WATCH = null;
    MG_KEY = key; MG = null; MG_ME = null; mgOffsets = []; Object.keys(MG_DRAW).forEach(k => delete MG_DRAW[k]); mgHist = []; mgSent = {}; mgFix = { x: 0, y: 0 }; mgRtt = []; mgProbed = false; mgDashFrom = -1e9; mgDashReady = 0; mgDashQ = 0;
    mgPaused = false;
    const ws = MG_SOCK = new WebSocket(SERVER.replace(/^http/, "ws") + "/ws/" + key + "?token=" + encodeURIComponent(tok) + (watch ? "&watch=1" : ""));
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "hello") { me.id = m.you; if (!m.watching) MG_WATCH = null; mgApply(m.state); mgJoined = true; mgOpen(); if (!settled) { settled = true; resolve(); } }
      else if (m.t === "state") mgApply(m.state);
      else if (m.t === "me") { MG_ME = m.me; if (MG_ME) MG_ME.got = Date.now(); mgClickerUI(); }
      else if (m.t === "ping") mgSend({ t: "pong", s: m.s });
      else if (m.t === "err") toast(m.m, true);
      else if (m.t === "error") { if (!settled) { settled = true; reject(new Error(m.m)); } }
      else if (m.t === "paused") { mgJoined = false; mgPause(false); }
      else if (m.t === "kicked") { idleShow(0); toast(m.m, true); setTimeout(() => location.reload(), 2500); mgJoined = false; }
      else if (m.t === "idleWarn") idleShow(m.left);
      else if (m.t === "idleOk") idleShow(0);
      else if (m.t === "points") { onPoints(m.points); el("miniPoints").textContent = "⭐ " + m.points; }
    };
    ws.onclose = () => {
      if (!settled) { settled = true; reject(new Error("Couldn't connect to the game server")); return; }
      if (mgPaused) return;                      // the Idle Clicker paused on purpose (see mgPause)
      if (mgJoined) { mgJoined = false; toast("Disconnected from the minigame", true); setTimeout(() => location.reload(), 2500); }
    };
    ws.onerror = () => {};
  });
}
function mgSend(o) { if (MG_SOCK && MG_SOCK.readyState === 1) MG_SOCK.send(JSON.stringify(o)); }
let mgRtt = [], mgProbed = false;                              // round trips (ms), worked out from your own key presses
const mgRttNow = () => { if (!mgRtt.length) return 120; const o = mgRtt.slice().sort((a, b) => a - b); return o[o.length >> 1]; };
function mgApply(st) {
  MG = st; st._at = performance.now();
  const p = st.players && st.players[me.id], sent = p && p.q != null && p.q === mgQ ? mgSent[p.q] : null;
  if (sent != null) { const r = st._at - sent - (p.e || 0); if (r >= 0 && r < 2000) { mgRtt.push(r); if (mgRtt.length > 15) mgRtt.shift(); } }
  if (mgDashOn(st) && p && p.q != null && p.q >= mgDashQ && mgDashQ) {     // the server has our dash (or a later key): trust its recharge time
    mgDashReady = p.dr ? st._at + p.dr * 1000 - 50 : Math.min(mgDashReady, st._at);
  }
  mgCheckMe(st);
  // never pressed a key yet? send your (still) direction once, so we can time the round trip (one tiny message a game)
  if (!mgRtt.length && !mgProbed && p && ["color", "tag", "ultra", "king", "lava", "rlgl", "lights"].includes(st.mini) && mgCanMove(st, p)) { mgProbed = true; mgSetDir(mgDir.x, mgDir.y); }
  mgOffsets.push(st.now - Date.now()); if (mgOffsets.length > 25) mgOffsets.shift();
  mgOverlay();
}
function mgOpen() {
  ["bootScreen", "authScreen", "menuScreen", "game", "banScreen"].forEach(id => el(id).hidden = true);
  el("miniScreen").hidden = false; inGame = true;
  const id = MG.mini;
  el("miniLabel").textContent = `${MINI.ICONS[id]} ${MINI.NAMES[id]}`;
  el("miniPoints").textContent = PROFILE ? "⭐ " + PROFILE.points : "";
  el("clickerUI").hidden = id !== "clicker"; el("mc").hidden = id === "clicker";
  el("miniHelp").innerHTML = id === "duel" ? "<kbd>W</kbd>/<kbd>S</kbd> or <kbd>↑</kbd>/<kbd>↓</kbd> move · <kbd>Space</kbd> throw (when you have the ball)"
    : id === "clicker" ? "Click the big square (or press <kbd>Space</kbd>). At most 20 clicks a second count."
    : id === "react" ? "Clap with <kbd>Space</kbd> (or <kbd>C</kbd>) the moment you see <b>CLAP!</b> Not on fake words, not too early."
    : id === "memory" ? "Watch the dots light up, then click them (or press <kbd>1</kbd>-<kbd>9</kbd>) in the same order."
    : id === "lava" ? "Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Shift</kbd> dash · get off the orange squares before they turn to lava"
    : id === "rlgl" ? "Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> on GREEN only · let go of everything on RED · first over the line on the right wins"
    : id === "lights" ? "Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Shift</kbd> dash · hiders: stay out of the torchlight · hunters: touch a hider to find them"
    : id === "king" ? "Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Shift</kbd> dash (shoves people) · stand on the gold dot to score (shared if others are on it)"
    : "Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys";
  if (id === "clicker") mgClickerUI();
  requestAnimationFrame(mgFrame);
}
el("miniLeave").onclick = () => {
  if (MG && MG.mini === "tag" && MG.state === "play" && MG.players[me.id] && !MG.players[me.id].l) {
    const first = MG.first === me.id;
    if (!confirm(`Leave now? Leaving in the middle costs ${first ? MINI.TAG_IT_LEAVE : MINI.TAG_LEAVE} points.`)) return;
  }
  location.reload();
};

// ---------------------------------------------------------------- keys
function mgKey(e, down) {
  if (el("miniScreen").hidden || !MG) return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (MG.mini === "duel") {
    if (!down) return;
    if (k === "w" || k === "arrowup") { mgSend({ t: "move", d: -1 }); e.preventDefault(); }
    else if (k === "s" || k === "arrowdown") { mgSend({ t: "move", d: 1 }); e.preventDefault(); }
    else if (k === " ") { mgSend({ t: "throw" }); e.preventDefault(); }
    return;
  }
  if (MG.mini === "clicker") { if (down && k === " " && !e.repeat) { mgClick(); e.preventDefault(); } return; }
  if (MG.mini === "react") { if (down && !e.repeat && (k === " " || k === "c")) { mgSend({ t: "clap" }); mgClapAt = performance.now(); if (typeof playClap === "function") playClap(); e.preventDefault(); } return; }
  if (MG.mini === "memory") { if (down && !e.repeat && /^[1-9]$/.test(k)) { memPress(+k - 1); e.preventDefault(); } return; }
  if (mgDashOn(MG) && k === "shift") { if (down && !e.repeat) mgDash(); e.preventDefault(); return; }
  const map = { w: "up", arrowup: "up", s: "down", arrowdown: "down", a: "left", arrowleft: "left", d: "right", arrowright: "right" };
  if (!map[k]) return;
  e.preventDefault();
  mgKeys[map[k]] = down ? 1 : 0;
  const x = mgKeys.right - mgKeys.left, y = mgKeys.down - mgKeys.up;
  if (x !== mgDir.x || y !== mgDir.y) mgSetDir(x, y);
}
// every key change gets a number (q) so the server can tell us which one it has used, and since when
let mgQ = 0, mgSent = {}, mgHist = [], mgFix = { x: 0, y: 0 };
const mgSess = Math.floor(Math.random() * 1e9);             // this page's own count (a reload starts a new one)
function mgSetDir(x, y, dash) {
  mgDir = { x, y }; mgQ++;
  mgSent[mgQ] = performance.now();
  const old = mgQ - 40; if (mgSent[old]) delete mgSent[old];
  mgSend(dash ? { t: "dir", x, y, q: mgQ, s: mgSess, dash: 1 } : { t: "dir", x, y, q: mgQ, s: mgSess });
}
// Ultra Boss dash (Shift): a quick burst the way you're going, then 10 seconds to recharge. Your cube dashes straight
// away; the server does the same from when the key reaches it (and says how long until it's ready again: dr).
let mgDashFrom = -1e9, mgDashReady = 0, mgDashQ = 0, mgClapAt = 0;
const mgDashOn = st => !!st && (st.mini === "ultra" || st.mini === "king" || st.mini === "lava" || st.mini === "lights");          // the games with a dash (Shift)
const mgDashCd = st => st && st.mini === "king" ? MINI.KING_DASH_CD : st && st.mini === "lava" ? MINI.LAVA_DASH_CD : st && st.mini === "lights" ? MINI.LO_DASH_CD : MINI.DASH_CD;
function mgDash() {
  const p = MG && MG.players && MG.players[me.id], now = performance.now();
  if (!p || !mgCanMove(MG, p) || (!mgDir.x && !mgDir.y) || now < mgDashReady) return;
  mgDashFrom = now; mgDashReady = now + mgDashCd(MG);
  mgSetDir(mgDir.x, mgDir.y, true); mgDashQ = mgQ;
}
const mgDashing = now => now >= mgDashFrom && now < mgDashFrom + MINI.DASH_MS;
window.addEventListener("keydown", e => mgKey(e, true));
window.addEventListener("keyup", e => mgKey(e, false));
window.addEventListener("blur", () => { if (MG && (mgDir.x || mgDir.y)) { Object.keys(mgKeys).forEach(k => mgKeys[k] = 0); mgSetDir(0, 0); } });

// ---------------------------------------------------------------- lobby / results window
function mgOverlay() {
  const box = el("miniOverlay"), st = MG; if (!st) return;
  let html = "";
  const n = st.players ? Object.keys(st.players).length : 0;
  box.classList.toggle("mgWatch", !!(MG_WATCH && st.state !== "over"));
  if (MG_WATCH && st.state !== "over") {               // watching a friend's game: a small note at the top, not over the game
    html = `<div class="small" style="margin:0">👀 Watching <b>${esc(MG_WATCH.friend)}</b>'s game. ${MG_WATCH.mode ? "When it ends you'll both go into the next one." : "Watching only: it had already started."}</div>`;
  } else if (st.state === "lobby" && st.mini !== "ultra" && st.mini !== "clicker") {
    const left = st.countdownAt ? Math.max(0, Math.ceil((st.countdownAt - mgNow()) / 1000)) : null;
    const slots = MINI.SLOTS[st.mini];
    html = `<h2>${MINI.ICONS[st.mini]} ${MINI.NAMES[st.mini]}</h2><p>${n} of ${slots} players here.</p>
      <p class="muted small">${left == null ? (st.mini === "react" && n < MINI.REACT_MIN ? "Reaction Clap is people only: it starts when a 2nd player joins. Invite a friend!" : "Waiting…") : st.mini === "react" ? `Starting in ${left}s. People only, no bots.` : st.mini === "duel" && n < 2 ? `If nobody else comes, a bot plays you in ${left}s` : `Starting in ${left}s. Bots fill any empty spots.`}</p>`;
  } else if (st.state === "over" && st.results && st.mini !== "clicker") {
    const r = st.results, mine = st.players && st.players[me.id];
    let head = "", body = "";
    if (st.mini === "color") { const won = r.survivors.some(s => s.id === me.id); head = won ? `You survived! +${r.pts} points` : "You're out"; body = r.survivors.length ? `Survivors: ${r.survivors.map(s => esc(s.name)).join(", ")}` : "Nobody made it to the end."; }
    if (st.mini === "tag") { const won = r.winners.some(w => w.id === me.id), first = r.first === me.id; head = won ? `Last one standing! +${MINI.TAG_WIN + (first ? MINI.TAG_IT_STAY : MINI.TAG_STAY)} points` : `You stayed to the end: +${first ? MINI.TAG_IT_STAY : MINI.TAG_STAY} points`; body = r.winners.length ? `Winner${r.winners.length > 1 ? "s" : ""}: ${r.winners.map(w => esc(w.name)).join(", ")}` : "Everyone got built up."; }
    if (st.mini === "duel") { head = r.winner === me.id ? `You win! +${r.pts} points` : `${esc(r.winnerName)} wins`; body = `${esc(r.why)} (${r.throws} throws)`; }
    if (st.mini === "ultra") { const alive = mine && mine.a; head = alive ? `You survived the Ultra Boss! +${r.pts} points` : "The Ultra Boss got you"; body = `${r.survivors} of ${r.total} survived.`; }
    if (st.mini === "react") { head = r.winner === me.id ? `Fastest hands! +${MINI.REACT_WIN + MINI.REACT_STAY} points` : r.winnerName ? `${esc(r.winnerName)} wins` : "Nobody scored"; if (r.winner !== me.id) head += ` · +${MINI.REACT_STAY} for staying`; body = r.table.slice(0, 5).map((x, i) => `${i + 1}. ${esc(x.name)} (${x.sc})`).join(" · "); }
    if (st.mini === "memory") { const won = r.winners.some(w => w.id === me.id), ok = (mine && mine.ok) || 0; head = won ? `Best memory! +${MINI.MEM_WIN + MINI.MEM_ROUND * ok} points` : `You got ${ok} round${ok === 1 ? "" : "s"} right: +${MINI.MEM_ROUND * ok} points`; body = `Winner${r.winners.length > 1 ? "s" : ""}: ${r.winners.map(w => esc(w.name)).join(", ")} · the longest was ${r.len} dots`; }
    if (st.mini === "lava") { const won = r.winners.some(w => w.id === me.id); head = won ? `You didn't touch the lava! +${MINI.LAVA_WIN + MINI.LAVA_STAY} points` : `The lava got you · +${MINI.LAVA_STAY} for staying`; body = `Still standing: ${r.winners.map(w => esc(w.name)).join(", ") || "nobody"}`; }
    if (st.mini === "rlgl") { const k = r.order.findIndex(x => x.id === me.id), pts = k >= 0 && k < 3 ? MINI.RL_PTS[k] : 0; head = k >= 0 ? `You crossed the line ${["1st", "2nd", "3rd"][k] || (k + 1) + "th"}! +${pts + MINI.RL_STAY} points` : `You didn't make it · +${MINI.RL_STAY} for staying`; body = r.order.length ? r.order.slice(0, 5).map((x, i) => `${i + 1}. ${esc(x.name)}`).join(" · ") : "Nobody made it over the line."; }
    if (st.mini === "lights") { const free = r.free.some(x => x.id === me.id), h = r.hunters.find(x => x.id === me.id); head = h ? `You found ${h.catches}! +${h.catches * MINI.LO_CATCH + MINI.LO_STAY} points` : free ? `Never found! +${MINI.LO_WIN + MINI.LO_STAY} points` : `You were found · +${MINI.LO_STAY} for staying`; body = r.free.length ? `Never found: ${r.free.map(x => esc(x.name)).join(", ")}` : "The hunters found everyone!"; }
    if (st.mini === "king") { const i = r.table.findIndex(x => x.id === me.id), pts = i >= 0 && i < 3 && r.table[i].pts > 0 ? MINI.KING_PTS[i] : 0; head = i === 0 && pts ? `King of the Dot! +${pts + MINI.KING_STAY} points` : `You came ${i + 1}${["st", "nd", "rd"][i] || "th"}: +${pts + MINI.KING_STAY} points`; body = r.table.slice(0, 5).map((x, k) => `${k + 1}. ${esc(x.name)} (${x.pts})`).join(" · "); }
    const again = st.mini !== "ultra" && MG_INFO && (MG_INFO.today === st.mini || MG_INFO.extra === st.mini);
    if (MG_WATCH) { head = "👀 That game's over"; if (MG_WATCH.mode && again) mgWatchNext(st.mini); }
    html = `<h2>${head}</h2><p>${body}</p>${MG_WATCH && MG_WATCH.mode && again ? `<p class="small">Putting you in the next game with <b>${esc(MG_WATCH.friend)}</b>…</p>` : ""}<div class="row" style="justify-content:center">${again ? `<button type="button" id="mgAgain">${MG_WATCH ? "Play the next one" : "Play again"}</button>` : ""}<button type="button" class="secondary" id="mgBack">Back to menu</button></div>`;
  }
  if (!html) { box.hidden = true; box.dataset.k = ""; return; }
  const k = st.state + ":" + html.length + ":" + (st.state === "lobby" ? Math.floor(mgNow() / 1000) : "");
  if (box.dataset.k === k) return;
  box.dataset.k = k; el("miniOverlayBox").innerHTML = html; box.hidden = false;
  const a = el("mgAgain"), bk = el("mgBack");
  if (bk) bk.onclick = () => location.reload();
  if (a) a.onclick = () => { try { sessionStorage.setItem("cc_mini_again", st.mini); } catch (e) {} location.reload(); };
}
// watching a friend: when their game ends, you're put into the next one (they're asked to "Play again" with you)
let mgWatchTimer = null;
function mgWatchNext(mode) {
  if (mgWatchTimer) return;
  mgWatchTimer = setTimeout(() => { mgWatchTimer = null; try { sessionStorage.setItem("cc_mini_again", mode); } catch (e) {} location.reload(); }, 900);
}

// ---------------------------------------------------------------- drawing
let mgLast = 0;
function mgFrame(ts) {
  if (el("miniScreen").hidden) return;
  requestAnimationFrame(mgFrame);
  const dt = Math.min(0.1, (ts - (mgLast || ts)) / 1000); mgLast = ts;
  if (!MG || MG.mini === "clicker") return;
  if (MG.state === "lobby") mgOverlay();
  const c = el("mc").getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 960, 640);
  ({ color: drawColor, tag: drawTag, ultra: drawUltra, duel: drawDuel, react: drawReact, memory: drawMemory, king: drawKing, lava: drawLava, rlgl: drawRlgl, lights: drawLights })[MG.mini](c, dt);
  // messages
  const msgs = (MG.msgs || []).filter(m => mgNow() - m.at < 4000).slice(-3);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.font = "600 15px system-ui, sans-serif"; c.textAlign = "left";
  msgs.forEach((m, i) => { c.fillStyle = "rgba(0,0,0,.55)"; const w = c.measureText(m.m).width + 16; c.fillRect(10, 596 - i * 28, w, 24); c.fillStyle = "#fff"; c.fillText(m.m, 18, 613 - i * 28); });
}
// smooth movement. Everyone else glides to where the server says.
// Your own cube moves the moment you press a key. The server is a little behind (the internet takes time), so we
// don't pull you towards where it last saw you (that's what used to drag you back). Instead, each update says which
// key press it has used and for how long, so we compare it with where *we* had you at that same moment in your
// own movement. Only a real difference (a wall, the boss, being frozen) gets fixed, and it's eased in.
function mgCanMove(st, p) {
  if (!p || !p.a || p.l || p.fz) return false;
  return st.state === "play" || (st.mini === "ultra" && st.state === "lobby");
}
function mgWalls(st) {
  if (st.mini === "ultra") return { x0: 15, y0: 15, x1: (st.world ? st.world.w : 1200) - 15, y1: (st.world ? st.world.h : 800) - 15 };
  return st.bounds || { x0: 15, y0: 15, x1: 945, y1: 625 };
}
function mgStep(st, d, dt, speed) {        // the same moves the server makes
  const b = mgWalls(st);
  if (mgDir.x || mgDir.y) {
    const l = Math.hypot(mgDir.x, mgDir.y), now = performance.now();
    const boost = mgDashOn(st) ? Math.max(0, Math.min(now, mgDashFrom + MINI.DASH_MS) - Math.max(now - dt * 1000, mgDashFrom)) / 1000 * (MINI.DASH_X - 1) : 0;
    const v = speed * (dt + boost);
    d.x = Math.min(b.x1, Math.max(b.x0, d.x + mgDir.x / l * v));
    d.y = Math.min(b.y1, Math.max(b.y0, d.y + mgDir.y / l * v));
  }
  if (st.mini === "king") mgSolid(st, d, b);
  if (st.boxes) st.boxes.forEach(([bx, by, bw, bh]) => {          // Lights Out: crates are solid (the same rule as the server)
    const nx = Math.min(bx + bw, Math.max(bx, d.x)), ny = Math.min(by + bh, Math.max(by, d.y)), dx = d.x - nx, dy = d.y - ny, r = Math.hypot(dx, dy);
    if (r > 0 && r < 15) { d.x = nx + dx / r * 15; d.y = ny + dy / r * 15; }
  });
  const B = st.mini === "ultra" && st.boss;
  if (B) { const dx = d.x - B.x, dy = d.y - B.y, r = Math.hypot(dx, dy), min = B.r + 15; if (r < min) { const k = r ? min / r : 1; d.x = B.x + (r ? dx * k : min); d.y = B.y + (r ? dy * k : 0); } }
}
// King of the Dot: cubes are solid, so you stop at anyone in the way (the same rule the server uses, against where you see them)
function mgSolid(st, d, b) {
  for (let n = 0; n < 3; n++) {
    let moved = false;
    Object.entries(st.players || {}).forEach(([id, p]) => {
      if (id === me.id || p.l) return;
      const o = MG_DRAW[id] || p, dx = d.x - o.x, dy = d.y - o.y, r = Math.hypot(dx, dy);
      if (r >= 30) return;
      const ux = r ? dx / r : 1, uy = r ? dy / r : 0;
      d.x = Math.min(b.x1, Math.max(b.x0, o.x + ux * 30)); d.y = Math.min(b.y1, Math.max(b.y0, o.y + uy * 30)); moved = true;
    });
    if (!moved) return;
  }
}
function mgHistAt(t) {                     // where we had you at time t (performance.now)
  const h = mgHist; if (!h.length) return null;
  if (t <= h[0].t) return h[0];
  for (let i = h.length - 1; i > 0; i--) {
    const a = h[i - 1], b = h[i];
    if (t >= a.t) { const k = b.t > a.t ? Math.min(1, (t - a.t) / (b.t - a.t)) : 1; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
  }
  return h[h.length - 1];
}
function mgCheckMe(st) {                   // called when a new update arrives
  const p = st.players && st.players[me.id], d = MG_DRAW[me.id];
  if (!p || !d || typeof p.x !== "number" || !isFinite(d.x) || !isFinite(d.y)) return;      // only free-movement games (Dodgeball has lanes: no x/y, which used to turn your spot into NaN and hide you)
  let ex, ey;
  const sent = p.q != null ? mgSent[p.q] : null;
  if (sent != null && p.q === mgQ) {
    const h = mgHistAt(Math.min(performance.now(), sent + (p.e || 0)));
    if (!h) return;
    ex = p.x - h.x; ey = p.y - h.y;
  } else if (p.q == null || sent == null) { ex = p.x - d.x; ey = p.y - d.y; if (mgDir.x || mgDir.y) { ex *= 0.15; ey *= 0.15; } }
  else return;                             // it hasn't seen your latest key yet: nothing to compare
  const err = Math.hypot(ex, ey);
  if (err > 160) { d.x = p.x; d.y = p.y; mgFix = { x: 0, y: 0 }; mgHist = []; return; }   // way off (respawn, new round): jump
  if (err < 1.5) return;
  d.x += ex; d.y += ey; mgFix.x -= ex; mgFix.y -= ey;            // fix the real spot now, ease the drawn spot over
  mgHist.forEach(q => { q.x += ex; q.y += ey; });
}
function mgPos(id, p, dt, speed) {
  const d = MG_DRAW[id] || (MG_DRAW[id] = { x: p.x, y: p.y });
  if (id === me.id && MG.state !== "over") {
    if (mgCanMove(MG, p)) mgStep(MG, d, dt, speed);
    else if (!p.a || p.l) { d.x += (p.x - d.x) * Math.min(1, dt * 14); d.y += (p.y - d.y) * Math.min(1, dt * 14); }
    const now = performance.now();
    mgHist.push({ t: now, x: d.x, y: d.y }); while (mgHist.length && now - mgHist[0].t > 3000) mgHist.shift();
    const k = Math.exp(-dt * 10); mgFix.x *= k; mgFix.y *= k;
    const out = { x: d.x + mgFix.x, y: d.y + mgFix.y }, B = MG.mini === "ultra" && MG.boss;
    if (B) {          // while a fix eases in, never draw you inside the boss (go round it instead)
      const dx = out.x - B.x, dy = out.y - B.y, r = Math.hypot(dx, dy), min = B.r + 15;
      if (r < min) { const f = r ? min / r : 1; out.x = B.x + (r ? dx * f : min); out.y = B.y + (r ? dy * f : 0); mgFix.x = out.x - d.x; mgFix.y = out.y - d.y; }
    }
    return out;
  }
  if (id === me.id && (mgFix.x || mgFix.y)) { d.x += mgFix.x; d.y += mgFix.y; mgFix = { x: 0, y: 0 }; }     // game over: ease your own cube home too
  // everyone else: the server's spot is a little old by the time you see it, and your own cube is drawn a little
  // ahead. So carry them on the way they're going (m) by that much time. Rules so nobody ever jumps:
  //  - only carry them forward once they've been going that way for a moment (a sudden turn isn't guessed wrong by much)
  //  - a new update never moves anyone on screen: the difference becomes an "offset" that glides away
  //  - the offset glides at most a bit faster than walking speed, so corrections are a glide, never a teleport
  const now = performance.now(), sp = mgSpeedOf(MG, p);
  if (d.sm !== p.m) { d.sm = p.m; d.mAt = now; }
  const at = mgAhead(p, MG, now - d.mAt);
  if (d.st !== MG._at) { d.ox = d.x - at.x; d.oy = d.y - at.y; d.st = MG._at; }     // a new update: they stay exactly where they're drawn
  let off = Math.hypot(d.ox || 0, d.oy || 0);
  if (off > 320) { d.ox = 0; d.oy = 0; off = 0; }            // really far (a new round, back from the dead): jump
  if (off > 0.01) {
    const step = Math.min(off, off * (1 - Math.exp(-dt * 12)) + 0.2, sp * 1.8 * dt);
    d.ox -= d.ox / off * step; d.oy -= d.oy / off * step;
  }
  d.ax = at.x; d.ay = at.y; d.x = at.x + d.ox; d.y = at.y + d.oy;
  return d;
}
const mgSpeedOf = (st, p) => st.mini === "tag" ? (p.b ? (p.it ? 282 : 252) : p.it ? 310 : 285) : p.ds ? 290 * MINI.DASH_X : 290;     // same as the server
function mgAhead(p, st, steady) {          // where someone is "now" from your point of view
  if (p.m == null || p.m === 4 || !p.a || p.l || p.fz || !(st.state === "play" || (st.mini === "ultra" && st.state === "lobby"))) return { x: p.x, y: p.y };
  const mx = Math.floor(p.m / 3) - 1, my = p.m % 3 - 1, l = Math.hypot(mx, my) || 1;
  const want = performance.now() - (st._at || performance.now()) + mgRttNow();
  const secs = Math.max(0, Math.min(0.25, want / 1000, (steady == null ? 1e9 : steady + 70) / 1000)), v = mgSpeedOf(st, p) * secs, b = mgWalls(st);
  const o = { x: Math.min(b.x1, Math.max(b.x0, p.x + mx / l * v)), y: Math.min(b.y1, Math.max(b.y0, p.y + my / l * v)) };
  const B = st.mini === "ultra" && st.boss;
  if (B) { const dx = o.x - B.x, dy = o.y - B.y, r = Math.hypot(dx, dy), min = B.r + 15; if (r < min && r) { o.x = B.x + dx * min / r; o.y = B.y + dy * min / r; } }
  return o;
}
function mgCube(c, p, x, y, s, mine, t, noName) {
  c.save();
  if (!p.a) c.globalAlpha = 0.25;
  drawSkin(c, p.s || "default", x - s / 2, y - s / 2, s, p.c || "#4fc3f7", t);
  c.lineWidth = mine ? 3 : 1.5; c.strokeStyle = mine ? "#ffcc33" : "rgba(0,0,0,.6)"; c.strokeRect(x - s / 2, y - s / 2, s, s);
  c.restore();
  c.font = `${mine ? 700 : 600} 12px system-ui, sans-serif`; c.textAlign = "center"; c.fillStyle = p.a ? "#fff" : "rgba(255,255,255,.4)";
  if (!noName) c.fillText(mine ? "You" : p.n, x, y - s / 2 - 6);
}
function mgBanner(c, text, sub, col) {
  c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(0, 0, 960, sub ? 62 : 44);
  c.font = "700 24px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = col || "#fff"; c.fillText(text, 480, 30);
  if (sub) { c.font = "14px system-ui, sans-serif"; c.fillStyle = "#cfd3d8"; c.fillText(sub, 480, 52); }
}

// ---- Color Mode
function drawColor(c, dt) {
  const st = MG, t = mgNow(), ph = st.phase, TW = 960 / st.cols, TH = 640 / st.rows;
  st.tiles.forEach((ci, i) => {
    const x = (i % st.cols) * TW, y = Math.floor(i / st.cols) * TH;
    let col = st.palette[ci][1], fall = 0;
    if (ph && ph.kind === "drop" && ci !== ph.target) fall = Math.max(0, Math.min(1, (t - ph.at) / 500));
    c.fillStyle = col; c.globalAlpha = 1 - fall * 0.85;
    const sh = fall * 18; c.fillRect(x + 3 + sh / 2, y + 3 + sh / 2, TW - 6 - sh, TH - 6 - sh);
    c.globalAlpha = 1;
  });
  if (st.state === "play" && ph) {
    const [name, col] = st.palette[ph.target];
    if (ph.kind === "pick") {
      const k = Math.max(0, (ph.until - t) / (ph.until - ph.at));
      mgBanner(c, `Get on ${name.toUpperCase()}!`, `Round ${st.round} of ${st.rounds}`, col);
      c.fillStyle = col; c.fillRect(0, 62, 960 * k, 6);
    } else mgBanner(c, `${name.toUpperCase()}!`, `Round ${st.round} of ${st.rounds}`, col);
  }
  Object.entries(st.players).forEach(([id, p]) => { if (id === me.id) return; const d = mgPos(id, p, dt, 290); mgCube(c, p, d.x, d.y, 30, false, t); });
  const mine = st.players[me.id]; if (mine) { const d = mgPos(me.id, mine, dt, 290); mgCube(c, mine, d.x, d.y, 30, true, t); }
}

// ---- Buildups
function drawTag(c, dt) {
  const st = MG, t = mgNow(), b = st.bounds || { x0: 15, y0: 15, x1: 945, y1: 625 };
  c.fillStyle = "#3a1414"; c.fillRect(0, 0, 960, 640);
  c.fillStyle = "#1b2a1b"; c.fillRect(b.x0 - 15, b.y0 - 15, b.x1 - b.x0 + 30, b.y1 - b.y0 + 30);
  c.strokeStyle = "rgba(255,255,255,.06)"; c.lineWidth = 1;
  for (let x = 0; x < 960; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 640); c.stroke(); }
  for (let y = 0; y < 640; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(960, y); c.stroke(); }
  c.strokeStyle = "#e74c3c"; c.lineWidth = 3; c.strokeRect(b.x0 - 15, b.y0 - 15, b.x1 - b.x0 + 30, b.y1 - b.y0 + 30);
  const all = Object.entries(st.players), runners = all.filter(([, p]) => !p.it && !p.l).length;
  const draw = (id, p) => {
    const d = mgPos(id, p, dt, p.it ? 310 : 285), mine = id === me.id;
    mgCube(c, Object.assign({}, p, { a: 1 }), d.x, d.y, 30, mine, t);
    if (p.it) {
      c.save(); c.globalAlpha = 0.55; c.fillStyle = "#6ee76e"; c.fillRect(d.x - 15, d.y - 15, 30, 30); c.restore();
      c.font = "700 11px system-ui, sans-serif"; c.fillStyle = "#0b2"; c.textAlign = "center"; c.fillText(p.f ? "IT 👑" : "IT", d.x, d.y + 30);
    }
    if (p.fz && st.state === "play") {        // just tagged (or just started): can't move or tag yet
      c.save(); c.strokeStyle = "#8fd3ff"; c.lineWidth = 2; c.setLineDash([4, 3]); c.strokeRect(d.x - 19, d.y - 19, 38, 38); c.restore();
      c.font = "600 10px system-ui, sans-serif"; c.fillStyle = "#8fd3ff"; c.textAlign = "center"; c.fillText("frozen", d.x, d.y + (p.it ? 42 : 30));
    }
  };
  all.forEach(([id, p]) => { if (id !== me.id && !p.l) draw(id, p); });
  if (st.players[me.id]) draw(me.id, st.players[me.id]);
  if (st.state === "play") {
    const mine = st.players[me.id];
    mgBanner(c, mine && mine.it ? "You're IT: touch the others!" : "Don't get touched!", `${runners} still standing`, mine && mine.it ? "#6ee76e" : "#fff");
  }
}

// ---- Ultra Boss
function drawUltra(c, dt) {
  const st = MG, t = mgNow(), S = 960 / st.world.w, B = st.boss;
  c.fillStyle = "#14121a"; c.fillRect(0, 0, 960, 640);
  c.save(); c.scale(S, S);
  // floor
  c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 1;
  for (let x = 0; x <= st.world.w; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, st.world.h); c.stroke(); }
  for (let y = 0; y <= st.world.h; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(st.world.w, y); c.stroke(); }
  const W = st.world.w, H = st.world.h;
  // attacks underneath players: halves and fire
  (st.attacks || []).forEach(a => {
    const live = t >= a.live, k = live ? 1 : Math.max(0, Math.min(1, (t - a.at) / Math.max(1, a.live - a.at)));      // (your clock can be a hair behind the server's: never below 0)
    if (a.kind === "half") {
      const r = a.side === "left" ? [0, 0, W / 2, H] : a.side === "right" ? [W / 2, 0, W / 2, H] : a.side === "top" ? [0, 0, W, H / 2] : [0, H / 2, W, H / 2];
      if (live) { c.fillStyle = `rgba(255,${60 + 40 * Math.sin(t / 60)},0,.75)`; c.fillRect(...r); }
      else {
        c.save(); c.beginPath(); c.rect(...r); c.clip();
        c.fillStyle = `rgba(255,40,40,${0.12 + 0.12 * Math.sin(t / 90)})`; c.fillRect(...r);
        c.strokeStyle = "rgba(255,60,60,.35)"; c.lineWidth = 18;
        for (let i = -H; i < W; i += 70) { c.beginPath(); c.moveTo(i + (t / 20) % 70, 0); c.lineTo(i + H + (t / 20) % 70, H); c.stroke(); }
        c.restore();
        c.font = "800 64px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.85)";
        c.fillText(Math.ceil((a.live - t) / 1000), r[0] + r[2] / 2, r[1] + r[3] / 2 + 22);
      }
    }
    if (a.kind === "fire") a.spots.forEach(s => {
      if (live) { const g = c.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r); g.addColorStop(0, "#fff6c0"); g.addColorStop(0.4, "#ff9d00"); g.addColorStop(1, "rgba(255,40,0,.2)"); c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill(); }
      else {
        c.fillStyle = `rgba(255,70,0,${0.1 + 0.25 * k})`; c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(255,90,40,.9)"; c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, s.r * k, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = "rgba(255,90,40,.5)"; c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.stroke();
      }
    });
  });
  // boss
  const pulse = 0.5 + 0.5 * Math.sin(t / 220), charging = (st.attacks || []).some(a => t < a.live);
  const g = c.createRadialGradient(B.x, B.y, B.r * 0.5, B.x, B.y, B.r * 2.2); g.addColorStop(0, `rgba(255,${charging ? 40 : 120},40,${0.35 + 0.25 * pulse})`); g.addColorStop(1, "rgba(255,60,0,0)");
  c.fillStyle = g; c.fillRect(B.x - B.r * 2.3, B.y - B.r * 2.3, B.r * 4.6, B.r * 4.6);
  c.fillStyle = "#3b0d0d"; c.beginPath(); c.arc(B.x, B.y, B.r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#ff6b2a"; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + t / 1600; c.fillStyle = "#ff6b2a"; c.beginPath(); c.moveTo(B.x + Math.cos(an) * B.r, B.y + Math.sin(an) * B.r); c.lineTo(B.x + Math.cos(an + 0.2) * (B.r + 26), B.y + Math.sin(an + 0.2) * (B.r + 26)); c.lineTo(B.x + Math.cos(an + 0.4) * B.r, B.y + Math.sin(an + 0.4) * B.r); c.fill(); }
  c.fillStyle = charging ? "#fff" : "#ffcc33"; [-1, 1].forEach(s => { c.beginPath(); c.arc(B.x + s * 24, B.y - 12, 11 + (charging ? 3 * pulse : 0), 0, Math.PI * 2); c.fill(); });
  c.fillStyle = "#1a0505"; [-1, 1].forEach(s => { c.beginPath(); c.arc(B.x + s * 24, B.y - 10, 5, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = "#ffcc33"; c.fillRect(B.x - 26, B.y + 26, 52, 8);
  // lasers and rings on top
  (st.attacks || []).forEach(a => {
    const live = t >= a.live;
    if (a.kind === "laser") {
      const ang = a.a0 + a.spin * (Math.max(t, a.at) - a.at) / 1000;
      for (let i = 0; i < a.n; i++) {
        const th = ang + i * Math.PI * 2 / a.n, ex = B.x + Math.cos(th) * 1600, ey = B.y + Math.sin(th) * 1600;
        if (live) {
          c.strokeStyle = "rgba(255,80,40,.45)"; c.lineWidth = 52; c.beginPath(); c.moveTo(B.x, B.y); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = "#fff3b0"; c.lineWidth = 14; c.beginPath(); c.moveTo(B.x, B.y); c.lineTo(ex, ey); c.stroke();
        } else {
          c.strokeStyle = `rgba(255,60,60,${0.35 + 0.35 * Math.sin(t / 50)})`; c.lineWidth = 3; c.setLineDash([16, 12]);
          c.beginPath(); c.moveTo(B.x, B.y); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
          // which way it will turn
          const end = th + a.spin * (a.until - a.live) / 1000;
          c.strokeStyle = "rgba(255,60,60,.25)"; c.lineWidth = 2; c.beginPath(); c.arc(B.x, B.y, 260, Math.min(th, end), Math.max(th, end)); c.stroke();
        }
      }
    }
    if (a.kind === "ring") {
      const rad = live ? B.r + Math.max(0, a.speed * (t - a.live) / 1000) : B.r + 10;
      c.lineWidth = live ? 30 : 8; c.strokeStyle = live ? "rgba(255,170,60,.85)" : `rgba(255,60,60,${0.4 + 0.4 * Math.sin(t / 50)})`;
      const gs = a.gaps.map(g => ((g % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).sort((x, y) => x - y);
      for (let i = 0; i < gs.length; i++) {
        const from = gs[i] + a.gap / 2, to = (i + 1 < gs.length ? gs[i + 1] : gs[0] + Math.PI * 2) - a.gap / 2;
        c.beginPath(); c.arc(B.x, B.y, rad, from, to); c.stroke();
      }
      if (!live) gs.forEach(g => { c.fillStyle = "#7ee787"; c.beginPath(); c.arc(B.x + Math.cos(g) * (B.r + 40), B.y + Math.sin(g) * (B.r + 40), 7, 0, Math.PI * 2); c.fill(); });
    }
  });
  // players
  Object.entries(st.players).forEach(([id, p]) => {
    if (id === me.id || p.l) return;
    const d = mgPos(id, p, dt, 290); if (p.ds && p.a) mgDashTrail(c, d.x, d.y, d); if (p.sf && p.a) c.globalAlpha = 0.55; mgCube(c, p, d.x, d.y, 24, false, t); c.globalAlpha = 1;
  });
  const mine = st.players[me.id];
  if (mine) {
    const d = mgPos(me.id, mine, dt, 290);
    if (mine.a && mgDashing(performance.now())) mgDashTrail(c, d.x, d.y);
    if (mine.sf && mine.a) c.globalAlpha = 0.55;              // safe for a moment after a hit: see-through (steady, no blinking)
    mgCube(c, mine, d.x, d.y, 26, true, t); c.globalAlpha = 1;
    if (mine.a) { c.strokeStyle = mine.sf ? "rgba(126,231,135,.8)" : "rgba(255,204,51,.7)"; c.lineWidth = 2; c.beginPath(); c.arc(d.x, d.y, 26, 0, Math.PI * 2); c.stroke(); }
  }
  c.restore();
  // your lives (hearts), top left under the banner
  if (mine && st.lives && st.state !== "over") { c.font = "20px system-ui, sans-serif"; c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText("❤️".repeat(Math.max(0, mine.lv || 0)) + "🖤".repeat(Math.max(0, st.lives - (mine.lv || 0))), 14, 90); }
  // dash: ready, or how long until it is (a steady bar, no flashing)
  if (mine && mine.a && (st.state === "play" || st.state === "lobby")) mgDashHud(c);
  // header
  if (st.state === "lobby") mgBanner(c, `The Ultra Boss wakes up in ${mgClock(st.startAt - t)}`, `Find a good spot. You have ${st.lives || 1} ${st.lives > 1 ? "lives" : "life"}: each hit takes one.`, "#ffcc33");
  else if (st.state === "play") mgBanner(c, `Survive! ${mgClock(st.endAt - t)} left`, `${st.alive} still standing${mine && !mine.a ? " · you're out, watching" : ""}`, mine && mine.a ? "#fff" : "#a3a7b5");
}

// a soft streak behind a dashing cube (where it was a moment ago)
const mgTrails = {};
function mgDashTrail(c, x, y, key) {
  const k = key || mgTrails, tr = k._tr || (k._tr = []), now = performance.now();
  tr.push({ x, y, t: now }); while (tr.length && now - tr[0].t > 160) tr.shift();
  tr.forEach((q, i) => { c.globalAlpha = 0.12 + 0.25 * i / tr.length; c.fillStyle = "#ffe082"; c.fillRect(q.x - 11, q.y - 11, 22, 22); });
  c.globalAlpha = 1;
}

// ---- Dodgeball
function drawDuel(c, dt) {
  const st = MG, t = mgNow();
  c.fillStyle = "#16202b"; c.fillRect(0, 0, 960, 640);
  c.fillStyle = "#1e2c3a"; c.fillRect(470, 0, 20, 640);
  st.laneY.forEach((y, i) => { c.fillStyle = i % 2 ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.06)"; c.fillRect(0, y - 30, 960, 60); });
  const ids = Object.keys(st.players), b = st.ball;
  // where the ball will go
  if (b && b.state === "flying") { const y = st.laneY[Math.min(b.lane, st.laneY.length - 1)]; c.fillStyle = "rgba(255,60,60,.13)"; c.fillRect(0, y - 30, 960, 60); }
  ids.forEach(id => {
    const p = st.players[id], x = st.x[p.side], y = st.laneY[Math.min(p.row, st.laneY.length - 1)];
    const d = MG_DRAW[id] || (MG_DRAW[id] = { x, y }); d.x = x; if (!isFinite(d.y)) d.y = y; d.y += (y - d.y) * Math.min(1, dt * 22);
    mgCube(c, Object.assign({}, p, { a: !(st.state === "over" && st.winner && st.winner !== id) ? 1 : 0 }), d.x, d.y, 46, id === me.id, t);
  });
  if (b) {
    let bx, by;
    if (b.state === "held") {
      const h = st.players[b.holder], d = MG_DRAW[b.holder]; bx = st.x[h.side] + (h.side === "L" ? 40 : -40); by = d ? d.y : 320;
      const k = Math.max(0, (b.deadline - t) / (b.deadline - b.at));
      c.strokeStyle = "#ffcc33"; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
    } else if (b.state === "flying") {
      const from = st.players[b.from], to = from.side === "L" ? "R" : "L", p = Math.max(0, Math.min(1, (t - b.t0) / b.dur));
      bx = st.x[from.side] + (st.x[to] - st.x[from.side]) * p; by = st.laneY[Math.min(b.lane, st.laneY.length - 1)];
      c.fillStyle = "rgba(255,80,60,.35)"; for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(bx - (st.x[to] - st.x[from.side]) * 0.025 * i, by, 14 - i * 2, 0, Math.PI * 2); c.fill(); }
    }
    if (bx != null) { c.fillStyle = "#e53935"; c.beginPath(); c.arc(bx, by, 15, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
  }
  if (st.state === "play") {
    const mine = b && b.state === "held" && b.holder === me.id;
    mgBanner(c, mine ? "Your ball: line up and press Space!" : b && b.state === "flying" && b.from !== me.id ? "DODGE!" : "Get ready…", `${st.lanes} lanes · throw ${st.throws + 1}`, mine ? "#ffcc33" : "#fff");
  }
}

// ---------------------------------------------------------------- Idle Clicker
let mgPending = 0, mgFlush = null;
function mgClick() {
  if (mgPaused) { mgResume(); return; }
  mgPending++;
  const b = el("clickBtn"); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  if (MG_ME) { MG_ME.sq += MG_ME.click; el("clickSq").textContent = Math.floor(mgSqNow()).toLocaleString(); }
  if (!mgFlush) mgFlush = setTimeout(() => { mgFlush = null; const n = mgPending; mgPending = 0; if (n) mgSend({ t: "click", n }); }, 200);
}
el("clickBtn").onclick = mgClick;
// your squares right now: the server only sends them when something changes, so the screen counts up the per-second part itself
function mgSqNow() {
  const m = MG_ME; if (!m) return 0;
  const end = m.end ? m.end - (m.at || 0) + (m.got || Date.now()) : Infinity;          // midnight, on this computer's clock
  return m.sq + (m.auto || 0) * Math.max(0, Math.min(Date.now(), end) - (m.got || Date.now())) / 1000;
}
function mgClickerUI() {
  if (!MG || MG.mini !== "clicker") return;
  const m = MG_ME;
  if (m) {
    const sq = mgSqNow();
    el("clickSq").textContent = Math.floor(sq).toLocaleString();
    el("clickRates").textContent = `${m.click} per click · ${m.auto.toLocaleString()} every second (even while you're away)`;
    el("clickRank").textContent = m.rank ? `You're number ${m.rank}` : "";
    const ks = Object.keys(MINI.CLICK_UPGRADES);
    let shown = 0, teased = false;
    el("clickShop").innerHTML = ks.map(k => {
      const u = MINI.CLICK_UPGRADES[k], have = m.lv[k] || 0;
      if (!clickOpen(k, m.lv)) {
        if (teased) return "";
        teased = true;
        return `<div class="clickUp clickLocked"><b>🔒 ???</b><br><span class="small muted">Buy 1 ${esc(MINI.CLICK_UPGRADES[ks[ks.indexOf(k) - 1]].name)} to unlock</span></div>`;
      }
      shown++;
      const maxed = u.max && have >= u.max;
      return `<button type="button" class="clickUp" data-cu="${k}" ${!maxed && sq >= m.costs[k] ? "" : "disabled"}><b>${u.icon} ${u.name}</b> <span class="muted small">(you have ${have}${u.max ? "/" + u.max : ""})</span><br><span class="small">${u.desc}</span><span class="clickCost">${maxed ? "MAX" : "🟦 " + m.costs[k].toLocaleString()}</span></button>`;
    }).join("") + `<div class="muted small">${shown} of ${ks.length} upgrades unlocked</div>`;
    document.querySelectorAll("[data-cu]").forEach(b => b.onclick = () => mgSend({ t: "buy", item: b.dataset.cu }));
  }
  if (MG.top) el("clickTopNote") && (el("clickTopNote").textContent = "Updates every minute");
  if (MG.top) el("clickTop").innerHTML = MG.top.map(x => `<li class="${PROFILE && x.name.replace(/( \[[^\]]*\])+$/, "") === PROFILE.username ? "me" : ""}"><span>${esc(x.name)}</span><b>${x.sq.toLocaleString()}</b></li>`).join("") || "<li class='muted'>Nobody yet</li>";
  el("clickEnds").textContent = MG.state === "over" ? "Today's Idle Clicker is over." : `Most squares at midnight wins ${MINI.CLICK_WIN} points. Ends in ${mgClock(MG.endsAt - mgNow())}. ${MG.count} playing today.`;
}
setInterval(() => { if (MG && MG.mini === "clicker" && !el("miniScreen").hidden && !mgPaused) mgClickerUI(); }, 1000);

// Pausing: the Idle Clicker doesn't need a connection while you're not clicking (your squares keep growing),
// and every open connection keeps one of the free servers awake. So we let go of it:
//  - the server pauses you after 3 minutes without a click or buy
//  - this page pauses you 30 seconds after you switch to another tab, and carries on when you come back
let mgPaused = false, mgHideTimer = null;
function mgPause(byTab) {
  mgPaused = true; mgJoined = false;
  if (MG_SOCK) { try { MG_SOCK.close(); } catch (e) {} }
  const m = MG_ME;
  el("miniOverlayBox").innerHTML = `<h2>⏸️ Paused</h2>
    <p>${byTab ? "You switched to another tab, so the clicker paused." : "No clicks for a few minutes, so the clicker paused."}</p>
    <p class="small">Your squares <b>keep growing</b> while you're away${m && m.auto ? ` (${m.auto.toLocaleString()} every second)` : ""}.</p>
    <p class="muted small">Pausing keeps Clap Catch's free servers from running out.</p>
    <button type="button" id="mgResume">Keep playing</button>`;
  el("miniOverlay").hidden = false;
  el("mgResume").onclick = () => mgResume();
}
async function mgResume() {
  if (!mgPaused || !MG_KEY) return;
  const b = el("mgResume"); if (b) { b.disabled = true; b.textContent = "Coming back…"; }
  try { await joinMini(MG_KEY); el("miniOverlay").hidden = true; }
  catch (e) { toast(e.message, true); if (b) { b.disabled = false; b.textContent = "Keep playing"; } }
}
document.addEventListener("visibilitychange", () => {
  if (!MG || MG.mini !== "clicker" || el("miniScreen").hidden) return;
  clearTimeout(mgHideTimer);
  if (document.hidden) { if (!mgPaused) mgHideTimer = setTimeout(() => { if (document.hidden && !mgPaused) mgPause(true); }, +(window.CC_TEST_HIDE_MS || 30000)); }
  else if (mgPaused && el("mgResume")) mgResume();       // came back: carry on by itself
});

// ---------------------------------------------------------------- admin: pick tomorrow's minigame
async function refreshMiniAdmin(d) {
  if (!PROFILE || !PROFILE.isAdmin || !el("adminMiniCard")) return;
  try { d = d || await api("mini"); } catch (e) { el("adminMiniNow").textContent = e.message; return; }
  el("adminMiniNow").innerHTML = `Today: <b>${MINI.ICONS[d.today]} ${MINI.NAMES[d.today]}</b> · Tomorrow: <b>${MINI.ICONS[d.tomorrow]} ${MINI.NAMES[d.tomorrow]}</b>${d.pending ? ` <span class="tag">picked by ${esc(d.pending.by)}</span>` : " (next in the list)"}`;
  const sel = el("adminMiniPick");
  if (!sel.options.length) sel.innerHTML = MINI.ORDER.map(id => `<option value="${id}">${MINI.ICONS[id]} ${MINI.NAMES[id]}</option>`).join("");
  el("adminMiniCancel").hidden = !d.pending;
  el("adminMiniOffRow").hidden = !PROFILE.isOwner;        // only bajajhamish can switch it off and on
  el("adminMiniNowBtn").hidden = el("adminMiniNowNote").hidden = !PROFILE.isOwner;    // ...or change today's straight away
  el("adminMiniOff").textContent = d.off ? "Turn the daily minigame back on" : "Turn the daily minigame off";
  el("adminMiniOff").className = d.off ? "" : "secondary";
  el("adminMiniOwner").hidden = !PROFILE.isOwner;          // bajajhamish: a 2nd minigame for today, and the Ultra Boss any time
  const xs = el("adminExtraPick");
  if (!xs.options.length) xs.innerHTML = MINI.ORDER.filter(id => id !== "ultra").map(id => `<option value="${id}">${MINI.ICONS[id]} ${MINI.NAMES[id]}</option>`).join("");
  el("adminExtraNow").innerHTML = d.extra ? `<b>${MINI.ICONS[d.extra]} ${MINI.NAMES[d.extra]}</b>` : "none";
  el("adminExtraOff").hidden = !d.extra; el("adminExtraSet").textContent = d.extra ? "Change it" : "Add it";
  const u = d.ultraRun, t = Date.now();
  el("adminUltraNow").innerHTML = u ? (t < u.startAt ? `<b>doors open</b>, the boss wakes up in ${mgClock(u.startAt - t)}` : `<b>on now</b>, ends in ${mgClock(u.endAt - t)}`) : "not running";
  el("adminUltraRun").hidden = !!u; el("adminUltraStop").hidden = !u;
  el("adminMiniOffNote").textContent = d.off ? `It's OFF${d.offBy ? ` (turned off by ${d.offBy})` : ""}: players see "switched off" and can't start one. Games already running finish normally.` : "";
}
el("adminMiniOff").onclick = async () => {
  const off = !/back on/.test(el("adminMiniOff").textContent);
  if (off && !confirm("Turn the daily minigame off for everyone? (Games already running finish normally.)")) return;
  try { const d = await api("miniOff", { off }); toast(off ? "Daily minigame switched off" : "Daily minigame is back on"); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminMiniSet").onclick = async () => { try { const d = await api("miniSet", { id: el("adminMiniPick").value }); toast(`Tomorrow's minigame: ${MINI.NAMES[d.tomorrow]}`); refreshMiniAdmin(); loadMiniInfo(); } catch (e) { toast(e.message, true); } };
el("adminMiniNowBtn").onclick = async () => {
  const id = el("adminMiniPick").value;
  if (!confirm(`Switch TODAY's minigame to ${MINI.NAMES[id]} right now?\n\nEvery game of today's minigame stops straight away, and nobody gets points for it.`)) return;
  try { const d = await api("miniNow", { id }); toast(`Today's minigame is now ${MINI.NAMES[d.today]}${d.stopped ? ` (${d.stopped} player${d.stopped === 1 ? "" : "s"} stopped)` : ""}`); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminExtraSet").onclick = async () => {
  const id = el("adminExtraPick").value;
  try { const d = await api("miniExtra", { id }); toast(`${MINI.NAMES[id]} is on today too${d.stopped ? ` (${d.stopped} player${d.stopped === 1 ? "" : "s"} in the old one stopped)` : ""}`); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminExtraOff").onclick = async () => {
  if (!confirm("Take today's 2nd minigame away? Its games stop straight away (no points for them).")) return;
  try { const d = await api("miniExtra", { id: null }); toast("2nd minigame taken away"); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminUltraRun").onclick = async () => {
  if (!confirm("Run the Ultra Boss now? Doors open straight away for everyone, the boss wakes up in 5 minutes and fights for 10. Survivors get " + MINI.ULTRA_PTS + " points.")) return;
  try { const d = await api("ultraRun"); toast("Ultra Boss run started: doors are open!"); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminUltraStop").onclick = async () => {
  if (!confirm("Stop the Ultra Boss run? Everyone in it is sent out with no points.")) return;
  try { const d = await api("ultraRun", { stop: true }); toast(`Ultra Boss run stopped${d.stopped ? ` (${d.stopped} player${d.stopped === 1 ? "" : "s"})` : ""}`); refreshMiniAdmin(d); loadMiniInfo(); } catch (e) { toast(e.message, true); }
};
el("adminMiniCancel").onclick = async () => { try { await api("miniCancel"); toast("Cancelled: back to the normal order"); refreshMiniAdmin(); loadMiniInfo(); } catch (e) { toast(e.message, true); } };

// ---------------------------------------------------------------- admin (L-I-O): sure thing
async function refreshSure() {
  try {
    const list = await api("sureList");
    el("sureList").innerHTML = list.length ? list.map(u => `<div class="adminRow"><span>💎 <b>${esc(u.username)}</b>: their next Platinum or Diamond will work</span><button type="button" class="secondary" data-sureoff="${esc(u.username)}">Cancel</button></div>`).join("") : "<div class='muted'>Nobody right now.</div>";
    document.querySelectorAll("[data-sureoff]").forEach(b => b.onclick = async () => { try { await api("sureSet", { username: b.dataset.sureoff, on: false }); refreshSure(); } catch (e) { toast(e.message, true); } });
  } catch (e) { el("sureList").textContent = e.message; }
}
el("sureAddBtn").onclick = async () => {
  const u = el("sureUser").value.trim(); if (!u) return;
  try { const r = await api("sureSet", { username: u }); el("sureUser").value = ""; toast(`${r.username}'s next Platinum or Diamond will work`); refreshSure(); } catch (e) { toast(e.message, true); }
};

// ---- Reaction Clap
function drawReact(c, dt) {
  const st = MG, t = mgNow(), ids = Object.keys(st.players);
  const go = st.sign && !st.sign.fake, fake = st.sign && st.sign.fake;
  c.fillStyle = go ? "#14361d" : "#1b1f2b"; c.fillRect(0, 0, 960, 640);         // a calm colour change (no flashing)
  if (st.state === "play") mgBanner(c, `Round ${st.round} of ${st.rounds}`, st.phase === "res" ? (st.best ? `Fastest: ${st.players[st.best.id] ? st.players[st.best.id].n : "?"} (${st.best.ms} ms)` : "Nobody clapped in time") : "Wait for CLAP! … then press Space", "#fff");
  c.textAlign = "center";
  if (st.sign) { c.font = "900 120px system-ui, sans-serif"; c.fillStyle = go ? "#7ee787" : "#ffb74d"; c.fillText(st.sign.w, 480, 260); }
  else if (st.phase === "ready") { c.font = "700 44px system-ui, sans-serif"; c.fillStyle = "#8a93a8"; c.fillText("Get ready…", 480, 250); }
  // everyone: cube, name, points, and this round's time
  const n = ids.length, w = 960 / Math.max(1, n);
  ids.forEach((id, i) => {
    const p = st.players[id], x = w * i + w / 2, y = 420;
    mgCube(c, Object.assign({ a: p.l ? 0 : 1 }, p), x, y, 46, id === me.id, t, true);
    const nm = id === me.id ? "You" : p.n.replace(/( \[[^\]]*\])+$/, "");
    c.font = "600 13px system-ui, sans-serif"; c.fillStyle = id === me.id ? "#ffcc33" : "#dfe3ea"; c.fillText(nm.length > 14 ? nm.slice(0, 13) + "…" : nm, x, y + 44);
    c.font = "800 20px system-ui, sans-serif"; c.fillStyle = "#fff"; c.fillText(`${p.sc}`, x, y + 70);
    if (p.r != null) { c.font = "700 15px system-ui, sans-serif"; c.fillStyle = p.r < 0 ? "#ff8a80" : "#7ee787"; c.fillText(p.r < 0 ? "too early!" : `${p.r} ms`, x, y - 34); }
  });
}

// ---- Memory Lanes
let memMine = [], memRound = 0;
const memDot = i => [330 + (i % 3) * 150, 170 + Math.floor(i / 3) * 150];
function memPress(i) {
  const st = MG, p = st && st.players[me.id];
  if (!st || st.state !== "play" || st.phase !== "input" || !p || !p.a || p.d || i < 0 || i > 8) return;
  if (memRound !== st.round) { memRound = st.round; memMine = []; }
  if (memMine.length >= st.seq.length) return;
  memMine.push(i); memMine.t = performance.now(); memMine.last = i;
  if (memMine.length === st.seq.length || memMine[memMine.length - 1] !== st.seq[memMine.length - 1]) mgSend({ t: "answer", a: memMine.slice() });     // done (or already wrong): send it once
}
el("mc").addEventListener("pointerdown", ev => {
  if (!MG || MG.mini !== "memory") return;
  const r = el("mc").getBoundingClientRect(), x = (ev.clientX - r.left) * 960 / r.width, y = (ev.clientY - r.top) * 640 / r.height;
  for (let i = 0; i < 9; i++) { const [dx, dy] = memDot(i); if (Math.hypot(x - dx, y - dy) < 58) return memPress(i); }
});
function drawMemory(c, dt) {
  const st = MG, t = mgNow(), mine = st.players[me.id], now = performance.now();
  if (memRound !== st.round) { memRound = st.round; memMine = []; }
  c.fillStyle = "#1a1830"; c.fillRect(0, 0, 960, 640);
  let lit = -1, sub = "";
  if (st.state === "play" && st.phase === "show") {
    const k = Math.floor((t - st.showAt) / st.step), into = (t - st.showAt) - k * st.step;
    if (k >= 0 && k < st.seq.length && into < st.on) lit = st.seq[k];
    sub = t < st.showAt ? "Watch…" : `Watch… ${Math.min(st.seq.length, Math.max(0, k + 1))} of ${st.seq.length}`;
  } else if (st.phase === "input") sub = mine && !mine.a ? "You're out: watching" : mine && mine.d ? "Done! Waiting for everyone else…" : `Your turn: ${memMine.length} of ${st.seq.length} · ${Math.max(0, Math.ceil((st.endAt - t) / 1000))}s left`;
  else if (st.phase === "res") sub = "Next round…";
  if (st.state === "play") mgBanner(c, `Round ${st.round} · ${st.seq.length} dots`, sub, "#fff");
  for (let i = 0; i < 9; i++) {
    const [x, y] = memDot(i), on = i === lit, mineHit = st.phase === "input" && memMine.last === i && now - memMine.t < 250;
    c.fillStyle = on ? "#ffd54f" : mineHit ? "#90caf9" : "#2e2b52"; c.beginPath(); c.arc(x, y, 52, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 3; c.stroke();
    c.font = "700 18px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = on ? "#3e2700" : "#8b86b8"; c.fillText(i + 1, x, y + 6);
  }
  // how far you are, and anything wrong (from what you've pressed)
  if (st.phase === "input" && memMine.length) {
    const wrong = memMine.some((v, i) => v !== st.seq[i]);
    c.font = "700 16px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = wrong ? "#ff8a80" : "#7ee787";
    c.fillText(wrong ? "Wrong one!" : "●".repeat(memMine.length) + "○".repeat(Math.max(0, st.seq.length - memMine.length)), 480, 600);
  }
  // everyone down the side: still in, out, done
  Object.entries(st.players).forEach(([id, p], k) => {
    const y = 110 + k * 48, nm = id === me.id ? "You" : p.n.replace(/( \[[^\]]*\])+$/, ""); mgCube(c, Object.assign({}, p, { a: p.a }), 50, y, 28, id === me.id, t, true);
    c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left"; c.fillStyle = !p.a ? "#6b6f80" : id === me.id ? "#ffcc33" : "#dfe3ea";
    c.fillText(`${nm.length > 14 ? nm.slice(0, 13) + "…" : nm}${!p.a ? " · out" : st.phase === "input" && p.d ? " ✓" : ""}`, 72, y + 5);
  });
}

// ---- King of the Dot
function drawKing(c, dt) {
  const st = MG, t = mgNow(), z = st.zone, nz = st.next;
  c.fillStyle = "#1d2620"; c.fillRect(0, 0, 960, 640);
  if (nz) { c.setLineDash([8, 8]); c.strokeStyle = "rgba(255,213,79,.6)"; c.lineWidth = 3; c.beginPath(); c.arc(nz.x, nz.y, nz.r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
  if (z) {
    const on = Object.values(st.players).filter(p => !p.l && Math.hypot(p.x - z.x, p.y - z.y) <= z.r).length;
    c.fillStyle = on === 1 ? "rgba(255,213,79,.55)" : on > 1 ? "rgba(255,183,77,.42)" : "rgba(255,213,79,.3)";
    c.beginPath(); c.arc(z.x, z.y, z.r, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#ffd54f"; c.lineWidth = 3; c.stroke();
    c.font = "700 13px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff8e1"; c.fillText(on > 1 ? `shared ÷${on}` : "👑", z.x, z.y + 5);
  }
  Object.entries(st.players).forEach(([id, p]) => { if (id === me.id || p.l) return; const d = mgPos(id, p, dt, 290); if (p.ds) mgDashTrail(c, d.x, d.y, d); mgCube(c, p, d.x, d.y, 30, false, t); c.font = "700 11px system-ui"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(p.pts || 0, d.x, d.y + 28); });
  const mine = st.players[me.id];
  if (mine) { const d = mgPos(me.id, mine, dt, 290); if (mgDashing(performance.now())) mgDashTrail(c, d.x, d.y); mgCube(c, mine, d.x, d.y, 30, true, t); c.font = "700 11px system-ui"; c.textAlign = "center"; c.fillStyle = "#ffcc33"; c.fillText(mine.pts || 0, d.x, d.y + 28); }
  if (st.state === "play") {
    const top = Object.values(st.players).filter(p => !p.l).sort((a, b) => (b.pts || 0) - (a.pts || 0)).slice(0, 3).map(p => `${p.n} ${p.pts || 0}`).join(" · ");
    mgBanner(c, `${Math.max(0, Math.ceil((st.endAt - t) / 1000))}s left${nz ? " · the dot is moving!" : ""}`, top, "#ffd54f");
    if (mine) mgDashHud(c);
  }
}
// the dash bar (Ultra Boss and King of the Dot)
function mgDashHud(c) {
  const left = Math.max(0, mgDashReady - performance.now()), ready = left <= 0, w = 200, x = 960 - 16 - 200, y = 604, cd = mgDashCd(MG);
  c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(x - 6, y - 18, w + 12, 32);
  c.fillStyle = "rgba(255,255,255,.15)"; c.fillRect(x, y + 4, w, 6);
  c.fillStyle = ready ? "#7ee787" : "#ffcc33"; c.fillRect(x, y + 4, w * (ready ? 1 : 1 - left / cd), 6);
  c.font = "bold 12px system-ui, sans-serif"; c.textAlign = "left"; c.fillStyle = "#fff";
  c.fillText(ready ? "⚡ Dash ready · Shift (while moving)" : `⚡ Dash in ${Math.ceil(left / 1000)}s`, x, y);
}

// ---- Floor is Lava
function drawLava(c, dt) {
  const st = MG, t = mgNow(), w = performance.now(), sec = w / 1000, cols = st.cols || 8, rows = st.rows || 5, TW = 960 / cols, TH = 640 / rows;
  c.fillStyle = "#2a1a2e"; c.fillRect(0, 0, 960, 640);
  (st.tiles || "").split("").forEach((v, i) => {
    const x = (i % cols) * TW, y = Math.floor(i / cols) * TH, cx = x + TW / 2, cy = y + TH / 2;
    if (v === "2") {                // lava: flowing blobs and slow bubbles
      const g = c.createLinearGradient(x, y, x + TW, y + TH); g.addColorStop(0, "#ff8a00"); g.addColorStop(1, "#e63200"); c.fillStyle = g; c.fillRect(x, y, TW, TH);
      c.save(); c.beginPath(); c.rect(x, y, TW, TH); c.clip();
      for (let k = 0; k < 3; k++) { const bx = x + ((k * 47 + sec * 14) % (TW + 60)) - 30, by = y + 20 + k * 38 + Math.sin(sec + k + i) * 6; c.fillStyle = "rgba(255,214,80,.45)"; c.beginPath(); c.ellipse(bx, by, 26, 9, 0, 0, Math.PI * 2); c.fill(); }
      const f = (sec * 0.5 + i * 0.37) % 1; c.fillStyle = "#ffd34d"; c.strokeStyle = "#a82200"; c.lineWidth = 2; c.beginPath(); c.arc(cx + Math.sin(i) * 25, cy + Math.cos(i) * 25, 3 + f * 8, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    } else {                        // stone slabs (a warm glow and cracks when they're about to go)
      c.fillStyle = (i + Math.floor(i / cols)) % 2 ? "#6b5b7b" : "#625370"; c.fillRect(x + 3, y + 3, TW - 6, TH - 6);
      c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(x + 3, y + 3, TW - 6, 10);
      if (v === "1") {
        const k = st.warnUntil ? Math.max(0, Math.min(1, 1 - (st.warnUntil - t) / 1700)) : 1;
        c.fillStyle = `rgba(255,${140 - 60 * k},0,${0.35 + 0.35 * k})`; c.fillRect(x + 3, y + 3, TW - 6, TH - 6);
        c.strokeStyle = `rgba(255,230,120,${0.4 + 0.5 * k})`; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 30, cy - 20); c.lineTo(cx - 6, cy); c.lineTo(cx - 14, cy + 22); c.moveTo(cx - 6, cy); c.lineTo(cx + 24, cy - 8); c.lineTo(cx + 34, cy + 18); c.stroke();
        if (st.warnUntil) { c.font = "900 26px Nunito, system-ui, sans-serif"; c.textAlign = "center"; c.lineWidth = 5; c.strokeStyle = "#3a1200"; const n = Math.max(0, (st.warnUntil - t) / 1000).toFixed(1); c.strokeText(n, cx, cy + 9); c.fillStyle = "#fff"; c.fillText(n, cx, cy + 9); }
      }
      c.strokeStyle = "#1b1530"; c.lineWidth = 3; c.strokeRect(x + 3, y + 3, TW - 6, TH - 6);
    }
  });
  for (let i = 0; i < 18; i++) { const k = (sec * 0.15 + i * 0.13) % 1, x = (i * 97) % 960 + Math.sin(sec + i) * 10, y = 660 - k * 700; c.fillStyle = `rgba(255,${170 + (i % 3) * 30},70,${0.7 * (1 - k)})`; c.fillRect(x, y, 3, 3); }     // embers drifting up
  Object.entries(st.players).forEach(([id, p]) => { if (id === me.id || p.l) return; const d = mgPos(id, p, dt, 290); if (p.ds) mgDashTrail(c, d.x, d.y, d); mgCube(c, p, d.x, d.y, 30, false, t); });
  const mine = st.players[me.id];
  if (mine) { const d = mgPos(me.id, mine, dt, 290); if (mgDashing(performance.now())) mgDashTrail(c, d.x, d.y); mgCube(c, mine, d.x, d.y, 30, true, t); }
  if (st.state === "play") {
    const alive = Object.values(st.players).filter(p => p.a && !p.l).length;
    mgBanner(c, `🌋 ${Math.max(0, Math.ceil((st.endAt - t) / 1000))}s left · ${alive} standing`, mine && !mine.a ? "You fell in! Watching the rest." : "Get off the glowing squares before they turn to lava!", mine && !mine.a ? "#a3a7b5" : "#ffb74d");
    if (mine && mine.a) mgDashHud(c);
  }
}
// ---- Red Light Green Light
function drawRlgl(c, dt) {
  const st = MG, t = mgNow(), sec = performance.now() / 1000, L = st.light || "red", col = L === "green" ? "#2e7d32" : L === "yellow" ? "#f9a825" : "#c62828";
  // a grassy race track: lanes, swaying grass at the edges, a chequered finish
  const g = c.createLinearGradient(0, 0, 960, 0); g.addColorStop(0, "#58c45a"); g.addColorStop(1, "#3ea54b"); c.fillStyle = g; c.fillRect(0, 0, 960, 640);
  for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.04)"; c.fillRect(0, 70 + k * 70, 960, 70); }
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.setLineDash([18, 14]); for (let k = 1; k < 8; k++) { c.beginPath(); c.moveTo(0, 70 + k * 70); c.lineTo(960, 70 + k * 70); c.stroke(); } c.setLineDash([]);
  c.fillStyle = "rgba(255,255,255,.8)"; c.fillRect((st.startX || 50) + 22, 70, 6, 570);
  for (let i = 0; i < 40; i++) { const x = (i * 211) % 960, y = i % 2 ? 76 : 632, sw = Math.sin(sec * 1.7 + i) * 4; c.strokeStyle = "#2b8a3a"; c.lineWidth = 3; c.lineCap = "round"; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + j * 4, y); c.lineTo(x + j * 6 + sw, y - 10); c.stroke(); } }
  const fx = st.finish || 900;              // the chequered finish line
  for (let y = 70, k = 0; y < 640; y += 16, k++) for (let j = 0; j < 2; j++) { c.fillStyle = (k + j) % 2 ? "#222" : "#f2f2f2"; c.fillRect(fx + j * 12, y, 12, 16); }
  c.strokeStyle = "#1b1530"; c.lineWidth = 3; c.strokeRect(fx, 70, 24, 570);
  // the traffic light (top right): a cartoon box, the lit one glows softly
  c.fillStyle = "#2b2b3a"; c.strokeStyle = "#1b1530"; c.lineWidth = 4; c.beginPath(); c.roundRect ? c.roundRect(790, 80, 150, 60, 14) : c.rect(790, 80, 150, 60); c.fill(); c.stroke();
  ["red", "yellow", "green"].forEach((k, i) => {
    const on = k === L, cx = 818 + i * 47, cc = { red: "#ff5252", yellow: "#ffd54f", green: "#69f0ae" }[k];
    if (on) { const gg = c.createRadialGradient(cx, 110, 4, cx, 110, 34); gg.addColorStop(0, cc + "aa"); gg.addColorStop(1, cc + "00"); c.fillStyle = gg; c.fillRect(cx - 34, 76, 68, 68); }
    c.fillStyle = on ? cc : "#454556"; c.beginPath(); c.arc(cx, 110, 17, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#1b1530"; c.lineWidth = 3; c.stroke();
    if (on) { c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.arc(cx - 5, 104, 5, 0, Math.PI * 2); c.fill(); }
  });
  const sp = st.speed || MINI.RL_SPEED;
  Object.entries(st.players).forEach(([id, p]) => { if (id === me.id || p.l) return; const d = mgPos(id, p, dt, sp); mgCube(c, p, d.x, d.y, 26, false, t); if (p.dn) { c.font = "16px system-ui"; c.textAlign = "center"; c.fillText(["🥇", "🥈", "🥉"][p.dn - 1] || "✔", d.x, d.y + 34); } });
  const mine = st.players[me.id];
  if (mine) { const d = mgPos(me.id, mine, dt, sp); mgCube(c, mine, d.x, d.y, 26, true, t); }
  if (st.state === "play") {
    const msg = L === "green" ? "🟢 GREEN: GO!" : L === "yellow" ? "🟡 Get ready to stop…" : "🔴 RED: DON'T MOVE!";
    mgBanner(c, mine && !mine.a ? "You moved on red: out" : mine && mine.dn ? `You finished ${["1st", "2nd", "3rd"][mine.dn - 1] || mine.dn + "th"}!` : msg, `${Math.max(0, Math.ceil((st.endAt - t) / 1000))}s left · first 3 over the line win`, col);
  }
}
// ---- Lights Out (hide and seek in the dark)
// The server only sends the hiders you could actually see, so the darkness here is just how it looks.
let loDark = null;
function drawLights(c, dt) {
  const st = MG, t = mgNow(), sec = performance.now() / 1000, mine = st.players[me.id], hunter = mine && mine.h;
  // the floor: a night-time courtyard (grass and stone path), crates to hide behind
  const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, "#2f6b45"); g.addColorStop(1, "#24563a"); c.fillStyle = g; c.fillRect(0, 0, 960, 640);
  c.fillStyle = "#7c6f62"; c.fillRect(0, 300, 960, 44); c.fillRect(458, 0, 44, 640);
  for (let x = 0; x < 960; x += 44) { c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2; c.strokeRect(x, 300, 44, 44); }
  for (let y = 0; y < 640; y += 44) c.strokeRect(458, y, 44, 44);
  for (let i = 0; i < 60; i++) { const x = (i * 157) % 960, y = (i * 97) % 640, sw = Math.sin(sec * 1.5 + i) * 3; c.strokeStyle = "#3f8f58"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sw, y - 9); c.moveTo(x + 4, y); c.lineTo(x + 6 + sw, y - 7); c.stroke(); }
  (st.boxes || []).forEach(([x, y, w, h]) => {
    c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(x + 6, y + 8, w, h);
    c.fillStyle = "#b07a3c"; c.fillRect(x, y, w, h); c.strokeStyle = "#1b1530"; c.lineWidth = 4; c.strokeRect(x, y, w, h);
    c.strokeStyle = "#8a5a28"; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 6, y + 6); c.lineTo(x + w - 6, y + h - 6); c.moveTo(x + w - 6, y + 6); c.lineTo(x + 6, y + h - 6); c.stroke();
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x + 4, y + 4, w - 8, 6);
  });
  // everyone you can see (the server didn't send the others)
  const ids = Object.keys(st.players), draw = {};
  Object.keys(MG_DRAW).forEach(id => { if (!st.players[id]) delete MG_DRAW[id]; });       // out of sight: when they're seen again, they appear where they are
  ids.forEach(id => { const p = st.players[id]; if (p.l) return; draw[id] = mgPos(id, p, dt, p.h ? MINI.LO_HUNT_SPEED : MINI.LO_HIDE_SPEED); });
  // the darkness: light around you, and around every hunter's torch (a gentle flicker, never a flash)
  const dk = loDark || (loDark = document.createElement("canvas")); dk.width = 960; dk.height = 640;
  const d = dk.getContext("2d"); d.globalCompositeOperation = "source-over"; d.fillStyle = st.state === "play" ? "rgba(6,6,20,.93)" : "rgba(6,6,20,.55)"; d.fillRect(0, 0, 960, 640);
  d.globalCompositeOperation = "destination-out";
  const hole = (x, y, r) => { const gg = d.createRadialGradient(x, y, r * 0.35, x, y, r); gg.addColorStop(0, "rgba(0,0,0,1)"); gg.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = gg; d.fillRect(x - r, y - r, r * 2, r * 2); };
  ids.forEach(id => { const p = st.players[id], q = draw[id]; if (!q) return; if (p.h) hole(q.x, q.y, st.torch * (1 + Math.sin(sec * 3 + id.length) * 0.02)); else if (id === me.id && p.a) hole(q.x, q.y, st.glow); });
  c.drawImage(dk, 0, 0);
  // warm torch light on top
  ids.forEach(id => { const p = st.players[id], q = draw[id]; if (!q || !p.h) return; const gg = c.createRadialGradient(q.x, q.y, 10, q.x, q.y, st.torch); gg.addColorStop(0, "rgba(255,220,120,.18)"); gg.addColorStop(1, "rgba(255,220,120,0)"); c.fillStyle = gg; c.fillRect(q.x - st.torch, q.y - st.torch, st.torch * 2, st.torch * 2); });
  ids.forEach(id => {
    const p = st.players[id], q = draw[id]; if (!q) return;
    if (p.ds) mgDashTrail(c, q.x, q.y, q);
    if (!p.h && !p.a) c.globalAlpha = 0.35;
    mgCube(c, p, q.x, q.y, 28, id === me.id, t); c.globalAlpha = 1;
    if (p.h) { c.font = "18px system-ui"; c.textAlign = "center"; c.fillText("🔦", q.x + 22, q.y + 6); }
  });
  if (st.state === "play") {
    const hiding = st.hideUntil && t < st.hideUntil;
    const head = hunter ? (hiding ? `Count to ${Math.ceil((st.hideUntil - t) / 1000)}… (you're a HUNTER)` : "🔦 Find the hiders!") : mine && !mine.a ? "You were found! Watching the rest." : hiding ? `HIDE! Hunters start in ${Math.ceil((st.hideUntil - t) / 1000)}s` : "Stay hidden!";
    mgBanner(c, head, `${Math.max(0, Math.ceil(((st.endAt || t) - t) / 1000))}s left · ${st.free != null ? st.free : "?"} still hidden`, hunter ? "#ffd54f" : mine && !mine.a ? "#a3a7b5" : "#9be7ff");
    if (mine && mine.a) mgDashHud(c);
  }
}
