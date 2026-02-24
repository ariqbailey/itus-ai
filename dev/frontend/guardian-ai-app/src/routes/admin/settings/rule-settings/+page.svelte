<script lang="ts">
	import { ProgressRadial } from '@skeletonlabs/skeleton';
	import { currentUser } from '$lib/stores/users';
	import { getCompanySettings } from '$lib/settings';
	import { pb } from '$lib/pocketbase';
	import RuleSettings from '$lib/components/settings/RuleSettings.svelte';
</script>

<div>
	{#await getCompanySettings(pb, $currentUser?.expand?.member?.company)}
		<div class="flex items-center self-center mx-10">
			<div class="text-center">
				<ProgressRadial value={undefined} />
			</div>
		</div>
	{:then formData}
		<RuleSettings {formData} />
	{/await}
</div>
