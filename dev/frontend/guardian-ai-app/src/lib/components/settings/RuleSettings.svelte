<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { SlideToggle, getToastStore } from '@skeletonlabs/skeleton';

	const toastStore = getToastStore();

	export let formData: CompanySettings;
</script>

<div class="card p-4 mt-8 shadow-2xl">
	<h2 class="h3 pb-4">Rule Detection</h2>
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
		<!-- svelte-ignore a11y-label-has-associated-control -->
		<label class="label">
			<SlideToggle name="fuzzyMatching" bind:checked={formData.fuzzyMatching}
				>Fuzzy match keywords</SlideToggle
			>
			<p class="text-sm text-gray-500 py-2">
				<span class="font-bold">Fuzzy Matching</span> is a process that locates patterns that are likely
				to be equivalent to the input pattern. For example, if "apple" is your input pattern, fuzzy matching
				might also match "appel" or "aaple". Please note that this might lead to false positives in flagging
				messages.
			</p>
		</label>
		{#if formData.fuzzyMatching}
			<label class="label py-2">
				<strong class="label">Similarity Threshold</strong>
				<span>(Adjust this setting with caution. The recommended default value is 0.8.)</span>
				<input
					type="number"
					name="fuzzyMatchingSimilarityThreshold"
					bind:value={formData.fuzzyMatchingSimilarityThreshold}
					min={0.7}
					max={1}
					step={0.05}
					class="input"
				/>
			</label>
			<p class="text-sm text-gray-500 py-2">
				<span class="font-bold">Similarity Threshold</span> is a parameter that determines how dissimilar
				two words can be and still be considered a match. The lower the threshold, the more dissimilar
				the words can be. For example, with a low threshold, "apple" and "appel" might be considered
				a match. Please note that a lower threshold might lead to more false positives in flagging messages.
			</p>
		{/if}
		<label class="label pt-4">
			<button type="submit" class="btn variant-filled"> Update </button>
		</label>
	</form>
</div>
