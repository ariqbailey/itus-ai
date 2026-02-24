<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { AppShell, ListBox, ListBoxItem } from '@skeletonlabs/skeleton';
	let navUrl = 'ai-settings';

	$: {
		if (
			!import.meta.env.SSR &&
			$page.url.pathname !== `/admin/settings/${navUrl}` &&
			['ai-settings', 'company-settings', 'tags-settings', 'rule-settings'].includes(navUrl ?? '')
		) {
			goto(`/admin/settings/${navUrl}`);
		}
	}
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
						name="medium"
						value="ai-settings">AI Model Selection</ListBoxItem
					>
					<ListBoxItem
						rounded=""
						padding="p-2"
						bind:group={navUrl}
						name="medium"
						value="company-settings">Company Profile</ListBoxItem
					>
					<ListBoxItem
						rounded=""
						padding="p-2"
						bind:group={navUrl}
						name="medium"
						value="tags-settings">Tags Settings</ListBoxItem
					>
					<ListBoxItem
						rounded="rounded-bl-container-token rounded-br-container-token"
						padding="p-2"
						bind:group={navUrl}
						name="medium"
						value="rule-settings">Rule Detection</ListBoxItem
					>
				</ListBox>
			</div>
		</div>
	</svelte:fragment>
	<div class="pr-8">
		<slot />
	</div>
</AppShell>
