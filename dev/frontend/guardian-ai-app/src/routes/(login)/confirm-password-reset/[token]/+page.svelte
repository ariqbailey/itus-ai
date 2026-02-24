<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { page } from '$app/stores';
	import { getToastStore } from '@skeletonlabs/skeleton';
	import { Eye, EyeOff } from 'lucide-svelte';

	const toastStore = getToastStore();

	let isSubmitting = false;
	let showPassword = false;
</script>

<div class="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-md w-full space-y-8">
		<div>
			<h2 class="mt-6 text-center text-3xl font-extrabold">Reset password</h2>
		</div>
		<form
			method="POST"
			class="mt-8 space-y-6"
			use:enhance={() => {
				return async ({ result }) => {
					isSubmitting = true;
					if (result.type === 'error') {
						toastStore.trigger({
							message: 'Ensure your passwords match and the request is unexpired.',
							background: 'variant-filled-error'
						});
					} else {
						toastStore.trigger({
							message: 'Password successfully reset.',
							background: 'variant-filled-success'
						});
						await applyAction(result);
					}
					isSubmitting = false;
				};
			}}
		>
			<input type="hidden" bind:value={$page.params.token} name="token" />
			<div class="rounded-md shadow-sm -space-y-px">
				<div class="relative">
					<label for="password" class="sr-only">Password</label>
					<input
						id="password"
						name="password"
						type={showPassword ? 'text' : 'password'}
						required
						class="input appearance-none rounded-none relative block w-full px-3 py-2 border placeholder-gray-500 rounded-t-md focus:outline-none focus:z-10 sm:text-sm"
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
				<div class="relative">
					<label for="confirm_password" class="sr-only">Confirm Password</label>
					<input
						id="confirm_password"
						name="confirm_password"
						type={showPassword ? 'text' : 'password'}
						required
						class="input appearance-none rounded-none relative block w-full px-3 py-2 border placeholder-gray-500 rounded-b-md focus:outline-none focus:z-10 sm:text-sm"
						placeholder="Confirm password"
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

			<div class="relative">
				<button
					disabled={isSubmitting}
					type="submit"
					class="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md btn variant-filled"
				>
					Submit
				</button>
			</div>
		</form>

		<div class="text-center">
			<p class="text-sm">
				<a href="/login" class="font-medium">Remember your password? Login here</a>
			</p>
		</div>
	</div>
</div>
