import { error } from '@sveltejs/kit';

function generateSecureTempPassword(length: number) {
	const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
	let password = '';
	const randomValues = new Uint8Array(length);
	crypto.getRandomValues(randomValues);
	for (let i = 0; i < length; i++) {
		password += charset[randomValues[i] % charset.length];
	}
	return password;
}

async function getTagsFromList(tags: string[], locals: App.Locals) {
	let tagIds: string[] = [];
	for (let tag of tags) {
		if (tag === '') {
			continue;
		}

		try {
			let tagEntry = await locals.pb
				.collection('tags')
				.getFirstListItem(
					`name = "${tag}" && company = "${locals?.user?.expand?.member?.company}"`
				);
			tagIds.push(tagEntry.id);
		} catch {
			try {
				let tagEntry = await locals.pb.collection('tags').create({
					name: tag,
					company: locals?.user?.expand?.member?.company
				});
				tagIds.push(tagEntry.id);
			} catch {
				throw error(500, { message: 'error creating tag' });
			}
		}
	}
	return tagIds;
}

async function getMemberOrReturnId(createUser: any, locals: App.Locals, company: string) {
	let id = createUser.member;
	// if member specified
	if (id !== undefined && id !== null && id !== '') {
		return { id: id };
	}

	if (createUser.email == '') {
		return null;
	}

	// if member unspecified, look it up
	try {
		return await locals.pb
			.collection('members')
			.getFirstListItem(`email = "${createUser.email}" && company = "${company}"`);
	} catch (Error) {
		return await locals.pb.collection('members').create({
			name: createUser.name,
			email: createUser.email.toLowerCase(),
			status: 'pending',
			isAdmin: createUser.isAdmin as boolean,
			company: company,
			tags: await getTagsFromList(createUser.tags?.split(',') ?? [], locals)
		});
	}
}

export async function addOrUpdateMember(createUser: any, locals: App.Locals) {
	const company = locals?.user?.expand?.member?.company;
	if (company === undefined) {
		throw error(500, { message: 'error getting company' });
	}

	let member = '';

	try {
		// create member if not exists
		let memberEntry = await getMemberOrReturnId(createUser, locals, company);
		if (memberEntry === null) {
			throw error(500, { message: 'error creating member' });
		}
		member = memberEntry?.id;
	} catch {
		throw error(500, { message: 'error creating member' });
	}

	try {
		// Create user linked to member
		let password = generateSecureTempPassword(12);
		let userEntry = await locals.pb.collection('users').create({
			email: createUser.email.toLowerCase(),
			password: password,
			passwordConfirm: password,
			member: member
		});
	} catch {
		throw error(500, { message: 'error creating user' });
	}

	try {
		// set user to active
		await locals.pb.collection('members').update(member, {
			status: 'active'
		});
	} catch {
		throw error(500, { message: 'error updating account status' });
	}

	try {
		// send password reset email
		await locals.pb.collection('users').requestPasswordReset(createUser.email as string);
	} catch {
		throw error(500, { message: 'error sending password reset email' });
	}
}
