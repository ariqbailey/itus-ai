import { addOrUpdateMember } from '$lib/server/users/add-member';
import type { Actions } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const createUser = Object.fromEntries(await request.formData());
		return addOrUpdateMember(createUser, locals);
	}
};
