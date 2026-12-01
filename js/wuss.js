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
// No flashing: the bang is a straight cut to black.
const WUSS_LINES = [
  [2600, "So. You finally made it."],
  [4700, "I am every throw you ever faked."],
  [6800, "Every clap you missed. Every ball you dropped."],
  [8900, "And now, at last, I will—"],
];
const WUSS_T = { walk: 2400, gun: 11000, aim: 11800, wait: 12100, bang: 14300, black: 16800 };
let wussRun = null;
function wussScene(real, done) {
  const box = el("wussScene"), cv = el("wussCanvas"), c = cv.getContext("2d");
  box.style.display = "flex"; inGame = true;
  const t0 = performance.now(), me = { skin: (PROFILE.skins || {})[PROFILE.equippedSkin] > 0 ? PROFILE.equippedSkin : "default" };
  let banged = false, ended = false, talkSeen = -1;
  const end = () => {
    if (ended) return; ended = true; cancelAnimationFrame(wussRun); wussRun = null;
    box.style.display = "none"; inGame = false; document.removeEventListener("keydown", key);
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
      c.fillStyle = "#000"; c.fillRect(0, 0, 960, 540);
      if (t > WUSS_T.bang + 1400) { c.globalAlpha = Math.min(1, (t - WUSS_T.bang - 1400) / 600); c.fillStyle = "#666"; c.font = "600 18px Barlow, system-ui, sans-serif"; c.textAlign = "center"; c.fillText(real ? "Level 40 skipped." : "…", 480, 280); c.globalAlpha = 1; }
      return;
    }
    wussDraw(c, t, me);
    // a little blip for each new line of the speech
    const li = WUSS_LINES.findIndex(([at], i) => t >= at && (i === WUSS_LINES.length - 1 || t < WUSS_LINES[i + 1][0]));
    if (li >= 0 && li !== talkSeen && t < WUSS_T.gun) { talkSeen = li; wussBlip(); }
    if (t >= WUSS_T.wait && talkSeen < 99) { talkSeen = 99; wussPanic(); }
  };
  wussRun = requestAnimationFrame(frame);
}
function wussDraw(c, t, me) {
  const W = 960, H = 540, ease = x => x * x * (3 - 2 * x);
  // the arena: dark, green grid, faint scanlines
  c.fillStyle = "#070a07"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(127,255,0,.08)"; c.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = "#0f160f"; c.fillRect(0, 400, W, 140);
  c.strokeStyle = "rgba(127,255,0,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 400); c.lineTo(W, 400); c.stroke();
  const fade = Math.min(1, t / 700);
  // "you" (the boss): big dark cube, green pixel face. Panics once the gun comes out.
  const bx = 700, panic = t >= WUSS_T.wait, scared = t >= WUSS_T.gun;
  const by = 270 + Math.sin(t / 520) * 6 + (panic ? Math.sin(t / 25) * 3 : 0), s = 170;
  c.globalAlpha = fade;
  const gr = c.createRadialGradient(bx, by, s * 0.3, bx, by, s); gr.addColorStop(0, "rgba(127,255,0,.22)"); gr.addColorStop(1, "rgba(127,255,0,0)");
  c.fillStyle = gr; c.fillRect(bx - s, by - s, s * 2, s * 2);
  c.fillStyle = "#0b0f0b"; c.fillRect(bx - s / 2, by - s / 2, s, s);
  c.strokeStyle = "#7fff00"; c.lineWidth = 4; c.strokeRect(bx - s / 2, by - s / 2, s, s);
  c.fillStyle = "#7fff00";
  const px = (gx, gy, w, h) => c.fillRect(bx + gx * 10, by + gy * 10, w * 10, h * 10);
  if (!scared) {            // smug: narrowed eyes, grin
    px(-5, -3, 3, 1); px(2, -3, 3, 1); px(-4, 2, 1, 1); px(-3, 3, 6, 1); px(3, 2, 1, 1);
  } else {                  // scared: big eyes, wobbly open mouth, sweat
    px(-5, -4, 3, 3); px(2, -4, 3, 3); c.fillStyle = "#0b0f0b"; px(-4, -3, 1, 1); px(3, -3, 1, 1); c.fillStyle = "#7fff00";
    px(-2, 2, 4, 1); px(-3, 3, 1, 2); px(2, 3, 1, 2); px(-2, 5, 4, 1);
    c.fillStyle = "#8fd3ff"; const d = ((t - WUSS_T.gun) / 700) % 1; c.beginPath(); c.arc(bx + s / 2 - 18, by - s / 2 + 22 + d * 50, 6, 0, Math.PI * 2); c.fill();
  }
  // you (the player): walks in from the left
  const wk = Math.min(1, t / WUSS_T.walk), x = -60 + ease(wk) * 330, step = wk < 1 ? Math.abs(Math.sin(t / 110)) * 8 : 0, size = 64, py = 368 - step;
  if (typeof drawSkin === "function") drawSkin(c, me.skin, x - size / 2, py - size / 2, size, "#4fc3f7", t);
  else { c.fillStyle = "#4fc3f7"; c.fillRect(x - size / 2, py - size / 2, size, size); }
  c.strokeStyle = "#ffcc33"; c.lineWidth = 3; c.strokeRect(x - size / 2, py - size / 2, size, size);
  // the cartoon gun: comes up from below, then points at "you"
  if (t >= WUSS_T.gun) {
    const k = Math.min(1, (t - WUSS_T.gun) / 700), gx = x + 44, gy = py + 40 * (1 - ease(k)), rot = (1 - ease(k)) * 1.1;
    c.save(); c.translate(gx, gy); c.rotate(-rot);
    c.fillStyle = "#ff6d00"; c.strokeStyle = "#1a1a1a"; c.lineWidth = 3;
    c.beginPath(); c.roundRect ? c.roundRect(-6, -14, 62, 22, 8) : c.rect(-6, -14, 62, 22); c.fill(); c.stroke();   // barrel
    c.fillStyle = "#ffd54f"; c.beginPath(); c.roundRect ? c.roundRect(-4, 4, 18, 28, 6) : c.rect(-4, 4, 18, 28); c.fill(); c.stroke();     // handle
    c.fillStyle = "#29b6f6"; c.fillRect(48, -12, 10, 18); c.strokeRect(48, -12, 10, 18);                                      // muzzle
    c.fillStyle = "#fff"; c.beginPath(); c.arc(16, -4, 4, 0, Math.PI * 2); c.fill();                                          // shine
    c.restore();
  }
  c.globalAlpha = 1;
  // speech
  const line = t < WUSS_T.gun ? [...WUSS_LINES].reverse().find(([at]) => t >= at) : null;
  if (line) wussBubble(c, line[1], bx, by - s / 2 - 26, Math.min(1, (t - line[0]) / 250));
  if (t >= WUSS_T.wait) wussBubble(c, "WAIT WAIT WAIT", bx + Math.sin(t / 30) * 3, by - s / 2 - 26, 1, true);
  // letterbox bars
  c.fillStyle = "#000"; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 34, W, 34);
}
function wussBubble(c, text, x, y, a, loud) {
  c.save(); c.globalAlpha = a;
  c.font = loud ? "800 30px 'Barlow Semi Condensed', system-ui, sans-serif" : "600 20px Barlow, system-ui, sans-serif";
  const w = c.measureText(text).width + 32, h = loud ? 50 : 42, bx = Math.min(940 - w, Math.max(20, x - w / 2));
  c.fillStyle = loud ? "#fff3e0" : "#f5f5f5"; c.strokeStyle = loud ? "#ff6d00" : "#7fff00"; c.lineWidth = 3;
  c.beginPath(); c.roundRect ? c.roundRect(bx, y - h, w, h, 12) : c.rect(bx, y - h, w, h); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x, y + 14); c.lineTo(x + 10, y); c.fill();
  c.fillStyle = loud ? "#d84315" : "#111"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, bx + w / 2, y - h / 2 + 1);
  c.restore();
}
// sounds (made in the browser, see sfx.js). Respects the sound on/off button.
function wussOn() { return typeof SFX_ON === "undefined" || SFX_ON; }
function wussBlip() { if (!wussOn()) return; try { tone([220, 180], 0.09, "square", 0.05); tone([200, 160], 0.09, "square", 0.04, 0.11); } catch (e) {} }
function wussPanic() { if (!wussOn()) return; try { [0, 0.5, 1.0].forEach(d => { tone([520, 900], 0.18, "square", 0.06, d); tone([480, 860], 0.18, "square", 0.05, d + 0.2); }); } catch (e) {} }
function wussBang() { if (!wussOn()) return; try { noise(0.5, "lowpass", 2400, 0.9, 0, 120); tone([160, 40], 0.4, "sine", 0.5); } catch (e) {} }
