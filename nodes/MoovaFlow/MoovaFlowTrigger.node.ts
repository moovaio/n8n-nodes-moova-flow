import { createHash, timingSafeEqual } from 'crypto';
import type {
	IDataObject,
	IHookFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { NODE_ICON, README_URL, SHIPMENT_STATUS_OPTIONS } from './shared/constants';

const digest = (value: string) => createHash('sha256').update(value).digest();

// Hashing both sides first gives them the equal length a constant-time comparison needs.
const matchesSecret = (received: string, expected: string) =>
	timingSafeEqual(digest(received), digest(expected));

const isNotice = (value: unknown): value is IDataObject =>
	value !== null && typeof value === 'object' && !Array.isArray(value);

function toNotices(body: unknown): IDataObject[] {
	if (typeof body === 'string') {
		try {
			return toNotices(JSON.parse(body));
		} catch {
			return [];
		}
	}
	return (Array.isArray(body) ? body : [body]).filter(isNotice);
}

function shouldTrigger(notice: IDataObject, events: string[], statuses: string[]): boolean {
	const status = typeof notice.status === 'string' ? notice.status.toUpperCase() : '';
	if (status === '') return events.includes('evidence');
	return events.includes('status') && (statuses.length === 0 || statuses.includes(status));
}

function assertVerificationHeaderIsComplete(context: IHookFunctions): void {
	const name = (context.getNodeParameter('verificationHeaderName', '') as string).trim();
	const value = context.getNodeParameter('verificationHeaderValue', '') as string;
	if ((name === '') === (value === '')) return;

	throw new NodeOperationError(
		context.getNode(),
		'The verification header needs both a name and a value',
		{
			description:
				"Fill in both 'Verification Header Name' and 'Verification Header Value', or clear both to accept every request.",
		},
	);
}

export class MoovaFlowTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Moova Flow Trigger',
		name: 'moovaFlowTrigger',
		icon: NODE_ICON,
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when Moova reports a shipment status change or new evidence',
		defaults: {
			name: 'Moova Flow Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				responseData: 'noData',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: `Moova does not learn this URL by itself. Paste the <b>Production URL</b> in the API section of the Moova Dashboard and keep this workflow active: Moova turns its webhook off after 7 deliveries without a 200 answer. <a href="${README_URL}#moova-flow-trigger" target="_blank">Setup guide</a>`,
				name: 'setupNotice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Trigger On',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: ['evidence', 'status'],
				options: [
					{
						name: 'Evidence Added',
						value: 'evidence',
						description:
							'A notice without a status, such as a new delivery photo, signature or comment',
					},
					{
						name: 'Status Changed',
						value: 'status',
						description: 'A shipment moved to a new status',
					},
				],
			},
			{
				displayName: 'Statuses',
				name: 'statuses',
				type: 'multiOptions',
				default: [],
				options: SHIPMENT_STATUS_OPTIONS,
				description:
					'The statuses that start the workflow. Leave empty to start it on every status change. Moova can report the same status more than once for a shipment.',
				displayOptions: {
					show: {
						events: ['status'],
					},
				},
			},
			{
				displayName: 'Verification Header Name',
				name: 'verificationHeaderName',
				type: 'string',
				default: '',
				placeholder: 'e.g. X-Moova-Secret',
				description:
					'The name of a secret header that every request must carry. Add the same header to the webhook in the Moova Dashboard. Leave empty to accept every request.',
			},
			{
				displayName: 'Verification Header Value',
				name: 'verificationHeaderValue',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description:
					'The secret value the header must carry. Requests without it are rejected and do not start the workflow.',
			},
		],
	};

	webhookMethods = {
		default: {
			// Moova keeps a single webhook URL per account, so registering it here would replace the one in use.
			async checkExists(this: IHookFunctions): Promise<boolean> {
				assertVerificationHeaderIsComplete(this);
				return true;
			},
			async create(this: IHookFunctions): Promise<boolean> {
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const headerName = (this.getNodeParameter('verificationHeaderName', '') as string).trim();

		if (headerName !== '') {
			const expected = this.getNodeParameter('verificationHeaderValue', '') as string;
			const received = this.getHeaderData()[headerName.toLowerCase()];

			if (expected === '' || typeof received !== 'string' || !matchesSecret(received, expected)) {
				this.getResponseObject().status(403).json({ message: 'Forbidden' });
				return { noWebhookResponse: true };
			}
		}

		const events = this.getNodeParameter('events', []) as string[];
		const statuses = (this.getNodeParameter('statuses', []) as string[]).map((status) =>
			status.toUpperCase(),
		);

		const items: INodeExecutionData[] = toNotices(this.getBodyData())
			.filter((notice) => shouldTrigger(notice, events, statuses))
			.map((notice) => ({ json: notice }));

		// Moova disables the webhook after repeated non-200 answers, so skipped notices are acknowledged too.
		if (items.length === 0) return {};

		return { workflowData: [items] };
	}
}
