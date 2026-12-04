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

	it('generates a valid MCP tool schema', () => {
		const schema = buildMcpToolSchema('WorkVault');
		expect(schema.name).toBe('query_obsidian_base');
	});
});
