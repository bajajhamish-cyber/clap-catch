// ======================================================================
//  look.js: the little live game above the login form. Six players in a
//  circle pass the ball around: clap, catch, throw... and every so often
//  someone gets faked out. Only runs while the login screen is showing.
// ======================================================================
(function authDemo() {
  const cv = document.getElementById("authDemo"); if (!cv) return;
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2 + 6, rx = 300, ry = 96;
  const cols = ["#4fc3f7", "#ef5f2a", "#8bbf4a", "#f2c14e", "#c77dff", "#3fb5a3"];
  const P = cols.map((c, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / cols.length; return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, c, out: 0, clap: 0, catch: 0 }; });
  let holder = 0, step = null, n = 0;
  const pick = () => { let t; do t = Math.floor(Math.random() * P.length); while (t === holder || P[t].out); return t; };
  function next(t) {
    n++;
    if (n % 4 === 0) {                                    // a fake: the bar fills, nothing comes... and someone claps anyway
      const v = pick(); step = { kind: "fake", t0: t, dur: 1500, victim: v };
    } else step = { kind: "throw", t0: t, charge: 650, fly: 700, to: pick() };
  }
  function draw(t) {
    if (document.getElementById("authScreen").hidden) { requestAnimationFrame(draw); return; }
    if (!step) next(t);
    g.clearRect(0, 0, W, H);
    g.setLineDash([10, 12]); g.strokeStyle = "#2c3036"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    const s = step, k = t - s.t0;
    let bx = P[holder].x, by = P[holder].y - 34, bar = 0, lift = 0;
    if (s.kind === "throw") {
      if (k < s.charge) bar = k / s.charge;
      else if (k < s.charge + s.fly) {
        const p = (k - s.charge) / s.fly, A = P[holder], B = P[s.to];
        bx = A.x + (B.x - A.x) * p; by = A.y + (B.y - A.y) * p - 34 - Math.sin(p * Math.PI) * 70; lift = 1;
        if (p > 0.55 && !P[s.to].clap) P[s.to].clap = t;
      } else { P[s.to].catch = t; holder = s.to; step = null; }
    } else {
      bar = Math.min(0.7, k / 900);
      if (k > 700 && !P[s.victim].clap) P[s.victim].clap = t;
      if (k > 900 && !P[s.victim].out) P[s.victim].out = t;
      if (k > s.dur) step = null;
    }
    P.forEach((p, i) => {
      if (p.out && t - p.out > 2600) p.out = 0;
      const fade = p.out ? 0.3 : 1, sz = 34, bounce = p.catch && t - p.catch < 220 ? Math.sin((t - p.catch) / 220 * Math.PI) * 6 : 0;
      g.globalAlpha = fade;
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(p.x - sz / 2 + 3, p.y - sz / 2 + 5 - bounce, sz, sz);
      g.fillStyle = p.c; g.fillRect(p.x - sz / 2, p.y - sz / 2 - bounce, sz, sz);
      g.strokeStyle = "#fff"; g.lineWidth = i === holder ? 3 : 0; if (i === holder) g.strokeRect(p.x - sz / 2, p.y - sz / 2 - bounce, sz, sz);
      g.fillStyle = "#14161a"; g.fillRect(p.x - 9, p.y - 7 - bounce, 5, 5); g.fillRect(p.x + 4, p.y - 7 - bounce, 5, 5);
      g.globalAlpha = 1;
      if (p.clap && t - p.clap < 500) { g.font = "24px system-ui"; g.textAlign = "center"; g.fillText("👏", p.x + 30, p.y - 20); }
      else if (p.clap && t - p.clap >= 500 && !p.out) p.clap = 0;
      if (p.out && t - p.out < 1400) { g.font = "bold 20px Barlow, Arial, sans-serif"; g.textAlign = "center"; g.fillStyle = "#ff6b4a"; g.fillText("FAKED! OUT", p.x, p.y + 44); }
      if (p.out && t - p.out >= 1400) p.clap = 0;
    });
    if (bar > 0) {                                      // the throw bar over whoever has the ball
      const A = P[holder]; g.fillStyle = "#2a2d31"; g.fillRect(A.x - 26, A.y + 24, 52, 7); g.fillStyle = "#f2c14e"; g.fillRect(A.x - 26, A.y + 24, 52 * bar, 7);
    }
    g.fillStyle = "#e8e3d6"; g.beginPath(); g.arc(bx, by + (lift ? 0 : 14), 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#d6452b"; g.lineWidth = 2; g.beginPath(); g.arc(bx, by + (lift ? 0 : 14), 9, 0.3, 2.2); g.stroke();
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
