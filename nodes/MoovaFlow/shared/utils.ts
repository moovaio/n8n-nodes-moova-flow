import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INode,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

const DATE_WITHOUT_OFFSET = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/;

// Moova reads dates as UTC, so a value without an offset is sent as written instead of shifted.
export function toMoovaDateTime(value: unknown, fieldName: string, node: INode): string {
	const text = String(value).trim();
	const withoutOffset = DATE_WITHOUT_OFFSET.exec(text);
	if (withoutOffset) {
		const [, date, hoursAndMinutes = '00:00', seconds = '00'] = withoutOffset;
		return `${date} ${hoursAndMinutes}:${seconds}`;
	}

	const parsed = new Date(text);
	if (Number.isNaN(parsed.getTime())) {
		throw new NodeOperationError(node, `The value of '${fieldName}' is not a valid date`, {
			description:
				'Use an ISO 8601 date such as 2026-06-01T15:00:00Z, or the Moova format YYYY-MM-DD HH:mm:ss in UTC.',
		});
	}
	return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

export function parseJsonField(value: unknown, fieldName: string, node: INode): unknown {
	if (typeof value !== 'string') return value;
	try {
		return JSON.parse(value);
	} catch {
		throw new NodeOperationError(node, `The value of '${fieldName}' is not valid JSON`, {
			description: 'Check for missing quotes, commas or brackets.',
		});
	}
}

function isPlainObject(value: unknown): value is IDataObject {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cleanItems(value: unknown): IDataObject[] | undefined {
	const rows = isPlainObject(value) ? value.item : value;
	if (!Array.isArray(rows)) return undefined;

	// Unset collection fields arrive as '' or 0, which Moova would read as real values.
	return (rows as IDataObject[]).map((row) =>
		Object.fromEntries(
			Object.entries(row).filter(([, fieldValue]) => fieldValue !== '' && fieldValue !== 0),
		),
	);
}

function toDeliveryValidations(value: unknown): IDataObject[] | undefined {
	const rows = isPlainObject(value) ? value.validation : value;
	if (!Array.isArray(rows)) return undefined;

	return (rows as IDataObject[]).map((row) => ({
		option: row.option,
		code: String(row.code ?? '')
			.split(',')
			.map((code) => code.trim())
			.filter((code) => code !== ''),
		message: row.message,
	}));
}

export async function prepareBody(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = requestOptions.body;
	if (!isPlainObject(body)) return requestOptions;
	const node = this.getNode();

	if (body.items !== undefined) {
		body.items = cleanItems(body.items);
	}
	if (body.scheduledDate !== undefined) {
		body.scheduledDate = toMoovaDateTime(body.scheduledDate, 'Scheduled Date', node);
	}
	if (body.conf !== undefined) {
		body.conf = parseJsonField(body.conf, 'Conf (JSON)', node) as IDataObject;
	}
	if (body.extra !== undefined) {
		body.extra = parseJsonField(body.extra, 'Extra (JSON)', node) as IDataObject;
	}
	if (isPlainObject(body.delivery) && body.delivery.validations !== undefined) {
		body.delivery.validations = toDeliveryValidations(body.delivery.validations);
	}

	return requestOptions;
}

export async function mergeStatusDetails(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = requestOptions.body;
	if (!isPlainObject(body) || body.extraDetails === undefined) return requestOptions;

	const extraDetails = parseJsonField(body.extraDetails, 'Details (JSON)', this.getNode());
	if (!isPlainObject(extraDetails)) {
		throw new NodeOperationError(this.getNode(), "'Details (JSON)' must be a JSON object", {
			description: 'Enter the details as key and value pairs, for example {"comment": "Gate closed"}.',
		});
	}
	delete body.extraDetails;
	body.details = { ...extraDetails, ...(isPlainObject(body.details) ? body.details : {}) };

	return requestOptions;
}

// Return All asks for the largest page; paging then follows the size Moova reports back.
const LARGEST_PAGE_SIZE = 500;

interface ShipmentFilter {
	key: string;
	operator: string;
	value: unknown;
	not?: boolean;
}

const DATE_FILTERS: Array<{ parameter: string; label: string; key: string; operator: string }> = [
	{ parameter: 'createdAfter', label: 'Created After', key: 'created_at', operator: 'gte' },
	{ parameter: 'createdBefore', label: 'Created Before', key: 'created_at', operator: 'lte' },
	{ parameter: 'scheduledAfter', label: 'Scheduled After', key: 'scheduled_date', operator: 'gte' },
	{ parameter: 'scheduledBefore', label: 'Scheduled Before', key: 'scheduled_date', operator: 'lte' },
	{ parameter: 'updatedAfter', label: 'Updated After', key: 'updated_at', operator: 'gte' },
	{ parameter: 'updatedBefore', label: 'Updated Before', key: 'updated_at', operator: 'lte' },
];

function customFilters(value: unknown, node: INode): ShipmentFilter[] {
	const parsed = parseJsonField(value, 'Custom Filters (JSON)', node);
	const isValid =
		Array.isArray(parsed) &&
		parsed.every(
			(filter) =>
				isPlainObject(filter) &&
				typeof filter.key === 'string' &&
				typeof filter.operator === 'string' &&
				'value' in filter,
		);
	if (!isValid) {
		throw new NodeOperationError(node, "'Custom Filters (JSON)' must be a list of filters", {
			description:
				'Enter a JSON array where every entry has "key", "operator" and "value", for example [{"key": "external_code", "operator": "sw", "value": "LABEL-"}].',
		});
	}
	return parsed as ShipmentFilter[];
}

export async function buildShipmentListQuery(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const node = this.getNode();
	const selected = this.getNodeParameter('filters', {}) as IDataObject;
	const sort = this.getNodeParameter('sort', {}) as { rule?: IDataObject[] };

	const filters: ShipmentFilter[] = [];
	if (Array.isArray(selected.status) && selected.status.length > 0) {
		filters.push({ key: 'status', operator: 'in', value: selected.status });
	}
	if (selected.internalCode) {
		filters.push({ key: 'external_code', operator: 'eq', value: selected.internalCode });
	}
	if (selected.internalOrderId) {
		filters.push({ key: 'external_order_id', operator: 'eq', value: selected.internalOrderId });
	}
	if (selected.shortId) {
		filters.push({ key: 'short_id', operator: 'eq', value: selected.shortId });
	}
	for (const { parameter, label, key, operator } of DATE_FILTERS) {
		if (selected[parameter]) {
			filters.push({ key, operator, value: toMoovaDateTime(selected[parameter], label, node) });
		}
	}
	if (selected.customFilters) {
		filters.push(...customFilters(selected.customFilters, node));
	}

	const query: IDataObject = {};
	if (filters.length > 0) {
		// Moova adds its company filter to the first group, so that group has to stay an AND.
		query.filter_groups = [{ filters, or: false }];
	}
	if (sort.rule?.length) {
		query.sort = sort.rule.map(({ field, direction }) => ({ key: field, direction }));
	}
	const options = this.getNodeParameter('options', {}) as IDataObject;
	if (options.includeStatusHistory) {
		query.includes = ['status_history'];
	}
	if (Object.keys(query).length > 0) {
		requestOptions.qs = { ...requestOptions.qs, filters: JSON.stringify(query) };
	}
	if (this.getNodeParameter('returnAll', false)) {
		requestOptions.qs = { ...requestOptions.qs, limit: LARGEST_PAGE_SIZE };
	}

	return requestOptions;
}
