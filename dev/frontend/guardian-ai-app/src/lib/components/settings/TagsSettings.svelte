<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { pb } from '$lib/pocketbase';
	import { getCompanyTags } from '$lib/settings';
	import { currentUser } from '$lib/stores/users';
	import { getModalStore, getToastStore, type ModalSettings } from '@skeletonlabs/skeleton';
	import { Plus, Trash } from 'lucide-svelte';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	export let formData: Tag[];
	let tagValue: string = '';

	async function deleteTag(id: string) {
		const modal: ModalSettings = {
			type: 'confirm',
			title: 'Delete Tag',
			body: 'Are you sure you want to delete this tag?',
			response: async (response: boolean) => {
				if (response) {
					await pb.collection('tags').delete(id);
					formData = await getCompanyTags(pb, $currentUser?.expand?.member?.company);
				}
			}
		};
		modalStore.trigger(modal);
	}

	async function addTag() {
		if (tagValue) {
			await pb
				.collection('tags')
				.create({ name: tagValue.toLowerCase(), company: $currentUser?.expand?.member?.company });
			formData = await getCompanyTags(pb, $currentUser?.expand?.member?.company);
			tagValue = '';
		}
	}
</script>

<div class="card p-4 mt-8 shadow-2xl">
	<div class="max-w-xl">
		<h2 class="h3 pb-4">Tag Configuration</h2>
		<hr />
		<label class="label pt-8 flex justify-between pr-1 pb-4">
			<div
				class="input-group variant-ghost rounded-container-token input-group-divider grid-cols-[1fr_auto]"
			>
				<input type="search" placeholder="Add a tag" bind:value={tagValue} />
				<button class="variant-filled-primary" on:click={addTag}>
					<Plus />
				</button>
			</div>
		</label>
		<label class="pt">
			{#each formData as tag, i}
				<div class="">
					<hr />
					<div class="flex justify-between mr-1">
						<div class="flex-grow p-2 text-left">
							<p>{tag.name}</p>
						</div>

						<button class="btn variant-icon m-0 p-0" on:click={() => deleteTag(tag.id)}>
							<Trash />
						</button>
					</div>
				</div>
			{/each}
		</label>
	</div>
</div>
