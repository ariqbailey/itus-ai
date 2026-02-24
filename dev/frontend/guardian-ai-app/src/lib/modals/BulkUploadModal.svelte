<script lang="ts">
	import Papa from 'papaparse';
	import ExcelJS from 'exceljs';

	// Props
	/** Exposes parent props to this component. */
	export let parent: any;

	// Stores
	import {
		FileButton,
		getModalStore,
		getToastStore,
		Paginator,
		type PaginationSettings
	} from '@skeletonlabs/skeleton';
	const modalStore = getModalStore();
	const toastStore = getToastStore();

	// We've created a custom submit function to pass the response and close the modal.
	async function onFormSubmit() {
		if ($modalStore[0].response && usersToDisplay) $modalStore[0].response(usersToDisplay);
		modalStore.close();
	}

	// let users: BulkUploadUser[] = [
	// 	{ name: "John Doe", email: "john.doe@gmail.com", tags: ["CS101"], role: "admin" },
	// 	{ name: "Jane Doe", email: "jane.doe@gmail.com", tags: ["CS102"], role: "member" },
	// ];

	let users: BulkUploadUser[] = [];
	let usersToDisplay: BulkUploadUser[] = [];
	let firstRowHeaders: boolean = true;

	let paginationSettings = {
		page: 0,
		limit: 5,
		size: 0,
		amounts: [1, 2, 5, 10]
	} satisfies PaginationSettings;

	$: usersToDisplay = firstRowHeaders ? users.slice(1) : users;

	$: paginationSettings = {
		...paginationSettings,
		size: usersToDisplay?.length ?? 0
	};

	$: paginatedSource = usersToDisplay.slice(
		paginationSettings.page * paginationSettings.limit,
		paginationSettings.page * paginationSettings.limit + paginationSettings.limit
	);

	enum Columns {
		Name,
		Email,
		Tags,
		Role
	}

	let files: FileList;

	async function handleFileUpload() {
		if (files?.length > 1) {
			toastStore.trigger({
				message: 'You can only upload one file at a time.',
				background: 'variant-filled-warning'
			});
			return;
		}

		const file: File = files[0];
		const reader: FileReader = new FileReader();

		reader.onload = async function (e: ProgressEvent<FileReader>) {
			const buffer: ArrayBuffer = e?.target?.result as ArrayBuffer;
			if (file.name.endsWith('.csv')) {
				const csvData: string = new TextDecoder('utf-8').decode(buffer);
				const results: Papa.ParseResult<object> = Papa.parse(csvData, { header: false });
				populateUserData(results.data as any[]);
			} else if (file.name.endsWith('.xlsx')) {
				const workbook: ExcelJS.Workbook = new ExcelJS.Workbook();
				await workbook.xlsx.load(buffer);
				const worksheet: ExcelJS.Worksheet = workbook.worksheets[0];
				const rows: (number | string)[][] = [];
				worksheet.eachRow((row: ExcelJS.Row, rowNumber: number) => {
					const rowData: (number | string)[] = [];
					row.eachCell((cell: ExcelJS.Cell, colNumber: number) => {
						rowData.push(cell.text);
					});
					rows.push(rowData);
				});
				populateUserData(rows as any[]);
			}
		};

		reader.readAsArrayBuffer(file);
	}

	function populateUserData(data: any[]) {
		users = data.map((row: any) => {
			let role;
			if (!row[Columns.Role] || row[Columns.Role] === '' || row[Columns.Role] === undefined) {
				role = 'member';
			} else {
				role = row[Columns.Role].toLowerCase() === 'admin' ? 'admin' : 'member';
			}

			return {
				name: row[Columns.Name],
				email: row[Columns.Email],
				tags: row[Columns.Tags]?.split(',') ?? [],
				role: role
			};
		});
	}

	// Base Classes
	const cBase = 'card p-4 w-modal shadow-xl space-y-4';
	const cHeader = 'text-2xl font-bold';
	const cForm = 'border border-surface-500 p-4 space-y-4 rounded-container-token';
</script>

<!-- @component This example creates a simple form modal. -->

{#if $modalStore[0]}
	<div class="modal-example-form {cBase}">
		<header class={cHeader}>{$modalStore[0].title ?? '(title missing)'}</header>
		<article>{$modalStore[0].body ?? '(body missing)'}</article>
		<!-- Enable for debugging: -->
		<form class="modal-form {cForm}">
			<FileButton name="files" accept=".csv,.xlsx" bind:files on:change={handleFileUpload} />
			{#if files}
				<!-- <span>Selected file: {#each Array.from(files) as file}{file.name} {/each}</span> -->
				<hr />
				<div class="flex items-center">
					<input
						type="checkbox"
						id="first-row-headers"
						bind:checked={firstRowHeaders}
						class="mr-2"
					/>
					<span>First Row of Sheet is Headers</span>
				</div>
			{/if}

			{#if usersToDisplay && usersToDisplay.length > 0}
				<div class="card p-2">
					<!-- Native Table Element -->
					<table class="table table-compact">
						<thead>
							<tr>
								<th>Name</th>
								<th>Email</th>
								<th>Tags</th>
								<th>Role</th>
							</tr>
						</thead>
						<tbody>
							{#each paginatedSource as row, i}
								<tr>
									<td>{row.name}</td>
									<td>{row.email}</td>
									<td>{row.tags}</td>
									<td>{row.role}</td>
								</tr>
							{/each}
						</tbody>
					</table>
					<Paginator
						class="pt-2"
						bind:settings={paginationSettings}
						showFirstLastButtons={true}
						showPreviousNextButtons={true}
					/>
				</div>
			{/if}
		</form>
		<!-- prettier-ignore -->
		<footer class="modal-footer {parent.regionFooter}">
        <button class="btn {parent.buttonNeutral}" on:click={parent.onClose}>{parent.buttonTextCancel}</button>
        <button class="btn {parent.buttonPositive}" on:click={onFormSubmit}>Submit Form</button>
    </footer>
	</div>
{/if}
