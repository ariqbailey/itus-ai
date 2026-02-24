<script lang="ts">
	// Props
	/** Exposes parent props to this component. */
	export let parent: any;

	// Stores
	import {
		InputChip,
		RadioGroup,
		RadioItem,
		SlideToggle,
		getModalStore
	} from '@skeletonlabs/skeleton';
	import { Check } from 'lucide-svelte';
	import { onMount } from 'svelte';
	const modalStore = getModalStore();

	let content = '';

	onMount(async () => {
		// Fetch the initial data here
		content = $modalStore[0].meta.message;
	});

	// We've created a custom submit function to pass the response and close the modal.
	function onFormSubmit(): void {
		let message = 'Please rewrite the following message: ' + content + getTones() + getLength();

		if ($modalStore[0].response) $modalStore[0].response(message);
		modalStore.close();
	}

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';
	const cForm = 'border border-surface-500 p-4 space-y-4 rounded-container-token';

	// tones
	let tones: Record<string, boolean> = {
		friendly: false,
		conversational: false,
		precise: false,
		formal: false,
		professional: false,
		other: false
	};

	let customTone = '';

	function toggle(tone: string) {
		tones[tone] = !tones[tone];
	}

	function getTones() {
		let selectedTones = '';
		for (const [key, value] of Object.entries(tones)) {
			if (value) {
				selectedTones += key + ', ';
			}
		}
		selectedTones += customTone;
		return '\n\nTone: ' + selectedTones;
	}

	// length
	let lengths = ['short', 'medium', 'long'];
	let length: Record<string, boolean> = {};

	lengths.forEach((l) => {
		length[l] = false;
	});

	function selectLength(l: string) {
		lengths.forEach((key) => {
			if (key !== l) length[key] = false;
		});
		length[l] = !length[l];
	}

	function getLength() {
		const res = Object.keys(length).find((key) => length[key]);
		if (res) {
			return '\n\nLength: ' + res;
		} else {
			return '';
		}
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
				<span>Tone</span>
				<br />
				{#each Object.keys(tones) as t}
					<button
						class="chip mr-2 {tones[t] ? 'variant-filled' : 'variant-soft'}"
						on:click={() => {
							toggle(t);
						}}
						on:keypress
					>
						{#if tones[t]}
							<span>✓</span>
						{/if}
						<span class="capitalize">{t}</span>
					</button>
				{/each}
				{#if tones.other}
					<label class="label pt-4">
						<span>Custom Tones</span>
						<input
							class="input rounded-container-token"
							type="text"
							bind:value={customTone}
							placeholder="Enter custom tones..."
						/>
					</label>
				{/if}
			</label>
			<label class="label">
				<span>Length</span>
				<br />
				{#each lengths as l}
					<button
						class="chip mr-2 {length[l] ? 'variant-filled' : 'variant-soft'}"
						on:click={() => {
							selectLength(l);
						}}
						on:keypress
					>
						{#if length[l]}
							<span>✓</span>
						{/if}
						<span class="capitalize">{l}</span>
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
