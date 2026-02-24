import { errorMessage } from '$lib/pocketbase';
import { error, type Actions, redirect } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const data = Object.fromEntries(await request.formData()) as {
			email: string;
		};

		try {
			// authenticate user
			await locals.pb.collection('users').requestPasswordReset(data.email.toLowerCase());
		} catch (e) {
			throw error(401, {
				message: errorMessage(e)
			});
		}
	}
};
