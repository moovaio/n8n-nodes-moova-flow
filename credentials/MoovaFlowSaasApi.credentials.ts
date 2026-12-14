import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';
import { BASE_URL_EXPRESSION } from '../nodes/MoovaFlow/shared/constants';

export class MoovaFlowSaasApi implements ICredentialType {
	name = 'moovaFlowSaasApi';

	displayName = 'Moova Flow SaaS API';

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
					description: 'Real shipments',
				},
				{
					name: 'Testing',
					value: 'testing',
					description: 'Nothing is delivered or billed',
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
			description: 'The App ID of the SaaS application, which is not the same as the B2B one',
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

	// The shipment list can take close to a minute on a large account, so a light list is used.
	test: ICredentialTestRequest = {
		request: {
			baseURL: BASE_URL_EXPRESSION,
			url: '/saas/companies-stores',
		},
	};
}
