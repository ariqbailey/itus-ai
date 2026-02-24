import { errorMessage } from '$lib/pocketbase';
import { error, type Actions, redirect } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const data = Object.fromEntries(await request.formData()) as {
			password: string;
			confirm_password: string;
			token: string;
		};

		try {
			await locals.pb
				.collection('users')
				.confirmPasswordReset(data.token, data.password, data.confirm_password);
		} catch (e) {
			throw error(401, {
				message: errorMessage(e)
			});
		}

		throw redirect(303, '/login?redirectTo=/app/settings/user-profile');
	}
};
