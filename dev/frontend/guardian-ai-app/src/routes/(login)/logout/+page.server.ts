import { redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ locals }) => {
		locals.pb.authStore.clear();
		locals.user = null;

		if (import.meta.env.MODE === 'development') {
			throw redirect(303, '/');
		}

		throw redirect(303, 'https://itus.ai/');
	}
};
