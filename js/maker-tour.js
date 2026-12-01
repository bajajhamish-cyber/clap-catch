// ======================================================================
//  maker-tour.js: the Level Maker tutorial. A step-by-step tour that
//  lights up each part of the Level Maker and says what it does.
//  Shows by itself the first time you make a level, and any time from
//  the "📖 Tutorial" button at the top of the Level Maker tab.
// ======================================================================
const MT_STEPS = [
  { title: "Welcome to the Level Maker!", text: `Here you build your own Clap Catch levels, play them, share them with friends, and play everyone else's.<br><br>
    <b>Making a new level costs 150 points.</b> After that, editing it, playing it, sharing its code and publishing it are all free. You can keep 10 levels and publish 3.<br><br>
    This tour shows you every part. It takes about 2 minutes. You can skip it any time and open it again with the <b>📖 Tutorial</b> button.` },
  { sel: ".mkDraftRow", tab: "make", title: "Your level", text: `This bar is for <b>your</b> levels.<br>
    • <b>The list</b> switches between the levels you've made.<br>
    • <b>New level · 150</b> makes another one.<br>
    • <b>Save</b> is free. It checks your level and gives you its share code. "Unsaved changes" means you've changed something since you last saved.<br>
    • <b>Delete</b> removes a level (you don't get the 150 back).` },
  { sel: ".mkModes", build: true, title: "Two ways to make a level", text: `<b>Build your own</b> (what you'll see in this tour): dots, arrows, enemies and shapes anywhere, with a timeline of phases, speech, effects and shape changes.<br><br>
    <b>Quick level</b>: just sliders. Pick dodge, catch or boss, then lanes, speed, waves and special balls. Good for a fast idea.` },
  { sel: "#arCanvas", build: true, title: "The board", text: `This is your level. The <b>white circles are dots</b>: the only places the player can stand. The <b>green</b> one is where they start.<br>
    The <b>coloured squares are enemies</b>. They throw balls at the dots.<br><br>
    Pick a tool above the board, then click the board to use it. Whatever you pick shows its settings in the <b>panel on the right</b>.` },
  { sel: '[data-tool="select"]', build: true, title: "⬚ Select", text: `The tool you'll use most. Click a <b>dot</b>, an <b>enemy</b> or a <b>shape</b> to pick it: its settings open in the panel on the right. Drag to move it.<br><br>
    Clicking an enemy (or right-clicking it) opens its menu: <b>Ball types</b>, <b>Shoot pattern</b>, <b>Walk pattern</b> and <b>Settings</b>.<br>
    Shortcuts: V Select, D Dot, A Arrow, E Enemy, H Shape, X Erase, Delete removes what's picked.` },
  { sel: '[data-tool="dot"]', build: true, title: "● Dots", text: `Click to add a dot the player can stand on (up to 16). Each new dot gets an arrow from the one before, so clicking dots in order already makes a path.<br><br>
    Select a dot to make it the <b>start</b>, the <b>goal</b>, or <b>brittle</b>: it breaks a second after you step on it and comes back after the time you pick. Still on it when it breaks? A life lost.` },
  { sel: '[data-tool="arrow"]', build: true, title: "➜ Arrows: how the player moves", text: `<b>W</b> follows the arrow <b>out of</b> the player's dot, <b>S</b> goes back along the arrow <b>into</b> it.<br><br>
    Click a dot, then the dot W should go to. Click a dot twice to remove its arrow. Each dot has one arrow out and one in.` },
  { sel: '[data-tool="enemy"]', build: true, title: "■ Enemies", text: `Click empty space to add an enemy (up to 6). They can stand anywhere <b>except on your dots</b>. Then click it for its menu:<br>
    • <b>Ball types</b>: the balls it throws, in order, over and over: White, Red, <b>Trick</b> (looks like it's going to another dot, then turns), <b>Ghost</b> (vanishes mid-air), <b>Decoy</b> (small, can't hurt).<br>
    • <b>Shoot pattern</b>: at you, at random dots, or dots in an order you click.<br>
    • <b>Walk pattern</b>: stops it walks through and back.<br>
    • <b>Settings</b>: name, how often it throws, and how long its balls take to land.` },
  { sel: '[data-tool="shape"]', build: true, title: "▲ Shapes", text: `Click to add a triangle, square or circle (up to 12). In its panel: colour, size, how solid it is, its angle, and:<br>
    • <b>Moves</b>: stops it travels to, each with how long that move takes. <b>Repeat</b> makes it go there and back.<br>
    • <b>Turns</b>: how far it turns and how long that takes.<br>
    • <b>Starts invisible</b>, <b>Blocks balls</b>, <b>Blocks walking</b> (for you and enemies).` },
  { sel: '[data-tool="erase"]', build: true, title: "✕ Erase", text: "Click a dot, an enemy, a shape or a stop to remove it. <b>Clear phase</b> empties the phase you're editing (it asks first)." },
  { sel: "#arLevelBtn", build: true, title: "⚙ Level settings", text: `• <b>Name</b>: what everyone sees on the list.<br>
    • <b>To win</b>: catch a number of white balls, survive to the end, or <b>reach the goal dot</b>.<br>
    • <b>Lives</b> (1 to 5), <b>ball speed</b>, an <b>intro line</b>, and the <b>background colour</b> of each phase.<br>
    • <b>Players can see where enemies walk</b>, if you want to be kind.<br>
    • <b>Remix</b>: paste any level code to copy it into this level.` },
  { sel: "#tlCanvas", build: true, title: "The timeline", text: `Your whole level, left to right (120 seconds at most). The yellow line is the <b>END</b>. 4 rows:<br>
    • <b>Phases</b> (up to 3): each has its own dots, arrows and enemies. Click one to edit it, drag its right edge to change its length, pick a transition.<br>
    • <b>Speech</b>: click to add a line at that second and pick who says it.<br>
    • <b>Effects</b>: flashes (pick the colour) and shakes. Keep flashes gentle: some people get seizures from flashing lights.<br>
    • <b>Shapes</b>: select a shape, then click here to change its colour, kind, how solid it is, or show/hide it at that second.` },
  { sel: "#mkPlay", build: true, title: "Play it, share it, publish it", text: `• <b>Play it</b> saves your level, then lets you play it. Always test your level! Make sure it can be beaten.<br>
    • <b>Copy code</b> copies its share code. Friends paste it in Play levels to play it.<br>
    • <b>Publish</b> puts it on the list for everyone (free, 3 at a time). The list updates every 10 minutes.` },
  { sel: "#arCanvas", build: true, title: "How players play your level", text: `• <b>W / S</b> move along your arrows.<br>
    • <b>Red balls</b>: get off that dot before it lands, or lose a life. A red ring shows where it's going.<br>
    • <b>White balls</b>: be on the dot it's flying to, press <b>C to clap</b> while it's in the air, then <b>Space to catch</b> it as it arrives. Standing on its dot and not catching it costs a life. Catching without clapping does too.<br>
    • Top right shows lives, how many they've caught and the time left.` },
  { sel: '[data-mk="browse"]', pane: "browse", title: "Play levels", text: `Here you play everyone else's levels:<br>
    • <b>⭐ Admin's choice</b>: 5 levels picked by bajajhamish and kythor.<br>
    • <b>Most liked</b> (top 20) and <b>Newest</b> (the last 50).<br>
    • <b>Paste a code</b> to play a level a friend sent you.<br>
    • <b>♥ Like</b> levels you enjoy (once each).<br><br>
    Published levels nobody plays for 30 days are removed.` },
  { sel: '[data-mk="mine"]', pane: "mine", title: "My levels", text: "Your published levels, with their likes and plays. Delete one to free up a publish slot." },
  { sel: "#mkDimFx", title: "Dim flashes", text: "Turn this on and flashes in every made level are much softer. Before any made level starts, everyone sees a flashing-lights warning, and this switch is there too." },
  { title: "You're ready!", text: `When you beat someone's level, it's added to your <b>Levels beaten</b>. Friends can see that from the Friends tab. There's no reward, just bragging rights.<br><br>
    <b>Tips:</b> start small (a few dots and 1 or 2 enemies), play it, then add more. Use phases to surprise players, and lines to give your enemies personality.<br><br>
    Have fun! You can see this tour again with <b>📖 Tutorial</b>.` },
];
let mtI = 0, mtOn = false, mtShowedEditor = false;
function makerTour(start) {
  if (!el("mtCard")) {
    document.body.insertAdjacentHTML("beforeend", `<div id="mtShade"></div><div id="mtSpot"></div><div id="mtCard"><div class="mtTop"><b id="mtTitle"></b><span class="muted small" id="mtCount"></span></div><div id="mtText"></div>
      <div class="row mtNav"><button type="button" class="ghost" id="mtSkip">Skip tutorial</button><span style="flex:1"></span><button type="button" class="secondary" id="mtBack">← Back</button><button type="button" id="mtNext">Next →</button></div></div>`);
    el("mtSkip").onclick = () => mtEnd();
    el("mtBack").onclick = () => mtGo(mtI - 1);
    el("mtNext").onclick = () => (mtI + 1 >= MT_STEPS.length ? mtEnd() : mtGo(mtI + 1));
    addEventListener("resize", () => mtOn && mtPlace()); addEventListener("scroll", () => mtOn && mtPlace(), true);
    addEventListener("keydown", e => { if (!mtOn) return; if (e.key === "Escape") mtEnd(); if (e.key === "ArrowRight") el("mtNext").click(); if (e.key === "ArrowLeft") el("mtBack").click(); });
  }
  mtOn = true; mtShowedEditor = false;
  el("mtShade").style.display = el("mtSpot").style.display = el("mtCard").style.display = "block";
  mtGo(start || 0);
}
function mtGo(i) {
  mtI = Math.max(0, Math.min(MT_STEPS.length - 1, i));
  const s = MT_STEPS[mtI];
  // get the Level Maker ready for this step
  if (typeof mkTab === "function" && mkCur !== (s.pane || "make") && (s.pane || s.tab || s.build)) mkTab(s.pane || "make");   // show the part being talked about
  if (s.build) {
    if (el("mkEditor").hidden) { el("mkEditor").hidden = false; el("mkLocked").hidden = true; mtShowedEditor = true; }   // no level yet: show the editor just for the tour
    if (mkMode !== "build") mkSetMode("build"), mkUpdate();
  }
  if (s.enemy && (typeof PH !== "undefined") && PH.e.length && arSel < 0) arPickEnemy(0);
  el("mtTitle").innerHTML = s.title; el("mtText").innerHTML = s.text;
  el("mtCount").textContent = `${mtI + 1} / ${MT_STEPS.length}`;
  el("mtBack").disabled = mtI === 0; el("mtNext").textContent = mtI + 1 >= MT_STEPS.length ? "Done ✓" : "Next →";
  const t = s.sel && document.querySelector(s.sel);
  if (t && t.offsetParent) t.scrollIntoView({ block: "center", behavior: "instant" });
  mtPlace();
}
function mtPlace() {
  const s = MT_STEPS[mtI], t = s.sel && document.querySelector(s.sel), spot = el("mtSpot"), card = el("mtCard");
  const vw = innerWidth, vh = innerHeight, cw = Math.min(440, vw - 24); card.style.width = cw + "px";
  if (!t || !t.offsetParent) {           // nothing to point at: card in the middle, whole screen dimmed
    spot.style.display = "none"; el("mtShade").style.display = "block"; el("mtShade").style.background = "rgba(0,0,0,.72)";
    card.style.left = (vw - cw) / 2 + "px"; card.style.top = Math.max(12, (vh - card.offsetHeight) / 2) + "px"; return;
  }
  el("mtShade").style.display = "block"; el("mtShade").style.background = "transparent"; spot.style.display = "block";   // the shade still stops stray clicks
  const r = t.getBoundingClientRect(), pad = 8;
  Object.assign(spot.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
  const ch = card.offsetHeight, below = r.bottom + pad + 12, above = r.top - pad - 12 - ch;
  let top = below + ch <= vh - 8 ? below : above >= 8 ? above : Math.max(8, vh - ch - 8);
  let left = Math.min(Math.max(8, r.left + r.width / 2 - cw / 2), vw - cw - 8);
  card.style.left = left + "px"; card.style.top = top + "px";
}
function mtEnd() {
  mtOn = false;
  ["mtShade", "mtSpot", "mtCard"].forEach(id => el(id).style.display = "none");
  try { localStorage.setItem("cc_mktut", "1"); } catch (e) {}
  if (mtShowedEditor && typeof mkSelect === "function") mkSelect(mkDraft);       // put the lock back if you have no level yet
  if (typeof mkTab === "function") mkTab("make");
}
// the first time someone makes a level, the tour starts by itself
function makerTourFirstTime() { let seen = false; try { seen = localStorage.getItem("cc_mktut") === "1"; } catch (e) {} if (!seen) setTimeout(() => makerTour(0), 400); }
