import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem';

export const POST: RequestHandler = async ({ request, locals }) => {
	const { feedType, operation } = await request.json();

	if (!feedType || !operation) {
		return json({ error: 'Missing feedType or operation' }, { status: 400 });
	}

	try {
		const feedRecord = await locals.pb.collection('feeds').getFirstListItem(`type = "${feedType}"`);

		if (operation === 'disable') {
			// Disable the feed
			await deleteMicrosoftEmailFeed(feedRecord, locals);
		} else {
			return json({ error: 'Invalid operation' }, { status: 400 });
		}

		return json({ message: `Feed ${operation}d successfully` });
	} catch (error) {
		return json({ error: 'Failed to update feed' }, { status: 500 });
	}
};

async function deleteMicrosoftEmailFeed(feedRecord: any, locals: App.Locals) {
	const graphlitClient = new GraphlitSystem(locals);
	await graphlitClient.deleteFeeds(feedRecord.externalIds);
	await locals.pb.collection('feeds').delete(feedRecord.id);
}
