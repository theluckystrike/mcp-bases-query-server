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

export function clampRowLimit(value: unknown, fallback = 50): number {
	const num = Number(value);
	if (!Number.isFinite(num) || num <= 0) return fallback;
	return Math.max(1, Math.min(Math.floor(num), 500));
}

export function parseFilterExpression(raw: string): { equals: Record<string, string>; contains: Record<string, string> } {
	const equals: Record<string, string> = {};
	const contains: Record<string, string> = {};
	if (typeof raw !== 'string' || !raw.trim()) return { equals, contains };
	for (const part of raw.split(',')) {
		const token = part.trim();
		if (!token) continue;
		const tildeIdx = token.indexOf('~');
		const eqIdx = token.indexOf('=');
		if (tildeIdx > 0 && (eqIdx === -1 || tildeIdx < eqIdx)) {
			const key = token.slice(0, tildeIdx).trim();
			const val = token.slice(tildeIdx + 1).trim();
			if (key && val) contains[key] = val;
		} else if (eqIdx > 0) {
			const key = token.slice(0, eqIdx).trim();
			const val = token.slice(eqIdx + 1).trim();
			if (key && val) equals[key] = val;
		}
	}
	return { equals, contains };
}

export function queryBaseRecords(records: BaseRecord[], query: BaseQuery): BaseRecord[] {
	if (!Array.isArray(records)) return [];
	const safeQuery = query ?? {};
	const eq = safeQuery.equals ?? {};
	const contains = safeQuery.contains ?? {};

	const filtered = records.filter((rec) => {
		if (!rec || typeof rec !== 'object' || typeof rec.path !== 'string') {
			return false;
		}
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
	const cap = clampRowLimit(safeQuery.limit, 50);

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
