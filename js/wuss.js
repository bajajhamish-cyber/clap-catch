// ======================================================================
//  wuss.js: skipping the World 4 boss (level 40).
//  Skipping unlocks what beating it does (the Level Maker and the World 4
//  daily quests), but you get the WUSS tag forever: next to your name in
//  every game, on the leaderboards and in your friends' lists. It can't be
//  traded or taken off. Players who beat the boss can watch the scene
//  without getting the tag.
// ======================================================================
const WUSS_LV = 40;
// the tag next to a name (leaderboards, friends, the Daily Pool)
function wussTag(on) { return on ? ` <span class="wussTag" title="Skipped the World 4 boss">WUSS</span>` : ""; }

// the button next to level 40's Play button (World 4 list)
function wussButtons(html) {
  const done = PROFILE.storyDone || [], beat = done.includes(WUSS_LV), open = done.includes(WUSS_LV - 1);
  let btn = "";
  if (PROFILE.wuss) btn = `<button type="button" class="ghost small" data-wuss="watch" title="Watch it again">Watch the skip</button>`;
  else if (beat) btn = `<button type="button" class="ghost small" data-wuss="watch" title="You beat it, so no tag. Just the scene">Watch the skip</button>`;
  else if (open) btn = `<button type="button" class="secondary small wussBtn" data-wuss="skip">Skip</button>`;
  if (!btn) return html;
  return html.replace(`<button type="button" data-story="${WUSS_LV}"`, btn + `<button type="button" data-story="${WUSS_LV}"`);
}
function wussWire() {
  document.querySelectorAll("[data-wuss]").forEach(b => b.onclick = () => b.dataset.wuss === "skip" ? wussAsk() : wussScene(false));
}

// ---------------------------------------------------------------- the warning
function wussAsk() {
  const m = el("wussModal");
  m.style.display = "flex";
  el("wussNo").onclick = () => { m.style.display = "none"; };
  el("wussYes").onclick = async () => {
    if (busy) return; busy = true; el("wussYes").disabled = true;
    try {
      const r = await api("wussSkip");
      m.style.display = "none";
      wussScene(true, () => { setProfile(r.me); renderAll(); toast("Level Maker unlocked. The WUSS tag is yours forever."); });
    } catch (e) { toast(e.message, true); }
    finally { busy = false; el("wussYes").disabled = false; }
  };
}

// ---------------------------------------------------------------- the scene
// You walk in. "you" gives its big speech. You pull out a cartoon gun. "WAIT WAIT WAIT". Bang, and it goes black.
// It's drawn with the real level 40 pieces (the same arena, lanes, boss and speech bubbles as the fight),
// so it looks like the game. No flashing: the bang is a straight cut to black.
// (you talks in lowercase, like it does in the fight)
const WUSS_LINES = [
  [2600, "so. you finally made it."],
  [4900, "i am every throw you ever faked."],
  [7300, "every clap you missed. every ball you dropped."],
  [9700, "and now, at last, i will—"],
];
const WUSS_T = { walk: 2200, gun: 11300, wait: 12100, bang: 14600, black: 17000 };
const WUSS_LANES = (() => { const n = 7, a = 90, b = 550; return Array.from({ length: n }, (_, i) => Math.round(a + (b - a) * i / (n - 1))); })();   // level 40's lanes
let wussRun = null;
function wussScene(real, done) {
  const box = el("wussScene"), cv = el("wussCanvas"), c = cv.getContext("2d");
  box.style.display = "flex"; inGame = true;
  const t0 = performance.now(), skins = PROFILE.skins || {};
  const me = { skin: PROFILE.equippedSkin && (PROFILE.equippedSkin === "default" || skins[PROFILE.equippedSkin] > 0) ? PROFILE.equippedSkin : "default" };
  let banged = false, ended = false, talkSeen = -1;
  const end = () => {
    if (ended) return; ended = true; cancelAnimationFrame(wussRun); wussRun = null;
    box.style.display = "none"; inGame = false; document.removeEventListener("keydown", key);
    if (typeof bossSeen !== "undefined") delete bossSeen.wuss;
    if (done) done(); else renderAll();
  };
  const key = e => { if (e.key === "Escape") end(); };
  document.addEventListener("keydown", key);
  el("wussSkipScene").onclick = end;
  const frame = () => {
    const t = performance.now() - t0;
    if (t > WUSS_T.black + 1800) return end();
    wussRun = requestAnimationFrame(frame);
    if (t >= WUSS_T.bang) {
      if (!banged) { banged = true; wussBang(); }
      c.fillStyle = "#000"; c.fillRect(0, 0, 960, 640);
      if (t > WUSS_T.bang + 1500) { c.globalAlpha = Math.min(1, (t - WUSS_T.bang - 1500) / 700); c.fillStyle = "#5c6170"; c.font = "bold 16px monospace"; c.textAlign = "center"; c.fillText(real ? "> level 40 skipped" : "> ...", 480, 325); c.globalAlpha = 1; }
      return;
    }
    wussDraw(c, t, me);
    const li = WUSS_LINES.findIndex(([at], i) => t >= at && (i === WUSS_LINES.length - 1 || t < WUSS_LINES[i + 1][0]));
    if (li >= 0 && li !== talkSeen && t < WUSS_T.gun) { talkSeen = li; wussBlip(); }
    if (t >= WUSS_T.wait && talkSeen < 99) { talkSeen = 99; wussPanic(); }
  };
  wussRun = requestAnimationFrame(frame);
}
function wussDraw(c, t, me) {
  const pnow = performance.now(), ease = x => x * x * (3 - 2 * x), lane = WUSS_LANES[3];
  // the arena, as in the fight
  const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, "#151821"); g.addColorStop(1, "#1d2230"); c.fillStyle = g; c.fillRect(0, 0, 960, 640);
  c.strokeStyle = "#2a3040"; c.setLineDash([8, 12]); c.lineWidth = 2; c.beginPath(); c.moveTo(480, 60); c.lineTo(480, 600); c.stroke(); c.setLineDash([]);
  c.font = "bold 18px Nunito, system-ui"; c.textAlign = "left"; c.fillStyle = "#c9b8ff"; c.fillText("🤖 World 4 · Level 40: you", 16, 30);
  WUSS_LANES.forEach(y => {
    c.strokeStyle = "rgba(255,255,255,.07)"; c.lineWidth = 2; c.beginPath(); c.moveTo(100, y); c.lineTo(200, y); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(150, y, 5, 0, Math.PI * 2); c.fill();
  });
  // "you": the real boss drawing. Once the gun's out it shakes and glitches like it does when it's losing the fight,
  // and its face goes shocked: same green pixels as its normal face, just wide eyes and an open mouth.
  const scared = t >= WUSS_T.gun, e = { id: "wuss", x: 790, look: "you", alive: true, boss: true, maxHp: 12, hp: scared ? 2 : 12 };
  if (typeof drawBoss === "function") {
    if (typeof bossSeen !== "undefined") bossSeen.wuss = Object.assign(bossSeen.wuss || { hitAt: 0, deadAt: 0 }, { hp: e.hp, alive: true });   // (no "got hit" effects)
    drawBoss(c, e, t, { balls: [], phase: 3 }, pnow);
    if (scared) wussShocked(c, pnow, t);
  }
  // you: walks in along your lane, then stands on the dot
  const wk = Math.min(1, t / WUSS_T.walk), x = -40 + ease(wk) * 190, size = typeof CUBE === "number" ? CUBE : 46, y = lane;
  c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x - size / 2 + 4, y - size / 2 + 6, size, size);
  if (typeof drawSkin === "function") drawSkin(c, me.skin, x - size / 2, y - size / 2, size, "#4fc3f7", pnow);
  else { c.fillStyle = "#4fc3f7"; c.fillRect(x - size / 2, y - size / 2, size, size); }
  c.lineWidth = 4; c.strokeStyle = "#fff"; c.strokeRect(x - size / 2, y - size / 2, size, size);
  // the cartoon gun (black): comes up from under you, then points at "you"
  if (t >= WUSS_T.gun) {
    const k = Math.min(1, (t - WUSS_T.gun) / 650), gx = x + size / 2 + 6, gy = y + 4 + 34 * (1 - ease(k)), rot = (1 - ease(k)) * 1.2;
    c.save(); c.translate(gx, gy); c.rotate(-rot); c.lineJoin = "round"; c.lineWidth = 2.5; c.strokeStyle = "#8a8f9c"; c.fillStyle = "#121317";
    c.beginPath(); c.moveTo(0, 0); c.lineTo(15, 0); c.lineTo(13, 24); c.lineTo(-1, 24); c.closePath(); c.fill(); c.stroke();        // grip
    c.beginPath(); c.arc(19, 3, 6, 0, Math.PI); c.stroke();                                                                    // trigger guard
    c.beginPath(); c.moveTo(-4, -13); c.lineTo(50, -13); c.lineTo(50, 1); c.lineTo(-4, 1); c.closePath(); c.fill(); c.stroke();   // slide
    c.fillRect(50, -10, 7, 7); c.strokeRect(50, -10, 7, 7);                                                                       // muzzle
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -9); c.lineTo(30, -9); c.stroke();     // a bit of shine
    c.restore();
  }
  // speech: the game's own bubble, typed out a letter at a time
  const line = t < WUSS_T.gun ? [...WUSS_LINES].reverse().find(([at]) => t >= at) : null;
  if (line) wussBubble(c, line[1], Math.max(0, Math.floor((t - line[0]) / 38)), false, pnow);
  if (t >= WUSS_T.wait) wussBubble(c, "WAIT WAIT WAIT", 99, true, pnow);
}
// its shocked face, in its own pixel style (10px pixels, green, same spot as its face in the fight)
function wussShocked(c, pnow, t) {
  const bx = 790 + Math.sin(pnow / 30) * 2, by = 320 + Math.sin(pnow / 520) * 7, px = (gx, gy, w, h) => c.fillRect(bx + gx * 10, by + gy * 10, w * 10, h * 10);
  // its health bar stays full: nobody's hit it
  c.fillStyle = "#111"; c.fillRect(690, 40, 200, 22);
  const seg = 196 / 12; for (let i = 0; i < 12; i++) { c.fillStyle = "#7fff00"; c.fillRect(694 + i * seg, 44, seg - 3, 14); }
  // wipe its usual (red, angry) face, keep the screen lines
  c.fillStyle = "#0b0f0b"; px(-7, -6, 14, 11);
  c.fillStyle = "rgba(127,255,0,.06)"; for (let i = 0; i < 12; i++) { const ly = by - 95 + i * 16, top = Math.max(ly, by - 60), bot = Math.min(ly + 7, by + 50); if (bot > top) c.fillRect(bx - 70, top, 140, bot - top); }
  c.fillStyle = "#7fff00";
  px(-6, -6, 3, 1); px(3, -6, 3, 1);                          // eyebrows, way up
  px(-6, -4, 4, 1); px(-6, -1, 4, 1); px(-6, -3, 1, 2); px(-3, -3, 1, 2);     // wide eyes: hollow squares
  px(2, -4, 4, 1); px(2, -1, 4, 1); px(2, -3, 1, 2); px(5, -3, 1, 2);
  const look = Math.floor(pnow / 260) % 2;                     // pupils dart between you and the gun
  px(-5 + look, -3 + look, 1, 1); px(3 + look, -3 + look, 1, 1);
  const o = Math.floor(pnow / 140) % 2;                        // mouth: a small "o", wobbling
  px(-1, 2, 2, 1); px(-2, 3, 1, 1 + o); px(1, 3, 1, 1 + o); px(-1, 4 + o, 2, 1);
  // one sweat drop, sliding down in pixel steps
  const d = Math.floor(((t - WUSS_T.gun) % 1400) / 200);
  c.fillStyle = "#8fd3ff"; px(6, -5 + d, 1, 1); if (d < 6) px(6, -4 + d, 1, 1);
}
function wussBubble(c, text, shown, loud, pnow) {
  const bx = 790 + (loud ? Math.sin(pnow / 28) * 4 : 0), by = 120;
  c.font = "bold 16px Nunito, system-ui"; const w = c.measureText(text).width + 30;            // sized for the whole line, so it doesn't grow
  const left = Math.min(960 - 10 - w, bx - w / 2);
  c.fillStyle = loud ? "#ffebee" : "#fff"; c.beginPath(); c.roundRect ? c.roundRect(left, by - 30, w, 40, 10) : c.rect(left, by - 30, w, 40); c.fill();
  c.beginPath(); c.moveTo(bx - 8, by + 10); c.lineTo(bx + 8, by + 10); c.lineTo(bx, by + 22); c.fill();
  c.fillStyle = loud ? "#c62828" : "#111"; c.textAlign = "left"; c.fillText(text.slice(0, shown), left + 15, by - 4);
}
// sounds (made in the browser, see sfx.js). Respects the sound on/off button.
function wussOn() { return typeof SFX_ON === "undefined" || SFX_ON; }
function wussBlip() { if (!wussOn()) return; try { tone([220, 180], 0.09, "square", 0.05); tone([200, 160], 0.09, "square", 0.04, 0.11); } catch (e) {} }
function wussPanic() { if (!wussOn()) return; try { [0, 0.5, 1.0].forEach(d => { tone([520, 900], 0.18, "square", 0.06, d); tone([480, 860], 0.18, "square", 0.05, d + 0.2); }); } catch (e) {} }
function wussBang() { if (!wussOn()) return; try { noise(0.5, "lowpass", 2400, 0.9, 0, 120); tone([160, 40], 0.4, "sine", 0.5); } catch (e) {} }
