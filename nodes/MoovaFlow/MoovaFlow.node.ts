import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { budgetDescription } from './resources/budget';
import { shipmentDescription } from './resources/shipment';
import { shipmentSettingDescription } from './resources/shipmentSetting';
import { warehouseDescription } from './resources/warehouse';
import { BASE_URL_EXPRESSION, NODE_ICON } from './shared/constants';
import { handleApiError } from './shared/errors';

export class MoovaFlow implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Moova Flow',
		name: 'moovaFlow',
		icon: NODE_ICON,
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Quote, create, label and track last-mile shipments with the Moova Flow B2B API',
		defaults: {
			name: 'Moova Flow',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'moovaFlowApi', required: true }],
		requestDefaults: {
			baseURL: BASE_URL_EXPRESSION,
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Budget',
						value: 'budget',
						description: 'The price of a shipment before it is created',
					},
					{
						name: 'Shipment',
						value: 'shipment',
						description: 'A delivery order from an origin to a destination',
					},
					{
						name: 'Shipment Setting',
						value: 'shipmentSetting',
						description: 'A special handling rule that can be attached to a shipment',
					},
					{
						name: 'Warehouse',
						value: 'warehouse',
						description: 'A Moova warehouse that receives packages',
					},
				],
				default: 'shipment',
				// Moova explains failures in the response body, which the default HTTP error would hide.
				routing: {
					request: {
						ignoreHttpStatusErrors: true,
					},
					output: {
						postReceive: [handleApiError],
					},
				},
			},
			...budgetDescription,
			...shipmentDescription,
			...shipmentSettingDescription,
			...warehouseDescription,
		],
	};
}
