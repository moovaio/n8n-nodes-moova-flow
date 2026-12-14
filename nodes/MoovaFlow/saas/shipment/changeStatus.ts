import type { INodeProperties } from 'n8n-workflow';
import { SAAS_STATUS_OPTIONS } from '../../shared/constants';

const showOnlyForChangeStatus = {
	operation: ['changeStatus'],
	resource: ['shipment'],
};

const showOnlyForDelivered = {
	...showOnlyForChangeStatus,
	status: ['DELIVERED'],
};

const receiverField = (
	displayName: string,
	name: string,
	detail: string,
	description: string,
	required = false,
): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	...(required ? { required: true } : {}),
	default: '',
	description,
	displayOptions: { show: showOnlyForDelivered },
	routing: { send: { type: 'body', property: `details.${detail}` } },
});

export const saasShipmentChangeStatusDescription: INodeProperties[] = [
	{
		displayName: 'Status',
		name: 'status',
		type: 'options',
		required: true,
		displayOptions: { show: showOnlyForChangeStatus },
		options: SAAS_STATUS_OPTIONS,
		default: 'READY',
		description:
			'The status to move the shipment to. Moova rejects a status the shipment cannot reach from its current one.',
		routing: { send: { type: 'body', property: 'status' } },
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. absent_client',
		description:
			'The Moova reason code, such as absent_client, incorrect_address, rejected, canceled_by_client or other',
		displayOptions: {
			show: { ...showOnlyForChangeStatus, status: ['CANCELED', 'INCIDENCE', 'TOBERETURNED'] },
		},
		routing: { send: { type: 'body', property: 'details.reason' } },
	},
	// Moova closes a delivery only when the whole receiver block is sent, even with empty values.
	receiverField(
		'Receiver First Name',
		'receiverFirstName',
		'receiver_first_name',
		'First name of the person who received the package',
		true,
	),
	receiverField(
		'Receiver Last Name',
		'receiverLastName',
		'receiver_last_name',
		'Last name of the person who received the package',
	),
	receiverField(
		'Receiver Phone',
		'receiverPhone',
		'receiver_phone',
		'Phone of the person who received the package',
	),
	receiverField(
		'Receiver Address Street',
		'receiverAddressStreet',
		'receiver_address_street',
		'Street where the package was handed over',
	),
	receiverField(
		'Receiver Address Number',
		'receiverAddressNumber',
		'receiver_address_number',
		'Street number where the package was handed over',
	),
	receiverField(
		'Receiver Address Extra',
		'receiverAddressExtra',
		'receiver_address_extra',
		'Floor, apartment or any note about the handover',
	),
	receiverField(
		'Receiver Signature',
		'receiverSignature',
		'receiver_signature',
		'The signature captured at delivery. Leave it empty when there is none.',
	),
	{
		displayName: 'Receiver Type ID',
		name: 'receiverTypeId',
		type: 'number',
		default: 1,
		description:
			'The receiver type as defined by Moova. Use 1 unless Moova gave you another value.',
		displayOptions: { show: showOnlyForDelivered },
		routing: { send: { type: 'body', property: 'details.receiver_type_id' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showOnlyForChangeStatus },
		options: [
			{
				displayName: 'Comment',
				name: 'comment',
				type: 'string',
				default: '',
				description: 'More context about the status change',
				routing: { send: { type: 'body', property: 'details.comment' } },
			},
			{
				displayName: 'Courier ID',
				name: 'courierId',
				type: 'number',
				default: 0,
				description:
					'The ID of the courier that reports the status. Without it Moova keeps the courier already assigned to the shipment.',
				routing: { send: { type: 'body', property: 'courier_id' } },
			},
			{
				displayName: 'Details (JSON)',
				name: 'extraDetails',
				type: 'json',
				default: '{}',
				placeholder: 'e.g. {"comment": "Gate closed"}',
				description:
					'Any other detail Moova stores with the status change, as a JSON object. The fields above win when a key is repeated.',
				routing: { send: { type: 'body', property: 'extraDetails' } },
			},
		],
	},
];
