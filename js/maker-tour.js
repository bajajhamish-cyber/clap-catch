// ======================================================================
//  maker-tour.js: the Level Maker tutorial. A step-by-step tour that
//  lights up each part of the Level Maker and says what it does.
//  Everyone has to watch it once (version LMAKER.TOUR) when they open the
//  Level Maker, and can watch it again any time from the "📖 Tutorial"
//  button. It loads an example level so it can select every kind of
//  thing and show its settings, then puts your own level back.
// ======================================================================
const MT_STEPS = [
  { title: "Welcome to the Level Maker!", text: `Here you build your own Clap Catch levels, play them, share them with friends, and play everyone else's.<br><br>
    <b>Making a new level costs 150 points.</b> After that, editing it, playing it, sharing its code and publishing it are all free. You can keep 10 levels and publish 3.<br><br>
    This tour shows you every part, and shows shapes working. It takes about 3 minutes. You can skip it any time and open it again with the <b>📖 Tutorial</b> button.` },
  { sel: ".mkDraftRow", tab: "make", title: "Your level", text: `This bar is for <b>your</b> levels.<br>
    • <b>The list</b> switches between the levels you've made.<br>
    • <b>New level · 150</b> makes another one.<br>
    • <b>Save</b> is free. It checks your level and gives you its share code. "Unsaved changes" means you've changed something since you last saved.<br>
    • <b>Delete</b> removes a level (you don't get the 150 back).` },
  { sel: ".mkModes", build: true, title: "Two ways to make a level", text: `<b>Build your own</b> (what you'll see in this tour): dots, arrows, enemies and shapes anywhere, with a timeline of phases, speech, effects and shape changes.<br><br>
    <b>Quick level</b>: just sliders. Pick dodge, catch or boss, then lanes, speed, waves and special balls. Good for a fast idea.` },
  { sel: "#arCanvas", build: true, demo: true, title: "The board", text: `For this tour we've put an <b>example level</b> here (your own level comes back when the tour ends).<br><br>
    The <b>white circles are dots</b>: the only places the player can stand. The <b>green</b> one is the start, the <b>gold</b> one is a goal. The coloured squares are <b>enemies</b>, and the purple triangle is a <b>shape</b>.` },
  { sel: "#mkBuild .mkBar", build: true, act: () => arUseTool("select"), title: "The tools", text: `Pick a tool, then click the board:<br>
    • <b>⬚ Select</b> (V): pick a dot, enemy or shape to change it, or drag it to move it.<br>
    • <b>● Dot</b> (D): add a dot (up to 16). Each new one gets an arrow from the one before.<br>
    • <b>➜ Arrow</b> (A): click a dot, then the dot <b>W</b> goes to. <b>S</b> goes back the same way. Click a dot twice to remove its arrow.<br>
    • <b>■ Enemy</b> (E): add an enemy (up to 6), anywhere except on a dot.<br>
    • <b>▲ Shape</b> (H): add a triangle, square or circle (up to 12).<br>
    • <b>✕ Erase</b> (X): remove a dot, enemy, shape or stop.<br>
    On the right: <b>⚙ Level settings</b>, <b>Paths</b> (show or hide walk paths here in the editor) and <b>Clear phase</b>. The <b>Delete</b> key removes whatever is selected.` },
  // ---- every object, selected, with its settings
  { sel: "#arPanel", build: true, act: () => { arUseTool("select"); arPickDot(1); }, title: "A selected dot", text: `Clicking a dot with <b>⬚ Select</b> opens its settings:<br>
    • The top line says where <b>W</b> and <b>S</b> take you from it.<br>
    • <b>⚑ Start here</b>: the player starts on this dot.<br>
    • <b>★ Make it the goal</b>: standing on it wins (this switches the level to "Reach the goal dot").<br>
    • <b>Brittle</b>: it breaks a second after you step on it. If you're still on it, you lose a life and drop back.<br>
    • <b>Comes back after</b>: how long a broken dot takes to come back (1 to 30 seconds). Brittle dots have a dashed orange ring.<br>
    • <b>✕ Delete dot</b>. You can also drag a dot to move it.` },
  { sel: "#arMenu", build: true, act: () => mtMenu(0), title: "An enemy's menu", text: `Click an enemy with <b>⬚ Select</b> (or right-click it with any tool) and this menu opens:<br>
    • <b>● Ball types</b>: which balls it throws, in order.<br>
    • <b>◎ Shoot pattern</b>: where it aims.<br>
    • <b>⋯ Walk pattern</b>: where it walks.<br>
    • <b>⚙ Settings</b>: its name and timings.<br>
    • <b>✕ Delete</b>.<br>
    Each one opens that tab in the panel on the right. Drag an enemy instead of clicking it to move it.` },
  { sel: "#arPanel", build: true, act: () => mtEnemyTab("set"), title: "Enemy: ⚙ Settings", text: `The 4 tabs along the top are the same as the menu. The <b>✕</b> next to the name deletes the enemy.<br>
    • <b>Name</b>: shown under it, and used for its speech lines.<br>
    • <b>Shoots every</b>: time between throws (0.5 to 6 seconds).<br>
    • <b>Set how long its balls take to land</b>: tick it to pick a <b>ball travel time</b> (0.4 to 4 seconds). Off: further throws take longer.<br>
    • <b>White balls %</b>: how many of its balls are white when it throws at random. (It's hidden here because this enemy has a set order on the Balls tab.)` },
  { sel: "#arPanel", build: true, act: () => mtEnemyTab("balls"), title: "Enemy: ● Ball types", text: `The balls it throws, in this order, then round again.<br>
    • The <b>+ buttons</b> add a ball to the end (up to 12). Click a ball in the list to remove it.<br>
    • <b>White</b>: clap, then catch it. <b>Red</b>: get off that dot.<br>
    • <b>Trick</b>: flies at one dot, then turns to the real one near the end.<br>
    • <b>Ghost</b>: a red ball that vanishes in the middle of its flight.<br>
    • <b>Decoy</b>: small and see-through. It can't hurt you.<br>
    • <b>Clear</b>: back to random (using White balls % in Settings).` },
  { sel: "#arPanel", build: true, act: () => mtEnemyTab("aim"), title: "Enemy: ◎ Shoot pattern", text: `• <b>Shoots at</b>: <b>You</b> (wherever you are), <b>Random dots</b>, or <b>A set pattern</b>.<br>
    • With a pattern, the list shows the dots in order (◎1, ◎2…), and the same numbers show on the board. Click one in the list to remove it.<br>
    • <b>Pick dots on the board</b>: click your dots in the order it should shoot at them (up to 12). It repeats.<br>
    • <b>Clear</b> empties the pattern.` },
  { sel: "#arPanel", build: true, act: () => mtEnemyTab("walk"), title: "Enemy: ⋯ Walk pattern", text: `• <b>Walk speed</b>: 0 means it stands still.<br>
    • <b>Stops</b>: where it walks. It goes through them and then back. Click a stop in the list to remove it.<br>
    • <b>Add stops on the board</b>: click the board to add stops (up to 6).<br>
    • <b>Clear</b> removes every stop.<br>
    Enemies can't walk over your dots. A shape that blocks walking makes them wait until it moves out of the way.` },
  { sel: "#arMode", build: true, act: () => { mtEnemyTab("walk"); arSetMode("walk"); }, title: "The yellow bar", text: `When clicking the board <b>adds</b> something (walk stops, pattern dots, shape stops), this bar says so and counts how many you have.<br><br>
    Press <b>Done</b> (or Esc) when you've finished, so your next click is normal again.` },
  { sel: "#arPanel", build: true, act: () => { arSetMode(null); arPickShape(0); }, title: "A selected shape", text: `• <b>▲ ■ ●</b>: triangle, square or circle. The <b>✕</b> at the top deletes it.<br>
    • <b>Colour</b> and <b>Size</b> (1 to 16 squares).<br>
    • <b>Solid</b>: 100% is solid, lower is see-through.<br>
    • <b>Outline</b>: off unless you tick it, then pick its colour.<br>
    • <b>Start angle</b>: how it's turned at the start.<br>
    • <b>Shows in</b>: just one phase (a new shape belongs to the phase you're editing), or <b>every phase</b>.<br>
    • <b>Starts invisible</b> (show it later with the timeline), <b>Blocks balls</b>, <b>Blocks walking</b> (you and enemies). Tick any of them, all of them, or none.` },
  { sel: "#arPanel", build: true, act: () => { arPickShape(0); const p = el("arPanel"), m = p.querySelector(".arSub"); if (m) p.scrollTop = m.offsetTop - 60; }, title: "Shape: moves and turns", text: `• <b>Moves</b>: each stop is where it goes next, with <b>how many seconds</b> that move takes. ✕ removes a stop.<br>
    • <b>Add stops on the board</b>: click to add stops (up to 8).<br>
    • <b>Turns</b>: how many degrees it turns (minus goes the other way) and how long that takes. <b>+ Turn</b> adds one (up to 8).<br>
    • <b>Repeat</b>: moves go there and back, and turns keep going round. Off: it does them once and stops.<br>
    Dragging a shape moves its stops with it.` },
  // ---- shapes, shown working (little animated examples on the board)
  { sel: "#arCanvas", build: true, anim: "move", title: "Shapes in action: moving and turning", text: `Watch the board. This triangle has <b>one move stop</b> (2 seconds to get there) and <b>one turn</b> (360° in 4 seconds), with <b>Repeat</b> on, so it goes there and back and keeps spinning.<br><br>
    Set these in a selected shape's <b>Moves</b> and <b>Turns</b> (you'll see that box next). In the editor shapes stay still; they move like this when the level is played.` },
  { sel: "#arCanvas", build: true, anim: "balls", title: "Shapes that block balls", text: `Bob throws at both dots. The ball to the <b>left</b> dot flies into a square with <b>Blocks balls</b> ticked, and stops right there: the player on that dot is safe.<br>
    The ball to the <b>right</b> dot has nothing in the way, so it lands.<br><br>
    Balls are stopped on the path you actually see them fly (they arc up a little, and trick balls swerve first), so you can hide dots behind shapes.` },
  { sel: "#arCanvas", build: true, anim: "walk", title: "Shapes that block walking", text: `The player wants to go along the arrow to the next dot, but a circle with <b>Blocks walking</b> is in the way, so <b>W</b> does nothing. When the shape moves away (or the timeline switches blocking off), they can go.<br><br>
    Enemies that walk into one stop and wait too. <b>Blocks balls</b> and <b>Blocks walking</b> are separate: tick either, both, or neither (a shape with neither is just decoration).` },
  { sel: "#arCanvas", build: true, anim: "change", title: "Shapes changing during the level", text: `This square starts <b>invisible</b>. On the timeline's <b>Shapes</b> row there are 3 diamonds: at <b>2s</b> it appears, at <b>4s</b> it turns red, and at <b>6s</b> it becomes a circle (the clock at the bottom shows the time).<br><br>
    You can change colour, shape, see-through-ness, visible, blocks balls and blocks walking like this, as many times as you like.` },
  { sel: "#arLevelBtn", build: true, act: () => { arPick = null; arSel = -1; arPanel(); arDraw(); }, title: "The ⚙ Level settings button", text: `Lots of people miss this one! Everything about the <b>whole level</b> lives behind this button: its name, <b>how to win</b>, how players <b>move</b>, lives, ball speed, the intro line and the background.<br><br>
    Click it any time: the settings open in the panel on the right (next step). Clicking a dot, enemy or shape switches the panel to that instead; click <b>⚙ Level settings</b> again to get back.` },
  { sel: "#arPanel", build: true, act: () => { arPick = { kind: "level" }; arSel = -1; arPanel(); arDraw(); }, title: "⚙ Level settings", text: `• <b>Name</b>: what everyone sees on the list.<br>
    • <b>To win</b>: <b>Catch white balls</b> (pick how many), <b>Survive to the end</b>, or <b>Reach the goal dot</b> (select a dot and make it the goal).<br>
    • <b>Moving</b>: W / S along the arrows, or <b>hop</b>: W A S D jump to the nearest dot in that direction (no arrows needed).<br>
    • <b>Lives</b>: 1 to 5. <b>Ball speed</b>: slower or faster for the whole level.<br>
    • <b>Intro line</b>: shown before the level starts.<br>
    • <b>Players can see where enemies walk</b>: shows the walk paths in the game too.<br>
    • <b>Background</b>: a colour for each phase (Default puts it back).<br>
    • <b>Remix another level</b>: paste a level code to copy it into yours.` },
  // ---- the timeline and the boxes under it
  { sel: "#tlCanvas", build: true, act: () => { tlSel = null; tlBoxShow(); arPick = null; arPanel(); arDraw(); }, title: "The timeline", text: `Your whole level from left to right (120 seconds at most). The yellow line is the <b>END</b>. Its 5 rows:<br>
    • <b>Phases</b> (up to 3): each has its own dots, arrows and enemies. <b>+ Phase</b> adds one and <b>Delete this phase</b> removes the one you're editing.<br>
    • <b>Speech</b>, <b>Effects</b> and <b>Shapes</b>: click to add something at that second, drag it to move it, click it to change it.<br>
    • <b>Controls</b>: click to flip the controls for a while (W goes down, A goes right…). Click a purple bar to change how long.` },
  { sel: "#tlBox", build: true, act: () => { tlSel = { kind: "phase", i: 0 }; tlBoxShow(); tlDraw(); }, title: "A selected phase", text: `• <b>Lasts</b>: how many seconds this phase runs. You can also drag its right edge on the timeline.<br>
    • <b>Transition into it</b> (phases 2 and 3): none, fade, or slide in from the left, right, top or bottom.<br>
    The board shows the phase you've selected, and that's the one your tools change.` },
  { sel: "#tlBox", build: true, act: () => { tlSel = { kind: "say", i: 0 }; tlBoxShow(); tlDraw(); }, title: "A speech line", text: `• <b>Who says it</b>: an enemy from that phase (a bubble over its head), or no one (at the top of the screen).<br>
    • <b>What they say</b>: up to 60 characters. Swear words aren't allowed.<br>
    • <b>Delete</b>. Drag the line on the timeline to change when it's said.` },
  { sel: "#tlBox", build: true, act: () => { tlSel = { kind: "fx", i: 0 }; tlBoxShow(); tlDraw(); }, title: "An effect", text: `• <b>Flash</b> or <b>Shake</b>.<br>
    • <b>Length</b>: 0.1 to 2 seconds. <b>Strength</b>: 1 to 10. <b>Colour</b>: for flashes.<br>
    • <b>Preview</b> shows it, <b>Delete</b> removes it.<br>
    Effects never overlap, flashes are limited to 3 a second, and players can dim them. Keep flashes gentle: some people get seizures from flashing lights.` },
  { sel: "#tlBox", build: true, act: () => { arPickShape(0); tlSel = { kind: "shx", t: 5 }; tlBoxShow(); tlDraw(); }, title: "Shape changes", text: `Click the <b>Shapes</b> row to make a diamond at that second. One diamond can hold <b>lots of changes at once</b>: <b>+ Add a change</b> adds another line. Each line has:<br>
    • <b>Which shape</b>: any of them, and the same shape can have more than one change there.<br>
    • <b>What changes</b>: <b>Colour</b>, <b>Shape</b> (triangle, square or circle), <b>Solid %</b>, <b>Visible</b> (show or hide), <b>Blocks balls</b> or <b>Blocks walking</b> (on or off).<br>
    • <b>What it changes to</b>. <b>✕</b> removes that line, and <b>Delete all</b> removes the whole diamond.<br>
    Drag a diamond to move all its changes together. It's coloured with the shapes it changes.` },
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
// ---- the little animated examples (drawn on the board, only during those steps; your level isn't touched)
const MT_ANIM = {
  move: { v: 2, k: 0, ph: [{ d: 60, p: [[8, 10], [24, 10], [40, 10]], a: [1, 2, -1], st: 0, e: [] }], sh: [{ k: "t", x: 14, y: 22, z: 4, c: "#ab47bc", o: 90, m: [[34, 22, 2]], r: [[360, 4]], lp: 1 }] },
  balls: { v: 2, k: 0, ph: [{ d: 60, p: [[8, 24], [40, 24]], a: [-1, -1], st: 0, e: [{ n: "Bob", x: 24, y: 4, r: 1500 }] }], sh: [{ k: "s", x: 15, y: 14.5, z: 3, c: "#ffa726", bb: 1 }] },
  walk: { v: 2, k: 0, ph: [{ d: 60, p: [[10, 15], [34, 15]], a: [1, -1], st: 0, e: [] }], sh: [{ k: "c", x: 22, y: 15, z: 4, c: "#26a69a", bp: 1 }] },
  change: { v: 2, k: 0, ph: [{ d: 60, p: [[10, 15], [38, 15]], a: [1, -1], st: 0, e: [] }], sh: [{ k: "s", x: 24, y: 15, z: 5, c: "#42a5f5", iv: 1 }], shx: [[2, 0, "v", 1], [4, 0, "c", "#ef5350"], [6, 0, "k", "c"]] },
};
let mtAnimRun = null;
function mtAnimStop() { if (mtAnimRun) { cancelAnimationFrame(mtAnimRun.raf); mtAnimRun = null; if (typeof arDraw === "function" && mtSaved) arDraw(); } }
function mtAnimStart(kind) {
  mtAnimStop();
  const L = arenaClean(MT_ANIM[kind]), P = L.ph[0]; if (kind !== "balls") P.e = [];          // (only the ball example has an enemy)
  const t0 = performance.now(), loop = kind === "change" ? 8 : kind === "move" ? 8 : 3;
  const cap = { move: "Example: moving + turning (Repeat on)", balls: "Example: the orange square blocks balls", walk: "Example: the circle blocks walking", change: "Example: the timeline changes the square" }[kind];
  const run = { raf: 0 };
  const frame = () => {
    const c = el("arCanvas") && el("arCanvas").getContext("2d"); if (!c || mtAnimRun !== run) return;
    const t = ((performance.now() - t0) / 1000) % loop;
    arenaBoard(c, P, { level: L, shapes: "game", sec: kind === "move" || kind === "change" ? t : 0, labels: false, at: i => [P.e[i].x, P.e[i].y] });
    if (kind === "balls") {                       // a ball to each dot, one after the other; the left one hits the square
      const k = Math.floor(((performance.now() - t0) / 1000) / loop) % 2, p = Math.min(1, t / 1.4), to = P.p[k];
      const b = { fx: P.e[0].x, fy: P.e[0].y + 1, tx: to[0], ty: to[1] }, hit = arenaBallBlocked(L, 0, b, 0, 1), shown = hit >= 0 ? Math.min(p, hit) : p;
      const [x, y] = arenaPx(...arenaBallAt(b, shown)), [dx, dy] = arenaPx(to[0], to[1]);
      mtCube(c, dx, dy, "#ffcc33");                // the player, on the dot the ball is going to
      c.fillStyle = "#e53935"; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
      c.font = "bold 18px Nunito, system-ui"; c.textAlign = "center";
      if (hit >= 0 && p >= hit) { c.fillStyle = "#ffd54f"; c.fillText("🚫 blocked! the player is safe", x, y - 22); }
      else if (p >= 1) { c.fillStyle = "#ff8a80"; c.fillText("it lands", dx, dy - 28); }
    }
    if (kind === "walk") {                        // the player tries to go along the arrow and bumps into the circle
      const [ax, ay] = arenaPx(P.p[0][0], P.p[0][1]), k = t < 1 ? t : t < 1.4 ? 1 - (t - 1) / 0.4 : 0, bump = Math.sin(Math.min(1, k) * Math.PI / 2) * 172;
      mtCube(c, ax + bump, ay, "#ffcc33");
      if (t > 0.9 && t < 2.2) { c.font = "bold 18px Nunito, system-ui"; c.textAlign = "center"; c.fillStyle = "#ff8a80"; c.fillText("✕ W: a shape is in the way", ax + 190, ay - 50); }
    }
    if (kind === "change") {                      // a little clock and the 3 diamonds
      c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(280, 560, 400, 46); c.fillStyle = "#596075"; c.fillRect(300, 590, 360, 3);
      [2, 4, 6].forEach(s => { const x = 300 + s / loop * 360; c.fillStyle = t >= s ? "#ffd54f" : "#cfd3dc"; c.beginPath(); c.moveTo(x, 582); c.lineTo(x + 6, 591); c.lineTo(x, 600); c.lineTo(x - 6, 591); c.closePath(); c.fill(); });
      c.fillStyle = "#fff"; c.fillRect(300 + t / loop * 360 - 1, 580, 3, 22);
      c.font = "bold 14px Nunito, system-ui"; c.textAlign = "left"; c.fillText(`⏱ ${t.toFixed(1)}s`, 296, 576);
    }
    c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(0, 22, 960, 30); c.font = "bold 16px Nunito, system-ui"; c.textAlign = "center"; c.fillStyle = "#c9b8ff"; c.fillText("▶ " + cap, 480, 43);
    run.raf = requestAnimationFrame(frame);
  };
  mtAnimRun = run; run.raf = requestAnimationFrame(frame);
}
function mtCube(c, x, y, col) { c.fillStyle = col; c.fillRect(x - 13, y - 13, 26, 26); c.strokeStyle = "#111"; c.lineWidth = 2; c.strokeRect(x - 13, y - 13, 26, 26); }
let mtWait = 0, MT_WAIT_MS = 1000;
let mtI = 0, mtOn = false, mtShowedEditor = false, mtMust = false, mtSaved = null, mtMode0 = "build", mtTab0 = "make";
// the example level the tour shows (so it can select a dot, an enemy, a shape, a phase, a line, an effect, a shape change)
const MT_DEMO = { v: 2, n: "Tour example", k: 0, l: 3, sp: 1, wm: "r", ep: 1, i: "Welcome to the example!",
  ph: [{ d: 40, p: [[6, 6], [6, 15, 4], [6, 24], [16, 24], [30, 24]], a: [1, 2, 3, 4, -1], st: 0, g: 4,
    e: [{ n: "Bob", x: 38, y: 6, m: [[38, 14]], ms: 3, r: 1500, wh: 40, a: "pat", pt: [1, 3], bt: "ndtgx", tt: 1300 }, { n: "Pat", x: 22, y: 8, m: [], ms: 0, r: 1800, wh: 40, a: "you", pt: [] }] }],
  say: [[1, 1, "Catch this!"]], fx: [[8, "s", 400, 4]],
  sh: [{ k: "t", x: 20, y: 16, z: 4, c: "#ab47bc", o: 90, ol: "#ffffff", m: [[26, 16, 2]], r: [[360, 4]], lp: 1, bb: 1 }, { k: "c", x: 30, y: 12, z: 3, c: "#26a69a", iv: 1 }],
  shx: [[5, 0, "c", "#ef5350"], [5, 0, "bp", 1], [5, 1, "v", 1]] };
function mtDemoOn() {
  if (mtSaved) return;
  mtSaved = { AR: JSON.parse(JSON.stringify(AR)), arPh, arSel, arPick, arEnTab, tlSel, arTool, paths: el("arShowPaths").checked };
  arLoadLevel(MT_DEMO); arPh = 0; PH = AR.ph[0]; el("arShowPaths").checked = true; arShow();
}
function mtDemoOff() {
  if (!mtSaved) return;
  const S = mtSaved; mtSaved = null;
  arSetMode(null); arMenuHide();
  AR = S.AR; arPh = Math.min(S.arPh, AR.ph.length - 1); PH = AR.ph[arPh]; arSel = S.arSel; arPick = S.arPick; arEnTab = S.arEnTab; tlSel = S.tlSel;
  el("arShowPaths").checked = S.paths; arUseTool(S.arTool || "select"); arPanel(); tlBoxShow(); mkUpdate();
}
function mtMenu(i) {               // open an enemy's menu, as if you'd clicked it
  arSetMode(null); arPickEnemy(i);
  const r = el("arCanvas").getBoundingClientRect(), e = PH.e[i], [x, y] = arenaPx(e.x, e.y);
  arMenuShow({ clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 640 }, i);
}
function mtEnemyTab(t) { arMenuHide(); arSetMode(null); arEnTab = t; arPickEnemy(0); el("arPanel").scrollTop = 0; }
// must: the first time after this update (no skipping, it ends with Done)
function makerTour(start, must) {
  if (!el("mtCard")) {
    document.body.insertAdjacentHTML("beforeend", `<div id="mtShade"></div><div id="mtSpot"></div><div id="mtCard"><div class="mtTop"><b id="mtTitle"></b><span class="muted small" id="mtCount"></span></div><div id="mtText"></div>
      <div class="row mtNav"><button type="button" class="ghost" id="mtSkip">Skip tutorial</button><span style="flex:1"></span><button type="button" class="secondary" id="mtBack">← Back</button><button type="button" id="mtNext">Next →</button></div></div>`);
    el("mtSkip").onclick = () => mtEnd();
    el("mtBack").onclick = () => mtGo(mtI - 1);
    el("mtNext").onclick = () => (mtI + 1 >= MT_STEPS.length ? mtEnd() : mtGo(mtI + 1));
    addEventListener("resize", () => mtOn && mtPlace()); addEventListener("scroll", () => mtOn && mtPlace(), true);
    addEventListener("keydown", e => { if (!mtOn) return; if (e.key === "Escape" && !mtMust) mtEnd(); if (e.key === "ArrowRight") el("mtNext").click(); if (e.key === "ArrowLeft") el("mtBack").click(); });
  }
  if (!mtOn) { mtMode0 = typeof mkMode !== "undefined" ? mkMode : "build"; mtTab0 = typeof mkCur !== "undefined" ? mkCur : "make"; }
  mtOn = true; mtShowedEditor = false; mtMust = !!must;
  el("mtSkip").hidden = mtMust;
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
  if (s.build && !mtSaved && MT_STEPS.slice(0, mtI + 1).some(x => x.demo)) mtDemoOn();      // the example level, from "The board" on
  if (!s.build && mtSaved) mtDemoOff();                                                         // (Play levels / My levels: your own level back)
  if (!s.act) { arMenuHide(); if (s.build && mtSaved) arSetMode(null); }
  if (s.act && mtSaved) s.act();
  if (s.anim && mtSaved) { arMenuHide(); arPick = null; arSel = -1; arPanel(); mtAnimStart(s.anim); } else mtAnimStop();
  el("mtTitle").innerHTML = s.title; el("mtText").innerHTML = s.text;
  el("mtCount").textContent = `${mtI + 1} / ${MT_STEPS.length}`;
  el("mtBack").disabled = mtI === 0;
  const label = mtI + 1 >= MT_STEPS.length ? "Done ✓" : "Next →";
  // the first (forced) time, each step stays up for at least a second, so it gets read
  clearTimeout(mtWait); el("mtNext").disabled = false; el("mtNext").textContent = label;
  if (mtMust) { el("mtNext").disabled = true; el("mtNext").textContent = label + " (1s)"; mtWait = setTimeout(() => { el("mtNext").disabled = false; el("mtNext").textContent = label; }, MT_WAIT_MS); }
  const t = s.sel && document.querySelector(s.sel);
  if (t && t.offsetParent) t.scrollIntoView({ block: "center", behavior: "instant" });
  mtPlace();
}
function mtPlace() {
  const s = MT_STEPS[mtI], t = s.sel && document.querySelector(s.sel), spot = el("mtSpot"), card = el("mtCard");
  if (t && t.offsetParent && t.id === "arPanel") {          // the settings panel is tall: put the card beside it
    const vw0 = innerWidth, cw0 = Math.min(440, vw0 - 24), r0 = t.getBoundingClientRect();
    if (r0.left - cw0 - 20 >= 8) {
      card.style.width = cw0 + "px"; el("mtShade").style.display = "block"; el("mtShade").style.background = "transparent"; spot.style.display = "block";
      Object.assign(spot.style, { left: r0.left - 8 + "px", top: r0.top - 8 + "px", width: r0.width + 16 + "px", height: r0.height + 16 + "px" });
      card.style.left = r0.left - cw0 - 20 + "px"; card.style.top = Math.max(8, Math.min(innerHeight - card.offsetHeight - 8, r0.top)) + "px"; return;
    }
  }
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
  if (mtMust && mtI + 1 < MT_STEPS.length) return;          // the first time it has to be watched to the end
  mtOn = false; clearTimeout(mtWait); mtAnimStop();
  ["mtShade", "mtSpot", "mtCard"].forEach(id => el(id).style.display = "none");
  mtDemoOff();
  if (typeof mkSetMode === "function" && mtMode0 && mkMode !== mtMode0) { mkSetMode(mtMode0); mkUpdate(); }     // a Quick level goes back to Quick
  try { localStorage.setItem("cc_mktut", "1"); } catch (e) {}
  if (PROFILE && (PROFILE.mkTut || 0) < LMAKER.TOUR) api("mkTutDone").then(setProfile).catch(() => {});   // watched: it won't make you watch again
  mtMust = false;
  if (mtShowedEditor && typeof mkSelect === "function") mkSelect(mkDraft);       // put the lock back if you have no level yet
  if (typeof mkTab === "function") mkTab(mtTab0 || "make");      // back to where you were going (Make, Play levels or My levels)
}
// the first time someone opens the Level Maker (after this update), they have to watch the tour
function makerTourFirstTime() {
  if (mtOn || !PROFILE || !PROFILE.story4Unlocked || (PROFILE.mkTut || 0) >= LMAKER.TOUR) return;
  setTimeout(() => { if (!mtOn && !el("tab-maker").hidden) makerTour(0, true); }, 400);
}
