<script lang="ts">
	import type { SvelteComponent } from 'svelte';

	import { ListBox, ListBoxItem, ProgressRadial, getModalStore } from '@skeletonlabs/skeleton';
	import { pb } from '$lib/pocketbase';

	// Props
	/** Exposes parent props to this component. */
	export let parent: SvelteComponent;

	// Local
	const modalStore = getModalStore();
	let selectedTemplate: TemplateRule;
	let templates: TemplateRule[];

	// Handle Form Submission
	function onFormSubmit(): void {
		if ($modalStore[0].response) $modalStore[0].response(selectedTemplate);
		modalStore.close();
	}

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';

	async function getTemplates() {
		const rules = await pb.collection('templateRules').getFullList();
		templates = rules.map((rule: any) => {
			return {
				...rule
			};
		});
		selectedTemplate = templates[0];
	}
</script>

{#if $modalStore[0]}
	<div class="modal-example-form {cBase}">
		<header class={cHeader}>{$modalStore[0].title ?? '(title missing)'}</header>
		<article>{$modalStore[0].body ?? '(body missing)'}</article>
		{#await getTemplates()}
			<div class="flex items-center self-center mx-10">
				<div class="text-center">
					<ProgressRadial value={undefined} />
				</div>
			</div>
		{:then}
			<ListBox class="border border-surface-500 p-4 rounded-container-token">
				{#each templates as template}
					{#if template.id}
						<ListBoxItem bind:group={selectedTemplate} name={template.id} value={template}
							>{template.name}</ListBoxItem
						>
					{/if}
				{/each}
			</ListBox>
		{/await}

		<!-- prettier-ignore -->
		<footer class="modal-footer {parent.regionFooter}">
        <button class="btn {parent.buttonNeutral}" on:click={parent.onClose}>{parent.buttonTextCancel}</button>
        <button class="btn {parent.buttonPositive}" on:click={onFormSubmit}>Select Template</button>
    </footer>
	</div>
{/if}
