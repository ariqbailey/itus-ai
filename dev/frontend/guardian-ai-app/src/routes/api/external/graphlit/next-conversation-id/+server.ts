import { getPreviousFilesForChat } from '$lib/server/ai-integration/AIUtils';
import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem';
import { getCompanySettings } from '$lib/settings';
import { isNullOrEmpty } from '$lib/utils';
import CacheService from '$lib/utils/cache';
import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ locals }) => {
	try {
		const nextChatId = await generateNextChatId(locals);

		if (CacheService.isFeatureEnabled('useGraphlit')) {
			const _ = await generateNextConversationId(nextChatId, locals);
		}

		return new Response(JSON.stringify({ chatId: nextChatId }), {
			status: 200,
			headers: {
				'Content-Type': 'application/json'
			}
		});
	} catch (error) {
		return new Response(JSON.stringify({ error: 'Failed to process request' }), {
			status: 500,
			headers: {
				'Content-Type': 'application/json'
			}
		});
	}
};

async function createNewChat(locals: App.Locals, untitledChatCount: number): Promise<string> {
	const newChat = {
		name: `Untitled Chat ${untitledChatCount + 1}`,
		member: locals.user?.member,
		company: locals.user?.expand?.member?.company,
		latestMessage: null
	};

	const response = await locals.pb.collection('chats').create(newChat);
	return response.id;
}

async function generateNextChatId(locals: App.Locals): Promise<string> {
	let latestChatId;

	const response = await locals.pb.collection('chats').getFullList({
		sort: '-updated',
		filter: `shareClone = false && deleted = false && member = "${locals?.user?.member}"`
	});

	const previousFiles = await getPreviousFilesForChat(locals, response[0]?.id);

	const userHasNoChats = response.length == 0;
	const latestChatHasMessages =
		response.length > 0 && !isNullOrEmpty(response[0]?.latestMessage ?? '');
	const latestChatHasFiles = previousFiles.length > 0;

	if (userHasNoChats || latestChatHasMessages || latestChatHasFiles) {
		const untitledChatCount = response.filter((chat) =>
			chat.name.startsWith('Untitled Chat')
		).length;
		latestChatId = await createNewChat(locals, untitledChatCount);
	} else {
		latestChatId = response[0].id;
	}

	return latestChatId;
}

async function getCompanyAiModel(locals: App.Locals): Promise<string> {
	const companySettings = await getCompanySettings(
		locals.pb,
		locals?.user?.expand?.member?.company
	);
	return companySettings.aiModel;
}

async function generateNextConversationId(chatId: string, locals: App.Locals): Promise<string> {
	const graphlitClient = new GraphlitSystem(locals);
	return await graphlitClient.getOrCreateConversation(
		chatId,
		locals,
		await getCompanyAiModel(locals)
	);
}
