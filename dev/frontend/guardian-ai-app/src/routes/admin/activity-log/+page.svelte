<script lang="ts">
	import { chatModalData } from '$lib/stores/modalData';
	import {
		Paginator,
		Table,
		getModalStore,
		getToastStore,
		type PaginationSettings,
		type ModalComponent,
		type ModalSettings,
		popup,
		type PopupSettings,
		ListBox,
		ListBoxItem
	} from '@skeletonlabs/skeleton';
	import ChatModal from '$lib/modals/ChatModal.svelte';
	import { pb } from '$lib/pocketbase';
	import { onMount } from 'svelte';
	import debounce from 'lodash.debounce';
	import { buildTagsFilter, getFormattedTimestamp, truncateMessage } from '$lib/utils';
	import { ChevronDown } from 'lucide-svelte';
	import { currentUser } from '$lib/stores/users';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	// Data utilities functions
	async function getNameForUser(id: string) {
		try {
			const response = await pb.collection('members').getOne(id, { requestKey: null });
			return response.name;
		} catch (error) {
			// make a toast
			toastStore.trigger({
				message: 'Error retrieving user name.',
				background: 'variant-filled-error'
			});
		}
	}

	async function getChatsForUser(
		page: number,
		limit: number,
		filter: string,
		selectedTag: string | undefined
	): Promise<void> {
		filter = filter ?? '';
		const chats = await pb.collection('chats').getList(page + 1, limit, {
			filter: `(name ~ "${filter}" || name ~ "${filter}" || member.name ~ "${filter}" || latestMessage.messageContent ~ "${filter}" || member.tags.name ~ "${filter}") && shareClone = false && latestMessage != "" ${buildTagsFilter(
				[tagNameToId.get(selectedTag ?? '') ?? '']
			)}`,
			expand: 'latestMessage, member',
			sort: '-updated'
		});

		chatLogPaginationSettings.size = chats.totalItems;

		let chatLogDataWithIDTemp: [any, any, any, any, any, any, any][] = [];
		let chatLogDataTemp: [any, any, any, any, any][] = [];

		for (let chat of chats.items) {
			let memberName = await getNameForUser(chat.member);
			chatLogDataWithIDTemp.push([
				memberName,
				chat.name,
				chat.expand?.latestMessage?.messageContent,
				chat.expand?.latestMessage?.created,
				'',
				chat.id,
				chat.latestMessage
			]);
			chatLogDataTemp.push([
				memberName,
				chat.name,
				truncateMessage(chat.expand?.latestMessage?.messageContent, 60),
				chat.expand?.latestMessage?.created !== undefined
					? getFormattedTimestamp(chat.expand?.latestMessage?.created)
					: '-',
				''
			]);
		}

		chatLogData = chatLogDataTemp;
		chatLogDataWithID = chatLogDataWithIDTemp;

		// get the flag count for each chat
		for (let i = 0; i < chatLogDataWithIDTemp.length; i++) {
			let flagsCount = await getFlagsCountForChat(chatLogDataWithIDTemp[i][5]);
			chatLogDataTemp[i][4] = String(flagsCount);
			chatLogDataWithIDTemp[i][4] = String(flagsCount);
		}

		chatLogData = chatLogDataTemp;
		chatLogDataWithID = chatLogDataWithIDTemp;
	}

	async function getFlagsForChat(chatId: string) {
		const flags = await pb.collection('flaggedMessages').getFullList({
			filter: `chat.id = "${chatId}"`,
			sort: '-created'
		});

		return flags;
	}

	async function getFlagsCountForChat(chatId: string) {
		const flags = await getFlagsForChat(chatId);
		return flags.length;
	}

	async function getFlaggedMessagesForChat(chatId: string) {
		const flags = await getFlagsForChat(chatId);
		let flaggedMessages: string[] = [];
		for (let flag of flags) {
			flaggedMessages.push(flag.message);
		}
		return flaggedMessages;
	}

	const debouncedGetChatsForUser = debounce(
		(chatLogPage, chatLogLimit, chatLogFilter, selectedTag) => {
			getChatsForUser(chatLogPage, chatLogLimit, chatLogFilter, selectedTag);
		},
		300
	);

	// Chat Log Table
	let chatLogPage = 0;
	let chatLogLimit = 5;
	let chatLogFilter = '';

	let chatLogPaginationSettings = {
		page: chatLogPage,
		limit: chatLogLimit,
		size: chatLogLimit,
		amounts: [5, 10, 25, 50, 100]
	} satisfies PaginationSettings;

	let chatLogData = [['Loading', 'Loading', 'Loading', 'Loading', 'Loading']];
	let chatLogDataWithID: [any, any, any, any, any, any, any][] = [];

	function onChatLogPageChange(e: CustomEvent): void {
		chatLogPage = e.detail;
	}

	function onChatLogAmountChange(e: CustomEvent): void {
		chatLogLimit = e.detail;

		// reset page to 0 when changing amount
		chatLogPage = 0;
		chatLogPaginationSettings.page = 0;
	}

	// Modal
	async function openChatModal(meta: any) {
		var flags = await getFlaggedMessagesForChat(meta.detail[5]);
		$chatModalData = {
			chatId: meta.detail[5],
			selectedChatId: meta.detail[6],
			flaggedChatIds: flags
		};
		chatModal();
	}

	function chatModal(): void {
		const c: ModalComponent = { ref: ChatModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Chat'
		};
		modalStore.trigger(modal);
	}

	$: debouncedGetChatsForUser(chatLogPage, chatLogLimit, chatLogFilter, selectedTag);

	// Tags selection
	let tags: string[] = [];
	let tagNameToId: Map<string, string> = new Map();
	let selectedTag: string | undefined;
	const tagsPopup: PopupSettings = {
		event: 'click',
		target: 'tagsPopup',
		placement: 'bottom',
		closeQuery: '.listbox-item'
	};

	async function getTagsForCompany() {
		console.log($currentUser);
		const tags = await pb.collection('tags').getList(1, 100, {
			filter: `company = "${$currentUser?.expand?.member?.company}"`
		});

		return tags.items.map((tag: any) => {
			tagNameToId.set(tag.name, tag.id);
			return tag.name;
		});
	}

	// On mount
	onMount(async () => {
		getChatsForUser(chatLogPage, chatLogLimit, chatLogFilter, selectedTag);
		tags = await getTagsForCompany();
	});
</script>

<div class="p-8">
	<div class="card p-4 shadow-2xl">
		<h3 class="h3 pb-2">
			<div class="flex justify-between">
				<div class="text-left">Activity Log</div>
				<div class="text-right">
					<div class="flex justify-between">
						{#if selectedTag}
							<button class="btn variant-ghost mr-4" on:click={() => (selectedTag = undefined)}>
								Clear Tag
							</button>
						{/if}
						<button class="btn variant-ghost w-48 justify-between mr-4" use:popup={tagsPopup}>
							<span class="">{selectedTag ?? 'Tags'}</span>
							<span><ChevronDown /></span>
						</button>
						<div class="card w-48 shadow-xl py-2" data-popup="tagsPopup">
							<ListBox rounded="rounded-none">
								{#each tags as tag}
									<ListBoxItem bind:group={selectedTag} name="medium" value={tag}>{tag}</ListBoxItem
									>
								{/each}
							</ListBox>
							<!-- <div class="arrow bg-surface-100-800-token" /> -->
						</div>
						<input class="input" type="text" placeholder="Search" bind:value={chatLogFilter} />
					</div>
				</div>
			</div>
		</h3>
		<hr class="p-2" />
		<Table
			class="pb-4"
			source={{
				head: ['User', 'Chat Name', 'Latest Message', 'Updated', 'Flags'],
				body: chatLogData,
				meta: chatLogDataWithID
			}}
			on:selected={openChatModal}
			interactive={true}
		/>
		<Paginator
			bind:settings={chatLogPaginationSettings}
			on:page={onChatLogPageChange}
			on:amount={onChatLogAmountChange}
			showFirstLastButtons={false}
			showPreviousNextButtons={true}
		/>
	</div>
</div>
