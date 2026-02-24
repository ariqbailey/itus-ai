import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem.js';
import { generateGUID } from '$lib/utils.js';
import { RecordModel } from 'pocketbase';

export async function POST({ locals, request }) {
	if (!locals.user?.member) {
		return new Response(JSON.stringify({ error: 'User not found' }), {
			status: 500,
			headers: {
				'Content-Type': 'application/json'
			}
		});
	}

	const requestBody = await request.json();
	const action = requestBody.action;

	const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000)
		.toISOString()
		.replace(/T/, ' ')
		.replace(/\..+/, '');

	let lastDigest: RecordModel;

	if (action === 'forceRefresh') {
		lastDigest = await makeNewDigests(locals);
	} else {
		try {
			lastDigest = await locals.pb
				.collection('digests')
				.getFirstListItem(`created > "${fourHoursAgo}"`, {
					sort: '-created'
				});
		} catch {
			lastDigest = await makeNewDigests(locals);
		}
	}

	if (lastDigest) {
		return new Response(
			JSON.stringify({
				summaryMarkdown: lastDigest.summaryMarkdown,
				actionItemsMarkdown: lastDigest.actionItemsMarkdown
			}),
			{
				status: 200,
				headers: {
					'Content-Type': 'application/json'
				}
			}
		);
	} else {
		return new Response(JSON.stringify({ error: 'Failed to process request' }), {
			status: 500,
			headers: {
				'Content-Type': 'application/json'
			}
		});
	}
}

async function makeNewDigests(locals: App.Locals): Promise<RecordModel> {
	const graphlitClient = new GraphlitSystem(locals);

	const correlationId = generateGUID();

	const summary = graphlitClient.publishContentsWithPrompt(
		`
            From this piece of content, extract 3 main topics. Write detailed, verbose sentences about each. 

            Focus on key takeaways, tasks I need to complete, and deadlines. Make sure to identify who is required to carry out the tasks in communications, as it is not always me. If possible, reference this other person by their name.

            Make sure to identify places, and extract and deduplicate any contact information for persons or organizations mentioned.
        `,
		`
            Summarize the most important communications I received in the last 24 hours in 3 sentences or less. Focus on key takeaways, tasks I need to complete, and deadlines. Use simple language.

            Don't include any marketing mail, newsletters, or other non-essential communications, unless they contain important information or action items for my role, or there are no other communications to summarize.

            Don't add the Markdown wrapper around your response (\`\`\`)
        `,
		'P5D',
		correlationId,
		locals
	);
	const actionItems = graphlitClient.publishContentsWithPrompt(
		`
            From this piece of content, extract 3 main topics. Write detailed, verbose sentences about each. 

            Focus on key takeaways, tasks I need to complete, and deadlines. Make sure to identify who is required to carry out the tasks in communications, as it is not always me. If possible, reference this other person by their name.

            Make sure to identify places, and extract and deduplicate any contact information for persons or organizations mentioned.

            Don't include any marketing mail, newsletters, or other non-essential communications, unless they contain important information or action items for my role, or there are no other communications to summarize.

            Don't add the Markdown wrapper around your response (\`\`\`)
        `,
		`
            From my recent emails, generate a bulleted list of action items I need to complete. For each action item, include who it’s for and add the sender in parentheses at the end. Keep the list concise, with each item on one line."

            Example Output:
            - Review the budget draft for John (John Smith).
            - Confirm the updated project timeline for Client X (Jane Doe).
            - Schedule a meeting to discuss the unresolved invoice for Vendor Y (Finance Team).

            If you have multiple action items from the same sender, group them together under one heading.

            Don't add a heading or any other text to the output.
        `,
		'P1D',
		correlationId,
		locals
	);

	const [summaryResult, actionItemsResult] = await Promise.all([summary, actionItems]);

	return await locals.pb.collection('digests').create({
		summaryMarkdown: summaryResult ?? 'Error generating summary',
		actionItemsMarkdown: actionItemsResult ?? 'Error generating action items',
		member: locals?.user?.member
	});
}
