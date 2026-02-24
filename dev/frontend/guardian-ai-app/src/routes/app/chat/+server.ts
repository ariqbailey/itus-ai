import { error, json } from '@sveltejs/kit';
import { getCompanySettings } from '$lib/settings';
import { getCurrentCompany, getPreviousFilesForChat } from '$lib/server/ai-integration/AIUtils';
import { AIModelFactory } from '$lib/server/ai-integration/AIModelFactory';
import { convertMarkdownToHtml, isNullOrEmpty } from '$lib/utils';
import type { IAIModel } from '$lib/server/ai-integration/IAIModel.js';
import { stringSimilarity } from 'string-similarity-js';
import { getTextFromDocument, saveDocument } from '$lib/server/tika/Tika.js';
import type { RecordModel } from 'pocketbase';
import { GraphlitSystem } from '$lib/server/graphlit/GraphlitSystem.js';
import CacheService from '$lib/utils/cache.js';
import { captureMessage } from '@sentry/sveltekit';

// refactor post / after stream method
export async function POST({ locals, request }) {
	if (!locals?.user?.member) {
		return json({ body: { message: 'User is not logged in' }, status: 401 });
	}

	const companySettings = await getCompanySettings(
		locals.pb,
		locals?.user?.expand?.member?.company
	);
	const webSearching = companySettings.webSearching ?? true;

	let msg: string = '';
	let chatId: string = '';
	let document: File | null = null;

	switch (request.headers.get('content-type')?.split(';')[0]) {
		case 'application/json':
			const data = await request.json();
			msg = data.message;
			chatId = data.chatId;
			break;
		case 'multipart/form-data':
			const formData = await request.formData();
			msg = formData.get('message')?.toString() ?? '';
			chatId = formData.get('chatId')?.toString() ?? '';
			document = (formData.get('file') as File) ?? null;
			break;
		default:
			throw error(400, 'Invalid request');
	}

	let documentText: string;

	// run message across flags
	let triggeredFlags = await runAgainstFilters(locals, msg, companySettings);
	let isFlagTriggered = Object.keys(triggeredFlags ?? {}).length > 0;

	let documentUploading =
		(await locals.pb.collection('companyFeatureAccess').getFullList()).at(0)?.fileUploading ??
		false;

	let documentResponse: RecordModel | undefined;
	if (document) {
		try {
			if (!documentUploading) {
				console.log('Document uploading is disabled for your organization.');
				throw error(403, 'Document uploading is disabled for your organization.');
			}

			if (CacheService.isFeatureEnabled('useGraphlit')) {
				const graphlitClient = new GraphlitSystem(locals);
				documentResponse = await graphlitClient.addFiles(
					[document],
					chatId,
					locals,
					companySettings.aiModel
				);
			} else {
				let documentText = await getTextFromDocument(document);

				documentResponse = await saveDocument(document, documentText, chatId, locals);
			}

			if (!documentResponse) {
				throw error(400, 'Failed to upload file');
			}
		} catch (e) {
			console.log('Failed to extract text from document', e);
			throw error(400, 'Failed to extract text from document');
		}
	}

	let totalRequestTokens = 0;
	let totalResponseChunks = 0;

	// if the chat was previously setup with graphlit, and it's disabled, clean up
	if (
		!CacheService.isFeatureEnabled('useGraphlit') &&
		!isNullOrEmpty((await locals.pb.collection('chats').getOne(chatId)).conversation)
	) {
		try {
			const graphlitClient = new GraphlitSystem(locals);
			await graphlitClient.cleanConversation(chatId, locals);
		} catch (e) {
			captureMessage('Failed to clean up graphlit conversation');
		}
	}

	// if the chat has documents, use the langchain model
	const chatDocuments = await getPreviousFilesForChat(locals, chatId);
	const chatHasDocuments = chatDocuments.length > 0;

	// get model
	const aiModel = AIModelFactory.createAIModel(companySettings.aiModel, chatHasDocuments);

	// needs to be genericized
	let stream: any;
	let context: any[] = [];
	if (!isFlagTriggered && !document) {
		// get previous messages for chat
		context = await aiModel.getContext(webSearching, locals, msg, chatId);

		if (webSearching) {
			const { requestTokens, response } = await aiModel.sendMessageWithFunctions(context, true);
			stream = await response;
			totalRequestTokens += await requestTokens;
		} else {
			const { requestTokens, response } = await aiModel.sendMessage(context, true);
			stream = await response;
			totalRequestTokens += await requestTokens;
		}
	}

	const clientStream = new ReadableStream({
		start(controller) {
			(async () => {
				let metadata = {
					chunksForDB: [] as string[],
					functionsCalled: [],
					totalRequestTokens,
					totalResponseChunks
				};

				try {
					if (stream) {
						await aiModel.consumeStream(controller, stream, context, metadata);
					} else {
						if (controller?.desiredSize ?? 0 > 0) {
							// Send a flag response to the client

							if (isFlagTriggered) {
								controller.enqueue(
									`data: ${JSON.stringify(
										convertMarkdownToHtml(
											await generateResponseIfFlagsTripped(locals, triggeredFlags)
										)
									)}\n\n`
								);
							} else if (document) {
								const fileString =
									'Successfully uploaded file: <b>' + (document?.name ?? '') + '</b>';
								metadata.chunksForDB = [fileString];
								controller.enqueue(
									`data: ${JSON.stringify(convertMarkdownToHtml(fileString))}\n\n`
								);
							}

							controller.enqueue(`data: ${JSON.stringify(undefined)}\n\n`);
							controller.close();
						}
					}
				} catch (e) {
					// Abort the stream if the client disconnects
					stream?.controller?.abort();
				} finally {
					const content = metadata.chunksForDB.join('');

					if (document == null) {
						await aiModel.completeConversation(context, content);
					}

					// Once streaming is done or if an error occurs, save the collected chunks to the database
					afterStream(
						aiModel,
						metadata.chunksForDB,
						metadata.totalRequestTokens,
						metadata.totalResponseChunks,
						metadata.functionsCalled,
						!isFlagTriggered,
						locals,
						chatId,
						msg,
						triggeredFlags,
						documentResponse?.id
					); //TODO
				}
			})();
		}
	});

	return new Response(clientStream, {
		headers: { 'Content-Type': 'text/event-stream' } // adjust the content type as necessary
	});
}

async function afterStream(
	aiModel: IAIModel,
	chunksForDB: any[],
	totalRequestTokens: number,
	totalResponseChunks: number,
	functionsCalled: string[],
	gptFlag: boolean,
	locals: App.Locals,
	chatId: string,
	msg: string,
	triggeredFlags: Record<string, string[]>,
	documentId: string = ''
) {
	let responseContent;
	if (gptFlag) {
		responseContent = {
			choices: [
				{
					message: {
						content: chunksForDB.join('')
					}
				}
			],
			model: aiModel.getModel(),
			usage: {
				request_tokens: totalRequestTokens,
				completion_tokens: totalResponseChunks
			},
			functionsCalled: functionsCalled
		};
	} else {
		responseContent = {
			errorResponse: await generateResponseIfFlagsTripped(locals, triggeredFlags)
		};
	}

	// change response content based on flags tripped
	const messageEntry = {
		messageContent: msg,
		responseContent: responseContent,
		chat: chatId,
		member: locals.user?.member,
		company: await getCurrentCompany(locals),
		flagsTriggered: JSON.stringify(triggeredFlags),
		document: documentId
	};

	// save message to database
	let messagePostResponse = await locals.pb.collection('messages').create(messageEntry);

	// create entries in flaggedMessages table
	if (!gptFlag) {
		for (let [flag, keywords] of Object.entries(triggeredFlags)) {
			let flaggedMessageEntry = {
				keywords: keywords,
				flag: flag,
				message: messagePostResponse.id,
				member: locals.user?.member,
				chat: chatId,
				company: await getCurrentCompany(locals)
			};
			await locals.pb.collection('flaggedMessages').create(flaggedMessageEntry);
		}
	}

	// update chat with latestChat
	let _ = await locals.pb.collection('chats').update(chatId, {
		latestMessage: messagePostResponse.id
	});

	if (Object.keys(triggeredFlags).length === 0) {
		summarizeMessageAsTitle(msg, chatId, locals);
	}
}

async function summarizeMessageAsTitle(
	message: string,
	chatId: string,
	locals: App.Locals
): Promise<void> {
	const chatTitle: string = await locals.pb
		.collection('chats')
		.getOne(chatId)
		.then((response) => response.name);

	if (chatTitle.includes('Untitled Chat')) {
		const gpt = AIModelFactory.createAIModel('gpt-4o-mini');
		const title = await gpt.summarizeMessageAsTitle(message);

		if (title) {
			await locals.pb.collection('chats').update(chatId, {
				name: title
			});
		}
	}
}

// chat buisness logic

async function runAgainstFilters(
	locals: App.Locals,
	message: string,
	companySettings: CompanySettings
): Promise<Record<string, string[]>> {
	let pb = locals.pb;
	const flags = await pb.collection('flags').getFullList();

	let triggeredFlags: Record<string, string[]> = {};

	const cleanedMessage = message.trim().toLowerCase();
	const words = cleanedMessage.split(/\s+/);

	const beginningPunctuationRegex = /(?<=\s|^)(["“(\[{<\*])/g;
	const endingPunctuationRegex = /(["”)\]},>.'!?:;…–—\/%&](?=\s|$))/g;

	const messageWithoutPunctuation = cleanedMessage
		.replace(beginningPunctuationRegex, '')
		.replace(endingPunctuationRegex, '');
	const wordsWithoutPunctuation = messageWithoutPunctuation.split(/\s+/);

	const fuzzyMatching = companySettings.fuzzyMatching;
	const fuzzyMatchThreshold = companySettings.fuzzyMatchingSimilarityThreshold;

	flags.forEach((flag) => {
		const keywords: string[] = flag.keywords;
		let matches: string[] = [];

		// Regular matching
		keywords.forEach((keyword) => {
			const lowerCaseKeyword = keyword.toLowerCase();
			let isMatch = false;

			// Check each word for a match
			wordsWithoutPunctuation.forEach((word) => {
				if (word === lowerCaseKeyword) {
					isMatch = true;
				}
			});

			// Check the whole message for a match if the keyword contains spaces
			if (keyword.includes(' ') && messageWithoutPunctuation.includes(lowerCaseKeyword)) {
				isMatch = true;
			}

			// Fuzzy matching
			if (fuzzyMatching) {
				// Check each word for a fuzzy match
				wordsWithoutPunctuation.forEach((word) => {
					if (word.length > 3 && fuzzyMatch(word, lowerCaseKeyword) >= fuzzyMatchThreshold) {
						isMatch = true;
					}
				});

				// Check the whole message for a fuzzy match if the keyword contains spaces
				if (
					keyword.includes(' ') &&
					fuzzyMatch(messageWithoutPunctuation, lowerCaseKeyword) >= fuzzyMatchThreshold
				) {
					isMatch = true;
				}
			}

			if (isMatch && !matches.includes(keyword)) {
				matches.push(keyword);
			}
		});

		if (matches.length > 0 && !triggeredFlags.hasOwnProperty(flag.id)) {
			triggeredFlags[flag.id] = matches;
		}
	});

	return triggeredFlags;
}

function fuzzyMatch(inputString: string, lowerCaseKeyword: string): number {
	const similarity = stringSimilarity(inputString, lowerCaseKeyword);
	return similarity;
}

async function generateResponseIfFlagsTripped(
	locals: any,
	triggeredFlags: Record<string, string[]>
): Promise<string> {
	let pb = locals.pb;
	let responseContent = '';

	for (let flagId of Object.keys(triggeredFlags ?? {})) {
		await pb
			.collection('flags')
			.getOne(flagId)
			.then((flag: any) => {
				responseContent += 'Rule **' + flag.name + '** violated: ' + flag.errorMessage + '\n\n';
			});
	}

	return responseContent;
}
