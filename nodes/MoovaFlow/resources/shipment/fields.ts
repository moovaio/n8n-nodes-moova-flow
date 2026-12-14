import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';

export const SHIPPING_TYPE_DESCRIPTION =
	'One of the shipping types enabled for your account, such as regular, express or next_day. It sets the service level and the rate.';

export const flowOptions: INodePropertyOptions[] = [
	{
		name: 'Automatic',
		value: 'automatic',
		description: 'The shipment starts as READY, available for pickup',
	},
	{
		name: 'Manual',
		value: 'manual',
		description:
			'The shipment starts as DRAFT until you change its status to READY, so the label can be printed first',
	},
	{
		name: 'Semi-Automatic',
		value: 'semi-automatic',
		description: 'Pickup coordination is handled by Moova',
	},
	{
		name: 'Warehouse',
		value: 'warehouse',
		description:
			'The shipment starts as READYATSTORE and goes through a Moova warehouse. Has to be enabled for your account.',
	},
];

export const confField: INodeProperties = {
	displayName: 'Conf (JSON)',
	name: 'conf',
	type: 'json',
	default: '{}',
	description: "Extra information about the shipped goods, with the 'item' and 'assurance' keys",
	routing: { send: { type: 'body', property: 'conf' } },
};

export const currencyField: INodeProperties = {
	displayName: 'Currency',
	name: 'currency',
	type: 'string',
	default: '',
	placeholder: 'e.g. ARS',
	description: 'ISO 4217 currency code',
	routing: { send: { type: 'body', property: 'currency' } },
};

export const descriptionField: INodeProperties = {
	displayName: 'Description',
	name: 'description',
	type: 'string',
	default: '',
	description: 'Description of the shipment shown to the courier',
	routing: { send: { type: 'body', property: 'description' } },
};

export const extraField: INodeProperties = {
	displayName: 'Extra (JSON)',
	name: 'extra',
	type: 'json',
	default: '{}',
	description: 'Any custom information you want to store with the shipment',
	routing: { send: { type: 'body', property: 'extra' } },
};

export const internalCodeField: INodeProperties = {
	displayName: 'Internal Code',
	name: 'internalCode',
	type: 'string',
	default: '',
	placeholder: 'e.g. LABEL-XYZ-987',
	description:
		'Your own code for the shipment. It must be unique, and it is the value that identifies your own labels.',
	routing: { send: { type: 'body', property: 'internalCode' } },
};

export const scheduledDateField: INodeProperties = {
	displayName: 'Scheduled Date',
	name: 'scheduledDate',
	type: 'dateTime',
	default: '',
	description:
		'Date and time when the shipment changes to READY on its own. Moova reads it as UTC: a value without a time zone offset is sent as written.',
	routing: { send: { type: 'body', property: 'scheduledDate' } },
};

export const settingsField: INodeProperties = {
	displayName: 'Setting Names or IDs',
	name: 'settings',
	type: 'multiOptions',
	typeOptions: {
		loadOptions: {
			routing: {
				request: {
					method: 'GET',
					url: '/b2b/shipping-setting-options',
				},
				output: {
					postReceive: [
						{ type: 'rootProperty', properties: { property: 'data' } },
						{
							type: 'setKeyValue',
							properties: {
								name: '={{ $responseItem.name }}',
								value: '={{ $responseItem.id }}',
								description: '={{ $responseItem.description }}',
							},
						},
						{ type: 'sort', properties: { key: 'name' } },
					],
				},
			},
		},
	},
	default: [],
	description:
		'Special handling for the shipment, such as a pickup signature or a delivery through a warehouse. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	routing: { send: { type: 'body', property: 'settings' } },
};
