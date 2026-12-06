import { describe, it, expect } from 'vitest';
import {
	buildMcpToolSchema,
	clampRowLimit,
	parseFilterExpression,
	queryBaseRecords,
} from '../src/core';
import {
	isTier2ThresholdMet,
	PRO_MONTHLY_CHECKOUT_URL,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_HEADLINE,
	TIER2_CUTOFF_MS,
} from '../src/license/pro-value-card';

describe('mcp-bases-query-server core', () => {
	it('filters and sorts records cleanly', () => {
		const rows = [
			{ path: '1.md', props: { status: 'open', priority: 2 } },
			{ path: '2.md', props: { status: 'done', priority: 1 } },
			{ path: '3.md', props: { status: 'open', priority: 1 } },
		];
		const res = queryBaseRecords(rows, { equals: { status: 'open' }, sortBy: 'priority' });
		expect(res.map((r) => r.path)).toEqual(['3.md', '1.md']);
	});

	it('matches array-valued YAML properties in equals and contains filters', () => {
		const rows = [
			{ path: 'a.md', props: { tags: ['work', 'urgent'], title: 'Quarterly Review' } },
			{ path: 'b.md', props: { tags: ['personal'], title: 'Grocery List' } },
		];
		const eqRes = queryBaseRecords(rows, { equals: { tags: 'URGENT' } });
		expect(eqRes.map((r) => r.path)).toEqual(['a.md']);

		const containsRes = queryBaseRecords(rows, { contains: { title: 'review' } });
		expect(containsRes.map((r) => r.path)).toEqual(['a.md']);
	});

	it('sorts negative numbers numerically and pushes missing sort keys to the end', () => {
		const rows = [
			{ path: 'missing.md', props: {} },
			{ path: 'neg10.md', props: { score: -10 } },
			{ path: 'neg2.md', props: { score: -2 } },
			{ path: 'pos5.md', props: { score: 5 } },
		];
		const asc = queryBaseRecords(rows, { sortBy: 'score' });
		expect(asc.map((r) => r.path)).toEqual(['neg10.md', 'neg2.md', 'pos5.md', 'missing.md']);

		const desc = queryBaseRecords(rows, { sortBy: 'score', desc: true });
		expect(desc.map((r) => r.path)).toEqual(['pos5.md', 'neg2.md', 'neg10.md', 'missing.md']);
	});

	it('supports offset pagination and field projection', () => {
		const rows = [
			{ path: '1.md', props: { title: 'One', secret: 'x', priority: 1 } },
			{ path: '2.md', props: { title: 'Two', secret: 'y', priority: 2 } },
			{ path: '3.md', props: { title: 'Three', secret: 'z', priority: 3 } },
		];
		const page = queryBaseRecords(rows, { sortBy: 'priority', offset: 1, limit: 1, fields: ['title'] });
		expect(page).toEqual([{ path: '2.md', props: { title: 'Two' } }]);
	});

	it('generates a valid MCP tool schema with trimmed vault name', () => {
		const schema = buildMcpToolSchema('  WorkVault  ');
		expect(schema.name).toBe('query_obsidian_base');
		expect(schema.description).toContain('WorkVault');
		const props = (schema.inputSchema as { properties: Record<string, unknown> }).properties;
		expect(props).toHaveProperty('contains');
		expect(props).toHaveProperty('offset');
		expect(props).toHaveProperty('fields');
	});

	it('parses filter expressions and clamps row limits defensively', () => {
		const parsed = parseFilterExpression('status=open, title~quarterly, broken, =empty');
		expect(parsed).toEqual({
			equals: { status: 'open' },
			contains: { title: 'quarterly' },
		});
		expect(clampRowLimit(999)).toBe(500);
		expect(clampRowLimit(-5, 50)).toBe(50);
		expect(clampRowLimit('abc', 50)).toBe(50);
		expect(clampRowLimit('12.9')).toBe(12);
	});

	it('safely skips null or malformed records during querying', () => {
		const dirty = [
			null,
			undefined,
			{ path: 'ok.md', props: { status: 'open' } },
		] as unknown as Parameters<typeof queryBaseRecords>[0];
		const res = queryBaseRecords(dirty, { equals: { status: 'open' } });
		expect(res).toHaveLength(1);
		expect(res[0].path).toBe('ok.md');
	});

	it('exposes both lifetime and monthly Pro checkout URLs with TIER2_CUTOFF_MS intact', () => {
		expect(PRO_SPONSOR_CHECKOUT_URL).toContain('tier_id=690565&frequency=one-time');
		expect(PRO_MONTHLY_CHECKOUT_URL).toContain('tier_id=690564&frequency=recurring');
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		expect(TIER2_CUTOFF_MS).toBe(Date.parse('2026-12-04T00:00:00Z'));
		expect(isTier2ThresholdMet(29, true, TIER2_CUTOFF_MS)).toBe(true);
		expect(isTier2ThresholdMet(9, false, TIER2_CUTOFF_MS)).toBe(true);
		expect(isTier2ThresholdMet(15, true, TIER2_CUTOFF_MS - 1)).toBe(true);
	});
});
