import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';
import { BASE_URL_EXPRESSION } from '../nodes/MoovaFlow/shared/constants';

export class MoovaFlowApi implements ICredentialType {
	name = 'moovaFlowApi';

	displayName = 'Moova Flow API';

	icon: Icon = {
		light: 'file:../nodes/MoovaFlow/moovaFlow.png',
		dark: 'file:../nodes/MoovaFlow/moovaFlow.dark.png',
	};

	documentationUrl =
		'https://github.com/moovaio/n8n-nodes-moova-flow?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'Environment',
			name: 'environment',
			type: 'options',
			options: [
				{
					name: 'Production',
					value: 'production',
					description: 'Real shipments, credentials from dashboard.moova.io',
				},
				{
					name: 'Testing',
					value: 'testing',
					description: 'Nothing is delivered or billed, credentials from dev.moova.io',
				},
			],
			default: 'production',
			description: 'Each environment has its own App ID and App Key',
		},
		{
			displayName: 'App ID',
			name: 'appId',
			type: 'string',
			required: true,
			default: '',
		},
		// eslint-disable-next-line @n8n/community-nodes/credential-unnecessary-password -- the App Key is the account secret
		{
			displayName: 'App Key',
			name: 'appKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
		},
	];

	// Moova expects the raw App Key in Authorization: a "Bearer" prefix does not authenticate.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			qs: {
				appId: '={{$credentials.appId}}',
			},
			headers: {
				Authorization: '={{$credentials.appKey}}',
			},
		},
	};

	// The shipment list rejects bad credentials; the settings catalog answers without them.
	test: ICredentialTestRequest = {
		request: {
			baseURL: BASE_URL_EXPRESSION,
			url: '/b2b/shippings',
			qs: { limit: 1 },
		},
	};
}
