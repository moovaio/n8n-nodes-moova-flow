import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { buildBudgetDescription } from './resources/budget';
import { saasShipmentDescription } from './saas/shipment';
import { BASE_URL_EXPRESSION, NODE_ICON } from './shared/constants';
import { handleApiError } from './shared/errors';

export class MoovaFlowSaas implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Moova Flow SaaS',
		name: 'moovaFlowSaas',
		icon: NODE_ICON,
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Search, update and move shipments and quote prices as a logistics operator with the Moova Flow SaaS API',
		defaults: {
			name: 'Moova Flow SaaS',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'moovaFlowSaasApi', required: true }],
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
			...buildBudgetDescription({
				estimate: '/saas/budgets/estimate',
				get: '/saas/v2/budgets',
				getByFullAddress: '/saas/budgets',
			}),
			...saasShipmentDescription,
		],
	};
}
