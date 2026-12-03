// ======================================================================
//  maker.js: the Level Maker (unlocked by beating World 4).
//  Making a new level costs points (the server keeps up to 10 per player).
//  Saving one is free: the server checks it and signs its share code
//  (CC4-…), and only signed codes play. Publishing puts it on the list
//  everyone can browse (3 per player, free).
// ======================================================================
let JOIN_EXTRA = "", mkData = null;
let mkDrafts = [], mkDraft = null, mkSaved = "", mkSavedBody = "", mkDrafted = false;
try { mkDraft = localStorage.getItem("cc_draft") || null; } catch (e) {}
const MK_MOD_NAMES = { curve: "Curve balls", ghost: "Ghost balls", bomb: "Bombs", split: "Split balls", glitch: "Glitched balls", fake: "Fake balls" };

let mkCur = "make";
// it's its own tab now: this just switches to it (used by the Story menu and "Back" after playing a level)
function openMaker(tab) {
  if (!PROFILE || !PROFILE.story4Unlocked) return toast("Beat World 4 to unlock the Level Maker", true);
  if (tab) mkCur = tab;
  document.querySelector('[data-tab="maker"]').click();
}
function makerShown() {
  if (!el("mkMods").children.length) {
    el("mkMods").innerHTML = LMAKER.MODS.map(k => `<label>${MK_MOD_NAMES[k]} <b id="mkM_${k}V"></b><input type="range" min="0" max="100" step="10" value="0" data-mod="${k}"></label>`).join("");
    el("makerModal").querySelectorAll("input, select").forEach(i => { if (!["mkPlayCode", "arLoad"].includes(i.id) && !i.closest("#arLines")) i.addEventListener("input", mkUpdate); });
    arInit(); mkDraftInit();
    try { el("mkDimFx").checked = localStorage.getItem("cc_dimfx") === "1"; } catch (e) {}
    el("mkTourBtn").onclick = () => makerTour(0);
    el("mkDimFx").onchange = () => { try { localStorage.setItem("cc_dimfx", el("mkDimFx").checked ? "1" : "0"); } catch (e) {} };
  }
  mkUpdate(); mkTab(mkCur);
  // hasn't watched this version of the tutorial: it starts now (once your levels have loaded, so it can put yours back after)
  if (!mkDrafted) { mkDrafted = true; mkDraftsLoad().then(makerTourFirstTime); } else makerTourFirstTime();
}
// ---------------------------------------------------------------- your levels (paid for, saved on the server)
function mkDraftInit() {
  el("mkNewBtn").onclick = async () => {
    if ((PROFILE.points || 0) < LMAKER.COST) return toast(`Making a level costs ${LMAKER.COST} points (you have ${PROFILE.points || 0})`, true);
    if (!confirm(`Make a new level for ${LMAKER.COST} points? Editing, playing and publishing it are free.`)) return;
    try {
      const r = await api("lvlNew"); setProfile(r.me); mkDrafts = r.drafts;
      AR = arStarter(); arPh = 0; PH = AR.ph[0]; arSel = -1; tlSel = null; mkSelect(r.id, true);
      toast("New level made. Build it, then press Play it or Save.");
      makerTourFirstTime();                     // first level ever: the tutorial shows how everything works
    } catch (e) { toast(e.message, true); }
  };
  el("mkSaveBtn").onclick = () => mkSave().then(ok => ok && toast("Saved"));
  el("mkDraftDel").onclick = async () => {
    const d = mkDrafts.find(x => x.id === mkDraft); if (!d || !confirm(`Delete "${d.name}"? You won't get the ${LMAKER.COST} points back. (Published copies stay on the list.)`)) return;
    try { mkDrafts = (await api("lvlDraftDelete", { id: d.id })).drafts; mkSelect(mkDrafts.length ? mkDrafts[mkDrafts.length - 1].id : null); } catch (e) { toast(e.message, true); }
  };
  el("mkDraftSel").onchange = async () => { if (mkDirty()) await mkSave(); mkSelect(el("mkDraftSel").value); };
}
async function mkDraftsLoad() {
  try { const r = await api("lvlList"); mkData = r; mkDrafts = r.drafts || []; } catch (e) { return; }
  mkSelect(mkDrafts.some(x => x.id === mkDraft) ? mkDraft : mkDrafts.length ? mkDrafts[mkDrafts.length - 1].id : null);
}
// open one of your levels in the editor
function mkSelect(id, fresh) {
  mkDraft = id || null; try { id ? localStorage.setItem("cc_draft", id) : localStorage.removeItem("cc_draft"); } catch (e) {}
  const d = mkDrafts.find(x => x.id === mkDraft);
  el("mkDraftSel").innerHTML = mkDrafts.map(x => `<option value="${esc(x.id)}" ${x.id === mkDraft ? "selected" : ""}>${esc(x.name || "New level")}</option>`).join("") || "<option>No levels yet</option>";
  el("mkDraftSel").disabled = !mkDrafts.length; el("mkDraftDel").hidden = !d; el("mkSaveBtn").hidden = !d;
  el("mkLocked").hidden = !!d; el("mkEditor").hidden = !d;
  el("mkNewBtn").textContent = `New level · ${LMAKER.COST}`;
  mkSaved = d && d.code || ""; mkSavedBody = mkSaved.split(".")[0];
  if (d && d.code && !fresh) {
    const lv = levelFromCode(d.code);
    if (lv && lv.data.v === 2) { arLoadLevel(lv.data); mkSetMode("build"); arShow(); }
    else if (lv) { qkShow(lv.data); mkSetMode("quick"); }
  } else if (d) { mkSetMode("build"); arShow(); }
  mkUpdate();
}
function qkShow(x) {        // a Quick level -> the sliders
  el("mkName").value = x.n || ""; el("mkType").value = x.t; el("mkLanes").value = x.l; el("mkSpeed").value = Math.round(x.s * 100);
  if (x.w) el("mkWaves").value = x.w; if (x.b) el("mkBalls").value = x.b; if (x.k) el("mkNeed").value = x.k; if (x.h) el("mkHp").value = x.h;
  document.querySelectorAll("[data-mod]").forEach(i => { i.value = (x.m && x.m[i.dataset.mod]) || 0; });
  el("mkInv").checked = !!x.inv; el("mkDel").checked = !!x.del;
}
function mkSetMode(m) { mkMode = m; document.querySelectorAll("[data-mkmode]").forEach(x => x.classList.toggle("active", x.dataset.mkmode === m)); el("mkBuild").hidden = m !== "build"; el("mkQuick").hidden = m !== "quick"; }
function mkLocal() { return levelToCode(mkMode === "build" ? AR : mkLevel()); }       // what's on screen (not signed yet)
function mkDirty() { return !!mkDraft && mkLocal().slice(4) !== mkSavedBody.slice(4); }
// save to the server (free): it checks the level and signs the code. Resolves true when saved.
async function mkSave() {
  if (!mkDraft) { toast(`Make a new level first (${LMAKER.COST} points)`, true); return false; }
  if (!mkDirty() && mkSaved) return true;
  try {
    const r = await api("lvlSave", { id: mkDraft, code: mkLocal() });
    mkDrafts = r.drafts; mkSaved = r.code; mkSavedBody = r.code.split(".")[0];
    const sel = el("mkDraftSel").querySelector(`option[value="${mkDraft}"]`), d = mkDrafts.find(x => x.id === mkDraft); if (sel && d) sel.textContent = d.name;
    mkUpdate(); return true;
  } catch (e) { toast(e.message, true); return false; }
}
function mkShowCode() {
  const dirty = mkDirty();
  el("mkCode").value = dirty || !mkSaved ? "Save (free) to get the share code" : mkSaved;
  el("mkSaveState").textContent = !mkDraft ? "" : dirty || !mkSaved ? "Unsaved changes" : "Saved";
}
document.querySelectorAll("[data-mk]").forEach(b => b.onclick = () => mkTab(b.dataset.mk));
function mkTab(name) {
  mkCur = name;
  document.querySelectorAll("[data-mk]").forEach(b => b.classList.toggle("active", b.dataset.mk === name));
  document.querySelectorAll("[data-mkpane]").forEach(p => p.hidden = p.dataset.mkpane !== name);
  if (name !== "make") mkLoad();
}
// the settings on screen -> a level
function mkLevel() {
  const v = id => +el(id).value, m = {};
  document.querySelectorAll("[data-mod]").forEach(i => { if (+i.value) m[i.dataset.mod] = +i.value; });
  return { n: el("mkName").value.trim() || "My level", t: el("mkType").value, l: v("mkLanes"), s: v("mkSpeed") / 100,
    w: v("mkWaves"), b: v("mkBalls"), k: v("mkNeed"), h: v("mkHp"), m, inv: el("mkInv").checked ? 1 : 0, del: el("mkDel").checked ? 1 : 0 };
}
function mkUpdate() {
  if (mkMode === "build") { arDraw(); mkShowCode(); return; }
  const t = el("mkType").value;
  el("makerModal").querySelectorAll("[data-for]").forEach(x => x.hidden = !x.dataset.for.split(" ").includes(t));
  el("mkWaves").max = t === "boss" ? 40 : 20; el("mkWaves").min = t === "boss" ? 10 : 3;
  const sp = +el("mkSpeed").value;
  el("mkLanesV").textContent = el("mkLanes").value; el("mkWavesV").textContent = el("mkWaves").value; el("mkBallsV").textContent = el("mkBalls").value;
  el("mkNeedV").textContent = el("mkNeed").value; el("mkHpV").textContent = el("mkHp").value;
  el("mkSpeedV").textContent = sp === 100 ? "normal" : sp < 100 ? `${100 - sp}% faster` : `${sp - 100}% slower`;
  document.querySelectorAll("[data-mod]").forEach(i => { el("mkM_" + i.dataset.mod + "V").textContent = i.value + "%"; });
  mkShowCode();
}
// every made level starts with the flashing lights warning (with the "Dim flashes" setting right there)
function epiWarn() {
  return new Promise(res => {
    const m = el("epiModal"); let dim = false; try { dim = localStorage.getItem("cc_dimfx") === "1"; } catch (e) {}
    el("epiDim").checked = dim; m.style.display = "flex";
    el("epiDim").onchange = () => { try { localStorage.setItem("cc_dimfx", el("epiDim").checked ? "1" : "0"); } catch (e) {} };
    el("epiGo").onclick = () => { m.style.display = "none"; res(true); };
    el("epiBack").onclick = () => { m.style.display = "none"; res(false); };
  });
}
async function playLevelCode(code, id) {
  if (!levelFromCode(code)) return toast("That isn't a level code", true);
  if (!(await epiWarn())) return;
  JOIN_EXTRA = "&lvl=" + encodeURIComponent(code) + (id ? "&lvlid=" + id : "");
  enterRoom(async () => "CUSTOM" + Math.random().toString(36).slice(2, 10).toUpperCase()).finally(() => { JOIN_EXTRA = ""; });
}
el("mkPlay").onclick = async () => { if (await mkSave()) playLevelCode(mkSaved); };
el("mkCopy").onclick = async () => { if (!(await mkSave())) return; try { await navigator.clipboard.writeText(mkSaved); toast("Level code copied: send it to a friend!"); } catch (e) { el("mkCode").select(); toast("Select the code and copy it"); } };
el("mkPasteBtn").onclick = async () => { try { el("mkPlayCode").value = (await navigator.clipboard.readText()).trim(); } catch (e) { el("mkPlayCode").focus(); toast("Press Ctrl+V to paste the code"); } };
el("mkPlayCodeBtn").onclick = () => playLevelCode(el("mkPlayCode").value.trim());
el("mkPublish").onclick = async () => {
  if (!(await mkSave())) return;
  try { const r = await api("lvlPublish", { code: mkSaved }); toast("Published! It shows on the list within 10 minutes."); if (mkData) mkData.mine = r.mine; mkTab("mine"); }
  catch (e) { toast(e.message, true); }
};

async function mkLoad() {
  try { mkData = await api("lvlList"); } catch (e) { toast(e.message, true); return; }
  const liked = new Set(mkData.liked || []), admin = PROFILE && PROFILE.isAdmin, picker = admin && (PROFILE.isOwner || (PROFILE.picksMax || 0) > 0);
  const row = (x, mine) => `<div class="mkRow"><span class="mkName"><b>${esc(x.name)}</b> <span class="muted small">${mine ? "" : `by ${esc(x.by)} · `}${x.type || ""}${mine ? "" : ` · ${x.likes} like${x.likes === 1 ? "" : "s"} · ${x.plays} play${x.plays === 1 ? "" : "s"}`}</span></span>
    <button type="button" data-mkplay="${esc(x.id)}">Play</button>
    ${mine ? "" : `<button type="button" class="secondary" data-mklike="${esc(x.id)}" ${liked.has(x.id) || x.by === PROFILE.username ? "disabled" : ""}>${liked.has(x.id) ? "♥ Liked" : "♥ Like"}</button>`}
    <button type="button" class="secondary" data-mkcopy="${esc(x.id)}">Copy code</button>
    ${mine || admin ? `<button type="button" class="secondary" data-mkdel="${esc(x.id)}">Delete</button>` : ""}</div>`;
  const all = {}; [...(mkData.mine || []), ...(mkData.top || []), ...(mkData.newest || [])].forEach(x => all[x.id] = Object.assign({}, all[x.id], x));
  const P = Object.assign({ owner: [], helper: [], others: {} }, mkData.picks || {}), role = PROFILE.isOwner ? "owner" : PROFILE.adminRole === "helper" ? "helper" : "other";
  const mySide = !picker ? [] : role === "other" ? (P.others[PROFILE.uid] || []) : P[role], picked = new Set(mySide.map(x => x.id));
  const myMax = PROFILE.isOwner ? LMAKER.PICKS.owner : PROFILE.picksMax || 0;
  const pickBtn = x => picker ? `<button type="button" class="secondary" data-mkpick="${esc(x.id)}" data-on="${picked.has(x.id) ? 0 : 1}">${picked.has(x.id) ? "Unpick" : "⭐ Pick"}</button>` : "";
  const picks = [...P.owner.map(x => Object.assign({}, x, { who: "bajajhamish" })), ...P.helper.map(x => Object.assign({}, x, { who: "kythor" })), ...Object.values(P.others).flat().map(x => Object.assign({ who: "an admin" }, x))];
  picks.forEach(x => all[x.id] = Object.assign({ likes: 0, plays: 0 }, x, all[x.id]));
  el("mkPicks").innerHTML = picks.map(x => row(all[x.id]).replace('<span class="muted small">', `<span class="muted small">${esc(x.who)}'s pick · `).replace("</div>", pickBtn(x) + "</div>")).join("") || "<div class='muted small'>Nothing picked yet.</div>";
  if (picker) el("mkPicks").insertAdjacentHTML("beforeend", `<div class="muted small">You have ${mySide.length}/${myMax} picks. Use ⭐ Pick on any level below.</div>`);
  const withPick = x => row(x).replace(/<\/div>$/, pickBtn(x) + "</div>");
  el("mkTop").innerHTML = (mkData.top || []).map(withPick).join("") || "<div class='muted small'>No levels yet. Be the first!</div>";
  el("mkNew").innerHTML = (mkData.newest || []).map(withPick).join("") || "<div class='muted small'>No levels yet.</div>";
  el("mkMine").innerHTML = (mkData.mine || []).map(x => row(Object.assign({ type: "" }, all[x.id] || x), true)).join("") + `<div class="muted small">${(mkData.mine || []).length} of ${mkData.slots} published. Make one in the Make tab.</div>`;
  el("mkSlots").textContent = `${(mkData.mine || []).length}/${mkData.slots} published`;
  // the list only has names: the level itself is fetched when you press Play or Copy (keeps the list small)
  const code = async id => { if (all[id] && all[id].code) return all[id].code; try { const r = await api("lvlGet", { id }); all[id] = Object.assign({}, all[id], { code: r.code }); return r.code; } catch (e) { toast(e.message, true); return null; } };
  document.querySelectorAll("[data-mkplay]").forEach(b => b.onclick = async () => { const c = await code(b.dataset.mkplay); if (c) playLevelCode(c, b.dataset.mkplay); });
  document.querySelectorAll("[data-mkcopy]").forEach(b => b.onclick = async () => { const c = await code(b.dataset.mkcopy); if (!c) return; try { await navigator.clipboard.writeText(c); toast("Code copied"); } catch (e) { el("mkPlayCode").value = c; } });
  document.querySelectorAll("[data-mklike]").forEach(b => b.onclick = async () => { try { await api("lvlLike", { id: b.dataset.mklike }); document.querySelectorAll(`[data-mklike="${b.dataset.mklike}"]`).forEach(x => { x.textContent = "♥ Liked"; x.disabled = true; }); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll("[data-mkpick]").forEach(b => b.onclick = async () => { try { await api("lvlPick", { id: b.dataset.mkpick, on: b.dataset.on === "1" }); mkLoad(); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll("[data-mkdel]").forEach(b => b.onclick = async () => { if (!confirm("Delete this level?")) return; try { await api("lvlDelete", { id: b.dataset.mkdel }); toast("Deleted"); mkLoad(); } catch (e) { toast(e.message, true); } });
}

// ======================================================================
//  Build your own: dots you stand on, W/S arrows between them, enemies
//  anywhere (not on your dots), shapes, and a timeline. Pick a tool, click
//  the board. The Select tool picks things (and drags them); what you
//  picked shows its settings in the panel on the right.
// ======================================================================
let mkMode = "build", arTool = "select", arSel = -1, arHot = -1, arPh = 0;
let arPick = null;            // what's selected: { kind: "level" | "dot" | "enemy" | "shape", i }
let arEnTab = "set";           // the enemy panel's tab: set | balls | aim | walk
let arMode = null;             // clicking the board adds: "walk" stops, "aim" pattern dots, "shpath" shape stops
let arDrag = null;
let AR = arStarter(), PH = AR.ph[0];          // AR: the whole level, PH: the phase being edited
function arStarter() {
  return { v: 2, n: "", k: 5, l: 3, sp: 1, i: "",
    ph: [{ d: 60, tr: "none", p: [[6, 6], [6, 15], [6, 24], [15, 15]], a: [1, 2, 3, 0], st: 1,
      e: [{ n: "Bob", x: 38, y: 9, m: [[38, 21]], ms: 3, r: 1800, wh: 40, a: "you", pt: [] }] }],
    say: [[1, 1, "Catch this!"]], fx: [] };
}
// open a level in the editor (any format: it's cleaned into phases first)
function arLoadLevel(data) { AR = JSON.parse(JSON.stringify(arenaClean(data))); AR.sh = AR.sh || []; AR.shx = AR.shx || []; arPh = 0; PH = AR.ph[0]; arSel = PH.e.length ? 0 : -1; arPick = null; arMode = null; tlSel = null; }
function arUsePhase(i) { arPh = Math.max(0, Math.min(AR.ph.length - 1, i)); PH = AR.ph[arPh]; arSel = -1; arHot = -1; if (arPick && arPick.kind !== "shape" && arPick.kind !== "level") arPick = null; arSetMode(null); arPanel(); }
const AR_HELP = {
  select: "Click a dot, enemy or shape to change it (drag to move it). Right-click an enemy for its menu. Delete key removes what's selected.",
  dot: "Click to add a dot the player can stand on (up to 16). Each new dot gets an arrow from the last one.",
  arrow: "Click a dot, then the dot W should take you to. S goes back the same way. Click a dot twice to remove its arrow.",
  enemy: "Click empty space to add an enemy (up to 6). Enemies can't stand on your dots.",
  shape: "Click to add a shape (up to 12). Pick triangle, square or circle, its colour and how it moves in the panel.",
  erase: "Click a dot, enemy, shape or stop to remove it." };
const BALL_COL = { n: "#ffffff", d: "#e53935", t: "#ff9800", g: "#b39ddb", x: "#80cbc4" };
const BALL_TIP = { n: "White: clap, then catch it", d: "Red: get off that dot", t: "Trick: looks like it's going to another dot, then turns to the real one",
  g: "Ghost: red, but vanishes in the middle of its flight", x: "Decoy: small and see-through. It can't hurt you" };
function arInit() {
  document.querySelectorAll("[data-mkmode]").forEach(b => b.onclick = () => { mkMode = b.dataset.mkmode; document.querySelectorAll("[data-mkmode]").forEach(x => x.classList.toggle("active", x === b)); el("mkBuild").hidden = mkMode !== "build"; el("mkQuick").hidden = mkMode !== "quick"; mkUpdate(); });
  document.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => arUseTool(b.dataset.tool));
  el("arHelp").textContent = AR_HELP.select;
  el("arLevelBtn").onclick = () => { arPick = { kind: "level" }; arSel = -1; arMenuHide(); arPanel(); arDraw(); };
  el("arShowPaths").onchange = () => arDraw();
  el("arModeDone").onclick = () => arSetMode(null);
  el("arClear").onclick = () => { if (!confirm(`Clear phase ${arPh + 1}? (Shapes stay: they're in every phase.)`)) return; Object.assign(PH, { p: [], a: [], st: 0, e: [] }); delete PH.g; arSel = -1; arPick = null; arPanel(); mkUpdate(); };
  tlInit();
  const cv = el("arCanvas");
  cv.addEventListener("pointerdown", arDown); cv.addEventListener("pointermove", arMoveDrag); cv.addEventListener("pointerup", arUp); cv.addEventListener("pointercancel", arUp);
  cv.addEventListener("contextmenu", ev => { ev.preventDefault(); const g = arGrid(ev), ei = arEnemyAt(g); if (ei >= 0) { arPickEnemy(ei); arMenuShow(ev, ei); } });
  document.addEventListener("keydown", arKeys);
  arShow();
}
function arUseTool(t) {
  arTool = t; arHot = -1; arSetMode(null); arMenuHide();
  document.querySelectorAll("[data-tool]").forEach(x => x.classList.toggle("active", x.dataset.tool === t));
  el("arHelp").textContent = AR_HELP[t]; arDraw();
}
// keyboard: V D A E H X tools, Delete removes the selected thing, Esc closes menus
function arKeys(ev) {
  if (el("tab-maker").hidden || mkMode !== "build" || el("mkBuild").hidden) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  const k = ev.key.toLowerCase(), T = { v: "select", d: "dot", a: "arrow", e: "enemy", h: "shape", x: "erase" };
  if (ev.key === "Escape") { arMenuHide(); arSetMode(null); return; }
  if ((ev.key === "Delete" || ev.key === "Backspace") && arPick && arPick.kind !== "level") { ev.preventDefault(); arRemove(arPick); return; }
  if (T[k] && !ev.ctrlKey && !ev.metaKey && !ev.altKey) arUseTool(T[k]);
}
// level -> the screen
function arShow() {
  if (!AR.ph) arLoadLevel(AR);
  AR.sh = AR.sh || []; AR.shx = AR.shx || [];
  PH = AR.ph[Math.min(arPh, AR.ph.length - 1)];
  arPanel(); mkUpdate();
}
function arRead() {}                     // (the panel writes straight into the level now)
function arEnemyShow() { arPanel(); }
// ---------------------------------------------------------------- picking things
function arPickEnemy(i) { arSel = i; arPick = { kind: "enemy", i }; arPanel(); arDraw(); }
function arPickDot(i) { arSel = -1; arPick = { kind: "dot", i }; arPanel(); arDraw(); }
function arPickShape(i) { arSel = -1; arPick = { kind: "shape", i }; arPanel(); arDraw(); }
function arSetMode(m) {
  arMode = m;
  const e = PH.e[arSel], sh = arPick && arPick.kind === "shape" ? AR.sh[arPick.i] : null;
  el("arMode").hidden = !m;
  if (m === "walk") el("arModeText").innerHTML = `Click the board to add walk stops for <b>${esc(e ? e.n : "")}</b> (${e ? e.m.length : 0}/${ARENA.WPTS}). It walks there and back.`;
  if (m === "aim") el("arModeText").innerHTML = `Click dots in the order <b>${esc(e ? e.n : "")}</b> shoots at them (${e ? (e.pt || []).length : 0}/${ARENA.PAT}). It repeats.`;
  if (m === "shpath") el("arModeText").innerHTML = `Click the board to add stops for the shape (${sh ? (sh.m || []).length : 0}/${ARENA.SH_LEGS}). Set how long each move takes in the panel.`;
  arDraw();
}
// ---------------------------------------------------------------- the right-click menu for enemies
function arMenuShow(ev, i) {
  const m = el("arMenu"), wrap = el("arCanvas").parentElement.getBoundingClientRect(), e = PH.e[i];
  m.innerHTML = `<div class="arMenuHead" style="color:${AR_COLS[i % AR_COLS.length]}">${esc(e.n)}</div>
    <button type="button" data-arm="balls">● Ball types</button><button type="button" data-arm="aim">◎ Shoot pattern</button>
    <button type="button" data-arm="walk">⋯ Walk pattern</button><button type="button" data-arm="set">⚙ Settings</button>
    <button type="button" data-arm="del" class="arMenuDel">✕ Delete</button>`;
  m.hidden = false;
  const x = Math.min(wrap.width - 170, ev.clientX - wrap.left + 6), y = Math.min(wrap.height - 190, ev.clientY - wrap.top + 6);
  m.style.left = Math.max(0, x) + "px"; m.style.top = Math.max(0, y) + "px";
  m.querySelectorAll("[data-arm]").forEach(b => b.onclick = () => {
    const a = b.dataset.arm; arMenuHide();
    if (a === "del") return arRemove({ kind: "enemy", i });
    arEnTab = a; arPickEnemy(i);
    if (a === "walk") arSetMode("walk");
    if (a === "aim") { if (e.a !== "pat") { e.a = "pat"; e.pt = e.pt || []; } arPanel(); arSetMode("aim"); }
  });
}
function arMenuHide() { const m = el("arMenu"); if (m) m.hidden = true; }
// ---------------------------------------------------------------- the panel on the right
function arPanel() {
  const box = el("arPanel"); if (!box) return;
  const P = arPick;
  if (P && P.kind === "enemy" && !PH.e[P.i]) arPick = null;
  if (P && P.kind === "dot" && !PH.p[P.i]) arPick = null;
  if (P && P.kind === "shape" && !AR.sh[P.i]) arPick = null;
  if (!arPick) {
    box.innerHTML = `<div class="arPanHead">Nothing selected</div>
      <div class="muted small">Pick <b>⬚ Select</b> and click a dot, an enemy or a shape to change it. <b>⚙ Level settings</b> has the name, how to win and the lives.</div>
      <div class="arStats small">Phase ${arPh + 1}: ${PH.p.length}/${ARENA.DOTS} dots · ${PH.e.length}/${ARENA.ENEMIES} enemies · ${AR.sh.length}/${ARENA.SHAPES} shapes</div>
      <button type="button" class="secondary" id="arPanLevel">⚙ Level settings</button>`;
    el("arPanLevel").onclick = () => el("arLevelBtn").click();
    return;
  }
  ({ level: arPanLevel, dot: arPanDot, enemy: arPanEnemy, shape: arPanShape })[arPick.kind](box);
}
const arRange = (id, label, min, max, step, val, show) => `<label class="arRow"><span>${label} <b id="${id}V">${show}</b></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const arCheck = (id, label, on, tip) => `<label class="arChk" ${tip ? `title="${esc(tip)}"` : ""}><input type="checkbox" id="${id}" ${on ? "checked" : ""}> ${label}</label>`;
function arChanged() { mkUpdate(); }
function arPanLevel(box) {
  const win = AR.wm === "r" ? "reach" : AR.k ? "catch" : "survive", hasGoal = AR.ph.some(q => q.g != null);
  box.innerHTML = `<div class="arPanHead">⚙ Level settings</div>
    <label class="arRow"><span>Name</span><input id="arName" maxlength="24" placeholder="My level" value="${escHtml(AR.n || "")}"></label>
    <label class="arRow"><span>To win</span><select id="arWin"><option value="catch">Catch white balls</option><option value="survive">Survive to the end</option><option value="reach">Reach the goal dot</option></select></label>
    <div id="arWinMore"></div>
    ${arRange("arL", "Lives", 1, 5, 1, AR.l, AR.l)}
    ${arRange("arSp", "Ball speed", 60, 160, 10, Math.round(AR.sp * 100), "×" + AR.sp.toFixed(1))}
    <label class="arRow"><span>Intro line</span><input id="arIntro" maxlength="60" placeholder="Welcome to my level!" value="${escHtml(AR.i || "")}"></label>
    <label class="arRow"><span>Moving</span><select id="arMv"><option value="">W / S along the arrows</option><option value="h">W A S D: hop to the nearest dot that way</option></select></label>
    ${AR.mv === "h" ? `<div class="muted small">Hop levels don't use arrows: W goes to the nearest dot above you, D to the nearest one on the right, and so on. Shapes that block walking still block hops.</div>` : ""}
    ${arCheck("arEp", "Players can see where enemies walk", AR.ep)}
    <label class="arRow"><span>Background (phase ${arPh + 1})</span><span class="row"><input id="arBg" type="color" value="${PH.bg || ARENA.BG}"><button type="button" class="ghost small" id="arBgReset">Default</button></span></label>
    <details class="arMore"><summary>Remix another level</summary>
      <div class="row"><input id="arLoad" placeholder="Paste a level code (CC4-…)"><button type="button" class="secondary" id="arLoadBtn">Copy into this level</button></div></details>`;
  el("arWin").value = win;
  const more = () => {
    const w = el("arWin").value;
    el("arWinMore").innerHTML = w === "catch" ? arRange("arK", "White balls to catch before the end", 1, 30, 1, AR.k || 5, AR.k || 5)
      : w === "reach" ? `<div class="muted small">Select a dot and press <b>Make it the goal</b>. Standing on it wins. ${hasGoal ? "✅ You have a goal dot." : "⚠️ No goal dot yet."}</div>`
      : `<div class="muted small">Still standing when the timeline ends (${tlEnd()}s) wins.</div>`;
    if (el("arK")) el("arK").oninput = () => { AR.k = +el("arK").value; el("arKV").textContent = AR.k; arChanged(); };
  };
  more();
  el("arName").oninput = () => { AR.n = el("arName").value.trim(); arChanged(); };
  el("arWin").onchange = () => { const w = el("arWin").value; AR.wm = w === "reach" ? "r" : undefined; if (w === "catch") AR.k = AR.k || 5; else AR.k = 0; if (w !== "reach") delete AR.wm; more(); arChanged(); };
  el("arL").oninput = () => { AR.l = +el("arL").value; el("arLV").textContent = AR.l; arChanged(); };
  el("arSp").oninput = () => { AR.sp = +el("arSp").value / 100; el("arSpV").textContent = "×" + AR.sp.toFixed(1); arChanged(); };
  el("arIntro").oninput = () => { AR.i = cleanChat(el("arIntro").value); arChanged(); };
  el("arMv").value = AR.mv === "h" ? "h" : "";
  el("arMv").onchange = () => { if (el("arMv").value === "h") AR.mv = "h"; else delete AR.mv; arPanLevel(box); arChanged(); };
  el("arEp").onchange = () => { if (el("arEp").checked) AR.ep = 1; else delete AR.ep; arChanged(); };
  el("arBg").oninput = () => { PH.bg = el("arBg").value; arChanged(); };
  el("arBgReset").onclick = () => { delete PH.bg; el("arBg").value = ARENA.BG; arChanged(); };
  el("arLoadBtn").onclick = () => {        // copy any level code into the level you have open (then Save it as yours)
    const lv = levelFromCode(el("arLoad").value); if (!lv) return toast("That isn't a level code", true);
    if (lv.data.v === 2) { arLoadLevel(lv.data); mkSetMode("build"); arShow(); } else { qkShow(lv.data); mkSetMode("quick"); mkUpdate(); }
    toast("Loaded into this level. Change it, then Save or Play.");
  };
}
function arPanDot(box) {
  const i = arPick.i, d = PH.p[i], out = PH.a[i], inn = PH.a.indexOf(i), reach = AR.wm === "r" || el("arWin") && el("arWin").value === "reach";
  box.innerHTML = `<div class="arPanHead">● Dot ${i + 1}${i === PH.st ? ` <span class="tag">start</span>` : ""}${PH.g === i ? ` <span class="tag goalTag">goal</span>` : ""}</div>
    <div class="small muted">W goes to ${out >= 0 ? "dot " + (out + 1) : "nowhere (dead end)"} · S goes to ${inn >= 0 ? "dot " + (inn + 1) : "nowhere"}</div>
    <div class="row"><button type="button" class="secondary" id="arDotStart" ${i === PH.st ? "disabled" : ""}>⚑ Start here</button>
      <button type="button" class="secondary" id="arDotGoal" title="For 'Reach the goal dot' levels">${PH.g === i ? "Not the goal" : "★ Make it the goal"}</button></div>
    ${arCheck("arDotBr", "Brittle: breaks a second after you step on it", d[2], "Still on it when it breaks? You lose a life and drop back.")}
    <div id="arDotBrMore">${d[2] ? arRange("arDotBrS", "Comes back after", 1, 30, 1, d[2], d[2] + "s") : ""}</div>
    <button type="button" class="ghost small" id="arDotDel">✕ Delete dot</button>`;
  el("arDotStart").onclick = () => { PH.st = i; arPanel(); arChanged(); };
  el("arDotGoal").onclick = () => {
    if (PH.g === i) delete PH.g; else { PH.g = i; if (AR.wm !== "r") { AR.wm = "r"; AR.k = 0; toast("This level is now 'Reach the goal dot' (change it in Level settings)"); } }
    arPanel(); arChanged();
  };
  el("arDotBr").onchange = () => { if (el("arDotBr").checked) d[2] = 5; else d.length = 2; arPanel(); arChanged(); };
  if (el("arDotBrS")) el("arDotBrS").oninput = () => { d[2] = +el("arDotBrS").value; el("arDotBrSV").textContent = d[2] + "s"; arChanged(); };
  el("arDotDel").onclick = () => arRemove({ kind: "dot", i });
}
function arPanEnemy(box) {
  const i = arPick.i, e = PH.e[i], col = AR_COLS[i % AR_COLS.length];
  const tabs = [["set", "⚙ Settings"], ["balls", "● Balls"], ["aim", "◎ Aim"], ["walk", "⋯ Walk"]];
  let body = "";
  if (arEnTab === "set") body = `<label class="arRow"><span>Name</span><input id="arEnName" maxlength="16" value="${escHtml(e.n)}"></label>
    ${arRange("arEnR", "Shoots every", 500, 6000, 100, e.r, (e.r / 1000).toFixed(1) + "s")}
    ${arCheck("arEnTtOn", "Set how long its balls take to land", !!e.tt)}
    <div id="arEnTtMore">${e.tt ? arRange("arEnTt", "Ball travel time", 400, 4000, 100, e.tt, (e.tt / 1000).toFixed(1) + "s") : `<div class="muted small">Off: the further it throws, the longer the ball takes.</div>`}</div>
    ${e.bt ? `<div class="muted small">Its balls follow the order on the ● Balls tab.</div>` : arRange("arEnWh", "White balls", 0, 100, 10, e.wh, e.wh + "%")}`;
  if (arEnTab === "balls") body = `<div class="muted small">The balls it throws, in this order, over and over. Empty = random (White balls % in Settings).</div>
    <div class="arChips">${(e.bt || "").split("").filter(Boolean).map((b, k) => `<button type="button" class="arChip" data-btdel="${k}" title="${BALL_TIP[b]} (click to remove)"><i style="background:${BALL_COL[b]}"></i>${ARENA.BALLS[b]}</button>`).join("") || `<span class="muted small">Random</span>`}</div>
    <div class="arAdd">${Object.keys(ARENA.BALLS).map(b => `<button type="button" class="secondary small" data-btadd="${b}" title="${BALL_TIP[b]}"><i style="background:${BALL_COL[b]}"></i>+ ${ARENA.BALLS[b]}</button>`).join("")}</div>
    ${e.bt ? `<button type="button" class="ghost small" id="arBtClear">Clear (back to random)</button>` : ""}`;
  if (arEnTab === "aim") body = `<label class="arRow"><span>Shoots at</span><select id="arEnA"><option value="you">You (wherever you are)</option><option value="rand">Random dots</option><option value="pat">A set pattern</option></select></label>
    ${e.a === "pat" ? `<div class="arChips">${(e.pt || []).map((d, k) => `<button type="button" class="arChip" data-ptdel="${k}" title="Click to remove">◎${k + 1} → dot ${d + 1}</button>`).join("") || `<span class="muted small">No dots yet</span>`}</div>
      <div class="row"><button type="button" class="secondary small" id="arAimPick">${arMode === "aim" ? "Picking dots…" : "Pick dots on the board"}</button>${(e.pt || []).length ? `<button type="button" class="ghost small" id="arAimClear">Clear</button>` : ""}</div>` : ""}`;
  if (arEnTab === "walk") body = `${arRange("arEnMs", "Walk speed", 0, 8, 0.5, e.ms, e.ms ? e.ms + " squares/s" : "stands still")}
    <div class="arChips">${e.m.map((q, k) => `<button type="button" class="arChip" data-wdel="${k}" title="Click to remove">Stop ${k + 1}</button>`).join("") || `<span class="muted small">No stops: it stays put</span>`}</div>
    <div class="row"><button type="button" class="secondary small" id="arWalkPick">${arMode === "walk" ? "Adding stops…" : "Add stops on the board"}</button>${e.m.length ? `<button type="button" class="ghost small" id="arWalkClear">Clear</button>` : ""}</div>
    <div class="muted small">It walks from where it stands through the stops, then back. It can't walk over your dots, and shapes that block walking make it wait.</div>`;
  box.innerHTML = `<div class="arPanHead" style="color:${col}">■ ${esc(e.n)} <button type="button" class="ghost small" id="arEnDel" title="Delete this enemy">✕</button></div>
    <div class="arTabs">${tabs.map(([k, n]) => `<button type="button" data-entab="${k}" class="${arEnTab === k ? "active" : ""}">${n}</button>`).join("")}</div>${body}`;
  box.querySelectorAll("[data-entab]").forEach(b => b.onclick = () => { arEnTab = b.dataset.entab; if (arMode === "walk" || arMode === "aim") arSetMode(null); arPanel(); });
  el("arEnDel").onclick = () => arRemove({ kind: "enemy", i });
  const on = (id, f) => { const x = el(id); if (x) x.oninput = x.onchange = f; };
  on("arEnName", () => { e.n = cleanChat(el("arEnName").value).slice(0, 16) || `Enemy ${i + 1}`; arChanged(); });
  on("arEnR", () => { e.r = +el("arEnR").value; el("arEnRV").textContent = (e.r / 1000).toFixed(1) + "s"; arChanged(); });
  on("arEnTtOn", () => { if (el("arEnTtOn").checked) e.tt = 1200; else delete e.tt; arPanel(); arChanged(); });
  on("arEnTt", () => { e.tt = +el("arEnTt").value; el("arEnTtV").textContent = (e.tt / 1000).toFixed(1) + "s"; arChanged(); });
  on("arEnWh", () => { e.wh = +el("arEnWh").value; el("arEnWhV").textContent = e.wh + "%"; arChanged(); });
  on("arEnMs", () => { e.ms = +el("arEnMs").value; el("arEnMsV").textContent = e.ms ? e.ms + " squares/s" : "stands still"; arChanged(); });
  if (el("arEnA")) { el("arEnA").value = e.a; el("arEnA").onchange = () => { e.a = el("arEnA").value; if (e.a === "pat") { e.pt = e.pt || []; arPanel(); arSetMode("aim"); } else { arSetMode(null); arPanel(); } arChanged(); }; }
  box.querySelectorAll("[data-btadd]").forEach(b => b.onclick = () => { if ((e.bt || "").length >= ARENA.BT_MAX) return toast(`${ARENA.BT_MAX} at most`, true); e.bt = (e.bt || "") + b.dataset.btadd; arPanel(); arChanged(); });
  box.querySelectorAll("[data-btdel]").forEach(b => b.onclick = () => { const k = +b.dataset.btdel; e.bt = e.bt.slice(0, k) + e.bt.slice(k + 1); if (!e.bt) delete e.bt; arPanel(); arChanged(); });
  if (el("arBtClear")) el("arBtClear").onclick = () => { delete e.bt; arPanel(); arChanged(); };
  box.querySelectorAll("[data-ptdel]").forEach(b => b.onclick = () => { e.pt.splice(+b.dataset.ptdel, 1); arPanel(); arChanged(); });
  if (el("arAimPick")) el("arAimPick").onclick = () => { arSetMode(arMode === "aim" ? null : "aim"); arPanel(); };
  if (el("arAimClear")) el("arAimClear").onclick = () => { e.pt = []; arSetMode("aim"); arPanel(); arChanged(); };
  box.querySelectorAll("[data-wdel]").forEach(b => b.onclick = () => { e.m.splice(+b.dataset.wdel, 1); arPanel(); arChanged(); });
  if (el("arWalkPick")) el("arWalkPick").onclick = () => { arSetMode(arMode === "walk" ? null : "walk"); arPanel(); };
  if (el("arWalkClear")) el("arWalkClear").onclick = () => { e.m = []; arPanel(); arChanged(); };
}
function arPanShape(box) {
  const i = arPick.i, q = AR.sh[i], legs = q.m || [], turns = q.r || [];
  box.innerHTML = `<div class="arPanHead">▲ Shape ${i + 1} <button type="button" class="ghost small" id="arShDel" title="Delete this shape">✕</button></div>
    <div class="arTabs">${Object.entries(ARENA.SH_KINDS).map(([k, n]) => `<button type="button" data-shk="${k}" class="${q.k === k ? "active" : ""}">${k === "t" ? "▲" : k === "s" ? "■" : "●"} ${n}</button>`).join("")}</div>
    <div class="row"><label class="arRow" style="flex:1"><span>Colour</span><input id="arShC" type="color" value="${q.c}"></label>${arRange("arShZ", "Size", 1, 16, 0.5, q.z, q.z)}</div>
    ${arRange("arShO", "Solid", 0, 100, 5, q.o, q.o + "%")}
    <div class="arChecks">${arCheck("arShOl", "Outline", !!q.ol)}${q.ol ? `<label class="arRow"><span>Outline colour</span><input id="arShOlC" type="color" value="${q.ol}"></label>` : ""}</div>
    ${arRange("arShA", "Start angle", -180, 180, 5, q.a || 0, (q.a || 0) + "°")}
    <label class="arRow"><span>Shows in</span><select id="arShPi">${AR.ph.map((p, k) => `<option value="${k}" ${q.pi === k ? "selected" : ""}>Phase ${k + 1} only</option>`).join("")}<option value="all" ${q.pi == null ? "selected" : ""}>Every phase</option></select></label>
    <div class="arChecks">${arCheck("arShIv", "Starts invisible", q.iv, "Show it later with the Shapes row of the timeline")}${arCheck("arShBb", "Blocks balls", q.bb)}${arCheck("arShBp", "Blocks walking", q.bp, "You and enemies can't go through it")}</div>
    <div class="arSub">Moves <span class="muted small">(each stop: how long it takes to get there)</span></div>
    <div class="arList">${legs.map((w, k) => `<div class="row"><span class="small">Stop ${k + 1}</span><input type="number" min="0.2" max="30" step="0.1" value="${w[2]}" data-leg="${k}" class="arNum"> s<button type="button" class="ghost small" data-legdel="${k}">✕</button></div>`).join("") || `<span class="muted small">It stays still.</span>`}</div>
    <div class="row"><button type="button" class="secondary small" id="arShPath">${arMode === "shpath" ? "Adding stops…" : "Add stops on the board"}</button></div>
    <div class="arSub">Turns <span class="muted small">(degrees, and how long each takes)</span></div>
    <div class="arList">${turns.map((w, k) => `<div class="row"><input type="number" min="-1080" max="1080" step="15" value="${w[0]}" data-turnd="${k}" class="arNum">° in <input type="number" min="0.2" max="30" step="0.1" value="${w[1]}" data-turns="${k}" class="arNum"> s<button type="button" class="ghost small" data-turndel="${k}">✕</button></div>`).join("") || `<span class="muted small">It doesn't turn.</span>`}</div>
    <div class="row"><button type="button" class="secondary small" id="arShTurn">+ Turn</button></div>
    <div class="arChecks">${arCheck("arShLp", "Repeat (moves go there and back, turns keep going round)", q.lp)}</div>
    <div class="muted small">To change its colour, shape, how solid it is, show/hide it, or switch blocking on and off during the level, click the <b>Shapes</b> row of the timeline.</div>`;
  const on = (id, f) => { const x = el(id); if (x) x.oninput = x.onchange = f; };
  box.querySelectorAll("[data-shk]").forEach(b => b.onclick = () => { q.k = b.dataset.shk; arPanel(); arChanged(); });
  on("arShC", () => { q.c = el("arShC").value; arChanged(); });
  on("arShZ", () => { q.z = +el("arShZ").value; el("arShZV").textContent = q.z; arChanged(); });
  on("arShOl", () => { if (el("arShOl").checked) q.ol = "#ffffff"; else delete q.ol; arPanel(); arChanged(); });
  on("arShOlC", () => { q.ol = el("arShOlC").value; arChanged(); });
  on("arShO", () => { q.o = +el("arShO").value; el("arShOV").textContent = q.o + "%"; arChanged(); });
  on("arShA", () => { q.a = +el("arShA").value; el("arShAV").textContent = q.a + "°"; arChanged(); });
  on("arShPi", () => { const v = el("arShPi").value; if (v === "all") delete q.pi; else q.pi = +v; if (q.pi != null && q.pi !== arPh) arUsePhase(q.pi); arChanged(); });
  [["arShIv", "iv"], ["arShBb", "bb"], ["arShBp", "bp"], ["arShLp", "lp"]].forEach(([id, k]) => on(id, () => { if (el(id).checked) q[k] = 1; else delete q[k]; arChanged(); }));
  box.querySelectorAll("[data-leg]").forEach(x => x.onchange = () => { q.m[+x.dataset.leg][2] = Math.max(0.2, Math.min(30, +x.value || 1)); arChanged(); });
  box.querySelectorAll("[data-legdel]").forEach(b => b.onclick = () => { q.m.splice(+b.dataset.legdel, 1); if (!q.m.length) delete q.m; arPanel(); arChanged(); });
  box.querySelectorAll("[data-turnd]").forEach(x => x.onchange = () => { q.r[+x.dataset.turnd][0] = Math.max(-1080, Math.min(1080, Math.round(+x.value || 90))); arChanged(); });
  box.querySelectorAll("[data-turns]").forEach(x => x.onchange = () => { q.r[+x.dataset.turns][1] = Math.max(0.2, Math.min(30, +x.value || 1)); arChanged(); });
  box.querySelectorAll("[data-turndel]").forEach(b => b.onclick = () => { q.r.splice(+b.dataset.turndel, 1); if (!q.r.length) delete q.r; arPanel(); arChanged(); });
  el("arShTurn").onclick = () => { q.r = q.r || []; if (q.r.length >= ARENA.SH_TURNS) return toast(`${ARENA.SH_TURNS} turns at most`, true); q.r.push([90, 1]); arPanel(); arChanged(); };
  el("arShPath").onclick = () => { arSetMode(arMode === "shpath" ? null : "shpath"); arPanel(); };
  el("arShDel").onclick = () => arRemove({ kind: "shape", i });
}
// ---------------------------------------------------------------- the board
function arDraw() {
  const c = el("arCanvas").getContext("2d"), paths = el("arShowPaths") ? el("arShowPaths").checked : true;
  const shSel = arPick && arPick.kind === "shape" ? arPick.i : -1;
  arenaBoard(c, PH, { sel: arSel, paths, labels: true, hot: arHot, level: AR, shapes: "edit", shSel, ph: arPh });
  // the selected dot
  if (arPick && arPick.kind === "dot" && PH.p[arPick.i]) { const [x, y] = arenaPx(PH.p[arPick.i][0], PH.p[arPick.i][1]); c.strokeStyle = "#ffd54f"; c.lineWidth = 3; c.setLineDash([4, 4]); c.beginPath(); c.arc(x, y, 21, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
  // shape paths (dashed), numbered stops
  if (paths || shSel >= 0) AR.sh.forEach((q, i) => {
    if (!q.m || (!paths && i !== shSel)) return;
    const pts = [[q.x, q.y], ...q.m]; c.setLineDash([2, 6]); c.strokeStyle = i === shSel ? "#ffd54f" : "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath();
    pts.forEach((p, k) => { const [x, y] = arenaPx(p[0], p[1]); k ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]);
    q.m.forEach((p, k) => { const [x, y] = arenaPx(p[0], p[1]); c.fillStyle = i === shSel ? "#ffd54f" : "rgba(255,255,255,.5)"; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = "#111"; c.font = "bold 10px system-ui"; c.textAlign = "center"; c.fillText(k + 1, x, y + 3.5); });
  });
  const e = PH.e[arSel];
  if (e && e.a === "pat") (e.pt || []).forEach((d, k) => { const q = PH.p[d]; if (!q) return; const [x, y] = arenaPx(q[0], q[1]); c.fillStyle = AR_COLS[arSel % AR_COLS.length]; c.font = "bold 12px system-ui"; c.textAlign = "left"; c.fillText("◎" + (k + 1), x + 12 + (k % 3) * 18, y + 16); });
  c.font = "bold 14px Nunito, system-ui"; c.textAlign = "left"; c.fillStyle = "#9aa3b5";
  c.fillText(`Phase ${arPh + 1}: ${PH.p.length}/${ARENA.DOTS} dots · ${PH.e.length}/${ARENA.ENEMIES} enemies · ${AR.sh.length}/${ARENA.SHAPES} shapes`, 12, 14);
  el("arPhLabel").textContent = AR.ph.length > 1 ? `· Editing phase ${arPh + 1} of ${AR.ph.length}` : "";
  tlDraw();
}
function arGrid(ev) {
  const r = el("arCanvas").getBoundingClientRect(), px = (ev.clientX - r.left) * 960 / r.width, py = (ev.clientY - r.top) * 640 / r.height;
  return [Math.max(1, Math.min(ARENA.GX - 1, Math.round(px / 20))), Math.max(0, Math.min(ARENA.GY, Math.round((py - 20) / 20)))];
}
const arNear = (a, b, d) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;
function arDotAt(g) { return PH.p.findIndex(d => arNear(d, g, 1.2)); }
function arEnemyAt(g) { return PH.e.findIndex(e => arNear([e.x, e.y], g, 1.5)); }
function arShapeAt(g) { for (let i = AR.sh.length - 1; i >= 0; i--) { const o = arenaShapeAt(AR, i, 0, arPh); if (o.off) continue; o.v = 1; if (arenaInShape(o, g, 0.6)) return i; } return -1; }
function arPathOk(e, k, q) {               // can enemy e's walk go through stop q (as stop number k)?
  const pts = [[e.x, e.y], ...e.m]; pts.splice(k + 1, 0, q);
  return PH.p.every(d => pts.every((p, i) => !i || segDist(d, pts[i - 1], p) >= ARENA.CLEAR));
}
const arDotFree = (g, skip) => !PH.e.some((x, xi) => xi !== skip && [[x.x, x.y], ...x.m].some((p, i, a) => arNear(p, g, ARENA.CLEAR - 0.01) || (i && segDist(g, a[i - 1], p) < ARENA.CLEAR)));
// remove a dot, an enemy or a shape (and everything that pointed at it)
function arRemove(P) {
  if (P.kind === "enemy") { PH.e.splice(P.i, 1); arSel = -1; }
  if (P.kind === "dot") {
    const di = P.i, fix = t => t === di ? -1 : t > di ? t - 1 : t;
    PH.p.splice(di, 1); PH.a.splice(di, 1); PH.a = PH.a.map(fix);
    PH.st = PH.st === di ? 0 : PH.st > di ? PH.st - 1 : PH.st;
    if (PH.g != null) { if (PH.g === di) delete PH.g; else if (PH.g > di) PH.g--; }
    PH.e.forEach(x => { x.pt = (x.pt || []).filter(d => d !== di).map(d => d > di ? d - 1 : d); if (x.a === "pat" && !x.pt.length) x.a = "you"; });
  }
  if (P.kind === "shape") { AR.sh.splice(P.i, 1); AR.shx = AR.shx.filter(v => v[1] !== P.i).map(v => v[1] > P.i ? [v[0], v[1] - 1, v[2], v[3]] : v); if (tlSel && tlSel.kind === "shx") { if (!shxAt(tlSel.t).length) tlSel = null; tlBoxShow(); } }
  arPick = null; arSetMode(null); arMenuHide(); arPanel(); mkUpdate();
}
function arDown(ev) {
  ev.preventDefault(); arMenuHide();
  if (ev.button === 2) return;                                    // right-click: the menu (contextmenu)
  const g = arGrid(ev), di = arDotAt(g), ei = arEnemyAt(g), e = PH.e[arSel];
  const say = m => toast(m, true);
  // adding stops / pattern dots, whatever tool is picked
  if (arMode === "walk" && e) {
    if (e.m.length >= ARENA.WPTS) return say(`${ARENA.WPTS} walk stops at most`);
    if (!arPathOk(e, e.m.length, g)) return say("Enemies can't walk over your dots. Pick another spot.");
    e.m.push(g); if (!e.ms) e.ms = 3; arSetMode("walk"); arPanel(); return mkUpdate();
  }
  if (arMode === "aim" && e) {
    if (di < 0) return say("Click one of your dots");
    e.pt = (e.pt || []).concat(di).slice(-ARENA.PAT); e.a = "pat"; arSetMode("aim"); arPanel(); return mkUpdate();
  }
  if (arMode === "shpath" && arPick && arPick.kind === "shape") {
    const q = AR.sh[arPick.i]; q.m = q.m || [];
    if (q.m.length >= ARENA.SH_LEGS) return say(`${ARENA.SH_LEGS} stops at most`);
    q.m.push([g[0], g[1], 2]); arSetMode("shpath"); arPanel(); return mkUpdate();
  }
  if (arTool === "select") {
    const si = ei < 0 && di < 0 ? arShapeAt(g) : -1;
    if (ei >= 0) { arPickEnemy(ei); arDrag = { kind: "enemy", i: ei, g0: g, moved: false, ev }; }
    else if (di >= 0) { arPickDot(di); arDrag = { kind: "dot", i: di, g0: g, moved: false }; }
    else if (si >= 0) { arPickShape(si); arDrag = { kind: "shape", i: si, g0: g, moved: false, ox: AR.sh[si].x, oy: AR.sh[si].y }; }
    else { arPick = null; arSel = -1; arPanel(); arDraw(); }
    if (arDrag) el("arCanvas").setPointerCapture(ev.pointerId);
    return;
  }
  if (arTool === "dot") {
    if (di >= 0) return arPickDot(di);
    if (PH.p.length >= ARENA.DOTS) return say(`${ARENA.DOTS} dots at most`);
    if (!arDotFree(g, -1)) return say("Too close to an enemy or its walk path");
    PH.p.push(g); PH.a.push(-1);
    if (PH.p.length > 1 && PH.a[PH.p.length - 2] < 0 && !PH.a.includes(PH.p.length - 1)) PH.a[PH.p.length - 2] = PH.p.length - 1;   // handy: new dots link on from the last one
  }
  if (arTool === "arrow") {
    if (di < 0) { arHot = -1; return arDraw(); }
    if (arHot < 0) { arHot = di; return arDraw(); }
    if (di === arHot) PH.a[arHot] = -1;                                      // click the same dot again: remove its arrow
    else { PH.a = PH.a.map(t => t === di ? -1 : t); PH.a[arHot] = di; }       // only one arrow into each dot
    arHot = -1;
  }
  if (arTool === "enemy") {
    if (ei >= 0) return arPickEnemy(ei);
    if (PH.e.length >= ARENA.ENEMIES) return say(`${ARENA.ENEMIES} enemies at most`);
    if (PH.p.some(d => arNear(d, g, ARENA.CLEAR - 0.01))) return say("Enemies can't stand on your dots");
    PH.e.push({ n: `Enemy ${PH.e.length + 1}`, x: g[0], y: g[1], m: [], ms: 3, r: 2000, wh: 40, a: "you", pt: [] });
    arEnTab = "set"; arPickEnemy(PH.e.length - 1);
  }
  if (arTool === "shape") {
    const si = arShapeAt(g); if (si >= 0) return arPickShape(si);
    if (AR.sh.length >= ARENA.SHAPES) return say(`${ARENA.SHAPES} shapes at most`);
    AR.sh.push({ k: "s", x: g[0], y: g[1], z: 3, c: "#78909c", o: 100, pi: arPh }); arPickShape(AR.sh.length - 1);      // new shapes belong to this phase
  }
  if (arTool === "erase") {
    const wi = PH.e.map((x, i) => [i, x.m.findIndex(p => arNear(p, g, 1))]).find(([, k]) => k >= 0);
    const si = arShapeAt(g), sw = AR.sh.map((q, i) => [i, (q.m || []).findIndex(p => arNear(p, g, 1))]).find(([, k]) => k >= 0);
    if (ei >= 0) return arRemove({ kind: "enemy", i: ei });
    else if (wi) PH.e[wi[0]].m.splice(wi[1], 1);
    else if (di >= 0) return arRemove({ kind: "dot", i: di });
    else if (sw) { const q = AR.sh[sw[0]]; q.m.splice(sw[1], 1); if (!q.m.length) delete q.m; }
    else if (si >= 0) return arRemove({ kind: "shape", i: si });
  }
  arPanel(); mkUpdate();
}
// dragging with the Select tool
function arMoveDrag(ev) {
  if (!arDrag) return;
  const g = arGrid(ev); if (g[0] === arDrag.g0[0] && g[1] === arDrag.g0[1] && !arDrag.moved) return;
  arDrag.moved = true;
  if (arDrag.kind === "enemy") {
    const e = PH.e[arDrag.i], old = [e.x, e.y]; e.x = g[0]; e.y = g[1];
    if (PH.p.some(d => arNear(d, g, ARENA.CLEAR - 0.01)) || !e.m.every((p, k) => arPathOk(Object.assign({}, e, { m: e.m.slice(0, k) }), k, p))) { e.x = old[0]; e.y = old[1]; }
  } else if (arDrag.kind === "dot") {
    const d = PH.p[arDrag.i];
    if (arDotFree(g, -1) && PH.p.every((o, k) => k === arDrag.i || !arNear(o, g, 1.4))) { d[0] = g[0]; d[1] = g[1]; }
  } else if (arDrag.kind === "shape") {
    const q = AR.sh[arDrag.i], dx = g[0] - arDrag.g0[0], dy = g[1] - arDrag.g0[1];
    const nx = Math.max(0, Math.min(ARENA.GX, arDrag.ox + dx)), ny = Math.max(0, Math.min(ARENA.GY, arDrag.oy + dy));
    if (q.m) { const mx = nx - q.x, my = ny - q.y; q.m.forEach(w => { w[0] = Math.max(0, Math.min(ARENA.GX, w[0] + mx)); w[1] = Math.max(0, Math.min(ARENA.GY, w[1] + my)); }); }
    q.x = nx; q.y = ny;
  }
  arDraw();
}
function arUp(ev) {
  if (!arDrag) return;
  const d = arDrag; arDrag = null;
  if (d.moved) return mkUpdate();
  if (d.kind === "enemy") arMenuShow(ev, d.i);          // a click (no drag) on an enemy: its menu
}

// ======================================================================
//  The timeline: phases (row 1), speech (row 2), flashes/shakes (row 3).
//  120 seconds across. Click to add or pick, drag to move.
// ======================================================================
const TL = { X0: 70, W: 880, ROW: [[26, 66], [76, 116], [126, 166], [176, 216], [226, 266]], H: 286 }, TL_SEC = TL.W / ARENA.MAX_SEC;
const SHX_NAMES = { c: "Colour", k: "Shape", o: "Solid %", v: "Visible", bb: "Blocks balls", bp: "Blocks walking" };
let tlSel = null, tlDrag = null;
const tlX = sec => TL.X0 + sec * TL_SEC, tlSec = x => Math.max(0, Math.min(ARENA.MAX_SEC, (x - TL.X0) / TL_SEC));
const tlEnd = () => AR.ph.reduce((t, q) => t + q.d, 0);
const tlStarts = () => { const s = []; AR.ph.reduce((t, q) => { s.push(t); return t + q.d; }, 0); return s; };
const tlPhaseAt = sec => { const s = tlStarts(); let i = 0; while (i + 1 < s.length && sec >= s[i + 1]) i++; return i; };
const TR_NAMES = { none: "No transition", fade: "Fade out and in", left: "Slide left", right: "Slide right", up: "Slide up", down: "Slide down" };
function tlInit() {
  const cv = el("tlCanvas");
  cv.addEventListener("pointerdown", tlDown); cv.addEventListener("pointermove", tlMove);
  cv.addEventListener("pointerup", tlUp); cv.addEventListener("pointercancel", tlUp);
  el("tlAddPhase").onclick = () => {
    if (AR.ph.length >= ARENA.PHASES) return toast(`${ARENA.PHASES} phases at most`, true);
    const room = ARENA.MAX_SEC - tlEnd(); if (room < ARENA.MIN_PHASE) return toast(`No room: the level is already ${tlEnd()}s (120s at most). Shorten a phase first.`, true);
    const copy = JSON.parse(JSON.stringify(AR.ph[AR.ph.length - 1]));      // starts as a copy, so "same map, new attacks" is easy
    copy.d = Math.min(20, room); copy.tr = "fade"; AR.ph.push(copy);
    const from = AR.ph.length - 2, to = AR.ph.length - 1;               // and so do the last phase's own shapes (if there's room)
    AR.sh.filter(q => q.pi === from).forEach(q => { if (AR.sh.length < ARENA.SHAPES) AR.sh.push(Object.assign(JSON.parse(JSON.stringify(q)), { pi: to })); });
    arUsePhase(AR.ph.length - 1); tlSel = { kind: "phase", i: arPh }; tlBoxShow(); mkUpdate();
  };
  el("tlDelPhase").onclick = () => {
    if (AR.ph.length < 2) return toast("A level needs at least one phase", true);
    if (!confirm(`Delete phase ${arPh + 1}?`)) return;
    // that phase's own shapes go with it (and their timeline changes); later phases' shapes move up one
    for (let i = AR.sh.length - 1; i >= 0; i--) if (AR.sh[i].pi === arPh) { AR.sh.splice(i, 1); AR.shx = AR.shx.filter(v => v[1] !== i).map(v => v[1] > i ? [v[0], v[1] - 1, v[2], v[3]] : v); }
    AR.sh.forEach(q => { if (q.pi > arPh) q.pi--; });
    if (arPick && arPick.kind === "shape") arPick = null;
    AR.ph.splice(arPh, 1); AR.ph[0].tr = "none"; tlTrim(); arUsePhase(Math.min(arPh, AR.ph.length - 1)); tlSel = null; tlBoxShow(); mkUpdate();
  };
}
function tlTrim() { const end = tlEnd(); AR.say = AR.say.filter(l => l[0] < end); AR.fx = AR.fx.filter(f => f[0] < end); AR.shx = (AR.shx || []).filter(v => v[0] < end); AR.fl = (AR.fl || []).filter(f => f[0] < end).map(f => [f[0], Math.min(f[1], Math.round((end - f[0]) * 10) / 10)]); }
// flipped controls (row 5): bars that never overlap
function tlFlFits(f, skip) { return f[1] > 0 && (AR.fl || []).every((g, i) => i === skip || f[0] + f[1] <= g[0] || f[0] >= g[0] + g[1]); }
function tlPoint(ev) { const r = el("tlCanvas").getBoundingClientRect(); return [(ev.clientX - r.left) * 960 / r.width, (ev.clientY - r.top) * TL.H / r.height]; }
function tlRowAt(y) { return TL.ROW.findIndex(([a, b]) => y >= a - 4 && y <= b + 4); }
function tlDown(ev) {
  ev.preventDefault();
  const [x, y] = tlPoint(ev), row = tlRowAt(y), sec = tlSec(x), end = tlEnd();
  el("tlCanvas").setPointerCapture(ev.pointerId);
  if (row === 0) {
    const st = tlStarts(), edge = AR.ph.findIndex((q, i) => Math.abs(tlX(st[i] + q.d) - x) < 8);
    if (edge >= 0) { tlDrag = { kind: "edge", i: edge }; return; }                   // drag a phase's right edge
    if (sec < end) { arUsePhase(tlPhaseAt(sec)); tlSel = { kind: "phase", i: arPh }; tlBoxShow(); mkUpdate(); }
    return;
  }
  if (row === 1) {
    const hit = AR.say.findIndex(l => x >= tlX(l[0]) - 5 && x <= tlX(l[0]) + 18);           // the pin at its time (lines can be close together)
    if (hit >= 0) { tlSel = { kind: "say", i: hit }; tlDrag = { kind: "say", i: hit, dx: x - tlX(AR.say[hit][0]), moved: false }; tlBoxShow(); return tlDraw(); }
    if (sec >= end) return toast("That's after the end of the level", true);
    if (AR.say.length >= ARENA.SAYS) return toast(`${ARENA.SAYS} lines at most`, true);
    const t = Math.round(sec * 2) / 2, P = AR.ph[tlPhaseAt(t)];
    AR.say.push([t, P.e.length ? 1 : 0, ""]); AR.say.sort((a, b) => a[0] - b[0]);
    tlSel = { kind: "say", i: AR.say.findIndex(l => l[0] === t && l[2] === "") }; tlBoxShow(); mkUpdate();
    setTimeout(() => { const i = el("tlSayText"); if (i) i.focus(); }, 0);
    return;
  }
  if (row === 2) {
    const hit = AR.fx.findIndex(f => x >= tlX(f[0]) - 3 && x <= tlX(f[0] + f[2] / 1000) + 3);
    if (hit >= 0) { tlSel = { kind: "fx", i: hit }; tlDrag = { kind: "fx", i: hit, dx: x - tlX(AR.fx[hit][0]) }; tlBoxShow(); return tlDraw(); }
    if (sec >= end) return toast("That's after the end of the level", true);
    if (AR.fx.length >= ARENA.FX) return toast(`${ARENA.FX} effects at most`, true);
    const f = [Math.round(sec * 10) / 10, "f", 300, 5, "#ffffff"];
    if (!tlFxFits(f, -1)) return toast("Effects can't overlap (and flashes need a third of a second between them)", true);
    AR.fx.push(f); AR.fx.sort((a, b) => a[0] - b[0]); tlSel = { kind: "fx", i: AR.fx.indexOf(f) }; tlBoxShow(); mkUpdate();
  }
  if (row === 4) {                      // flipped controls
    AR.fl = AR.fl || [];
    const hit = AR.fl.findIndex(f => x >= tlX(f[0]) - 3 && x <= tlX(f[0] + f[1]) + 3);
    if (hit >= 0) { tlSel = { kind: "fl", i: hit }; tlDrag = { kind: "fl", i: hit, dx: x - tlX(AR.fl[hit][0]) }; tlBoxShow(); return tlDraw(); }
    if (sec >= end) return toast("That's after the end of the level", true);
    if (AR.fl.length >= ARENA.FL) return toast(`${ARENA.FL} flips at most`, true);
    const t = Math.round(sec * 2) / 2, f = [t, Math.min(3, Math.round((end - t) * 10) / 10)];
    if (!tlFlFits(f, -1)) return toast("Flips can't overlap", true);
    AR.fl.push(f); AR.fl.sort((a, b) => a[0] - b[0]); tlSel = { kind: "fl", i: AR.fl.indexOf(f) }; tlBoxShow(); mkUpdate();
    return;
  }
  if (row === 3) {                      // shape changes: one diamond per moment, holding as many changes as you like
    const hit = shxTimes().find(t => Math.abs(x - tlX(t)) <= 7);
    if (hit != null) { tlSel = { kind: "shx", t: hit }; tlDrag = { kind: "shx", t: hit, dx: x - tlX(hit) }; tlBoxShow(); return tlDraw(); }
    if (!AR.sh.length) return toast("Add a shape first (▲ Shape tool)", true);
    if (sec >= end) return toast("That's after the end of the level", true);
    if (AR.shx.length >= ARENA.SHX) return toast(`${ARENA.SHX} shape changes at most`, true);
    const t = Math.round(sec * 2) / 2, i = arPick && arPick.kind === "shape" ? arPick.i : 0;
    shxAdd(t, i); tlSel = { kind: "shx", t }; tlBoxShow(); mkUpdate();
  }
}
function tlMove(ev) {
  if (!tlDrag) return;
  const [x] = tlPoint(ev);
  if (tlDrag.kind === "edge") {
    const st = tlStarts(), q = AR.ph[tlDrag.i], others = tlEnd() - q.d;
    q.d = Math.max(ARENA.MIN_PHASE, Math.min(ARENA.MAX_SEC - others, Math.round(tlSec(x) - st[tlDrag.i])));
  } else if (tlDrag.kind === "say") {
    const l = AR.say[tlDrag.i]; l[0] = Math.max(0, Math.min(tlEnd() - 0.5, Math.round(tlSec(x - tlDrag.dx) * 2) / 2)); tlDrag.moved = true;
  } else if (tlDrag.kind === "fx") {
    const f = AR.fx[tlDrag.i], t = Math.max(0, Math.min(tlEnd() - f[2] / 1000, Math.round(tlSec(x - tlDrag.dx) * 10) / 10));
    if (tlFxFits([t, f[1], f[2]], tlDrag.i)) f[0] = t;                   // never onto another effect
  } else if (tlDrag.kind === "fl") {
    const f = AR.fl[tlDrag.i], t = Math.max(0, Math.min(tlEnd() - f[1], Math.round(tlSec(x - tlDrag.dx) * 10) / 10));
    if (tlFlFits([t, f[1]], tlDrag.i)) f[0] = t;
  } else if (tlDrag.kind === "shx") {             // the whole diamond moves (all its changes), but never onto another one
    const t = Math.max(0, Math.min(tlEnd() - 0.5, Math.round(tlSec(x - tlDrag.dx) * 2) / 2));
    if (t !== tlDrag.t && !shxTimes().includes(t)) { AR.shx.forEach(v => { if (v[0] === tlDrag.t) v[0] = t; }); tlDrag.t = t; tlSel = { kind: "shx", t }; }
  }
  tlDraw();
}
function tlUp() {
  if (!tlDrag) return;
  if (tlDrag.kind === "edge") { tlTrim(); }
  if (tlDrag.kind === "say") { const l = AR.say[tlDrag.i]; AR.say.sort((a, b) => a[0] - b[0]); tlSel = { kind: "say", i: AR.say.indexOf(l) }; }
  if (tlDrag.kind === "fx") { const f = AR.fx[tlDrag.i]; AR.fx.sort((a, b) => a[0] - b[0]); tlSel = { kind: "fx", i: AR.fx.indexOf(f) }; }
  if (tlDrag.kind === "fl") { const f = AR.fl[tlDrag.i]; AR.fl.sort((a, b) => a[0] - b[0]); tlSel = { kind: "fl", i: AR.fl.indexOf(f) }; }
  if (tlDrag.kind === "shx") { AR.shx.sort((a, b) => a[0] - b[0]); tlSel = { kind: "shx", t: tlDrag.t }; tlBoxShow(); }
  tlDrag = null; tlBoxShow(); mkUpdate();
}
// does effect f fit (no overlap, flashes a third of a second apart), ignoring effect number skip?
function tlFxFits(f, skip) {
  const a0 = f[0], a1 = f[0] + f[2] / 1000;
  return AR.fx.every((g, i) => i === skip || ((a1 <= g[0] || a0 >= g[0] + g[2] / 1000) && !(f[1] === "f" && g[1] === "f" && Math.abs(a0 - g[0]) < 0.34)));
}
function tlDraw() {
  const cv = el("tlCanvas"); if (!cv || !AR.ph) return;
  const c = cv.getContext("2d"), end = tlEnd(), st = tlStarts();
  c.clearRect(0, 0, 960, TL.H);
  c.font = "bold 12px Nunito, system-ui"; c.textAlign = "left"; c.fillStyle = "#9aa3b5";
  ["Phases", "Speech", "Effects", "Shapes", "Controls"].forEach((n, i) => c.fillText(n, 8, TL.ROW[i][0] + 24));
  for (let s = 0; s <= ARENA.MAX_SEC; s += 10) { c.fillStyle = "#596075"; c.textAlign = "center"; c.fillText(s + "s", tlX(s), 14); c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(tlX(s), 20, 1, 250); }
  c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(tlX(end), 20, tlX(ARENA.MAX_SEC) - tlX(end), 250);      // after the end
  AR.ph.forEach((q, i) => {
    const x0 = tlX(st[i]), x1 = tlX(st[i] + q.d), [y0, y1] = TL.ROW[0];
    c.fillStyle = ["#3949ab", "#00897b", "#8e24aa"][i]; c.globalAlpha = i === arPh ? 1 : 0.55; c.beginPath(); c.roundRect(x0 + 1, y0, x1 - x0 - 2, y1 - y0, 6); c.fill(); c.globalAlpha = 1;
    if (i === arPh) { c.strokeStyle = "#ffd54f"; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = "#fff"; c.textAlign = "left"; c.font = "bold 12px Nunito, system-ui";
    c.fillText(`Phase ${i + 1} · ${q.d}s`, x0 + 8, y0 + 17);
    if (i > 0) { c.font = "11px Nunito, system-ui"; c.fillText(TR_NAMES[q.tr] || "", x0 + 8, y0 + 33); }
    c.fillStyle = "#fff"; c.fillRect(x1 - 3, y0 + 8, 2, y1 - y0 - 16);                          // drag handle
  });
  c.fillStyle = "#ffd54f"; c.fillRect(tlX(end) - 1, 20, 3, 250); c.textAlign = "center"; c.font = "bold 11px Nunito, system-ui"; c.fillText(`END ${end}s`, Math.min(tlX(end), 930), 282);
  AR.say.forEach((l, i) => {
    const x = tlX(l[0]), [y0] = TL.ROW[1], sel = tlSel && tlSel.kind === "say" && tlSel.i === i;
    c.fillStyle = sel ? "#ffd54f" : "#fff"; c.fillRect(x - 1, y0 + 2, 3, 36);                                  // the pin: when it's said
    c.beginPath(); c.roundRect(x + 2, y0 + 8 + (i % 2) * 14, 16, 14, 4); c.fill();
    c.globalAlpha = 0.85; c.fillStyle = sel ? "#ffd54f" : "#cfd3dc"; c.textAlign = "left"; c.font = "10px Nunito, system-ui"; c.fillText((l[2] || "…").slice(0, 10), x + 20, y0 + 19 + (i % 2) * 14); c.globalAlpha = 1;
  });
  AR.fx.forEach((f, i) => {
    const x0 = tlX(f[0]), x1 = Math.max(x0 + 6, tlX(f[0] + f[2] / 1000)), [y0, y1] = TL.ROW[2], sel = tlSel && tlSel.kind === "fx" && tlSel.i === i;
    c.fillStyle = f[1] === "f" ? f[4] : "#78909c"; c.globalAlpha = 0.35 + f[3] / 16; c.fillRect(x0, y0 + 4, x1 - x0, y1 - y0 - 8); c.globalAlpha = 1;
    if (sel) { c.strokeStyle = "#ffd54f"; c.lineWidth = 2; c.strokeRect(x0, y0 + 4, x1 - x0, y1 - y0 - 8); }
    c.fillStyle = f[1] === "f" && f[4] > "#999999" ? "#111" : "#fff"; c.font = "bold 11px Nunito, system-ui"; c.textAlign = "left"; c.fillText(f[1] === "f" ? "⚡" : "≋", x0 + 2, y0 + 25);
  });
  const shSel = arPick && arPick.kind === "shape" ? arPick.i : -1;
  shxTimes().forEach(t => {                        // shape changes: one diamond per moment (in the colours of the shapes it changes)
    const list = shxAt(t), x = tlX(t), [y0, y1] = TL.ROW[3], y = (y0 + y1) / 2, sel = tlSel && tlSel.kind === "shx" && tlSel.t === t;
    const shapes = [...new Set(list.map(v => v[1]))];
    c.globalAlpha = shSel < 0 || shapes.includes(shSel) || sel ? 1 : 0.35;
    const dia = () => { c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 7, y); c.lineTo(x, y + 9); c.lineTo(x - 7, y); c.closePath(); };
    shapes.slice(0, 4).forEach((i, k, a) => { const q = AR.sh[i]; c.save(); dia(); c.clip(); c.fillStyle = q ? q.c : "#999"; c.fillRect(x - 7 + 14 * k / a.length, y - 9, 14 / a.length + 0.5, 18); c.restore(); });
    dia(); c.strokeStyle = sel ? "#ffd54f" : "#fff"; c.lineWidth = sel ? 2.5 : 1; c.stroke();
    c.fillStyle = "#cfd3dc"; c.font = "10px Nunito, system-ui"; c.textAlign = "left";
    c.fillText(list.length > 1 ? `${list.length} changes` : `${list[0][1] + 1}:${SHX_NAMES[list[0][2]]}`, x + 9, y + 14); c.globalAlpha = 1;
  });
  (AR.fl || []).forEach((f, i) => {                 // flipped controls: purple bars
    const x0 = tlX(f[0]), x1 = Math.max(x0 + 6, tlX(f[0] + f[1])), [y0, y1] = TL.ROW[4], sel = tlSel && tlSel.kind === "fl" && tlSel.i === i;
    c.fillStyle = "#8e24aa"; c.globalAlpha = 0.8; c.fillRect(x0, y0 + 4, x1 - x0, y1 - y0 - 8); c.globalAlpha = 1;
    if (sel) { c.strokeStyle = "#ffd54f"; c.lineWidth = 2; c.strokeRect(x0, y0 + 4, x1 - x0, y1 - y0 - 8); }
    c.fillStyle = "#fff"; c.font = "bold 11px Nunito, system-ui"; c.textAlign = "left"; if (x1 - x0 > 24) c.fillText(`🔄 ${f[1]}s`, x0 + 3, y0 + 25);
  });
  if (!(AR.fl || []).length) { const [y0] = TL.ROW[4]; c.fillStyle = "#596075"; c.font = "11px Nunito, system-ui"; c.textAlign = "left"; c.fillText("Click here to flip the controls for a while (W goes down, A goes right…)", TL.X0 + 8, y0 + 24); }
  if (shSel < 0 && !(AR.shx || []).length) { const [y0] = TL.ROW[3]; c.fillStyle = "#596075"; c.font = "11px Nunito, system-ui"; c.textAlign = "left"; c.fillText("Select a shape, then click here to change it at that second", TL.X0 + 8, y0 + 24); }
  el("tlInfo").textContent = `${AR.ph.length}/${ARENA.PHASES} phases · ends at ${end}s (120s at most) · ${AR.say.length} lines · ${AR.fx.length} effects · ${(AR.shx || []).length} shape changes · ${(AR.fl || []).length} flips`;
  el("tlDelPhase").hidden = AR.ph.length < 2; el("tlAddPhase").disabled = AR.ph.length >= ARENA.PHASES;
}
// the settings box under the timeline, for whatever is picked
function tlBoxShow() {
  const box = el("tlBox"); if (!tlSel) { box.hidden = true; return; }
  box.hidden = false;
  if (tlSel.kind === "phase") {
    const q = AR.ph[tlSel.i]; if (!q) { box.hidden = true; return; }
    box.innerHTML = `<div class="row"><b>Phase ${tlSel.i + 1}</b>
      <label>Lasts <input id="tlPhD" type="number" min="${ARENA.MIN_PHASE}" max="120" value="${q.d}" style="width:70px"> seconds</label>
      ${tlSel.i ? `<label>Transition into it <select id="tlPhTr">${ARENA.TR.map(t => `<option value="${t}" ${q.tr === t ? "selected" : ""}>${TR_NAMES[t]}</option>`).join("")}</select></label>` : `<span class="muted small">The first phase starts straight away.</span>`}</div>
      <div class="muted small">Its dots, arrows and enemies are on the board above. It can be totally different from the other phases, or the same map with new attacks.</div>`;
    el("tlPhD").onchange = () => { const others = tlEnd() - q.d; q.d = Math.max(ARENA.MIN_PHASE, Math.min(ARENA.MAX_SEC - others, Math.round(+el("tlPhD").value || q.d))); el("tlPhD").value = q.d; tlTrim(); mkUpdate(); };
    if (tlSel.i) el("tlPhTr").onchange = () => { q.tr = el("tlPhTr").value; mkUpdate(); };
  } else if (tlSel.kind === "say") {
    const l = AR.say[tlSel.i]; if (!l) { box.hidden = true; return; }
    const P = AR.ph[tlPhaseAt(l[0])];
    box.innerHTML = `<div class="row"><b>Line at ${l[0]}s</b> <label>Who says it <select id="tlSayWho"><option value="0">No one (top of the screen)</option>${P.e.map((e, i) => `<option value="${i + 1}" ${l[1] === i + 1 ? "selected" : ""}>${esc(e.n)}</option>`).join("")}</select></label>
      <input id="tlSayText" maxlength="${ARENA.LINE_MAX}" placeholder="What they say…" value="${escHtml(l[2])}" style="flex:1;min-width:200px"><button type="button" class="secondary" id="tlSayDel">Delete</button></div>`;
    if (!l[1]) el("tlSayWho").value = "0";
    el("tlSayWho").onchange = () => { l[1] = +el("tlSayWho").value; mkUpdate(); };
    el("tlSayText").oninput = () => { const v = el("tlSayText").value, c = cleanChat(v); l[2] = c; tlDraw(); mkShowCode(); };
    el("tlSayText").onchange = () => { const v = el("tlSayText").value; if (v && cleanChat(v) !== v.trim()) { el("tlSayText").value = cleanChat(v); toast("Swear words aren't allowed", true); } l[2] = cleanChat(v); mkUpdate(); };
    el("tlSayDel").onclick = () => { AR.say.splice(tlSel.i, 1); tlSel = null; tlBoxShow(); mkUpdate(); };
  } else if (tlSel.kind === "fx") {
    const f = AR.fx[tlSel.i]; if (!f) { box.hidden = true; return; }
    box.innerHTML = `<div class="row"><b>Effect at ${f[0]}s</b>
      <label><select id="tlFxK"><option value="f" ${f[1] === "f" ? "selected" : ""}>Flash</option><option value="s" ${f[1] === "s" ? "selected" : ""}>Shake</option></select></label>
      <label>Length <input id="tlFxMs" type="number" min="100" max="2000" step="100" value="${f[2]}" style="width:80px"> ms</label>
      <label>Strength <b id="tlFxSV">${f[3]}</b> <input id="tlFxS" type="range" min="1" max="10" value="${f[3]}"></label>
      ${f[1] === "f" ? `<label>Colour <input id="tlFxC" type="color" value="${f[4] || "#ffffff"}"></label>` : ""}
      <button type="button" class="secondary" id="tlFxTry">Preview</button><button type="button" class="secondary" id="tlFxDel">Delete</button></div>
      <div class="muted small">Never two effects at once. Flashes are limited to 3 a second, and players see a flashing-lights warning before any made level.</div>`;
    const upd = (k, v) => { const g = f.slice(); g[k] = v; if (k === 1 && v === "f" && !g[4]) g[4] = "#ffffff"; if (!tlFxFits(g, tlSel.i)) { toast("That would overlap another effect", true); tlBoxShow(); return; } f[k] = v; if (k === 1) { if (v === "f") f[4] = f[4] || "#ffffff"; tlBoxShow(); } mkUpdate(); };
    el("tlFxK").onchange = () => upd(1, el("tlFxK").value);
    el("tlFxMs").onchange = () => upd(2, Math.max(100, Math.min(2000, Math.round(+el("tlFxMs").value / 100) * 100 || 300)));
    el("tlFxS").oninput = () => { f[3] = +el("tlFxS").value; el("tlFxSV").textContent = f[3]; mkUpdate(); };
    if (el("tlFxC")) el("tlFxC").oninput = () => { f[4] = el("tlFxC").value; mkUpdate(); };
    el("tlFxTry").onclick = () => tlPreview(f);
    el("tlFxDel").onclick = () => { AR.fx.splice(tlSel.i, 1); tlSel = null; tlBoxShow(); mkUpdate(); };
  } else if (tlSel.kind === "fl") {
    const f = (AR.fl || [])[tlSel.i]; if (!f) { box.hidden = true; return; }
    box.innerHTML = `<div class="row"><b>🔄 Controls flipped at ${f[0]}s</b>
      <label>for <input id="tlFlLen" type="number" min="${ARENA.FL_LEN[0]}" max="${ARENA.FL_LEN[1]}" step="0.5" value="${f[1]}" style="width:70px"> seconds</label>
      <button type="button" class="secondary" id="tlFlDel">Delete</button></div>
      <div class="muted small">While it's on, every direction is the other way round: W goes down, S up${AR.mv === "h" ? ", A right and D left" : " (back along the arrow)"}. Players see "Controls flipped!" the whole time.</div>`;
    el("tlFlLen").onchange = () => {
      const v = Math.max(ARENA.FL_LEN[0], Math.min(ARENA.FL_LEN[1], Math.round(+el("tlFlLen").value * 10) / 10 || 3)), g = [f[0], Math.min(v, Math.round((tlEnd() - f[0]) * 10) / 10)];
      if (!tlFlFits(g, tlSel.i)) { toast("That would overlap another flip", true); el("tlFlLen").value = f[1]; return; }
      f[1] = g[1]; el("tlFlLen").value = f[1]; mkUpdate();
    };
    el("tlFlDel").onclick = () => { AR.fl.splice(tlSel.i, 1); tlSel = null; tlBoxShow(); mkUpdate(); };
  } else if (tlSel.kind === "shx") {
    const t = tlSel.t, list = shxAt(t); if (!list.length) { box.hidden = true; return; }
    const val = (v, k) => v[2] === "c" ? `<input type="color" data-shxv="${k}" value="${v[3]}">`
      : v[2] === "k" ? `<select data-shxv="${k}">${Object.entries(ARENA.SH_KINDS).map(([q, n]) => `<option value="${q}" ${v[3] === q ? "selected" : ""}>${n}</option>`).join("")}</select>`
      : v[2] === "o" ? `<input type="range" min="0" max="100" step="5" value="${v[3]}" data-shxv="${k}"> <b data-shxvv="${k}">${v[3]}%</b>`
      : v[2] === "v" ? `<select data-shxv="${k}"><option value="1" ${v[3] ? "selected" : ""}>Show</option><option value="0" ${v[3] ? "" : "selected"}>Hide</option></select>`
      : `<select data-shxv="${k}"><option value="1" ${v[3] ? "selected" : ""}>On</option><option value="0" ${v[3] ? "" : "selected"}>Off</option></select>`;
    box.innerHTML = `<div class="row" style="justify-content:space-between"><b>Shape changes at ${t}s</b><span class="row"><button type="button" class="secondary" id="tlShxAdd">+ Add a change</button><button type="button" class="ghost" id="tlShxDelAll">Delete all</button></span></div>
      <div class="shxList">${list.map((v, k) => `<div class="row shxRow"><select data-shxi="${k}">${AR.sh.map((q, i) => `<option value="${i}" ${v[1] === i ? "selected" : ""}>Shape ${i + 1}</option>`).join("")}</select>
        <select data-shxk="${k}">${Object.entries(SHX_NAMES).map(([q, n]) => `<option value="${q}" ${v[2] === q ? "selected" : ""}>${n}</option>`).join("")}</select> to ${val(v, k)}
        <button type="button" class="ghost small" data-shxdel="${k}" title="Remove this change">✕</button></div>`).join("")}</div>
      <div class="muted small">Everything here happens at the same moment. Change as many shapes as you like, and more than one thing on each. Drag the diamond to move them all.</div>`;
    const P = k => list[k];
    // the same thing can't be changed twice for one shape at one moment: switching picks something it doesn't change yet
    const freeFor = (i, skip, want) => { const used = list.filter(v => v !== skip && v[1] === i).map(v => v[2]); return !used.includes(want) ? want : ["v", "c", "o", "k", "bb", "bp"].find(q => !used.includes(q)); };
    box.querySelectorAll("[data-shxi]").forEach(x => x.onchange = () => {
      const v = P(+x.dataset.shxi), i = +x.value, k = freeFor(i, v, v[2]);
      if (!k) { toast("That shape already has every kind of change here", true); return tlBoxShow(); }
      v[1] = i; if (k !== v[2]) { v[2] = k; v[3] = shxDefault(v[0], i, k); } tlBoxShow(); mkUpdate();
    });
    box.querySelectorAll("[data-shxk]").forEach(x => x.onchange = () => {
      const v = P(+x.dataset.shxk);
      if (freeFor(v[1], v, x.value) !== x.value) { toast(`Shape ${v[1] + 1} already has a ${SHX_NAMES[x.value]} change here`, true); return tlBoxShow(); }
      v[2] = x.value; v[3] = shxDefault(v[0], v[1], v[2]); tlBoxShow(); mkUpdate();
    });
    box.querySelectorAll("[data-shxv]").forEach(x => x.oninput = x.onchange = () => {
      const k = +x.dataset.shxv, v = P(k); v[3] = ["o", "v", "bb", "bp"].includes(v[2]) ? +x.value : x.value;
      const b = box.querySelector(`[data-shxvv="${k}"]`); if (b) b.textContent = x.value + "%"; mkUpdate();
    });
    box.querySelectorAll("[data-shxdel]").forEach(b => b.onclick = () => { const v = P(+b.dataset.shxdel); AR.shx.splice(AR.shx.indexOf(v), 1); if (!shxAt(t).length) tlSel = null; tlBoxShow(); mkUpdate(); });
    el("tlShxAdd").onclick = () => {
      if (AR.shx.length >= ARENA.SHX) return toast(`${ARENA.SHX} shape changes at most`, true);
      const i = arPick && arPick.kind === "shape" ? arPick.i : list[list.length - 1][1];
      shxAdd(t, i); tlBoxShow(); mkUpdate();
    };
    el("tlShxDelAll").onclick = () => { AR.shx = AR.shx.filter(v => v[0] !== t); tlSel = null; tlBoxShow(); mkUpdate(); };
  }
}
// ---- shape changes: the moments that have some, and the changes at one moment (in order)
const shxTimes = () => [...new Set((AR.shx || []).map(v => v[0]))].sort((a, b) => a - b);
const shxAt = t => (AR.shx || []).filter(v => v[0] === t);
// a sensible new value: the opposite of what that shape has at that moment (or its colour)
function shxDefault(t, i, k) {
  const cur = arenaShapeAt(AR, i, Math.max(0, t - 0.01)) || {};
  return { c: cur.c || "#ffffff", k: cur.k === "c" ? "s" : "c", o: cur.o > 50 ? 40 : 100, v: cur.v ? 0 : 1, bb: cur.bb ? 0 : 1, bp: cur.bp ? 0 : 1 }[k];
}
// add a change at moment t for shape i: something that shape doesn't have changed there yet
function shxAdd(t, i) {
  let used = shxAt(t).filter(v => v[1] === i).map(v => v[2]);
  if (used.length >= 6) { i = AR.sh.findIndex((q, j) => shxAt(t).filter(v => v[1] === j).length < 6); if (i < 0) return toast("Every shape already has every kind of change here", true); used = shxAt(t).filter(v => v[1] === i).map(v => v[2]); }
  const k = ["v", "c", "o", "k", "bb", "bp"].find(x => !used.includes(x));
  const v = [t, i, k, shxDefault(t, i, k)];
  AR.shx.push(v); AR.shx.sort((a, b) => a[0] - b[0]);
}
// show an effect on the editor's board for a moment
function tlPreview(f) {
  const cv = el("arCanvas"), t0 = performance.now(), dur = f[2];
  const step = () => {
    const k = 1 - (performance.now() - t0) / dur; arDraw();
    if (k <= 0) { cv.style.transform = ""; return; }
    const c = cv.getContext("2d");
    if (f[1] === "f") { let dim = false; try { dim = localStorage.getItem("cc_dimfx") === "1"; } catch (e) {} c.globalAlpha = Math.min(0.85, f[3] / 10 * 0.85 * k * (dim ? 0.3 : 1)); c.fillStyle = f[4]; c.fillRect(0, 0, 960, 640); c.globalAlpha = 1; }
    else { const m = f[3] * 1.8 * k * (cv.getBoundingClientRect().width / 960); cv.style.transform = `translate(${(Math.random() * 2 - 1) * m}px, ${(Math.random() * 2 - 1) * m}px)`; }
    requestAnimationFrame(step);
  };
  step();
}

// ======================================================================
//  The Play tab's "Made by players" card: the 5 most liked levels, the 5
//  newest and the admin's picks. Loaded when you open the Play tab (the
//  server keeps it in memory, so this costs no database reads).
// ======================================================================
let lvFeed = null, lvFeedAt = 0, lvFeedTab = "top";
async function loadLvlFeed() {
  if (!PROFILE || !PROFILE.update3 || !PROFILE.world4) { el("lvFeedCard").hidden = true; return; }
  if (Date.now() - lvFeedAt < 20000 && lvFeed) return renderLvlFeed();          // clicking the tab again and again: no new request
  lvFeedAt = Date.now();
  try { lvFeed = await api("lvlFeed"); } catch (e) { if (!lvFeed) { el("lvFeedCard").hidden = true; return; } }
  renderLvlFeed();
}
function renderLvlFeed() {
  const box = el("lvFeedCard"), f = lvFeed; if (!f) return;
  const open = PROFILE.story4Unlocked, lists = { top: f.top, newest: f.newest, picks: f.picks };
  const tabs = [["top", "❤️ Most liked"], ["newest", "🆕 Newest"], ["picks", "⭐ Admin's picks"]];
  const L = lists[lvFeedTab] || [];
  box.hidden = false;
  box.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><div><h3 style="margin:0">🛠️ Made by players</h3>
      <div class="muted small">${open ? "Levels built in the Level Maker. Make your own in the Level Maker tab." : "Beat World 4 (or skip level 40) to play these and make your own."}</div></div>
      <div class="arTabs lvFeedTabs">${tabs.map(([k, n]) => `<button type="button" data-lvft="${k}" class="${k === lvFeedTab ? "active" : ""}">${n}</button>`).join("")}</div></div>
    <div class="lvFeedList">${L.length ? L.map((x, i) => `<div class="lvFeedRow"><span class="lvFeedN">${i + 1}</span><div class="lvFeedName"><b>${esc(x.name)}</b>
        <div class="muted small">by ${esc(x.by)}${x.who ? ` · ${esc(x.who)}'s pick` : ""} · ♥ ${x.likes} · ▶ ${x.plays}</div></div>
        <button type="button" data-lvfplay="${esc(x.id)}" ${open ? "" : "disabled"}>${open ? "Play" : "🔒"}</button></div>`).join("")
      : `<div class="muted small">${lvFeedTab === "picks" ? "No picks yet." : "No levels yet. Be the first!"}</div>`}</div>`;
  box.querySelectorAll("[data-lvft]").forEach(b => b.onclick = () => { lvFeedTab = b.dataset.lvft; renderLvlFeed(); });
  box.querySelectorAll("[data-lvfplay]").forEach(b => b.onclick = async () => {
    try { const r = await api("lvlGet", { id: b.dataset.lvfplay }); playLevelCode(r.code, b.dataset.lvfplay); } catch (e) { toast(e.message, true); }
  });
}
