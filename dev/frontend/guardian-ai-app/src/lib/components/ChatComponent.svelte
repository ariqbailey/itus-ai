<script lang="ts">
	import { base } from '$app/paths';
	import { pb } from '$lib/pocketbase';
	import { currentUser } from '$lib/stores/users';
	import { addSpacingToBulletedList, copyToClipboard, getFirstName } from '$lib/utils';
	import { DotLottieSvelte } from '@lottiefiles/dotlottie-svelte';
	import { Avatar } from '@skeletonlabs/skeleton';
	import { Copy } from 'lucide-svelte';
	import { onMount } from 'svelte';

	export let messageFeed: Message[] = [];
	export let userName: string | undefined;
	export let renderHtml = false;

	async function getLogoForCompany() {
		try {
			const whiteLabelChat =
				(await pb.collection('companyFeatureAccess').getFullList()).at(0)?.whiteLabelChat ?? false;
			if (whiteLabelChat ?? false) {
				const companyId = $currentUser?.expand?.member?.company;
				if (!companyId) {
					return `${base}/images/logoChat.png`;
				}

				const record = await pb.collection('companies').getOne(companyId);
				const file = pb.files.getUrl(record, record?.logo, { thumb: '100x100' });

				if (file) {
					return file;
				}
			}
		} catch {
			// Do nothing
		}

		return `${base}/images/logoChat.png`;
	}

	let imageSrc: string;
	let recommendedQuestions: string = '';
	onMount(async () => {
		imageSrc = await getLogoForCompany();
		const recommendedQuestionsResponse = await fetch(
			'/api/product/chat/recommended-questions'
		).then((res) => res.text());
		recommendedQuestions = addSpacingToBulletedList(recommendedQuestionsResponse);
	});

	function getIntroHeader() {
		let firstName = getFirstName(userName);
		return `How can I help${firstName == '' ? '?' : `, ${firstName}?`}`;
	}
</script>

{#if messageFeed.length === 0}
	<div class="h1 text-center p-8">
		{getIntroHeader()}
	</div>
	<div class="flex flex-col items-center space-y-4">
		{@html recommendedQuestions}
	</div>
{:else}
	{#each messageFeed as bubble}
		{#if bubble.host === false}
			<div class="grid grid-cols-[auto_1fr] gap-2 pb-6" id="message-{bubble.id}">
				<Avatar src={imageSrc} class="w-[3rem] mt-2" background="bg-surface" />
				{#if bubble.message === '' || bubble.message === undefined}
					<div class="flex justify-start w-[64px] h-[64px] pt-0 mt-0">
						<DotLottieSvelte
							src="https://lottie.host/79eea0ce-c1c8-482d-9d51-a0987125602a/DQf6el984M.lottie"
							loop
							autoplay
						/>
					</div>
				{/if}
				<div class="rounded-tl-none space-y-2 text-token">
					<header class="flex justify-between items-center">
						<div class="" />
					</header>
					<!-- Extra protection against XSS for admins -->
					{#if renderHtml}
						{@html bubble.message}
					{:else}
						<p>{bubble.message}</p>
					{/if}

					{#if messageFeed.length > 1}
						<div class="flex items-center">
							<button on:click={() => copyToClipboard(bubble.message, bubble.plainMessage)}>
								<Copy class="w-5" />
							</button>
						</div>
					{/if}
				</div>
			</div>
		{:else}
			<div class="grid grid-cols-[1fr_auto] gap-2 pb-6" id="message-{bubble.id}">
				<div />
				<div>
					<div class="card p-4 space-y-2 {bubble.color} text-token">
						<header class="flex justify-between items-center" />
						{#if renderHtml}
							{@html bubble.message}
						{:else}
							<p>{bubble.message}</p>
						{/if}
					</div>
					<div class="flex justify-end pt-1">
						<button class="" on:click={() => copyToClipboard(bubble.message, bubble.plainMessage)}>
							<Copy class="w-5" />
						</button>
					</div>
				</div>
			</div>
		{/if}
	{/each}
{/if}
