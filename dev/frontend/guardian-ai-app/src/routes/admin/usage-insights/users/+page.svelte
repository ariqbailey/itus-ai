<script lang="ts">
	import HorizontalBarChart from '$lib/components/HorizontalBarChart.svelte';
	import LineChart from '$lib/components/LineChart.svelte';

	export let data;

	const userActivityBreakdown = {
		dateLabels: data.props.result.userKeys ?? [],
		dataValues: data.props.result.userMessagesSent ?? [],
		label: 'Messages Sent',
		title: 'User Activity Breakdown'
	};

	const keywordBreakdown = {
		dateLabels: data.props.result.keywordKeys ?? [],
		dataValues: data.props.result.keywordsTriggered ?? [],
		label: 'Times Caught',
		title: 'Keyword Breakdown'
	};

	const messages = {
		labels: data.props.result.dateKeys ?? [],
		data: data.props.result.dailyMessagesSent ?? [],
		title: 'User Activity Breakdown',
		label: 'Daily Messages Sent'
	};
</script>

<div class="flex flex-col p-4">
	<div class="flex justify-between px-4">
		<div class="text-left">
			<div class="h4">In the last 30 days</div>
		</div>
		<div class="text-right">
			<div class="text-gray-500 pr-2">Data is updated nightly</div>
		</div>
	</div>
	<div class="flex">
		<div class="card p-4 m-4 w-3/5 h-auto shadow-2xl">
			<div class="flex flex-col h-full">
				<div class="h2 text-center">Daily Messages Sent</div>
				<div class="flex justify-center">
					<LineChart {...messages} />
				</div>
			</div>
		</div>
		<div class="grid grid-cols-2 gap-4 w-2/5">
			<div class="card p-4 m-4 flex justify-center items-center shadow-2xl">
				<div class="flex flex-col">
					<div class="h2 text-center">Active Users</div>
					<br />
					<div class="h3 text-center">
						{data.props.result.userKeys.length ?? 0}
					</div>
				</div>
			</div>
			<div class="card p-4 m-4 flex justify-center items-center shadow-2xl">
				<div class="flex flex-col">
					<div class="h2 text-center">Messages Sent</div>
					<br />
					<div class="h3 text-center">
						{data.props.result.ThirtyDayMessagesSent ?? 0}
					</div>
				</div>
			</div>
			<div class="card p-4 m-4 flex justify-center items-center shadow-2xl">
				<div class="flex flex-col">
					<div class="h2 text-center">Average Daily Messages</div>
					<br />
					<div class="h3 text-center">
						{Math.round((data.props.result.ThirtyDayMessagesSent ?? 0) / 30)}
					</div>
				</div>
			</div>
			<div class="card p-4 m-4 flex justify-center items-center shadow-2xl">
				<div class="flex flex-col">
					<div class="h2 text-center">Flags Triggered</div>
					<br />
					<div class="h3 text-center">
						{data.props.result.ThirtyDayFlagsTriggered ?? 0}
					</div>
				</div>
			</div>
		</div>
	</div>
	<div class="flex justify-between">
		<div class="card p-4 m-4 w-1/2">
			<div class="flex flex-col h-auto shadow-2xl">
				<div class="h2 text-center">User Activity Breakdown</div>
				<div>
					<HorizontalBarChart {...userActivityBreakdown} />
				</div>
			</div>
		</div>
		<div class="card p-4 m-4 w-1/2">
			<div class="flex flex-col h-auto shadow-2xl">
				<div class="h2 text-center">Keyword Breakdown</div>
				<div>
					<HorizontalBarChart {...keywordBreakdown} />
				</div>
			</div>
		</div>
	</div>
</div>
