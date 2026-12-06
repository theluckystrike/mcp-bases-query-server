export interface BaseRecord {
	path: string;
	props: Record<string, unknown>;
}

export interface BaseQuery {
	equals?: Record<string, string>;
	contains?: Record<string, string>;
	sortBy?: string;
	desc?: boolean;
	offset?: number;
	limit?: number;
	fields?: string[];
}

function matchesEquals(actual: unknown, expected: string): boolean {
	const needle = String(expected).trim().toLowerCase();
	if (Array.isArray(actual)) {
		return actual.some((item) => String(item ?? '').trim().toLowerCase() === needle);
	}
	return String(actual ?? '').trim().toLowerCase() === needle;
}

function matchesContains(actual: unknown, expected: string): boolean {
	const needle = String(expected).trim().toLowerCase();
	if (!needle) return true;
	if (Array.isArray(actual)) {
		return actual.some((item) => String(item ?? '').toLowerCase().includes(needle));
	}
	return String(actual ?? '').toLowerCase().includes(needle);
}

function isMissingValue(value: unknown): boolean {
	return value === null || value === undefined || value === '';
}

function parseFiniteNumber(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string') {
		const trimmed = value.trim();
		if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
			const parsed = Number(trimmed);
			if (Number.isFinite(parsed)) return parsed;
		}
	}
	return null;
}

function compareSortValues(aVal: unknown, bVal: unknown, dir: number): number {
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

	return String(aVal).localeCompare(String(bVal), undefined, { numeric: true }) * dir;
}

function projectRecord(record: BaseRecord, fields?: string[]): BaseRecord {
	if (!Array.isArray(fields) || fields.length === 0) return record;
	const projected: Record<string, unknown> = {};
	for (const rawField of fields) {
		const field = String(rawField).trim();
		if (!field) continue;
		if (record.props && Object.prototype.hasOwnProperty.call(record.props, field)) {
			projected[field] = record.props[field];
		}
	}
	return { path: record.path, props: projected };
}

export function queryBaseRecords(records: BaseRecord[], query: BaseQuery): BaseRecord[] {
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

export function buildMcpToolSchema(vaultName: string): Record<string, unknown> {
	const cleanVault = String(vaultName ?? '').trim() || 'Obsidian';
	return {
		name: 'query_obsidian_base',
		description: `Query structured YAML rows from ${cleanVault} Bases views`,
		inputSchema: {
			type: 'object',
			properties: {
				equals: { type: 'object' },
				contains: { type: 'object' },
				sortBy: { type: 'string' },
				desc: { type: 'boolean' },
				offset: { type: 'number' },
				limit: { type: 'number' },
				fields: { type: 'array', items: { type: 'string' } },
			},
		},
	};
}
