<script lang="ts">
	import ChatModal from '$lib/modals/ChatModal.svelte';
	import { pb } from '$lib/pocketbase';
	import { chatModalData } from '$lib/stores/modalData';
	import { arrayToString, getFormattedTimestamp } from '$lib/utils';
	import {
		Paginator,
		Table,
		getToastStore,
		type PaginationSettings,
		type ModalComponent,
		type ModalSettings,
		getModalStore
	} from '@skeletonlabs/skeleton';
	import debounce from 'lodash.debounce';
	import { onMount } from 'svelte';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	onMount(() => {
		getFlaggedConversationsData(
			flaggedConversationsPage,
			flaggedConversationsLimit,
			flaggedConversationsFilter
		);
	});

	let flaggedConversationsDataDebounced = debounce(
		(page, limit, filter) => getFlaggedConversationsData(page, limit, filter),
		300
	);
	$: flaggedConversationsDataDebounced(
		flaggedConversationsPage,
		flaggedConversationsLimit,
		flaggedConversationsFilter
	);

	// Utility Functions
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

	// Chat Modal
	async function openChatModal(meta: any) {
		$chatModalData = {
			chatId: meta.detail[5],
			selectedChatId: meta.detail[4],
			flaggedChatIds: [meta.detail[4]]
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

	// Flagged Conversations Table
	let flaggedConversationsData: [any, any, any, any][] = [];
	let flaggedConversationsDataWithID: [any, any, any, any, any, any][] = [];
	let flaggedConversationsPage = 0;
	let flaggedConversationsLimit = 5;
	let flaggedConversationsFilter = '';

	let flaggedConversationsPaginationSettings = {
		page: flaggedConversationsPage,
		limit: flaggedConversationsLimit,
		size: flaggedConversationsLimit,
		amounts: [5, 10, 25, 50, 100]
	} satisfies PaginationSettings;

	function onFlaggedConversationsPageChange(e: CustomEvent): void {
		flaggedConversationsPage = e.detail;
	}

	function onFlaggedConversationsAmountChange(e: CustomEvent): void {
		flaggedConversationsLimit = e.detail;
		``;

		// reset page to 0 when changing amount
		flaggedConversationsPage = 0;
		flaggedConversationsPaginationSettings.page = 0;
	}

	// Data for flagged conversations table
	async function getFlaggedConversationsData(page: number, limit: number, filter: string) {
		try {
			const constructedFilter = `flag.name ~ "${filter}" || member.name ~ "${filter}" || keywords ?~ "${filter}"`;
			const response = await pb.collection('flaggedMessages').getList(page + 1, limit, {
				sort: '-created',
				filter: constructedFilter,
				requestKey: null
			});

			let tempFlaggedConversationsData: [any, any, any, any][] = [];
			let tempFlaggedConversationsDataWithID: [any, any, any, any, any, any][] = [];

			flaggedConversationsPaginationSettings.size = response.totalItems;

			for (let entry of response.items) {
				const name = await getNameForUser(entry.member);
				const flag = await getFlagById(entry.flag);
				const flagName = flag?.name ?? 'Error retrieving flag name';
				tempFlaggedConversationsData.push([
					flagName,
					name,
					arrayToString(entry.keywords as string[]),
					String(getFormattedTimestamp(entry.created))
				]);
				tempFlaggedConversationsDataWithID.push([
					flagName,
					entry.member,
					arrayToString(entry.keywords as string[]),
					entry.created,
					entry.message,
					entry.chat
				]);
			}

			flaggedConversationsData = tempFlaggedConversationsData;
			flaggedConversationsDataWithID = tempFlaggedConversationsDataWithID;
		} catch (error) {
			// make a toast
			toastStore.trigger({
				message: 'Error retrieving flagged conversations.',
				background: 'variant-filled-error'
			});
		}
	}

	async function getFlagById(id: string): Promise<Flag | null> {
		const response = await pb.collection('flags').getFullList({ requestKey: null });
		const flag = response.filter((flag) => flag.id === id)[0] || null;

		if (flag) {
			return {
				name: flag.name,
				errorMessage: flag.errorMessage,
				id: flag.id
			};
		}

		return null;
	}
</script>

<div class="p-8">
	<div class="card p-4 shadow-2xl">
		<h3 class="h3 pb-2">
			<div class="flex justify-between">
				<div class="text-left">Flagged Conversations</div>
				<div class="text-right">
					<input
						class="input"
						type="text"
						placeholder="Search"
						bind:value={flaggedConversationsFilter}
					/>
				</div>
			</div>
		</h3>
		<hr class="p-2" />
		<Table
			class="pb-4"
			source={{
				head: ['Rule Name', 'User', 'Keywords Detected', 'Timestamp'],
				body: flaggedConversationsData,
				meta: flaggedConversationsDataWithID
			}}
			on:selected={openChatModal}
			interactive={true}
		/>
		<Paginator
			bind:settings={flaggedConversationsPaginationSettings}
			on:page={onFlaggedConversationsPageChange}
			on:amount={onFlaggedConversationsAmountChange}
			showFirstLastButtons={false}
			showPreviousNextButtons={true}
		/>
	</div>
</div>
