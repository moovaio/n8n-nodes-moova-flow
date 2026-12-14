import type { INodeProperties } from 'n8n-workflow';
import { saasAddressUpdateCollection } from '../../shared/descriptions';
import {
	descriptionField,
	internalCodeField,
	scheduledDateField,
} from '../../resources/shipment/fields';

const showOnlyForShipmentUpdate = {
	operation: ['update'],
	resource: ['shipment'],
};

export const saasShipmentUpdateDescription: INodeProperties[] = [
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyForShipmentUpdate },
		options: [
			descriptionField,
			internalCodeField,
			{
				displayName: 'Internal Extra ID',
				name: 'internalExtraId',
				type: 'string',
				default: '',
				description: 'An extra reference stored with the shipment',
				routing: { send: { type: 'body', property: 'internalExtraId' } },
			},
			{
				displayName: 'Internal Order ID',
				name: 'internalOrderId',
				type: 'string',
				default: '',
				description: 'The order reference stored with the shipment',
				routing: { send: { type: 'body', property: 'internalOrderId' } },
			},
			scheduledDateField,
		],
	},
	saasAddressUpdateCollection('from', showOnlyForShipmentUpdate),
	saasAddressUpdateCollection('to', showOnlyForShipmentUpdate),
];
