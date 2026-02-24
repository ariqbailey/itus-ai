export abstract class IAIModel {
	abstract getModel(): string;

	abstract getContext(
		withFunctions: boolean,
		locals: App.Locals,
		newMessage: string,
		chatId: string
	): Promise<any>;

	abstract sendMessage(context: any[], stream: boolean): Promise<any>;

	abstract sendMessageWithFunctions(context: any[], stream: boolean): Promise<any>;

	abstract summarizeMessageAsTitle(message: string): Promise<string | undefined>;

	abstract consumeStream(
		controller: ReadableStreamDefaultController<any>,
		stream: any,
		context: any[],
		metadata: any
	): Promise<void>;

	abstract completeConversation(context: any[], content: string): Promise<void>;
}
