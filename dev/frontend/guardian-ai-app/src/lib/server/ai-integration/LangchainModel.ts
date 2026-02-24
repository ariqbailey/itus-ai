import { encoding_for_model, type TiktokenModel } from '@dqbd/tiktoken';
import { IAIModel } from './IAIModel';

import { getPreviousFilesForChat, getPreviousMessagesForChat, makeSpecificPrompt } from './AIUtils';
import type { RecordModel } from 'pocketbase';

import { ChatMessageHistory } from 'langchain/stores/message/in_memory';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { RunnablePassthrough, RunnableSequence } from '@langchain/core/runnables';
import { formatDocumentsAsString } from 'langchain/util/document';
import { RunnableWithMessageHistory } from '@langchain/core/runnables';
import { Document } from 'langchain/document';
import { OpenAIEmbeddings, ChatOpenAI } from '@langchain/openai';
import { OPENAI_API_KEY } from '$env/static/private';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { StringOutputParser } from '@langchain/core/output_parsers';

export class LangchainModel extends IAIModel {
	MODEL: string;
	MODEL_FOR_API: string;
	MODEL_FOR_ENCODING: TiktokenModel;

	constructor(modelType: string) {
		super();
		this.MODEL = modelType;
		this.MODEL_FOR_API = this.getModelForAPI(modelType);
		this.MODEL_FOR_ENCODING = this.getModelForEncoding(modelType);
	}

	getModelForAPI(modelType: string): string {
		switch (modelType) {
			case 'gpt-4o':
				return 'gpt-4o';
			case 'gpt-4-turbo':
				return 'gpt-4-turbo';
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
				return 'gpt-4';
			case 'gpt-4o-mini':
				return 'gpt-4';
			case 'gpt-3.5-turbo':
				return 'gpt-3.5-turbo';
			default:
				return 'gpt-4';
		}
	}

	getModel(): string {
		return this.MODEL;
	}

	async getContext(
		withFunctions: boolean,
		locals: App.Locals,
		newMessage: string,
		chatId: string
	): Promise<any> {
		// CONSTANTS
		const MAX_CONTEXT_MESSAGES = 8;
		// const maxTokens = 16000;
		const MAX_TOKENS = 120000;
		const MAX_DOCUMENT_TOKENS = 80000;

		const enc = encoding_for_model(this.MODEL_FOR_ENCODING);

		let currentMesageTokens = enc.encode(newMessage ?? '').length;
		if (currentMesageTokens > MAX_TOKENS) {
			throw new Error('Message is too long');
		}

		let totalTokens = currentMesageTokens;

		// Create system prompt
		let systemPrompt = await makeSpecificPrompt(locals);
		totalTokens += enc.encode(systemPrompt).length;

		// Get previous messages into context
		const history = new ChatMessageHistory();
		let messages: RecordModel[] = await getPreviousMessagesForChat(
			locals,
			chatId,
			MAX_CONTEXT_MESSAGES
		);

		for (
			let messageIndex = 0;
			messageIndex < Math.min(MAX_CONTEXT_MESSAGES, messages.length);
			messageIndex++
		) {
			let currentMessageObj = messages[messageIndex];

			// Skip messages that have triggered flags
			if (
				currentMessageObj?.flagsTriggered &&
				Object.keys(currentMessageObj?.flagsTriggered).length > 0
			)
				continue;

			let gptResponseString =
				currentMessageObj?.responseContent['choices'][0]['message']['content'] ?? '';
			let messageContentTokens = enc.encode(currentMessageObj?.messageContent ?? '').length;
			let responseContentTokens = enc.encode(gptResponseString).length;

			if (totalTokens + messageContentTokens + responseContentTokens > MAX_TOKENS) break;

			history.addUserMessage(currentMessageObj?.messageContent);
			history.addAIMessage(gptResponseString);

			totalTokens += messageContentTokens + responseContentTokens;
		}

		const vectorStore = await this.getFileEmbeddings(locals, chatId);

		return [history, systemPrompt, newMessage, vectorStore];
	}

	async getTextFromDocuments(locals: App.Locals, chatId: string): Promise<Document[]> {
		const files: RecordModel[] = await getPreviousFilesForChat(locals, chatId);
		// console.log(files);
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

	async getFileEmbeddings(locals: App.Locals, chatId: string): Promise<MemoryVectorStore> {
		// const startTime = new Date().getTime();
		const documents = await this.getTextFromDocuments(locals, chatId);

		const textSplitter = new RecursiveCharacterTextSplitter({
			chunkSize: 1000,
			chunkOverlap: 200
		});

		const splits = await textSplitter.splitDocuments(documents);

		const vectorStore = await MemoryVectorStore.fromDocuments(
			splits,
			new OpenAIEmbeddings({ openAIApiKey: OPENAI_API_KEY })
		);

		// console.log(vectorStore)
		// console.log(`Embeddings took: ${new Date().getTime() - startTime}ms`);
		return vectorStore;
	}

	async sendMessage(context: any[], stream = true): Promise<any> {
		let history: ChatMessageHistory = context[0];
		let systemPrompt = context[1];
		let question = context[2];
		let vectorStore: MemoryVectorStore = context[3];

		// Make a promise for the request tokens, which we will resolve from the callback
		let externalResolve: (value: number) => void;
		let requestTokens = new Promise<number>((resolve) => {
			externalResolve = resolve;
		});
		const enc = encoding_for_model(this.MODEL_FOR_ENCODING);
		let totalRequestTokens = 0;
		let llmRunCount = 0;

		// RAG Setup
		const retriever = vectorStore.asRetriever();
		const llm = new ChatOpenAI({
			modelName: this.MODEL_FOR_API,
			openAIApiKey: OPENAI_API_KEY,
			streaming: stream,
			callbacks: [
				{
					handleLLMStart(llm, prompts, runId, parentRunId, extraParams, tags, metadata, name) {
						// console.log(enc.encode(prompts[0]).length)
						totalRequestTokens = enc.encode(prompts[0]).length;
						llmRunCount++;

						if (llmRunCount == 2) {
							externalResolve(totalRequestTokens);
						}
					}
				}
			]
		});

		// First shot prompting: using chat history to create prompt
		const contextualizeQSystemPrompt = `Given a chat history and the latest user question
        which might reference context in the chat history, formulate a standalone question
        which can be understood without the chat history. Do NOT answer the question,
        just reformulate it if needed and otherwise return it as is.`;

		const contextualizeQPrompt = ChatPromptTemplate.fromMessages([
			['system', contextualizeQSystemPrompt],
			new MessagesPlaceholder('chat_history'),
			['human', '{question}']
		]);

		const contextualizeQChain = contextualizeQPrompt.pipe(llm).pipe(new StringOutputParser());

		// Chain with chat history
		const qaSystemPrompt = `The following is information about me:
        ${systemPrompt}
        
        You are an assistant for question-answering tasks. 
        You should prioritize the following pieces of retrieved context from uploaded files to answer the question. 
        IF A USER ASKS YOU A QUESTION THAT REFERENCES A FILE, ASSUME THAT ANY RELEVANT INFORMATION FROM THAT FILE IS IN THE FOLLOWING CONTEXT:

        {context}`;

		const qaPrompt = ChatPromptTemplate.fromMessages([
			['system', qaSystemPrompt],
			new MessagesPlaceholder('chat_history'),
			['human', '{question}']
		]);

		const contextualizedQuestion = (input: Record<string, unknown>) => {
			if ('chat_history' in input) {
				return contextualizeQChain;
			}
			return input.question;
		};

		const ragChain = RunnableSequence.from([
			RunnablePassthrough.assign({
				context: (input: Record<string, unknown>) => {
					if ('chat_history' in input) {
						const chain = contextualizedQuestion(input);
						return chain.pipe(retriever).pipe(formatDocumentsAsString);
					}
					return '';
				}
			}),
			qaPrompt,
			llm
		]);

		// Run chain with history
		const chainWithHistory = new RunnableWithMessageHistory({
			runnable: ragChain,
			getMessageHistory: () => history,
			inputMessagesKey: 'question',
			historyMessagesKey: 'chat_history'
		});

		let response;
		if (stream) {
			response = chainWithHistory.stream(
				{ question: question },
				{
					configurable: {
						sessionId: 'test'
					}
				}
			);
		} else {
			response = chainWithHistory.invoke(
				{ question: question },
				{
					configurable: {
						sessionId: 'test'
					}
				}
			);
		}

		return { requestTokens, response };
	}

	sendMessageWithFunctions(context: any[], stream: boolean = true): Promise<any> {
		return this.sendMessage(context, stream);
	}
	handleFunction(
		functionCallName: string,
		functionCallArguments: string,
		context: any[],
		controller: ReadableStreamDefaultController<any>
	): Promise<void> {
		throw new Error('Method not implemented.');
	}

	async consumeStream(
		controller: ReadableStreamDefaultController<any>,
		stream: any,
		context: any[],
		metadata: any
	): Promise<void> {
		for await (const chunk of stream) {
			const content = chunk['lc_kwargs'].content;
			const formattedContent = `data: ${JSON.stringify(content)}\n\n`;

			// console.log(content)
			controller.enqueue(formattedContent);

			metadata.chunksForDB.push(content);
			metadata.totalResponseChunks++;
		}
		controller.enqueue(`data: ${JSON.stringify(undefined)}\n\n`);
	}

	// Not implemented

	summarizeMessageAsTitle(message: string): Promise<string | undefined> {
		throw new Error('Method not implemented.');
	}

	async completeConversation(context: any[], content: string): Promise<void> {
		// do nothing
	}
}
