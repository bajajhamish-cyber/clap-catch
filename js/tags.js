// ======================================================================
//  tags.js: tags next to names, shop prices admins changed, and the skin
//  packs admins make. All of it comes with your account ("me"), so none of
//  it costs anything extra to show.
// ======================================================================

// a tag: [name, colour]. Dark text on light colours, white on dark ones.
function tagChip(t) {
  if (!t) return "";
  const c = /^#[0-9a-f]{6}$/i.test(t[1]) ? t[1] : "#888888", n = parseInt(c.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return ` <span class="tagChip" style="background:${c};color:${lum > 0.6 ? "#111" : "#fff"}">${esc(t[0])}</span>`;
}
function tagChips(list) { return (Array.isArray(list) ? list : []).map(tagChip).join(""); }

// a shop price: what an admin set it to, or the normal one
function priceOf(key, def) { const v = PROFILE && PROFILE.prices && PROFILE.prices[key]; return Number.isFinite(v) ? v : def; }

// ---- skin packs admins make: the skins are known from your account; pictures load only when they're needed
const AP_IMG = {}, apWant = new Set();
let apTimer = null;
function apSkinDef(id, name, rarity) {
  if (SKINS[id] && SKINS[id].pack === "apack" && SKINS[id].name !== "…") return;
  SKINS[id] = { name: name || "…", rarity: rarity || "common", pack: "apack",
    draw: (c, x, y, s, base) => { const i = AP_IMG[id]; if (i && i.complete && i.naturalWidth) c.drawImage(i, x, y, s, s); else { apNeed(id); _fill(c, x, y, s, base || "#90a4ae"); } } };
}
function apNeed(id) {                       // ask for pictures in one go, a moment later
  if (AP_IMG[id] || apWant.has(id) || !/^ap_/.test(id)) return;
  apWant.add(id);
  if (!apTimer) apTimer = setTimeout(() => {
    const ids = [...apWant].filter(k => !AP_IMG[k]); apTimer = null;
    if (!ids.length || typeof api !== "function") return;
    api("apackSkins", { ids }).then(d => {
      Object.entries(d || {}).forEach(([k, v]) => { const im = new Image(); im.src = v.img; AP_IMG[k] = im; if (!SKINS[k] || SKINS[k].name === "…") apSkinDef(k, v.name, (SKINS[k] || {}).rarity); });
      if (typeof PROFILE !== "undefined" && PROFILE && typeof renderInventory === "function" && typeof currentTab !== "undefined" && (currentTab === "inventory" || currentTab === "shop")) { renderInventory(); if (currentTab === "shop") renderShop(); }
    }).catch(() => {});
  }, 150);
}
// called whenever your account arrives: the shop's admin packs, and any of their skins you own
function apFromProfile(p) {
  (p.apacks || []).forEach(q => q.items.forEach(it => apSkinDef(it[0], it[3], it[2])));
  Object.keys(p.skins || {}).filter(k => /^ap_/.test(k)).forEach(k => { if (!SKINS[k]) apSkinDef(k); apNeed(k); });
}
// the Shop: skin packs admins made (in the Skin packs list)
function apackShopHtml(pts) {
  return (PROFILE.apacks || []).map(q => `<div class="pack"><div class="packHead">🎨 <b>${esc(q.name)}</b> <span class="tag">limited</span></div>
    <div class="skinRow">${q.items.map(([sid, pct, r, name]) => `<div class="skinCell"><canvas class="skinprev" data-skin="${sid}" width="46" height="46"></canvas>
      <div class="small">${esc(name)}</div>${rarityTag(r)} <span class="muted small">${pct}%</span></div>`).join("")}</div>
    <button data-buy-apack="${q.id}" ${pts < q.cost ? "disabled" : ""}>Buy · ⭐ ${q.cost}</button></div>`).join("");
}
// the Inventory: your tags (locked ones always show; pick which tradeable ones to wear; 3 in all, WUSS counts)
function tagsInvHtml() {
  const D = PROFILE.tagDefs || {}, lock = PROFILE.tagLock || [], eq = PROFILE.tagEq || [], mine = Object.keys(PROFILE.tags || {}).filter(k => D[k] && PROFILE.tags[k] > 0);
  if (!lock.length && !mine.length && !PROFILE.wuss) return "";
  const room = 3 - (PROFILE.wuss ? 1 : 0) - lock.length;
  return `<h3>🔖 Tags</h3><div class="muted small">Up to 3 show next to your name (tags you can't take off count too). Tradeable tags can be traded like anything else.</div>
    <div class="tagInv">${PROFILE.wuss ? `<div class="tagRow">${wussTag(true)} <span class="muted small">always on</span></div>` : ""}
    ${lock.map(k => `<div class="tagRow">${tagChip(D[k])} <span class="muted small">🔒 always on</span></div>`).join("")}
    ${mine.map(k => `<label class="tagRow"><input type="checkbox" data-tagwear="${k}" ${eq.includes(k) ? "checked" : ""} ${!eq.includes(k) && eq.length >= room ? "disabled" : ""}> ${tagChip(D[k])} <span class="muted small">×${PROFILE.tags[k]} · tradeable</span></label>`).join("")}</div>`;
}
function tagsInvWire() {
  document.querySelectorAll("[data-tagwear]").forEach(c => c.onchange = () => {
    const ids = [...document.querySelectorAll("[data-tagwear]")].filter(x => x.checked).map(x => x.dataset.tagwear);
    api("tagWear", { ids }).then(setProfile).catch(e => { toast(e.message, true); renderInventory(); });
  });
}
