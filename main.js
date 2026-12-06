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
  default: () => McpBasesQueryServerPlugin,
  queryBaseRecords: () => queryBaseRecords
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/license/pro-value-card.ts
var TIER2_CUTOFF_MS = Date.parse("2026-12-04T00:00:00Z");
var PRO_VALUE_HEADLINE = "One $29 payment unlocks lifetime Pro across 260+ NoteMods plugins";
var PRO_VALUE_CTA_TEXT = "Unlock lifetime Pro ($29 once)";
var PRO_VALUE_PRICE_LOCK = "Current price is $29 once (next tier $49, final $79) or $9 a month.";
var PRO_SPONSOR_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565";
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
  const card = containerEl.createDiv({ cls: "pf-pro-value-card" });
  card.createEl("p", { text: PRO_VALUE_HEADLINE, cls: "pf-pro-value-card-headline" });
  if (options.proFeatures && options.proFeatures.length > 0) {
    const ul = card.createEl("ul", { cls: "pf-pro-value-card-features" });
    for (const feat of options.proFeatures) {
      ul.createEl("li", { text: feat });
    }
  }
  card.createEl("p", { text: PRO_VALUE_PRICE_LOCK, cls: "pf-pro-value-card-price-lock" });
  card.createEl("a", {
    text: PRO_VALUE_CTA_TEXT,
    cls: "pf-pro-value-card-cta-primary",
    href: PRO_SPONSOR_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  card.createEl("a", {
    text: "Compare all 260+ Pro plugins",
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
function queryBaseRecords(records, query) {
  if (!Array.isArray(records)) return [];
  const safeQuery = query ?? {};
  const eq = safeQuery.equals ?? {};
  const contains = safeQuery.contains ?? {};
  const filtered = records.filter((rec) => {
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
  const rawLimit = Number(safeQuery.limit ?? 50);
  const cap = Math.max(1, Math.min(Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 50, 500));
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
var McpBasesQueryServerPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
  }
  async onload() {
    const loaded = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === "object" ? loaded : {});
    this.addCommand({
      id: "run-mcp-bases-query-server",
      name: "Open MCP Bases Query Server",
      callback: () => {
        new import_obsidian.Notice("MCP Bases Query Server is ready in your vault.");
      }
    });
    this.addCommand({
      id: "copy-mcp-bases-tool-schema",
      name: "Copy MCP Bases tool schema JSON",
      callback: async () => {
        const schemaJson = JSON.stringify(buildMcpToolSchema(this.app.vault.getName()), null, 2);
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(schemaJson);
          new import_obsidian.Notice("Copied MCP Bases tool schema to clipboard.");
        } else {
          new import_obsidian.Notice("MCP Bases tool schema generated.");
        }
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  onunload() {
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
    new import_obsidian.Setting(containerEl).setName("Default row limit").setDesc("Maximum rows returned per MCP Bases query when no limit is provided (1 to 500).").addText(
      (text) => text.setPlaceholder("50").setValue(String(this.plugin.settings.defaultLimit)).onChange(async (value) => {
        const parsed = Math.max(1, Math.min(Number(value) || 50, 500));
        this.plugin.settings.defaultLimit = Math.floor(parsed);
        await this.plugin.saveSettings();
      })
    );
    renderProValueCard(containerEl, {
      pluginId: "mcp-bases-query-server",
      surface: "settings",
      proFeatures: ["Filter and sort multi-property Base queries over MCP", "Enforce read-only schema caps and row limits per agent", "Export live MCP tool schemas for Cursor and Windsurf"]
    });
    const links = containerEl.createDiv({ cls: "pf-notemods-links" });
    links.createEl("a", { text: "Free Obsidian web tools", href: PRO_TOOLS_URL });
    links.createEl("span", { text: " | " });
    links.createEl("a", { text: "Starter vaults", href: PRO_STARTER_VAULT_URL });
    links.createEl("span", { text: " | " });
    links.createEl("a", { text: "Monthly option ($9)", href: PRO_MONTHLY_CHECKOUT_URL });
  }
};
