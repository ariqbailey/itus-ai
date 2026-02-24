<script lang="ts">
	import { pb } from '$lib/pocketbase';
	import { getCompanyTags } from '$lib/settings';
	import { userUpdateModalData } from '$lib/stores/modalData';
	import { currentUser } from '$lib/stores/users';
	import { validateEmail } from '$lib/utils';

	// Props
	/** Exposes parent props to this component. */
	export let parent: any;

	let isActive: boolean;
	let isAdmin: boolean;

	// Stores
	import { RadioGroup, RadioItem, getModalStore } from '@skeletonlabs/skeleton';
	import { onMount } from 'svelte';
	const modalStore = getModalStore();

	let nameError = false;
	let emailError = false;

	// We've created a custom submit function to pass the response and close the modal.
	async function onFormSubmit() {
		let isError = false;
		if (!$userUpdateModalData.name || $userUpdateModalData.name.length < 3) {
			nameError = true;
			isError = true;
		}

		if (
			!$userUpdateModalData.email ||
			!validateEmail($userUpdateModalData.email) ||
			$userUpdateModalData.email.length < 3
		) {
			emailError = true;
			isError = true;
		}

		console.log(tags);

		$userUpdateModalData.tags = [];
		for (const tag in tags) {
			if (tags[tag]) {
				$userUpdateModalData.tags.push(tagIds[tag]);
			}
		}

		console.log($userUpdateModalData);

		if (isError) return;

		if ($modalStore[0].response) $modalStore[0].response($userUpdateModalData);
		modalStore.close();
	}

	// Tags
	let tags: Record<string, boolean> = {};
	let tagIds: Record<string, string> = {};

	onMount(async () => {
		tags = await getTagsForUser();
	});

	async function getTagsForUser(): Promise<Record<string, boolean>> {
		const user = await pb.collection('members').getOne($userUpdateModalData.id);
		console.log(user);

		const companyTags = await getCompanyTags(pb, user.company);
		const userTags: Record<string, boolean> = {};

		for (const tag of companyTags) {
			userTags[tag.name] = user.tags.includes(tag.id);
			tagIds[tag.name] = tag.id; // side effect
		}

		return userTags;
	}

	function toggle(tag: string) {
		tags[tag] = !tags[tag];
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
				<span>Name</span>
				<input
					class="input {nameError ? 'input-error' : ''}"
					type="text"
					bind:value={$userUpdateModalData.name}
					placeholder="Enter name..."
				/>
			</label>
			<label class="label">
				<span>Email</span>
				<input
					class="input {emailError ? 'input-error' : ''}"
					type="email"
					bind:value={$userUpdateModalData.email}
					placeholder="Enter email address..."
				/>
				<p class="text-surface-400">
					<i>Changing a member's email will re-onboard their new email</i>
				</p>
			</label>
			<!-- svelte-ignore a11y-label-has-associated-control -->
			<label class="label">
				<div class="flex items-center justify-between">
					<div class="">Account Status</div>
					<div>
						<RadioGroup active="variant-filled-primary" hover="hover:variant-soft-primary">
							{#if $userUpdateModalData.id === $currentUser.member}
								<RadioItem
									disabled
									bind:group={$userUpdateModalData.status}
									name="justify"
									value={'active'}>Active</RadioItem
								>
								<RadioItem
									disabled
									bind:group={$userUpdateModalData.status}
									name="justify"
									value={'inactive'}>Inactive</RadioItem
								>
							{:else}
								<RadioItem bind:group={$userUpdateModalData.status} name="justify" value={'active'}
									>Active</RadioItem
								>
								<RadioItem
									bind:group={$userUpdateModalData.status}
									name="justify"
									value={'inactive'}>Inactive</RadioItem
								>
							{/if}
						</RadioGroup>
					</div>
				</div>
			</label>
			<!-- svelte-ignore a11y-label-has-associated-control -->
			<label class="label">
				<div class="flex items-center justify-between">
					<div class="">Account Type</div>
					<div>
						<RadioGroup active="variant-filled-primary" hover="hover:variant-soft-primary">
							{#if $userUpdateModalData.id === $currentUser.member}
								<RadioItem
									disabled
									bind:group={$userUpdateModalData.type}
									name="justify"
									value={true}>Admin</RadioItem
								>
								<RadioItem
									disabled
									bind:group={$userUpdateModalData.type}
									name="justify"
									value={false}>Member</RadioItem
								>
							{:else}
								<RadioItem bind:group={$userUpdateModalData.type} name="justify" value={true}
									>Admin</RadioItem
								>
								<RadioItem bind:group={$userUpdateModalData.type} name="justify" value={false}
									>Member</RadioItem
								>
							{/if}
						</RadioGroup>
					</div>
				</div>
			</label>
			<label class="label">
				<div class="flex justify-between">
					<span>Tags</span>
				</div>
				<div class="flex flex-wrap">
					{#each Object.keys(tags) as tag}
						<button
							class="chip {tags[tag] ? 'variant-filled' : 'variant-soft'}"
							on:click={() => {
								toggle(tag);
							}}
							on:keypress
						>
							{#if tags[tag]}<span>✓</span>{/if}
							<span>{tag}</span>
						</button>
					{/each}
				</div>
				<div class="text-surface-400"><i>Tags configurable in admin settings</i></div>
			</label>
		</form>
		<!-- prettier-ignore -->
		<footer class="modal-footer {parent.regionFooter}">
        <button class="btn {parent.buttonNeutral}" on:click={parent.onClose}>{parent.buttonTextCancel}</button>
        <button class="btn {parent.buttonPositive}" on:click={onFormSubmit}>Submit Form</button>
    </footer>
	</div>
{/if}
