import { IAIModel } from './IAIModel';
import { GraphlitSystem } from '../graphlit/GraphlitSystem';
import {
	PromptConversation,
	PromptConversationMutation
} from 'graphlit-client/dist/generated/graphql-types';
import { GPTModel } from './GPTModel';
import { Types } from 'graphlit-client';

export class GraphlitModel extends IAIModel {
	MODEL: string;
	MODEL_FOR_API: string;

	constructor(modelType: string) {
		super();
		this.MODEL = modelType;
		this.MODEL_FOR_API = this.getModelForAPI(modelType);
	}

	getModel(): string {
		return this.MODEL;
	}

	getModelForAPI(modelType: string): string {
		switch (modelType) {
			case 'gpt-4o':
				return 'gpt-4o';
			case 'gpt-4-turbo':
				return 'gpt-4-turbo';
			case 'gpt-4-mini':
				return 'gpt-4-mini';
			case 'gpt-3.5-turbo':
				return 'gpt-3.5-turbo';
			default:
				return 'gpt-4o';
		}
	}

	async getContext(
		withFunctions: boolean,
		locals: App.Locals,
		newMessage: string,
		chatId: string
	): Promise<any> {
		const client = new GraphlitSystem(locals);
		const conversation = await client.getOrCreateConversation(chatId, locals, this.MODEL_FOR_API);

		return [conversation, locals, chatId, newMessage];
	}

	async sendMessage(context: any[], stream: boolean): Promise<any> {
		const [conversation, locals, chatId, newMessage] = context;
		const client = new GraphlitSystem(locals);
		const response = await client.promptConversation(
			conversation,
			newMessage,
			locals,
			this.MODEL_FOR_API,
			stream
		);

		return { totalRequestTokens: 0, response };
	}

	async sendMessageWithFunctions(context: any[], stream = false): Promise<any> {
		const [conversation, locals, chatId, newMessage] = context;
		const client = new GraphlitSystem(locals);
		const response = await client.promptConversation(
			conversation,
			newMessage,
			locals,
			this.MODEL_FOR_API,
			stream
		);

		return { totalRequestTokens: 0, response };
	}

	async handleFunction(
		functionCallName: string,
		functionCallArguments: string,
		context: any[],
		controller: ReadableStreamDefaultController<any>
	): Promise<string> {
		const [conversation, locals, chatId, newMessage] = context;
		const client = new GraphlitSystem(locals);

		switch (functionCallName) {
			case 'webSearch':
				const query = JSON.parse(functionCallArguments).query;
				controller.enqueue(
					`data: ${JSON.stringify(`Searching the web for ${query}...<br><br>`)}\n\n`
				);
				return await client.querySearchFeed(query);
			case 'readDataFromSite':
				const site = JSON.parse(functionCallArguments).uri;
				controller.enqueue(`data: ${JSON.stringify(`Reading data from ${site} ...<br><br>`)}\n\n`);
				return await client.readDataFromSite(site);
			default:
				controller.enqueue(`data: ${JSON.stringify('Function not found')}\n\n`);
				return 'Function not found';
		}
	}

	summarizeMessageAsTitle(message: string): Promise<string | undefined> {
		const openAIClient = new GPTModel('gpt-4o-mini');
		return openAIClient.summarizeMessageAsTitle(message);
	}

	async consumeStream(
		controller: ReadableStreamDefaultController<any>,
		stream: any,
		context: any[],
		metadata: any,
		depth = 0
	): Promise<void> {
		if (depth > 5) {
			return;
		}

		const prompt = stream as PromptConversationMutation;
		let message = prompt.promptConversation?.message?.message;
		const toolCalls = prompt?.promptConversation?.message?.toolCalls;

		const [conversation, locals, chatId, newMessage] = context;
		const client = new GraphlitSystem(locals);

		let responses: any = [];

		if (toolCalls) {
			for (const toolCall of toolCalls) {
				if (!toolCall) {
					continue;
				}

				const toolName = toolCall?.name;
				const toolArguments = toolCall?.arguments;

				if (!toolName || !toolArguments) {
					continue;
				}

				const functionCallResult = await this.handleFunction(
					toolName,
					toolArguments,
					context,
					controller
				);
				if (!functionCallResult) {
					continue;
				}

				responses.push({
					content: functionCallResult,
					id: toolCall.id
				});
			}
		}

		if (responses.length > 0) {
			const responseMapped: [Types.ConversationToolResponseInput] = responses.map(
				(response: any) => {
					return {
						content: response.content,
						id: response.id
					};
				}
			);

			const continueConverationResponse = await client.continueConversation(
				conversation,
				responseMapped
			);
			message = continueConverationResponse?.continueConversation?.message?.message;
			metadata.totalResponseChunks +=
				continueConverationResponse?.continueConversation?.message?.tokens ?? 0;
		}

		const formattedContent = `data: ${JSON.stringify(message)}\n\n`;

		controller.enqueue(formattedContent);

		metadata?.chunksForDB.push(message);
		metadata.totalResponseChunks += prompt?.promptConversation?.message?.tokens;

		controller.enqueue(`data: ${JSON.stringify(undefined)}\n\n`);
		controller.close();

		return Promise.resolve();
	}

	async completeConversation(context: any[], content: string): Promise<void> {
		// do nothing
	}
}
