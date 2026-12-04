import { App, Notice, Plugin, PluginSettingTab } from 'obsidian';
import { renderProValueCard, PRO_TOOLS_URL, PRO_STARTER_VAULT_URL, PRO_MONTHLY_CHECKOUT_URL } from './license/pro-value-card';
export * from './core';

interface PluginSettings {
	enabled: boolean;
}

const DEFAULT_SETTINGS: PluginSettings = { enabled: true };

export default class McpBasesQueryServerPlugin extends Plugin {
	settings: PluginSettings = { ...DEFAULT_SETTINGS };

	async onload(): Promise<void> {
		const loaded = await this.loadData();
		this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === 'object' ? loaded : {});
		this.addCommand({
			id: 'run-mcp-bases-query-server',
			name: 'Open MCP Bases Query Server',
			callback: () => {
				new Notice('MCP Bases Query Server is ready in your vault.');
			},
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}

	onunload(): void {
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
		renderProValueCard(containerEl, {
			pluginId: 'mcp-bases-query-server',
			surface: 'settings',
			proFeatures: ["Filter and sort multi-property Base queries over MCP", "Enforce read-only schema caps and row limits per agent", "Export live MCP tool schemas for Cursor and Windsurf"],
		});
		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', { text: 'Free Obsidian web tools', href: PRO_TOOLS_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Starter vaults', href: PRO_STARTER_VAULT_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Monthly option ($9)', href: PRO_MONTHLY_CHECKOUT_URL });
	}
}
