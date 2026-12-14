import type { INodeProperties } from 'n8n-workflow';
import { simplifyShipmentField } from '../../shared/descriptions';

const showOnlyForShipmentChangeStatus = {
	operation: ['changeStatus'],
	resource: ['shipment'],
};

const showOnlyWithReason = {
	...showOnlyForShipmentChangeStatus,
	status: ['CANCELED', 'TOBERETURNED'],
};

export const shipmentChangeStatusDescription: INodeProperties[] = [
	{
		displayName: 'Status',
		name: 'status',
		type: 'options',
		required: true,
		displayOptions: { show: showOnlyForShipmentChangeStatus },
		// Moova sets every other status itself and reports it through the webhook.
		options: [
			{
				name: 'Canceled',
				value: 'CANCELED',
				description: 'Cancel a shipment that has not been prepared yet',
			},
			{
				name: 'Ready',
				value: 'READY',
				description: 'The package is ready for pickup',
			},
			{
				name: 'Ready at Store',
				value: 'READYATSTORE',
				description:
					'The package is ready at the store to be taken to a Moova warehouse. Only for shipments created for the warehouse circuit.',
			},
			{
				name: 'To Be Returned',
				value: 'TOBERETURNED',
				description:
					'Cancel a shipment the courier already has, so the package goes back with the same courier',
			},
		],
		default: 'READY',
		description: 'The status to move the shipment to',
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Order canceled by the customer',
		description: 'Why the shipment is being canceled or returned. It is sent back in the webhook.',
		displayOptions: { show: showOnlyWithReason },
		routing: { send: { type: 'body', property: 'reason' } },
	},
	simplifyShipmentField(showOnlyForShipmentChangeStatus),
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyWithReason },
		options: [
			{
				displayName: 'Reason Details',
				name: 'reasonDetails',
				type: 'string',
				default: '',
				description: 'More context about the reason',
				routing: { send: { type: 'body', property: 'details.reason' } },
			},
		],
	},
];
