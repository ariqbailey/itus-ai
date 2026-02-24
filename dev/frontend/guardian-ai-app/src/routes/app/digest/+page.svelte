<script lang="ts">
	import { goto } from '$app/navigation';
	import { pb } from '$lib/pocketbase';
	import { convertMarkdownToHtml, isNullOrEmpty } from '$lib/utils';
	import { getToastStore } from '@skeletonlabs/skeleton';
	import { RotateCw } from 'lucide-svelte';
	import { onMount } from 'svelte';

	const toastStore = getToastStore();

	let actionItems: string;
	let summary: string;

	onMount(async () => {
		const feeds = await pb.collection('feeds').getFullList();

		if (!feeds || feeds.length === 0) {
			toastStore.trigger({
				message: 'Please enable a feed to receive daily digests.',
				background: 'variant-filled-error'
			});

			goto('/app/settings/data-feeds');
		} else {
			await refreshDigest();
		}
	});

	async function refreshDigest(forceRefresh: boolean = false) {
		const startTime = new Date().getTime();

		const digestData = await fetch('/app/digest/', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ action: forceRefresh ? 'forceRefresh' : 'pageLoad' })
		});
		if (!digestData.ok) {
			toastStore.trigger({
				message: 'Failed to fetch daily digest data.',
				background: 'variant-filled-error'
			});
		}

		const digestDataJson = await digestData.json();
		summary = digestDataJson.summaryMarkdown;
		actionItems = digestDataJson.actionItemsMarkdown;

		const endTime = new Date().getTime();
		console.log(`Digest data fetched in ${endTime - startTime}ms`);
	}
</script>

<div class="flex flex-col h-screen">
	{#if isNullOrEmpty(summary)}
		<div class="card max-w-7xl w-screen p-4 mt-8 mx-auto">
			<div class="h3 font-bold mb-4">Daily Summary</div>
			<hr class="mb-4" />
			<div class="pt-4 space-y-4">
				<div class="placeholder animate-pulse" />
				<div class="grid grid-cols-3 gap-8">
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
				</div>
			</div>
		</div>
	{:else}
		<div class="flex flex-col card max-w-7xl p-4 mt-8 overflow-auto mx-auto w-screen shadow-2xl">
			<div class="h3 font-bold mb-4">Daily Summary</div>
			<hr class="mb-4" />
			<i class="mr-4">
				{@html convertMarkdownToHtml(summary)}
			</i>
		</div>
	{/if}

	{#if isNullOrEmpty(actionItems)}
		<div class="card max-w-7xl w-screen p-4 mt-8 mx-auto">
			<div class="h3 font-bold mb-4">Action Items</div>
			<hr class="mb-4" />
			<div class="pt-4 space-y-4">
				<div class="placeholder animate-pulse" />
				<div class="grid grid-cols-3 gap-8">
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
				</div>
				<div class="grid grid-cols-4 gap-4">
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
				</div>
				<div class="grid grid-cols-2 gap-2">
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
				</div>
				<div class="grid grid-cols-3 gap-8">
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
					<div class="placeholder animate-pulse" />
				</div>
			</div>
		</div>
	{:else}
		<div class="flex flex-col card max-w-7xl p-4 m-8 overflow-auto mx-auto w-screen shadow-2xl">
			<div class="flex">
				<div class="h3 font-bold mb-4">Action Items</div>
				<div class="flex-grow" />
				<button
					class="btn variant-icon mary mb-4 p-0"
					on:click={() => {
						summary = '';
						actionItems = '';
						refreshDigest(true);
					}}
				>
					<RotateCw />
				</button>
			</div>
			<hr class="mb-4" />

			<div class="mr-4 space-y-4">
				{@html convertMarkdownToHtml(actionItems)}
			</div>
		</div>
	{/if}
</div>
