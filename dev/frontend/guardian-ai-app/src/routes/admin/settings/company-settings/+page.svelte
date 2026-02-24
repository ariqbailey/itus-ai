<script lang="ts">
	import { ProgressRadial } from '@skeletonlabs/skeleton';
	import { currentUser } from '$lib/stores/users';
	import { pb } from '$lib/pocketbase';
	import CompanySettings from '$lib/components/settings/CompanySettings.svelte';

	async function getCompanyProfile(pb: any, companyId: string) {
		const company = await pb.collection('companies').getOne(companyId);

		console.log(company);
		return {
			...company,
			logo: pb.files.getUrl(company, company.logo, { thumb: '200x200' })
		};
	}
</script>

<div>
	{#await getCompanyProfile(pb, $currentUser?.expand?.member?.company)}
		<div class="flex items-center self-center mx-10">
			<div class="text-center">
				<ProgressRadial value={undefined} />
			</div>
		</div>
	{:then formData}
		<CompanySettings {formData} />
	{/await}
</div>
