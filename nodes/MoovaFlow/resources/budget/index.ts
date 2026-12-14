import type { INodeProperties } from 'n8n-workflow';
import {
	COUNTRY_DESCRIPTION,
	itemsField,
	optionalAddressField,
	requiredAddressField,
} from '../../shared/descriptions';
import { prepareBody } from '../../shared/utils';
import { SHIPPING_TYPE_DESCRIPTION } from '../shipment/fields';

const showOnlyForBudgets = {
	resource: ['budget'],
};

const showFor = (...operation: string[]) => ({ ...showOnlyForBudgets, operation });

const FULL_ADDRESS_DESCRIPTION =
	'The whole address as text: street, number, city, state, postal code and country. An ambiguous address can be quoted for the wrong place.';

interface BudgetUrls {
	estimate: string;
	get: string;
	getByFullAddress: string;
}

export const buildBudgetDescription = (urls: BudgetUrls): INodeProperties[] => [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForBudgets,
		},
		options: [
			{
				name: 'Estimate by Postal Code',
				value: 'estimate',
				action: 'Estimate budget by postal code',
				description:
					'Estimate the price of a shipment when only the destination postal code is known',
				routing: {
					request: {
						method: 'POST',
						url: urls.estimate,
					},
					send: {
						preSend: [prepareBody],
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get budget',
				description:
					'Calculate the price of a shipment from addresses split into street, number and city (recommended)',
				routing: {
					request: {
						method: 'POST',
						url: urls.get,
					},
					send: {
						preSend: [prepareBody],
					},
				},
			},
			{
				name: 'Get by Full Address',
				value: 'getByFullAddress',
				action: 'Get budget by full address',
				description: 'Calculate the price of a shipment when each address is a single line of text',
				routing: {
					request: {
						method: 'POST',
						url: urls.getByFullAddress,
					},
					send: {
						preSend: [prepareBody],
					},
				},
			},
		],
		default: 'get',
	},
	{
		displayName: 'Shipping Type',
		name: 'shippingType',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. regular',
		description: SHIPPING_TYPE_DESCRIPTION,
		displayOptions: { show: showOnlyForBudgets },
		routing: { send: { type: 'body', property: 'shippingType' } },
	},
	requiredAddressField('from', 'address', 'Address', showFor('getByFullAddress'), {
		placeholder: 'e.g. Av. Santa Fe 2678, Capital Federal, Buenos Aires, 1425, AR',
		description: FULL_ADDRESS_DESCRIPTION,
	}),
	requiredAddressField('from', 'street', 'Street', showFor('estimate', 'get'), {
		placeholder: 'e.g. Av. Santa Fe',
	}),
	requiredAddressField('from', 'number', 'Number', showFor('estimate', 'get'), {
		placeholder: 'e.g. 2678',
	}),
	requiredAddressField('from', 'city', 'City', showFor('estimate', 'get'), {
		placeholder: 'e.g. Capital Federal',
	}),
	requiredAddressField('from', 'state', 'State', showFor('estimate', 'get'), {
		placeholder: 'e.g. Buenos Aires',
	}),
	requiredAddressField('from', 'postalCode', 'Postal Code', showFor('estimate', 'get'), {
		placeholder: 'e.g. 1425',
	}),
	requiredAddressField('from', 'country', 'Country', showFor('estimate', 'get'), {
		placeholder: 'e.g. AR',
		description: COUNTRY_DESCRIPTION,
	}),
	{
		displayName: 'Origin Additional Fields',
		name: 'fromAdditionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showFor('estimate', 'get') },
		options: [
			optionalAddressField('from', 'apartment', 'Apartment'),
			optionalAddressField('from', 'floor', 'Floor'),
		],
	},
	requiredAddressField('to', 'address', 'Address', showFor('getByFullAddress'), {
		placeholder: 'e.g. Av. Corrientes 300, Capital Federal, Buenos Aires, 1043, AR',
		description: FULL_ADDRESS_DESCRIPTION,
	}),
	requiredAddressField('to', 'street', 'Street', showFor('get'), {
		placeholder: 'e.g. Av. Corrientes',
	}),
	requiredAddressField('to', 'number', 'Number', showFor('get'), { placeholder: 'e.g. 1500' }),
	requiredAddressField('to', 'city', 'City', showFor('get'), {
		placeholder: 'e.g. Capital Federal',
	}),
	requiredAddressField('to', 'state', 'State', showFor('get'), {
		placeholder: 'e.g. Buenos Aires',
	}),
	requiredAddressField('to', 'postalCode', 'Postal Code', showFor('estimate', 'get'), {
		placeholder: 'e.g. 1425',
	}),
	requiredAddressField('to', 'country', 'Country', showFor('estimate', 'get'), {
		placeholder: 'e.g. AR',
		description: COUNTRY_DESCRIPTION,
	}),
	{
		displayName: 'Destination Additional Fields',
		name: 'toAdditionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showFor('get') },
		options: [
			optionalAddressField('to', 'apartment', 'Apartment'),
			optionalAddressField('to', 'floor', 'Floor'),
		],
	},
	itemsField({ show: showOnlyForBudgets, required: true, withSerialNumber: true }),
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show: showOnlyForBudgets },
		routing: {
			output: {
				postReceive: [
					{
						type: 'setKeyValue',
						enabled: '={{ $value }}',
						properties: {
							price: '={{ $responseItem.price }}',
							net_price: '={{ $responseItem.billing?.net_price }}',
							taxes: '={{ $responseItem.billing?.taxes }}',
							gross_price: '={{ $responseItem.billing?.gross_price }}',
							price_formatted: '={{ $responseItem.price_formatted }}',
							currency: '={{ $responseItem.currency }}',
							size_name: '={{ $responseItem.size_name }}',
							kms: '={{ $responseItem.kms }}',
							quote_id: '={{ $responseItem.quote_id }}',
							budget_id: '={{ $responseItem.budget_id }}',
						},
					},
				],
			},
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyForBudgets },
		options: [
			{
				displayName: 'Back and Forth',
				name: 'backAndForth',
				type: 'boolean',
				default: true,
				description: 'Whether to quote a round trip that returns to the origin',
				// Moova has not implemented insurance quotes yet and asks for assurance to be false.
				routing: {
					send: {
						type: 'body',
						property: 'conf',
						value: '={{ ({ assurance: false, backAndForth: $value }) }}',
					},
				},
			},
		],
	},
];

export const budgetDescription = buildBudgetDescription({
	estimate: '/b2b/budgets/estimate',
	get: '/b2b/v2/budgets',
	getByFullAddress: '/b2b/v1/budgets',
});
