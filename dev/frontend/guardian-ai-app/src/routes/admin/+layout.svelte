<script lang="ts">
	// Floating UI for Popups
	import { currentUser } from '$lib/stores/users';
	import { getInitials, isNullOrEmpty } from '$lib/utils';
	import { ChevronDown, Eye, Filter, Flag, FolderKanban, Settings, Users } from 'lucide-svelte';
	import { base } from '$app/paths';
	import { AppBar, AppShell, Avatar, popup, LightSwitch } from '@skeletonlabs/skeleton';
</script>

<!-- svelte-ignore empty-block -->
<AppShell>
	<svelte:fragment slot="header">
		<AppBar shadow="shadow-2xl">
			<svelte:fragment slot="lead">
				<div class="flex items-center">
					<a href="/" class="flex items-center">
						<img src="{base}/images/icon.png" alt="" class="h-12 pr-2" />
						<h2 class="h2">ITUS AI</h2>
					</a>
				</div>
			</svelte:fragment>
			<svelte:fragment slot="trail">
				<!-- Activity -->
				<div>
					<!-- trigger -->
					<button
						class="btn hover:variant-soft-tertiary"
						use:popup={{ event: 'click', target: 'activity', placement: 'bottom' }}
					>
						<span>Activity</span>
						<ChevronDown class="w-6 h-6" />
					</button>
					<!-- popup -->
					<div class="card p-4 w-60 shadow-xl" data-popup="activity">
						<nav class="list-nav">
							<ul>
								<li>
									<a href="/admin/activity-log" class="hover:variant-soft-tertiary">
										<span><FolderKanban class="w-6 h-6" /></span>
										<span>Actvity Log</span>
									</a>
								</li>
								<li>
									<a href="/admin/flagged-conversations" class="hover:variant-soft-tertiary">
										<span><Flag class="w-6 h-6" /></span>
										<span>Flagged Chats</span>
									</a>
								</li>
								<li>
									<a href="/admin/rule-management" class="hover:variant-soft-tertiary">
										<span><Filter class="w-6 h-6" /></span>
										<span>Rule Management</span>
									</a>
								</li>
							</ul>
						</nav>
					</div>
				</div>

				<!-- Usage Insights -->
				<div>
					<!-- trigger -->
					<a href="/admin/usage-insights/users" class="btn hover:variant-soft-tertiary">
						<span>Usage Insights</span>
						<!-- <ChevronDown class="w-6 h-6" /> -->
					</a>
					<!-- popup -->
					<!-- <div class="card p-4 w-60 shadow-xl" data-popup="usage-insights">
						<nav class="list-nav">
							<ul>
								<li>
									<a href="/admin/usage-insights/users">
										<span><Eye class="w-6 h-6" /></span>
										<span>Usage Insights</span>
									</a>
								</li>
							</ul>
						</nav>
					</div> -->
				</div>

				<!-- User Management -->
				<div>
					<!-- trigger -->
					<a href="/admin/user-management" class="btn hover:variant-soft-tertiary">
						<span>User Management</span>
						<!-- <ChevronDown class="w-6 h-6" /> -->
					</a>
					<!-- popup -->
					<!-- <div class="card p-4 w-60 shadow-xl" data-popup="user-management">
						<nav class="list-nav">
							<ul>
								<li>
									<a href="/admin/user-management">
										<span><Users class="w-6 h-6" /></span>
										<span>User Management</span>
									</a>
								</li>
							</ul>
						</nav>
					</div> -->
				</div>

				<!-- Admin Settings -->
				<div>
					<!-- trigger -->
					<a href="/admin/settings/ai-settings" class="btn hover:variant-soft-tertiary">
						<span>Admin Settings</span>
						<!-- <ChevronDown class="w-6 h-6" /> -->
					</a>
					<!-- popup -->
					<!-- <div class="card p-4 w-60 shadow-xl" data-popup="admin-settings">
						<nav class="list-nav">
							<ul>
								<li>
									<a href="/admin/settings/ai-settings">
										<span><Settings class="w-6 h-6" /></span>
										<span>Admin Settings</span>
									</a>
								</li>
							</ul>
						</nav>
					</div> -->
				</div>

				<a href="/app/chat" class="btn variant-filled">Chat Page</a>

				{#if $currentUser}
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
									<li class="pt-2">
										<a href="/app/settings/user-profile" class="text-token">User Settings</a>
									</li>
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
					<Avatar
						initials={getInitials($currentUser?.expand?.member?.name)}
						width="w-12"
						background="bg-tertiary-500"
					/>
				{/if}
			</svelte:fragment>
		</AppBar>
	</svelte:fragment>

	<div class="w-full h-full">
		<slot />
	</div>
</AppShell>

<style>
	@font-face {
		font-family: 'DIN Alternate Bold';
		font-style: normal;
		font-weight: normal;
		src: local('/fonts/DIN Alternate Bold'), url('/fonts/DINAlternate-Bold.woff') format('woff');
	}

	h2 {
		font-family: 'DIN Alternate Bold';
	}
</style>
