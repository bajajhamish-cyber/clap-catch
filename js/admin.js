// ======================================================================
//  admin.js: admin panel (press P). Shows for admins (bajajhamish, kythor and anyone
//  bajajhamish adds), with only the tabs they've been given. The SERVER checks every action.
// ======================================================================
document.addEventListener("keydown", e => {
  if (e.key.toLowerCase() !== "p" || e.repeat || inGame) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (!PROFILE || !PROFILE.isAdmin) return;
  const open = el("adminPanel").style.display === "flex";
  el("adminPanel").style.display = open ? "none" : "flex";
  if (!open) refreshAdmin();
});
el("adminClose").onclick = () => el("adminPanel").style.display = "none";

let adminCfg = { antiTeaming: true };
async function adminDo(op, args, msg) {
  try { await api(op, args); if (msg) toast(msg); refreshAdmin(); } catch (e) { toast(e.message, true); }
}
el("adminLuckyBtn").onclick = () => { const u = el("adminLuckyUser").value.trim(); adminDo("adminLucky", { username: u, on: true }, `🍀 ${u}'s next pack will be the rarest item`); el("adminLuckyUser").value = ""; };
const NEAR_NAMES = { 1: "near miss", 2: "double near miss", 3: "everything else is the best item" };
el("adminNearBtn").onclick = () => {
  const u = el("adminNearUser").value.trim(), lv = +el("adminNearLevel").value;
  adminDo("adminNearMiss", { username: u, level: lv }, `🎯 ${u}'s next pack: ${NEAR_NAMES[lv] || "near miss"}`); el("adminNearUser").value = "";
};
el("adminBanBtn").onclick = () => { const u = el("adminBanUser").value.trim(); adminDo("adminBan", { username: u, on: true }, `⛔ ${u} is banned for 30 minutes`); el("adminBanUser").value = ""; };
el("adminEventId").innerHTML = Object.entries(EVENTS).map(([id, e]) => `<option value="${id}">${e.icon} ${e.name}</option>`).join("");
el("adminEventBtn").onclick = () => {
  const id = el("adminEventId").value, mins = Math.floor((+el("adminEventMins").value || 0) * (+el("adminEventUnit").value || 1));
  adminDo("adminConfig", { event: id, minutes: mins }, `${EVENTS[id].icon} ${EVENTS[id].name} is on for ${timeLeft(mins * 60000)}`).then(() => api("me").then(setProfile));
};
el("adminEventStop").onclick = () => adminDo("adminConfig", { stopEvent: true }, "Event stopped").then(() => api("me").then(setProfile));
el("adminWorld3Btn").onclick = () => adminDo("adminConfig", { world3: adminCfg.world3 === false }, `Story World 3 is now ${adminCfg.world3 === false ? "ON" : "OFF"}`).then(() => api("me").then(setProfile));
el("adminWorld4Btn").onclick = () => adminDo("adminConfig", { world4: !adminCfg.world4 }, `Story World 4 is now ${adminCfg.world4 ? "OFF" : "ON"}`).then(() => api("me").then(setProfile));
el("adminWorld2Btn").onclick = () => adminDo("adminConfig", { world2: !adminCfg.world2 }, `Story World 2 is now ${adminCfg.world2 ? "OFF" : "ON"}`).then(() => api("me").then(setProfile));
el("adminTeamBtn").onclick = () => adminDo("adminConfig", { antiTeaming: !adminCfg.antiTeaming }, `Anti-teaming is now ${adminCfg.antiTeaming ? "OFF" : "ON"}`);

// ---- the one-time switch for the new update (press twice to be sure)
let updateArmed = 0;
el("adminUpdateBtn").onclick = async () => {
  if (Date.now() - updateArmed > 4000) { updateArmed = Date.now(); el("adminUpdateBtn").textContent = "Click again to confirm"; setTimeout(() => { if (el("adminUpdateBtn")) el("adminUpdateBtn").textContent = "Switch on the update"; }, 4000); return; }
  updateArmed = 0;
  try { await api("adminActivate"); toast("The update is on"); el("adminUpdateCard").hidden = true; setTimeout(() => location.reload(), 900); }
  catch (e) { toast(e.message, true); }
};
// ---- Creator Pack pictures: shrink to 128x128 in the browser, then upload
const CREATOR_LABEL = { creator_c: "Common", creator_r: "Rare", creator_l: "Legendary" };
function creatorRows(skinsNow) {
  el("adminCreatorRows").innerHTML = Object.keys(CREATOR_LABEL).map(id => {
    const cur = skinsNow[id];
    return `<div class="adminRow creatorRow"><span class="creatorPrev">${cur ? `<img src="${cur.img}" alt="">` : "<span class='muted small'>none yet</span>"}</span>
      <b style="width:84px">${CREATOR_LABEL[id]}</b>
      <input type="text" maxlength="24" placeholder="Skin name" data-cname="${id}" value="${cur ? esc(cur.name) : ""}">
      <input type="file" accept="image/png,image/jpeg,image/webp" data-cfile="${id}">
      <button type="button" data-cup="${id}">Upload</button></div>`;
  }).join("");
  document.querySelectorAll("[data-cup]").forEach(b => b.onclick = async () => {
    const id = b.dataset.cup, f = document.querySelector(`[data-cfile="${id}"]`).files[0], name = document.querySelector(`[data-cname="${id}"]`).value.trim();
    if (!f) return toast("Pick a picture first", true);
    try {
      const img = await shrinkImage(f, 128);
      await api("creatorUpload", { id, img, name }); toast(`${CREATOR_LABEL[id]} skin uploaded`);
      CREATOR = null; loadCreatorSkins().then(refreshAdmin);
    } catch (e) { toast(e.message, true); }
  });
}
function shrinkImage(file, size) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error("Couldn't read that file"));
    r.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error("That isn't a picture"));
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = size;
        const s = Math.min(im.width, im.height), cx = c.getContext("2d");
        cx.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, size, size);       // centre square crop
        res(c.toDataURL("image/png"));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

// which admin tabs this admin has (bajajhamish: all of them; others: what he gave them in the Admins tab)
const myTabs = () => (PROFILE && PROFILE.adminTabs) || [];
let hiddenOpen = false;                                 // L, I, O (bajajhamish) or H, I, D (other admins) shows the hidden tabs; again hides them
function showAdminTabs() {
  const t = myTabs();
  el("mainTabBtn").hidden = !t.includes("main");
  el("ogTabBtn").hidden = !t.includes("og");
  el("annTabBtn").hidden = !t.includes("ann");          // bajajhamish always; kythor once his Announcements quest is done (or if bajajhamish gave it)
  el("statsTabBtn").hidden = !t.includes("stats");
  el("packsTabBtn").hidden = !t.includes("packs");
  el("pricesTabBtn").hidden = !t.includes("prices");
  el("tagsTabBtn").hidden = !t.includes("tags");
  el("wheelTabBtn").hidden = !(hiddenOpen && t.includes("wheel"));
  el("youTabBtn").hidden = !(hiddenOpen && t.includes("you"));
  el("logTabBtn").hidden = !(hiddenOpen && t.includes("log"));
  el("adminsTabBtn").hidden = !(hiddenOpen && t.includes("admins"));
  const open = document.querySelector("[data-atab].active");
  if (!open || open.hidden) { const first = document.querySelector(".adminSide [data-atab]:not([hidden])"); if (first) adminTab(first.dataset.atab); }
}
// which parts of Main this admin has: known from their account straight away, so nothing they don't have
// ever shows (not even for a moment while the lists load). Everything starts hidden in the page.
function adminMainShow(owner) {
  const secs = PROFILE.adminMain || [], has = k => owner || secs.includes(k);
  el("adminMiniCard").hidden = !has("mini");
  el("adminLuckyCard").hidden = !has("lucky");
  el("adminNearCard").hidden = !has("near");
  el("adminEventCard").hidden = !has("events");
  el("adminSettingsCard").hidden = !has("settings");
  el("adminBanCard").hidden = !has("bans");
}
async function refreshAdmin() {
  if (!PROFILE || !PROFILE.isAdmin) return;
  showAdminTabs();
  if (!myTabs().includes("main")) return;
  adminMainShow(!!PROFILE.isOwner);
  if (typeof refreshMiniAdmin === "function") refreshMiniAdmin();
  try {
    const d = await api("adminLists");
    adminCfg = d.config;
    const owner = d.role === "owner", secs = owner ? null : (PROFILE.adminMain || []), has = k => owner || secs.includes(k);
    adminMainShow(owner);
    el("adminUpdateCard").hidden = !(owner && !adminCfg.update3);
    el("adminCreatorCard").hidden = !(has("creator") && adminCfg.update3);
    el("adminNearAll").hidden = el("adminNearAll").disabled = el("adminNearAllNote").hidden = !(d.role === "owner" || d.role === "helper");          // bajajhamish and kythor only
    const lm = PROFILE.luckyMax;
    el("adminLuckyLimit").textContent = owner ? "" : lm ? ` You can give ${lm} a day, and not to yourself.` : " You can't give new ones right now.";
    if (has("creator") && adminCfg.update3) creatorRows((await loadCreatorSkins()) || {});
    el("adminTeamBtn").textContent = adminCfg.antiTeaming ? "ON" : "OFF";
    const ev = adminCfg.event && adminCfg.event.until > Date.now() ? adminCfg.event : null;
    el("adminEventNow").innerHTML = ev ? `Now: <b>${EVENTS[ev.id].icon} ${EVENTS[ev.id].name}</b>, ${timeLeft(ev.until - Date.now())} left` : "No event on right now.";
    el("adminTeamBtn").style.background = adminCfg.antiTeaming ? "#1f6f3a" : "#555";
    el("adminWorld2Btn").textContent = adminCfg.world2 ? "ON" : "OFF";
    el("adminWorld2Btn").style.background = adminCfg.world2 ? "#1f6f3a" : "#555";
    // World 3: only bajajhamish. World 4: only bajajhamish until he's switched it on once, then kythor too
    el("adminWorld3Row").hidden = !owner; el("adminWorld4Row").hidden = !(owner || adminCfg.world4Opened);
    el("adminWorld34").hidden = el("adminWorld3Row").hidden && el("adminWorld4Row").hidden;
    const w3 = adminCfg.world3 !== false;
    el("adminWorld3Btn").textContent = w3 ? "ON" : "OFF"; el("adminWorld3Btn").style.background = w3 ? "#1f6f3a" : "#555";
    el("adminWorld4Btn").textContent = adminCfg.world4 ? "ON" : "OFF"; el("adminWorld4Btn").style.background = adminCfg.world4 ? "#1f6f3a" : "#555";
    el("adminBanList").innerHTML = d.banned.length ? d.banned.map(b =>
      `<div class="adminRow"><span><b>${esc(b.username)}</b> · ${Math.ceil((b.until - Date.now()) / 60000)} min left</span><button type="button" data-unban="${esc(b.username)}">Unban</button></div>`).join("")
      : "<div class='muted'>Nobody is banned.</div>";
    el("adminLuckyList").innerHTML = d.lucky.map(l =>
      `<div class="adminRow"><span>🍀 <b>${esc(l.username)}</b> (waiting for their next pack)</span><button type="button" class="secondary" data-unlucky="${esc(l.username)}">Cancel</button></div>`).join("");
    document.querySelectorAll("[data-unban]").forEach(b => b.onclick = () => adminDo("adminBan", { username: b.dataset.unban, on: false }, `✅ ${b.dataset.unban} is unbanned`));
    el("adminNearList").innerHTML = (d.near || []).map(l =>
      `<div class="adminRow"><span>🎯 <b>${esc(l.username)}</b> (${NEAR_NAMES[l.level] || "near miss"}, waiting for their next pack)</span><button type="button" class="secondary" data-unnear="${esc(l.username)}">Cancel</button></div>`).join("");
    document.querySelectorAll("[data-unnear]").forEach(b => b.onclick = () => adminDo("adminNearMiss", { username: b.dataset.unnear, level: 0 }, "Near miss removed"));
    document.querySelectorAll("[data-unlucky]").forEach(b => b.onclick = () => adminDo("adminLucky", { username: b.dataset.unlucky, on: false }, "Lucky spin removed"));
  } catch (e) { toast("Couldn't load admin lists: " + e.message, true); }
}

// ---------------------------------------------------------------- side tabs (Main / OG skins / You)
// The OG skins tab always shows for bajajhamish. The Wheel and You tabs only appear for him after typing L, I, O with the panel open.
function adminTab(name) {
  document.querySelectorAll("[data-atab]").forEach(b => b.classList.toggle("active", b.dataset.atab === name));
  document.querySelectorAll("[data-apane]").forEach(p => p.hidden = p.dataset.apane !== name);
  if (name === "og") refreshOg();
  if (name === "ann") refreshAnnAdmin();
  if (name === "you") refreshYou();
  if (name === "wheel") { refreshWheel(); refreshSure(); }
  if (name === "main") refreshMiniAdmin();
  if (name === "stats") refreshStats();
  if (name === "admins") refreshAdmins();
  if (name === "log") refreshLog();
  if (name === "tags") refreshTags();
  if (name === "prices") refreshPrices();
  if (name === "packs") refreshPacks();
}
// ---------------------------------------------------------------- the hidden Admins tab (bajajhamish, or anyone he gives it to)
const HIDDEN_TABS = ["wheel", "you", "log", "admins"];
const TAB_NAMES = { main: "Main", ann: "Announcements", og: "OG skins", stats: "📊 Stats", packs: "🎨 Skin packs", prices: "🏷️ Shop prices", tags: "🔖 Tags",
  wheel: "🎡 Wheel + Sure thing (hidden)", you: "You (hidden)", log: "📜 Admin log (hidden)", admins: "👑 Admins (hidden)" };
const SEC_NAMES = { mini: "🎮 Tomorrow's minigame", creator: "Creator Pack skins", lucky: "🍀 Lucky next spin", near: "🎯 Near miss", events: "⏳ Limited-time events", settings: "⚙️ Game settings", bans: "⛔ Bans" };
let ADM = null;          // the last adminsGet answer (tabs, sections, presets)
// one admin's boxes: tabs, the parts of Main, lucky spins a day, level picks, the detector. key = their username, or "@new"
function admEditor(key, v) {
  const d = ADM, k = esc(key), on = (list, x) => (list || []).includes(x) ? "checked" : "";
  const presets = Object.entries(d.presets).map(([id, p]) => `<button type="button" class="ghost small" data-admpre="${id}" data-admfor="${k}">${esc(p.name)}</button>`).join("");
  return `<div class="admEd" data-admed="${k}">
    <div class="row small admPresets"><span class="muted">Presets:</span>${presets}</div>
    <div class="admTabs">${d.tabs.map(t => `<label class="admTab"><input type="checkbox" data-admtab value="${t}" ${on(v.tabs, t)}> ${TAB_NAMES[t] || t}</label>`).join("")}</div>
    <div class="admMain" data-admmain><div class="muted small">In Main they can use:</div>
      <div class="admTabs">${d.secs.map(x => `<label class="admTab"><input type="checkbox" data-admsec value="${x}" ${on(v.main, x)}> ${SEC_NAMES[x] || x}</label>`).join("")}</div></div>
    <div class="row small">
      <label class="admTab">🍀 Free lucky spins a day <input type="number" min="0" max="50" data-admlucky value="${v.lucky ?? 1}" style="width:56px"></label>
      <label class="admTab">⭐ Level Maker picks <input type="number" min="0" max="3" data-admpicks value="${v.picks ?? 0}" style="width:48px"></label>
      <label class="admTab" title="Takes their admin powers away if they swear in an announcement or use admin things way too much in an hour"><input type="checkbox" data-admwatch ${v.watch ? "checked" : ""}> 🚨 Detector</label>
    </div></div>`;
}
function admRead(key) {
  const box = document.querySelector(`[data-admed="${CSS.escape(key)}"]`); if (!box) return null;
  const vals = sel => [...box.querySelectorAll(sel)].filter(c => c.checked).map(c => c.value);
  return { tabs: vals("[data-admtab]"), main: vals("[data-admsec]"), lucky: Math.max(0, Math.min(50, Math.floor(+box.querySelector("[data-admlucky]").value || 0))),
    picks: Math.max(0, Math.min(3, Math.floor(+box.querySelector("[data-admpicks]").value || 0))), watch: box.querySelector("[data-admwatch]").checked };
}
function admFill(key, p) {         // a preset ticks the boxes (nothing is saved until you press Save / Make admin)
  const box = document.querySelector(`[data-admed="${CSS.escape(key)}"]`); if (!box) return;
  box.querySelectorAll("[data-admtab]").forEach(c => c.checked = p.tabs.includes(c.value));
  box.querySelectorAll("[data-admsec]").forEach(c => c.checked = p.main.includes(c.value));
  box.querySelector("[data-admlucky]").value = p.lucky; box.querySelector("[data-admpicks]").value = p.picks;
  admSync(box);
}
function admSync(box) { const m = box.querySelector('[data-admtab][value="main"]'); box.querySelector("[data-admmain]").hidden = !(m && m.checked); }
function admWire() {
  document.querySelectorAll("[data-admed]").forEach(box => { admSync(box); box.querySelectorAll("[data-admtab]").forEach(c => c.addEventListener("change", () => admSync(box))); });
  document.querySelectorAll("[data-admpre]").forEach(b => b.onclick = () => admFill(b.dataset.admfor, ADM.presets[b.dataset.admpre]));
}
async function refreshAdmins() {
  const box = el("admList");
  try { ADM = await api("adminsGet"); } catch (e) { box.innerHTML = `<div class="muted">${esc(e.message)}</div>`; return; }
  const d = ADM;
  const revoked = (who, r) => r ? `<div class="admRevoked">🚨 The detector took their powers away ${timeAgo(r.at)}: ${esc(r.why)} <button type="button" class="small" data-admrestore="${esc(who)}">Give them back</button></div>` : "";
  let h = "";
  if (d.helper) h += `<div class="admRow"><div class="row" style="justify-content:space-between"><b>${esc(d.helper.username)}</b><span class="muted small">${d.helper.custom ? "picked by you" : "normal kythor access"}</span></div>
      ${revoked(d.helper.username, d.helper.revoked)}${admEditor(d.helper.username, d.helper)}
      <div class="row"><button type="button" data-admsave="${esc(d.helper.username)}">Save</button>${d.helper.custom || d.helper.revoked ? `<button type="button" class="secondary" id="admHelperReset">Back to normal</button>` : ""}</div></div>`;
  h += d.users.map(u => `<div class="admRow"><div class="row" style="justify-content:space-between"><b>${esc(u.username)}</b><button type="button" class="secondary" data-admremove="${esc(u.username)}">Remove admin</button></div>
      ${revoked(u.username, u.revoked)}${u.revoked ? "" : admEditor(u.username, u)}${u.revoked ? "" : `<div class="row"><button type="button" data-admsave="${esc(u.username)}">Save</button></div>`}</div>`).join("");
  box.innerHTML = h || `<div class="muted small">No other admins yet.</div>`;
  el("admNewBox").innerHTML = admEditor("@new", { tabs: ["main"], main: ["mini", "lucky", "near", "settings", "bans"], lucky: 1, picks: 0, watch: true });
  el("admPresetEdit").hidden = !d.canPresets;
  el("admPresetPick").innerHTML = Object.entries(d.presets).map(([id, p]) => `<option value="${id}">${esc(p.name)}</option>`).join("");
  admWire();
  document.querySelectorAll("[data-admsave]").forEach(b => b.onclick = () => { const w = b.dataset.admsave; admSet(Object.assign({ username: w }, admRead(w)), `Saved ${w}`); });
  document.querySelectorAll("[data-admremove]").forEach(b => b.onclick = () => { if (confirm(`Take away all of ${b.dataset.admremove}'s admin tabs?`)) admSet({ username: b.dataset.admremove, tabs: [] }, `${b.dataset.admremove} isn't an admin any more`); });
  document.querySelectorAll("[data-admrestore]").forEach(b => b.onclick = () => admSet({ username: b.dataset.admrestore, restore: true }, `${b.dataset.admrestore} has their admin powers back`));
  const r = el("admHelperReset"); if (r) r.onclick = () => admSet({ helperDefault: true }, "kythor is back to normal");
}
async function admSet(args, msg) { try { await api("adminsSet", args); toast(msg); refreshAdmins(); } catch (e) { toast(e.message, true); } }
el("admAdd").onclick = () => {
  const u = el("admNewUser").value.trim(), v = admRead("@new");
  if (!u) return toast("Type their username", true);
  if (!v || !v.tabs.length) return toast("Tick at least one tab", true);
  admSet(Object.assign({ username: u }, v), `${u} is an admin now`).then(() => { el("admNewUser").value = ""; });
};
el("admPresetSave").onclick = async () => {
  const id = el("admPresetPick").value, v = admRead("@new"), name = ADM.presets[id].name;
  if (!confirm(`Change preset "${name}" to the boxes ticked above?`)) return;
  try { await api("adminPresets", { presets: { [id]: Object.assign({ name }, v) } }); toast(`Preset ${name} saved`); refreshAdmins(); } catch (e) { toast(e.message, true); }
};
el("admPresetReset").onclick = async () => { if (!confirm("Put every preset back to how it started?")) return; try { await api("adminPresets", { reset: true }); toast("Presets reset"); refreshAdmins(); } catch (e) { toast(e.message, true); } };
const timeAgo = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`; };

// ---------------------------------------------------------------- admin log (hidden): the last 6 hours
async function refreshLog() {
  let d; try { d = await api("adminLog"); } catch (e) { el("logList").textContent = e.message; return; }
  el("logList").innerHTML = d.length ? d.map(x => `<div class="logRow ${/🚨/.test(x.what) ? "bad" : ""}"><span class="muted">${new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span> <b>${esc(x.who)}</b> ${esc(x.what)}</div>`).join("")
    : "<div class='muted'>Nothing in the last 6 hours.</div>";
}
el("logRefresh").onclick = refreshLog;

// ---------------------------------------------------------------- tags
let TAGS = [];
async function refreshTags() {
  let d; try { d = await api("tagsGet"); } catch (e) { el("tagList").textContent = e.message; return; }
  TAGS = d.defs;
  el("tagGivePick").innerHTML = TAGS.map(t => `<option value="${t.id}">${esc(t.name)} (${t.kind === "lock" ? "locked on" : "tradeable"})</option>`).join("") || `<option value="">Make a tag first</option>`;
  el("tagList").innerHTML = TAGS.length ? TAGS.map(t => `<div class="adminRow"><span>${tagChip([t.name, t.col])} <span class="muted">${t.kind === "lock" ? "🔒 locked on" : "🔁 tradeable"} · made by ${esc(t.by)}${t.has.length ? ` · given to ${t.has.slice(-12).map(esc).join(", ")}${t.has.length > 12 ? "…" : ""}` : ""}</span></span>
      <button type="button" class="secondary small" data-tagdel="${t.id}">Delete</button></div>`).join("") : "<div class='muted'>No tags yet.</div>";
  document.querySelectorAll("[data-tagdel]").forEach(b => b.onclick = async () => {
    if (!confirm("Delete this tag? It stops showing on everyone who has it.")) return;
    try { await api("tagDelete", { id: b.dataset.tagdel }); toast("Tag deleted"); refreshTags(); } catch (e) { toast(e.message, true); }
  });
  tagPreview();
}
function tagPreview() { el("tagPrev").innerHTML = el("tagName").value.trim() ? `Looks like: <b>${esc(PROFILE.username)}</b> ${tagChip([el("tagName").value.trim(), el("tagCol").value])}` : ""; }
el("tagName").oninput = tagPreview; el("tagCol").oninput = tagPreview;
el("tagMake").onclick = async () => {
  try { await api("tagCreate", { name: el("tagName").value.trim(), col: el("tagCol").value, kind: el("tagKind").value }); toast("Tag made"); el("tagName").value = ""; refreshTags(); } catch (e) { toast(e.message, true); }
};
const tagGive = on => async () => {
  const id = el("tagGivePick").value, u = el("tagGiveUser").value.trim(); if (!id) return toast("Make a tag first", true); if (!u) return toast("Type their username", true);
  try { const r = await api("tagGive", { id, username: u, on }); toast(on ? `Gave ${r.username} the ${r.name} tag` : `Took a ${r.name} tag from ${r.username}`); refreshTags(); } catch (e) { toast(e.message, true); }
};
el("tagGiveBtn").onclick = tagGive(true); el("tagTakeBtn").onclick = tagGive(false);

// ---------------------------------------------------------------- shop prices
async function refreshPrices() {
  let d; try { d = await api("pricesGet"); } catch (e) { el("priceList").textContent = e.message; return; }
  el("priceList").innerHTML = `<table class="osTable"><tr><th>What</th><th>Normal</th><th>New price</th></tr>${d.map(r => `<tr><td>${esc(r.name)}</td><td>⭐ ${r.def}</td>
    <td><input type="number" min="1" max="100000" data-price="${esc(r.key)}" data-was="${r.now == null ? "" : r.now}" value="${r.now == null ? "" : r.now}" placeholder="${r.def}" style="width:90px"></td></tr>`).join("")}</table>`;
}
el("priceSave").onclick = async () => {
  const prices = {}; document.querySelectorAll("[data-price]").forEach(i => { if (i.value !== i.dataset.was) prices[i.dataset.price] = i.value === "" ? null : +i.value; });     // only what changed
  if (!Object.keys(prices).length) return toast("Nothing changed", true);
  try { await api("pricesSet", { prices }); toast("Prices saved"); refreshPrices(); api("me").then(setProfile); } catch (e) { toast(e.message, true); }
};

// ---------------------------------------------------------------- skin packs admins make
const AP_RAR = ["common", "uncommon", "rare", "legendary", "mythical"];
let apEdit = null, apList = [];          // the pack being made / changed: { id?, skins: [{ name, rarity, odds, img?, old? }] }
function apBlank() { apEdit = { skins: [{ name: "", rarity: "common", odds: 70 }, { name: "", rarity: "rare", odds: 30 }] }; el("apName").value = ""; el("apCost").value = 150; el("apHead").textContent = "🎨 Make a skin pack"; el("apNew").hidden = true; apRows(); }
function apRows() {
  el("apSkins").innerHTML = apEdit.skins.map((k, i) => `<div class="adminRow creatorRow"><span class="creatorPrev">${k.img || k.old ? `<img src="${k.img || k.old}" alt="">` : "<span class='muted small'>no picture</span>"}</span>
    <input maxlength="24" placeholder="Skin name" data-apn="${i}" value="${esc(k.name)}"><select data-apr="${i}">${AP_RAR.map(r => `<option value="${r}" ${k.rarity === r ? "selected" : ""}>${RARITY[r] ? RARITY[r].label : r}</option>`).join("")}</select>
    <label><input type="number" min="0.01" max="100" step="0.01" data-apo="${i}" value="${k.odds}" style="width:70px">%</label>
    <input type="file" accept="image/png,image/jpeg,image/webp" data-apf="${i}">${apEdit.skins.length > 1 ? `<button type="button" class="ghost small" data-apx="${i}">✕</button>` : ""}</div>`).join("");
  const tot = apEdit.skins.reduce((a, k) => a + (+k.odds || 0), 0);
  el("apTotal").innerHTML = `Chances add up to <b style="color:${Math.abs(tot - 100) < 0.01 ? "#7ee787" : "#ff8a80"}">${Math.round(tot * 100) / 100}%</b> (needs 100%)`;
  el("apAddSkin").disabled = apEdit.skins.length >= 5;
  document.querySelectorAll("[data-apn]").forEach(i => i.oninput = () => { apEdit.skins[+i.dataset.apn].name = i.value; });
  document.querySelectorAll("[data-apr]").forEach(i => i.onchange = () => { apEdit.skins[+i.dataset.apr].rarity = i.value; });
  document.querySelectorAll("[data-apo]").forEach(i => i.onchange = () => { apEdit.skins[+i.dataset.apo].odds = +i.value; apRows(); });
  document.querySelectorAll("[data-apx]").forEach(b => b.onclick = () => { apEdit.skins.splice(+b.dataset.apx, 1); apRows(); });
  document.querySelectorAll("[data-apf]").forEach(i => i.onchange = async () => { try { apEdit.skins[+i.dataset.apf].img = await shrinkImage(i.files[0], 128); apRows(); } catch (e) { toast(e.message, true); } });
}
async function refreshPacks() {
  if (!apEdit) apBlank();
  let d; try { d = await api("apacksGet"); } catch (e) { el("apList").textContent = e.message; return; }
  apList = d.list;
  el("apList").innerHTML = apList.length ? apList.map(q => `<div class="adminRow"><span><b>${esc(q.name)}</b> ⭐ ${q.cost} <span class="muted">· ${q.items.length} skins · by ${esc(q.by)} · ${q.on ? "✅ in the shop" : "not in the shop"}</span></span>
    <span class="row"><button type="button" class="small" data-apon="${q.id}" data-on="${q.on ? 0 : 1}">${q.on ? "Take out of shop" : "Put in shop"}</button><button type="button" class="secondary small" data-aped="${q.id}">Change</button><button type="button" class="ghost small" data-apdel="${q.id}">Delete</button></span></div>`).join("")
    : "<div class='muted'>No packs yet.</div>";
  document.querySelectorAll("[data-apon]").forEach(b => b.onclick = async () => { try { await api("apackOn", { id: b.dataset.apon, on: b.dataset.on === "1" }); toast(b.dataset.on === "1" ? "It's in the shop" : "Taken out of the shop"); refreshPacks(); api("me").then(setProfile); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll("[data-apdel]").forEach(b => b.onclick = async () => { if (!confirm("Delete this pack? It leaves the shop. Anyone who has its skins keeps them.")) return; try { await api("apackDelete", { id: b.dataset.apdel }); toast("Pack deleted"); refreshPacks(); api("me").then(setProfile); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll("[data-aped]").forEach(b => b.onclick = async () => {
    const q = apList.find(x => x.id === b.dataset.aped); if (!q) return;
    const pics = await api("apackSkins", { ids: q.items.map(x => x[0]) }).catch(() => ({}));
    apEdit = { id: q.id, skins: q.items.map(x => ({ name: x[3], rarity: x[2], odds: x[1], old: (pics[x[0]] || {}).img })) };
    el("apName").value = q.name; el("apCost").value = q.cost; el("apHead").textContent = `🎨 Changing ${q.name}`; el("apNew").hidden = false; apRows();
  });
}
el("apAddSkin").onclick = () => { if (apEdit.skins.length < 5) { apEdit.skins.push({ name: "", rarity: "common", odds: 0 }); apRows(); } };
el("apNew").onclick = apBlank;
el("apSave").onclick = async () => {
  const args = { id: apEdit.id, name: el("apName").value.trim(), cost: +el("apCost").value, skins: apEdit.skins.map(k => ({ name: k.name.trim(), rarity: k.rarity, odds: k.odds, img: k.img })) };
  try { await api("apackSave", args); toast(apEdit.id ? "Pack saved" : "Pack made. Press 'Put in shop' when it's ready."); apBlank(); refreshPacks(); } catch (e) { toast(e.message, true); }
};

// ---------------------------------------------------------------- owner stats (bajajhamish and kythor: the server checks)
async function refreshStats() {
  const box = el("osBody");
  let d; try { d = await api("ownerStats"); } catch (e) { box.innerHTML = `<div class="muted">${esc(e.message)}</div>`; return; }
  const n = x => Math.round(x || 0).toLocaleString(), sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const today = d.days[d.days.length - 1] || { players: 0, newAcc: 0, games: {}, wins: {}, roomSecs: {}, lvlNew: 0, lvlPub: 0, lvlBeat: 0, minis: {} };
  const fsT = (d.fs[d.fs.length - 1] || [null, [0, 0, 0]])[1], cfT = (d.cf[d.cf.length - 1] || [null, [0, 0]])[1];
  const hrs = s => (s / 3600);
  const at = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (new Date(t).toDateString() !== new Date().toDateString() ? " tomorrow" : "");
  const bar = (label, v, max, note, fmt) => {
    const p = Math.min(100, (v / max) * 100), col = p >= 80 ? "#e53935" : p >= 50 ? "#ffb300" : "#43a047";
    return `<div class="osBar"><div class="row" style="justify-content:space-between"><b>${label}</b><span>${fmt ? fmt(v) : n(v)} / ${n(max)} <span class="muted small">(${p.toFixed(0)}%)</span></span></div>
      <div class="osTrack"><div style="width:${p}%;background:${col}"></div></div>${note ? `<div class="muted small">${note}</div>` : ""}</div>`;
  };
  const roomHrsToday = hrs(sum(today.roomSecs));
  const liveRooms = d.live ? sum(d.live.rooms) : null;
  let h = `<div class="osCards">
    <div class="osCard"><div class="osBig">${liveRooms == null ? "?" : n(liveRooms)}</div>games open now${d.live ? ` · ${n(d.live.players)} players in them` : ""}</div>
    <div class="osCard"><div class="osBig">${n(today.players)}</div>players today</div>
    <div class="osCard"><div class="osBig">${n(today.newAcc)}</div>new accounts today</div>
    <div class="osCard"><div class="osBig">${n(sum(today.games))}</div>games played today</div></div>
  <h4>Today vs the free limits</h4>
  ${bar("Database reads (Firebase)", fsT[0], d.limits.fsReads, `Resets at ${at(d.resets.firebase)} (midnight in California). If this runs out, nobody can log in or save.`)}
  ${bar("Database writes (Firebase)", fsT[1], d.limits.fsWrites, "Saving accounts, games, trades, messages.")}
  ${fsT[2] ? bar("Database deletes (Firebase)", fsT[2], d.limits.fsDeletes) : ""}
  ${bar("≈ Requests (Cloudflare)", cfT[0] + cfT[1], d.limits.requests, `Player requests ${n(cfT[0])} + game connections ${n(cfT[1])}. Resets at ${at(d.resets.cloudflare)} (midnight UTC).`)}
  ${bar("≈ Game-room hours (Cloudflare)", roomHrsToday, d.limits.roomHours, "How long games were open today. The free plan keeps rooms awake for about 28 hours a day in total. Closing idle games keeps this down.", v => v.toFixed(1))}
  <h4>Games today</h4>`;
  const kinds = Object.keys(Object.assign({}, today.games, today.roomSecs)).sort((a, b) => (today.games[b] || 0) - (today.games[a] || 0));
  h += kinds.length ? `<table class="osTable"><tr><th>Kind</th><th>Games</th><th>Room hours</th></tr>${kinds.map(k => `<tr><td>${esc(k)}</td><td>${n(today.games[k])}</td><td>${hrs(today.roomSecs[k] || 0).toFixed(1)}</td></tr>`).join("")}</table>` : `<div class="muted small">No games yet today.</div>`;
  const mi = Object.entries(today.minis || {});
  h += `<div class="small" style="margin-top:6px">Level Maker today: <b>${n(today.lvlNew)}</b> made · <b>${n(today.lvlPub)}</b> published · <b>${n(today.lvlBeat)}</b> beaten${mi.length ? ` · Minigame results: ${mi.map(([k, v]) => `${esc(k)} ${n(v)}`).join(", ")}` : ""}</div>`;
  // last 7 days
  const fsBy = Object.fromEntries(d.fs), cfBy = Object.fromEntries(d.cf);
  h += `<h4>Last 7 days</h4><table class="osTable"><tr><th>Day</th><th>Players</th><th>New</th><th>Games</th><th>Room hrs</th><th>DB reads*</th><th>DB writes*</th><th>Requests*</th></tr>
    ${d.days.slice().reverse().map(x => { const f = fsBy[x.day] || [0, 0, 0], c = cfBy[x.day] || [0, 0]; return `<tr><td>${x.day.slice(5)}</td><td>${n(x.players)}</td><td>${n(x.newAcc)}</td><td>${n(sum(x.games))}</td><td>${hrs(sum(x.roomSecs)).toFixed(1)}</td><td>${n(f[0])}</td><td>${n(f[1])}</td><td>${n(c[0] + c[1])}</td></tr>`; }).join("")}</table>
    <div class="muted small">*Database numbers are per California day and requests per UTC day (that's when their limits reset), so they're a few hours off from the Sydney day.</div>`;
  // abilities
  const ab = Object.entries(d.abilities || {}).map(([id, [u, w]]) => ({ id, u, w, p: u ? w / u : 0 })).sort((a, b) => b.u - a.u);
  h += `<h4>Abilities (last 7 days)</h4>`;
  h += ab.length ? `<div class="muted small">"Win %": how often the player who used it went on to win that round. With 4 to 6 players, about 20% is normal. ⚠️ = wins a lot (40%+, used in 10+ rounds).</div>
    <table class="osTable"><tr><th>Ability</th><th>Rounds used</th><th>Win %</th></tr>${ab.slice(0, 30).map(x => `<tr><td>${esc((RULES[x.id] && RULES[x.id].name) || x.id)}</td><td>${n(x.u)}</td><td>${(x.p * 100).toFixed(0)}%${x.u >= 10 && x.p >= 0.4 ? " ⚠️" : ""}</td></tr>`).join("")}</table>`
    : `<div class="muted small">No abilities used yet.</div>`;
  box.innerHTML = h;
}
el("osRefresh").onclick = () => refreshStats();
document.querySelectorAll("[data-atab]").forEach(b => b.onclick = () => adminTab(b.dataset.atab));
let secretKeys = "";
document.addEventListener("keydown", e => {
  if (el("adminPanel").style.display !== "flex" || !PROFILE || e.repeat) return;
  if (!PROFILE.isOwner && !myTabs().some(t => HIDDEN_TABS.includes(t))) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  secretKeys = (secretKeys + e.key.toLowerCase()).slice(-3);
  // bajajhamish: L I O. Everyone else with a hidden tab: H I D.
  if (secretKeys === (PROFILE.isOwner ? "lio" : "hid")) { hiddenOpen = !hiddenOpen; secretKeys = ""; showAdminTabs(); }
});

// ---------------------------------------------------------------- OG skins (pictures for doom, kythor, cookie_clicker, imsmaat)
async function refreshOg() {
  let cur = {};
  try { cur = await api("ogSkins"); } catch (e) { toast(e.message, true); }
  el("adminOgRows").innerHTML = OG.USERS.map(u => {
    const c = cur[u];
    return `<div class="adminRow creatorRow ogRow"><span class="creatorPrev">${c ? `<img src="${c.img}" alt="">` : "<span class='muted small'>none yet</span>"}</span>
      <b style="width:110px">${esc(u)}</b>
      <input type="text" maxlength="24" placeholder="Skin name" data-oname="${u}" value="${c ? esc(c.name) : ""}">
      <input type="file" accept="image/png,image/jpeg,image/webp" data-ofile="${u}">
      <button type="button" data-oup="${u}">${c ? "Replace" : "Upload"}</button></div>`;
  }).join("");
  document.querySelectorAll("[data-oup]").forEach(b => b.onclick = async () => {
    const u = b.dataset.oup, f = document.querySelector(`[data-ofile="${u}"]`).files[0], name = document.querySelector(`[data-oname="${u}"]`).value.trim();
    if (!f) return toast("Pick a picture first", true);
    try {
      const img = await shrinkImage(f, 128);
      await api("ogUpload", { username: u, img, name }); toast(`${u}'s OG skin is set`);
      OG_SKINS = null; loadOgSkins(); refreshOg();
    } catch (e) { toast(e.message, true); }
  });
}

// ---------------------------------------------------------------- the "you" account (kythor's alt)
const youApi = (op, args) => api("asYou", { op, args: args || {} });
let youFriendsData = null;
function abilityOptions(first) { return `<option value="">${first}</option>` + Object.entries(RULES).filter(([, r]) => r.type === "ability").map(([id, r]) => `<option value="${id}">${esc(r.name)}</option>`).join(""); }
function skinOptions(first) { return `<option value="">${first}</option>` + SKIN_IDS.filter(id => SKINS[id]).map(id => `<option value="${id}">${esc(SKINS[id].name)}</option>`).join(""); }
function youFill() {
  if (el("youGiveAb").options.length) return;
  el("youGiveAb").innerHTML = abilityOptions("Ability…"); el("youGiveSk").innerHTML = skinOptions("Skin…");
  el("youTGAb").innerHTML = el("youTWAb").innerHTML = abilityOptions("(no ability)");
  el("youTGSk").innerHTML = el("youTWSk").innerHTML = skinOptions("(no skin)");
}
async function youDo(op, args, msg) {
  try { const r = await youApi(op, args); if (msg) toast(msg); refreshYou(); return r; } catch (e) { toast(e.message, true); }
}
async function refreshYou() {
  youFill();
  try {
    const [fl, tr] = await Promise.all([youApi("friendsList"), youApi("trades")]);
    youFriendsData = fl;
    el("youStatus").innerHTML = `Signed in as <b>${esc(fl.username)}</b> · ⭐ ${fl.points} points · ${fl.friends.length} friend${fl.friends.length === 1 ? "" : "s"}`;
    const row = (f, btns) => `<div class="youRow"><b>${esc(f.username)}</b>${btns}</div>`;
    el("youFriends").innerHTML =
      (fl.incoming.length ? "<div class='muted'>Requests to you:</div>" + fl.incoming.map(f => row(f, `<button type="button" data-yacc="${f.uid}">Accept</button><button type="button" class="secondary" data-ydec="${f.uid}">Decline</button>`)).join("") : "")
      + (fl.outgoing.length ? "<div class='muted'>Sent by you:</div>" + fl.outgoing.map(f => row(f, `<button type="button" class="secondary" data-ycan="${f.uid}">Cancel</button>`)).join("") : "")
      + (fl.left.length ? "<div class='muted'>Unfriended you:</div>" + fl.left.map(f => row(f, `<button type="button" data-yforce="${esc(f.username)}">Make friends again</button>`)).join("") : "")
      + "<div class='muted'>Friends:</div>" + (fl.friends.length ? fl.friends.map(f => row(f, `${f.online ? "<span class='muted'>online</span>" : ""}<button type="button" class="secondary" data-ychat="${f.uid}">Chat</button><button type="button" class="secondary" data-yrem="${f.uid}" data-yname="${esc(f.username)}">Remove</button>`)).join("") : "<div class='muted'>None yet.</div>");
    const sel = el("youChatWith"), was = sel.value;
    sel.innerHTML = fl.friends.map(f => `<option value="${f.uid}">${esc(f.username)}</option>`).join("");
    if (was && fl.friends.some(f => f.uid === was)) sel.value = was;
    document.querySelectorAll("[data-yacc]").forEach(b => b.onclick = () => youDo("friendAnswer", { uid: b.dataset.yacc, accept: true }, "Accepted"));
    document.querySelectorAll("[data-ydec]").forEach(b => b.onclick = () => youDo("friendAnswer", { uid: b.dataset.ydec, accept: false }, "Declined"));
    document.querySelectorAll("[data-ycan]").forEach(b => b.onclick = () => youDo("friendCancel", { uid: b.dataset.ycan }, "Cancelled"));
    document.querySelectorAll("[data-yforce]").forEach(b => b.onclick = () => youDo("forceFriend", { username: b.dataset.yforce }, `You and ${b.dataset.yforce} are friends again`));
    document.querySelectorAll("[data-yrem]").forEach(b => b.onclick = () => youDo("friendRemove", { uid: b.dataset.yrem }, `Removed ${b.dataset.yname}`));
    document.querySelectorAll("[data-ychat]").forEach(b => b.onclick = () => { el("youChatWith").value = b.dataset.ychat; youChat(); });
    // trades
    const bundle = b => { const out = []; if (b.points) out.push(`⭐ ${b.points}`); Object.entries(b.abilities || {}).forEach(([k, n]) => out.push(`${n}× ${RULES[k] ? RULES[k].name : k}`)); Object.entries(b.skins || {}).forEach(([k, n]) => out.push(`${n}× ${SKINS[k] ? SKINS[k].name : k}`)); return out.join(", ") || "nothing"; };
    const open = t => t.status === "pending";
    el("youTrades").innerHTML = [
      ...tr.incoming.filter(open).map(t => `<div class="youRow"><b>From ${esc(t.fromName)}</b><span>gives ${esc(bundle(t.give))} · wants ${esc(bundle(t.want))}</span><button type="button" data-ytacc="${t.id}">Accept</button><button type="button" class="secondary" data-ytdec="${t.id}">Decline</button></div>`),
      ...tr.outgoing.filter(open).map(t => `<div class="youRow"><b>To ${esc(t.toName)}</b><span>you give ${esc(bundle(t.give))} · you get ${esc(bundle(t.want))}</span><button type="button" class="secondary" data-ytcan="${t.id}">Cancel</button></div>`),
    ].join("") || "<div class='muted'>No open trades.</div>";
    document.querySelectorAll("[data-ytacc]").forEach(b => b.onclick = () => youDo("tradeAnswer", { id: b.dataset.ytacc, accept: true }, "Trade accepted"));
    document.querySelectorAll("[data-ytdec]").forEach(b => b.onclick = () => youDo("tradeAnswer", { id: b.dataset.ytdec, accept: false }, "Trade declined"));
    document.querySelectorAll("[data-ytcan]").forEach(b => b.onclick = () => youDo("tradeCancel", { id: b.dataset.ytcan }, "Trade cancelled"));
  } catch (e) { el("youStatus").textContent = e.message; }
}
async function youChat() {
  const w = el("youChatWith").value; if (!w) return;
  try {
    const d = await youApi("dmGet", { with: w });
    el("youChatList").innerHTML = (d.msgs || []).map(m => `<div class="m ${m.f !== w ? "mine" : ""}">${esc(m.m)}</div>`).join("") || "<div class='muted'>No messages yet.</div>";
    el("youChatList").scrollTop = 1e6;
  } catch (e) { toast(e.message, true); }
}
el("youRefresh").onclick = refreshYou;
el("youFriendReq").onclick = () => { const u = el("youFriendUser").value.trim(); if (u) youDo("friendRequest", { username: u }, `Request sent to ${u}`); };
el("youFriendForce").onclick = () => { const u = el("youFriendUser").value.trim(); if (u) youDo("forceFriend", { username: u }, `You and ${u} are friends now`); };
el("youChatLoad").onclick = youChat;
el("youChatWith").onchange = youChat;
el("youChatSend").onclick = async () => {
  const w = el("youChatWith").value, text = el("youChatText").value.trim(); if (!w || !text) return;
  try { await youApi("dmSend", { with: w, text }); el("youChatText").value = ""; youChat(); } catch (e) { toast(e.message, true); }
};
el("youChatText").addEventListener("keydown", e => { if (e.key === "Enter") el("youChatSend").click(); });
el("youGivePtsBtn").onclick = () => { const n = Math.floor(+el("youGivePts").value || 0); if (n > 0) youDo("give", { points: n }, `Gave you ${n} points`); };
el("youGiveAbBtn").onclick = () => { const a = el("youGiveAb").value, n = Math.floor(+el("youGiveAbN").value || 1); if (a) youDo("give", { ability: a, count: n }, `Gave you ${n}× ${RULES[a].name}`); };
el("youGiveSkBtn").onclick = () => { const k = el("youGiveSk").value; if (k) youDo("give", { skin: k }, `Gave you ${SKINS[k].name}`); };
el("youTradeSend").onclick = () => {
  const side = (p, a, k) => { const b = { points: Math.max(0, Math.floor(+el(p).value || 0)), abilities: {}, skins: {} }; if (el(a).value) b.abilities[el(a).value] = 1; if (el(k).value) b.skins[el(k).value] = 1; return b; };
  const to = el("youTradeTo").value.trim(); if (!to) return toast("Who to?", true);
  youDo("tradeSend", { to, give: side("youTGPts", "youTGAb", "youTGSk"), want: side("youTWPts", "youTWAb", "youTWSk") }, `Trade sent to ${to}`);
};


// ---------------------------------------------------------------- the wheel (bajajhamish only, behind L I O)
const WHEEL_COLORS = ["#ef5f2a", "#2f80ed", "#27ae60", "#9b51e0", "#f2c94c", "#eb5757", "#00a8a8", "#e07bb5"];
let wheelPlayers = [], wheelRot = 0, wheelSpinning = false;
function drawWheel() {
  const c = el("wheelCanvas"), g = c.getContext("2d"), W = c.width, R = W / 2 - 6, n = wheelPlayers.length;
  g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, W / 2);
  if (!n) { g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = "#1e2129"; g.fill(); g.strokeStyle = "#3a3f4e"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#a3a7b5"; g.font = "600 18px system-ui, sans-serif"; g.textAlign = "center"; g.fillText("Add players", 0, 6); g.restore(); return; }
  g.rotate(wheelRot);
  const seg = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) {
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * seg, (i + 1) * seg); g.closePath();
    g.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; g.fill(); g.strokeStyle = "#0b0c0d"; g.lineWidth = 2; g.stroke();
    g.save(); g.rotate((i + 0.5) * seg); g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.font = `700 ${n > 12 ? 13 : 17}px system-ui, sans-serif`; g.shadowColor = "#000a"; g.shadowBlur = 3;
    g.fillText(wheelPlayers[i], R - 14, 0); g.restore();
  }
  g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fillStyle = "#171a21"; g.fill(); g.strokeStyle = "#ffcc33"; g.lineWidth = 3; g.stroke();
  g.restore();
}
function wheelChips() {
  el("wheelPlayers").innerHTML = wheelPlayers.length ? wheelPlayers.map(n => `<span class="wheelChip">${esc(n)}<button type="button" data-wrem="${esc(n)}" title="Remove">×</button></span>`).join("") : "<span class='muted small'>Nobody on the wheel yet.</span>";
  document.querySelectorAll("[data-wrem]").forEach(b => b.onclick = async () => { if (wheelSpinning) return; try { const r = await api("wheelRemove", { username: b.dataset.wrem }); wheelPlayers = r.players; wheelChips(); drawWheel(); } catch (e) { toast(e.message, true); } });
  el("wheelSpinBtn").disabled = wheelSpinning || wheelPlayers.length < 2;
}
async function refreshWheel() {
  try {
    const d = await api("wheelGet");
    if (!wheelSpinning) { wheelPlayers = d.players; wheelChips(); drawWheel(); }
    el("wheelPending").innerHTML = d.pending.length ? d.pending.map(l =>
      `<div class="adminRow"><span>${l.mode === "mythical" ? "🔮" : "🌟"} <b>${esc(l.username)}</b> (guaranteed ${l.mode}, waiting for their next limited pack)</span><button type="button" class="secondary" data-wcan="${esc(l.username)}">Cancel</button></div>`).join("") : "<div class='muted'>Nobody right now.</div>";
    document.querySelectorAll("[data-wcan]").forEach(b => b.onclick = async () => { try { await api("wheelCancel", { username: b.dataset.wcan }); toast("Cancelled"); refreshWheel(); } catch (e) { toast(e.message, true); } });
  } catch (e) { toast(e.message, true); }
}
el("wheelAddBtn").onclick = async () => {
  const u = el("wheelUser").value.trim(); if (!u || wheelSpinning) return;
  try { const r = await api("wheelAdd", { username: u }); wheelPlayers = r.players; el("wheelUser").value = ""; wheelChips(); drawWheel(); } catch (e) { toast(e.message, true); }
};
el("wheelUser").addEventListener("keydown", e => { if (e.key === "Enter") el("wheelAddBtn").click(); });
el("wheelClearBtn").onclick = async () => { if (wheelSpinning) return; try { const r = await api("wheelClear"); wheelPlayers = r.players; wheelChips(); drawWheel(); } catch (e) { toast(e.message, true); } };
el("wheelSpinBtn").onclick = async () => {
  if (wheelSpinning || wheelPlayers.length < 2) return;
  const mode = el("wheelMode").value;
  wheelSpinning = true; el("wheelSpinBtn").disabled = true; el("wheelResult").textContent = "";
  let r;
  try { r = await api("wheelSpin", { mode }); } catch (e) { wheelSpinning = false; toast(e.message, true); wheelChips(); return; }
  wheelPlayers = r.players; wheelChips(); el("wheelSpinBtn").disabled = true;
  const n = wheelPlayers.length, seg = Math.PI * 2 / n;
  const land = -Math.PI / 2 - (r.index + 0.5 + (Math.random() - 0.5) * 0.7) * seg;       // puts the winner's slice under the pointer
  const from = wheelRot, spins = 6 + Math.floor(Math.random() * 3);
  let to = land - Math.PI * 2 * spins; while (to > from - Math.PI * 2 * 5) to -= Math.PI * 2;
  const t0 = performance.now(), dur = 5200;
  await new Promise(done => { (function frame(now) {
    const t = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - t, 4);
    wheelRot = from + (to - from) * ease; drawWheel();
    if (t < 1) requestAnimationFrame(frame); else done();
  })(t0); });
  wheelRot = ((to % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  wheelSpinning = false; drawWheel(); wheelChips();
  el("wheelResult").innerHTML = `🎉 <b>${esc(r.winner)}</b> won! Their next limited pack will give a guaranteed <b>${r.mode}</b>.`;
  try { playTone(880, 0.25, "triangle", 0.15); } catch (e) {}
  refreshWheel();
};
