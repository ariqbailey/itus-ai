<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { AppShell, ListBox, ListBoxItem } from '@skeletonlabs/skeleton';
	import { onMount } from 'svelte';

	let navUrl = 'user-profile';
	onMount(() => {
		navUrl = $page.url.pathname.split('/').pop() ?? 'user-profile';
	});
</script>

<AppShell>
	<svelte:fragment slot="sidebarLeft">
		<div class="align-center flex justify-center py-8 pl-8 pr-4">
			<div class="card square shadow-2xl">
				<ListBox>
					<ListBoxItem
						rounded="rounded-tl-container-token rounded-tr-container-token"
						padding="p-2"
						bind:group={navUrl}
						on:click={() => goto('/app/settings/user-profile')}
						name="medium"
						value="user-profile">User Profile</ListBoxItem
					>
					<ListBoxItem
						rounded="rounded-bl-container-token rounded-br-container-token"
						padding="p-2"
						bind:group={navUrl}
						on:click={() => goto('/app/settings/data-feeds')}
						name="medium"
						value="data-feeds">Data Feeds</ListBoxItem
					>
				</ListBox>
			</div>
		</div>
	</svelte:fragment>
	<div class="pr-8">
		<slot />
	</div>
</AppShell>
