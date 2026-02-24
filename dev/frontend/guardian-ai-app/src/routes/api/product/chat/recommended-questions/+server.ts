import { GPTModel } from '$lib/server/ai-integration/GPTModel.js';
import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem.js';
import superuserClient from '$lib/server/superuser.js';
import { convertMarkdownToHtml, getDefaultRecommendedItems, isNullOrEmpty } from '$lib/utils.js';

export const GET = async ({ locals }) => {
	try {
		// If the user has no generated questions, generate them for next time and return the default suggested questions
		if (isNullOrEmpty(locals?.user?.expand?.member?.recommendedQuestions)) {
			generateSuggestedItems(locals);
			return new Response(getDefaultRecommendedItems(), {
				headers: { 'Content-Type': 'application/json' }
			});
		}

		// If the user's generated questions are more than two weeks old, generate new questions for next time
		if (areCurrentItemsStale(locals?.user?.expand?.member?.updated)) {
			generateSuggestedItems(locals);
		}

		// Return the user's current generated questions
		return new Response(convertMarkdownToHtml(locals?.user?.expand?.member?.recommendedQuestions), {
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (error) {
		return new Response('Something went wrong', {
			headers: { 'Content-Type': 'application/json' }
		});
	}
};

function areCurrentItemsStale(dateString: string | undefined): boolean {
	const date = new Date(dateString ?? '');
	const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
	return date < fourDaysAgo;
}

async function generateSuggestedItems(locals: App.Locals) {
	const publishPrompt = `Please generate a bulleted list of three questions or tasks that the user can ask to take advantage of Itus AI chat. The questions should be related to the user's job function and the user's industry.

    For example, if the user is a software engineer in the tech industry, the questions could be:
    - What are some techniques to improve my code quality?
    - What is are some of the latest trends in software development?
    - How can I improve my coding skills?

    Do NOT include any preamble or introduction. ONLY the bulleted list.
    `;

	let suggestedQuestions: string = '';
	const graphlitSystem = new GraphlitSystem(locals);

	suggestedQuestions = await graphlitSystem.createSuggestedItems(publishPrompt, locals);

	if (isNullOrEmpty(suggestedQuestions)) {
		const aiModel = new GPTModel('gpt-4o');

		const recommendedQuestions = await aiModel.createSuggestedItems(publishPrompt, locals);
		suggestedQuestions = recommendedQuestions ? recommendedQuestions : getDefaultRecommendedItems();
	}

	await superuserClient.collection('members').update(locals?.user?.member ?? '', {
		recommendedQuestions: suggestedQuestions
	});
}
