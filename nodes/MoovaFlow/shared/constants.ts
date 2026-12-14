import type { INodePropertyOptions } from 'n8n-workflow';

export const BASE_URL_EXPRESSION =
	'={{ $credentials.environment === "testing" ? "https://api-dev.moova.io" : "https://api-prod.moova.io" }}';

export const README_URL = 'https://github.com/moovaio/n8n-nodes-moova-flow?tab=readme-ov-file';

export const NODE_ICON = {
	light: 'file:moovaFlow.png',
	dark: 'file:moovaFlow.dark.png',
} as const;

export const SHIPMENT_STATUS_OPTIONS: INodePropertyOptions[] = [
	{ name: 'At Pickup Point', value: 'ATPICKUPPOINT' },
	{ name: 'Canceled', value: 'CANCELED' },
	{ name: 'Close to Arrive', value: 'close_to_arrive' },
	{ name: 'Confirmed', value: 'CONFIRMED' },
	{ name: 'Delivered', value: 'DELIVERED' },
	{ name: 'Draft', value: 'DRAFT' },
	{ name: 'In Transit', value: 'INTRANSIT' },
	{ name: 'Incidence', value: 'INCIDENCE' },
	{ name: 'Picked Up', value: 'PICKEDUP' },
	{ name: 'Ready', value: 'READY' },
	{ name: 'Ready at Store', value: 'READYATSTORE' },
	{ name: 'Received at Warehouse', value: 'RECEIVEDATWAREHOUSE' },
	{ name: 'Returned', value: 'RETURNED' },
	{ name: 'To Be Returned', value: 'TOBERETURNED' },
];

export const SAAS_STATUS_OPTIONS: INodePropertyOptions[] = [
	{ name: 'At Delivery Point', value: 'ATDELIVERYPOINT' },
	{ name: 'At Pickup Point', value: 'ATPICKUPPOINT' },
	{ name: 'Blocked', value: 'BLOCKED' },
	{ name: 'Canceled', value: 'CANCELED' },
	{ name: 'Close to Arrive', value: 'close_to_arrive' },
	{ name: 'Confirmed', value: 'CONFIRMED' },
	{ name: 'Delivered', value: 'DELIVERED' },
	{ name: 'Draft', value: 'DRAFT' },
	{ name: 'In Transit', value: 'INTRANSIT' },
	{ name: 'Incidence', value: 'INCIDENCE' },
	{ name: 'Picked Up', value: 'PICKEDUP' },
	{ name: 'Ready', value: 'READY' },
	{ name: 'Ready at Store', value: 'READYATSTORE' },
	{ name: 'Returned', value: 'RETURNED' },
	{ name: 'To Be Returned', value: 'TOBERETURNED' },
	{ name: 'Waiting', value: 'WAITING' },
];
