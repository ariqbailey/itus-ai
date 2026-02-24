<script lang="ts">
	import { onMount } from 'svelte';
	import { currentUser } from '$lib/stores/users';
	import ChatModal from '$lib/modals/ChatModal.svelte';
	import {
		getModalStore,
		getToastStore,
		type ModalComponent,
		type ModalSettings
	} from '@skeletonlabs/skeleton';
	import { chatModalData } from '$lib/stores/modalData';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { pb } from '$lib/pocketbase';

	const modalStore = getModalStore();
	const toastStore = getToastStore();

	function chatModal(): void {
		const c: ModalComponent = { ref: ChatModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Chat',
			response: (response) => {
				chatModal();
			}
		};
		modalStore.trigger(modal);
	}

	async function getCompanyFromChat(): Promise<string> {
		try {
			const response = await pb.collection('chats').getOne($page.params.uuid, { requestKey: null });
			return response?.company;
		} catch (error) {
			// let it fall through
		}
		return '';
	}

	// On mount
	onMount(async () => {
		if ($currentUser === null) {
			const fromUrl = window.location.pathname;
			goto(`/login?redirectTo=${fromUrl}`);
			return;
		}

		if ($currentUser?.expand?.member?.company !== (await getCompanyFromChat())) {
			toastStore.trigger({
				message: 'You do not have access to this chat.',
				background: 'variant-filled-error'
			});
			goto(`/app/chat`);
			return;
		}

		$chatModalData = {
			chatId: $page.params.uuid,
			selectedChatId: '',
			flaggedChatIds: []
		};
		chatModal();
	});
</script>
