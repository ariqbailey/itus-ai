<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { pb } from '$lib/pocketbase';
	import { currentUser } from '$lib/stores/users';
	import { formatWebsiteWithProtocol } from '$lib/utils';
	import { FileDropzone, Step, Stepper, getToastStore } from '@skeletonlabs/skeleton';
	import { redirect } from '@sveltejs/kit';
	import debounce from 'lodash.debounce';
	import { AlertCircle, CheckCircle2, Circle, Eye, EyeOff, FileImage } from 'lucide-svelte';

	const toastStore = getToastStore();

	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.{8,})/;

	let showPassword = false;

	let inviteToken: string = '';
	let name: string = '';
	let email: string = '';
	let password: string = '';
	let confirmPassword: string = '';
	let company: string = '';
	let website: string = '';
	let coreServices: string = '';
	let operationalChallenges: string = '';
	let integrationGoals: string = '';

	let step1Locked: boolean = true;
	let step2Locked: boolean = true;

	let nameValid: boolean = true;

	let inviteTokenValid: boolean = false;
	let emailValid: boolean = true;
	let passwordValid: boolean = true;

	let companyValid: boolean = true;

	let logo: FileList;

	async function step1Validator() {
		const fieldsFilled = inviteToken && name && email && password && confirmPassword;
		const passwordsMatch = password === confirmPassword;

		const emailValid = emailRegex.test(email);
		const passwordValid = passwordRegex.test(password);
		const confirmPasswordValid = passwordRegex.test(confirmPassword);

		step1Locked = !(
			fieldsFilled &&
			passwordsMatch &&
			emailValid &&
			passwordValid &&
			confirmPasswordValid &&
			inviteTokenValid
		);
	}

	async function inviteTokenValidator() {
		if (!inviteToken || inviteToken == '') return;

		const response = await fetch(`/register/validate-token/${inviteToken}`);

		if (response.ok) {
			inviteTokenValid = true;
		} else {
			inviteTokenValid = false;
		}
	}

	const debouncedInviteTokenValidator = debounce(inviteTokenValidator, 1000);

	async function submit() {
		const logoUrl = logo && logo[0] ? URL.createObjectURL(logo[0]) : '';

		const formData = new FormData();
		formData.append('invite_token', inviteToken);
		formData.append('name', name);
		formData.append('email', email);
		formData.append('password', password);
		formData.append('company', company);
		formData.append('confirm_password', confirmPassword);
		formData.append('website', formatWebsiteWithProtocol(website));
		formData.append('logo', logo ? logo[0] : '');
		formData.append('coreServices', coreServices);
		formData.append('operationalChallenges', operationalChallenges);
		formData.append('integrationGoals', integrationGoals);

		const result = await fetch('/register', {
			method: 'POST',
			body: formData
		});

		if (result.type === 'error') {
			console.log(result);
			if (result?.error?.message === 'Invalid invite token') {
				toastStore.trigger({
					message: 'Invalid invite token.',
					background: 'variant-filled-error'
				});
			} else if (result?.error?.message === 'Password too weak or email already in use') {
				toastStore.trigger({
					message: 'Password too weak or email already in use.',
					background: 'variant-filled-error'
				});
			} else {
				toastStore.trigger({
					message: 'Something went wrong. If this error persists, please contact support.',
					background: 'variant-filled-error'
				});
			}
		} else {
			try {
				pb.authStore.loadFromCookie(document.cookie);
				// ensure that the model is expanded to include member data
				await pb.collection('users').authRefresh({
					expand: 'member'
				});
				currentUser.set(pb.authStore.record);
				goto('/');
			} catch {
				toastStore.trigger({
					message: 'Something went wrong. If this error persists, please contact support.',
					background: 'variant-filled-error'
				});
			}
		}
	}

	$: {
		inviteToken && debouncedInviteTokenValidator();
	}

	$: {
		name && email && password && confirmPassword;
		step1Validator();
	}

	$: {
		step2Locked = company.length === 0;
	}
</script>

<div class="flex flex-col items-center justify-center min-h-screen">
	<div class="card p-4 max-w-4xl w-full">
		<Stepper on:complete={submit}>
			<!-- <Step locked={false}> -->
			<Step locked={step1Locked}>
				<svelte:fragment slot="header"
					>Welcome to ITUS AI: Your businesses' AI assistant.</svelte:fragment
				>
				<i
					>Empowering your business with AI-driven solutions that prioritize data privacy, enhance
					decision-making transparency, and boost operational efficiency.</i
				>

				<label class="label">
					<span>Invite Token</span>
					<div class="input-group input-group-divider grid-cols-[1fr_auto] rounded-container-token">
						<input
							id="invite_token"
							name="invite_token"
							type="text"
							required
							class="input"
							placeholder="Invite Token"
							bind:value={inviteToken}
							on:blur={() => inviteTokenValidator()}
						/>
						{#if inviteTokenValid === false}
							<!-- svelte-ignore a11y-missing-attribute -->
							<a title="Invite token invalid.">
								<AlertCircle class="h-5 w-5 text-red-500" />
							</a>
						{:else}
							<!-- svelte-ignore a11y-missing-attribute -->
							<a title="Invite token valid.">
								<CheckCircle2 class="h-5 w-5 text-green-500" />
							</a>
						{/if}
					</div>
				</label>
				<!-- {inviteTokenValid === false ? 'input-error' : 'input-success'} -->
				<label class="label">
					<span>Full Name</span>
					<input
						id="name"
						name="name"
						type="text"
						autocomplete="name"
						required
						on:blur={() => (nameValid = name.length > 0)}
						on:input={() => (nameValid = true)}
						class="input rounded-container-token {nameValid === false ? 'input-error' : ''}"
						placeholder="Full Name"
						bind:value={name}
					/>
				</label>
				<label class="label">
					<span>Company Email</span>
					<input
						id="email"
						name="email"
						type="email"
						autocomplete="email"
						required
						on:blur={() => (emailValid = emailRegex.test(email))}
						on:input={() => (emailValid = emailValid ? emailValid : emailRegex.test(email))}
						class="input rounded-container-token {emailValid === false ? 'input-error' : ''}"
						placeholder="Email Address"
						bind:value={email}
					/>
				</label>
				<label class="label relative flex-col">
					<span class="text-left">Password</span>
					<input
						id="password"
						name="password"
						type={showPassword ? 'text' : 'password'}
						autocomplete="new-password"
						required
						class="input rounded-container-token {passwordValid === false ? 'input-error' : ''}"
						placeholder="Password"
						value={password}
						on:blur={() =>
							(passwordValid = passwordRegex.test(password) && password === confirmPassword)}
						on:input={(e) => (password = e?.target?.value)}
					/>
					<button
						type="button"
						on:click={() => (showPassword = !showPassword)}
						class="absolute inset-y-0 right-0 pr-3 pt-6 flex items-center"
					>
						{#if showPassword}
							<EyeOff class="h-5 w-5 text-gray-400" />
						{:else}
							<Eye class="h-5 w-5 text-gray-400" />
						{/if}
					</button>
				</label>
				<label class="label relative flex-col">
					<input
						id="confirm_password"
						name="confirm_password"
						type={showPassword ? 'text' : 'password'}
						autocomplete="new-password"
						required
						class="input rounded-container-token {passwordValid === false ? 'input-error' : ''}"
						placeholder="Confirm Password"
						value={confirmPassword}
						on:blur={() =>
							(passwordValid = passwordRegex.test(password) && password === confirmPassword)}
						on:input={(e) => (confirmPassword = e?.target?.value)}
					/>
					<button
						type="button"
						on:click={() => (showPassword = !showPassword)}
						class="absolute inset-y-0 right-0 pr-3 pb-1 flex items-center"
					>
						{#if showPassword}
							<EyeOff class="h-5 w-5 text-gray-400" />
						{:else}
							<Eye class="h-5 w-5 text-gray-400" />
						{/if}
					</button>
				</label>
				<span class="text-gray-500 text-sm"
					>Use at least 8 characters and include at least one lowercase letter, one uppercase
					letter, one digit.</span
				>
			</Step>
			<Step locked={step2Locked}>
				<!-- <Step locked={false}> -->
				<svelte:fragment slot="header">Account Setup</svelte:fragment>
				<label class="label">
					<span>Business Name</span>
					<input
						id="company"
						name="company"
						type="text"
						required
						class="input rounded-container-token {companyValid === false ? 'input-error' : ''}"
						placeholder="Business Name"
						on:blur={() => (companyValid = company.length > 0)}
						on:input={() => (companyValid = true)}
						bind:value={company}
					/>
				</label>
				<label class="label">
					<span>Business Website</span>
					<div
						class="input-group input-group-divider grid-cols-[auto_1fr_auto] rounded-container-token"
					>
						<div class="input-group-shim">https://</div>
						<input type="url" placeholder="www.example.com" bind:value={website} />
					</div>
				</label>
				<div class="label">
					<span>Company Logo</span>
					<FileDropzone bind:files={logo} name="files">
						<svelte:fragment slot="lead"
							><div class="flex align-center justify-center"><FileImage /></div></svelte:fragment
						>
						<svelte:fragment slot="message"
							><div class="flex justify-center">Upload your company logo here</div></svelte:fragment
						>
						<svelte:fragment slot="meta"
							><div class="flex justify-center">
								Allowed file types: .png, .jpg, .jpeg
							</div></svelte:fragment
						>
					</FileDropzone>
				</div>
				{#if logo && logo.length > 0}
					<div class="mt-2">
						{#each Array.from(logo) as file (file.name)}
							<div class="flex items-center justify-center">
								<img
									src={URL.createObjectURL(file)}
									alt="Uploaded logo"
									class="w-40 h-40 object-contain"
								/>
							</div>
						{/each}
					</div>
				{/if}
			</Step>
			<Step>
				<svelte:fragment slot="header"
					>Buisness Overview and AI Integration Objectives</svelte:fragment
				>
				<i
					>Fill out this optional section for a tailored AI experience. Responses can be updated at
					any time in Admin Settings.</i
				>
				<label class="label">
					<span>Core Services and Audience</span>
					<textarea
						bind:value={coreServices}
						id="core_services"
						class="textarea"
						rows="4"
						placeholder="Can you briefly describe the main services or products you offer and your target audience?"
					/>
				</label>
				<label class="label">
					<span>Operational Challenges</span>
					<textarea
						bind:value={operationalChallenges}
						id="operational_challenges"
						class="textarea"
						rows="4"
						placeholder="What are the primary challenges you face in your day-to-day operations?"
					/>
				</label>
				<label class="label">
					<span>AI Integration Goals</span>
					<textarea
						bind:value={integrationGoals}
						id="integration_goals"
						class="textarea"
						rows="4"
						placeholder="How do you envision AI enhancing your business operations or customer experience?"
					/>
				</label>
			</Step>
			<!-- ... -->
		</Stepper>
	</div>

	<div class="text-center pt-8">
		<p class="text-md">
			<a href="/login" class="font-medium">Already have an account? Sign in here</a>
		</p>
	</div>
</div>
