<script lang="ts">
	import RuleModal from '$lib/modals/RuleModal.svelte';
	import { pb } from '$lib/pocketbase';
	import { ruleModalData } from '$lib/stores/modalData';
	import { currentUser } from '$lib/stores/users';
	import { getThirtyDaysAgo } from '$lib/utils';
	import {
		Paginator,
		Table,
		type PaginationSettings,
		getToastStore,
		type ModalComponent,
		type ModalSettings,
		getModalStore
	} from '@skeletonlabs/skeleton';
	import { FileText, Plus } from 'lucide-svelte';
	import { onMount } from 'svelte';
	import debounce from 'lodash.debounce';
	import RuleTemplateSelectorModal from '$lib/modals/RuleTemplateSelectorModal.svelte';

	// Imports
	const toastStore = getToastStore();
	const modalStore = getModalStore();

	// Utility functions

	async function getKeywordsForRule(id: string) {
		try {
			const response = await pb.collection('flags').getOne(id, { requestKey: null });
			return response.keywords;
		} catch (error) {
			console.log(error);
			// make a toast
			toastStore.trigger({
				message: 'Error retrieving keywords for rule.',
				background: 'variant-filled-error'
			});
		}
	}

	async function getCompany(): Promise<string> {
		if ($currentUser && $currentUser.member) {
			return await pb
				.collection('members')
				.getOne($currentUser.member, { requestKey: null })
				.then((response) => response.company);
		}
		return '';
	}

	let company = '';

	// Loading and reactivity
	onMount(() => {
		getRuleManagementData(ruleManagementPage, ruleManagementLimit, ruleManagementFilter).then();
		getCompany().then((response) => {
			company = response;
		});
	});

	let ruleManagementDataDebounced = debounce(
		(page, limit, filter) => getRuleManagementData(page, limit, filter),
		300
	);
	$: ruleManagementDataDebounced(ruleManagementPage, ruleManagementLimit, ruleManagementFilter);

	// Modals
	async function openCreateRuleModal(meta: any) {
		$ruleModalData = {
			name: '',
			id: '',
			description: '',
			keywords: []
		};
		createRuleModal();
	}

	async function openCreateFromTemplateModal(meta: any) {
		createFromTemplateModal();
	}

	async function openRuleModal(meta: any) {
		let keywords = await getKeywordsForRule(meta.detail[4]);
		$ruleModalData = {
			name: meta.detail[0],
			id: meta.detail[4],
			description: meta.detail[1],
			keywords: keywords ?? []
		};
		ruleModal();
	}

	function createFromTemplateModal(): void {
		const c: ModalComponent = { ref: RuleTemplateSelectorModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Create Rule from Template',
			body: 'Initiate your rule with a template from the selection below.',
			response: (r) => {
				if (r && (r as TemplateRule)) {
					$ruleModalData = {
						name: r.name,
						id: r.id,
						description: r.errorMessage,
						keywords: r.keywords ?? []
					};
					createRuleModal();
				}
			}
		};
		modalStore.trigger(modal);
	}

	function createRuleModal(): void {
		const c: ModalComponent = { ref: RuleModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Create Rule',
			body: 'Complete the form below and then press submit.',
			response: (r) => {
				if (r) {
					try {
						pb.collection('flags')
							.create({
								name: r.name,
								company: company,
								keywords: r.keywords,
								errorMessage: r.description
							})
							.then((_) => {
								getRuleManagementData(
									ruleManagementPage,
									ruleManagementLimit,
									ruleManagementFilter
								);
							});
					} catch {
						toastStore.trigger({
							message: 'Error creating rule.',
							background: 'variant-filled-error'
						});
					}
				}
				$ruleModalData = {
					name: '',
					id: '',
					description: '',
					keywords: []
				};
			}
		};
		modalStore.trigger(modal);
	}

	function ruleModal(): void {
		const c: ModalComponent = { ref: RuleModal };
		const modal: ModalSettings = {
			type: 'component',
			component: c,
			title: 'Update Rule',
			body: 'Complete the form below and then press submit.',
			response: (r) => {
				if (r) {
					console.log(r);
					try {
						pb.collection('flags')
							.update(
								r.id,
								{
									name: r.name,
									keywords: r.keywords,
									errorMessage: r.description
								},
								{ requestKey: null }
							)
							.then((response) => {
								ruleManagementDataWithID = ruleManagementDataWithID.map((rule) => {
									if (rule[4] === r.id) {
										return { ...rule, ...r };
									}
									return rule;
								});
								ruleManagementData = ruleManagementData.map((rule) => {
									if (rule[4] === r.id) {
										return { ...rule, ...r };
									}
									return rule;
								});
								ruleManagementData = ruleManagementData;
								ruleManagementDataWithID = ruleManagementDataWithID;
								getRuleManagementData(
									ruleManagementPage,
									ruleManagementLimit,
									ruleManagementFilter
								);
							});
					} catch {
						toastStore.trigger({
							message: 'Error updating rule.',
							background: 'variant-filled-error'
						});
					}
				}
				$ruleModalData = {
					name: '',
					id: '',
					description: '',
					keywords: []
				};
			}
		};
		modalStore.trigger(modal);
	}

	// Rule Managment Table
	let ruleManagementData = [['Loading', 'Loading', 'Loading', 'Loading']];
	let ruleManagementDataWithID: [any, any, any, any, string][] = [];
	let ruleManagementPage = 0;
	let ruleManagementLimit = 5;
	let ruleManagementFilter = '';

	let ruleManagementPaginationSettings = {
		page: ruleManagementPage,
		limit: ruleManagementLimit,
		size: ruleManagementLimit,
		amounts: [5, 10, 25, 50, 100]
	} satisfies PaginationSettings;

	function onRuleManagementPageChange(e: CustomEvent): void {
		ruleManagementPage = e.detail;
	}

	function onRuleManagementAmountChange(e: CustomEvent): void {
		ruleManagementLimit = e.detail;

		// reset page to 0 when changing amount
		ruleManagementPage = 0;
		ruleManagementPaginationSettings.page = 0;
	}

	// Data for Rule Management Table
	async function getRuleManagementData(page: number, limit: number, filter: string) {
		try {
			filter = `(name ~ "${filter}") || (errorMessage ~ "${filter}")`;
			const response = await pb.collection('flags').getList(page + 1, limit, {
				sort: '-created',
				filter: filter,
				requestKey: null
			});

			ruleManagementPaginationSettings.size = response.totalItems;

			ruleManagementData = response.items.map((item) => [
				item.name,
				item.errorMessage,
				item.keywords.length,
				'...'
			]);
			ruleManagementDataWithID = response.items.map((item) => [
				item.name,
				item.errorMessage,
				item.keywords.length,
				'...',
				item.id
			]);

			// get count for each rule
			for (let i = 0; i < ruleManagementDataWithID.length; i++) {
				ruleManagementData[i][3] = String(
					(await getThirtyDayCountForRule(ruleManagementDataWithID[i][4])) ?? '-1'
				);
				ruleManagementDataWithID[i][3] = ruleManagementData[i][3];
			}
		} catch (error) {
			// make a toast
			toastStore.trigger({
				message: 'Error retrieving rules.',
				background: 'variant-filled-error'
			});
		}
	}

	async function getThirtyDayCountForRule(flag: string) {
		try {
			const response = await pb.collection('flaggedMessages').getList(1, 1, {
				sort: '+created',
				filter: `"${flag}" = flag.id && created > "${getThirtyDaysAgo()}"`,
				requestKey: null
			});

			return response.totalItems;
		} catch {
			toastStore.trigger({
				message: 'Error retrieving count for rule.',
				background: 'variant-filled-error'
			});
		}
	}
</script>

<div class="p-8">
	<div class="card p-4 shadow-2xl">
		<h3 class="h3 pb-2">
			<div class="flex justify-between">
				<div class="text-left">Rule Management</div>
				<div class="text-right">
					<div class="flex justify-between">
						<button class="btn variant-filled-tertiary mr-3" on:click={openCreateRuleModal}>
							<Plus class="mr-2" /> Rule from Scratch
						</button>
						<button class="btn variant-filled-tertiary mr-3" on:click={openCreateFromTemplateModal}>
							<FileText class="mr-2" /> Rule from Template
						</button>
						<input
							class="input"
							type="text"
							placeholder="Search"
							bind:value={ruleManagementFilter}
						/>
					</div>
				</div>
			</div>
		</h3>
		<hr class="p-2" />
		<Table
			class="pb-4"
			source={{
				head: ['Rule Name', 'Rule Message', 'Number of Keywords', 'Times Flagged in Last 30 days'],
				body: ruleManagementData,
				meta: ruleManagementDataWithID
			}}
			on:selected={openRuleModal}
			interactive={true}
		/>
		<Paginator
			bind:settings={ruleManagementPaginationSettings}
			on:page={onRuleManagementPageChange}
			on:amount={onRuleManagementAmountChange}
			showFirstLastButtons={false}
			showPreviousNextButtons={true}
		/>
	</div>
</div>
