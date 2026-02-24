<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { getToastStore } from '@skeletonlabs/skeleton';

	const toastStore = getToastStore();

	export let formData: CompanySettings;
</script>

<div class="card p-4 mt-8 shadow-2xl">
	<h2 class="h3 pb-4">AI Model Selection</h2>
	<hr />
	<form
		method="POST"
		class="flex-rows py-4"
		use:enhance={(form) => {
			return async ({ result }) => {
				if (result.type === 'error') {
					toastStore.trigger({
						message: 'Something went wrong. If this error persists, please contact support.',
						background: 'variant-filled-error'
					});
				} else {
					await applyAction(result);

					toastStore.trigger({
						message: 'Settings saved.',
						background: 'variant-filled-success'
					});
				}
			};
		}}
	>
		<label class="label pb-4">
			<span><b>Select AI Model</b></span>
			<br />
			<select name="aiModel" class="select w-1/3" bind:value={formData.aiModel}>
				<option value="gpt-4o">GPT-4o</option>
				<option value="gpt-4-turbo">GPT-4 Turbo</option>
				<option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
			</select>

			{#if formData.aiModel === 'gpt-4-turbo'}
				<p class="text-sm text-gray-500 pt-2">
					<span class="font-bold">GPT-4 Turbo</span> is capable of generating text that is indistinguishable
					from human-written text. It is also the most expensive model.
				</p>
			{:else if formData.aiModel === 'gpt-4o'}
				<p class="text-sm text-gray-500 pt-2">
					<span class="font-bold">GPT-4o</span> is the most advanced and affordable AI model that is
					capable of generating text that is indistinguishable from human-written text. It is less expensive
					than GPT-4 Turbo.
				</p>
			{:else if formData.aiModel === 'gpt-3.5-turbo'}
				<p class="text-sm text-gray-500 pt-2">
					<span class="font-bold">GPT-3.5 Turbo</span> is a more affordable AI model that is capable
					of generating text that is indistinguishable from human-written text. It is less expensive
					than GPT-4 Turbo.
				</p>
			{/if}
		</label>
		<label class="label pb-4">
			{#if formData.aiModel.substring(0, 4) === 'gpt-'}
				<label class="flex items-center space-x-2 pt-4">
					<input
						name="webSearching"
						class="checkbox"
						type="checkbox"
						bind:checked={formData.webSearching}
					/>
					<p>Enable GPT Web Searching</p>
				</label>
				<p class="text-sm text-gray-500 py-2">
					<span class="font-bold">Enable GPT Web Searching</span> allows the GPT model to attempt to
					search the web for up-to-date information if it deems necessary. This is done by searching
					Bing and/or reading URLs. Please note that this might lead to more comprehensive and current
					responses, but also consider the potential privacy implications.
				</p>
			{/if}
		</label>
		<label class="label pt-2">
			<button type="submit" class="btn variant-filled"> Update </button>
		</label>
	</form>
</div>
