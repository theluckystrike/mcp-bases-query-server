import { describe, it, expect } from 'vitest';
import { queryBaseRecords, buildMcpToolSchema } from '../src/core';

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
});
