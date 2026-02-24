import { getAuthCodeUrl } from '$lib/server/microsoft/MicrosoftAzure.js';

export async function GET({ request }) {
	const authCodeUrl = await getAuthCodeUrl();

	return new Response(JSON.stringify({ url: authCodeUrl }), {
		headers: { 'Content-Type': 'application/json' }
	});
}
