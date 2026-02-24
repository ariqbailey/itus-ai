import { createCompanySystemPrompt } from '$lib/server/ai-integration/AIUtils';
import superuserClient from '$lib/server/superuser';
import { formatWebsiteWithProtocol } from '$lib/utils';
import type { Actions } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		let formData = Object.fromEntries(await request.formData());

		const company = locals?.user?.expand?.member?.company;

		const companyData = await superuserClient.collection('companies').getOne(company);

		superuserClient.collection('companies').update(company, {
			website: formatWebsiteWithProtocol(formData.website as string),
			...formData
		});

		// console.log(request.url)
		// console.log(formData)

		const result = await createCompanySystemPrompt(locals, {
			website: formData.website as string,
			company: companyData.name,
			coreServices: formData.coreServices as string,
			operationalChallenges: formData.operationalChallenges as string,
			integrationGoals: formData.aiIntegrationGoals as string,
			companyId: company
		});

		// console.log(result);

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

		// console.log(concatenatedText);
	}
};
