import { IAIModel } from './IAIModel';
import { GraphlitSystem } from '../graphlit/GraphlitSystem';
import { GPTModel } from './GPTModel';

export class GraphlitHybridModel extends IAIModel {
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
		const graphlitClient = new GraphlitSystem(locals);
		const message = await graphlitClient.formatConversation(conversation, newMessage);

		const openAIClient = new GPTModel(this.MODEL_FOR_API);
		const openAIContext = await openAIClient.getContext(false, locals, message, chatId, false);

		return await openAIClient.sendMessage(openAIContext, stream);
	}

	async sendMessageWithFunctions(context: any[], stream = true): Promise<any> {
		const [conversation, locals, chatId, newMessage] = context;
		const graphlitClient = new GraphlitSystem(locals);
		const message = await graphlitClient.formatConversation(conversation, newMessage);

		const openAIClient = new GPTModel(this.MODEL_FOR_API);
		const openAIContext = await openAIClient.getContext(true, locals, message, chatId, false);

		context[3] = openAIContext;

		return await openAIClient.sendMessageWithFunctions(openAIContext, stream);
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
		const [conversation, locals, chatId, openAIContext] = context;
		const openAIClient = new GPTModel(this.MODEL_FOR_API);
		return await openAIClient.consumeStream(controller, stream, openAIContext, metadata);
	}

	async completeConversation(context: any[], content: string): Promise<void> {
		const [conversation, locals, chatId, newMessage] = context;
		const client = new GraphlitSystem(locals);
		await client.completeConversation(content, conversation);
	}
}
