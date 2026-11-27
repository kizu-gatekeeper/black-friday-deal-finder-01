// DealVerdict app logic (ES module, no dependencies, no network calls).
// Renders the deal grid from data.js, wires search + category/store/discount
// filters + sorting, and shows one deal's detail page on #/deal/<id> routes.

import { deals, VERDICTS, CATEGORIES, STORES, CHECKED_LABEL } from "./data.js";

const app = document.getElementById("app");
const statsEl = document.getElementById("stats");
const searchEl = document.getElementById("search");
const storeEl = document.getElementById("store");
const discountEl = document.getElementById("min-discount");
const sortEl = document.getElementById("sort");
const realOnlyEl = document.getElementById("real-only");
const chipsEl = document.getElementById("categories");
const countEl = document.getElementById("result-count");

const state = { query: "", category: "All", store: "All", minDiscount: 0, sort: "discount", realOnly: false };

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

function saved(deal) {
  return deal.was - deal.price;
}

function verdictClass(verdict) {
  return { "NEW LOW": "v-new", "GREAT DEAL": "v-great", "FAIR DEAL": "v-fair", "THIN CUT": "v-thin" }[verdict] ?? "v-fair";
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// --- Header stats -----------------------------------------------------------

function renderStats() {
  const total = deals.length;
  const newLows = deals.filter((d) => d.verdict === "NEW LOW").length;
  const best = deals.reduce((a, b) => (pct(b) > pct(a) ? b : a), deals[0]);
  const totalSaved = deals.reduce((sum, d) => sum + saved(d), 0);
  const stores = new Set(deals.map((d) => d.store)).size;
  statsEl.innerHTML = `
    <div><dt>Deals checked</dt><dd>${total}</dd></div>
    <div><dt>New lows</dt><dd>${newLows}</dd></div>
    <div><dt>Deepest cut</dt><dd>${pct(best)}<span class="unit">% off</span></dd></div>
    <div><dt>Total savings if you bought one of each</dt><dd>${money(totalSaved)}</dd></div>
    <div><dt>Stores</dt><dd>${stores}</dd></div>`;
}

// --- Filters ----------------------------------------------------------------

function fillSelects() {
  storeEl.innerHTML = STORES.map(
    (s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`,
  ).join("");
  chipsEl.innerHTML = CATEGORIES.map(
    (c) =>
      `<button type="button" class="chip" data-category="${escapeHtml(c)}" aria-pressed="${c === state.category}">${escapeHtml(c)}</button>`,
  ).join("");
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  let list = deals.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (pct(d) < state.minDiscount) return false;
    if (state.realOnly && !["NEW LOW", "GREAT DEAL"].includes(d.verdict)) return false;
    if (q) {
      const hay = `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const by = {
    discount: (a, b) => pct(b) - pct(a) || saved(b) - saved(a),
    saved: (a, b) => saved(b) - saved(a),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    name: (a, b) => a.title.localeCompare(b.title),
  }[state.sort];
  return list.sort(by);
}

// --- Views ------------------------------------------------------------------

function dealCard(d) {
  return `<li class="deal">
    <div class="deal-top">
      <span class="store-tag">${escapeHtml(d.store)}</span>
      <span class="category-tag">${escapeHtml(d.category)}</span>
    </div>
    <h2><a href="#/deal/${escapeHtml(d.id)}">${escapeHtml(d.title)}</a></h2>
    <div class="price-row">
      <span class="price-now">${money(d.price)}</span>
      <span class="price-was">${money(d.was)}</span>
      <span class="price-off">${pct(d)}% off</span>
    </div>
    <p class="saved-line">You save <strong>${money(saved(d))}</strong></p>
    <span class="badge ${verdictClass(d.verdict)}">${escapeHtml(VERDICTS[d.verdict].label)}</span>
    <p class="evidence">${escapeHtml(d.evidence)}</p>
    <p class="deal-meta">Checked ${escapeHtml(CHECKED_LABEL)}<span class="source">Source: ${escapeHtml(d.source)}</span></p>
    <div class="deal-actions">
      <a class="btn" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">View at ${escapeHtml(d.store)}</a>
      <a class="btn btn-ghost" href="#/deal/${escapeHtml(d.id)}">Why this verdict</a>
    </div>
  </li>`;
}

function renderGrid() {
  const list = filteredDeals();
  countEl.textContent =
    list.length === deals.length
      ? `Showing all ${list.length} deals, checked ${CHECKED_LABEL}.`
      : `Showing ${list.length} of ${deals.length} deals.`;
  if (list.length === 0) {
    app.innerHTML = `<div class="empty">
      <p>No deals match those filters.</p>
      <button type="button" id="reset-filters">Clear all filters</button>
    </div>`;
    document.getElementById("reset-filters").addEventListener("click", () => {
      state.query = "";
      state.category = "All";
      state.store = "All";
      state.minDiscount = 0;
      state.realOnly = false;
      searchEl.value = "";
      storeEl.value = "All";
      discountEl.value = "0";
      realOnlyEl.checked = false;
      syncChips();
      renderGrid();
    });
    return;
  }
  app.innerHTML = `<ul class="deal-grid">${list.map(dealCard).join("")}</ul>`;
}

function renderDetail(id) {
  const d = deals.find((x) => x.id === id);
  if (!d) {
    app.innerHTML = `<div class="empty"><p>That deal is not on this board.</p><p><a href="#/">Back to all deals</a></p></div>`;
    return;
  }
  const v = VERDICTS[d.verdict];
  app.innerHTML = `<article class="detail">
    <a class="back" href="#/">&larr; All deals</a>
    <div class="detail-card">
      <div class="deal-top">
        <span class="store-tag">${escapeHtml(d.store)}</span>
        <span class="category-tag">${escapeHtml(d.category)}</span>
      </div>
      <h2>${escapeHtml(d.title)}</h2>
      <div class="price-row">
        <span class="price-now">${money(d.price)}</span>
        <span class="price-was">${money(d.was)}</span>
        <span class="price-off">${pct(d)}% off</span>
      </div>
      <p class="saved-line">You save <strong>${money(saved(d))}</strong> against the usual price of ${money(d.was)}.</p>
      <span class="badge ${verdictClass(d.verdict)}">${escapeHtml(v.label)}</span>
      <p class="evidence">${escapeHtml(d.evidence)}</p>
      <table class="fact-table">
        <tr><th>Verdict</th><td><strong>${escapeHtml(v.label)}</strong> — ${escapeHtml(v.blurb)}</td></tr>
        <tr><th>Sale price</th><td>${money(d.price)} at ${escapeHtml(d.store)}</td></tr>
        <tr><th>Usual price</th><td>${money(d.was)} (${pct(d)}% off, ${money(saved(d))} saved)</td></tr>
        <tr><th>Price checked</th><td>${escapeHtml(CHECKED_LABEL)}</td></tr>
        <tr><th>Where the price was read</th><td>${escapeHtml(d.source)}</td></tr>
      </table>
      <p class="deal-meta">Prices move during Black Friday. The price at checkout is the price that counts — if it has moved, the verdict above no longer applies.</p>
      <div class="deal-actions">
        <a class="btn" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">View at ${escapeHtml(d.store)}</a>
        <a class="btn btn-ghost" href="#/">Back to all deals</a>
      </div>
    </div>
  </article>`;
  window.scrollTo({ top: 0 });
}

// --- Routing + wiring -------------------------------------------------------

function route() {
  const match = location.hash.match(/^#\/deal\/([\w-]+)$/);
  if (match) renderDetail(match[1]);
  else renderGrid();
}

function syncChips() {
  for (const chip of chipsEl.querySelectorAll(".chip")) {
    chip.setAttribute("aria-pressed", String(chip.dataset.category === state.category));
  }
}

searchEl.addEventListener("input", () => { state.query = searchEl.value; renderGrid(); });
storeEl.addEventListener("change", () => { state.store = storeEl.value; renderGrid(); });
discountEl.addEventListener("change", () => { state.minDiscount = Number(discountEl.value); renderGrid(); });
sortEl.addEventListener("change", () => { state.sort = sortEl.value; renderGrid(); });
realOnlyEl.addEventListener("change", () => { state.realOnly = realOnlyEl.checked; renderGrid(); });
chipsEl.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  state.category = chip.dataset.category;
  syncChips();
  renderGrid();
});
window.addEventListener("hashchange", route);

fillSelects();
renderStats();
route();
