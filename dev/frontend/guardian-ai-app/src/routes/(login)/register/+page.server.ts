import { error, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { createCompanySystemPrompt } from '$lib/server/ai-integration/AIUtils';
import superuserClient from '$lib/server/superuser';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const data = Object.fromEntries(await request.formData()) as {
			invite_token: string;
			name: string;
			company: string;
			email: string;
			password: string;
			confirm_password: string;
			website: string;
			logo: File;
			coreServices: string;
			operationalChallenges: string;
			integrationGoals: string;
		};

		const invite = await superuserClient.collection('invites').getFullList({
			filter: `token = "${data.invite_token}" && active = true`
		});

		console.log(invite);

		if (invite.length === 0 || invite[0].active === false) {
			throw error(400, 'Invalid invite token');
		}

		let user;
		try {
			user = await superuserClient.collection('users').create({
				email: data.email,
				password: data.password,
				passwordConfirm: data.confirm_password,
				name: data.name,
				member: ''
			});
		} catch (e) {
			console.log(e);
			throw error(400, 'Password too weak or email already in use');
		}

		const formData = new FormData();
		formData.append('name', data.company);
		formData.append('website', data.website);
		formData.append('coreServices', data.coreServices);
		formData.append('operationalChallenges', data.operationalChallenges);
		formData.append('aiIntegrationGoals', data.integrationGoals);
		formData.append('logo', data.logo);

		const company = await superuserClient.collection('companies').create(formData);

		const member = await superuserClient.collection('members').create({
			name: data.name,
			company: company.id,
			email: data.email,
			isAdmin: true,
			status: 'active'
		});

		await superuserClient.collection('users').update(user.id, {
			member: member.id
		});

		await superuserClient.collection('invites').update(invite[0].id, {
			company: company.id,
			active: false
		});

		// authenticate user
		await locals.pb.collection('users').authWithPassword(data.email, data.password);

		await locals.pb.collection('users').authRefresh({
			expand: 'member'
		});

		console.log('Creating system prompt for company: ', {
			website: data.website,
			company: data.company,
			coreServices: data.coreServices,
			operationalChallenges: data.operationalChallenges,
			integrationGoals: data.integrationGoals,
			companyId: company.id
		});

		createCompanySystemPrompt(locals, {
			website: data.website,
			company: data.company,
			coreServices: data.coreServices,
			operationalChallenges: data.operationalChallenges,
			integrationGoals: data.integrationGoals,
			companyId: company.id
		});

		throw redirect(303, '/');
	}
};
