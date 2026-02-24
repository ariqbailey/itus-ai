import { Graphlit, Types } from 'graphlit-client';
import { Conversation, FileResponseResult, FileResponseStatus } from './GraphlitTypes';
import { RecordModel } from 'pocketbase';
import {
	getCurrentCompany,
	getCurrentDateTime,
	getPreviousFilesForChat,
	getPreviousMessagesForChat,
	makeSpecificPrompt,
	scrapFlyWebSearch,
	searchWeb
} from '../ai-integration/AIUtils';
import {
	ContentPublishingFormats,
	ContentPublishingServiceTypes,
	ContinueConversationMutation,
	ConversationMessageInput,
	ConversationRoleTypes,
	ConversationSearchTypes,
	CreateFeedMutation,
	CreateSpecificationMutation,
	CreateWorkflowMutation,
	EntityEnrichmentServiceTypes,
	EntityExtractionServiceTypes,
	GroqModels,
	ModelServiceTypes,
	OpenAiModels,
	PromptStrategyTypes,
	RerankingModelServiceTypes,
	RetrievalStrategyTypes,
	SearchTypes,
	Specification,
	SpecificationInput,
	SpecificationTypes,
	TimedPolicyRecurrenceTypes
} from 'graphlit-client/dist/generated/graphql-types';
import {
	GRAPHLIT_ENVIRONMENT_ID,
	GRAPHLIT_JWT_SECRET,
	GRAPHLIT_ORGANIZATION_ID,
	OPENAI_API_KEY
} from '$env/static/private';
import { getTextFromDocument } from '../tika/Tika';
import { captureMessage, sentrySvelteKit } from '@sentry/sveltekit';
import { generateGUID, isNullOrEmpty } from '$lib/utils';

export class GraphlitSystem {
	client: Graphlit;
	rootClient: Graphlit;
	locals: App.Locals;

	constructor(locals: App.Locals) {
		if (isNullOrEmpty(locals.user?.member)) {
			throw new Error('User does not have a member');
		}

		this.client = new Graphlit(
			GRAPHLIT_ORGANIZATION_ID,
			GRAPHLIT_ENVIRONMENT_ID,
			GRAPHLIT_JWT_SECRET,
			locals.user?.member
		);

		this.rootClient = new Graphlit(
			GRAPHLIT_ORGANIZATION_ID,
			GRAPHLIT_ENVIRONMENT_ID,
			GRAPHLIT_JWT_SECRET
		);

		this.locals = locals;
	}

	// Conversations
	public async getOrCreateConversation(
		chatId: string,
		locals: App.Locals,
		aiModel: string
	): Promise<string> {
		const chatRecord = await locals.pb.collection('chats').getOne(chatId);
		const conversationId = chatRecord.conversation;

		if (conversationId == null || conversationId == '') {
			const existingMessages = await getPreviousMessagesForChat(locals, chatId, 0);
			const messages = this.getMessages(existingMessages);
			const specification = await this.createSpecification(aiModel, [], locals);

			const memberCollection = await this.getOrCreateMemberCollection(locals);
			const chatCollection = await this.getOrCreateChatCollection(locals, chatId);
			const companyCollection = await this.getOrCreateCompanyCollection(locals);

			const existingFiles = await getPreviousFilesForChat(locals, chatId);
			if (existingFiles.length > 0) {
				// add files to conversation
				this.addExistingFilesToGraphlit(existingFiles, chatId, chatCollection.recordId, locals);
			}

			const conversation = await this.client.createConversation({
				name: chatId,
				messages: messages,
				specification: {
					id: specification
				},
				filter: {
					collections: [
						{
							id: memberCollection.collectionId
						},
						{
							id: chatCollection.collectionId
						},
						{
							id: companyCollection.collectionId
						}
					]
				},
				augmentedFilter: {
					collections: [
						{
							id: chatCollection.collectionId
						}
					]
				}
			});

			if (!conversation.createConversation?.id) {
				throw new Error('Failed to create conversation');
			}

			const _ = await locals.pb.collection('chats').update(chatId, {
				conversation: conversation.createConversation.id,
				collections: [
					memberCollection.recordId,
					chatCollection.recordId,
					companyCollection.recordId
				]
			});

			return conversation.createConversation.id;
		} else {
			return conversationId;
		}
	}

	public async formatConversation(conversationId: string, message: string): Promise<string> {
		const response = await this.client.formatConversation(message, conversationId, undefined, true);

		return response.formatConversation?.message?.message ?? '';
	}

	public async promptConversation(
		conversationId: string,
		prompt: string,
		locals: App.Locals,
		aiModel: string,
		stream: boolean,
		tools?: [Types.ToolDefinitionInput]
	): Promise<Types.PromptConversationMutation> {
		const response = await this.client.promptConversation(
			prompt,
			conversationId,
			undefined,
			undefined,
			undefined,
			tools,
			false
		);
		return response;
	}

	public async completeConversation(content: string, conversationId: string): Promise<void> {
		await this.client.completeConversation(content, conversationId);
	}

	public async cleanConversation(chatId: string, locals: App.Locals): Promise<void> {
		const chatRecord = await locals.pb.collection('chats').getOne(chatId, {
			expand: 'collections'
		});

		const conversationId = chatRecord.conversation;
		const chatCollectionRecord = chatRecord.expand?.collections.find(
			(collection: any) => collection.collectionType === 'chat'
		);
		const collectionRecordIds = chatRecord?.expand?.collections.map(
			(collection: any) => collection.id
		);

		const filesInChat = await getPreviousFilesForChat(locals, chatId);

		// delete contents
		for (const file of filesInChat) {
			await this.client.deleteContent(file.content);
			await locals.pb.collection('files').update(file.id, {
				content: null,
				'collections-': collectionRecordIds
			});
		}

		// delete conversation
		await this.client.deleteConversation(conversationId);
		await locals.pb.collection('chats').update(chatId, {
			conversation: null,
			'collections-': collectionRecordIds
		});

		// delete chat collection
		await this.client.deleteCollection(chatCollectionRecord.collection);
		await locals.pb.collection('collections').delete(chatCollectionRecord.id); // this is failing
	}

	private createOpenAISpecification(
		modelType: string,
		systemPrompt: string,
		customInstructions: string
	): SpecificationInput {
		let specificationSchema: SpecificationInput = {
			type: SpecificationTypes.Completion,
			customInstructions: customInstructions,
			systemPrompt: systemPrompt,
			serviceType: ModelServiceTypes.OpenAi,
			openAI: {
				key: OPENAI_API_KEY,
				model: OpenAiModels.Gpt4O_128K
			},
			name: 'gpt-4o',
			promptStrategy: {
				type: PromptStrategyTypes.None
			},
			retrievalStrategy: {
				contentLimit: 25,
				type: RetrievalStrategyTypes.Section,
				disableFallback: true
			},
			rerankingStrategy: {
				serviceType: RerankingModelServiceTypes.Cohere
			}
			// searchType: ConversationSearchTypes.Hybrid
		};

		if (specificationSchema.openAI == null) {
			return specificationSchema;
		}

		switch (modelType) {
			case 'gpt-4-turbo':
				specificationSchema.openAI.model = OpenAiModels.Gpt4Turbo_128K;
				specificationSchema.name = 'gpt-4-turbo';
				break;
			case 'gpt-4o-mini':
				specificationSchema.openAI.model = OpenAiModels.Gpt4OMini_128K;
				specificationSchema.name = 'gpt-4o-mini';
				break;
			case 'gpt-4o':
			default:
				specificationSchema.openAI.model = OpenAiModels.Gpt4O_128K_20241120;
				specificationSchema.name = 'gpt-4o';
				break;
		}

		return specificationSchema;
	}

	public async makeCustomInstructions(locals: App.Locals, withFunctions = true): Promise<string> {
		const company = await locals.pb
			.collection('companies')
			.getOne(locals?.user?.expand?.member?.company ?? '');

		let systemPrompt = '';

		const companyProfile = company?.systemPrompt ?? '';
		const userProfile = locals?.user?.expand?.member?.systemPrompt ?? '';

		systemPrompt = `
<model-set-context>
<user-profile>
${userProfile}
</user-profile>
<company-profile>
${companyProfile}
</company-profile>
</model-set-context>

<response-structure>
Please write neatly structured responses, making frequent use of lists, headings, subheadings, line breaks, and text formatting. Make sure your responses are clear and impactful.

<main-content>
- Provide detailed answers organized under clear headings and subheadings.
- Use bullet points or numbered lists for clarity.
- Include relevant data, examples, or insights.
- Highlight key points using **bold** or _italics_.
</main-content>
<formatting-tips>
- Use line breaks to separate sections.
- Keep language clear and impactful.
- Ensure the response is neatly structured for easy readability.
</formatting-tips>
</response-structure>  
`;

		return systemPrompt;
	}

	public async makeCustomInstructionsWithoutFormatting(locals: App.Locals): Promise<string> {
		const company = await locals.pb
			.collection('companies')
			.getOne(locals?.user?.expand?.member?.company ?? '', { requestKey: null });

		let systemPrompt = '';

		const companyProfile = company?.systemPrompt ?? '';
		const userProfile = locals?.user?.expand?.member?.systemPrompt ?? '';

		systemPrompt = `
<model-set-context>
<user-profile>
${userProfile}
</user-profile>
<company-profile>
${companyProfile}
</company-profile>
</model-set-context>

<response-structure>
Please write neatly structured responses, making frequent use of lists, headings, subheadings, line breaks, and text formatting. Make sure your responses are clear and impactful.

<main-content>
- Provide detailed answers organized under clear headings and subheadings.
- Use bullet points or numbered lists for clarity.
- Include relevant data, examples, or insights.
- Highlight key points using **bold** or _italics_.
</main-content>
<formatting-tips>
- Use line breaks to separate sections.
- Keep language clear and impactful.
- Ensure the response is neatly structured for easy readability.
</formatting-tips>
</response-structure>  
`;

		return systemPrompt;
	}

	public async makeSystemPrompt(locals: App.Locals, withFunctions = true): Promise<string> {
		const company = await locals.pb
			.collection('companies')
			.getOne(locals?.user?.expand?.member?.company ?? '', { requestKey: null });

		const todaysDate = await getCurrentDateTime();
		const userName = locals?.user?.expand?.member?.name ?? '';
		const name = `${company?.name} Chat Assistant`;
		const companyName = company?.name;

		let systemPrompt = `
You are ${name}, a large language model developed by Itus AI.
- Be aware that you have a knowledge cutoff that differs from todays date. Any time you reference the date, in conversation or function calls, please mind the current date below.
- Current Date: ${todaysDate}

You are currently in a chat with ${userName} at ${companyName} and your goal is to help them with their job in any way possible. Always provide the user an answer. Answer confidently, with sure language. Do not ever give up. However, ask the user any necessary followup questions if you have exhausted your other sources.

Ensure you look back at previous messages when responding to the user.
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

		return systemPrompt;
	}

	public async createSpecification(
		modelType: string,
		tools: [],
		locals: App.Locals
	): Promise<string> {
		let specificationSchema: SpecificationInput;
		const systemPrompt = await this.makeSystemPrompt(locals);
		const customInstructions = await this.makeCustomInstructions(locals);

		if (modelType.includes('gpt')) {
			specificationSchema = this.createOpenAISpecification(
				modelType,
				systemPrompt,
				customInstructions
			);
		} else {
			throw new Error('Model type not supported');
		}

		const specification = await this.client.createSpecification(specificationSchema);
		const specificationId = specification.createSpecification?.id;

		if (specificationId == null) {
			throw new Error('Failed to create specification');
		}

		return specificationId;
	}

	private getMessages(messages: RecordModel[]): Types.ConversationMessageInput[] {
		const conversationMessages: ConversationMessageInput[] = [];
		for (let message of messages) {
			if (message?.flagsTriggered && Object.keys(message?.flagsTriggered).length > 0) {
				continue;
			}

			let gptResponseString = message?.responseContent['choices'][0]['message']['content'] ?? '';

			conversationMessages.push({
				role: ConversationRoleTypes.Assistant,
				message: gptResponseString
			});
			conversationMessages.push({
				role: ConversationRoleTypes.User,
				message: message.messageContent
			});
		}

		return conversationMessages.reverse();
	}

	// Files
	private async addExistingFilesToGraphlit(
		existingFileRecords: RecordModel[],
		chatId: string,
		chatCollectionRecordId: string,
		locals: App.Locals
	) {
		const collections = [chatCollectionRecordId];

		const files: File[] = [];
		for (const fileRecord of existingFileRecords) {
			if (fileRecord.file !== null && fileRecord.file !== '') {
				const fileUri = locals.pb.files.getUrl(fileRecord, fileRecord.fileTitle);
				const fileBlob: Blob = await fetch(fileUri).then((response) => {
					if (!response.ok) {
						captureMessage(
							`Failed to fetch file: ${fileRecord.id} as ${fileUri} on chat: ${chatId}`
						);
					}
					return response.blob();
				});

				let fileType = '';
				switch (fileRecord.fileTitle.split('.').pop()) {
					case 'pdf':
						fileType = 'application/pdf';
						break;
					case 'docx':
						fileType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
						break;
					case 'doc':
						fileType = 'application/msword';
						break;
					case 'txt':
						fileType = 'text/plain';
						break;
					default:
						fileType = 'application/octet-stream';
						break;
				}

				const file = new File([fileBlob], fileRecord.fileTitle, { type: fileType });
				files.push(file);
			} else if (fileRecord.fileText !== null && fileRecord.fileText !== '') {
				const file = new File([fileRecord.fileText], fileRecord.fileTitle, { type: 'text/plain' });
				files.push(file);
			}
		}

		const ingestResponse: any = await this.ingestFiles(files, locals);

		for (let i = 0; i < ingestResponse.length; i++) {
			const file = ingestResponse[i];
			if (file?.content?.id && file.file) {
				this.updateFileWithContentId(
					existingFileRecords[i].id,
					ingestResponse[i].content.id,
					locals,
					collections
				);
			}
		}
	}

	public async addFiles(
		files: File[],
		chatId: string,
		locals: App.Locals,
		aiModel: string
	): Promise<RecordModel | undefined> {
		const ingestResponse: any = await this.ingestFiles(files, locals);

		const _ = await this.getOrCreateConversation(chatId, locals, aiModel);
		const chatCollection = await this.getOrCreateChatCollection(locals, chatId);

		const collections = [
			{
				id: chatCollection.collectionId
			}
		];

		const fileIds: Types.EntityReferenceInput[] = ingestResponse.map((file: any) => {
			return {
				id: file.content.id
			};
		});

		let fileText: string[] = [];
		await Promise.allSettled([
			this.addFilesToCollections(fileIds, collections, locals),
			...files.map((file) => getTextFromDocument(file).then((text) => fileText.push(text)))
		]).then((results) => {
			results.forEach((result) => {
				if (result.status === 'rejected') {
					console.error('A promise was rejected:', result.reason);
				}
			});
		});

		const collectionRecords = [chatCollection.recordId];

		let documentResponse: RecordModel | undefined;
		for (let i = 0; i < ingestResponse.length; i++) {
			const file = ingestResponse[i];
			const text = fileText[i];
			if (file.content.id && file.file) {
				documentResponse = await this.saveFile(
					file.file,
					file.content.id,
					chatId,
					locals,
					collectionRecords,
					text
				);
			}
		}

		return documentResponse;
	}

	private async ingestFiles(files: File[], locals: App.Locals): Promise<any> {
		// Process each file by ingesting it into the Graphlit client
		const results = await Promise.allSettled(
			files.map(async (file) => {
				const base64 = await this.encodeFileToBase64(file);
				return this.client.ingestEncodedFile(file.name, base64, file.type);
			})
		);

		// Collect results of file ingestion
		const fileResults: any[] = results.map((result, index) =>
			result.status === 'fulfilled'
				? {
						id: result.value.ingestEncodedFile?.id,
						status: FileResponseStatus.OK,
						reason: '',
						file: files[index] // Include the original file
				  }
				: {
						id: undefined,
						status: FileResponseStatus.FAILED,
						reason: result.reason,
						file: files[index] // Include the original file
				  }
		);

		// Retrieve content for each ingested file
		const contentResults = await Promise.allSettled(
			fileResults.map(
				async ({ id, reason, file }) =>
					id
						? this.client.getContent(id).then((content) => ({
								content: content.content,
								file: file // Include the original file
						  }))
						: { error: reason, file: file } // Include the original file
			)
		);

		// Map content retrieval results to response format
		const response = contentResults.map((result) =>
			result.status === 'fulfilled' ? result.value : result.reason
		);

		return response;
	}

	private async addFilesToCollections(
		ingestResponse: Types.EntityReferenceInput[],
		collections: Types.EntityReferenceInput[],
		locals: App.Locals
	): Promise<void> {
		this.client.addContentsToCollections(ingestResponse, collections);
	}

	private async getOrCreateMemberCollection(
		locals: App.Locals
	): Promise<{ collectionId: string; recordId: string }> {
		try {
			const collectionRecord = await locals.pb
				.collection('collections')
				.getFirstListItem(`collectionType = "member" && member.id = "${locals.user?.member}"`, {
					sort: '+created'
				});

			return {
				collectionId: collectionRecord.collection,
				recordId: collectionRecord.id
			};
		} catch {
			// no record found
		}

		const collection = await this.rootClient.createCollection({ name: locals.user?.member ?? '' });

		if (!collection.createCollection?.id) {
			throw new Error('Failed to create collection');
		}

		const createCollectionEntryResponse = await locals.pb.collection('collections').create({
			collection: collection.createCollection.id,
			collectionType: 'member',
			company: await getCurrentCompany(locals),
			member: locals.user?.member
		});

		return {
			collectionId: collection.createCollection.id,
			recordId: createCollectionEntryResponse.id
		};
	}

	private async getOrCreateChatCollection(
		locals: App.Locals,
		chatId: string
	): Promise<{ collectionId: string; recordId: string }> {
		try {
			const collectionRecord = await locals.pb
				.collection('collections')
				.getFirstListItem(`collectionType = "chat" && chat.id = "${chatId}"`);

			return {
				collectionId: collectionRecord.collection,
				recordId: collectionRecord.id
			};
		} catch {
			// no record found
		}

		const collection = await this.rootClient.createCollection({ name: chatId });

		if (!collection.createCollection?.id) {
			throw new Error('Failed to create collection');
		}

		const createCollectionEntryResponse = await locals.pb.collection('collections').create({
			collection: collection.createCollection.id,
			collectionType: 'chat',
			company: await getCurrentCompany(locals),
			member: locals.user?.member,
			chat: chatId
		});

		return {
			collectionId: collection.createCollection.id,
			recordId: createCollectionEntryResponse.id
		};
	}

	private async getOrCreateCompanyCollection(
		locals: App.Locals
	): Promise<{ collectionId: string; recordId: string }> {
		try {
			const collectionRecord = await locals.pb
				.collection('collections')
				.getFirstListItem(
					`collectionType = "company" && company.id = "${locals?.user?.expand?.member?.company}"`
				);

			return {
				collectionId: collectionRecord.collection,
				recordId: collectionRecord.id
			};
		} catch {
			// no record found
		}

		const collection = await this.rootClient.createCollection({
			name: locals?.user?.expand?.member?.company ?? ''
		});

		if (!collection.createCollection?.id) {
			throw new Error('Failed to create collection');
		}

		const createCollectionEntryResponse = await locals.pb.collection('collections').create({
			collection: collection.createCollection.id,
			collectionType: 'company',
			company: await getCurrentCompany(locals)
		});

		return {
			collectionId: collection.createCollection.id,
			recordId: createCollectionEntryResponse.id
		};
	}

	public continueConversation(
		conversationId: string,
		responses: [Types.ConversationToolResponseInput]
	): Promise<ContinueConversationMutation> {
		return this.client.continueConversation(conversationId, responses);
	}

	private async createSearchWorkflow(): Promise<string> {
		const workflow: Types.WorkflowInput = {
			name: 'Enrichment Stage',
			enrichment: {
				link: {
					enableCrawling: false,
					maximumLinks: 5
				}
			}
		};

		const createWorkflowResponse = await this.client.createWorkflow(workflow);

		if (!createWorkflowResponse.createWorkflow?.id) {
			throw new Error('Failed to create workflow');
		}

		return createWorkflowResponse.createWorkflow.id;
	}

	public async querySearchFeed(query: string): Promise<string> {
		return await searchWeb(query);
	}

	public async readDataFromSite(site: any): Promise<string> {
		return await scrapFlyWebSearch(site);
	}

	public async createSearchFeed(query: string): Promise<string> {
		const input: Types.FeedInput = {
			name: query,
			type: Types.FeedTypes.Search,
			search: {
				type: Types.SearchServiceTypes.Tavily,
				text: query,
				readLimit: 5
			},
			workflow: {
				id: await this.createSearchWorkflow()
			}
		};

		const createFeedResponse = await this.client.createFeed(input);

		if (!createFeedResponse.createFeed?.id) {
			throw new Error('Failed to create feed');
		}

		await this.waitFeedDone(createFeedResponse.createFeed.id);

		return createFeedResponse.createFeed.id;
	}

	public async createWebFeed(uri: string): Promise<void> {
		const input: Types.FeedInput = {
			name: uri,
			type: Types.FeedTypes.Web,
			web: {
				uri: uri,
				readLimit: 5
			}
		};

		const createFeedResponse = await this.client.createFeed(input);

		if (!createFeedResponse.createFeed?.id) {
			throw new Error('Failed to create feed');
		}

		await this.waitFeedDone(createFeedResponse.createFeed.id);
	}

	private async waitFeedDone(feedId: string): Promise<void> {
		const time = Date.now();
		while (true) {
			const isFeedDoneResult = await this.client.isFeedDone(feedId);
			if (isFeedDoneResult?.isFeedDone?.result ?? false) {
				console.log(`Feed took ${Date.now() - time}ms to complete`);
				break;
			}

			// if (Date.now() - time > 15000) {
			//     console.log(`Feed ${feedId} is taking too long to complete`);
			//     captureMessage(`Feed ${feedId} is taking too long to complete`);
			//     break;
			// }
		}
	}

	public async createFeedIngestionWorkflow(locals: App.Locals): Promise<string> {
		const workflow = await this.client.createWorkflow({
			name: 'Feed Ingestion',
			ingestion: {
				collections: [
					{
						id: await this.getOrCreateMemberCollection(locals).then(
							(collection) => collection.collectionId
						)
					}
				]
			}
		});

		if (!workflow.createWorkflow?.id) {
			throw new Error('Failed to create workflow');
		}

		return workflow.createWorkflow.id;
	}

	public async createMicrosoftEmailFeed(
		locals: App.Locals,
		refreshToken: string,
		clientId: string,
		clientSecret: string
	): Promise<void> {
		try {
			let emailRecord = await locals.pb
				.collection('feeds')
				.getFirstListItem(`type = "microsoftEmail"`);

			return;
		} catch {
			// no record found
		}

		const pastEmailFeedId = await this.createPastMicrosoftEmailFeed(
			locals,
			refreshToken,
			clientId,
			clientSecret
		);
		const futureEmailFeedId = await this.createFutureMicrosoftEmailFeed(
			locals,
			refreshToken,
			clientId,
			clientSecret
		);

		await locals.pb.collection('feeds').create({
			type: 'microsoftEmail',
			externalIds: [pastEmailFeedId, futureEmailFeedId],
			member: locals.user?.member,
			company: locals.user?.expand?.member?.company
		});
	}

	public async deleteFeeds(feedIds: string[]): Promise<void> {
		for (const feedId of feedIds) {
			await this.client.deleteFeed(feedId);
		}
	}

	async createPastMicrosoftEmailFeed(
		locals: App.Locals,
		refreshToken: string,
		clientId: string,
		clientSecret: string
	): Promise<string> {
		const workflowId = await this.createFeedIngestionWorkflow(locals);
		const input: Types.FeedInput = {
			name: 'Past Outlook Email',
			type: Types.FeedTypes.Email,
			email: {
				type: Types.FeedServiceTypes.MicrosoftEmail,
				microsoft: {
					type: Types.EmailListingTypes.Past,
					refreshToken: refreshToken,
					clientId: clientId,
					clientSecret: clientSecret
				}
				// readLimit: Number.MAX_SAFE_INTEGER
			},
			workflow: {
				id: workflowId
			}
		};

		const createFeedResponse = await this.client.createFeed(input);

		if (!createFeedResponse.createFeed?.id) {
			throw new Error('Failed to create feed');
		}

		return createFeedResponse.createFeed.id;
	}

	async createFutureMicrosoftEmailFeed(
		locals: App.Locals,
		refreshToken: string,
		clientId: string,
		clientSecret: string
	): Promise<string> {
		const workflowId = await this.createFeedIngestionWorkflow(locals);
		const input: Types.FeedInput = {
			name: 'Future Outlook Email',
			type: Types.FeedTypes.Email,
			email: {
				type: Types.FeedServiceTypes.MicrosoftEmail,
				microsoft: {
					type: Types.EmailListingTypes.New,
					refreshToken: refreshToken,
					clientId: clientId,
					clientSecret: clientSecret
				}
			},
			schedulePolicy: {
				recurrenceType: TimedPolicyRecurrenceTypes.Repeat,
				repeatInterval: 'PT5M'
			},
			workflow: {
				id: workflowId
			}
		};

		const createFeedResponse = await this.client.createFeed(input);

		if (!createFeedResponse.createFeed?.id) {
			throw new Error('Failed to create feed');
		}

		return createFeedResponse.createFeed.id;
	}

	private async updateFileWithContentId(
		fileId: string,
		contentId: string,
		locals: App.Locals,
		collections: string[]
	): Promise<void> {
		await locals.pb.collection('files').update(fileId, {
			content: contentId,
			collections: collections
		});
	}

	private async saveFile(
		document: File | undefined,
		contentId: string,
		chatId: string,
		locals: App.Locals,
		collections: string[],
		fileText: string
	): Promise<RecordModel> {
		if (!document) {
			throw new Error('Document not found');
		}

		const documentEntry = {
			file: document,
			fileText: fileText,
			fileTitle: document.name,
			chat: chatId,
			member: locals.user?.member,
			company: locals.user?.expand?.member?.company,
			content: contentId,
			collections: collections
		};

		return await locals.pb.collection('files').create(documentEntry);
	}

	private async encodeFileToBase64(file: File): Promise<string> {
		const chunks: Uint8Array[] = [];

		const readableStream = file.stream();
		const reader = readableStream.getReader();

		let done = false;
		while (!done) {
			const { done: doneReading, value } = await reader.read();
			if (doneReading) {
				done = true;
				break;
			}
			chunks.push(value);
		}

		const buffer = Buffer.concat(chunks);
		return buffer.toString('base64');
	}

	public async publishContentsWithPrompt(
		summaryPrompt: string,
		publishPrompt: string,
		inLast: string = 'P1D',
		correlationId: string | undefined = undefined,
		locals: App.Locals
	): Promise<string> {
		const summarySpecification = await this.client.createSpecification({
			type: SpecificationTypes.Extraction,
			name: 'summary',
			serviceType: ModelServiceTypes.OpenAi,
			openAI: {
				model: OpenAiModels.Gpt4OMini_128K
			}
		});

		if (!summarySpecification.createSpecification?.id) {
			throw new Error('Failed to create summary specification');
		}

		const publishSpecification = await this.client.createSpecification({
			type: SpecificationTypes.Completion,
			name: 'publish',
			serviceType: ModelServiceTypes.OpenAi,
			openAI: {
				model: OpenAiModels.Gpt4O_128K
			},
			systemPrompt: await this.makeSystemPrompt(locals, false),
			customInstructions: await this.makeCustomInstructionsWithoutFormatting(locals)
		});

		if (!publishSpecification.createSpecification?.id) {
			throw new Error('Failed to create publish specification');
		}

		try {
			const response = await this.client.publishContents(
				publishPrompt,
				{
					type: ContentPublishingServiceTypes.Text,
					format: ContentPublishingFormats.Markdown
				},
				summaryPrompt,
				{
					id: summarySpecification?.createSpecification?.id
				},
				{
					id: publishSpecification?.createSpecification?.id
				},
				'publish contents with prompt',
				{
					inLast: inLast,
					collections: [
						{
							id: await this.getOrCreateMemberCollection(locals).then(
								(collection) => collection.collectionId
							)
						},
						{
							id: await this.getOrCreateCompanyCollection(locals).then(
								(collection) => collection.collectionId
							)
						}
					]
				},
				undefined,
				true,
				true,
				correlationId
			);

			if (!response.publishContents?.content?.id) {
				throw new Error('Failed to publish contents');
			}

			return (
				response.publishContents?.content?.markdown ??
				'Failed to generate response. It is possible you have no new feed data.'
			);
		} catch (ex) {
			return 'Failed to generate response. It is possible you have no new feed data.';
		}
	}

	public async createSuggestedItems(
		publishPrompt: string,
		locals: App.Locals,
		inLast: string = 'P10D'
	): Promise<string> {
		const summarySpecification = await this.client.createSpecification({
			type: SpecificationTypes.Extraction,
			name: 'summary',
			serviceType: ModelServiceTypes.OpenAi,
			openAI: {
				model: OpenAiModels.Gpt4OMini_128K
			}
		});

		if (!summarySpecification.createSpecification?.id) {
			throw new Error('Failed to create summary specification');
		}

		// TODO: create publishing specification with system and user prompt
		const publishSpecification = await this.client.createSpecification({
			type: SpecificationTypes.Completion,
			name: 'publish',
			serviceType: ModelServiceTypes.OpenAi,
			openAI: {
				model: OpenAiModels.Gpt4O_128K
			},
			systemPrompt: await this.makeSystemPrompt(locals, false),
			customInstructions: await this.makeCustomInstructionsWithoutFormatting(locals)
		});

		if (!publishSpecification.createSpecification?.id) {
			throw new Error('Failed to create publish specification');
		}

		try {
			const response = await this.client.publishContents(
				publishPrompt,
				{
					type: ContentPublishingServiceTypes.Text,
					format: ContentPublishingFormats.Markdown
				},
				undefined,
				{
					id: summarySpecification?.createSpecification?.id
				},
				{
					id: publishSpecification?.createSpecification?.id
				},
				'create recommended questions',
				{
					inLast: inLast,
					collections: [
						{
							id: await this.getOrCreateMemberCollection(locals).then(
								(collection) => collection.collectionId
							)
						},
						{
							id: await this.getOrCreateCompanyCollection(locals).then(
								(collection) => collection.collectionId
							)
						}
					]
				},
				undefined,
				true,
				true
			);

			if (!response.publishContents?.content?.id) {
				throw new Error('Failed to publish contents');
			}

			return response.publishContents?.content?.markdown ?? '';
		} catch (ex) {
			return '';
		}
	}

	public async deleteFeed(feedId: string): Promise<void> {
		await this.rootClient.deleteFeed(feedId);
	}

	public async addCompanyWebsiteAsFeed(
		websiteUrl: string
	): Promise<{ createFeedResponse: CreateFeedMutation; correlationId: string }> {
		const workflow: Types.WorkflowInput = {
			name: 'Search Workflow',
			ingestion: {
				collections: [
					{
						id: await this.getOrCreateCompanyCollection(this.locals).then(
							(collection) => collection.collectionId
						)
					}
				]
			},
			extraction: {
				jobs: [
					{
						connector: {
							type: EntityExtractionServiceTypes.ModelText,
							azureText: {
								confidenceThreshold: 0.8
							}
						}
					}
				]
			},
			enrichment: {
				link: {
					enableCrawling: true,
					maximumLinks: 5
				},
				jobs: [
					{
						connector: {
							type: EntityEnrichmentServiceTypes.Diffbot
						}
					},
					{
						connector: {
							type: EntityEnrichmentServiceTypes.Crunchbase
						}
					},
					{
						connector: {
							type: EntityEnrichmentServiceTypes.Wikipedia
						}
					}
				]
			}
		};

		const createWorkflowResponse = await this.rootClient.createWorkflow(workflow);

		if (!createWorkflowResponse.createWorkflow?.id) {
			throw new Error('Failed to create workflow');
		}

		const input: Types.FeedInput = {
			name: websiteUrl,
			type: Types.FeedTypes.Web,
			web: {
				uri: websiteUrl
			},
			workflow: {
				id: createWorkflowResponse.createWorkflow.id
			},
			schedulePolicy: {
				recurrenceType: TimedPolicyRecurrenceTypes.Repeat,
				repeatInterval: 'P1W'
			}
		};

		const correlationId = generateGUID();
		const createFeedResponse = await this.rootClient.createFeed(input, correlationId);

		if (!createFeedResponse.createFeed?.id) {
			throw new Error('Failed to create feed');
		}

		return { createFeedResponse, correlationId };
	}
}
