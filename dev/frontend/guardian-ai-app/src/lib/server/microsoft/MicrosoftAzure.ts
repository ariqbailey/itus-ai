import {
	MSAL_CLIENT_ID,
	MSAL_CLIENT_SECRET,
	MSAL_REDIRECT_URI,
	MSAL_TENANT_ID
} from '$env/static/private';
import {
	PublicClientApplication,
	Configuration,
	AuthorizationCodeRequest,
	TokenCache,
	ConfidentialClientApplication
} from '@azure/msal-node';

const config: Configuration = {
	auth: {
		clientId: MSAL_CLIENT_ID,
		authority: 'https://login.microsoftonline.com/common',
		clientSecret: MSAL_CLIENT_SECRET
	}
};

const pca = new PublicClientApplication(config);

export async function getAuthCodeUrl(): Promise<string> {
	const authCodeUrlParameters = {
		scopes: ['user.read', 'mail.read', 'offline_access'],
		redirectUri: MSAL_REDIRECT_URI
	};

	const url = await pca.getAuthCodeUrl(authCodeUrlParameters);
	return url;
}

export async function getTokensWithAuthCode(authCode: string) {
	const scopes = 'user.read mail.read offline_access';

	const tokenRequestBody = new URLSearchParams({
		client_id: MSAL_CLIENT_ID,
		client_secret: MSAL_CLIENT_SECRET,
		grant_type: 'authorization_code',
		code: authCode,
		redirect_uri: MSAL_REDIRECT_URI,
		scope: scopes
	});

	const response = await fetch(`https://login.microsoftonline.com/common/oauth2/v2.0/token`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: tokenRequestBody
	});

	if (!response.ok) {
		throw new Error(`Failed to fetch tokens: ${response.statusText}`);
	}

	const tokenResponse = await response.json();
	return {
		accessToken: tokenResponse.access_token,
		refreshToken: tokenResponse.refresh_token,
		expiresIn: tokenResponse.expires_in
	};
}
