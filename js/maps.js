// ======================================================================
//  maps.js: the new competitive mode. The vote before each round (maps, then
//  conditions), and how each map looks. Nothing here flashes quickly: lightning
//  is a bolt that fades out, never a screen flash.
// ======================================================================
const MAP_CX = 480, MAP_CY = 330;
let mapStars = null, mapRain = null, mapLastWave = 0, mapLastBolt = 0, mapSplashAt = 0;

// where everyone is drawn on this map (the server only knows the circle order; this is just looks)
function mapPos(pos, t) {
  const m = S && S.maps && S.map; if (!m) return pos;
  const out = {}, ids = seatIds(), n = Math.max(1, ids.length), w = performance.now();
  ids.forEach((id, i) => {
    const q = pos[id]; if (!q) return;
    const vx = q.x - MAP_CX, vy = q.y - MAP_CY;
    if (m === "spin") {                       // the whole circle turns (once every 24 seconds)
      const a = Math.atan2(vy / 225, vx / 350) + w / 24000 * Math.PI * 2;
      out[id] = { x: MAP_CX + Math.cos(a) * 350, y: MAP_CY + Math.sin(a) * 225 };
    } else if (m === "lava") {                // each rock loops from its spot in towards the middle and back (20 seconds a loop)
      const u = w / 20000 * Math.PI * 2 + i * Math.PI * 2 / n, k = 0.58 + 0.42 * Math.cos(u), side = 0.22 * Math.sin(u);
      out[id] = { x: MAP_CX + vx * k - vy * side, y: MAP_CY + vy * k + vx * side * 0.64 + Math.sin(w / 1000 * 1.6 + i * 1.3) * 3 };
    } else if (m === "water") {               // a gentle bob
      out[id] = { x: q.x + Math.cos(w / 900 + i * 1.7) * 3, y: q.y + Math.sin(w / 650 + i * 1.3) * 6 };
    } else out[id] = q;
  });
  Object.keys(pos).forEach(id => { if (!out[id]) out[id] = pos[id]; });
  return out;
}

// ---------------------------------------------------------------- backgrounds (under everything)
// Cartoony and bright: thick dark outlines, flat colours with a highlight, and slow movement everywhere
// (grass sways, water rolls, lava flows). Nothing blinks or flashes: every change is a slow fade.
const MAP_INK = "#1b1530";                          // the outline colour for everything
const mapRnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function mapBlob(c, x, y, rx, ry, fill, ink, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (ink) { c.lineWidth = lw || 3; c.strokeStyle = ink; c.stroke(); } }
// things that don't move are drawn once into a picture and reused (cheap)
const mapCache = {};
function mapStatic(key, draw) {
  if (!mapCache[key]) { const cv = document.createElement("canvas"); cv.width = 960; cv.height = 640; draw(cv.getContext("2d")); mapCache[key] = cv; }
  return mapCache[key];
}
// a tuft of grass that sways (k = how far it leans)
function mapTuft(c, x, y, h, col, sway) {
  c.strokeStyle = col; c.lineWidth = 3; c.lineCap = "round";
  for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + j * 4, y); c.quadraticCurveTo(x + j * 5 + sway * 0.5, y - h * 0.6, x + j * 7 + sway, y - h * (j ? 0.8 : 1)); c.stroke(); }
}
function mapCloud(c, x, y, s, a) {
  c.globalAlpha = a; c.fillStyle = "#fff"; c.strokeStyle = MAP_INK; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, 20 * s, Math.PI * 0.5, Math.PI * 1.5); c.arc(x + 22 * s, y - 16 * s, 22 * s, Math.PI, Math.PI * 1.85); c.arc(x + 50 * s, y - 8 * s, 18 * s, Math.PI * 1.3, Math.PI * 0.5); c.closePath(); c.fill(); c.stroke();
  c.globalAlpha = 1;
}
function drawMapBg(c, pos, t) {
  const m = S && S.maps && S.map; if (!m) return;
  const w = performance.now(), sec = w / 1000;
  if (m === "regular") {
    c.drawImage(mapStatic("regular", g => {
      const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#5fcf5a"); gr.addColorStop(1, "#3aa645"); g.fillStyle = gr; g.fillRect(0, 0, 960, 640);
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.04)"; g.fillRect(i * 80, 0, 80, 640); }      // mown stripes
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 5; g.beginPath(); g.ellipse(480, 330, 300, 190, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(480, 330, 46, 0, Math.PI * 2); g.stroke();
    }), 0, 0);
    const r = mapRnd(3); for (let i = 0; i < 34; i++) { const x = r() * 960, y = r() * 640; if (Math.abs((x - 480) / 330) ** 2 + Math.abs((y - 330) / 215) ** 2 < 1.1) continue; mapTuft(c, x, y, 10 + r() * 8, "#2b8a3a", Math.sin(sec * 1.6 + x / 70) * 4); }
  } else if (m === "space") {
    c.drawImage(mapStatic("space", g => {
      const gr = g.createRadialGradient(300, 260, 40, 480, 320, 700); gr.addColorStop(0, "#4b1d8f"); gr.addColorStop(0.5, "#24105a"); gr.addColorStop(1, "#0a0624"); g.fillStyle = gr; g.fillRect(0, 0, 960, 640);
      [["#ff4fd8", 220, 180, 260], ["#29d3ff", 760, 470, 240], ["#7b5cff", 560, 120, 200]].forEach(([col, x, y, rr]) => { const n = g.createRadialGradient(x, y, 10, x, y, rr); n.addColorStop(0, col + "55"); n.addColorStop(1, col + "00"); g.fillStyle = n; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); });
    }), 0, 0);
    if (!mapStars) { const r = mapRnd(7); mapStars = []; for (let i = 0; i < 150; i++) mapStars.push([r() * 960, r() * 640, r() * 2 + 0.6, r() * 6, r() < 0.15]); }
    mapStars.forEach(([x, y, z, p, big]) => {         // slow, gentle twinkle (a few seconds each)
      c.globalAlpha = 0.55 + 0.45 * Math.sin(sec * 0.9 + p);
      if (big) { c.fillStyle = "#fff7c2"; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? z * 0.8 : z * 3; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); }
      else { c.fillStyle = "#fff"; c.fillRect(x, y, z, z); }
    });
    c.globalAlpha = 1;
    // a ringed cartoon planet, slowly turning
    const px = 820, py = 120;
    c.save(); c.translate(px, py); c.rotate(-0.35);
    c.strokeStyle = MAP_INK; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 86, 22, 0, Math.PI, Math.PI * 2); c.stroke();
    c.strokeStyle = "#ffcf5a"; c.lineWidth = 5; c.stroke();
    mapBlob(c, 0, 0, 48, 48, "#ff7a59", MAP_INK, 4);
    c.save(); c.beginPath(); c.arc(0, 0, 46, 0, Math.PI * 2); c.clip();
    for (let k = -2; k <= 2; k++) { c.fillStyle = k % 2 ? "#ffa26b" : "#e8563d"; c.fillRect(-60, k * 18 + ((sec * 6) % 18) - 9, 120, 8); }
    c.restore();
    c.strokeStyle = MAP_INK; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 86, 22, 0, 0, Math.PI); c.stroke(); c.strokeStyle = "#ffcf5a"; c.lineWidth = 5; c.stroke();
    c.restore();
    // a little moon going round it, and drifting asteroids
    const ma = sec * 0.4; mapBlob(c, px + Math.cos(ma) * 120, py + Math.sin(ma) * 40, 12, 12, "#d7d2ff", MAP_INK, 3);
    for (let i = 0; i < 5; i++) {
      const x = ((i * 233 + sec * (12 + i * 4)) % 1100) - 70, y = 520 + Math.sin(sec * 0.5 + i) * 30 - i * 70;
      c.save(); c.translate(x, y); c.rotate(sec * 0.3 + i); mapBlob(c, 0, 0, 14 + i * 2, 10 + i, "#8b7fa8", MAP_INK, 3); mapBlob(c, -4, -2, 3, 3, "#6d6288"); c.restore();
    }
    // a slow shooting star every 9 seconds
    const ss = (sec % 9) / 1.6; if (ss < 1) { const x = 120 + ss * 500, y = 60 + ss * 160; const gr = c.createLinearGradient(x - 90, y - 30, x, y); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,.9)"); c.strokeStyle = gr; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 90, y - 30); c.lineTo(x, y); c.stroke(); }
  } else if (m === "open") {
    // seen from straight above (like every map): a bright meadow, trees round the edge, a mountain in the middle
    c.drawImage(mapStatic("open", g => {
      const gr = g.createRadialGradient(480, 330, 80, 480, 330, 640); gr.addColorStop(0, "#6fd65f"); gr.addColorStop(1, "#3fae4a"); g.fillStyle = gr; g.fillRect(0, 0, 960, 640);
      const r = mapRnd(13);
      for (let i = 0; i < 26; i++) mapBlob(g, r() * 960, r() * 640, 30 + r() * 50, 18 + r() * 30, r() < 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,80,20,.07)");   // soft patches
      // a little pond (top left) and a dirt path (bottom right)
      mapBlob(g, 110, 520, 70, 42, "#3fb7ff", MAP_INK, 4); mapBlob(g, 92, 508, 30, 12, "rgba(255,255,255,.35)");
      g.strokeStyle = "#c9a26a"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(980, 520); g.quadraticCurveTo(820, 560, 760, 660); g.stroke();
      g.strokeStyle = "#dcb87e"; g.lineWidth = 14; g.stroke();
    }), 0, 0);
    // clouds' shadows drift across the grass
    for (let i = 0; i < 3; i++) mapBlob(c, ((i * 380 + sec * 18) % 1300) - 170, 120 + i * 190, 90, 40, "rgba(0,40,0,.08)");
    // swaying grass and flowers
    const r = mapRnd(5);
    for (let i = 0; i < 110; i++) {
      const x = r() * 960, y = r() * 640, sway = Math.sin(sec * 1.8 + x / 60 + y / 90) * 5, kind = r();
      if ((Math.abs(x - 480) < 190 && y > 170 && y < 410) || Math.hypot(x - 110, y - 520) < 80) continue;      // not on the mountain or in the pond
      if (kind < 0.14) { const col = ["#ff6fa5", "#ffd84d", "#ffffff", "#7fb2ff"][i % 4]; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4 + sway * 0.05; mapBlob(c, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.5, 3.5, col); } mapBlob(c, x, y, 2.5, 2.5, "#ffb300"); }
      else mapTuft(c, x, y, 12 + r() * 8, r() < 0.5 ? "#2b8a3a" : "#3aa645", sway);
    }
    // trees round the edge, drawn like on a game map (trunk + leafy top), gently rustling
    [[40, 70], [130, 40], [900, 60], [930, 160], [30, 340], [935, 430], [300, 625], [640, 630], [880, 615]].forEach(([x, y], i) => {
      const sw = Math.sin(sec * 1.3 + i) * 2;
      mapBlob(c, x + 4, y + 4, 26, 8, "rgba(0,0,0,.2)");
      c.fillStyle = "#8a5a33"; c.strokeStyle = MAP_INK; c.lineWidth = 3; c.fillRect(x - 5, y - 22, 10, 24); c.strokeRect(x - 5, y - 22, 10, 24);
      mapBlob(c, x + sw, y - 40, 26, 24, "#2f9a3a", MAP_INK, 4); mapBlob(c, x - 8 + sw, y - 48, 12, 10, "#4cc257"); mapBlob(c, x - 12 + sw, y - 52, 4, 4, "#7fe08a");
    });
    // the cartoon mountain in the middle, drawn like on a map (it bounces passes that cross it)
    const cx = MAP_CX, cy = MAP_CY + 70;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(cx, cy + 6, 175, 26, 0, 0, Math.PI * 2); c.fill();
    c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = MAP_INK;
    c.fillStyle = "#8d7aa8"; c.beginPath(); c.moveTo(cx - 175, cy); c.lineTo(cx - 70, cy - 150); c.lineTo(cx - 20, cy - 105); c.lineTo(cx + 40, cy - 180); c.lineTo(cx + 170, cy); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#6e5d8c"; c.beginPath(); c.moveTo(cx + 40, cy - 180); c.lineTo(cx + 170, cy); c.lineTo(cx + 30, cy); c.lineTo(cx + 10, cy - 70); c.closePath(); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(cx + 40, cy - 180); c.lineTo(cx + 8, cy - 132); c.lineTo(cx + 26, cy - 140); c.lineTo(cx + 42, cy - 124); c.lineTo(cx + 58, cy - 140); c.lineTo(cx + 74, cy - 132); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(cx - 70, cy - 150); c.lineTo(cx - 92, cy - 118); c.lineTo(cx - 76, cy - 124); c.lineTo(cx - 62, cy - 112); c.lineTo(cx - 48, cy - 124); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = MAP_INK; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 40, cy - 180); c.lineTo(cx + 40, cy - 214); c.stroke();
    c.fillStyle = "#ff4d6d"; c.beginPath(); c.moveTo(cx + 40, cy - 214); c.quadraticCurveTo(cx + 54, cy - 210 + Math.sin(sec * 4) * 3, cx + 68, cy - 206); c.lineTo(cx + 40, cy - 196); c.closePath(); c.fill(); c.stroke();
  } else if (m === "water") {
    const gr = c.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#22c1ee"); gr.addColorStop(0.6, "#1593d6"); gr.addColorStop(1, "#0e6fb8"); c.fillStyle = gr; c.fillRect(-20, -20, 1000, 680);
    // rolling wave bands with white crests
    for (let b = 0; b < 9; b++) {
      const y0 = 20 + b * 74, sp = 0.6 + (b % 3) * 0.2, dir = b % 2 ? 1 : -1;
      c.fillStyle = b % 2 ? "rgba(255,255,255,.07)" : "rgba(0,40,90,.08)";
      c.beginPath(); c.moveTo(-10, y0 + 40);
      for (let x = -10; x <= 970; x += 16) c.lineTo(x, y0 + Math.sin(x / 55 + sec * sp * dir + b) * 9);
      c.lineTo(970, y0 + 60); c.lineTo(-10, y0 + 60); c.closePath(); c.fill();
      c.strokeStyle = "rgba(255,255,255,.65)"; c.lineWidth = 3; c.lineCap = "round";
      for (let x = (b * 61) % 140; x < 960; x += 140) { const xx = x + Math.sin(sec * 0.6 + b) * 20; c.beginPath(); for (let k = 0; k <= 4; k++) { const px = xx + k * 9; const py = y0 + Math.sin(px / 55 + sec * sp * dir + b) * 9 - 2; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
    }
    // fish shadows swimming by
    for (let i = 0; i < 4; i++) { const x = ((i * 300 + sec * (30 + i * 8)) % 1160) - 100, y = 120 + i * 130 + Math.sin(sec + i) * 10; c.fillStyle = "rgba(0,40,80,.25)"; c.beginPath(); c.ellipse(x, y, 22, 8, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 34, y - 8); c.lineTo(x - 34, y + 8); c.fill(); }
    // a big wave rolls across for a moment after one hits
    const since = S.wave ? now() - S.wave.at : 1e9;
    if (since < 2200) {
      const x = -260 + since / 2200 * 1500;
      const wg = c.createLinearGradient(x - 200, 0, x + 60, 0); wg.addColorStop(0, "rgba(255,255,255,0)"); wg.addColorStop(0.8, "rgba(190,240,255,.45)"); wg.addColorStop(1, "rgba(255,255,255,.75)");
      c.fillStyle = wg; c.beginPath(); c.moveTo(x - 200, 0); for (let y = 0; y <= 640; y += 20) c.lineTo(x + Math.sin(y / 40 + sec * 3) * 14, y); c.lineTo(x - 200, 640); c.closePath(); c.fill();
      c.font = "900 34px Nunito, system-ui"; c.textAlign = "center"; c.fillStyle = "#fff"; c.strokeStyle = MAP_INK; c.lineWidth = 6; c.globalAlpha = Math.min(1, (2200 - since) / 500);
      c.strokeText("🌊 WAVE!", 480, 110); c.fillText("🌊 WAVE!", 480, 110); c.globalAlpha = 1;
    }
    // everyone sits in a rubber ring, with ripples spreading out
    Object.entries(pos).forEach(([id, q], i) => {
      for (let k = 0; k < 2; k++) { const f = ((sec * 0.6 + k * 0.5 + i * 0.3) % 1); c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - f)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y + 24, 34 + f * 34, 10 + f * 10, 0, 0, Math.PI * 2); c.stroke(); }
      const col = ["#ff5d73", "#ffd166", "#06d6a0", "#ff9f1c", "#c77dff", "#4cc9f0"][i % 6];
      mapBlob(c, q.x, q.y + 22, 36, 13, col, MAP_INK, 3); mapBlob(c, q.x, q.y + 20, 20, 6, "#1aa0e0"); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 3; c.beginPath(); c.ellipse(q.x - 8, q.y + 17, 22, 6, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    });
  } else if (m === "lightning") {
    c.drawImage(mapStatic("lightning", g => {
      g.fillStyle = "#5d6470"; g.fillRect(0, 0, 960, 640);
      for (let y = 0; y < 640; y += 64) for (let x = (y / 64) % 2 ? -40 : 0; x < 960; x += 80) { g.fillStyle = (x / 80 + y / 64) % 3 < 1 ? "#666e7b" : "#606875"; g.fillRect(x + 2, y + 2, 76, 60); }   // concrete slabs
      g.strokeStyle = "rgba(20,24,34,.35)"; g.lineWidth = 2; const r = mapRnd(9);
      for (let i = 0; i < 10; i++) { let x = r() * 960, y = r() * 640; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 40; y += r() * 26; g.lineTo(x, y); } g.stroke(); }     // cracks
    }), 0, 0);
    // puddles with rain rings
    const r = mapRnd(21);
    for (let i = 0; i < 7; i++) {
      const x = 60 + r() * 840, y = 60 + r() * 520, rx = 40 + r() * 40;
      mapBlob(c, x, y, rx, rx * 0.35, "rgba(70,110,160,.55)", "rgba(30,40,60,.4)", 2);
      const f = (sec * 0.8 + i * 0.37) % 1; c.strokeStyle = `rgba(220,235,255,${0.6 * (1 - f)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + (i % 3 - 1) * rx * 0.3, y, 4 + f * 18, 1.5 + f * 6, 0, 0, Math.PI * 2); c.stroke();
    }
    // storm clouds rolling along the top
    const st = c.createLinearGradient(0, 0, 0, 640); st.addColorStop(0, "rgba(70,40,140,.45)"); st.addColorStop(1, "rgba(20,60,120,.25)"); c.fillStyle = st; c.fillRect(0, 0, 960, 640);
    for (let i = 0; i < 7; i++) { const x = ((i * 170 + sec * 14) % 1240) - 140; c.fillStyle = "#4a3f7a"; c.strokeStyle = MAP_INK; c.lineWidth = 3;
      c.beginPath(); c.arc(x, 30, 34, 0, Math.PI * 2); c.arc(x + 40, 14, 40, 0, Math.PI * 2); c.arc(x + 84, 30, 32, 0, Math.PI * 2); c.fill(); }
  } else if (m === "lava") {
    // flowing lava: warm colours, blobs drifting slowly across
    const gr = c.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#ff7b00"); gr.addColorStop(0.5, "#ff4d00"); gr.addColorStop(1, "#d62800"); c.fillStyle = gr; c.fillRect(-20, -20, 1000, 680);
    for (let i = 0; i < 18; i++) {
      const x = ((i * 157 + sec * (14 + (i % 4) * 5)) % 1160) - 100, y = (i * 113) % 640 + Math.sin(sec * 0.7 + i) * 16;
      mapBlob(c, x, y, 60 + (i % 3) * 20, 22 + (i % 2) * 8, i % 3 ? "rgba(255,210,60,.35)" : "rgba(190,20,0,.3)");
    }
    // bubbles that grow and pop (slowly)
    for (let i = 0; i < 12; i++) {
      const k = (sec * 0.45 + i * 0.29) % 1, x = (i * 271) % 920 + 20, y = (i * 167) % 600 + 20;
      if (k < 0.85) { mapBlob(c, x, y, 4 + k * 14, 4 + k * 12, "#ffcf3a", "#b52a00", 2); mapBlob(c, x - 3 - k * 3, y - 3 - k * 3, 2 + k * 3, 2 + k * 3, "#fff2b0"); }
      else { const f = (k - 0.85) / 0.15; c.strokeStyle = `rgba(255,230,120,${1 - f})`; c.lineWidth = 2; for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3; c.beginPath(); c.moveTo(x + Math.cos(an) * 14, y + Math.sin(an) * 14); c.lineTo(x + Math.cos(an) * (16 + f * 10), y + Math.sin(an) * (16 + f * 10)); c.stroke(); } }
    }
    // embers floating up
    for (let i = 0; i < 26; i++) { const k = (sec * 0.12 + i * 0.137) % 1, x = (i * 89) % 960 + Math.sin(sec + i) * 12, y = 660 - k * 700; c.fillStyle = `rgba(255,${180 + (i % 3) * 25},80,${0.8 * (1 - k)})`; c.fillRect(x, y, 3, 3); }
    // the rocks everyone stands on: cartoon rocks that bob in the lava
    Object.entries(pos).forEach(([id, q], i) => {
      const bob = 0;                            // (the bob is already in pos, so the rock and the cube move together)
      c.strokeStyle = "rgba(255,240,150,.55)"; c.lineWidth = 3; c.beginPath(); c.ellipse(q.x, q.y + 28 + bob, 52 + Math.sin(sec * 2 + i) * 3, 16, 0, 0, Math.PI * 2); c.stroke();
      c.lineJoin = "round"; c.beginPath(); const rx = q.x, ry = q.y + 20 + bob;
      c.moveTo(rx - 46, ry + 6); c.lineTo(rx - 38, ry - 12); c.lineTo(rx - 10, ry - 18); c.lineTo(rx + 22, ry - 16); c.lineTo(rx + 44, ry - 6); c.lineTo(rx + 40, ry + 10); c.lineTo(rx - 30, ry + 14); c.closePath();
      c.fillStyle = "#5b4a5e"; c.fill(); c.strokeStyle = MAP_INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = "#7d6a80"; c.beginPath(); c.moveTo(rx - 34, ry - 8); c.lineTo(rx - 10, ry - 14); c.lineTo(rx + 20, ry - 12); c.lineTo(rx + 8, ry - 4); c.lineTo(rx - 28, ry - 2); c.closePath(); c.fill();
    });
  } else if (m === "wheel") {
    // a fairground: a striped tent roof turning very slowly, with bunting that sways
    c.save(); c.translate(MAP_CX, MAP_CY); c.rotate(sec * 0.05);
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#ffd23f" : "#ff4d6d"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 720, i * Math.PI / 8, (i + 1) * Math.PI / 8); c.closePath(); c.fill(); }
    c.restore();
    const vg = c.createRadialGradient(MAP_CX, MAP_CY, 120, MAP_CX, MAP_CY, 620); vg.addColorStop(0, "rgba(255,255,255,0)"); vg.addColorStop(1, "rgba(60,0,60,.45)"); c.fillStyle = vg; c.fillRect(-20, -20, 1000, 680);
    for (let row = 0; row < 1; row++) {             // (just along the top: names sit along the bottom)
      const y0 = row ? 612 : 26; c.strokeStyle = MAP_INK; c.lineWidth = 2; c.beginPath();
      for (let x = 0; x <= 960; x += 10) c.lineTo(x, y0 + Math.sin(x / 960 * Math.PI) * 18 * (row ? -1 : 1));
      c.stroke();
      for (let k = 0; k < 20; k++) { const x = k * 50 + 25, y = y0 + Math.sin(x / 960 * Math.PI) * 18 * (row ? -1 : 1), sw = Math.sin(sec * 2 + k) * 0.15;
        c.save(); c.translate(x, y); c.rotate(sw); c.fillStyle = ["#3ee6c1", "#4d9bff", "#b06bff", "#ffd23f", "#ff8a3d"][k % 5]; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.lineTo(0, row ? -20 : 20); c.closePath(); c.fill(); c.strokeStyle = MAP_INK; c.stroke(); c.restore(); }
    }
  } else if (m === "spin") {
    // a candy swirl that turns with the circle
    const gr = c.createRadialGradient(MAP_CX, MAP_CY, 20, MAP_CX, MAP_CY, 640); gr.addColorStop(0, "#ffe3f7"); gr.addColorStop(1, "#7a3cff"); c.fillStyle = gr; c.fillRect(-20, -20, 1000, 680);
    c.save(); c.translate(MAP_CX, MAP_CY); c.rotate(w / 24000 * Math.PI * 2);
    const cols = ["#ff5fa2", "#ffd23f", "#3ee6c1", "#4d9bff", "#b06bff", "#ff8a3d"];
    for (let i = 0; i < 12; i++) { c.fillStyle = cols[i % 6]; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(0, 0); for (let r = 0; r <= 760; r += 40) { const a = i * Math.PI / 6 + r / 260; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } for (let r = 760; r >= 0; r -= 40) { const a = i * Math.PI / 6 + Math.PI / 12 + r / 260; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
    c.globalAlpha = 1;
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 90 + (i * 37) % 360; mapBlob(c, Math.cos(a) * r, Math.sin(a) * r * 0.66, 5, 5, cols[i % 6], MAP_INK, 2); }     // confetti going round
    mapBlob(c, 0, 0, 40, 40, "#fff", MAP_INK, 5); c.fillStyle = "#ff5fa2"; c.beginPath(); c.moveTo(0, 0); for (let r = 0; r <= 36; r += 2) { const a = r / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.lineWidth = 5; c.strokeStyle = "#ff5fa2"; c.stroke();
    c.restore();
  }
  // a new wave or bolt: sounds (once each)
  if (S.wave && S.wave.n !== mapLastWave) { if (mapLastWave) mapSplash(0.5); mapLastWave = S.wave.n; }
  if (S.bolt && S.bolt.n !== mapLastBolt) { if (mapLastBolt || now() - S.bolt.at < 1500) mapThunder(); mapLastBolt = S.bolt.n; }
  if (m === "water" && w > mapSplashAt) { if (mapSplashAt) mapSplash(0.12); mapSplashAt = w + 2500 + Math.random() * 4000; }      // chill little splashes now and then
}
// ---------------------------------------------------------------- on top of the players
function drawMapFg(c, pos, t) {
  const m = S && S.maps && S.map; if (!m) return;
  const w = performance.now(), sec = w / 1000;
  if (m === "lightning") {
    if (!mapRain) { mapRain = []; for (let i = 0; i < 130; i++) mapRain.push([Math.random() * 1000, Math.random() * 680, 10 + Math.random() * 12]); }
    c.strokeStyle = "rgba(200,220,255,.5)"; c.lineWidth = 2; c.lineCap = "round"; c.beginPath();
    mapRain.forEach(d => { const y = (d[1] + w * 0.6 * (d[2] / 14)) % 700 - 30, x = d[0] - (y / 640) * 60; c.moveTo(x, y); c.lineTo(x - 4, y + d[2]); });
    c.stroke();
    const b = S.bolt, since = b ? now() - b.at : 1e9;
    if (b && since < 900) b.ids.forEach(id => {        // a chunky cartoon bolt onto whoever got struck, fading out (no flash)
      const q = pos[id]; if (!q) return;
      const pts = [[q.x + 40, -10]]; for (let k = 1; k <= 6; k++) pts.push([q.x + (k === 6 ? 0 : ((k * 37 + b.n * 13) % 60) - 30), -10 + (q.y - 24) * k / 6]);
      c.save(); c.globalAlpha = Math.max(0, 1 - since / 900); c.lineJoin = "round"; c.lineCap = "round";
      [[MAP_INK, 14], ["#ffd23f", 9], ["#fff7c2", 3]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); });
      c.restore();
    });
    Object.entries(players).forEach(([id, p]) => {      // who's stunned right now: little stars going round their head
      if (!(p.stunUntil > now()) || !pos[id] || p.out) return;
      const q = pos[id];
      for (let k = 0; k < 3; k++) { const a = sec * 3 + k * 2.1; c.font = "16px system-ui"; c.textAlign = "center"; c.fillText("⭐", q.x + Math.cos(a) * 26, q.y - CUBE / 2 - 12 + Math.sin(a) * 6); }
      c.font = "bold 13px Nunito, system-ui"; c.fillStyle = "#ffe066"; c.strokeStyle = MAP_INK; c.lineWidth = 4;
      const txt = `STUNNED ${Math.ceil((p.stunUntil - now()) / 100) / 10}s`; c.strokeText(txt, q.x, q.y - CUBE / 2 - 30); c.fillText(txt, q.x, q.y - CUBE / 2 - 30);
    });
  }
  if (m === "lava") {                                 // heat haze along the bottom
    for (let i = 0; i < 6; i++) { const y = 600 - i * 8; c.strokeStyle = `rgba(255,220,120,${0.12 - i * 0.015})`; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= 960; x += 20) c.lineTo(x, y + Math.sin(x / 40 + sec * 2 + i) * 3); c.stroke(); }
  }
  // the map's name, top left (in a little badge)
  const M = MAPS[m];
  if (M) {
    const txt = `${M.icon} ${M.name}${S.noAb ? " · 🚫 No abilities" : ""}`, y = EVENT_ID ? 36 : 14;
    c.font = "bold 14px Nunito, system-ui"; const tw = c.measureText(txt).width;
    c.fillStyle = "rgba(20,16,40,.6)"; c.beginPath(); c.roundRect ? c.roundRect(8, y - 2, tw + 16, 24, 12) : c.rect(8, y - 2, tw + 16, 24); c.fill();
    c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText(txt, 16, y + 15);
  }
}
// Open World: a pass that hits the mountain goes to the middle, then off to someone else
function mapBallPath(a, b, p) {
  if (!(S && S.map === "open" && ball && ball.rebound)) return null;
  const mx = MAP_CX + 20, my = MAP_CY - 50;          // off the mountain
  return p < 0.5 ? { x: a.x + (mx - a.x) * p * 2, y: a.y + (my - a.y) * p * 2 } : { x: mx + (b.x - mx) * (p - 0.5) * 2, y: my + (b.y - my) * (p - 0.5) * 2 };
}
// the Wheel map: everyone on a wheel, it slows down and lands on the winner
function drawMapWheel(c) {
  const b = ball, ids = b.ids || [], n = Math.max(1, ids.length), k = Math.min(1, Math.max(0, (now() - b.t0) / b.dur));
  c.fillStyle = "rgba(8,6,16,.82)"; c.fillRect(0, 0, 960, 640);
  const cx = 480, cy = 330, r = 170, land = Math.max(0, ids.indexOf(b.pick));
  const final = -Math.PI / 2 - (land + 0.5) * (Math.PI * 2 / n) + Math.PI * 2 * 5, ang = final * (1 - Math.pow(1 - k, 3));
  ids.forEach((id, i) => {
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, ang + i * Math.PI * 2 / n, ang + (i + 1) * Math.PI * 2 / n); c.closePath();
    c.fillStyle = (players[id] && players[id].color) || "#555"; c.fill(); c.strokeStyle = "#111"; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(ang + (i + 0.5) * Math.PI * 2 / n); c.fillStyle = "#111"; c.font = "bold 14px Nunito, system-ui"; c.textAlign = "right";
    c.fillText((id === me.id ? "YOU" : nm(id)).slice(0, 14), r - 12, 5); c.restore();
  });
  c.fillStyle = "#fff"; c.beginPath(); c.arc(cx, cy, 18, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffeb3b"; c.beginPath(); c.moveTo(cx - 14, cy - r - 24); c.lineTo(cx + 14, cy - r - 24); c.lineTo(cx, cy - r + 6); c.fill();
  c.fillStyle = "#fff"; c.font = "bold 22px Nunito, system-ui"; c.textAlign = "center";
  c.fillText("🎡 The Wheel map: whoever it lands on wins!", cx, 80);
  if (k >= 1) c.fillText(b.pick === me.id ? "🏆 It's YOU!" : `🏆 ${nm(b.pick)}!`, cx, cy + r + 50);
}

// ---------------------------------------------------------------- the vote (an overlay on the game, no scrolling)
let voteSeen = "";
function renderVote() {
  const box = $("votePanel"); if (!box) return;
  const b = ball, show = !!(S && S.maps && b && b.state === "vote");
  box.hidden = !show; if (!show) { voteSeen = ""; return; }
  const left = Math.max(0, Math.ceil((b.until - now()) / 1000)), mine = (b.who || {})[me.id];
  const ch = b.change, R = ch && ch.id && RULES[ch.id];
  const change = !ch ? "" : ch.act === "skip" ? `🏆 ${escHtml(ch.by)} kept the rules the same` : `🏆 ${escHtml(ch.by)} ${ch.act === "add" ? "added" : "removed"} ${R ? `${R.icon} <b>${R.name}</b>` : "a rule"}`;
  const key = JSON.stringify([b.seq, b.stage, b.tally, mine, left, b.map]);
  if (key === voteSeen) return; voteSeen = key;
  let body = "";
  if (b.stage === "map") {
    body = `<div class="voteHead"><b>🗳️ Vote for the map</b><span class="voteTime">${left}s</span></div>
      <div class="voteMaps">${(b.opts || []).map(id => { const M = MAPS[id], n = (b.tally || {})[id] || 0; return `<button type="button" class="voteMap${mine === id ? " on" : ""}" data-vmap="${id}"><span class="vmIcon">${M.icon}</span><b>${M.name}</b><small>${M.desc}</small><span class="vmCount">${n} vote${n === 1 ? "" : "s"}</span></button>`; }).join("")}</div>
      <div class="muted small">Most votes wins (a tie: one of them at random). It moves on as soon as everyone has voted.</div>`;
  } else {
    const T = b.tally || {}, v = Math.max(1, T.voters || 1), M = MAPS[b.map] || MAPS.regular, my = Array.isArray(mine) ? mine : [];
    const row = (k, i, label, need) => `<div class="voteCond"><div><b>${label}</b><div class="muted small">${T[k] || 0} of ${v} said yes · needs ${need}%</div></div>
      <div class="row"><button type="button" class="${my[i] === true ? "" : "secondary"}" data-vcond="${k}" data-on="1">Yes</button><button type="button" class="${my[i] === false ? "" : "secondary"}" data-vcond="${k}" data-on="0">No</button></div></div>`;
    body = `<div class="voteHead"><b>🗳️ Rules for this round</b><span class="voteTime">${left}s</span></div>
      <div class="small" style="margin-bottom:6px">Map: <b>${M.icon} ${M.name}</b></div>
      ${row("noab", 0, "🚫 No abilities", Math.round(MAP.NOAB_NEED * 100))}${row("bots", 1, "🤖 Bots fill the empty spots", Math.round(MAP.BOTS_NEED * 100))}
      <div class="muted small">Not voting counts as no. It starts as soon as everyone has voted on both.</div>`;
  }
  box.innerHTML = `<div class="voteBox">${change ? `<div class="voteChange">${change}</div>` : ""}${body}</div>`;
  box.querySelectorAll("[data-vmap]").forEach(x => x.onclick = () => { send({ t: "mapVote", id: x.dataset.vmap }); voteSeen = ""; });
  box.querySelectorAll("[data-vcond]").forEach(x => x.onclick = () => { send({ t: "mapVote", k: x.dataset.vcond, on: x.dataset.on === "1" }); voteSeen = ""; });
}

// ---------------------------------------------------------------- sounds (soft)
function mapSplash(vol) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const len = actx.sampleRate * 0.5, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    f.type = "lowpass"; f.frequency.value = 900; g.gain.value = vol;
    src.buffer = buf; src.connect(f); f.connect(g); g.connect(actx.destination); src.start();
  } catch (e) {}
}
function mapThunder() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const len = actx.sampleRate * 1.2, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    f.type = "lowpass"; f.frequency.value = 220; g.gain.value = 0.6;
    src.buffer = buf; src.connect(f); f.connect(g); g.connect(actx.destination); src.start();
  } catch (e) {}
}
