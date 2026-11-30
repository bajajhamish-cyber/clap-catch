// ======================================================================
//  unlocks.js: new players unlock things as they level up (the list is
//  UNLOCKS in shared.js; the server checks every one of these too).
//  Players who had an account before this update have everything, so
//  for them none of this shows.
// ======================================================================
const TAB_LOCK = { friends: "friends", board: "board", trade: "trade", platinum: "platinum", risk: "risk", leaders: "leaders", limited: "limited" };
const MODE_LOCK = { casual: "private", story: "story" };

// 0 = you can use it, otherwise the level it unlocks at
function lk(key) { return PROFILE && PROFILE.lvGate ? lockedAt({ lvGate: true, lv: { level: PROFILE.lvLevel || 1 } }, key) : 0; }
function lockTag(key) { const at = lk(key); return at ? `<span class="lockTag">🔒 Level ${at}</span>` : ""; }

// the page you see when you click a tab that's still locked
function showLockedTab(key) {
  const u = UNLOCKS[key], at = lk(key), lv = PROFILE.lvLevel || 1;
  document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-locked");
  el("lockedBox").innerHTML = `<div class="card lockCard">
    <div class="lockBig">${u.icon}</div>
    <h2>${esc(u.name)}</h2>
    <p class="muted">${esc(u.desc)}</p>
    <div class="lockLevel">🔒 Unlocks at <b>level ${at}</b>. You're level ${lv}.</div>
    <button type="button" id="lockGoLevel">See your level quests</button></div>`;
  el("lockGoLevel").onclick = () => document.querySelector('.tabs button[data-tab="level"]').click();
}

// marks everything that's still locked (called every time the page redraws)
function applyLocks() {
  if (!PROFILE) return;
  document.querySelectorAll(".tabs button[data-tab]").forEach(b => {
    const key = TAB_LOCK[b.dataset.tab], at = key ? lk(key) : 0;
    b.classList.toggle("locked", !!at);
    b.title = at ? `Unlocks at level ${at}` : "";
  });
  document.querySelectorAll(".mode[data-mode]").forEach(m => {
    const key = MODE_LOCK[m.dataset.mode], at = key ? lk(key) : 0;
    m.classList.toggle("locked", !!at);
    let tag = m.querySelector(".lockTag");
    if (at && !tag) { tag = document.createElement("span"); tag.className = "lockTag"; m.querySelector("h3").appendChild(tag); }
    if (tag) { if (at) tag.textContent = `🔒 Level ${at}`; else tag.remove(); }
  });
  [["H", "grindH"], ["S", "grindS"]].forEach(([g, key]) => {
    const b = document.querySelector(`[data-grind="${g}"]`); if (!b) return;
    const at = lk(key);
    b.disabled = !!at; b.classList.toggle("locked", !!at);
    let tag = b.querySelector(".lockTag");
    if (at && !tag) { tag = document.createElement("span"); tag.className = "lockTag"; b.appendChild(tag); }
    if (tag) { if (at) tag.textContent = `🔒 Level ${at}`; else tag.remove(); }
  });
  // private rooms (and Casual) are level 2
  const pAt = lk("private");
  el("privateBox").classList.toggle("isLocked", !!pAt);
  el("privateLock").innerHTML = pAt ? `🔒 <b>Private rooms</b> (play with friends using a room code) unlock at <b>level ${pAt}</b>.` : "";
  // the Daily Pool (Board tab) and Diamond (Platinum tab) unlock later than their tabs
  const poolAt = lk("pool"), pool = document.querySelector(".poolCard");
  if (pool) { pool.classList.toggle("lockedCard", !!poolAt); pool.dataset.lock = poolAt ? `🔒 The Daily Pool unlocks at level ${poolAt}` : ""; }
  const diaAt = lk("diamond");
  if (diaAt && el("diaList")) el("diaList").innerHTML = `<div class="card muted">🔒 Diamond unlocks at level ${diaAt}.</div>`;
  renderUnlockRoad();
}

// the Level tab: everything you unlock on the way to level 12
function renderUnlockRoad() {
  const box = el("unlockRoad"); if (!box) return;
  if (!PROFILE || !PROFILE.lvGate) { box.innerHTML = ""; return; }
  const lv = PROFILE.lvLevel || 1;
  if (lv >= UNLOCK_MAX) { box.innerHTML = `<div class="card small">🎉 You've unlocked everything you can get from levels. Story mode bosses still have their own rewards.</div>`; return; }
  let h = `<div class="card unlockRoad"><h3 style="margin-top:0">What you unlock</h3><div class="muted small" style="margin-bottom:10px">Level up to open more of the game. By level ${UNLOCK_MAX} you have it all. (Story mode rewards come from beating its bosses.)</div>`;
  for (let L = 1; L <= UNLOCK_MAX; L++) {
    const list = unlocksAt(L); if (!list.length) continue;
    const state = L <= lv ? "got" : L === lv + 1 ? "next" : "later";
    h += `<div class="roadRow ${state}"><div class="roadLv">${state === "got" ? "✓" : L}</div><div class="roadItems">${list.map(u => `<span class="roadItem">${u.icon} ${esc(u.name)}</span>`).join("")}</div>${state === "next" ? `<span class="roadNext">next</span>` : ""}</div>`;
  }
  box.innerHTML = h + `</div>`;
}

// after levelling up: what just opened
function showUnlocked(level, keys) {
  if (!keys || !keys.length) return;
  const list = keys.map(k => UNLOCKS[k]).filter(Boolean);
  el("unlockList").innerHTML = list.map(u => `<div class="unlockItem"><span class="unlockIcon">${u.icon}</span><div><b>${esc(u.name)}</b>${u.desc ? `<div class="muted small">${esc(u.desc)}</div>` : ""}</div></div>`).join("");
  el("unlockTitle").textContent = `Level ${level}!`;
  el("unlockModal").style.display = "flex";
  if (typeof sfx === "function") sfx("unlock");
}
