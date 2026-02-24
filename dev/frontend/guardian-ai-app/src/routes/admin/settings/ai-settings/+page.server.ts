import superuserClient from '$lib/server/superuser';
import { getCompanySettings } from '$lib/settings';
import type { Actions } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		let formData = Object.fromEntries(await request.formData());

		const updateData = {
			aiModel: formData.aiModel as string,
			webSearching: formData.webSearching === 'on'
		};

		const company = locals?.user?.expand?.member?.company;
		const settings = await getCompanySettings(locals.pb, company);

		if (settings.id === '') {
			return superuserClient.collection('companySettings').create({
				...settings,
				...updateData
			});
		}

		await locals.pb.collection('companySettings').update(settings.id, updateData);
	}
};
