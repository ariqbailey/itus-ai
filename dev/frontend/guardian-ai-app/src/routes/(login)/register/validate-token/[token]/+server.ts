import superuserClient from '$lib/server/superuser.js';

export async function GET({ params }) {
	const invite = await superuserClient.collection('invites').getFullList({
		filter: `token = "${params?.token}" && active = true`
	});

	if (invite.length === 0) {
		return new Response('Invalid invite token', { status: 400 });
	} else {
		return new Response('Invite token is valid', { status: 200 });
	}
}
