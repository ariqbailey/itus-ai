import superuserClient from '$lib/server/superuser';
import { getCompanySettings } from '$lib/settings';
import type { Actions } from '@sveltejs/kit';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		let formData = Object.fromEntries(await request.formData());

		const updateData = {
			fuzzyMatching: formData.fuzzyMatching === 'on',
			fuzzyMatchingSimilarityThreshold: parseFloat(
				formData.fuzzyMatchingSimilarityThreshold as string
			)
		};

		const company = locals?.user?.expand?.member?.company;
		const settings = await getCompanySettings(locals.pb, company);

		if (settings.id === '') {
			return superuserClient.collection('companySettings').create({
				...settings,
				...updateData
			});
		}

		return await locals.pb.collection('companySettings').update(settings.id, updateData);
	}
};
