import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
import PocketBase, { ClientResponseError } from 'pocketbase';
import { currentUser } from './stores/users';

export function createInstance() {
	return new PocketBase(PUBLIC_POCKETBASE_URL);
}

export const pb = createInstance();

export function errorMessage(error: unknown) {
	const errorObj = error as ClientResponseError;
	console.error(errorObj.message);
	return errorObj.message;
}

export async function refreshAuth() {
	pb.authStore.loadFromCookie(document.cookie);
	// ensure that the model is expanded to include member data
	await pb.collection('users').authRefresh({
		expand: 'member'
	});
	currentUser.set(pb.authStore.record);
}
