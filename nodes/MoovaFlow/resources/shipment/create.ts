import type { INodeProperties } from 'n8n-workflow';
import {
	itemsField,
	shipmentAddressFields,
	simplifyShipmentField,
} from '../../shared/descriptions';
import {
	confField,
	currencyField,
	descriptionField,
	extraField,
	flowOptions,
	internalCodeField,
	scheduledDateField,
	settingsField,
	SHIPPING_TYPE_DESCRIPTION,
} from './fields';

const showOnlyForShipmentCreate = {
	operation: ['create'],
	resource: ['shipment'],
};

export const shipmentCreateDescription: INodeProperties[] = [
	{
		displayName: 'Shipping Type',
		name: 'type',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. regular',
		description: SHIPPING_TYPE_DESCRIPTION,
		displayOptions: { show: showOnlyForShipmentCreate },
		routing: { send: { type: 'body', property: 'type' } },
	},
	{
		displayName: 'Flow',
		name: 'flow',
		type: 'options',
		required: true,
		options: flowOptions,
		default: 'manual',
		description: 'Sets the initial status of the shipment and who triggers the pickup',
		displayOptions: { show: showOnlyForShipmentCreate },
		routing: { send: { type: 'body', property: 'flow' } },
	},
	{
		displayName: 'Internal Order ID',
		name: 'internalOrderId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. order-1234',
		description: 'Your own reference for the order',
		displayOptions: { show: showOnlyForShipmentCreate },
		routing: { send: { type: 'body', property: 'internalOrderId' } },
	},
	...shipmentAddressFields('from', showOnlyForShipmentCreate),
	...shipmentAddressFields('to', showOnlyForShipmentCreate),
	itemsField({ show: showOnlyForShipmentCreate, required: true, withSerialNumber: false }),
	simplifyShipmentField(showOnlyForShipmentCreate),
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyForShipmentCreate },
		options: [
			{
				displayName: 'Charge Amount',
				name: 'chargeAmount',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				description:
					"Amount the courier collects on delivery, in the currency of your account. Required by the 'Cash on Delivery' service.",
				routing: { send: { type: 'body', property: 'chargeAmount' } },
			},
			{
				displayName: 'Comments',
				name: 'comments',
				type: 'string',
				default: '',
				description: 'General comment about the shipment',
				routing: { send: { type: 'body', property: 'comments' } },
			},
			confField,
			currencyField,
			{
				displayName: 'Delivery Time Range',
				name: 'deliveryTimeRange',
				type: 'options',
				options: [
					{ name: 'AM', value: 'AM' },
					{ name: 'PM', value: 'PM' },
				],
				default: 'AM',
				description: "Preferred time of day. Needs a 'Scheduled Date' later than today.",
				routing: { send: { type: 'body', property: 'deliveryTimeRange' } },
			},
			{
				displayName: 'Delivery Validations',
				name: 'deliveryValidations',
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
				placeholder: 'Add Validation',
				default: {},
				description:
					'Codes the courier has to confirm with the recipient. Without a match, the courier is told not to deliver.',
				routing: { send: { type: 'body', property: 'delivery.validations' } },
				options: [
					{
						displayName: 'Validation',
						name: 'validation',
						values: [
							{
								displayName: 'Type',
								name: 'option',
								type: 'options',
								options: [
									{ name: 'Code', value: 'CODE' },
									{ name: 'DNI', value: 'DNI' },
									{ name: 'PIN', value: 'PIN' },
								],
								default: 'CODE',
							},
							{
								displayName: 'Accepted Codes',
								name: 'code',
								type: 'string',
								default: '',
								placeholder: 'e.g. 222',
								description: 'Values the recipient can give, separated by commas',
							},
							{
								displayName: 'Message',
								name: 'message',
								type: 'string',
								default: '',
								placeholder: 'e.g. Ask for the last 3 digits of the ID number',
								description:
									'What the courier reads in the app. Say exactly which digits to ask for.',
							},
						],
					},
				],
			},
			descriptionField,
			extraField,
			internalCodeField,
			{
				displayName: 'Packages Count',
				name: 'packagesCount',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description:
					"Number of physical packages to label. It is not the number of items: 'Items' describe the content, this is how many labels are needed.",
				routing: { send: { type: 'body', property: 'packagesCount' } },
			},
			scheduledDateField,
			{
				displayName: 'Services',
				name: 'services',
				type: 'multiOptions',
				options: [
					{
						name: 'Cash on Delivery',
						value: 'cash_on_delivery',
						description: "The courier collects the 'Charge Amount' on delivery",
					},
					{
						name: 'Insurance',
						value: 'seguros',
						description: 'Insures the shipment for its declared value',
					},
				],
				default: [],
				description: 'Extra services, billed separately and subject to availability in your country',
				routing: { send: { type: 'body', property: 'services' } },
			},
			settingsField,
		],
	},
];
