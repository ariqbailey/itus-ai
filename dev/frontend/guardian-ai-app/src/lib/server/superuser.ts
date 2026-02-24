import { POCKETBASE_ADMIN_PASSWORD, POCKETBASE_ADMIN_USERNAME } from '$env/static/private';
import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
import PocketBase from 'pocketbase';

const superuserClient = new PocketBase(PUBLIC_POCKETBASE_URL);

superuserClient.autoCancellation(false);

await superuserClient
	.collection('_superusers')
	.authWithPassword(POCKETBASE_ADMIN_USERNAME, POCKETBASE_ADMIN_PASSWORD, {
		autoRefreshThreshold: 30 * 60
	});

export default superuserClient;
