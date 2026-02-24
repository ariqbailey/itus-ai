<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { pb, refreshAuth } from '$lib/pocketbase';
	import { currentUser } from '$lib/stores/users';
	import { isNullOrEmpty } from '$lib/utils';
	import { autoModeWatcher, getToastStore } from '@skeletonlabs/skeleton';
	import { Eye, EyeOff } from 'lucide-svelte';

	const toastStore = getToastStore();

	let showPassword = false;
	let isSubmitting = false;
</script>

<div class="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-md w-full space-y-8">
		<div>
			<h2 class="mt-6 text-center text-3xl font-extrabold">Sign in to your account</h2>
		</div>
		<form
			method="POST"
			class="mt-8 space-y-6"
			use:enhance={() => {
				return async ({ result }) => {
					isSubmitting = true;
					if (result.type === 'error') {
						toastStore.trigger({
							message: 'Invalid email or password.',
							background: 'variant-filled-warning'
						});
					} else {
						await refreshAuth();

						await applyAction(result);

						// check if the user has a role and department
						if (
							isNullOrEmpty($currentUser?.expand?.member?.role) ||
							isNullOrEmpty($currentUser?.expand?.member?.department)
						) {
							toastStore.trigger({
								background: 'variant-filled-warning',
								message: 'Please update your profile to get the most out of Itus AI.'
							});
						}
					}
					isSubmitting = false;
				};
			}}
		>
			<div class="rounded-md shadow-sm -space-y-px">
				<div>
					<label for="email" class="sr-only">Email address</label>
					<input
						id="email"
						name="email"
						type="email"
						autocomplete="email"
						required
						class="input appearance-none rounded-none relative block w-full px-3 py-2 border placeholder-gray-500 rounded-t-md focus:outline-none focus:z-10 sm:text-sm"
						placeholder="Email address"
					/>
				</div>
				<div class="relative">
					<label for="password" class="sr-only">Password</label>
					<input
						id="password"
						name="password"
						type={showPassword ? 'text' : 'password'}
						autocomplete="current-password"
						required
						class="input appearance-none rounded-none relative block w-full px-3 py-2 border placeholder-gray-500 rounded-b-md focus:outline-none focus:z-10 sm:text-sm"
						placeholder="Password"
					/>
					<button
						type="button"
						on:click={() => (showPassword = !showPassword)}
						class="absolute inset-y-0 right-0 pr-3 flex items-center"
					>
						{#if showPassword}
							<EyeOff class="h-5 w-5 text-gray-400" />
						{:else}
							<Eye class="h-5 w-5 text-gray-400" />
						{/if}
					</button>
				</div>
			</div>

			<div class="flex items-center justify-between">
				<div class="flex items-center">
					<input
						id="remember-me"
						name="remember-me"
						type="checkbox"
						class="input h-4 w-4 border rounded"
					/>
					<label for="remember-me" class="ml-2 block text-sm"> Remember me </label>
				</div>

				<div class="text-sm">
					<a href="/forgot-password" class="font-medium"> Forgot your password? </a>
				</div>
			</div>

			<div>
				<button
					disabled={isSubmitting}
					type="submit"
					class="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md btn variant-filled"
				>
					Sign in
				</button>
			</div>
		</form>

		<div class="text-center">
			<p class="text-sm">
				<a href="/register" class="font-medium"
					>Want to setup Itus AI for your business? Register here</a
				>
			</p>
		</div>
	</div>
</div>
