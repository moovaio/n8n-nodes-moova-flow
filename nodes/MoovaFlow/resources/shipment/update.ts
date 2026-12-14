import type { INodeProperties } from 'n8n-workflow';
import {
	shipmentAddressUpdateCollection,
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

const showOnlyForShipmentUpdate = {
	operation: ['update'],
	resource: ['shipment'],
};

export const shipmentUpdateDescription: INodeProperties[] = [
	simplifyShipmentField(showOnlyForShipmentUpdate),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyForShipmentUpdate },
		options: [
			confField,
			currencyField,
			descriptionField,
			extraField,
			{
				displayName: 'Flow',
				name: 'flow',
				type: 'options',
				options: flowOptions,
				default: 'manual',
				routing: { send: { type: 'body', property: 'flow' } },
			},
			internalCodeField,
			{
				displayName: 'Label',
				name: 'label',
				type: 'string',
				default: '',
				description: 'Label of the shipment',
				routing: { send: { type: 'body', property: 'label' } },
			},
			scheduledDateField,
			settingsField,
			{
				displayName: 'Shipping Type',
				name: 'type',
				type: 'string',
				default: '',
				placeholder: 'e.g. regular',
				description: SHIPPING_TYPE_DESCRIPTION,
				routing: { send: { type: 'body', property: 'type' } },
			},
		],
	},
	shipmentAddressUpdateCollection('from', showOnlyForShipmentUpdate),
	shipmentAddressUpdateCollection('to', showOnlyForShipmentUpdate),
];
