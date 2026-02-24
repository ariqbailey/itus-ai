<script lang="ts">
	import { chatModalData } from '$lib/stores/modalData';
	import { pb } from '$lib/pocketbase';

	// Props
	/** Exposes parent props to this component. */
	// export let parent: any;

	let isActive: boolean;
	let isAdmin: boolean;

	// Stores
	import { ProgressRadial, getModalStore } from '@skeletonlabs/skeleton';
	import { getContentFromMessage, getFormattedTimestamp } from '$lib/utils';
	import ChatComponent from '$lib/components/ChatComponent.svelte';
	import { currentUser } from '$lib/stores/users';
	const modalStore = getModalStore();

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';

	// vars
	let elemChat: HTMLElement;
	let selectMessageId: number;
	let memberName = '';

	async function getNameFromMemberId(memberId: string): Promise<string> {
		if (!memberId) return '';
		const member = await pb.collection('members').getOne(memberId);
		return member.name;
	}

	// Data Getters
	async function getPreviousMessagesForChat(
		chatId: string,
		selectedChatId: string,
		flaggedChatIds: string[]
	): Promise<Message[]> {
		const messages = await pb.collection('messages').getFullList({
			filter: `chat = "${chatId}"`,
			sort: '+created'
		});

		memberName = await getNameFromMemberId(messages.length ? messages[0]?.member : null);

		let messageFeed: Message[] = [];
		let counter = 0;
		messages.forEach((msg) => {
			if (msg.id === selectedChatId) {
				selectMessageId = counter;
			}
			messageFeed.push(
				{
					color: (flaggedChatIds ?? []).includes(msg.id)
						? 'variant-soft-error'
						: 'variant-soft-primary',
					id: counter++,
					host: true,
					name: msg.member === $currentUser.member ? 'You' : memberName,
					timestamp: getFormattedTimestamp(msg.created),
					message: msg.messageContent,
					plainMessage: msg.messageContent
				},
				{
					id: counter++,
					host: false,
					name: 'ChatGPT',
					timestamp: getFormattedTimestamp(msg.created),
					message: getContentFromMessage(msg, true),
					color: 'variant-soft',
					plainMessage: getContentFromMessage(msg, false)
				}
			);
		});

		return messageFeed;
	}

	// Scroll to selected message
	$: {
		if (selectMessageId && elemChat) {
			const selectedMessage = elemChat.querySelector(`#message-${selectMessageId}`);
			if (selectedMessage) {
				selectedMessage.scrollIntoView();
			}
		}
	}
</script>

<!-- @component This example creates a simple form modal. -->

{#if $modalStore[0]}
	{#await getPreviousMessagesForChat($chatModalData.chatId, $chatModalData.selectedChatId, $chatModalData.flaggedChatIds)}
		<div class="flex items-center self-center mx-10">
			<div class="text-center">
				<ProgressRadial value={undefined} />
			</div>
		</div>
	{:then messageFeed}
		<div
			bind:this={elemChat}
			class="h-70screen w-2/3 p-4 overflow-y-auto space-y-4 shadow-xl bg-surface-100-800-token rounded-container-token"
		>
			<ChatComponent {messageFeed} userName={memberName} renderHtml={true} />
		</div>
	{/await}
{/if}
