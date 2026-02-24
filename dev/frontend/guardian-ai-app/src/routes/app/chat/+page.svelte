<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	// DocShell
	// Components
	import {
		Avatar,
		getToastStore,
		type ModalSettings,
		getModalStore,
		ProgressRadial,
		popup,
		type ModalComponent,
		LightSwitch
	} from '@skeletonlabs/skeleton';
	import { pb } from '$lib/pocketbase';
	import { currentUser } from '$lib/stores/users';
	import {
		ChevronDown,
		FileUp,
		MoreHorizontal,
		Pencil,
		Plus,
		SendHorizontal,
		Share,
		StopCircle,
		Trash,
		Files,
		FileText
	} from 'lucide-svelte';
	import debounce from 'lodash.debounce';
	import {
		getAssistantName,
		getCompanyName,
		getContentFromMessage,
		getFormattedTimestamp,
		getInitials,
		isNullOrEmpty,
		sleep
	} from '$lib/utils';
	import ChatComponent from '$lib/components/ChatComponent.svelte';
	import { SSE } from 'sse.js';
	import { convertMarkdownToHtml } from '$lib/utils';
	import type { RecordModel } from 'pocketbase';
	import RewriteTextModal from '$lib/modals/tasks/RewriteTextModal.svelte';
	import SummarizeDocumentModal from '$lib/modals/tasks/SummarizeDocumentModal.svelte';
	import moment from 'moment';
	import { base } from '$app/paths';
	import { page } from '$app/stores';

	// get the toast store
	const toastStore = getToastStore();
	const modalStore = getModalStore();

	async function getCompany(): Promise<string> {
		if ($currentUser && $currentUser.member) {
			return await pb
				.collection('members')
				.getOne($currentUser.member, { requestKey: null })
				.then((response) => response.company);
		}
		return '';
	}

	async function getEmployeeName(): Promise<string> {
		return await pb
			.collection('members')
			.getOne($currentUser?.member ?? '', { requestKey: null })
			.then((response) => response.name);
	}

	async function getEmployeeFirstName(): Promise<string> {
		try {
			const name = await getEmployeeName();
			if (typeof name === 'string' && name.trim() !== '') {
				const splitName = name.split(' ');
				if (splitName.length > 0) {
					return splitName[0];
				} else {
					return name;
				}
			} else {
				return name;
			}
		} catch (error) {
			return await getEmployeeName();
		}
	}

	async function getRole(): Promise<string> {
		return await pb
			.collection('members')
			.getOne($currentUser?.member ?? '', { requestKey: null })
			.then((response) => response.role);
	}

	async function createDefaultMessage(): Promise<string> {
		return `<h1>Welcome to ${await getAssistantName($currentUser)}!</h1><br>
		<p>Hi ${await getEmployeeFirstName()}, we're thrilled to have you here. Our Chat Assistant is designed to provide you with the support and insights you need to thrive in your role${
			(await getRole()) === '' ? '' : ' as ' + (await getRole())
		} at ${await getCompanyName(
			$currentUser
		)}. Your success and privacy are our priorities. Rest assured that every interaction is secure, keeping sensitive data confidential.<\p> <br>
		<h1>How to Get Started: </h1>
		<p>Select "How can you help?" for a personalized guide on how the chat can assist you in your specific role.</p>
		<p>Use the "Rewrite Message" and "Summarize Text" buttons for quick, efficient help with your daily tasks.</p>`;
	}

	async function getPreviousMessagesForChat(chatId: string): Promise<Message[]> {
		const messages = await pb.collection('messages').getFullList({
			filter: `chat = "${chatId}"`,
			sort: '+created'
		});

		const assistantName = await getAssistantName($currentUser);

		let messageFeed: Message[] = [];
		let counter = 0;
		messages.forEach((msg) => {
			messageFeed.push(
				{
					id: counter++,
					host: true,
					name: 'You',
					timestamp: getFormattedTimestamp(msg.created),
					message: msg.messageContent,
					color: 'variant-soft-tertiary',
					plainMessage: msg.messageContent
				},
				{
					id: counter++,
					host: false,
					name: assistantName,
					timestamp: getFormattedTimestamp(msg.created),
					message: getContentFromMessage(msg, true),
					color: 'variant-soft',
					plainMessage: getContentFromMessage(msg, false)
				}
			);
		});

		return messageFeed;
	}

	async function getChatsForUser(filter: string = '', existingChats: Chat[] = []): Promise<Chat[]> {
		if (existingChats.length !== 0) {
			return existingChats;
		}

		let chats;
		try {
			chats = await pb.collection('chats').getFullList({
				filter: `name ~ "${filter ?? ''}" && member = "${
					$currentUser?.member ?? ''
				}" && deleted = false && shareClone = false`,
				expand: 'messages_via_chat',
				sort: '-updated',
				requestKey: null
			});
		} catch (error) {
			// toastStore.trigger({
			// 	background: 'variant-filled-error',
			// 	message: 'Failed to get chats from the database.'
			// });
			return [];
		}

		let chatList: Chat[] = [];
		let currentId = 0;
		chats.forEach((chat) => {
			chatList.push({
				id: currentId++,
				chatId: chat.id,
				name: chat.name,
				timestamp: chat.updated
			});
		});

		return chatList;
	}

	async function bucketizeChatList(chats: Chat[] = []) {
		const chatList = await getChatsForUser('', chats);

		const buckets: ChatBuckets = {
			Today: [] as Chat[],
			Yesterday: [] as Chat[],
			'Last 7 days': [] as Chat[],
			'Last 30 days': [] as Chat[],
			Older: [] as Chat[]
		};

		for (let message of chatList) {
			const messageDate = moment(message.timestamp);
			const now = moment();

			if (messageDate.isSame(now, 'day')) {
				buckets['Today'].push(message);
			} else if (messageDate.isSame(now.subtract(1, 'days'), 'day')) {
				buckets['Yesterday'].push(message);
			} else if (messageDate.isAfter(now.subtract(7, 'days'))) {
				buckets['Last 7 days'].push(message);
			} else if (messageDate.isAfter(now.subtract(30, 'days'))) {
				buckets['Last 30 days'].push(message);
			} else {
				buckets['Older'].push(message);
			}
		}

		return buckets;
	}

	// Elements
	let elemChat: HTMLElement;
	let elemChatList: HTMLElement;
	let textArea: HTMLTextAreaElement;

	// Navigation List
	let chats: Chat[] = [];
	let currentChat: Chat;
	let defaultMessage;
	let messageFeed: Message[] = [];

	// reactivity
	let filter: string;
	let lastFilter: string;
	let showButton = false;

	$: isSendMesssageButtonActive =
		currentMessage.trim() !== '' && currentChat !== undefined && currentChat !== null;

	let features: any;

	const handleDragLeave = (e: DragEvent) => {
		e.preventDefault();
	};

	const handleDragOver = (e: DragEvent) => {
		e.preventDefault();
		if (e.dataTransfer) {
			e.dataTransfer.dropEffect = 'copy';
		}
	};

	const handleDrop = (e: DragEvent) => {
		e.preventDefault();
		uploadedDocument = e.dataTransfer?.files ?? null;
		handleDocumentUpload();
	};

	const checkScroll = () => {
		if (elemChat) {
			showButton =
				(elemChat?.scrollTop ?? 0) + 1 <
				(elemChat?.scrollHeight ?? 0) - (elemChat?.clientHeight ?? 0);
		} else {
			showButton = false;
		}
	};

	let feeds: string[];
	onMount(async () => {
		// get the next conversation id
		await generateCurrentChat();

		// get the feeds for the user
		feeds = await getFeedsTypesForUser();
		features = (await pb.collection('companyFeatureAccess').getFullList()).at(0) ?? {};

		filter = '';
		lastFilter = '';

		if (elemChat) {
			elemChat.addEventListener('scroll', checkScroll);
		}

		if (textArea) {
			textArea.focus();
		}

		if (window !== undefined) {
			window.addEventListener('dragover', handleDragOver);
			window.addEventListener('dragleave', handleDragLeave);
			window.addEventListener('drop', handleDrop);
		}
	});

	async function getFeedsTypesForUser(): Promise<string[]> {
		const feeds = await pb.collection('feeds').getFullList({
			filter: `member = "${$currentUser?.member ?? ''}"`,
			requestKey: null
		});

		const feedTypes = feeds.map((feed) => feed.type);

		return feedTypes;
	}

	async function generateCurrentChat() {
		try {
			const response = await fetch('/api/external/graphlit/next-conversation-id', {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json'
				}
			});

			chats = await getChatsForUser();
			currentChat = chats[0];
		} catch {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'Failed to get next conversation id.'
			});
		}
	}

	onDestroy(() => {
		if (elemChat) {
			elemChat.removeEventListener('scroll', checkScroll);
		}

		if (typeof window !== 'undefined' && window !== null) {
			window.removeEventListener('dragover', handleDragOver);
			window.removeEventListener('dragleave', handleDragLeave);
			window.removeEventListener('drop', handleDrop);
		}
	});

	// reactivity for chat list
	$: debouncedUpdateFilter(filter);

	const debouncedUpdateFilter = debounce((value) => {
		if (value !== undefined) {
			getChatsForUser(value).then((response) => {
				chats = response;

				// attempt to correctly reselect current chat as it moves around
				let currentlySelectedChat = chats.filter((chat) => chat.chatId === currentChat?.chatId);
				if (currentlySelectedChat && currentlySelectedChat.length > 0) {
					currentChat = currentlySelectedChat[0];
				}
			});
		}
	}, 300);

	async function getDefaultMessageFeed(): Promise<Message[]> {
		let dflt = await createDefaultMessage();
		let assistantName = await getAssistantName($currentUser);

		defaultMessage = {
			id: 0,
			host: false,
			name: assistantName,
			timestamp: '',
			message: dflt,
			color: 'variant-soft',
			plainMessage: dflt
		};

		return [defaultMessage];
	}

	let lastChat: Chat;
	$: fetchMessagesForCurrentChat(currentChat);
	async function fetchMessagesForCurrentChat(chat: Chat): Promise<void> {
		if ((chat === undefined || chat === null) && !receivingResonse) {
			messageFeed = [];
			return;
		}

		if (chat === lastChat) {
			return;
		}

		messageFeed = await getPreviousMessagesForChat(chat?.chatId);

		lastChat = chat;
	}

	// reactivity
	$: {
		if ((messageFeed?.length ?? 0 > 0) && !receivingResonse) {
			// Scroll to the bottom when messages are first added to messageFeed
			setTimeout(() => {
				scrollChatBottom();
			}, 0);
		}
	}

	// For some reason, eslint thinks ScrollBehavior is undefined...
	// eslint-disable-next-line no-undef
	function scrollChatBottom(behavior?: ScrollBehavior): void {
		if (elemChat) {
			elemChat.scrollTo({ top: elemChat?.scrollHeight, behavior });
		}
	}

	// make a scroll for chat list
	// eslint-disable-next-line no-undef
	function scrollChatListTop(behavior?: ScrollBehavior): void {
		elemChatList.scrollTo({ top: 0, behavior });
	}

	let currentMessage: string = '';
	async function addMessage(postMessage = true, messageToAdd: string | null = null): Promise<void> {
		await sleep(0); // wait for any reactivity to catch up

		if (
			receivingResonse ||
			(!currentMessage && !messageToAdd) ||
			(!uploadingFile && !isSendMesssageButtonActive)
		)
			return;

		receivingResonse = true;

		// If no chat, make a new one
		if (!currentChat) {
			await createNewChat();
		}

		currentChat.timestamp = new Date().toLocaleString();
		// move current chat to top of list
		chats = [currentChat, ...chats?.filter((chat) => chat?.chatId !== currentChat?.chatId)];

		// Create the new message
		let lastMessage = messageFeed[messageFeed.length - 1];
		const newMessage: Message = {
			id: (lastMessage?.id ?? -1) + 1,
			host: true,
			name: 'You',
			timestamp: `${new Date().toLocaleString()}`,
			message: messageToAdd ?? currentMessage.split('\n').join('<br>'),
			color: 'variant-soft-tertiary',
			plainMessage: messageToAdd ?? currentMessage
		};

		// make a temp message while chat gpt responds
		// lastMessage = messageFeed[messageFeed.length - 1];
		const tempResponse: Message = {
			id: newMessage?.id + 1,
			host: false,
			name: await getAssistantName($currentUser),
			timestamp: `${new Date().toLocaleString()}`,
			message: '',
			color: 'variant-soft',
			plainMessage: ''
		};

		messageFeed = [...messageFeed, newMessage, tempResponse];

		// Smooth scroll to bottom
		// Timeout prevents race condition
		setTimeout(() => {
			scrollChatBottom();
		}, 0);

		if (postMessage) {
			postMessageToServer({ message: currentMessage, chatId: currentChat?.chatId });
		} else {
			receivingResonse = false; // for file upload case
		}

		// Clear prompt
		if (postMessage) {
			currentMessage = '';
		}
	}

	let receivingResonse = false;
	async function postMessageToServer(request: any): Promise<any> {
		var response = new SSE('/app/chat', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			payload: JSON.stringify(request)
		});

		let concatChunks = '';
		response.addEventListener('message', (e: any) => {
			try {
				if (!e || e === undefined || e?.data === '[DONE]' || e?.data == undefined || !e?.data) {
					receivingResonse = false;
					response.close();
					return;
				} else {
					concatChunks += JSON.parse(e.data);
					messageFeed[messageFeed.length - 1].message = convertMarkdownToHtml(concatChunks);
					messageFeed[messageFeed.length - 1].plainMessage = concatChunks;

					// Smooth scroll to bottom
					// Timeout prevents race condition
					if (!showButton) {
						setTimeout(() => {
							scrollChatBottom();
						}, 0);
					}
				}
			} catch (err) {
				receivingResonse = false;
				response.close();

				setTimeout(async () => {
					let response = await pb
						.collection('chats')
						.getOne(currentChat?.chatId, { requestKey: null });
					if (currentChat.name !== response.name) {
						currentChat.name = response.name;
						chats = [currentChat, ...chats.filter((chat) => chat.chatId !== currentChat?.chatId)];

						setTimeout(() => {
							scrollChatBottom();
						}, 0);
					}
				}, 5000);

				// we need to actually figure out whats throwing the error but good enough for now
			}
		});

		response.addEventListener('error', (e: any) => {});

		response.stream();

		return response;
	}

	let uploadingFile = false;
	async function addFile() {
		if (features?.fileUploading === false) {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'File upload is disabled for this organization.'
			});
			return;
		}

		if (uploadedDocument && uploadedDocument[0].size > 52428800) {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'File size exceeds 50MB limit.'
			});
			return;
		}

		let response;
		uploadingFile = true;

		const fileTitle = uploadedDocument ? uploadedDocument[0].name : '';
		await addMessage(false, fileTitle);

		try {
			if (uploadedDocument && uploadedDocument.length > 0) {
				const file = uploadedDocument[0];

				const formData = new FormData();
				formData.append('message', fileTitle);
				formData.append('file', file);
				formData.append('chatId', currentChat?.chatId);

				response = await fetch('/app/chat', {
					method: 'POST',
					body: formData
				});
			}
		} catch (error) {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'Failed to upload file.'
			});
		}

		try {
			if (response && response.ok) {
				toastStore.trigger({
					background: 'variant-filled-success',
					message: 'File uploaded successfully.'
				});
				// // have it say file added in the response
				messageFeed[messageFeed.length - 1].message =
					'Succesfully uploaded <b>' + fileTitle + '</b>';
				sizeToOneLine();
			} else {
				toastStore.trigger({
					background: 'variant-filled-error',
					message: 'Something went wrong with processing the file. Response not ok.'
				});
			}
		} catch (error) {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'Something went wrong with processing the file. Error encountered.'
			});
		} finally {
			uploadedDocument = null;
			uploadingFile = false;
		}
	}

	function onPromptKeydown(event: any): void {
		if (event.code === 'Enter' && event.shiftKey) {
			event.preventDefault();

			// Get the current cursor position
			const start = textArea.selectionStart;
			const end = textArea.selectionEnd;

			// Insert the newline character
			const value = textArea.value;
			textArea.value = value.substring(0, start) + '\n' + value.substring(end);
			autoResize();

			// Force update the cursor position immediately
			// Use setTimeout to ensure cursor position is updated after re-render
			setTimeout(() => {
				textArea.selectionStart = textArea.selectionEnd = start + 1;
			}, 0);
		} else if (event.code === 'Enter') {
			event.preventDefault();
			addMessage();
			sizeToOneLine();
		}
	}

	// button handlers

	async function createNewChat() {
		await generateCurrentChat();
	}

	let creatingNewChat = false;
	async function createNewChatButton() {
		creatingNewChat = true;
		await generateCurrentChat();
		creatingNewChat = false;
		setTimeout(() => {
			textArea.focus();
		}, 200);
	}

	async function shareChatModal(chat: Chat) {
		const shareChatModal: ModalSettings = {
			type: 'prompt',
			// Data
			title: 'Share Chat',
			body: 'Click submit to copy the link to your clipboard. This chat can only be shared with other members of your organization.',
			// Populates the input value and attributes
			value: await shareChat(chat),
			valueAttr: { type: 'text', minlength: 3, maxlength: 40, required: true },
			// Returns the updated response value
			response: async (r: any) => {
				if (r === false) return;
				else {
					navigator.clipboard.writeText(r);
					toastStore.trigger({
						background: 'variant-filled-success',
						message: 'Copied link to clipboard.'
					});
				}
			}
		};

		modalStore.trigger(shareChatModal);
	}

	async function shareChat(chat: Chat): Promise<string> {
		const currentChat = await pb.collection('chats').getOne(chat.chatId);
		const latestMessageInThisChat = currentChat.latestMessage;
		const sharedIds = currentChat.sharedIds;

		// check if the latest message in the chat is the latest message in the latest share
		if (sharedIds.length > 0) {
			const latestShare = sharedIds[sharedIds.length - 1];

			const latestMessageInLatestShare = await pb.collection('chats').getOne(latestShare);
			if (latestMessageInLatestShare.latestMessage === latestMessageInThisChat) {
				return `${window.location.origin}/share/chat/${latestShare}`;
			}
		}

		// create a new share
		let shareChat: RecordModel;
		try {
			shareChat = await pb.collection('chats').create({
				name: chat.name,
				company: await getCompany(),
				member: $currentUser?.member ?? '',
				latestMessage: latestMessageInThisChat,
				shareClone: true
			});
		} catch (error) {
			toastStore.trigger({
				background: 'variant-filled-error',
				message: 'Failed to create new chat in the database.'
			});
			return '';
		}

		// add all messages form this chat to the new share
		const messages = await pb.collection('messages').getFullList({
			filter: `chat = "${chat.chatId}"`,
			sort: '+created'
		});

		for (let message of messages) {
			try {
				pb.collection('messages').create({
					messageContent: message.messageContent,
					responseContent: message.responseContent,
					chat: shareChat.id,
					flagsTriggered: message.flagsTriggered,
					latestMessage: message.id,
					member: $currentUser?.member ?? '',
					company: await getCompany(),
					shareClone: true
				});
			} catch {
				toastStore.trigger({
					background: 'variant-filled-error',
					message: 'Failed to copy messages to new chat.'
				});
				return '';
			}
		}

		// add the new share to the chat
		pb.collection('chats').update(chat.chatId, {
			sharedIds: [...sharedIds, shareChat.id]
		});

		return `${window.location.origin}/share/chat/${shareChat.id}`;
	}

	function editChatName(chat: Chat) {
		const editChatNameModal: ModalSettings = {
			type: 'prompt',
			// Data
			title: 'Rename Chat',
			body: 'Provide the chat name in the field below.',
			// Populates the input value and attributes
			value: chat.name,
			valueAttr: { type: 'text', minlength: 3, maxlength: 40, required: true },
			// Returns the updated response value
			response: async (r: any) => {
				if (r === false) return;

				if (r) {
					chat.name = r;
				}

				// Update the chat list
				chats = [...chats];

				// update the chat name in the database
				try {
					await pb.collection('chats').update(chat.chatId, { name: r });
				} catch (error) {
					toastStore.trigger({
						background: 'variant-filled-error',
						message: 'Failed to update chat name in the database.'
					});
				}
			}
		};

		modalStore.trigger(editChatNameModal);
	}

	function deleteChat(chat: Chat) {
		const deleteChatModal: ModalSettings = {
			type: 'confirm',
			// Data
			title: 'Delete Chat',
			body: 'Are you sure you want to delete this chat?',
			// Returns the updated response value
			response: async (r: boolean) => {
				if (r) {
					// Update the chat list
					chats = chats.filter((c) => c.chatId !== chat.chatId);

					// update the chat name in the database
					try {
						await pb.collection('chats').update(chat.chatId, {
							deleted: true
						});
						currentChat = chats[0];
					} catch (error) {
						toastStore.trigger({
							background: 'variant-filled-error',
							message: 'Failed to delete chat in the database.'
						});
					}
				}
			}
		};

		modalStore.trigger(deleteChatModal);
	}

	function rewriteText(event: Event) {
		const c: ModalComponent = { ref: RewriteTextModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Rewrite Text',
			body: 'Use this form below to enhance emails, messages, or any other text you need to rephrase.',
			meta: { message: currentMessage },
			response: async (r: any) => {
				if (r === false) return;
				else {
					currentMessage = r;
					addMessage();
				}
			}
		};
		modalStore.trigger(modal);
	}

	function rewriteLastMessage(event: Event) {
		const c: ModalComponent = { ref: RewriteTextModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Rewrite Text',
			body: 'Use this form below to enhance emails, messages, or any other text you need to rephrase.',
			meta: { message: messageFeed[messageFeed.length - 1]?.plainMessage ?? '' },
			response: async (r: any) => {
				if (r === false) return;
				else {
					currentMessage = r;
					addMessage();
				}
			}
		};
		modalStore.trigger(modal);
	}

	function summarizeDocument(event: Event) {
		const c: ModalComponent = { ref: SummarizeDocumentModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Summarize Text',
			body: 'Use this form below to summarize documents, articles, or any other text you need to condense.',
			meta: { message: currentMessage },
			response: async (r: any) => {
				if (r === false) return;
				else {
					currentMessage = r;
					addMessage();
				}
			}
		};
		modalStore.trigger(modal);
	}

	function summarizeConversation() {
		currentMessage = 'Please summarize the conversation using bullet points.';
		addMessage();
	}

	function keyEmailInfo() {
		currentMessage =
			'Please look through my emails and provide a concise summary of the key points, including any important action items, requests, or noteworthy details that I should be aware of.';
		addMessage();
	}

	function chatNameClickHandler(chat: Chat) {
		if (receivingResonse) return;
		currentChat = chat;
		textArea.focus();
		doubleClickChatRename(chat);
	}

	let lastTimeClicked: number;
	function doubleClickChatRename(chat: Chat) {
		// check if double click
		if (lastTimeClicked && lastTimeClicked + 300 > new Date().getTime()) {
			editChatName(chat);
		} else {
			lastTimeClicked = new Date().getTime();
			currentChat = chat;
		}
	}

	function autoResize() {
		// Wait for the next microtask to ensure the DOM is updated
		requestAnimationFrame(() => {
			textArea.style.height = 'auto'; // Reset the height to recalibrate
			textArea.style.height = `${textArea.scrollHeight}px`; // Subtract a small value to remove extra space

			setTimeout(() => {
				textArea.scrollTo({ top: textArea?.scrollHeight });
			});
		});
	}

	function sizeToOneLine() {
		textArea.style.height = 'auto';
	}

	function addDefaultMessage() {
		currentMessage = 'How can you help me?';
		addMessage();
	}

	let uploadedDocument: FileList | null;
	async function handleDocumentUpload() {
		if (uploadedDocument?.length ?? 0 > 0) {
			addFile();
		}
	}

	// for header
	async function showUploadedFiles(): Promise<string[]> {
		const files = await pb.collection('files').getFullList({
			filter: `chat = "${currentChat?.chatId ?? ''}"`,
			sort: '+created'
		});

		const filesUploadedString = files.map((file) => file.fileTitle);

		return filesUploadedString;
	}

	async function chatHasFiles(chatId: string | null): Promise<boolean> {
		const files = await pb.collection('files').getFullList({
			filter: `chat = "${chatId ?? ''}"`,
			sort: '+created'
		});
		return files.length > 0;
	}
</script>

<div class="flex flex-col h-screen">
	<!-- Header -->
	<header class="bg-surface-100-800-token flex justify-between items-center p-4">
		<div class="flex items-center">
			<a href="/" class="flex items-center">
				<img src="{base}/images/icon.png" alt="" class="h-12 pr-2" />
				<h2 class="h2">ITUS AI</h2>
			</a>
		</div>
		<div class="flex items-center space-x-4">
			<a href="/app/digest" class="btn variant-filled">Work Digest</a>

			<!-- could be sped up by caching -->
			<!-- svelte-ignore empty-block -->

			{#if $currentUser}
				{#if $currentUser?.expand?.member?.isAdmin}
					<a href="/admin/activity-log" class="btn variant-filled">Admin Page</a>
				{:else if $page.url.pathname !== '/app/chat'}
					<a href="/app/chat" class="btn variant-filled">Chat Page</a>
				{/if}

				<!-- svelte-ignore empty-block -->
				<button
					class="btn p-0 m-0 [&>*]:pointer-events-none"
					use:popup={{
						event: 'click',
						target: 'profile',
						placement: 'bottom',
						middleware: { shift: { padding: 20 } }
					}}
				>
					<div class="relative inline-block">
						{#if isNullOrEmpty($currentUser?.expand?.member?.role) || isNullOrEmpty($currentUser?.expand?.member?.department)}
							<span class="badge-icon variant-filled-warning absolute -top-0 -right-0 z-10" />
						{/if}
						<Avatar
							initials={getInitials($currentUser?.expand?.member?.name)}
							width="w-12"
							background="bg-tertiary-500"
						/>
					</div>
				</button>
				<div class="z-10" data-popup="profile">
					<div class="card p-1 shadow-xl flex flex-col variant-surface">
						<div class="list-nav">
							<ul class="list">
								<li class="pt-2">
									<a href="/app/settings/user-profile" class="text-token">Settings</a>
								</li>
								<li class="py-2">
									<form action="/logout" method="POST">
										<button type="submit" class="">Log out</button>
									</form>
								</li>
								<hr />
								<li class="flex justify-between p-4">
									<div>Mode</div>
									<div>
										<LightSwitch />
									</div>
								</li>
							</ul>
						</div>
					</div>
				</div>
			{:else}
				<Avatar width="w-12" background="bg-tertiary-500" />
			{/if}
		</div>
	</header>

	<!-- Main -->
	<section
		class="bg-surface-100-800-token border-t border-surface-500/30 chat grid grid-cols-1 md:grid-cols-[30%_1fr] lg:grid-cols-[25%_1fr] xl:grid-cols-[20%_1fr] 2xl:grid-cols-[15%_1fr] flex-grow overflow-auto"
	>
		<!-- Sidebar -->
		<div
			class="hidden md:grid lg:grid grid-rows-[auto_1fr_auto] border-r border-surface-500/30 overflow-auto"
		>
			<!-- Header -->
			<header class="border-surface-500/30 p-4">
				<div class="flex items-center" style="display: flex; justify-content: space-between;">
					<input
						class="input flex-grow mr-3"
						type="search"
						bind:value={filter}
						placeholder="Search"
						style="flex: 0.9;"
					/>
					<button
						class={`btn ${
							receivingResonse || creatingNewChat
								? 'variant-filled-surface'
								: 'variant-filled-tertiary'
						}`}
						on:click={() => {
							!receivingResonse ? createNewChatButton() : {};
						}}
						style="flex: 0.1;"
					>
						<Plus />
					</button>
				</div>
			</header>
			<!-- List -->
			<div bind:this={elemChatList} class="p-4 space-y-4 overflow-y-auto space-y-4">
				<!-- <small class="opacity-50">Chats</small> -->
				{#await bucketizeChatList(chats)}
					<div class="flex items-center self-center mx-10">
						<div class="text-center">
							<ProgressRadial value={undefined} />
						</div>
					</div>
				{:then chats}
					<div class="flex flex-col">
						{#each Object.keys(chats) as bucket}
							{#if chats[bucket].length > 0}
								<div class="flex items-center space-x-2">
									<small class="opacity-50">{bucket}</small>
									<div class="border-b border-surface-500/30 flex-grow" />
								</div>
								{#each chats[bucket] as chat, i}
									<div
										class="rounded-token {currentChat === chat ? 'variant-filled-tertiary' : ''}"
									>
										<div class="flex justify-between mr-1">
											<button
												on:click={() => chatNameClickHandler(chat)}
												class="flex-grow p-2 text-left"
											>
												<p>{chat.name}</p>
											</button>

											{#if currentChat === chat}
												<button
													class="btn variant-icon m-0 p-0"
													use:popup={{
														event: 'click',
														target: 'chatOptions-' + i,
														placement: 'right'
													}}
												>
													<MoreHorizontal />
												</button>
												<!-- Popup -->
												<div data-popup="chatOptions-{i}" class="z-10">
													<div class="card p-1 shadow-xl flex flex-col">
														<button
															class="btn variant-icon mr-1"
															on:click={() => shareChatModal(chat)}
														>
															<Share class="text-token" />
															<p class="text-token">Share Chat</p>
														</button>
														<button
															class="btn variant-icon mr-1"
															on:click={() => editChatName(chat)}
														>
															<Pencil class="text-token" />
															<p class="text-token">Edit Name</p>
														</button>
														<button class="btn variant-icon mr-1" on:click={() => deleteChat(chat)}>
															<Trash class="text-token" />
															<p class="text-token">Delete Chat</p>
														</button>
													</div>
												</div>
											{/if}
										</div>
									</div>
								{/each}
								<div class="pb-8" />
							{/if}
						{/each}
					</div>
				{/await}
			</div>
			<!-- Footer -->
			<!-- <footer class="border-t border-surface-500/30 p-4">(footer)</footer> -->
		</div>
		<!-- Chat -->
		<div class="flex flex-col justify-between overflow-y-auto">
			<!-- Conversation -->
			<section bind:this={elemChat} class="p-4 overflow-y-auto space-y-4">
				{#if uploadingFile}
					<div class="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-10">
						<div class="text-center">
							<ProgressRadial value={undefined} />
						</div>
					</div>
				{/if}
				<div class="mx-auto max-w-4xl 2xl:max-w-5xl">
					<ChatComponent
						{messageFeed}
						userName={$currentUser?.expand?.member?.name}
						renderHtml={true}
					/>
				</div>
			</section>
			<!-- Prompt -->
			<div class="relative">
				{#if showButton}
					<button
						class="btn variant-ghost-surface rounded-container-token absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2"
						on:click={() => setTimeout(() => scrollChatBottom(), 0)}
					>
						<ChevronDown />
					</button>
				{/if}
				<section class="border-surface-500/30">
					<div class="flex justify-center py-2 space-x-4 hidden lg:flex">
						{#if messageFeed.length < 2}
							<button
								on:click={addDefaultMessage}
								class="btn variant-ghost-surface rounded-container-token w-60 h-12"
							>
								<div class="h5">How can you help?</div>
							</button>
							<button
								on:click={rewriteText}
								class="btn variant-ghost-surface rounded-container-token w-60 h-12"
							>
								<div class="h5">Rewrite Message</div>
							</button>
							{#if feeds?.some((x) => x === 'microsoftEmail') ?? false}
								<button
									on:click={keyEmailInfo}
									class="btn variant-ghost-surface rounded-container-token w-60 h-12"
								>
									<div class="h5">Key Email Info</div>
								</button>
							{:else}
								<button
									on:click={summarizeDocument}
									class="btn variant-ghost-surface rounded-container-token w-60 h-12"
								>
									<div class="h5">Summarize Text</div>
								</button>
							{/if}
						{:else}
							<button
								on:click={rewriteLastMessage}
								class="btn variant-ghost-surface rounded-container-token w-60 h-12"
							>
								<div class="h5">Rewrite Latest Response</div>
							</button>
							<button
								on:click={summarizeDocument}
								class="btn variant-ghost-surface rounded-container-token w-60 h-12"
							>
								<div class="h5">Summarize Text</div>
							</button>
							<button
								on:click={summarizeConversation}
								class="btn variant-ghost-surface rounded-container-token w-60 h-12"
							>
								<div class="h5">Summarize Conversation</div>
							</button>
						{/if}
					</div>
					<div class="flex flex-col mx-auto max-w-3xl 2xl:max-w-5xl">
						<div
							class="flex align-left absolute -translate-x-20 translate-y-[1px] rounded-container-token variant-ghost-surface justify-center items-center"
						>
							<!-- svelte-ignore empty-block -->
							{#await chatHasFiles(currentChat?.chatId) || uploadingFile then response}
								{#if response == true}
									<button
										class="btn m-0"
										use:popup={{ event: 'click', target: 'uploadedFiles', placement: 'top' }}
									>
										<Files />
									</button>
									<div data-popup="uploadedFiles" class="z-10">
										<div class="card w-72 p-1 shadow-xl flex flex-col">
											{#await showUploadedFiles() then files}
												{#each files as file}
													<div class="flex flex-row">
														<FileText class="pr-2" />
														{file}
													</div>
												{/each}
											{/await}
										</div>
									</div>
								{/if}
							{/await}
						</div>
						<div
							class={`input-group input-group-divider ${
								features?.fileUploading ?? false
									? 'grid-cols-[auto_1fr_auto]'
									: 'grid-cols-[1fr_auto]'
							} rounded-container-token overflow-y-auto`}
						>
							{#if (features?.fileUploading ?? false) === true}
								<input
									type="file"
									class="input hidden"
									id="documentUpload"
									bind:files={uploadedDocument}
									on:change={handleDocumentUpload}
								/>
								<button
									class="btn variant-icon"
									on:click={() => document.getElementById('documentUpload')?.click()}
								>
									<FileUp />
								</button>
							{/if}
							<textarea
								bind:value={currentMessage}
								bind:this={textArea}
								class="w-full max-h-[600px] bg-transparent border-0 ring-1 resize-none p-2 text-base leading-normal"
								name="prompt"
								id="prompt"
								placeholder="Write a message..."
								rows={1}
								on:keydown={onPromptKeydown}
								on:input={autoResize}
							/>
							<button
								class={isSendMesssageButtonActive ? 'variant-filled-tertiary' : 'input-group-shim'}
								on:click={() => addMessage()}
							>
								{#if receivingResonse}
									<button
										class="btn variant-icon m-0 p-0"
										on:click={() => (receivingResonse = false)}
									>
										<StopCircle />
									</button>
								{:else if currentChat == null || currentChat == undefined}
									<button class="btn variant-icon m-0 p-0">
										<SendHorizontal />
									</button>
								{:else}
									<button class="btn variant-icon m-0 p-0">
										<SendHorizontal />
									</button>
								{/if}
							</button>
						</div>
					</div>
					<div class="text-center">
						<p class="text-md text-gray-400">
							While AI strives for accuracy, it may occasionally make mistakes. Please double-check
							any facts provided.
						</p>
					</div>
				</section>
			</div>
		</div>
	</section>
</div>

<style>
	@font-face {
		font-family: 'DIN Alternate Bold';
		font-style: normal;
		font-weight: normal;
		src: local('/fonts/DIN Alternate Bold'), url('/fonts/DINAlternate-Bold.woff') format('woff');
	}

	h2 {
		font-family: 'DIN Alternate Bold';
	}
</style>
