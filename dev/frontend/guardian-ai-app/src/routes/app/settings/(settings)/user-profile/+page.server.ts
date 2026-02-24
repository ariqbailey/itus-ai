import { createUserSystemPrompt } from '$lib/server/ai-integration/AIUtils';
import superuserClient from '$lib/server/superuser';
import type { Actions } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		let formData = Object.fromEntries(await request.formData());

		const member = locals?.user?.member ?? '';

		const companyData = await superuserClient.collection('members').getOne(member);

		superuserClient.collection('members').update(member, {
			role: formData.role as string,
			department: formData.department as string,
			responsibilities: formData.responsibilities as string,
			responseCharacter: formData.responseCharacter as string,
			picture: formData.picture
		});

		const result = createUserSystemPrompt(locals, {
			name: companyData.name as string,
			role: formData.role as string,
			department: formData.department as string,
			responsibilities: formData.responsibilities as string,
			responseCharacter: formData.responseCharacter as string,
			memberId: member
		});

		if (result !== null) {
			return {
				status: 200,
				body: 'Successfully updated the system prompt'
			};
		} else {
			return {
				status: 400,
				body: 'There was an issue creating the system prompt'
			};
		}
	}
};
