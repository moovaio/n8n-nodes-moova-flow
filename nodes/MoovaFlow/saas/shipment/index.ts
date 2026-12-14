import type { INodeProperties } from 'n8n-workflow';
import {
	buildShipmentGetManyDescription,
	shipmentGetManyRouting,
} from '../../resources/shipment/getAll';
import { shipmentIdField, simplifyShipmentField } from '../../shared/descriptions';
import { mergeStatusDetails, prepareBody } from '../../shared/utils';
import { saasShipmentChangeStatusDescription } from './changeStatus';
import { saasShipmentUpdateDescription } from './update';

const showOnlyForShipments = {
	resource: ['shipment'],
};

const showFor = (...operation: string[]) => ({ ...showOnlyForShipments, operation });

const SHIPMENT_URL = '=/saas/shippings/{{ toPathSegment($parameter.shippingId) }}';

const FULL_ID_DESCRIPTION = 'The full ID (UUID) of the shipment';

// An operator sees many companies, so the fields that tell shipments apart are kept.
const OPERATOR_PROPERTIES = {
	shortId: '={{ $responseItem.shortId }}',
	companyId: '={{ $responseItem.companyId }}',
	createdAt: '={{ $responseItem.createdAt }}',
};

export const saasShipmentDescription: INodeProperties[] = [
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
				description: 'Move a shipment to another status, as its courier or as the operator',
				routing: {
					request: {
						method: 'POST',
						url: '/saas/status',
					},
					send: {
						preSend: [mergeStatusDetails],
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
						qs: { 'includes[0]': 'status_history' },
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many shipments',
				description:
					'Retrieve a list of shipments with filters and sorting. Filter by date on a large account: a search without filters can take close to a minute.',
				routing: shipmentGetManyRouting('/saas/shippings'),
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update shipment',
				description:
					'Correct an address, a contact, the scheduled date or the references of a shipment',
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
		default: 'getAll',
	},
	shipmentIdField(
		showFor('get'),
		'The full ID (UUID) of the shipment. The 8-character short ID also works and returns the newest shipment that has it.',
	),
	shipmentIdField(showFor('update'), FULL_ID_DESCRIPTION),
	{
		...shipmentIdField(showFor('changeStatus'), FULL_ID_DESCRIPTION),
		routing: { send: { type: 'body', property: 'shipping_id' } },
	},
	simplifyShipmentField(showFor('get', 'update'), OPERATOR_PROPERTIES),
	...saasShipmentChangeStatusDescription,
	...buildShipmentGetManyDescription({
		simplifiedProperties: OPERATOR_PROPERTIES,
		filters: [
			{
				displayName: 'Short ID',
				name: 'shortId',
				type: 'string',
				default: '',
				placeholder: 'e.g. 832342e0',
				description: 'Shipments with exactly this 8-character short ID',
			},
		],
		properties: [
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: showFor('getAll') },
				options: [
					{
						displayName: 'Include Status History',
						name: 'includeStatusHistory',
						type: 'boolean',
						default: true,
						description: 'Whether to load the status history of every shipment',
					},
				],
			},
		],
	}),
	...saasShipmentUpdateDescription,
];
