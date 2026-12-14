import type { INodeProperties } from 'n8n-workflow';
import { COUNTRY_DESCRIPTION } from '../../shared/descriptions';

const showOnlyForWarehouses = {
	resource: ['warehouse'],
};

interface QueryFieldOptions {
	queryName?: string;
	placeholder?: string;
	description?: string;
	type?: 'string' | 'number';
}

function queryField(
	searchBy: string,
	name: string,
	displayName: string,
	{ queryName = name, placeholder, description, type = 'string' }: QueryFieldOptions = {},
): INodeProperties {
	return {
		displayName,
		name,
		type,
		...(type === 'number' ? { typeOptions: { numberPrecision: 8 } } : {}),
		required: true,
		default: type === 'number' ? 0 : '',
		...(placeholder ? { placeholder } : {}),
		...(description ? { description } : {}),
		displayOptions: { show: { ...showOnlyForWarehouses, searchBy: [searchBy] } },
		routing: {
			send: { type: 'query', property: queryName, propertyInDotNotation: false },
		},
	};
}

export const warehouseDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForWarehouses,
		},
		options: [
			{
				name: 'Get Closest',
				value: 'getClosest',
				action: 'Get closest warehouse',
				description:
					'Retrieve the Moova warehouse closest to an address, with the place ID to use in a shipment',
				routing: {
					request: {
						method: 'GET',
						url: '/b2b/warehouses/closest',
					},
				},
			},
		],
		default: 'getClosest',
	},
	{
		displayName: 'Search By',
		name: 'searchBy',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForWarehouses,
		},
		options: [
			{
				name: 'Coordinates',
				value: 'coords',
				description: 'Latitude and longitude',
			},
			{
				name: 'Full Address',
				value: 'address',
				description: 'One line of text with street, number, city and country',
			},
			{
				name: 'Moova Place ID',
				value: 'placeId',
				description: 'The ID of an address already known to Moova',
			},
			{
				name: 'Street and Number',
				value: 'street',
				description: 'Street, number, city, state and country in separate fields',
			},
		],
		default: 'address',
		description: 'How the address is given',
	},
	queryField('address', 'address', 'Address', {
		placeholder: 'e.g. Amenabar 1444, CABA, Argentina',
	}),
	queryField('coords', 'latitude', 'Latitude', { queryName: 'coords[lat]', type: 'number' }),
	queryField('coords', 'longitude', 'Longitude', { queryName: 'coords[lng]', type: 'number' }),
	queryField('placeId', 'placeId', 'Moova Place ID', {
		type: 'number',
		description: "The numeric 'placeId' Moova returns for an address. It is not the Google Place ID.",
	}),
	queryField('street', 'street', 'Street', { placeholder: 'e.g. Amenabar' }),
	queryField('street', 'number', 'Number', { placeholder: 'e.g. 1444' }),
	queryField('street', 'city', 'City', { placeholder: 'e.g. Colegiales' }),
	queryField('street', 'state', 'State', { placeholder: 'e.g. CABA' }),
	queryField('street', 'country', 'Country', {
		placeholder: 'e.g. AR',
		description: COUNTRY_DESCRIPTION,
	}),
];
