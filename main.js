"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  buildMcpToolSchema: () => buildMcpToolSchema,
  clampRowLimit: () => clampRowLimit,
  default: () => McpBasesQueryServerPlugin,
  parseFilterExpression: () => parseFilterExpression,
  queryBaseRecords: () => queryBaseRecords
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/license/pro-value-card.ts
var TIER2_CUTOFF_MS = Date.parse("2026-12-04T00:00:00Z");
var PRO_VALUE_HEADLINE = "One $29 payment unlocks lifetime Pro across 278+ NoteMods plugins";
var PRO_VALUE_CTA_TEXT = "Unlock lifetime Pro ($29 once)";
var PRO_MONTHLY_CTA_TEXT = "Monthly Pro ($9/mo, cancel anytime)";
var PRO_VALUE_PRICE_LOCK = "Current price is $29 once (next tier $49, final $79) or $9/mo (cancel anytime).";
var PRO_SPONSOR_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565&frequency=one-time";
var PRO_MONTHLY_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564&frequency=recurring";
var PRO_BRAT_CTA_TEXT = "Install 123+ Bases and MCP plugins via BRAT";
var PRO_BRAT_INSTALL_URL = "https://notemods.com/install-now/";
var PRO_TOOLS_URL = "https://notemods.com/tools/";
var PRO_STARTER_VAULT_URL = "https://notemods.com/starter-vault/";
var PRO_GO_BASE_URL = "https://notemods.com/pro/go";
function proValueCardUrl(pluginId, surface = "settings") {
  const p = pluginId.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60) || "site";
  const s = surface.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 32) || "settings";
  return `${PRO_GO_BASE_URL}?p=${p}&s=${s}`;
}
function renderProValueCard(containerEl, options) {
  const card = containerEl.createDiv({
    cls: "pf-pro-value-card",
    attr: { role: "region", "aria-label": "NoteMods Pro upgrade options" }
  });
  card.createEl("p", { text: PRO_VALUE_HEADLINE, cls: "pf-pro-value-card-headline" });
  if (options.proFeatures && options.proFeatures.length > 0) {
    const ul = card.createEl("ul", { cls: "pf-pro-value-card-features" });
    for (const feat of options.proFeatures) {
      ul.createEl("li", { text: feat });
    }
  }
  card.createEl("p", { text: PRO_VALUE_PRICE_LOCK, cls: "pf-pro-value-card-price-lock" });
  const ctaRow = card.createDiv({ cls: "pf-pro-value-card-actions" });
  ctaRow.createEl("a", {
    text: PRO_VALUE_CTA_TEXT,
    cls: "pf-pro-value-card-cta-primary",
    href: PRO_SPONSOR_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  ctaRow.createEl("a", {
    text: PRO_MONTHLY_CTA_TEXT,
    cls: "pf-pro-value-card-cta-secondary",
    href: PRO_MONTHLY_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  ctaRow.createEl("a", {
    text: "Compare all 278+ Pro plugins",
    cls: "pf-pro-value-card-cta",
    href: proValueCardUrl(options.pluginId, options.surface ?? "settings"),
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  card.createEl("p", {
    text: "Activate instantly with GitHub sign-in below after sponsoring. No license keys to copy.",
    cls: "pf-pro-value-card-activate"
  });
  card.createEl("a", {
    text: PRO_BRAT_CTA_TEXT,
    cls: "pf-pro-value-card-brat",
    href: PRO_BRAT_INSTALL_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  return card;
}

// src/core.ts
function matchesEquals(actual, expected) {
  const needle = String(expected).trim().toLowerCase();
  if (Array.isArray(actual)) {
    return actual.some((item) => String(item ?? "").trim().toLowerCase() === needle);
  }
  return String(actual ?? "").trim().toLowerCase() === needle;
}
function matchesContains(actual, expected) {
  const needle = String(expected).trim().toLowerCase();
  if (!needle) return true;
  if (Array.isArray(actual)) {
    return actual.some((item) => String(item ?? "").toLowerCase().includes(needle));
  }
  return String(actual ?? "").toLowerCase().includes(needle);
}
function isMissingValue(value) {
  return value === null || value === void 0 || value === "";
}
function parseFiniteNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}
function compareSortValues(aVal, bVal, dir) {
  const aMissing = isMissingValue(aVal);
  const bMissing = isMissingValue(bVal);
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;
  const aNum = parseFiniteNumber(aVal);
  const bNum = parseFiniteNumber(bVal);
  if (aNum !== null && bNum !== null) {
    return (aNum - bNum) * dir;
  }
  return String(aVal).localeCompare(String(bVal), void 0, { numeric: true }) * dir;
}
function projectRecord(record, fields) {
  if (!Array.isArray(fields) || fields.length === 0) return record;
  const projected = {};
  for (const rawField of fields) {
    const field = String(rawField).trim();
    if (!field) continue;
    if (record.props && Object.prototype.hasOwnProperty.call(record.props, field)) {
      projected[field] = record.props[field];
    }
  }
  return { path: record.path, props: projected };
}
function clampRowLimit(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(1, Math.min(Math.floor(num), 500));
}
function parseFilterExpression(raw) {
  const equals = {};
  const contains = {};
  if (typeof raw !== "string" || !raw.trim()) return { equals, contains };
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!token) continue;
    const tildeIdx = token.indexOf("~");
    const eqIdx = token.indexOf("=");
    if (tildeIdx > 0 && (eqIdx === -1 || tildeIdx < eqIdx)) {
      const key = token.slice(0, tildeIdx).trim();
      const val = token.slice(tildeIdx + 1).trim();
      if (key && val) contains[key] = val;
    } else if (eqIdx > 0) {
      const key = token.slice(0, eqIdx).trim();
      const val = token.slice(eqIdx + 1).trim();
      if (key && val) equals[key] = val;
    }
  }
  return { equals, contains };
}
function queryBaseRecords(records, query) {
  if (!Array.isArray(records)) return [];
  const safeQuery = query ?? {};
  const eq = safeQuery.equals ?? {};
  const contains = safeQuery.contains ?? {};
  const filtered = records.filter((rec) => {
    if (!rec || typeof rec !== "object" || typeof rec.path !== "string") {
      return false;
    }
    for (const [k, expected] of Object.entries(eq)) {
      if (!matchesEquals(rec.props?.[k], expected)) {
        return false;
      }
    }
    for (const [k, expected] of Object.entries(contains)) {
      if (!matchesContains(rec.props?.[k], expected)) {
        return false;
      }
    }
    return true;
  });
  if (safeQuery.sortBy) {
    const key = safeQuery.sortBy;
    const dir = safeQuery.desc ? -1 : 1;
    filtered.sort((a, b) => compareSortValues(a.props?.[key], b.props?.[key], dir));
  }
  const rawOffset = Number(safeQuery.offset ?? 0);
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
  const cap = clampRowLimit(safeQuery.limit, 50);
  return filtered.slice(offset, offset + cap).map((rec) => projectRecord(rec, safeQuery.fields));
}
function buildMcpToolSchema(vaultName) {
  const cleanVault = String(vaultName ?? "").trim() || "Obsidian";
  return {
    name: "query_obsidian_base",
    description: `Query structured YAML rows from ${cleanVault} Bases views`,
    inputSchema: {
      type: "object",
      properties: {
        equals: { type: "object" },
        contains: { type: "object" },
        sortBy: { type: "string" },
        desc: { type: "boolean" },
        offset: { type: "number" },
        limit: { type: "number" },
        fields: { type: "array", items: { type: "string" } }
      }
    }
  };
}

// src/main.ts
var DEFAULT_SETTINGS = { enabled: true, defaultLimit: 50 };
function extractFrontmatterProps(app, file) {
  const cache = app.metadataCache?.getFileCache(file);
  const fm = cache?.frontmatter;
  if (!fm || typeof fm !== "object") return {};
  const clean = {};
  for (const [k, v] of Object.entries(fm)) {
    if (k === "position") continue;
    clean[k] = v;
  }
  return clean;
}
var BasesQueryModal = class extends import_obsidian.Modal {
  constructor(app, plugin, onDispose) {
    super(app);
    this.filterInputEl = null;
    this.sortInputEl = null;
    this.descCheckboxEl = null;
    this.statusEl = null;
    this.resultsEl = null;
    this.lastResults = [];
    this.selectedIndex = -1;
    this.plugin = plugin;
    this.onDispose = onDispose;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("mcp-bqs-modal");
    contentEl.createEl("h2", { text: "MCP Bases Query Server" });
    const form = contentEl.createEl("form", {
      cls: "mcp-bqs-form",
      attr: { role: "search", "aria-label": "Query vault YAML properties" }
    });
    this.filterInputEl = form.createEl("input", {
      type: "text",
      cls: "mcp-bqs-input",
      attr: {
        placeholder: "Filters: status=open, title~review (optional)",
        "aria-label": "Property filters using key=value or key~substring",
        autocomplete: "off"
      }
    });
    const controlsRow = form.createDiv({ cls: "mcp-bqs-controls" });
    this.sortInputEl = controlsRow.createEl("input", {
      type: "text",
      cls: "mcp-bqs-sort-input",
      attr: {
        placeholder: "Sort by property (e.g. priority)",
        "aria-label": "Sort by YAML property name",
        autocomplete: "off"
      }
    });
    const descLabel = controlsRow.createEl("label", { cls: "mcp-bqs-desc-label" });
    this.descCheckboxEl = descLabel.createEl("input", {
      type: "checkbox",
      attr: { "aria-label": "Sort descending" }
    });
    descLabel.createSpan({ text: "Desc" });
    controlsRow.createEl("button", {
      type: "submit",
      text: "Run query",
      cls: "mod-cta",
      attr: { "aria-label": "Run Bases property query" }
    });
    const copyBtn = controlsRow.createEl("button", {
      type: "button",
      text: "Copy JSON",
      attr: { "aria-label": "Copy query results as JSON" }
    });
    this.statusEl = contentEl.createDiv({
      cls: "mcp-bqs-status",
      attr: { role: "status", "aria-live": "polite" }
    });
    this.resultsEl = contentEl.createDiv({
      cls: "mcp-bqs-results",
      attr: { role: "listbox", "aria-label": "Matching Base records" }
    });
    form.addEventListener("submit", (evt) => {
      evt.preventDefault();
      this.runQuery();
    });
    copyBtn.addEventListener("click", () => {
      void this.copyResultsJson();
    });
    const handleKeyNav = (evt) => {
      if (evt.key === "ArrowDown" && this.lastResults.length > 0) {
        evt.preventDefault();
        this.moveSelection(1);
      } else if (evt.key === "ArrowUp" && this.lastResults.length > 0) {
        evt.preventDefault();
        this.moveSelection(-1);
      } else if (evt.key === "Enter" && this.selectedIndex >= 0 && this.lastResults[this.selectedIndex]) {
        evt.preventDefault();
        void this.openRecord(this.lastResults[this.selectedIndex]);
      }
    };
    this.filterInputEl.addEventListener("keydown", handleKeyNav);
    this.sortInputEl.addEventListener("keydown", handleKeyNav);
    this.runQuery();
    this.filterInputEl.focus();
  }
  moveSelection(delta) {
    if (this.lastResults.length === 0) return;
    const next = this.selectedIndex < 0 ? delta > 0 ? 0 : this.lastResults.length - 1 : (this.selectedIndex + delta + this.lastResults.length) % this.lastResults.length;
    this.selectedIndex = next;
    this.updateSelectionHighlight();
  }
  updateSelectionHighlight() {
    if (!this.resultsEl) return;
    const items = Array.from(this.resultsEl.querySelectorAll('[role="option"]'));
    items.forEach((el, idx) => {
      const isSelected = idx === this.selectedIndex;
      el.toggleClass("is-selected", isSelected);
      el.setAttr("aria-selected", isSelected ? "true" : "false");
      if (isSelected) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }
  runQuery() {
    if (!this.resultsEl || !this.statusEl) return;
    this.resultsEl.empty();
    this.selectedIndex = -1;
    const files = this.app.vault?.getMarkdownFiles?.() ?? [];
    const records = [];
    for (const file of files) {
      if (!file || typeof file.path !== "string") continue;
      try {
        const props = extractFrontmatterProps(this.app, file);
        if (Object.keys(props).length > 0) {
          records.push({ path: file.path, props });
        }
      } catch {
      }
    }
    const { equals, contains } = parseFilterExpression(this.filterInputEl?.value ?? "");
    const sortBy = (this.sortInputEl?.value ?? "").trim() || void 0;
    const desc = Boolean(this.descCheckboxEl?.checked);
    const limit = clampRowLimit(this.plugin.settings.defaultLimit, 50);
    const results = queryBaseRecords(records, { equals, contains, sortBy, desc, limit });
    this.lastResults = results;
    if (results.length === 0) {
      this.statusEl.setText(
        `0 matching notes out of ${records.length} notes with YAML properties (limit ${limit}).`
      );
      return;
    }
    this.statusEl.setText(
      `Showing ${results.length} matching note${results.length === 1 ? "" : "s"} (limit ${limit}). Use Arrow keys and Enter to open.`
    );
    results.forEach((rec, idx) => {
      const row = this.resultsEl.createEl("button", {
        type: "button",
        cls: "mcp-bqs-result-item",
        attr: {
          role: "option",
          "aria-selected": "false",
          "aria-label": `Open ${rec.path}`
        }
      });
      row.createDiv({ text: rec.path, cls: "mcp-bqs-result-path" });
      const previewPairs = Object.entries(rec.props).slice(0, 4).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v ?? "")}`).join(" | ");
      if (previewPairs) {
        row.createDiv({ text: previewPairs, cls: "mcp-bqs-result-props" });
      }
      row.addEventListener("click", () => {
        void this.openRecord(rec);
      });
      row.addEventListener("focus", () => {
        this.selectedIndex = idx;
        this.updateSelectionHighlight();
      });
    });
  }
  async copyResultsJson() {
    const payload = JSON.stringify(this.lastResults, null, 2);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        this.statusEl?.setText(`Copied ${this.lastResults.length} JSON row${this.lastResults.length === 1 ? "" : "s"} to clipboard.`);
        new import_obsidian.Notice("Copied Bases query JSON to clipboard.");
        return;
      }
    } catch {
    }
    this.statusEl?.setText("Clipboard write is unavailable in this environment.");
    new import_obsidian.Notice("Clipboard write is unavailable.");
  }
  async openRecord(rec) {
    try {
      await this.app.workspace.openLinkText(rec.path, "", false);
      this.close();
    } catch {
      new import_obsidian.Notice(`Could not open ${rec.path}.`);
    }
  }
  onClose() {
    this.lastResults = [];
    this.selectedIndex = -1;
    this.filterInputEl = null;
    this.sortInputEl = null;
    this.descCheckboxEl = null;
    this.statusEl = null;
    this.resultsEl = null;
    this.contentEl.empty();
    this.onDispose();
  }
};
var McpBasesQueryServerPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    this.activeModal = null;
  }
  async onload() {
    const loaded = await this.loadData();
    const merged = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === "object" ? loaded : {});
    merged.defaultLimit = clampRowLimit(merged.defaultLimit, DEFAULT_SETTINGS.defaultLimit);
    this.settings = merged;
    this.addCommand({
      id: "run-mcp-bases-query-server",
      name: "Open MCP Bases Query Server",
      callback: () => {
        this.openQueryModal();
      }
    });
    this.addCommand({
      id: "copy-mcp-bases-tool-schema",
      name: "Copy MCP Bases tool schema JSON",
      callback: async () => {
        const vaultName = this.app.vault?.getName?.() ?? "Obsidian";
        const schemaJson = JSON.stringify(buildMcpToolSchema(vaultName), null, 2);
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(schemaJson);
            new import_obsidian.Notice("Copied MCP Bases tool schema to clipboard.");
            return;
          }
        } catch {
        }
        new import_obsidian.Notice("MCP Bases tool schema generated.");
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  openQueryModal() {
    if (this.activeModal) {
      this.activeModal.close();
    }
    this.activeModal = new BasesQueryModal(this.app, this, () => {
      this.activeModal = null;
    });
    this.activeModal.open();
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  onunload() {
    if (this.activeModal) {
      this.activeModal.close();
      this.activeModal = null;
    }
    this.settings = { ...DEFAULT_SETTINGS };
  }
};
var SettingsTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "MCP Bases Query Server" });
    const limitStatusEl = containerEl.createDiv({
      cls: "mcp-bqs-settings-status",
      attr: { role: "status", "aria-live": "polite" }
    });
    const updateLimitStatus = (rawInput, applied) => {
      const trimmed = rawInput.trim();
      const numeric = Number(trimmed);
      if (trimmed !== "" && (!Number.isFinite(numeric) || numeric < 1 || numeric > 500)) {
        limitStatusEl.setText(`Clamped row limit to ${applied} (allowed range is 1 to 500).`);
      } else {
        limitStatusEl.setText(`Active default row limit: ${applied} rows per query.`);
      }
    };
    new import_obsidian.Setting(containerEl).setName("Default row limit").setDesc("Maximum rows returned per MCP Bases query when no limit is provided (1 to 500).").addText((text) => {
      text.inputEl.setAttr("aria-label", "Default row limit for MCP Bases queries");
      return text.setPlaceholder("50").setValue(String(this.plugin.settings.defaultLimit)).onChange(async (value) => {
        const clamped = clampRowLimit(value, 50);
        this.plugin.settings.defaultLimit = clamped;
        updateLimitStatus(value, clamped);
        await this.plugin.saveSettings();
      });
    });
    containerEl.appendChild(limitStatusEl);
    updateLimitStatus(String(this.plugin.settings.defaultLimit), this.plugin.settings.defaultLimit);
    renderProValueCard(containerEl, {
      pluginId: "mcp-bases-query-server",
      surface: "settings",
      proFeatures: [
        "Filter and sort multi-property Base queries over MCP",
        "Enforce read-only schema caps and row limits per agent",
        "Export live MCP tool schemas for Cursor and Windsurf"
      ]
    });
    const links = containerEl.createDiv({ cls: "pf-notemods-links" });
    links.createEl("a", {
      text: "Free Obsidian web tools",
      href: PRO_TOOLS_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Starter vaults",
      href: PRO_STARTER_VAULT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Monthly option ($9/mo, cancel anytime)",
      href: PRO_MONTHLY_CHECKOUT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
  }
};
