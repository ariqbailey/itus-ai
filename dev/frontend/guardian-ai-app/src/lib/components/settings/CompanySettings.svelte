<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { FileDropzone, getToastStore } from '@skeletonlabs/skeleton';
	import { FileImage } from 'lucide-svelte';
	import { onMount } from 'svelte';

	const toastStore = getToastStore();

	export let formData: any = {};

	let logo: FileList;
	let fileUrl: string;

	onMount(() => {
		fileUrl = formData.logo;
	});

	const fileHandler = (event: any) => {
		logo = event.target.files;

		if (logo[0].size > 5000000) {
			toastStore.trigger({
				message: 'File size exceeds 5MB. Please upload a smaller file.',
				background: 'variant-filled-error'
			});
			return;
		}

		fileUrl = URL.createObjectURL(logo[0]);
	};

	async function submit() {
		const data = new FormData();
		data.append('website', formData.website);
		data.append('coreServices', formData.coreServices);
		data.append('operationalChallenges', formData.operationalChallenges);
		data.append('aiIntegrationGoals', formData.aiIntegrationGoals);
		if (logo) {
			data.append('logo', logo ? logo[0] : '');
		}

		const response = await fetch('/admin/settings/company-settings', {
			method: 'POST',
			body: data
		});

		if (response.type === 'error') {
			toastStore.trigger({
				message: 'Something went wrong. If this error persists, please contact support.',
				background: 'variant-filled-error'
			});
		} else {
			toastStore.trigger({
				message: 'Settings saved.',
				background: 'variant-filled-success'
			});
		}
	}
</script>

<div class="card p-4 mt-8 shadow-2xl">
	<h2 class="h3 pb-4">Company Profile</h2>
	<hr />
	<label class="label pt-2">
		<span>Business Website</span>
		<input
			class="input rounded-container-token"
			name="website"
			type="url"
			placeholder="www.example.com"
			bind:value={formData.website}
		/>
	</label>
	<label class="label pt-2">
		<span>Core Services and Audience</span>
		<textarea
			bind:value={formData.coreServices}
			name="coreServices"
			id="coreServices"
			class="textarea"
			rows="4"
			placeholder="Can you briefly describe the main services or products you offer and your target audience?"
		/>
	</label>
	<label class="label pt-2">
		<span>Operational Challenges</span>
		<textarea
			bind:value={formData.operationalChallenges}
			name="operationalChallenges"
			id="operationalChallenges"
			class="textarea"
			rows="4"
			placeholder="What are the primary challenges you face in your day-to-day operations?"
		/>
	</label>
	<label class="label pt-2">
		<span>AI Integration Goals</span>
		<textarea
			bind:value={formData.aiIntegrationGoals}
			name="aiIntegrationGoals"
			id="integrationGoals"
			class="textarea"
			rows="4"
			placeholder="How do you envision AI enhancing your business operations or customer experience?"
		/>
	</label>
	<div class="label pt-2">
		<span>Company Logo</span>
		<FileDropzone on:change={fileHandler} name="files">
			<svelte:fragment slot="lead"
				><div class="flex align-center justify-center"><FileImage /></div></svelte:fragment
			>
			<svelte:fragment slot="message"
				><div class="flex justify-center">Upload your company logo here</div></svelte:fragment
			>
			<svelte:fragment slot="meta"
				><div class="flex justify-center">
					Allowed file types: .png, .jpg, .jpeg
				</div></svelte:fragment
			>
		</FileDropzone>
	</div>
	<div class="mt-2 flex items-center justify-center">
		{#if fileUrl}
			<img src={fileUrl} alt="Uploaded logo" class="w-40 h-40 object-contain" />
		{/if}
	</div>
	<label class="label pt-2">
		<button type="submit" class="btn variant-filled" on:click={submit}> Update </button>
	</label>
</div>
