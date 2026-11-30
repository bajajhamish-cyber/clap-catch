// ======================================================================
//  sfx.js: sound effects. Every sound is made right here in the browser
//  (no sound files to download). The 🔊 button turns them all off/on,
//  and that's remembered in this browser.
// ======================================================================
let SFX_ON = (() => { try { return localStorage.getItem("cc_sound") !== "off"; } catch (e) { return true; } })();
let sfxCtx = null, sfxMaster = null;
function sfxAudio() {
  if (!sfxCtx) {
    sfxCtx = (typeof actx !== "undefined" && actx) || new (window.AudioContext || window.webkitAudioContext)();
    try { actx = sfxCtx; } catch (e) {}
    sfxMaster = sfxCtx.createGain(); sfxMaster.gain.value = 0.55; sfxMaster.connect(sfxCtx.destination);
  }
  if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
  return sfxCtx;
}
// a note: frequency (or [from, to] for a slide), length, wave, volume, start delay
function tone(f, len, type, vol, delay) {
  const a = sfxAudio(), t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || "sine";
  if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + len); } else o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(sfxMaster); o.start(t); o.stop(t + len + 0.02);
}
// a burst of noise through a filter (claps, whooshes, thuds)
function noise(len, filt, freq, vol, delay, sweepTo) {
  const a = sfxAudio(), t = a.currentTime + (delay || 0), n = Math.floor(a.sampleRate * len);
  const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = filt; f.frequency.setValueAtTime(freq, t); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(sfxMaster); src.start(t); src.stop(t + len);
}
const SOUNDS = {
  click:   () => tone(520, 0.04, "triangle", 0.05),
  tab:     () => tone(700, 0.05, "triangle", 0.05),
  locked:  () => { tone(180, 0.12, "square", 0.06); tone(140, 0.14, "square", 0.05, 0.07); },
  throw:   () => noise(0.22, "bandpass", 500, 0.35, 0, 2600),
  throwSoft: () => noise(0.18, "bandpass", 600, 0.12, 0, 2200),
  catch:   () => { tone([190, 90], 0.12, "sine", 0.45); noise(0.04, "highpass", 2500, 0.15); },
  catchSoft: () => tone([170, 90], 0.1, "sine", 0.18),
  out:     () => { tone([420, 160], 0.35, "sawtooth", 0.09); },
  outMe:   () => { tone([330, 70], 0.6, "sawtooth", 0.14); noise(0.25, "lowpass", 400, 0.25); },
  win:     () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.16, i * 0.09)),
  roundEnd: () => { tone(392, 0.16, "triangle", 0.1); tone(330, 0.22, "triangle", 0.1, 0.12); },
  levelUp: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "triangle", 0.15, i * 0.07)); tone(1568, 0.5, "sine", 0.06, 0.4); },
  unlock:  () => { tone(880, 0.18, "sine", 0.12, 0.1); tone(1320, 0.35, "sine", 0.1, 0.22); },
  coins:   () => { tone(1320, 0.08, "square", 0.05); tone(1760, 0.14, "square", 0.05, 0.07); },
  nuke:    () => { for (let i = 0; i < 3; i++) tone([880, 440], 0.25, "square", 0.08, i * 0.28); },
  hit:     () => { noise(0.12, "lowpass", 900, 0.4); tone([300, 120], 0.15, "square", 0.08); },
  save:    () => { tone([200, 900], 0.5, "sine", 0.12); [660, 990].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, 0.5 + i * 0.12)); },
};
function sfx(name) { if (!SFX_ON || !SOUNDS[name]) return; try { SOUNDS[name](); } catch (e) {} }

// the older sounds in the game go quiet too when sound is off
if (typeof playTone === "function") { const pt = playTone; playTone = (...a) => { if (SFX_ON) pt(...a); }; }
if (typeof playClap === "function") { const pc = playClap; playClap = (...a) => { if (SFX_ON) pc(...a); }; }
if (typeof playScream === "function") { const ps = playScream; playScream = (...a) => { if (SFX_ON) ps(...a); }; }

function soundBtnLabel() { const b = document.getElementById("soundBtn"); if (b) { b.textContent = SFX_ON ? "🔊" : "🔇"; b.title = SFX_ON ? "Sound is on (click to turn off)" : "Sound is off (click to turn on)"; } }
document.addEventListener("DOMContentLoaded", soundBtnLabel);
setTimeout(soundBtnLabel, 0);
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("button");
  if (!b) return;
  if (b.id === "soundBtn") {
    SFX_ON = !SFX_ON; try { localStorage.setItem("cc_sound", SFX_ON ? "on" : "off"); } catch (x) {}
    soundBtnLabel(); if (SFX_ON) sfx("click"); return;
  }
  if (!b.disabled) sfx(b.closest(".tabs") ? "tab" : "click");
}, true);

// in a game: what just changed between two snapshots from the server
function gameSfx(prev, next) {
  if (!SFX_ON || !prev || !next || typeof me === "undefined") return;
  if (next.story && prev.story) {                       // Story / Boss Rush / Level Maker levels
    const a = prev.story, b = next.story;
    if (a.state !== b.state) {
      if (b.state === "won" || b.state === "cleared") sfx("win");
      else if (b.state === "lost") sfx("outMe");
      else if (b.state === "saved") sfx("save");
    }
    if ((b.count || 0) > (a.count || 0) && b.type === "catch") sfx("catch");
    const hp = e => (e && e.hp) || 0;
    if (b.enemies && a.enemies && b.enemies.some((e, i) => a.enemies[i] && (hp(e) < hp(a.enemies[i]) || (!e.alive && a.enemies[i].alive)))) sfx("hit");
    const seen = new Set((a.balls || []).map(x => x.id));
    if ((b.balls || []).some(x => !seen.has(x.id) && x.by === "enemy")) sfx("throwSoft");
    if ((b.balls || []).some(x => !seen.has(x.id) && x.by === "you")) sfx("throw");
    return;
  }
  const pb = prev.ball, nb = next.ball; if (!nb) return;
  if (pb && pb.state === "held" && nb.state === "flying") sfx(nb.to === me.id || nb.from === me.id ? "throw" : "throwSoft");
  if (pb && pb.state === "flying" && nb.state === "held" && nb.holder === pb.to) sfx(nb.holder === me.id ? "catch" : "catchSoft");
  if (nb.state === "nuke" && (!pb || pb.state !== "nuke")) sfx("nuke");
  const P0 = prev.players || {}, P1 = next.players || {};
  for (const id in P1) if (P0[id] && !P0[id].out && P1[id].out && nb.state !== "over") sfx(id === me.id ? "outMe" : "out");
  if (nb.state === "over" && pb && pb.state !== "over") sfx(nb.winner === me.id ? "win" : "roundEnd");
}
