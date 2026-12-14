import type { INodeProperties, INodePropertyRouting } from 'n8n-workflow';
import { SHIPMENT_STATUS_OPTIONS } from '../../shared/constants';
import { simplifyShipmentField } from '../../shared/descriptions';
import { buildShipmentListQuery } from '../../shared/utils';

const showOnlyForShipmentGetMany = {
	operation: ['getAll'],
	resource: ['shipment'],
};

const dateFilter = (displayName: string, name: string, description: string): INodeProperties => ({
	displayName,
	name,
	type: 'dateTime',
	default: '',
	description: `${description}. Moova reads it as UTC: a value without a time zone offset is sent as written.`,
});

export const shipmentGetManyRouting = (url: string): INodePropertyRouting => ({
	request: {
		method: 'GET',
		url,
	},
	send: {
		paginate: true,
		preSend: [buildShipmentListQuery],
	},
	// Moova caps the page size per environment, so paging follows the limit it reports.
	operations: {
		pagination: {
			type: 'generic',
			properties: {
				continue:
					'={{ ($response.body?.data ?? []).length > 0 && (Number($response.body?.pagination?.page) + 1) * Number($response.body?.pagination?.limit) < ($parameter.returnAll ? Number($response.body?.pagination?.total) : Math.min(Number($response.body?.pagination?.total), $parameter.limit)) }}',
				// n8n replaces the whole query on each page, so the original values are passed along.
				request: {
					qs: {
						filters: '={{ $request.qs?.filters }}',
						limit: '={{ $request.qs?.limit }}',
						page: '={{ $response.body?.pagination ? Number($response.body.pagination.page) + 1 : 0 }}',
					},
				},
			},
		},
	},
	output: {
		postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }],
	},
});

const baseFilters: INodeProperties[] = [
	dateFilter('Created After', 'createdAfter', 'Shipments created at or after this moment'),
	dateFilter('Created Before', 'createdBefore', 'Shipments created at or before this moment'),
	{
		displayName: 'Custom Filters (JSON)',
		name: 'customFilters',
		type: 'json',
		default: '[]',
		placeholder: 'e.g. [{"key": "external_code", "operator": "sw", "value": "LABEL-"}]',
		description:
			'More conditions as a list of objects with "key", "operator", "value" and optionally "not". Keys are the snake_case column names from the Moova documentation, and operators are eq, gt, gte, lt, lte, ct, sw, ew, in and bt.',
	},
	{
		displayName: 'Internal Code',
		name: 'internalCode',
		type: 'string',
		default: '',
		description: 'Shipments with exactly this internal code',
	},
	{
		displayName: 'Internal Order ID',
		name: 'internalOrderId',
		type: 'string',
		default: '',
		description: 'Shipments with exactly this internal order ID',
	},
	dateFilter('Scheduled After', 'scheduledAfter', 'Shipments scheduled at or after this moment'),
	dateFilter('Scheduled Before', 'scheduledBefore', 'Shipments scheduled at or before this moment'),
	{
		displayName: 'Statuses',
		name: 'status',
		type: 'multiOptions',
		options: SHIPMENT_STATUS_OPTIONS,
		default: [],
		description: 'Shipments in any of these statuses',
	},
	dateFilter(
		'Updated After',
		'updatedAfter',
		'Shipments last changed at or after this moment. Use it with a sort by update date to reconcile without missing changes.',
	),
	dateFilter('Updated Before', 'updatedBefore', 'Shipments last changed at or before this moment'),
];

const byDisplayName = (a: INodeProperties, b: INodeProperties) =>
	a.displayName.localeCompare(b.displayName);

interface GetManyExtras {
	filters?: INodeProperties[];
	properties?: INodeProperties[];
	simplifiedProperties?: Record<string, string>;
}

export const buildShipmentGetManyDescription = ({
	filters = [],
	properties = [],
	simplifiedProperties = {},
}: GetManyExtras = {}): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForShipmentGetMany,
		},
		default: false,
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: {
			show: {
				...showOnlyForShipmentGetMany,
				returnAll: [false],
			},
		},
		typeOptions: {
			minValue: 1,
		},
		default: 50,
		routing: {
			send: {
				type: 'query',
				property: 'limit',
			},
			output: {
				maxResults: '={{$value}}',
			},
		},
		description: 'Max number of results to return',
	},
	simplifyShipmentField(showOnlyForShipmentGetMany, simplifiedProperties),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		description: 'Only shipments that match every filter are returned',
		displayOptions: {
			show: showOnlyForShipmentGetMany,
		},
		options: [...baseFilters, ...filters].sort(byDisplayName),
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Sort Rule',
		default: {},
		description: 'Without a sort rule, the oldest shipments come first',
		displayOptions: {
			show: showOnlyForShipmentGetMany,
		},
		options: [
			{
				displayName: 'Sort Rule',
				name: 'rule',
				values: [
					{
						displayName: 'Field',
						name: 'field',
						type: 'options',
						options: [
							{ name: 'Creation Date', value: 'created_at' },
							{ name: 'Scheduled Date', value: 'scheduled_date' },
							{ name: 'Update Date', value: 'updated_at' },
						],
						default: 'created_at',
					},
					{
						displayName: 'Direction',
						name: 'direction',
						type: 'options',
						options: [
							{ name: 'Ascending', value: 'asc' },
							{ name: 'Descending', value: 'desc' },
						],
						default: 'asc',
					},
				],
			},
		],
	},
	...properties,
];

export const shipmentGetManyDescription = buildShipmentGetManyDescription();
