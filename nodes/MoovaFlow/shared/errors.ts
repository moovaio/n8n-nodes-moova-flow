import type {
	IDataObject,
	IExecuteSingleFunctions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

interface ErrorCopy {
	message: string;
	description: string;
}

interface ErrorContext {
	statusCode: number;
	body: IDataObject;
	resource: string;
	operation: string;
}

const DUPLICATED_SHIPMENT_CODE = 40902;

function toObject(body: unknown): IDataObject {
	if (typeof body === 'string') {
		try {
			return toObject(JSON.parse(body));
		} catch {
			return { message: body };
		}
	}
	if (body !== null && typeof body === 'object' && !Array.isArray(body) && !Buffer.isBuffer(body)) {
		return body as IDataObject;
	}
	return {};
}

function validationDetails(body: IDataObject): string[] {
	if (!Array.isArray(body.errors)) return [];
	const details = (body.errors as IDataObject[])
		.map((entry) => entry?.detail)
		.filter((detail): detail is string => typeof detail === 'string' && detail !== '');
	return [...new Set(details)];
}

function apiMessage(body: IDataObject): string {
	if (typeof body.message === 'string') return body.message;
	return validationDetails(body).join(' ');
}

export function describeApiError({ statusCode, body, resource, operation }: ErrorContext): ErrorCopy {
	const rawMessage = apiMessage(body);

	if (statusCode === 401 || statusCode === 403) {
		return {
			message: 'Moova did not accept the credentials',
			description:
				'Check that the App ID and the App Key belong to the environment selected in the credential. Testing and production credentials are not interchangeable.',
		};
	}

	if (/budget not found/i.test(rawMessage)) {
		return {
			message: 'Moova has no rate for this shipment (Budget not found)',
			description:
				'No rate matches this origin, destination, shipping type and package size. Check that both addresses are complete, that the shipping type is enabled for your account, and that weights are in grams and dimensions in centimeters. To have a rate added, contact your Moova sales representative, or integrations@moova.io for the testing environment.',
		};
	}

	if (/address change without quote/i.test(rawMessage)) {
		return {
			message: 'Moova has no rate for the new address (Address change without quote)',
			description:
				'The shipment was not updated because its new origin and destination have no rate for its shipping type. Check the address, or ask Moova to add a rate for that route.',
		};
	}

	if (statusCode === 409 || body.code === DUPLICATED_SHIPMENT_CODE) {
		const existingId = (body.data as IDataObject | undefined)?.id;
		return {
			message: 'A shipment with this internal code already exists',
			description: `${
				existingId ? `The existing shipment ID is ${existingId}. ` : ''
			}Use a unique 'Internal Code' for each shipment, or keep working with the existing one.`,
		};
	}

	if (statusCode === 422) {
		const details = validationDetails(body).join(' ') || rawMessage;
		return {
			message: 'Moova could not validate the request',
			description: `${details} When several address formats are listed they are alternatives: each address needs only one of them.`.trim(),
		};
	}

	if (/pdf label error/i.test(rawMessage)) {
		return {
			message: 'Moova could not generate the label',
			description:
				"The shipment exists, but its label could not be generated. This usually means the destination address is invalid or incomplete: correct it with the 'Update' operation and request the label again.",
		};
	}

	if (statusCode === 404 && resource === 'shipment') {
		return {
			message: 'Shipment not found',
			description:
				operation === 'getByInternalCode'
					? "No shipment has this 'Internal Code' in the environment selected in the credential. This operation looks up the internal code, not the internal order ID."
					: "Use the full shipment ID (UUID) returned when the shipment was created, not the short ID or your internal code, and check that the credential points to the environment where the shipment exists.",
		};
	}

	if (statusCode >= 500 && resource === 'shipment' && operation === 'getAll') {
		return {
			message: 'Moova could not run this shipment search',
			description: `${rawMessage ? `Moova answered: "${rawMessage}". ` : ''}This usually means a filter or sort field does not exist. Check the 'Custom Filters (JSON)' field names, which must be the snake_case column names from the Moova documentation.`,
		};
	}

	return {
		message: `Moova responded with status ${statusCode}`,
		description:
			rawMessage ||
			'Try again in a few minutes. If it keeps happening, contact Moova support with the time of the request and an example payload.',
	};
}

export async function handleApiError(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode < 400) return items;

	const body = toObject(response.body);
	const { message, description } = describeApiError({
		statusCode: response.statusCode,
		body,
		resource: this.getNodeParameter('resource', '') as string,
		operation: this.getNodeParameter('operation', '') as string,
	});

	throw new NodeApiError(this.getNode(), body as JsonObject, {
		message,
		description,
		httpCode: String(response.statusCode),
	});
}
