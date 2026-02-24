import { MSAL_CLIENT_ID, MSAL_CLIENT_SECRET } from '$env/static/private';
import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem.js';
import { getTokensWithAuthCode } from '$lib/server/microsoft/MicrosoftAzure';

export async function POST({ locals, request }) {
	const body = await request.json();

	const authCode = body.authCode ?? '';

	if (authCode === '') {
		return new Response('Auth code is required', {
			headers: { 'Content-Type': 'application/json' },
			status: 400
		});
	}

	const tokens = await getTokensWithAuthCode(authCode);
	const refreshToken = tokens.refreshToken;

	const graphlitClient = new GraphlitSystem(locals);

	try {
		await graphlitClient.createMicrosoftEmailFeed(
			locals,
			refreshToken,
			MSAL_CLIENT_ID,
			MSAL_CLIENT_SECRET
		);
	} catch (error: any) {
		return new Response('Graphlit feed failed to create', {
			headers: { 'Content-Type': 'application/json' },
			status: 500
		});
	}

	return new Response('Graphlit feed created', {
		headers: { 'Content-Type': 'application/json' }
	});
}
