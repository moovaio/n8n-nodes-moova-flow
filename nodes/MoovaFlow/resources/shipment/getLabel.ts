import type { INodeProperties, INodePropertyRouting } from 'n8n-workflow';

const showOnlyForShipmentGetLabel = {
	operation: ['getLabel'],
	resource: ['shipment'],
};

// These formats answer with the raw file instead of JSON, so the text is wrapped into an item.
const wrapRawLabel = (format: string): INodePropertyRouting => ({
	output: {
		postReceive: [
			{
				type: 'setKeyValue',
				properties: { format, content: '={{ $response.body }}' },
			},
		],
	},
});

export const shipmentGetLabelDescription: INodeProperties[] = [
	{
		displayName: 'Format',
		name: 'format',
		type: 'options',
		displayOptions: { show: showOnlyForShipmentGetLabel },
		options: [
			{
				name: 'HTML',
				value: 'html',
				description: 'The label as HTML, to preview or print from a browser',
				routing: wrapRawLabel('html'),
			},
			{
				name: 'PDF',
				value: 'pdf',
				description: 'A link to the label as a PDF file',
			},
			{
				name: 'Structured Data',
				value: 'data',
				description: 'The label content as data, to build your own label design',
			},
			{
				name: 'ZPL',
				value: 'zpl',
				description: 'The raw ZPL code for thermal printers',
				routing: wrapRawLabel('zpl'),
			},
		],
		default: 'pdf',
		description: 'The label can be requested in any shipment status, including DRAFT',
		routing: { send: { type: 'query', property: 'format' } },
	},
];
