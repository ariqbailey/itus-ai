import { currentUser } from '$lib/stores/users';
import { redirect } from '@sveltejs/kit';

export async function load({}) {
	if (currentUser) {
		throw redirect(302, '/app/chat');
	} else {
		throw redirect(302, '/login');
	}
}
