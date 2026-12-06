import { App, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import {
	renderProValueCard,
	PRO_TOOLS_URL,
	PRO_STARTER_VAULT_URL,
	PRO_MONTHLY_CHECKOUT_URL,
} from './license/pro-value-card';
import {
	BaseRecord,
	buildMcpToolSchema,
	clampRowLimit,
	parseFilterExpression,
	queryBaseRecords,
} from './core';
export * from './core';

interface PluginSettings {
	enabled: boolean;
	defaultLimit: number;
}

const DEFAULT_SETTINGS: PluginSettings = { enabled: true, defaultLimit: 50 };

function extractFrontmatterProps(app: App, file: TFile): Record<string, unknown> {
	const cache = app.metadataCache?.getFileCache(file);
	const fm = cache?.frontmatter;
	if (!fm || typeof fm !== 'object') return {};
	const clean: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(fm)) {
		if (k === 'position') continue;
		clean[k] = v;
	}
	return clean;
}

class BasesQueryModal extends Modal {
	private plugin: McpBasesQueryServerPlugin;
	private onDispose: () => void;
	private filterInputEl: HTMLInputElement | null = null;
	private sortInputEl: HTMLInputElement | null = null;
	private descCheckboxEl: HTMLInputElement | null = null;
	private statusEl: HTMLElement | null = null;
	private resultsEl: HTMLElement | null = null;
	private lastResults: BaseRecord[] = [];
	private selectedIndex = -1;

	constructor(app: App, plugin: McpBasesQueryServerPlugin, onDispose: () => void) {
		super(app);
		this.plugin = plugin;
		this.onDispose = onDispose;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('mcp-bqs-modal');

		contentEl.createEl('h2', { text: 'MCP Bases Query Server' });

		const form = contentEl.createEl('form', {
			cls: 'mcp-bqs-form',
			attr: { role: 'search', 'aria-label': 'Query vault YAML properties' },
		});

		this.filterInputEl = form.createEl('input', {
			type: 'text',
			cls: 'mcp-bqs-input',
			attr: {
				placeholder: 'Filters: status=open, title~review (optional)',
				'aria-label': 'Property filters using key=value or key~substring',
				autocomplete: 'off',
			},
		});

		const controlsRow = form.createDiv({ cls: 'mcp-bqs-controls' });
		this.sortInputEl = controlsRow.createEl('input', {
			type: 'text',
			cls: 'mcp-bqs-sort-input',
			attr: {
				placeholder: 'Sort by property (e.g. priority)',
				'aria-label': 'Sort by YAML property name',
				autocomplete: 'off',
			},
		});

		const descLabel = controlsRow.createEl('label', { cls: 'mcp-bqs-desc-label' });
		this.descCheckboxEl = descLabel.createEl('input', {
			type: 'checkbox',
			attr: { 'aria-label': 'Sort descending' },
		});
		descLabel.createSpan({ text: 'Desc' });

		controlsRow.createEl('button', {
			type: 'submit',
			text: 'Run query',
			cls: 'mod-cta',
			attr: { 'aria-label': 'Run Bases property query' },
		});

		const copyBtn = controlsRow.createEl('button', {
			type: 'button',
			text: 'Copy JSON',
			attr: { 'aria-label': 'Copy query results as JSON' },
		});

		this.statusEl = contentEl.createDiv({
			cls: 'mcp-bqs-status',
			attr: { role: 'status', 'aria-live': 'polite' },
		});

		this.resultsEl = contentEl.createDiv({
			cls: 'mcp-bqs-results',
			attr: { role: 'listbox', 'aria-label': 'Matching Base records' },
		});

		form.addEventListener('submit', (evt) => {
			evt.preventDefault();
			this.runQuery();
		});

		copyBtn.addEventListener('click', () => {
			void this.copyResultsJson();
		});

		const handleKeyNav = (evt: KeyboardEvent): void => {
			if (evt.key === 'ArrowDown' && this.lastResults.length > 0) {
				evt.preventDefault();
				this.moveSelection(1);
			} else if (evt.key === 'ArrowUp' && this.lastResults.length > 0) {
				evt.preventDefault();
				this.moveSelection(-1);
			} else if (evt.key === 'Enter' && this.selectedIndex >= 0 && this.lastResults[this.selectedIndex]) {
				evt.preventDefault();
				void this.openRecord(this.lastResults[this.selectedIndex]);
			}
		};

		this.filterInputEl.addEventListener('keydown', handleKeyNav);
		this.sortInputEl.addEventListener('keydown', handleKeyNav);

		this.runQuery();
		this.filterInputEl.focus();
	}

	private moveSelection(delta: number): void {
		if (this.lastResults.length === 0) return;
		const next =
			this.selectedIndex < 0
				? delta > 0
					? 0
					: this.lastResults.length - 1
				: (this.selectedIndex + delta + this.lastResults.length) % this.lastResults.length;
		this.selectedIndex = next;
		this.updateSelectionHighlight();
	}

	private updateSelectionHighlight(): void {
		if (!this.resultsEl) return;
		const items = Array.from(this.resultsEl.querySelectorAll<HTMLElement>('[role="option"]'));
		items.forEach((el, idx) => {
			const isSelected = idx === this.selectedIndex;
			el.toggleClass('is-selected', isSelected);
			el.setAttr('aria-selected', isSelected ? 'true' : 'false');
			if (isSelected) {
				el.scrollIntoView({ block: 'nearest' });
			}
		});
	}

	private runQuery(): void {
		if (!this.resultsEl || !this.statusEl) return;
		this.resultsEl.empty();
		this.selectedIndex = -1;

		const files = this.app.vault?.getMarkdownFiles?.() ?? [];
		const records: BaseRecord[] = [];
		for (const file of files) {
			if (!file || typeof file.path !== 'string') continue;
			try {
				const props = extractFrontmatterProps(this.app, file);
				if (Object.keys(props).length > 0) {
					records.push({ path: file.path, props });
				}
			} catch {
				// Skip unreadable cache entries cleanly.
			}
		}

		const { equals, contains } = parseFilterExpression(this.filterInputEl?.value ?? '');
		const sortBy = (this.sortInputEl?.value ?? '').trim() || undefined;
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
			`Showing ${results.length} matching note${results.length === 1 ? '' : 's'} (limit ${limit}). Use Arrow keys and Enter to open.`
		);

		results.forEach((rec, idx) => {
			const row = this.resultsEl!.createEl('button', {
				type: 'button',
				cls: 'mcp-bqs-result-item',
				attr: {
					role: 'option',
					'aria-selected': 'false',
					'aria-label': `Open ${rec.path}`,
				},
			});
			row.createDiv({ text: rec.path, cls: 'mcp-bqs-result-path' });
			const previewPairs = Object.entries(rec.props)
				.slice(0, 4)
				.map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v ?? '')}`)
				.join(' | ');
			if (previewPairs) {
				row.createDiv({ text: previewPairs, cls: 'mcp-bqs-result-props' });
			}
			row.addEventListener('click', () => {
				void this.openRecord(rec);
			});
			row.addEventListener('focus', () => {
				this.selectedIndex = idx;
				this.updateSelectionHighlight();
			});
		});
	}

	private async copyResultsJson(): Promise<void> {
		const payload = JSON.stringify(this.lastResults, null, 2);
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(payload);
				this.statusEl?.setText(`Copied ${this.lastResults.length} JSON row${this.lastResults.length === 1 ? '' : 's'} to clipboard.`);
				new Notice('Copied Bases query JSON to clipboard.');
				return;
			}
		} catch {
			// Fall through to fallback message.
		}
		this.statusEl?.setText('Clipboard write is unavailable in this environment.');
		new Notice('Clipboard write is unavailable.');
	}

	private async openRecord(rec: BaseRecord): Promise<void> {
		try {
			await this.app.workspace.openLinkText(rec.path, '', false);
			this.close();
		} catch {
			new Notice(`Could not open ${rec.path}.`);
		}
	}

	onClose(): void {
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
}

export default class McpBasesQueryServerPlugin extends Plugin {
	settings: PluginSettings = { ...DEFAULT_SETTINGS };
	private activeModal: BasesQueryModal | null = null;

	async onload(): Promise<void> {
		const loaded = await this.loadData();
		const merged = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === 'object' ? loaded : {});
		merged.defaultLimit = clampRowLimit(merged.defaultLimit, DEFAULT_SETTINGS.defaultLimit);
		this.settings = merged;

		this.addCommand({
			id: 'run-mcp-bases-query-server',
			name: 'Open MCP Bases Query Server',
			callback: () => {
				this.openQueryModal();
			},
		});
		this.addCommand({
			id: 'copy-mcp-bases-tool-schema',
			name: 'Copy MCP Bases tool schema JSON',
			callback: async () => {
				const vaultName = this.app.vault?.getName?.() ?? 'Obsidian';
				const schemaJson = JSON.stringify(buildMcpToolSchema(vaultName), null, 2);
				try {
					if (navigator.clipboard?.writeText) {
						await navigator.clipboard.writeText(schemaJson);
						new Notice('Copied MCP Bases tool schema to clipboard.');
						return;
					}
				} catch {
					// Fall through to notice.
				}
				new Notice('MCP Bases tool schema generated.');
			},
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}

	private openQueryModal(): void {
		if (this.activeModal) {
			this.activeModal.close();
		}
		this.activeModal = new BasesQueryModal(this.app, this, () => {
			this.activeModal = null;
		});
		this.activeModal.open();
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	onunload(): void {
		if (this.activeModal) {
			this.activeModal.close();
			this.activeModal = null;
		}
		this.settings = { ...DEFAULT_SETTINGS };
	}
}

class SettingsTab extends PluginSettingTab {
	plugin: McpBasesQueryServerPlugin;

	constructor(app: App, plugin: McpBasesQueryServerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl('h2', { text: 'MCP Bases Query Server' });

		const limitStatusEl = containerEl.createDiv({
			cls: 'mcp-bqs-settings-status',
			attr: { role: 'status', 'aria-live': 'polite' },
		});

		const updateLimitStatus = (rawInput: string, applied: number): void => {
			const trimmed = rawInput.trim();
			const numeric = Number(trimmed);
			if (trimmed !== '' && (!Number.isFinite(numeric) || numeric < 1 || numeric > 500)) {
				limitStatusEl.setText(`Clamped row limit to ${applied} (allowed range is 1 to 500).`);
			} else {
				limitStatusEl.setText(`Active default row limit: ${applied} rows per query.`);
			}
		};

		new Setting(containerEl)
			.setName('Default row limit')
			.setDesc('Maximum rows returned per MCP Bases query when no limit is provided (1 to 500).')
			.addText((text) => {
				text.inputEl.setAttr('aria-label', 'Default row limit for MCP Bases queries');
				return text
					.setPlaceholder('50')
					.setValue(String(this.plugin.settings.defaultLimit))
					.onChange(async (value) => {
						const clamped = clampRowLimit(value, 50);
						this.plugin.settings.defaultLimit = clamped;
						updateLimitStatus(value, clamped);
						await this.plugin.saveSettings();
					});
			});

		containerEl.appendChild(limitStatusEl);
		updateLimitStatus(String(this.plugin.settings.defaultLimit), this.plugin.settings.defaultLimit);

		renderProValueCard(containerEl, {
			pluginId: 'mcp-bases-query-server',
			surface: 'settings',
			proFeatures: [
				'Filter and sort multi-property Base queries over MCP',
				'Enforce read-only schema caps and row limits per agent',
				'Export live MCP tool schemas for Cursor and Windsurf',
			],
		});
		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', {
			text: 'Free Obsidian web tools',
			href: PRO_TOOLS_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Starter vaults',
			href: PRO_STARTER_VAULT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Monthly option ($9/mo, cancel anytime)',
			href: PRO_MONTHLY_CHECKOUT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
	}
}
