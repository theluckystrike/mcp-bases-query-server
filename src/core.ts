export interface BaseRecord {
	path: string;
	props: Record<string, unknown>;
}

export interface BaseQuery {
	equals?: Record<string, string>;
	sortBy?: string;
	desc?: boolean;
	limit?: number;
}

export function queryBaseRecords(records: BaseRecord[], query: BaseQuery): BaseRecord[] {
	if (!Array.isArray(records)) return [];
	const eq = query.equals ?? {};
	const filtered = records.filter((rec) => {
		for (const [k, expected] of Object.entries(eq)) {
			const actual = rec.props?.[k];
			if (String(actual ?? '').toLowerCase() !== String(expected).toLowerCase()) {
				return false;
			}
		}
		return true;
	});
	if (query.sortBy) {
		const key = query.sortBy;
		const dir = query.desc ? -1 : 1;
		filtered.sort((a, b) => {
			const av = String(a.props?.[key] ?? '');
			const bv = String(b.props?.[key] ?? '');
			return av.localeCompare(bv, undefined, { numeric: true }) * dir;
		});
	}
	const cap = Math.max(1, Math.min(Number(query.limit ?? 50) || 50, 500));
	return filtered.slice(0, cap);
}

export function buildMcpToolSchema(vaultName: string): Record<string, unknown> {
	return {
		name: 'query_obsidian_base',
		description: `Query structured YAML rows from ${vaultName || 'Obsidian'} Bases views`,
		inputSchema: {
			type: 'object',
			properties: {
				equals: { type: 'object' },
				sortBy: { type: 'string' },
				desc: { type: 'boolean' },
				limit: { type: 'number' },
			},
		},
	};
}
