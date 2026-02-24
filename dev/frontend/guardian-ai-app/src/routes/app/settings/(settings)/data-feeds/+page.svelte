<script lang="ts">
	import { goto } from '$app/navigation';
	import { pb } from '$lib/pocketbase';
	import { getModalStore, getToastStore, ModalSettings } from '@skeletonlabs/skeleton';
	import { Copy } from 'lucide-svelte';
	import { onMount } from 'svelte';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	async function createMicrosoftEmailFeeds(authCode: string) {
		const response = await fetch('/api/external/msal/create-email-feeds', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ authCode })
		});

		if (response.ok) {
			reloadFeeds = !reloadFeeds;
			toastStore.trigger({
				message: 'Email feeds created successfully',
				background: 'variant-filled-success'
			});
		} else {
			toastStore.trigger({
				message: 'Failed to create email feeds',
				background: 'variant-filled-error'
			});
		}
	}

	let authWindow: Window | null | undefined;
	async function getAuthCodeUrl() {
		const response = await fetch('/api/external/msal/get-auth-code-url', {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json'
			}
		});

		const data = await response.json();

		localStorage.setItem('pbAuth', pb.authStore.exportToCookie());

		window.location.href = data.url;
	}

	function getAuthorizationCode(): string | null {
		const params = new URLSearchParams(window.location.search);
		return params.get('code');
	}

	async function getFeeds(reloadFeeds: boolean): Promise<any> {
		let feeds = [
			{
				name: 'Microsoft Email',
				type: 'microsoftEmail',
				enabled: false
			}
		];

		const feedsInDb = await pb.collection('feeds').getFullList();

		feeds = feeds.map((feed) => {
			const feedInDb = feedsInDb.find((f) => f.type === feed.type);
			if (feedInDb) {
				feed.enabled = true;
			}
			return feed;
		});

		return feeds;
	}

	function toggleFeed(type: string, enabled: boolean): any {
		switch (type) {
			case 'microsoftEmail':
				if (enabled) {
					deleteMicrosoftEmailFeedModal();
				} else {
					getAuthCodeUrl();
				}
				break;
			default:
				break;
		}
	}

	// Help modals
	// async function helpModal(type: string) {
	//     console.log('Help Modal');
	//     switch (type) {
	//         case 'microsoftEmail':
	//             await microsoftEmailHelpModal();
	//             break;
	//         default:
	//             break;
	//     }
	// }

	// Delete Modals
	async function deleteMicrosoftEmailFeedModal() {
		const modal: ModalSettings = {
			type: 'confirm',
			// Data
			title: 'Delete Microsoft Email Feed',
			body: 'Are you sure you wish to proceed? If you disable this feed, all historical email data will be deleted.',
			// TRUE if confirm pressed, FALSE if cancel pressed
			response: (r: boolean) => {
				if (r) {
					deleteMicrosoftEmailFeed();
				}
			}
		};

		modalStore.trigger(modal);
	}

	async function deleteMicrosoftEmailFeed() {
		const response = await fetch('/app/settings/data-feeds', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ feedType: 'microsoftEmail', operation: 'disable' })
		});

		if (response.ok) {
			reloadFeeds = !reloadFeeds;
			toastStore.trigger({
				message: 'Microsoft Email feed disabled',
				background: 'variant-filled-success'
			});
		} else {
			toastStore.trigger({
				message: 'Failed to disable Microsoft Email feed',
				background: 'variant-filled-error'
			});
		}

		goto('/app/settings/data-feeds');
	}

	onMount(async () => {
		const authorizationCode = getAuthorizationCode();
		if (authorizationCode) {
			// Restore the auth state from cookie
			pb.authStore.loadFromCookie(localStorage.getItem('pbAuth') ?? '');

			// Clear the saved state from local storage
			localStorage.removeItem('pbAuth');

			// Now create the email feeds
			await createMicrosoftEmailFeeds(authorizationCode);
		}
	});

	let reloadFeeds = false;

	function copyAndRedirect(text: string) {
		navigator.clipboard
			.writeText(text)
			.then(() => {
				toastStore.trigger({
					message: 'Text copied to clipboard',
					background: 'variant-filled-success'
				});
				goto('/app/chat');
			})
			.catch((err) => {
				console.error('Failed to copy text: ', err);
			});
	}
</script>

<div class="flex flex-col h-full">
	<div class="flex flex-col card max-w-7xl p-4 m-8 mx-auto max-h-max w-screen shadow-2xl">
		<h3 class="h3 pb-4">Data Feeds</h3>
		<hr />
		<div class="h4 py-2"><i>Connect to feeds to access external content in Itus.</i></div>

		<div class="grid grid-cols-2 gap-4 pt-4">
			<!-- svelte-ignore empty-block -->
			{#await getFeeds(reloadFeeds) then feeds}
				{#each feeds as feed, index}
					<div
						class="flex justify-between items-center p-4 bg-surface-200-700-token rounded shadow"
					>
						<span>{feed.name}</span>
						<div class="flex items-center space-x-2">
							<!-- <button class="btn variant-icon" on:click={() => helpModal(feed.type)}>
                            <HelpCircle />
                        </button> -->
							<button
								class="btn {feed.enabled ? 'variant-filled-error' : 'variant-filled-primary'}"
								on:click={() => toggleFeed(feed.type, feed.enabled)}
							>
								{feed.enabled ? 'Delete' : 'Activate'}
							</button>
						</div>
					</div>
				{/each}
			{/await}
		</div>
	</div>

	<div
		class="flex flex-col card max-w-7xl p-4 mb-12 overflow-auto mx-auto w-screen shadow-2xl h-full"
	>
		<h3 class="h3 font-bold mb-4">How to Use The Microsoft Email Feed</h3>
		<h4 class="h4 font-bold mb-4">Summarizing Conversations and Threads:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“Can you summarize my conversation with [Client Name]? I’m looking for the main points
					they mentioned in their email to me.”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Can you summarize my conversation with [Client Name]? I’m looking for the main points they mentioned in their email to me.'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“What are the key agreements we made in the email thread about the marketing strategy
					with [Colleague Name]?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'What are the key agreements we made in the email thread about the marketing strategy with [Colleague Name]?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Locating Specific Information by Keyword or Topic:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“Can you find the email where someone mentioned the term ‘annual report’ and tell me what
					it said?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Can you find the email where someone mentioned the term ‘annual report’ and tell me what it said?'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“Do we have any emails that include the phrase ‘client testimonial’? If so, what was
					discussed there?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Do we have any emails that include the phrase ‘client testimonial’? If so, what was discussed there?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Finding Attachments or Links:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“Please find any email where [Name] sent me an attachment related to the new product
					specs and summarize what’s inside.”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Please find any email where [Name] sent me an attachment related to the new product specs and summarize what’s inside.'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“Is there an email that includes the onboarding guide link? If yes, can you provide that
					link and a brief description?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Is there an email that includes the onboarding guide link? If yes, can you provide that link and a brief description?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Extracting Task Lists or Action Items:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“From the email chain with [Team Member], can you list all the tasks they asked me to
					handle?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'From the email chain with [Team Member], can you list all the tasks they asked me to handle?'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“In the discussion about the product launch, what action items did [Manager Name] assign
					to me?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'In the discussion about the product launch, what action items did [Manager Name] assign to me?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Drafting Responses Based on Previous Content:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“I need to write a response to [Client Name] following up on their inquiry. Can you check
					our previous exchanges with them and draft a reply that addresses their concerns?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'I need to write a response to [Client Name] following up on their inquiry. Can you check our previous exchanges with them and draft a reply that addresses their concerns?'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“Can you draft a thank-you note to [Colleague] referencing the advice they gave me in
					their last email?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'Can you draft a thank-you note to [Colleague] referencing the advice they gave me in their last email?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Comparing Versions of Documents or Emails:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“We discussed the project proposal multiple times. Can you compare the different versions
					of the proposal mentioned in the emails and outline the changes?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'We discussed the project proposal multiple times. Can you compare the different versions of the proposal mentioned in the emails and outline the changes?'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“I received several emails about the ‘customer satisfaction survey.’ Can you summarize
					how the content evolved and what the final consensus was?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'I received several emails about the ‘customer satisfaction survey.’ Can you summarize how the content evolved and what the final consensus was?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<h4 class="h4 font-bold mb-4">Identifying Who Said What:</h4>
		<ul class="list-disc list-inside mb-8">
			<li class="flex justify-between items-center">
				<span
					>“In the conversation involving [Name1], [Name2], and me, can you clarify who suggested
					the product discount idea?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'In the conversation involving [Name1], [Name2], and me, can you clarify who suggested the product discount idea?'
						)}
				>
					<Copy />
				</button>
			</li>
			<li class="flex justify-between items-center">
				<span
					>“In the email chain with multiple people, who was the one that proposed the new
					onboarding strategy?”</span
				>
				<button
					class="btn variant-icon"
					on:click={() =>
						copyAndRedirect(
							'In the email chain with multiple people, who was the one that proposed the new onboarding strategy?'
						)}
				>
					<Copy />
				</button>
			</li>
		</ul>

		<!-- <br><br><br> -->
	</div>
</div>
