// ======================================================================
//  arena.js: drawing "Build your own" Level Maker levels (the game and
//  the editor share arenaBoard). Server rules are in server/src/arena.js.
// ======================================================================
const AR_COLS = ["#e53935", "#fb8c00", "#8e24aa", "#00897b", "#3949ab", "#6d4c41"];
function arenaArrow(c, a, b, col, w) {
  const [x1, y1] = arenaPx(a[0], a[1]), [x2, y2] = arenaPx(b[0], b[1]), ang = Math.atan2(y2 - y1, x2 - x1), r = 16;
  const sx = x1 + Math.cos(ang) * r, sy = y1 + Math.sin(ang) * r, ex = x2 - Math.cos(ang) * r, ey = y2 - Math.sin(ang) * r;
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w || 3;
  c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
  c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(ang - 0.45) * 13, ey - Math.sin(ang - 0.45) * 13); c.lineTo(ex - Math.cos(ang + 0.45) * 13, ey - Math.sin(ang + 0.45) * 13); c.closePath(); c.fill();
}
function arenaEnemy(c, e, i, x, y, sel) {
  const s = 40;
  c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x - s / 2 + 4, y - s / 2 + 5, s, s);
  c.fillStyle = AR_COLS[i % AR_COLS.length]; c.fillRect(x - s / 2, y - s / 2, s, s);
  c.fillStyle = "#fff"; c.fillRect(x - 11, y - 7, 6, 6); c.fillRect(x + 5, y - 7, 6, 6);
  c.fillStyle = "#111"; c.fillRect(x - 13, y - 12, 9, 3); c.fillRect(x + 4, y - 12, 9, 3);
  if (sel) { c.strokeStyle = "#ffd54f"; c.lineWidth = 3; c.strokeRect(x - s / 2 - 5, y - s / 2 - 5, s + 10, s + 10); }
  c.font = "bold 13px Nunito, system-ui"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(e.n, x, y + s / 2 + 16);
}
// a shape (triangle, square or circle) at grid position o.x, o.y. o comes from arenaShapeAt. ghost: draw an invisible one faintly (editor)
function arenaShape(c, o, sel, ghost) {
  if (!o || o.off || (!o.v && !ghost)) return;        // (off: it belongs to another phase)
  const [x, y] = arenaPx(o.x, o.y), r = o.z * 10;
  c.save(); c.translate(x, y); c.rotate((o.ang || 0) * Math.PI / 180);
  c.globalAlpha = o.v ? Math.max(0, Math.min(1, o.o / 100)) : 0.25;
  c.fillStyle = o.c; c.beginPath();
  if (o.k === "c") c.arc(0, 0, r, 0, Math.PI * 2);
  else if (o.k === "s") c.rect(-r, -r, 2 * r, 2 * r);
  else { c.moveTo(0, -r); c.lineTo(r, r); c.lineTo(-r, r); c.closePath(); }
  c.fill();
  if (o.ol && o.v) { c.strokeStyle = o.ol; c.lineWidth = 3; c.stroke(); }       // only if the maker gave it an outline
  c.globalAlpha = 1;
  if (!o.v && ghost) { c.setLineDash([5, 5]); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }   // editor only: an invisible shape
  if (sel) { c.strokeStyle = "#ffd54f"; c.lineWidth = 3; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]); }                         // editor only: the one you picked
  c.restore();
}
// the board: arrows, dots, enemy paths (editor), enemies. opts: { at(i) -> [x,y] grid, sel, paths, labels, level, sec, brk, crk, tn, shapes: "game"|"edit", shSel }
function arenaBoard(c, A, opts) {
  opts = opts || {};
  c.fillStyle = A.bg || ARENA.BG; c.fillRect(0, 0, 960, 640);
  c.strokeStyle = "rgba(255,255,255,.035)"; c.lineWidth = 1;
  for (let x = 0; x <= 48; x++) { c.beginPath(); c.moveTo(x * 20, 20); c.lineTo(x * 20, 620); c.stroke(); }
  for (let y = 0; y <= 30; y++) { c.beginPath(); c.moveTo(0, 20 + y * 20); c.lineTo(960, 20 + y * 20); c.stroke(); }
  if (opts.paths) A.e.forEach((e, i) => {                       // where each enemy walks
    const pts = [[e.x, e.y], ...(e.m || [])]; if (pts.length < 2) return;
    c.setLineDash([6, 8]); c.strokeStyle = AR_COLS[i % AR_COLS.length]; c.lineWidth = 2; c.beginPath();
    pts.forEach((p, k) => { const [x, y] = arenaPx(p[0], p[1]); k ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
    pts.slice(1).forEach((p, k) => { const [x, y] = arenaPx(p[0], p[1]); c.fillStyle = AR_COLS[i % AR_COLS.length]; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.font = "bold 10px system-ui"; c.textAlign = "center"; c.fillText(k + 1, x, y + 3.5); });
  });
  const L = opts.level;
  // shapes sit under everything else
  if (L && L.sh) L.sh.forEach((q, i) => arenaShape(c, opts.shapes === "edit" ? arenaShapeAt(L, i, 0, opts.ph || 0) : arenaShapeAt(L, i, opts.sec || 0), opts.shSel === i, opts.shapes === "edit"));
  if (!(L && L.mv === "h")) A.a.forEach((to, i) => { if (to >= 0 && A.p[to]) arenaArrow(c, A.p[i], A.p[to], "rgba(130,200,255,.55)"); });     // hop levels have no arrows
  const brk = opts.brk || {}, crk = opts.crk || {}, tn = opts.tn || 0;
  A.p.forEach((d, i) => {
    const [x, y] = arenaPx(d[0], d[1]), goal = A.g === i && (!L || L.wm === "r"), broken = brk[i] && tn < brk[i], cracking = crk[i] && tn < crk[i];
    if (broken) {                                   // a broken brittle dot: just a dashed ring until it comes back
      c.setLineDash([3, 5]); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = "rgba(255,255,255,.5)"; c.font = "bold 11px system-ui"; c.textAlign = "center"; c.fillText(Math.ceil((brk[i] - tn) / 1000) + "s", x, y + 4);
      return;
    }
    c.fillStyle = goal ? "rgba(255,213,79,.22)" : "rgba(255,255,255,.08)"; c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill();
    if (d[2]) {                                     // brittle: a cracked ring (shakes while it's about to break)
      const j = cracking ? (Math.random() - 0.5) * 3 : 0;
      c.strokeStyle = cracking ? "#ffab40" : "rgba(255,171,64,.75)"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.arc(x + j, y, 12, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    c.fillStyle = goal ? "#ffd54f" : i === A.st ? "#7ee787" : "#fff"; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill();
    if (goal) { c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillStyle = "#ffd54f"; c.fillText("GOAL", x, y + 30); }
    if (opts.labels) { c.fillStyle = "#9aa3b5"; c.font = "bold 11px system-ui"; c.textAlign = "center"; c.fillText((i === A.st ? "start" : i + 1) + (d[2] ? ` · ${d[2]}s` : ""), x, y - 20); }
    if (opts.hot === i) { c.strokeStyle = "#ffd54f"; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 18, 0, Math.PI * 2); c.stroke(); }
  });
  A.e.forEach((e, i) => { const g = opts.at ? opts.at(i) : [e.x, e.y], [x, y] = arenaPx(g[0], g[1]); arenaEnemy(c, e, i, x, y, opts.sel === i); });
}

// ---------------------------------------------------------------- in the game
let arDot = null, arDotUntil = 0, arGlide = null, arDotPi = -1;
const arDim = () => { try { return localStorage.getItem("cc_dimfx") === "1"; } catch (e) { return false; } };
function arenaKey(act) {
  const st = S.story, P = st.arena.ph[st.pi] || st.arena.ph[0];
  const hop = st.arena.mv === "h", DIR = { up: "u", down: "d", left: "l", right: "r" };
  if (act === "up" || act === "down" || (hop && (act === "left" || act === "right"))) {
    const cur = arShownDot(st), tn = now(), flip = arenaFlipped(st.arena, arSec(st, tn));
    let to;
    if (hop) { let d = DIR[act]; if (flip) d = HOP_FLIP[d]; to = arenaHop(P, cur, d); }
    else { const up = (act === "up") !== flip; to = up ? P.a[cur] : P.a.indexOf(cur); }
    // the same checks the server makes (a broken dot, a shape in the way), so you don't jump there and back
    const ok = to != null && to >= 0 && !((st.brk || {})[to] > tn) && !(P.p[cur] && P.p[to] && arenaLineBlocked(st.arena, arSec(st, tn), P.p[cur], P.p[to], "bp", 0.5) >= 0);
    if (st.state === "play" && ok && tn >= st.trUntil) { arDot = to; arDotPi = st.pi; arDotUntil = performance.now() + 2 * (st.lat || 0) + 300; }
    send(hop ? { t: "hop", d: DIR[act] } : { t: "move", d: act === "up" ? -1 : 1 });
  } else if (act === "clap") { send({ t: "clap" }); storyClapAt = performance.now(); playClap(); }
  else if (act === "throw") send({ t: "spaceDown" });
  else return false;
  return true;
}
function arShownDot(st) { if (arDot != null && arDotPi === st.pi && performance.now() < arDotUntil && st.state === "play") return arDot; arDot = null; return st.dot; }
// seconds into the level's timeline (in test mode the server runs faster: st.speed)
function arSec(st, tn) { return st.t0 && st.state !== "intro" ? Math.max(0, (tn - st.t0) / (1000 * (st.speed || 1))) : 0; }
function drawArena(t) {
  const st = S.story, A = st.arena, c = ctx, tn = now(), sec = arSec(st, tn), pi = Math.min(st.pi || 0, A.ph.length - 1), P = A.ph[pi];
  const at = i => !P.e[i] ? [0, 0] : st.ew ? arWalk(st, A, P, i, tn, sec) : arenaPos(P.e[i], st.state === "play" && st.ps && tn > st.ps ? tn - st.ps : 0);
  // shake: move the whole picture
  const live = st.state === "play" ? A.fx.find(f => sec >= f[0] && sec < f[0] + f[2] / 1000) : null;
  c.save();
  if (live && live[1] === "s") { const k = (1 - (sec - live[0]) / (live[2] / 1000)) * live[3] * 1.8; c.translate((Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k); }
  // a transition between phases
  const trMs = (P.tr === "none" ? 400 : ARENA.TR_MS) * (st.speed || 1), inTr = st.state === "play" && pi > 0 && tn < st.trUntil;
  const f = inTr ? Math.max(0, Math.min(1, 1 - (st.trUntil - tn) / trMs)) : 1;
  const scene = (q, dx, dy, mine) => {
    c.save(); c.translate(dx, dy);
    arenaBoard(c, q, { at: mine ? at : (i => [q.e[i].x, q.e[i].y]), level: A, sec, shapes: "game", brk: mine ? st.brk : null, crk: mine ? st.crk : null, tn, paths: !!A.ep });
    if (mine) arenaActors(st, q, at, tn);
    c.restore();
  };
  if (inTr && P.tr !== "none") {
    const old = A.ph[pi - 1], W = 960, H = 640;
    if (P.tr === "fade") { scene(f < 0.5 ? old : P, 0, 0, f >= 0.5); c.fillStyle = `rgba(0,0,0,${f < 0.5 ? f * 2 : (1 - f) * 2})`; c.fillRect(0, 0, W, H); }
    else {
      const d = { left: [-W, 0], right: [W, 0], up: [0, -H], down: [0, H] }[P.tr] || [-W, 0];
      scene(old, d[0] * f, d[1] * f, false); scene(P, d[0] * (f - 1), d[1] * (f - 1), true);
    }
  } else scene(P, 0, 0, true);
  c.restore();
  // flash: a coloured layer over everything (dimmer with "Dim flashes" on)
  if (live && live[1] === "f") {
    const k = 1 - (sec - live[0]) / (live[2] / 1000);
    c.globalAlpha = Math.max(0, Math.min(0.85, live[3] / 10 * 0.85 * k * (arDim() ? 0.3 : 1))); c.fillStyle = live[4] || "#ffffff"; c.fillRect(0, 0, 960, 640); c.globalAlpha = 1;
  }
  // header, lives, time, phase warning
  c.font = "bold 18px Nunito, system-ui"; c.textAlign = "left"; c.fillStyle = "#c9b8ff"; c.fillText(`Level Maker · ${st.custom}`, 16, 16);
  c.textAlign = "right"; c.font = "bold 16px Nunito, system-ui"; c.fillStyle = "#ff8a80"; c.fillText("♥".repeat(Math.max(0, st.lives)) + "♡".repeat(Math.max(0, A.l - st.lives)), 944, 16);
  const left = Math.max(0, st.end - sec);
  c.fillStyle = "#ffd54f";
  c.fillText((A.wm === "r" ? "Reach the goal · " : st.need ? `Caught ${st.count} / ${st.need} · ` : "Survive · ") + `${Math.ceil(left)}s left` + (A.ph.length > 1 ? ` · Phase ${pi + 1}/${A.ph.length}` : ""), 944 - 18 * A.l - 20, 16);
  if (st.state === "play" && pi + 1 < A.ph.length) {
    const nextAt = arenaStarts(A)[pi + 1], soon = nextAt - sec;
    if (soon > 0 && soon <= 2) { c.textAlign = "center"; c.font = "bold 30px Nunito, system-ui"; c.fillStyle = "#fff"; c.fillText(`Phase ${pi + 2} in ${Math.ceil(soon)}…`, 480, 80); }
  }
  if (st.state === "play" && arenaFlipped(A, sec)) {         // the timeline flipped the controls (steady text, no flashing)
    c.textAlign = "center"; c.font = "bold 22px Nunito, system-ui"; c.fillStyle = "#ce93d8"; c.fillText("🔄 Controls flipped!", 480, 112);
  }
  c.textAlign = "center"; c.fillStyle = "#cfd3e0"; c.font = "14px Nunito, system-ui";
  const mv = A.mv === "h" ? "W/A/S/D: hop to the nearest dot that way" : "W: follow the arrow · S: go back";
  c.fillText(A.wm === "r" ? `${mv} · Get to the GOAL dot · Red: get off that dot` : `${mv} · Red: get off that dot · White: clap (C), then catch (Space)`, 480, 636);
}
// an enemy's spot when shapes can stop it walking: the server sends each enemy's walk clock, we carry it on from there
let arEw = null;
function arWalk(st, A, P, i, tn, sec) {
  if (!arEw || arEw.src !== st.ew || arEw.pi !== st.pi) arEw = { src: st.ew, pi: st.pi, ms: st.ew.slice(), frame: tn };
  if (tn > arEw.frame) {                    // once a frame: move every enemy on, unless a shape is in its way
    const dt = Math.min(250, tn - arEw.frame); arEw.frame = tn;
    if (st.state === "play" && tn >= st.ps) P.e.forEach((e, k) => {
      if (!e.ms || !(e.m || []).length) return;
      const next = (arEw.ms[k] || 0) + dt, p = arenaPos(e, next);
      if (!A.sh.some((q, j) => { const w = arenaShapeAt(A, j, sec); return w.bp && arenaInShape(w, p, 1); })) arEw.ms[k] = next;
    });
  }
  return arenaPos(P.e[i], arEw.ms[i] || 0);
}
// balls, you and speech (for the phase that's on)
let arBallHit = {}, arBallSeen = {};            // per ball: where a ball-blocking shape stopped it
setInterval(() => { if (Object.keys(arBallSeen).length > 300) { arBallHit = {}; arBallSeen = {}; } }, 5000);
function arenaActors(st, P, at, tn) {
  const c = ctx;
  const sec = arSec(st, tn);
  st.balls.forEach(b => {
    const p = Math.max(0, Math.min(1, (tn - b.t0) / b.dur));
    // a shape that blocks balls: the ball stops at it straight away here (the server agrees a moment later)
    const key = b.t0 + "_" + b.id, hit = arBallHit[key];
    if (hit != null && p >= hit) return;
    if (st.arena.sh && st.arena.sh.length && p > 0) {
      const from = arBallSeen[key] || 0, q = arenaBallBlocked(st.arena, sec, b, from, p);
      arBallSeen[key] = p;
      if (q >= 0) { arBallHit[key] = q; return; }
    }
    let ax, ay; { let tx = b.tx, ty = b.ty; if (b.tk) { const k = Math.max(0, Math.min(1, (p - 0.55) / 0.3)), e = k * k * (3 - 2 * k); tx = b.kx + (b.tx - b.kx) * e; ty = b.ky + (b.ty - b.ky) * e; } [ax, ay] = arenaPx(tx, ty); }
    const [x, y] = arenaPx(...arenaBallAt(b, p));
    const vis = b.gh ? ghostAlpha(p) : 1, small = b.dc;
    c.globalAlpha = 0.35 * vis; c.strokeStyle = b.kind === "dodge" ? "#e53935" : "#fff"; c.lineWidth = 2; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(x, y); c.lineTo(ax, ay); c.stroke(); c.setLineDash([]);
    c.globalAlpha = vis * (small ? 0.55 : 1);
    c.save(); c.translate(x, y); ballShape(c, b.kind, small ? 12 : 20, b); c.restore();
    if (b.kind === "dodge" && !small) { c.strokeStyle = `rgba(229,57,53,${0.6 * vis})`; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, 20 + 4 * Math.sin(performance.now() / 90), 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 1;
  });
  const d = P.p[arShownDot(st)] || P.p[0], [gx, gy] = arenaPx(d[0], d[1]);
  if (!arGlide || Math.hypot(arGlide[0] - gx, arGlide[1] - gy) > 900 || tn < st.trUntil) arGlide = [gx, gy];
  arGlide[0] += (gx - arGlide[0]) * 0.35; arGlide[1] += (gy - arGlide[1]) * 0.35;
  const [x, y] = arGlide, s = 36, me2 = players[me.id] || {};
  if (st.hurtAt && tn - st.hurtAt < 500 && Math.floor(performance.now() / 80) % 2) c.globalAlpha = 0.4;
  drawSkin(c, me2.skin || "default", x - s / 2, y - s / 2, s, me2.color || "#4fc3f7", performance.now());
  c.lineWidth = 3; c.strokeStyle = "#fff"; c.strokeRect(x - s / 2, y - s / 2, s, s); c.globalAlpha = 1;
  if (performance.now() - storyClapAt < 250) { c.font = "22px Nunito, system-ui"; c.textAlign = "center"; c.fillText("👏", x + 28, y - 22); }
  if (st.say && st.say.text) {
    const g = st.say.who ? at(st.say.who - 1) : [24, 2], [bx0, by0] = arenaPx(g[0], g[1]), bx = Math.min(820, Math.max(140, bx0)), by = Math.max(60, by0 - 40);
    c.font = "bold 15px Nunito, system-ui"; const w = c.measureText(st.say.text).width + 26;
    c.fillStyle = "#fff"; c.beginPath(); c.roundRect(bx - w / 2, by - 28, w, 36, 10); c.fill();
    c.fillStyle = "#111"; c.textAlign = "center"; c.fillText(st.say.text, bx, by - 5);
  }
}
