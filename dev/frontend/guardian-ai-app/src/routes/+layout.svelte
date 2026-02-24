<script lang="ts">
	import '../app.postcss';

	import {
		LightSwitch,
		Modal,
		Toast,
		autoModeWatcher,
		initializeStores
	} from '@skeletonlabs/skeleton';
	import { computePosition, autoUpdate, offset, shift, flip, arrow } from '@floating-ui/dom';
	import { storePopup } from '@skeletonlabs/skeleton';
	import type { AfterNavigate } from '@sveltejs/kit';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import posthog from 'posthog-js';

	storePopup.set({ computePosition, autoUpdate, offset, shift, flip, arrow });

	initializeStores();

	afterNavigate((params: AfterNavigate) => {
		const isNewPage = params.from?.url.pathname !== params.to?.url.pathname;
		const elemPage = document.querySelector('#page');
		if (isNewPage && elemPage !== null) {
			elemPage.scrollTop = 0;
		}
	});

	onMount(() => {
		posthog.init('phc_q6ybXNtb8ercFm75g0gA04O6w2hGkUKFWcP07s05i7h', {
			api_host: 'https://mangoes.itus.ai',
			person_profiles: 'identified_only' // or 'always' to create profiles for anonymous users as well
		});
	});
</script>

<div class="hidden">
	<LightSwitch />
</div>

<svelte:head>{@html '<script>(' + autoModeWatcher.toString() + ')();</script>'}</svelte:head>

<Modal />
<Toast />
<slot />
