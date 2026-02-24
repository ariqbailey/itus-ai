<script lang="ts">
	import UserUpdateModal from '$lib/modals/UserUpdateModal.svelte';
	import BulkUploadModal from '$lib/modals/BulkUploadModal.svelte';
	import { pb } from '$lib/pocketbase';
	import {
		Table,
		type PaginationSettings,
		Paginator,
		getModalStore,
		type ModalSettings,
		type ModalComponent,
		getToastStore,
		RadioGroup,
		RadioItem,
		ProgressRadial
	} from '@skeletonlabs/skeleton';
	import { userUpdateModalData } from '$lib/stores/modalData';
	import { applyAction, enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import UserDonut from '$lib/components/UserDonut.svelte';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	let page = 0;
	let limit = 5;
	let filter = '';
	let reloadDonut = false;

	let formData = {
		name: '',
		email: '',
		type: false
	};

	async function editModalLogic(r: any) {
		try {
			let emailChanged = false;

			let member = await pb.collection('members').getOne(r.id);
			if (member.email !== r.email) {
				emailChanged = true;
			}

			// update the member
			await pb.collection('members').update(r.id, {
				name: r.name,
				email: r.email,
				status: r.status,
				isAdmin: r.type,
				tags: r.tags
			});

			// delete user if member is set to inactive
			if (r.status == 'inactive') {
				try {
					let user = await pb
						.collection('users')
						.getFirstListItem(`member.id = "${r.id}"`, { requestKey: null });
					await pb.collection('users').delete(user.id, { requestKey: null });
				} catch (error) {
					// do nothing if the user is already deleted
				}
			} else if (r.status == 'active') {
				// reactivate user if member is set to active and user not found
				let user = await pb
					.collection('users')
					.getFirstListItem(`member.id = "${r.id}"`, { requestKey: null })
					.catch((error) => {
						// reactivate user if member doesn't exist
						return fetch('/admin/user-management', {
							method: 'POST',
							headers: {
								'Content-Type': 'application/x-www-form-urlencoded'
							},
							body: `email=${encodeURIComponent(r.email)}&name=${encodeURIComponent(
								r.name
							)}&type=${encodeURIComponent(r.type)}&member=${encodeURIComponent(r.id)}`
						});
					});
			}

			// if the email has changed, delete and reonboard user
			if (emailChanged && r.status == 'active') {
				try {
					let user = await pb
						.collection('users')
						.getFirstListItem(`member.id = "${r.id}"`, { requestKey: null });
					await pb.collection('users').delete(user.id);
				} catch (error) {
					// user doesn't exist, do nothing
				}
				await fetch('/admin/user-management', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/x-www-form-urlencoded'
					},
					body: `email=${encodeURIComponent(r.email)}&name=${encodeURIComponent(
						r.name
					)}&type=${encodeURIComponent(r.type)}&member=${encodeURIComponent(r.id)}`
				});
			}

			toastStore.trigger({
				message: 'User updated successfully.',
				background: 'variant-filled-success'
			});
			getMembersData(page, limit, filter);
		} catch (Error) {
			toastStore.trigger({
				message: 'Error updating user.',
				background: 'variant-filled-error'
			});
		} finally {
			//clear the modal data
			$userUpdateModalData = {
				name: '',
				email: '',
				status: '',
				type: '',
				id: '',
				tags: []
			};
		}
	}

	function modalComponentForm(): void {
		const c: ModalComponent = { ref: UserUpdateModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Update User',
			body: 'Complete the form below and then press submit.',
			response: (r) => {
				if (r) {
					editModalLogic(r);
				}
			}
		};
		modalStore.trigger(modal);
	}

	let sourceData = [['Loading', 'Loading', 'Loading', 'Loading']];
	let sourceDataWithID: [any, any, any, any, String][];

	async function getMembersData(page: number, limit: number, filter: string) {
		try {
			filter = `(name ~ "${filter}") || (email ~ "${filter}") || (status ~ "${filter}")`;
			const response = await pb.collection('members').getList(page + 1, limit, {
				sort: '-created',
				filter: filter,
				requestKey: null
			});

			paginationSettings.size = response.totalItems;

			sourceData = response.items.map((item) => [
				item.name,
				item.email,
				item.status == 'active' ? 'Active' : item.status == 'inactive' ? 'Inactive' : 'Pending',
				item.isAdmin ? 'Admin' : 'Member'
			]);
			sourceDataWithID = response.items.map((item) => [
				item.name,
				item.email,
				item.status,
				item.isAdmin,
				item.id
			]);
		} catch (error) {
			console.log(error);
			// make a toast
			toastStore.trigger({
				message: 'Error retrieving users.',
				background: 'variant-filled-error'
			});
		}
	}

	onMount(() => {
		getMembersData(page, limit, filter);
	});

	// retrieve member data any time page, limit, or filter changes
	$: getMembersData(page, limit, filter);

	async function getDonutData() {
		try {
			// get member data
			const response = await pb.collection('members').getFullList({
				requestKey: null
			});

			let active = 0;
			let inactive = 0;
			let admin = 0;
			let pending = 0;
			let members = 0;

			response.forEach((item) => {
				if (item.status == 'active') {
					active++;
				} else if (item.status == 'inactive') {
					inactive++;
				} else if (item.status == 'pending') {
					pending++;
				}

				if (item.isAdmin) {
					admin++;
				} else {
					members++;
				}
			});

			if (members === 0) {
				return [{ name: 'Admins', count: admin }];
			} else {
				return [
					{ name: 'Admins', count: admin },
					{ name: 'Members ', count: members }
				];
			}
		} catch (error) {
			console.log(error);
			throw new Error('Error retrieving user statistics.');
		}
	}

	// pagination

	let paginationSettings = {
		page: page,
		limit: limit,
		size: limit,
		amounts: [5, 10, 25, 50, 100]
	} satisfies PaginationSettings;

	function onPageChange(e: CustomEvent): void {
		page = e.detail;
	}

	function onAmountChange(e: CustomEvent): void {
		limit = e.detail;

		// reset page to 0 when changing amount
		page = 0;
		paginationSettings.page = 0;
	}

	function openModal(meta: any) {
		if (meta.detail[2] == 'pending') {
			toastStore.trigger({
				message: 'Cannot update pending user.',
				background: 'variant-filled-warning'
			});
			return;
		}
		$userUpdateModalData = {
			name: meta.detail[0],
			email: meta.detail[1],
			status: meta.detail[2],
			type: meta.detail[3],
			id: meta.detail[4],
			tags: []
		};
		modalComponentForm();
	}

	function bulkUploadModal() {
		const c: ModalComponent = { ref: BulkUploadModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Bulk Upload Users',
			body: 'Upload a CSV file with the following columns: name, email, tags, role.',
			response: async (r) => {
				if (r) {
					console.log(r);
					const response: BulkUploadUser[] = r;
					let error = false;

					for (const user of response) {
						// if user exists, skip
						try {
							await pb
								.collection('users')
								.getFirstListItem(`email = "${user.email.toLowerCase()}"`, { requestKey: null });
						} catch (err) {
							let role = false;
							if (user.role == 'admin') {
								role = true;
							} else {
								role = false;
							}

							try {
								const response = await fetch('/admin/user-management', {
									method: 'POST',
									headers: {
										'Content-Type': 'application/x-www-form-urlencoded'
									},
									body: `email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(
										user.name
									)}&type=${encodeURIComponent(role)}&tags=${encodeURIComponent(
										user.tags.join(',')
									)}`
								});

								if (!response.ok) {
									toastStore.trigger({
										message: `Error creating user: ${user.name}.`,
										background: 'variant-filled-error'
									});
									error = true;
								}
							} catch (err) {
								toastStore.trigger({
									message: `Error creating user: ${user.name}.`,
									background: 'variant-filled-error'
								});
								error = true;
							}
						}

						getMembersData(page, limit, filter);
					}

					if (!error) {
						toastStore.trigger({
							message: 'Users created successfully.',
							background: 'variant-filled-success'
						});
					}
				}
			}
		};
		modalStore.trigger(modal);
	}

	let nameError = false;
	let emailError = false;
</script>

<!-- <h1 class="h2 m-4 underline">User Management</h1> -->
<div class="p-8">
	<div class="card p-4 shadow-2xl">
		<h3 class="h3">Add User</h3>
		<hr class="my-4" />
		<div class="flex justify-center items-center">
			<div class="flex justify-center">
				<div class="card bg-surface-200-700-token p-5 mx-10 shadow-l">
					<button
						class="flex justify-center btn variant-ghost p-2 mb-4"
						on:click={() => bulkUploadModal()}>Bulk Upload</button
					>
					<form
						method="POST"
						use:enhance={(form) => {
							let isError = false;
							if (form.formData.get('name') == '') {
								isError = true;
								nameError = true;
							}

							if (form.formData.get('email') == '') {
								isError = true;
								emailError = true;
							}

							if (isError) form.cancel();

							return async ({ result }) => {
								if (result.type === 'error') {
									toastStore.trigger({
										message: result.error?.message,
										background: 'variant-filled-error'
									});
								} else {
									await applyAction(result);

									toastStore.trigger({
										message: 'Member created successfully.',
										background: 'variant-filled-success'
									});

									// clear the formData
									formData = {
										...formData,
										name: '',
										email: '',
										type: false
									};

									// refresh the table
									getMembersData(page, limit, filter);

									reloadDonut = !reloadDonut;
								}
							};
						}}
					>
						<label class="label py-2">
							<span>Name</span>
							<input
								class="input {nameError ? 'input-error' : ''}"
								type="text"
								name="name"
								bind:value={formData.name}
								placeholder="Enter name"
							/>
						</label>
						<label class="label py-2">
							<span>Email</span>
							<input
								class="input {emailError ? 'input-error' : ''}"
								type="email"
								name="email"
								bind:value={formData.email}
								placeholder="Enter email"
							/>
						</label>
						<!-- svelte-ignore a11y-label-has-associated-control -->
						<label class="label py-2">
							<span>Account Type</span><br />
							<RadioGroup active="variant-filled-primary" hover="hover:variant-soft-primary">
								<RadioItem bind:group={formData.type} name="isAdmin" value={false}>Member</RadioItem
								>
								<RadioItem bind:group={formData.type} name="isAdmin" value={true}>Admin</RadioItem>
							</RadioGroup>
						</label>
						<label class="label py-2">
							<span>Create User</span><br />
							<button type="reset" class="btn variant-ghost"> Cancel </button>
							<button type="submit" class="btn variant-filled"> Create </button>
						</label>
					</form>
				</div>
			</div>

			<!-- Image on the left -->
			<div class="flex justify-center">
				{#key reloadDonut}
					{#await getDonutData()}
						<div class="flex items-center self-center mx-10">
							<div class="text-center">
								<ProgressRadial value={undefined} />
							</div>
						</div>
					{:then donutData}
						<UserDonut {donutData} />
					{/await}
				{/key}
			</div>
		</div>
	</div>

	<div class="card p-4 mt-8 shadow-2xl">
		<h3 class="h3 pb-2">
			<div class="flex justify-between">
				<div class="text-left">Users List</div>
				<div class="text-right">
					<input class="input" type="text" placeholder="Search" bind:value={filter} />
				</div>
			</div>
		</h3>
		<hr class="p-2" />
		<Table
			class="pb-4"
			source={{
				head: ['Name', 'Email', 'Status', 'Account Type'],
				body: sourceData,
				meta: sourceDataWithID
			}}
			on:selected={openModal}
			interactive={true}
		/>
		<Paginator
			bind:settings={paginationSettings}
			on:page={onPageChange}
			on:amount={onAmountChange}
			showFirstLastButtons={false}
			showPreviousNextButtons={true}
		/>
	</div>
</div>
