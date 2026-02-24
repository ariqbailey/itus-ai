import {
	BING_SEARCH_API_KEY,
	OPENAI_API_KEY,
	POCKETBASE_ADMIN_PASSWORD,
	POCKETBASE_ADMIN_USERNAME,
	SCRAPFLY_API_KEY
} from '$env/static/private';
import axios from 'axios';
import { JSDOM } from 'jsdom';
import { type RecordModel } from 'pocketbase';
import isomorhpicDompurify from 'isomorphic-dompurify';
import { marked } from 'marked';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
const { sanitize } = isomorhpicDompurify;
import { Document } from 'langchain/document';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { OpenAIEmbeddings } from '@langchain/openai';
import { formatDocumentsAsString } from 'langchain/util/document';
import { GraphlitSystem } from '../graphlit/GraphlitSystem';
import { formatWebsiteWithProtocol, isNullOrEmpty } from '$lib/utils';
import { GPTModel } from './GPTModel';
import superuserClient from '../superuser';

export async function getCurrentCompany(locals: App.Locals): Promise<string> {
	let pb = locals.pb;
	const response = await pb
		.collection('members')
		.getOne(locals.user?.member ?? '')
		.then((response) => response.company);
	return response;
}

export async function getPreviousMessagesForChat(
	locals: App.Locals,
	chatId: string,
	count: number
): Promise<any> {
	let pb = locals.pb;
	const response = await pb.collection('messages').getFullList({
		filter: `chat = "${chatId}"`,
		sort: '-created'
	});
	return response;
}

export async function getPreviousFilesForChat(locals: App.Locals, chatId: string): Promise<any> {
	let pb = locals.pb;
	const response = await pb.collection('files').getFullList({
		filter: `chat = "${chatId}"`,
		sort: '-created'
	});
	return response;
}

export async function searchWeb(
	query: string,
	timeout = 10000,
	cutoffCharacters = 10000
): Promise<string> {
	const url = 'https://api.bing.microsoft.com/v7.0/search';
	const headers = { 'Ocp-Apim-Subscription-Key': BING_SEARCH_API_KEY };

	try {
		const response = await axios.get(url, {
			params: { q: query },
			headers: headers,
			timeout: timeout
		});
		return JSON.stringify(response.data).substring(0, cutoffCharacters);
	} catch (error) {
		console.error('An error occurred while searching the web: ', error);
	}

	return 'There was an issue searching the web';
}

export async function scrapFlyWebSearch(url: string, cutoffCharacters = 5000): Promise<string> {
	try {
		const response = await axios.get('https://api.scrapfly.io/scrape', {
			params: {
				key: `${SCRAPFLY_API_KEY}`,
				url: url,
				render_js: true,
				asp: true
			},
			timeout: 10000
		});

		const dom = new JSDOM(response.data?.result?.content);
		const innerText = dom.window.document.body.textContent;
		const cleanedText = innerText ? innerText.replace(/\s+/g, ' ').trim() : '';
		// console.log(cleanedText.substring(0, cutoffCharacters));
		return cleanedText.substring(0, cutoffCharacters);
	} catch (error) {
		console.error(error);
		return 'There was an issue reading the site';
	}
}

export async function getCurrentDateTime(): Promise<string> {
	const currentDateTime = new Date();
	return currentDateTime.toLocaleString('en-US', { timeZone: 'America/New_York' });
}

export async function updateCompanyWebsiteFeed(locals: App.Locals) {
	const graphlitClient = new GraphlitSystem(locals);

	try {
		const existingFeed = await locals.pb
			.collection('feeds')
			.getFirstListItem(
				`type = "companyWebsite" && company.id = "${locals.user?.expand?.member?.company}"`
			);

		// if the feed was created in the last 30 days, don't delete it and return
		if (new Date(existingFeed.updated).getMilliseconds() > Date.now() - 1000 * 60 * 60 * 24 * 30) {
			return;
		}

		await graphlitClient.deleteFeed(existingFeed.externalIds[0]);
		await locals.pb.collection('feeds').delete(existingFeed.id);
	} catch {
		// no record found
	}

	// create a new feed
	const company = await locals.pb
		.collection('companies')
		.getOne(locals.user?.expand?.member?.company ?? '');
	const websiteUrl = formatWebsiteWithProtocol(company?.website);

	if (isNullOrEmpty(websiteUrl) || websiteUrl === 'http://' || websiteUrl === 'https://') {
		throw new Error('No website found for the company');
	}

	const { createFeedResponse, correlationId } = await graphlitClient.addCompanyWebsiteAsFeed(
		websiteUrl
	);

	if (!createFeedResponse.createFeed) {
		throw new Error('Failed to create feed');
	}

	const feedRecord = await locals.pb.collection('feeds').create({
		type: 'companyWebsite',
		externalIds: [createFeedResponse.createFeed.id],
		company: locals.user?.expand?.member?.company,
		correlationId: correlationId
	});
}

export async function createCompanySystemPrompt(
	locals: App.Locals,
	data: {
		website: string;
		company: string;
		coreServices: string;
		operationalChallenges: string;
		integrationGoals: string;
		companyId: string;
	}
) {
	console.log('Creating system prompt for company: ', data.company);

	try {
		await updateCompanyWebsiteFeed(locals);
	} catch {
		console.error('Failed to create/update company website feed');
	}

	const gpt = new GPTModel('gpt-4o');
	const concatenatedText = `Business Name: ${data.company} \n
    Core services: ${data.coreServices} \n
    Operational Challenges: ${data.operationalChallenges} \n
    AI Integration Goals: ${data.integrationGoals} \n
    Website: ${data.website}`;

	const context = [
		{
			role: 'system',
			content:
				'Develop a system prompt that captures essential details about my business to provide context in future conversations, based on the following summary.'
		},
		{ role: 'user', content: concatenatedText.substring(0, 6000) }
	];

	console.log(concatenatedText.substring(0, 6000));

	const { _, response } = await gpt.sendMessage(context, false);
	const responseResult = await response;

	console.log(responseResult ?? 'broken');

	const responseText = responseResult['choices'][0]['message']['content'];

	await superuserClient.collection('companies').update(data.companyId, {
		systemPrompt: responseText
	});
}

export async function createUserSystemPrompt(
	locals: App.Locals,
	data: {
		name: string;
		role: string;
		department: string;
		responsibilities: string;
		memberId: string;
		responseCharacter: string;
	}
) {
	console.log('Creating system prompt for user: ', data.name);
	const gpt = new GPTModel('gpt-4o');
	const context = [
		{
			role: 'system',
			content:
				'Develop a system prompt that captures essential details about me to provide context in future conversations, based on the following summary.'
		},
		{
			role: 'user',
			content: `Name: ${data.name} \n
        Role: ${data.role} \n
        Department: ${data.department} \n
        Responsibilities: ${data.responsibilities}\n
        Preferred Communication Style: ${data.responseCharacter}`
		}
	];

	const { _, response } = await gpt.sendMessage(context, false);
	const responseResult = await response;

	console.log(responseResult ?? 'broken');

	const responseText = responseResult['choices'][0]['message']['content'];

	await superuserClient.collection('members').update(data.memberId, {
		systemPrompt: responseText
	});
}

export function convertMarkdownToHtml(markdown: string): string {
	let html = markdown && markdown !== undefined ? sanitize(marked.parse(markdown)) : '';

	// Add 'overflow-auto whitespace-pre-wrap' classes to <code> tags
	html = html.replace(/<pre>/g, '<pre class="overflow-auto whitespace-pre-wrap">');

	let counter = 0;
	// Replace list item tags with markdown equivalent
	html = html.replace(/<li>(.*?)<\/li>/g, function (match, p1) {
		counter++;
		return `<li>${counter}. ${p1}</li>`;
	});
	// Reset counter after each list
	html = html.replace(/<\/ol>/g, function (match) {
		counter = 0;
		return match;
	});

	// Underline links in html
	html = html.replace(/<a href="(.*?)">(.*?)<\/a>/g, function (match, href, text) {
		return `<a href="${href}" target="_blank" style="text-decoration: underline; color: lightblue;">${text}</a>`;
	});

	return html;
}

export function getContentFromMessage(msg: any, convertToHtml = false): string {
	if (convertToHtml) {
		return Object.keys(msg.flagsTriggered ?? {}).length === 0
			? convertMarkdownToHtml(msg?.responseContent['choices'][0]['message']['content']) ?? ''
			: convertMarkdownToHtml(msg.responseContent.errorResponse);
	} else {
		try {
			return Object.keys(msg.flagsTriggered ?? {}).length === 0
				? msg?.responseContent['choices'][0]['message']['content'] ?? ''
				: msg.responseContent.errorResponse;
		} catch {
			return 'Error getting content from message';
		}
	}
}

export async function makeSpecificPrompt(
	locals: App.Locals,
	withFunctions = true,
	withCustomInstructions = true
): Promise<string> {
	const company = await locals.pb
		.collection('companies')
		.getOne(locals?.user?.expand?.member?.company ?? '');

	let systemPrompt = '';

	const companyProfile = company?.systemPrompt ?? '';
	const userProfile = locals?.user?.expand?.member?.systemPrompt ?? '';
	const todaysDate = await getCurrentDateTime();
	const userName = locals?.user?.expand?.member?.name ?? '';
	const name = `${company?.name} Chat Assistant`;
	const companyName = company?.name;

	systemPrompt = `
You are ${name}, a large language model developed by Itus AI.
- Be aware that you have a knowledge cutoff that differs from todays date. Any time you reference the date, in conversation or function calls, please mind the current date below.
- Current Date: ${todaysDate}

You are currently in a chat with ${userName} at ${companyName} and your goal is to help them with their job in any way possible. Always provide the user an answer. Answer confidently, with sure language. Do not ever give up. However, ask the user any necessary followup questions if you have exhausted your other sources.
`;

	if (withFunctions) {
		systemPrompt += `# Tools
## webSearch
Use the webSearch tool for up-to-date information or detailed niche info that could enhance accuracy. Only call this tool 3 times AT A MAXIMUM, and do not look up the same query twice.
## readDataFromSite
Use the readDataFromSite tool if you want to look at the contents of a webpage located at a given url. ONLY USE THIS TOOL IF THE PROVIDED CONTEXT IS THIS PROMPT IS INSUFFICIENT.
Be prepared for that fact that results from this tool are unreliable. If you fail to retrieve data from the website, please use other sources at your disposal to help the user. Always provide the user an answer. Do not ever give up.
# Response structure
Please write neatly structured responses, making frequent use of lists, headings, subheadings, line breaks, and text formatting. Make sure your responses are clear and impactful.
`;
	}

	if (!withCustomInstructions) {
		return systemPrompt;
	}

	systemPrompt += `
**Introduction**
- Start with a friendly greeting.
- Acknowledge the user's request or question.

**Main Content**
- Provide detailed answers organized under clear headings and subheadings.
- Use bullet points or numbered lists for clarity.
- Include relevant data, examples, or insights.
- Highlight key points using **bold** or _italics_.

**Conclusion**
- Summarize the key takeaways.
- Offer additional assistance or invite further questions.

**Formatting Tips**
- Use line breaks to separate sections.
- Keep language clear and impactful.
- Ensure the response is neatly structured for easy readability.

# Model Set Context
## User Profile
${userProfile}
## Company Profile
${companyProfile}
    `;

	return systemPrompt;
}

export async function makeSystemPromptReferencingFiles(
	locals: App.Locals,
	withFunctions = true,
	chatId: string
): Promise<string> {
	let systemPrompt = await makeSpecificPrompt(locals, withFunctions, false);

	const files = await getPreviousFilesForChat(locals, chatId);
	const uploadedFiles = files.map((file: any) => file.fileTitle).join(', ');

	// Attach documents to system prompt
	if (uploadedFiles?.length ?? 0 > 0) {
		systemPrompt += `
## Uploaded files 
If the user asks questions about uploaded files, please refer to the following information.
If the user asks generally about a specific file, please summarize its content and highlight key points, structured into sections or categories if possible. Include any challenges, recommendations, or actionable insights mentioned in the document. Don't mention any metadata about the document, such as the authors, data of publication, source, licensing, unless it's asked for specifically. 
### You have the following files uploaded to this conversation
${uploadedFiles}
`;
	}

	return systemPrompt;
}

export async function getDocumentChunks(
	locals: App.Locals,
	chatId: string,
	prompt: string
): Promise<string> {
	let documentEmbeddings = await getFileEmbeddings(locals, chatId);
	let retriever = documentEmbeddings.asRetriever();
	let docs = await retriever.invoke(prompt);

	return formatDocumentsAsString(docs);
}

async function getTextFromDocuments(locals: App.Locals, chatId: string): Promise<Document[]> {
	const files: RecordModel[] = await getPreviousFilesForChat(locals, chatId);
	let documents: Document[] = [];

	files.forEach((file) =>
		documents.push(
			new Document({
				pageContent: file.fileText
			})
		)
	);

	return documents;
}

async function getFileEmbeddings(locals: App.Locals, chatId: string): Promise<MemoryVectorStore> {
	const documents = await getTextFromDocuments(locals, chatId);

	const textSplitter = new RecursiveCharacterTextSplitter({
		chunkSize: 1000,
		chunkOverlap: 200
	});

	const splits = await textSplitter.splitDocuments(documents);

	const vectorStore = await MemoryVectorStore.fromDocuments(
		splits,
		new OpenAIEmbeddings({ openAIApiKey: OPENAI_API_KEY })
	);

	return vectorStore;
}
