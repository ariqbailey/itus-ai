<script lang="ts">
	// Props
	/** Exposes parent props to this component. */
	export let parent: any;

	// Stores
	import { getModalStore } from '@skeletonlabs/skeleton';
	import { onMount } from 'svelte';
	const modalStore = getModalStore();

	let content = '';

	onMount(async () => {
		// Fetch the initial data here
		content = $modalStore[0].meta.message;
	});

	// We've created a custom submit function to pass the response and close the modal.
	function onFormSubmit(): void {
		let message = 'Please summarize the following message: ' + content + getStyle();

		if ($modalStore[0].response) $modalStore[0].response(message);
		modalStore.close();
	}

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';
	const cForm = 'border border-surface-500 p-4 space-y-4 rounded-container-token';

	// Styles
	let styles = ['Bullet Points', 'One Sentence', 'One Paragraph', `Layman's terms`];
	let style: Record<string, boolean> = {};

	styles.forEach((s) => {
		style[s] = false;
	});

	function selectStyle(s: string) {
		styles.forEach((key) => {
			if (key !== s) style[key] = false;
		});
		style[s] = !style[s];
	}

	function getStyle() {
		let selectedStyle = '';
		for (const [key, value] of Object.entries(style)) {
			if (value) {
				selectedStyle += key + ', ';
			}
		}
		return '\n\nStyle: ' + selectedStyle;
	}
</script>

<!-- @component This example creates a simple form modal. -->

{#if $modalStore[0]}
	<div class="modal-example-form {cBase}">
		<header class={cHeader}>{$modalStore[0].title ?? '(title missing)'}</header>
		<article>{$modalStore[0].body ?? '(body missing)'}</article>
		<!-- Enable for debugging: -->
		<form class="modal-form {cForm}">
			<label class="label">
				<span>Content</span>
				<textarea class="textarea" rows="4" bind:value={content} placeholder="Enter text..." />
			</label>
			<label class="label">
				<span>Style</span>
				<br />
				{#each styles as s}
					<button
						class="chip mr-2 {style[s] ? 'variant-filled' : 'variant-soft'}"
						on:click={() => {
							selectStyle(s);
						}}
						on:keypress
					>
						{#if style[s]}
							<span>✓</span>
						{/if}
						<span class="capitalize">{s}</span>
					</button>
				{/each}
			</label>
		</form>
		<!-- prettier-ignore -->
		<footer class="modal-footer {parent.regionFooter}">
        <button class="btn {parent.buttonNeutral}" on:click={parent.onClose}>{parent.buttonTextCancel}</button>
        <button class="btn {parent.buttonPositive}" on:click={onFormSubmit}>Add to Chat</button>
    </footer>
	</div>
{/if}
