import { error, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { errorMessage } from '$lib/pocketbase';

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const data = Object.fromEntries(await request.formData()) as {
			email: string;
			password: string;
		};

		let redirectTo = '/app/chat';

		try {
			// authenticate user
			await locals.pb.collection('users').authWithPassword(data.email.toLowerCase(), data.password);

			//redirect to the page the user was trying to access
			const redirectToParam = url?.searchParams?.get('redirectTo');
			redirectTo =
				redirectToParam !== undefined && redirectToParam !== null
					? `${redirectToParam}`
					: redirectTo;
		} catch (e) {
			throw error(401, {
				message: errorMessage(e)
			});
		}

		throw redirect(303, redirectTo);
	}
};
