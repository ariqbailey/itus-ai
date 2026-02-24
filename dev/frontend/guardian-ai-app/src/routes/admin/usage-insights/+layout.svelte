<script>
	import { page } from '$app/stores';

	import {
		AppRail,
		AppRailAnchor,
		AppRailTile,
		AppShell,
		ListBox,
		ListBoxItem
	} from '@skeletonlabs/skeleton';
	import { DollarSign, Users } from 'lucide-svelte';
	let currentTile = 0;
	let navUrl = 'ai-settings';
</script>

<AppShell>
	<!-- <svelte:fragment slot="sidebarLeft">
		<AppRail>
			<AppRailAnchor href="/admin/usage-insights/users" title="Account" selected={$page.url.pathname.startsWith('/admin/usage-insights/users')}>
				<svelte:fragment slot="lead">
					<Users />
				</svelte:fragment>
				<span>Users</span>
			</AppRailAnchor>
			<AppRailAnchor href="/admin/usage-insights/costs" title="Account" selected={$page.url.pathname.startsWith('/admin/usage-insights/costs')}>
				<svelte:fragment slot="lead">
					<DollarSign />
				</svelte:fragment>
				<span>Costs</span>
			</AppRailAnchor>
		</AppRail>
	</svelte:fragment> -->
	<div class="h-87screen">
		<slot />
	</div>
</AppShell>
