<script lang="ts">
	// Floating UI for Popups
	import { getInitials, isNullOrEmpty } from '$lib/utils';
	import { base } from '$app/paths';
	import { popup, LightSwitch, Avatar } from '@skeletonlabs/skeleton';
	import { currentUser } from '$lib/stores/users';
</script>

<div class="h-full w-full">
	<header class="bg-surface-100-800-token flex justify-between items-center p-4 shadow-2xl">
		<div class="flex items-center">
			<a href="/" class="flex items-center">
				<img src="{base}/images/icon.png" alt="" class="h-12 pr-2" />
				<!-- <img src="{base}/images/name.png" alt="" class="h-10"> -->
				<h2 class="h2">ITUS AI</h2>
			</a>
		</div>
		<div class="flex items-center space-x-4">
			<!-- could be sped up by caching -->
			<!-- svelte-ignore empty-block -->
			{#if $currentUser}
				<a href="/app/chat" class="btn variant-filled">Chat Page</a>
				<!-- svelte-ignore empty-block -->
				<button
					class="btn p-0 m-0 [&>*]:pointer-events-none"
					use:popup={{
						event: 'click',
						target: 'profile',
						placement: 'bottom',
						middleware: { shift: { padding: 20 } }
					}}
				>
					<div class="relative inline-block">
						{#if isNullOrEmpty($currentUser?.expand?.member?.role) || isNullOrEmpty($currentUser?.expand?.member?.department)}
							<span class="badge-icon variant-filled-warning absolute -top-0 -right-0 z-10" />
						{/if}
						<Avatar
							initials={getInitials($currentUser?.expand?.member?.name)}
							width="w-12"
							background="bg-tertiary-500"
						/>
					</div>
				</button>
				<div class="z-10" data-popup="profile">
					<div class="card p-1 shadow-xl flex flex-col variant-surface">
						<div class="list-nav">
							<ul class="list">
								<li class="py-2">
									<form action="/logout" method="POST">
										<button type="submit" class="">Log out</button>
									</form>
								</li>
								<hr />
								<li class="flex justify-between p-4">
									<div>Mode</div>
									<div>
										<LightSwitch />
									</div>
								</li>
							</ul>
						</div>
					</div>
				</div>
			{:else}
				<Avatar width="w-12" background="bg-tertiary-500" />
			{/if}
		</div>
	</header>

	<slot />
</div>
