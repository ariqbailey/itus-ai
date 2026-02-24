<script lang="ts">
	import '../../../../app.postcss';

	// Floating UI for Popups
	import { AppBar, AppShell, storePopup } from '@skeletonlabs/skeleton';
	import { base } from '$app/paths';
</script>

<!-- svelte-ignore empty-block -->
<AppShell regionPage="relative" slotPageHeader="sticky top-0 z-10">
	<svelte:fragment slot="header">
		<AppBar>
			<svelte:fragment slot="lead">
				<a href="/" class="flex items-center">
					<img src="{base}/images/icon.png" alt="" class="h-12 pr-2" />
					<img src="{base}/images/name.png" alt="" class="h-10" />
				</a>
			</svelte:fragment>
		</AppBar>
	</svelte:fragment>

	<div class="container py-5 mx-auto">
		<slot />
	</div>
</AppShell>
