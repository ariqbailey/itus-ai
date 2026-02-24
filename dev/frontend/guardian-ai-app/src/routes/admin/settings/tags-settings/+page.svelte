<script lang="ts">
	import { ProgressRadial } from '@skeletonlabs/skeleton';
	import { currentUser } from '$lib/stores/users';
	import { getCompanyTags } from '$lib/settings';
	import { pb } from '$lib/pocketbase';
	import TagsSettings from '$lib/components/settings/TagsSettings.svelte';
</script>

<div>
	{#await getCompanyTags(pb, $currentUser?.expand?.member?.company)}
		<div class="flex items-center self-center mx-10">
			<div class="text-center">
				<ProgressRadial value={undefined} />
			</div>
		</div>
	{:then formData}
		<TagsSettings {formData} />
	{/await}
</div>
