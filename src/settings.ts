import { PluginSettingTab, type SettingDefinitionItem, type Setting } from 'obsidian';
import { sponsorsSettingItems, proNoticeKind, renderProValueCard } from './license/github-obsidian';
import { PRO_UI } from './pro';
import type PocketMarkwhenPlugin from './main';
import { helloSettingItems } from './hello/settings';

export interface TimelineFilter { from: string; to: string; tag: string }
export interface SavedFilter extends TimelineFilter { name: string }
export interface PocketMarkwhenSettings { savedFilters: SavedFilter[] }
export const DEFAULT_SETTINGS: PocketMarkwhenSettings = { savedFilters: [] };
export function normalizeSettings(saved: Partial<PocketMarkwhenSettings> | null | undefined): PocketMarkwhenSettings {
	const rawList = saved && typeof saved === 'object' && Array.isArray(saved.savedFilters) ? saved.savedFilters : [];
	const seen = new Set<string>();
	const savedFilters: SavedFilter[] = [];
	for (const f of rawList) {
		if (!f || typeof f !== 'object' || typeof f.name !== 'string' || typeof f.from !== 'string' || typeof f.to !== 'string' || typeof f.tag !== 'string') continue;
		const name = f.name.replace(/\uFEFF/g, '').trim().slice(0, 80);
		if (!name || seen.has(name)) continue;
		seen.add(name);
		savedFilters.push({ name, from: f.from, to: f.to, tag: f.tag });
	}
	return { savedFilters };
}
export class PocketMarkwhenSettingTab extends PluginSettingTab {
	constructor(app: ConstructorParameters<typeof PluginSettingTab>[0], public plugin: PocketMarkwhenPlugin) { super(app, plugin); }
	getSettingDefinitions(): SettingDefinitionItem[] {
		// The product rows, then the "More from NoteMods" card (packages/hello).
		return [...this.productSettingDefinitions(), ...helloSettingItems()];
	}

	productSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{ name: 'Local timelines', desc: 'Date filters stay in each open view. Named filters stay in this vault. Timeline files stay in the vault.' },
			{
				name: 'Pro catalog value',
				visible: () => !this.plugin.pro || proNoticeKind(this.plugin.pro) === 'pitch',
				render: (setting: Setting) => {
					setting.settingEl.empty();
					renderProValueCard(setting.settingEl, {
						pluginId: 'pocket-markwhen',
						surface: 'settings',
						detail: PRO_UI.proSummary,
						proFeatures: [
							'Combine multiple Markwhen files into one unified timeline view',
							'Save and reuse named tag and date range filters across sessions',
							'Export filtered timelines directly to clean Markdown lists',
						],
					});
				},
			},
			...(this.plugin.pro ? sponsorsSettingItems(this.plugin.pro, PRO_UI) : []),
		];
	}
}
