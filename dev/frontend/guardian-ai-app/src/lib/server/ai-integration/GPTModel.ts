import { encoding_for_model, type TiktokenModel } from '@dqbd/tiktoken';
import {
	convertMarkdownToHtml,
	getCurrentDateTime,
	getDocumentChunks,
	getPreviousFilesForChat,
	getPreviousMessagesForChat,
	makeSpecificPrompt,
	scrapFlyWebSearch,
	searchWeb
} from './AIUtils';
import type { RecordModel } from 'pocketbase';
import OpenAI from 'openai';
import { OPENAI_API_KEY } from '$env/static/private';
import { IAIModel } from './IAIModel';

export class GPTModel extends IAIModel {
	MODEL: string;
	MODEL_FOR_API: string;
	MODEL_FOR_ENCODING: TiktokenModel;

	constructor(modelType: string) {
		super();
		this.MODEL = modelType;
		this.MODEL_FOR_API = this.getModelForAPI(modelType);
		this.MODEL_FOR_ENCODING = this.getModelForEncoding(modelType);
	}

	getModel() {
		return this.MODEL;
	}

	getModelForAPI(modelType: string): string {
		switch (modelType) {
			case 'gpt-4o':
				return 'gpt-4o';
			case 'gpt-4-turbo':
				return 'gpt-4-turbo-preview';
			case 'gpt-4o-mini':
				return 'gpt-4o-mini';
			case 'gpt-3.5-turbo':
				return 'gpt-3.5-turbo';
			default:
				return 'gpt-4o';
		}
	}

	getModelForEncoding(modelType: string): TiktokenModel {
		switch (modelType) {
			case 'gpt-4o':
				return 'gpt-4';
			case 'gpt-4-turbo':
				'gpt-4';
			case 'gpt-4o-mini':
				return 'gpt-4';
			case 'gpt-3.5-turbo':
				return 'gpt-3.5-turbo';
			default:
				return 'gpt-4';
		}
	}

	async sendMessage(context: any[], stream = true): Promise<any> {
		const openai = new OpenAI({
			apiKey: OPENAI_API_KEY
		});

		const request = {
			model: this.MODEL_FOR_API,
			messages: context,
			stream: stream
		};

		const response = openai.chat.completions.create(request);

		const enc = encoding_for_model(this.MODEL_FOR_ENCODING);
		const requestTokens = enc.encode(JSON.stringify(request)).length;

		return { requestTokens, response };
	}

	async sendMessageWithFunctions(context: any[], stream = true): Promise<any> {
		const openai = new OpenAI({
			apiKey: OPENAI_API_KEY
		});

		const webSearchFunctionSpec = {
			name: 'webSearch',
			description: 'Search Bing for a given query',
			parameters: {
				type: 'object',
				properties: {
					query: {
						type: 'string',
						description: 'The query to search for'
					}
				},
				required: ['query']
			}
		};

		const readDataFromSiteFunctionSpec = {
			name: 'readDataFromSite',
			description: 'Read data from a given site or url',
			parameters: {
				type: 'object',
				properties: {
					url: {
						type: 'string',
						description: 'The url to read data from'
					}
				},
				required: ['url']
			}
		};

		const currentDateTimeSpec = {
			name: 'getCurrentDateTime',
			description: 'Get the current date and time',
			parameters: {
				type: 'object',
				properties: {},
				required: []
			}
		};

		const request = {
			model: this.MODEL_FOR_API,
			messages: context,
			stream: stream,
			functions: [webSearchFunctionSpec, readDataFromSiteFunctionSpec, currentDateTimeSpec]
		};

		const response = openai.chat.completions.create(request);

		const enc = encoding_for_model(this.MODEL_FOR_ENCODING);
		const requestTokens = enc.encode(JSON.stringify(request)).length;

		return { requestTokens, response };
	}

	async summarizeMessageAsTitle(message: string): Promise<string | undefined> {
		const context = [
			{
				role: 'system',
				content:
					'Summarize each user message in a simple, direct title of exactly three words without periods. Strictly adhere to this format.'
			},
			{ role: 'user', content: message }
		];

		const gptResponse = await this.sendMessage(context, false);
		const response = (await gptResponse.response) as OpenAI.Chat.Completions.ChatCompletion;

		let title;
		if (response?.choices[0]?.message?.content) {
			const words = response.choices[0].message.content.split(' ');
			title = words.slice(0, Math.min(4, words.length)).join(' ');
		}

		return title;
	}

	async handleFunction(
		functionCallName: string,
		functionCallArguments: string,
		context: any[],
		controller: ReadableStreamDefaultController<any>
	): Promise<void> {
		switch (functionCallName) {
			case 'webSearch':
				const query = JSON.parse(functionCallArguments)?.query;
				controller.enqueue(
					`data: ${JSON.stringify(
						convertMarkdownToHtml(`Searching the web for ${query}...<br><br>`)
					)}\n\n\n`
				);
				context.push({ role: 'function', name: 'webSearch', content: await searchWeb(query) });
				break;
			case 'readDataFromSite':
				const url = JSON.parse(functionCallArguments)?.url;
				controller.enqueue(
					`data: ${JSON.stringify(
						convertMarkdownToHtml(`Reading data from site ${url}...<br><br>`)
					)}\n\n\n`
				);
				context.push({
					role: 'function',
					name: 'readDataFromSite',
					content: await scrapFlyWebSearch(url)
				});
				break;
			case 'getCurrentDateTime':
				controller.enqueue(
					`data: ${JSON.stringify(
						convertMarkdownToHtml(`Getting current date and time...<br><br>`)
					)}\n\n\n`
				);
				context.push({
					role: 'function',
					name: 'getCurrentDateTime',
					content: await getCurrentDateTime()
				});
				break;
			default:
				console.log(`function call ${functionCallName} not found`);
		}
	}

	async getContext(
		withFunctions: boolean,
		locals: App.Locals,
		newMessage: string,
		chatId: string,
		withChunks = true
	): Promise<any> {
		const MAX_CONTEXT_MESSAGES = 8;
		// const maxTokens = 16000;
		const MAX_TOKENS = 120000;
		const MAX_DOCUMENT_TOKENS = 80000;
		const enc = encoding_for_model(this.MODEL_FOR_ENCODING);
		let messages: RecordModel[] = await getPreviousMessagesForChat(
			locals,
			chatId,
			MAX_CONTEXT_MESSAGES
		);

		// console.log(files);

		let currentMesageTokens = enc.encode(newMessage ?? '').length;

		if (currentMesageTokens > MAX_TOKENS) {
			throw new Error('Message is too long');
		}

		let totalTokens = currentMesageTokens;
		let messageList = [];

		let systemPrompt = await makeSpecificPrompt(locals, withFunctions);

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

		if (withChunks) {
			const documentChunks = await getDocumentChunks(locals, chatId, newMessage);
			systemPrompt += `
### The following pieces of information from the uploaded files may be relevant to answer the user's questions
${documentChunks}
`;
		}

		totalTokens += enc.encode(systemPrompt).length;

		messageList.push({ role: 'system', content: systemPrompt });

		let messagesInContext = [];

		// 5 represents the max number of context messages to send to GPT
		for (
			let currentMessage = 0;
			currentMessage < Math.min(MAX_CONTEXT_MESSAGES, messages.length);
			currentMessage++
		) {
			let message = messages[currentMessage];
			if (message?.flagsTriggered && Object.keys(message?.flagsTriggered).length > 0) {
				continue;
			}

			let gptResponseString = message?.responseContent['choices'][0]['message']['content'] ?? '';
			let messageContentTokens = enc.encode(message?.messageContent ?? '').length;
			let responseContentTokens = enc.encode(gptResponseString).length;

			if (totalTokens + messageContentTokens + responseContentTokens <= MAX_TOKENS) {
				messagesInContext.push(
					{ role: 'assistant', content: gptResponseString },
					{ role: 'user', content: message?.messageContent }
				);
				totalTokens += messageContentTokens + responseContentTokens;
			} else {
				break;
			}
		}

		messageList = messageList.concat(messagesInContext.reverse());
		messageList.push({ role: 'user', content: newMessage });

		return messageList;
	}

	async consumeStream(
		controller: ReadableStreamDefaultController<any>,
		stream: any,
		context: any[],
		metadata: any
	): Promise<void> {
		let functionCallName = '';
		let functionCallArguments = '';
		let functionCalls = 0;

		while (functionCalls < 10 && stream) {
			// console.log(functionCalls)
			for await (const chunk of stream) {
				if (chunk.choices[0].delta?.function_call) {
					functionCallName += chunk.choices[0].delta?.function_call?.name ?? '';
					functionCallArguments += chunk.choices[0].delta?.function_call?.arguments ?? '';
				} else if (chunk.choices[0].finish_reason === 'function_call') {
					if (!metadata?.functionsCalled.includes(functionCallName)) {
						metadata?.functionsCalled.push(functionCallName);
					}

					await this.handleFunction(functionCallName, functionCallArguments, context, controller);

					const { requestTokens, response } = await this.sendMessageWithFunctions(context);
					metadata.totalRequestTokens += requestTokens;

					stream = await response;
					functionCallName = '';
					functionCallArguments = '';
					functionCalls++;
					break;
				} else {
					const content = chunk.choices[0].delta.content;
					const formattedContent = `data: ${JSON.stringify(content)}\n\n`;
					controller.enqueue(formattedContent);
					metadata?.chunksForDB.push(content);
					metadata.totalResponseChunks++;
				}
			}
		}
	}

	async createSuggestedItems(prompt: string, locals: App.Locals): Promise<string | undefined> {
		const context = [
			{ role: 'system', content: await makeSpecificPrompt(locals, false) },
			{ role: 'user', content: prompt }
		];

		const gptResponse = await this.sendMessage(context, false);
		const response = (await gptResponse.response) as OpenAI.Chat.Completions.ChatCompletion;

		if (response?.choices[0]?.message?.content) {
			return response.choices[0].message.content;
		}
	}

	// Unused
	async completeConversation(context: any[], content: string): Promise<void> {
		// do nothing
	}
}
