import { describe, expect, it } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import PocketMarkwhenPlugin from '../src/main';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import { filterEvents, localDay, markdownList, parseTimeline, previousDay, todayIndex } from '../src/timeline';
import manifest from '../manifest.json';

describe('PocketMarkwhenPlugin', () => {
	it('loads with default settings against an in-memory vault', async () => {
		const app = App.createConfigured__({ files: { 'notes/a.md': '# Hello world' } });
		const plugin = new PocketMarkwhenPlugin(app as never, manifest as never);
		await plugin.loadSettings();
		expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
	});

	it('repairs bad saved settings', () => {
		expect(normalizeSettings({ savedFilters: 5 as never })).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings(42 as never)).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings({
			savedFilters: [
				{ name: '   ', from: '', to: '', tag: '' },
				{ name: '\uFEFF Trip ', from: '2026-01-01', to: '', tag: '' },
				{ name: 'Trip', from: '2027-01-01', to: '', tag: '' },
			],
		})).toEqual({
			savedFilters: [{ name: 'Trip', from: '2026-01-01', to: '', tag: '' }],
		});
	});

	it('handles UTF-8 BOM, CRLF, NaN dates, and null inputs in timeline helpers', () => {
		expect(previousDay('not-a-date')).toBe('');
		expect(previousDay('')).toBe('');
		expect(previousDay('2026-03-01')).toBe('2026-02-28');
		const doc = parseTimeline('\uFEFF---\r\ntitle: Trip\r\n---\r\n\r\n2026-03-01: Start\r\n', 'trip.mw');
		expect(doc.title).toBe('Trip');
		expect(doc.events).toHaveLength(1);
		expect(doc.events[0]?.text).toBe('Start');
		expect(parseTimeline(null as never)).toEqual({ title: '', events: [], error: '' });
		expect(filterEvents(null as never, {})).toEqual([]);
		expect(todayIndex(null as never, '2026-01-01')).toBe(-1);
		expect(todayIndex(doc.events, '')).toBe(-1);
		expect(localDay(new Date(Number.NaN))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(markdownList(null as never)).toBe('');
	});

	it('clears pro reference on onunload', () => {
		const app = App.createConfigured__();
		const plugin = new PocketMarkwhenPlugin(app as never, manifest as never);
		plugin.pro = {} as never;
		plugin.onunload();
		expect(plugin.pro).toBeNull();
	});
});
