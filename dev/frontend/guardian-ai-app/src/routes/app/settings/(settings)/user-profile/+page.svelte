<script lang="ts">
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { page } from '$app/stores';
	import { pb, refreshAuth } from '$lib/pocketbase';
	import { currentUser } from '$lib/stores/users';
	import { getAssistantName, getInitials, isNullOrEmpty } from '$lib/utils';
	import { Avatar, FileDropzone, LightSwitch, getToastStore, popup } from '@skeletonlabs/skeleton';
	import { FileImage } from 'lucide-svelte';
	import { onMount } from 'svelte';

	const toastStore = getToastStore();

	let formData: any = {};

	let picture: FileList;
	let fileUrl: string;

	let assistantName: string;

	onMount(async () => {
		await pb
			.collection('members')
			.getOne($currentUser.member, { requestKey: null })
			.then((response) => {
				formData.role = response.role;
				formData.department = response.department;
				formData.responsibilities = response.responsibilities;
				formData.responseCharacter = response.responseCharacter;
				fileUrl = pb.files.getUrl(response, response.picture, { thumb: '200x200' });
			});
		assistantName = await getAssistantName($currentUser);
	});

	const fileHandler = (event: any) => {
		picture = event.target.files;

		if (picture[0].size > 5000000) {
			toastStore.trigger({
				message: 'File size exceeds 5MB. Please upload a smaller file.',
				background: 'variant-filled-error'
			});
			return;
		}

		fileUrl = URL.createObjectURL(picture[0]);
	};

	async function submit() {
		const data = new FormData();
		data.append('role', formData.role);
		data.append('department', formData.department);
		data.append('responsibilities', formData.responsibilities);
		data.append('responseCharacter', formData.responseCharacter);
		if (picture) {
			data.append('picture', picture ? picture[0] : '');
		}

		const response = await fetch('/app/settings/user-profile', {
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

		await refreshAuth();

		goto('/app/chat');
	}
</script>

<div class="flex flex-col h-screen">
	<div
		class="flex flex-col card max-w-7xl p-4 m-8 overflow-auto mx-auto max-h-max w-screen shadow-2xl"
	>
		<h2 class="h3 pb-4">User Profile</h2>
		<hr />
		<div class="h4 py-2"><i>Complete these and recieve a tailored AI experience.</i></div>
		<label class="label pt-2">
			<span>Company Role</span>
			<input
				class="input rounded-container-token {formData.role === '' ? 'input-warning' : ''}"
				name="role"
				placeholder="Account Manager"
				bind:value={formData.role}
			/>
		</label>
		<label class="label pt-2">
			<span>Department</span>
			<input
				class="input rounded-container-token {formData.department === '' ? 'input-warning' : ''}"
				name="department"
				placeholder="Sales"
				bind:value={formData.department}
			/>
		</label>
		<label class="label pt-2">
			<span>Responsibilties</span>
			<textarea
				bind:value={formData.responsibilities}
				name="responsibilities"
				id="integrationGoals"
				class="textarea"
				rows="4"
				placeholder="What are your primary responsibilities?"
			/>
		</label>
		<label class="label pt-2">
			<span>How would you like {assistantName} to respond?</span>
			<textarea
				bind:value={formData.responseCharacter}
				name="responseCharacter"
				id="responseCharacter"
				class="textarea"
				rows="4"
				placeholder="How formal or casual should {assistantName} be? How long or short should responses generally be?"
			/>
		</label>
		<div class="label pt-2">
			<span>Profile Picture</span>
			<FileDropzone on:change={fileHandler} name="files">
				<svelte:fragment slot="lead"
					><div class="flex align-center justify-center"><FileImage /></div></svelte:fragment
				>
				<svelte:fragment slot="message"
					><div class="flex justify-center">Upload your profile picture here</div></svelte:fragment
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
</div>
