import type { INodeProperties } from 'n8n-workflow';
import { shipmentIdField, simplifyShipmentField } from '../../shared/descriptions';
import { buildShipmentListQuery, prepareBody } from '../../shared/utils';
import { shipmentChangeStatusDescription } from './changeStatus';
import { shipmentCreateDescription } from './create';
import { shipmentGetLabelDescription } from './getLabel';
import { shipmentGetManyDescription } from './getAll';
import { shipmentUpdateDescription } from './update';

const showOnlyForShipments = {
	resource: ['shipment'],
};

const SHIPMENT_URL = '=/b2b/shippings/{{ toPathSegment($parameter.shippingId) }}';

export const shipmentDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForShipments,
		},
		options: [
			{
				name: 'Change Status',
				value: 'changeStatus',
				action: 'Change shipment status',
				description: 'Mark a shipment as ready, cancel it or ask for the package to be returned',
				routing: {
					request: {
						method: 'POST',
						url: `${SHIPMENT_URL}/{{ toPathSegment($parameter.status) }}`,
					},
				},
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create shipment',
				description: 'Create a new shipment. Moova quotes it and geolocates both addresses.',
				routing: {
					request: {
						method: 'POST',
						url: '/b2b/shippings',
					},
					send: {
						preSend: [prepareBody],
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get shipment',
				description: 'Retrieve a shipment with its current status and status history',
				routing: {
					request: {
						method: 'GET',
						url: SHIPMENT_URL,
					},
				},
			},
			{
				name: 'Get by Internal Code',
				value: 'getByInternalCode',
				action: 'Get shipment by internal code',
				description: 'Retrieve a shipment using the internal code you sent when creating it',
				routing: {
					request: {
						method: 'GET',
						url: '=/b2b/shippings/external/{{ toPathSegment($parameter.internalCode) }}',
					},
				},
			},
			{
				name: 'Get Evidence',
				value: 'getEvidence',
				action: 'Get shipment delivery evidence',
				description: 'List the photos, signature and comments the courier left for a shipment',
				routing: {
					request: {
						method: 'GET',
						url: `${SHIPMENT_URL}/photos`,
					},
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }],
					},
				},
			},
			{
				name: 'Get Label',
				value: 'getLabel',
				action: 'Get shipment label',
				description: 'Retrieve the label of a shipment as a PDF link, ZPL, HTML or structured data',
				routing: {
					request: {
						method: 'GET',
						url: `${SHIPMENT_URL}/label`,
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many shipments',
				description: 'Retrieve a list of shipments with filters and sorting',
				routing: {
					request: {
						method: 'GET',
						url: '/b2b/shippings',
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
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update shipment',
				description: 'Correct an address, a contact, the scheduled date or other shipment data',
				routing: {
					request: {
						method: 'PUT',
						url: SHIPMENT_URL,
					},
					send: {
						preSend: [prepareBody],
					},
				},
			},
		],
		default: 'create',
	},
	shipmentIdField({
		...showOnlyForShipments,
		operation: ['changeStatus', 'get', 'getEvidence', 'getLabel', 'update'],
	}),
	{
		displayName: 'Internal Code',
		name: 'internalCode',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. LABEL-XYZ-987',
		description:
			"The code you sent as 'Internal Code' when creating the shipment. It is not the internal order ID.",
		displayOptions: {
			show: { ...showOnlyForShipments, operation: ['getByInternalCode'] },
		},
	},
	simplifyShipmentField({ ...showOnlyForShipments, operation: ['get', 'getByInternalCode'] }),
	...shipmentChangeStatusDescription,
	...shipmentCreateDescription,
	...shipmentGetLabelDescription,
	...shipmentGetManyDescription,
	...shipmentUpdateDescription,
];
