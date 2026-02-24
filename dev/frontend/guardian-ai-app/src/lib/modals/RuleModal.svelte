<script lang="ts">
	import { ruleModalData } from '$lib/stores/modalData';

	// Props
	/** Exposes parent props to this component. */
	export let parent: any;

	let isActive: boolean;
	let isAdmin: boolean;

	// Stores
	import {
		InputChip,
		RadioGroup,
		RadioItem,
		SlideToggle,
		getModalStore
	} from '@skeletonlabs/skeleton';
	const modalStore = getModalStore();

	let keywordsError = false;
	let nameError = false;
	let descriptionError = false;
	// We've created a custom submit function to pass the response and close the modal.
	function onFormSubmit(): void {
		let isError = false;
		if (!$ruleModalData.keywords.length) {
			console.log('issue with keywords');
			keywordsError = true;
			isError = true;
		}

		if (!$ruleModalData.name) {
			nameError = true;
			isError = true;
		}

		if (!$ruleModalData.description) {
			descriptionError = true;
			isError = true;
		}

		if (isError) return;

		if ($modalStore[0].response) $modalStore[0].response($ruleModalData);
		modalStore.close();
	}

	// Clear errors
	$: if ($ruleModalData.keywords.length) {
		keywordsError = false;
	}

	$: if ($ruleModalData.name) {
		nameError = false;
	}

	$: if ($ruleModalData.description) {
		descriptionError = false;
	}

	function inputChipAddBehavior(e: CustomEvent) {
		console.log(e);
		if (e.detail.chipValue == ' ' || e.detail.chipValue == '' || e.detail.chipValue == ',') {
			$ruleModalData.keywords = $ruleModalData.keywords.slice(0, -1);
		}

		if (e.detail.chipValue.includes(',')) {
			$ruleModalData.keywords = $ruleModalData.keywords.slice(0, -1);
			const keywords = e.detail.chipValue.trim().split(',');
			keywords.forEach((keyword: string) => {
				if (keyword.trim().length) $ruleModalData.keywords.push(keyword.trim());
			});
		}
	}

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';
	const cForm = 'border border-surface-500 p-4 space-y-4 rounded-container-token';
</script>

<!-- @component This example creates a simple form modal. -->

{#if $modalStore[0]}
	<div class="modal-example-form {cBase}">
		<header class={cHeader}>{$modalStore[0].title ?? '(title missing)'}</header>
		<article>{$modalStore[0].body ?? '(body missing)'}</article>
		<!-- Enable for debugging: -->
		<form class="modal-form {cForm}">
			<label class="label">
				<span>Rule Name</span>
				<input
					class="input rounded-container-token {nameError ? 'input-error' : ''}"
					type="text"
					bind:value={$ruleModalData.name}
					placeholder="Enter name..."
				/>
			</label>
			<label class="label">
				<span>Justification To Users</span>
				<textarea
					class="textarea {descriptionError ? 'input-error' : ''}"
					rows="4"
					bind:value={$ruleModalData.description}
					placeholder="Enter justification..."
				/>
			</label>
			<!-- svelte-ignore a11y-label-has-associated-control -->
			<label class="label">
				<span>Keywords</span>
				<p class="text-surface-400">Enter keywords, separated by commas, then press enter.</p>
				<InputChip
					class={keywordsError ? 'input-error' : ''}
					bind:value={$ruleModalData.keywords}
					on:add={(e) => inputChipAddBehavior(e)}
					name="keywords"
					placeholder="Enter a keyword..."
				/>
			</label>
		</form>
		<!-- prettier-ignore -->
		<footer class="modal-footer {parent.regionFooter}">
        <button class="btn {parent.buttonNeutral}" on:click={parent.onClose}>{parent.buttonTextCancel}</button>
        <button class="btn {parent.buttonPositive}" on:click={onFormSubmit}>Submit Form</button>
    </footer>
	</div>
{/if}
