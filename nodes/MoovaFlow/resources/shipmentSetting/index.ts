import type { INodeProperties } from 'n8n-workflow';

const showOnlyForShipmentSettings = {
	resource: ['shipmentSetting'],
};

export const shipmentSettingDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForShipmentSettings,
		},
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many shipment settings',
				description:
					'Retrieve the catalog of special settings, with the IDs a shipment accepts when it is created',
				routing: {
					request: {
						method: 'GET',
						url: '/b2b/shipping-setting-options',
					},
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }],
					},
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForShipmentSettings,
		},
		default: true,
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: {
			show: {
				...showOnlyForShipmentSettings,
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
];
