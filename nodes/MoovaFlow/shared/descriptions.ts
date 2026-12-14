import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

export type AddressEnd = 'from' | 'to';
type Show = NonNullable<IDisplayOptions['show']>;

const END_LABEL: Record<AddressEnd, string> = { from: 'Origin', to: 'Destination' };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface AddressFieldOptions {
	bodyPath?: string;
	description?: string;
	placeholder?: string;
	type?: 'string' | 'number';
}

export function requiredAddressField(
	end: AddressEnd,
	key: string,
	label: string,
	show: Show,
	{ bodyPath = key, description, placeholder, type = 'string' }: AddressFieldOptions = {},
): INodeProperties {
	return {
		displayName: `${END_LABEL[end]} ${label}`,
		name: `${end}${capitalize(key)}`,
		type,
		...(type === 'number' ? { typeOptions: { numberPrecision: 8 } } : {}),
		required: true,
		default: type === 'number' ? 0 : '',
		...(placeholder ? { placeholder } : {}),
		...(description ? { description } : {}),
		displayOptions: { show },
		routing: { send: { type: 'body', property: `${end}.${bodyPath}` } },
	};
}

export function optionalAddressField(
	end: AddressEnd,
	key: string,
	label: string,
	{ bodyPath = key, description, placeholder, type = 'string' }: AddressFieldOptions = {},
): INodeProperties {
	return {
		displayName: label,
		name: key,
		type,
		...(type === 'number' ? { typeOptions: { numberPrecision: 8 } } : {}),
		default: type === 'number' ? 0 : '',
		...(placeholder ? { placeholder } : {}),
		...(description ? { description } : {}),
		routing: { send: { type: 'body', property: `${end}.${bodyPath}` } },
	};
}

const FLOOR_DESCRIPTION =
	'Keep the floor out of the street and address fields: it is not used to geolocate and prevents the address from being found';
const APARTMENT_DESCRIPTION =
	'Keep the apartment out of the street and address fields: it is not used to geolocate and prevents the address from being found';
export const COUNTRY_DESCRIPTION = 'Two-letter ISO country code';
const FIRST_NAME_DESCRIPTION =
	"If you only have the full name, put it here and leave 'Contact Last Name' empty. Moova joins both fields.";

function contactFields(end: AddressEnd, includeFirstName: boolean): INodeProperties[] {
	return [
		optionalAddressField(end, 'contactEmail', 'Contact Email', {
			bodyPath: 'contact.email',
			placeholder: 'e.g. nathan@example.com',
		}),
		...(includeFirstName
			? [
					optionalAddressField(end, 'contactFirstName', 'Contact First Name', {
						bodyPath: 'contact.firstName',
						placeholder: 'e.g. Nathan',
						description: FIRST_NAME_DESCRIPTION,
					}),
				]
			: []),
		optionalAddressField(end, 'contactLastName', 'Contact Last Name', {
			bodyPath: 'contact.lastName',
			placeholder: 'e.g. Smith',
		}),
		optionalAddressField(end, 'contactPhone', 'Contact Phone', {
			bodyPath: 'contact.phone',
			placeholder: 'e.g. +541112345678',
		}),
	];
}

function messageField(end: AddressEnd): INodeProperties[] {
	if (end !== 'to') return [];
	return [
		optionalAddressField(end, 'message', 'Message', {
			description: 'Special message for this destination',
		}),
	];
}

function strictPostalCodeField(end: AddressEnd): INodeProperties[] {
	if (end !== 'to') return [];
	return [
		{
			displayName: 'Strict Postal Code',
			name: 'postalCodeStrict',
			type: 'boolean',
			default: true,
			description:
				'Whether to compare the postal code you send with the one Moova detects from the coordinates. On a mismatch the shipment is still created, but flagged for review before dispatch.',
			routing: { send: { type: 'body', property: `${end}.postalCodeStrict` } },
		},
	];
}

function instructionsField(end: AddressEnd): INodeProperties {
	return optionalAddressField(end, 'instructions', 'Instructions', {
		placeholder: end === 'from' ? 'e.g. Pick up at the loading dock' : 'e.g. Leave at the front desk',
		description:
			end === 'from'
				? 'Notes for the courier at pickup'
				: 'Notes for the courier at delivery. They are printed on the label.',
	});
}

export function shipmentAddressFields(end: AddressEnd, show: Show): INodeProperties[] {
	const label = END_LABEL[end];
	const formatName = `${end}AddressFormat`;
	const when = (...formats: string[]): Show => ({ ...show, [formatName]: formats });

	return [
		{
			displayName: `${label} Address Format`,
			name: formatName,
			type: 'options',
			noDataExpression: true,
			displayOptions: { show },
			options: [
				{
					name: 'Coordinates',
					value: 'coords',
					description: 'Latitude and longitude, plus the written address for the courier',
				},
				{
					name: 'Full Address',
					value: 'address',
					description: 'One line of text with street, number, city and country',
				},
				{
					name: 'Google Place ID',
					value: 'googlePlaceId',
					description: 'The Place ID from Google Places, the most reliable format',
				},
				{
					name: 'Moova Place ID',
					value: 'placeId',
					description: 'The ID of an address already known to Moova, such as a warehouse',
				},
				{
					name: 'Street and Number',
					value: 'street',
					description: 'Street, number, city, state and country in separate fields',
				},
			],
			default: 'address',
			description: 'How the address is given. Moova needs only one format per address.',
		},
		requiredAddressField(end, 'address', 'Address', when('address'), {
			placeholder: 'e.g. Av. Santa Fe 1234, CABA, Buenos Aires, Argentina',
			description:
				'Street, number, city, state and country. Put floor, apartment and delivery notes in their own fields, because extra text prevents the address from being found.',
		}),
		requiredAddressField(end, 'street', 'Street', when('street'), {
			placeholder: 'e.g. Av. Corrientes',
		}),
		requiredAddressField(end, 'number', 'Number', when('street'), { placeholder: 'e.g. 300' }),
		requiredAddressField(end, 'city', 'City', when('street'), { placeholder: 'e.g. CABA' }),
		requiredAddressField(end, 'state', 'State', when('street'), {
			placeholder: 'e.g. Buenos Aires',
		}),
		requiredAddressField(end, 'country', 'Country', when('street'), {
			placeholder: 'e.g. AR',
			description: COUNTRY_DESCRIPTION,
		}),
		requiredAddressField(end, 'latitude', 'Latitude', when('coords'), {
			bodyPath: 'coords.lat',
			type: 'number',
		}),
		requiredAddressField(end, 'longitude', 'Longitude', when('coords'), {
			bodyPath: 'coords.lng',
			type: 'number',
		}),
		requiredAddressField(end, 'writtenAddress', 'Written Address', when('coords'), {
			bodyPath: 'addressDescription',
			placeholder: 'e.g. Av. Callao 1234, CABA, Buenos Aires, Argentina',
			description: 'The address in words for the courier, required when sending coordinates',
		}),
		requiredAddressField(end, 'googlePlaceId', 'Google Place ID', when('googlePlaceId'), {
			placeholder: 'e.g. ChIJfzoxtbnKvJUR2O-zSUSNVlY',
			description: 'Not the same as the Moova place ID returned in shipment responses',
		}),
		requiredAddressField(end, 'placeId', 'Moova Place ID', when('placeId'), {
			type: 'number',
			description:
				"The numeric 'placeId' returned by Moova, for example by the 'Get Closest' warehouse operation",
		}),
		{
			displayName: `${label} Contact First Name`,
			name: `${end}ContactFirstName`,
			type: 'string',
			required: true,
			default: '',
			placeholder: 'e.g. Nathan',
			description: FIRST_NAME_DESCRIPTION.replace(
				"'Contact Last Name'",
				`'Contact Last Name' in '${label} Additional Fields'`,
			),
			displayOptions: { show },
			routing: { send: { type: 'body', property: `${end}.contact.firstName` } },
		},
		{
			displayName: `${label} Additional Fields`,
			name: `${end}AdditionalFields`,
			type: 'collection',
			placeholder: 'Add Field',
			default: {},
			displayOptions: { show },
			options: [
				optionalAddressField(end, 'apartment', 'Apartment', {
					description: APARTMENT_DESCRIPTION,
				}),
				...contactFields(end, false),
				optionalAddressField(end, 'floor', 'Floor', { description: FLOOR_DESCRIPTION }),
				instructionsField(end),
				...messageField(end),
				optionalAddressField(end, 'postalCode', 'Postal Code', {
					placeholder: 'e.g. 1425',
					description: 'Worth sending with every address format',
				}),
				...strictPostalCodeField(end),
				{
					...optionalAddressField(end, 'addressDescription', 'Written Address', {
						description:
							"The address in words for the courier. Moova adds it at the start of 'Instructions'.",
					}),
					displayOptions: { hide: { [`/${formatName}`]: ['coords'] } },
				},
			],
		},
	];
}

export function shipmentAddressUpdateCollection(end: AddressEnd, show: Show): INodeProperties {
	const label = END_LABEL[end];

	return {
		displayName: label,
		name: end,
		type: 'collection',
		placeholder: `Add ${label} Field`,
		default: {},
		description: 'Changing an address makes Moova quote the shipment again',
		displayOptions: { show },
		options: [
			optionalAddressField(end, 'address', 'Address', {
				placeholder: 'e.g. Av. Santa Fe 1234, CABA, Buenos Aires, Argentina',
				description: 'The full address in one line, without floor or apartment',
			}),
			optionalAddressField(end, 'apartment', 'Apartment', { description: APARTMENT_DESCRIPTION }),
			optionalAddressField(end, 'city', 'City'),
			...contactFields(end, true),
			optionalAddressField(end, 'country', 'Country', {
				placeholder: 'e.g. AR',
				description: COUNTRY_DESCRIPTION,
			}),
			optionalAddressField(end, 'floor', 'Floor', { description: FLOOR_DESCRIPTION }),
			optionalAddressField(end, 'googlePlaceId', 'Google Place ID'),
			instructionsField(end),
			optionalAddressField(end, 'latitude', 'Latitude', { bodyPath: 'coords.lat', type: 'number' }),
			optionalAddressField(end, 'longitude', 'Longitude', {
				bodyPath: 'coords.lng',
				type: 'number',
			}),
			...messageField(end),
			optionalAddressField(end, 'number', 'Number'),
			optionalAddressField(end, 'postalCode', 'Postal Code'),
			{
				displayName: 'Resolve Address Again',
				name: 'resetGooglePlaceId',
				type: 'boolean',
				default: true,
				description:
					'Whether to discard the stored Google Place ID so Moova geolocates the new street, number and city. Use it to fix a shipment whose place ID came back empty.',
				routing: {
					send: {
						type: 'body',
						property: `${end}.googlePlaceId`,
						value: '={{ $value ? null : undefined }}',
					},
				},
			},
			optionalAddressField(end, 'state', 'State'),
			optionalAddressField(end, 'street', 'Street'),
			...strictPostalCodeField(end),
			optionalAddressField(end, 'addressDescription', 'Written Address', {
				description: 'The address in words for the courier',
			}),
		],
	};
}

export function saasAddressUpdateCollection(end: AddressEnd, show: Show): INodeProperties {
	const label = END_LABEL[end];

	return {
		displayName: label,
		name: end,
		type: 'collection',
		placeholder: `Add ${label} Field`,
		default: {},
		description:
			'Only the fields you add are changed. The address itself stays as it is unless a street, a Google Place ID or a Moova place ID is sent.',
		displayOptions: { show },
		options: [
			optionalAddressField(end, 'city', 'City'),
			...contactFields(end, true),
			optionalAddressField(end, 'country', 'Country', {
				placeholder: 'e.g. AR',
				description: COUNTRY_DESCRIPTION,
			}),
			optionalAddressField(end, 'floor', 'Floor', { description: FLOOR_DESCRIPTION }),
			optionalAddressField(end, 'googlePlaceId', 'Google Place ID'),
			instructionsField(end),
			optionalAddressField(end, 'placeId', 'Moova Place ID', {
				type: 'number',
				description: "The numeric 'placeId' of an address already known to Moova",
			}),
			optionalAddressField(end, 'number', 'Number'),
			optionalAddressField(end, 'state', 'State'),
			optionalAddressField(end, 'street', 'Street'),
			optionalAddressField(end, 'addressDescription', 'Written Address', {
				description: 'The address in words for the courier',
			}),
		],
	};
}

interface ItemsFieldOptions {
	show: Show;
	required: boolean;
	withSerialNumber: boolean;
}

export function itemsField({ show, required, withSerialNumber }: ItemsFieldOptions): INodeProperties {
	const serialNumber: INodeProperties[] = withSerialNumber
		? [{ displayName: 'Serial Number', name: 'serialNumber', type: 'string', default: '' }]
		: [];

	return {
		displayName: 'Items',
		name: 'items',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Item',
		required,
		default: {},
		description:
			'What is being shipped. Moova calculates the package size and the price from the weight and dimensions, measured on the packed parcel.',
		displayOptions: { show },
		routing: { send: { type: 'body', property: 'items' } },
		options: [
			{
				displayName: 'Item',
				name: 'item',
				values: [
					{
						displayName: 'Currency',
						name: 'currency',
						type: 'string',
						default: '',
						placeholder: 'e.g. ARS',
						description: 'ISO 4217 code of the item price',
					},
					{
						displayName: 'Description',
						name: 'description',
						type: 'string',
						default: '',
						description: 'What the item contains, up to 500 characters',
					},
					{
						displayName: 'Height (Cm)',
						name: 'height',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 0,
						description: 'Height in centimeters',
					},
					{
						displayName: 'Length (Cm)',
						name: 'length',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 0,
						description: 'Length in centimeters',
					},
					{
						displayName: 'Price',
						name: 'price',
						type: 'number',
						typeOptions: { minValue: 0, numberPrecision: 2 },
						default: 0,
						description: 'Declared value of the item',
					},
					{
						displayName: 'Quantity',
						name: 'quantity',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 1,
						description: 'Number of units of this item',
					},
					{
						displayName: 'Reference Code',
						name: 'referenceCode',
						type: 'string',
						default: '',
						description: 'Your own product code',
					},
					...serialNumber,
					{
						displayName: 'Weight (G)',
						name: 'weight',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 0,
						description: 'Weight in grams: 1500 is 1.5 kg',
					},
					{
						displayName: 'Width (Cm)',
						name: 'width',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 0,
						description: 'Width in centimeters',
					},
				],
			},
		],
	};
}

const SHIPMENT_ID_DESCRIPTION =
	'The full ID (UUID) Moova returned when the shipment was created. The short ID and your internal code do not work here.';

export function shipmentIdField(show: Show, description = SHIPMENT_ID_DESCRIPTION): INodeProperties {
	return {
		displayName: 'Shipment ID',
		name: 'shippingId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 6c7f76d0-7f67-11f0-b5d0-e1aa5ea0996c',
		description,
		displayOptions: { show },
	};
}

export function simplifyShipmentField(
	show: Show,
	extraProperties: Record<string, string> = {},
): INodeProperties {
	return {
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show },
		routing: {
			output: {
				postReceive: [
					{
						type: 'setKeyValue',
						enabled: '={{ $value }}',
						properties: {
							id: '={{ $responseItem.id }}',
							status: '={{ $responseItem.status }}',
							internalCode: '={{ $responseItem.internalCode }}',
							internalOrderId: '={{ $responseItem.internalOrderId }}',
							type: '={{ $responseItem.type }}',
							price: '={{ $responseItem.price }}',
							currency: '={{ $responseItem.currency }}',
							fromAddress: '={{ $responseItem.from?.address }}',
							toAddress: '={{ $responseItem.to?.address }}',
							addressErrors: '={{ $responseItem.addressErrors ?? null }}',
							...extraProperties,
						},
					},
				],
			},
		},
	};
}
