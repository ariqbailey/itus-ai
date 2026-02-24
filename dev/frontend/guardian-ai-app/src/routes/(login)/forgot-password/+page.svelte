<script>
	import { applyAction, enhance } from '$app/forms';
	import { getToastStore } from '@skeletonlabs/skeleton';

	let toastStore = getToastStore();
</script>

<div class="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-md w-full space-y-8">
		<div>
			<h2 class="mt-6 text-center text-3xl font-extrabold">Reset Your Password</h2>
			<p class="mt-2 text-center text-sm text-gray-600">
				Enter your email address and we'll send a link to reset your password.
			</p>
		</div>
		<form
			class="mt-8 space-y-6"
			method="POST"
			use:enhance={() => {
				return async ({ result }) => {
					if (result.type === 'error') {
						toastStore.trigger({
							message: 'Invalid email.',
							background: 'variant-filled-warning'
						});
					} else {
						toastStore.trigger({
							message: 'Password reset request sent. Please check your inbox.',
							background: 'variant-filled-success'
						});
						await applyAction(result);
					}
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
						class="input appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300
                                  placeholder-gray-500 rounded-t-md rounded-b-md focus:outline-none focus:ring
                                  focus:border focus:z-10 sm:text-sm"
						placeholder="Email address"
					/>
				</div>
			</div>
			<div>
				<button
					type="submit"
					class="btn variant-filled group relative w-full flex justify-center py-2 px-4 border border-transparent
                               text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2"
				>
					Send Reset Link
				</button>
			</div>
		</form>
	</div>
</div>
