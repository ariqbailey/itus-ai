<script lang="ts">
	import BarChart from '$lib/components/BarChart.svelte';

	export let data;

	// console.log(data.props.result)
	// console.log(data.props.result.dailyCost)
	const apiGraph = {
		dateLabels: data.props.result.dateKeys ?? [],
		dataValues: data.props.result.dailyCost ?? [],
		label: 'Daily Cost'
	};
</script>

<!-- <div class="card p-4 m-4 mt-4">
    <div class="flex justify-between">
        <h3 class="h3">User Metrics</h3>
        <div class="text-gray-500 pr-2">Data is updated nightly</div>
    </div>
    <hr class="my-4">
    <div class="flex justify-center items-center">
        <div class="card p-4 mx-12 bg-surface-200-700-token rounded-container-token">
            {data.props.result.ThirtyDayMessagesSent} messages sent in the last 30 days
        </div>
        <div class="card p-4 mx-12 bg-surface-200-700-token rounded-container-token w-1/3">
            <BarChart {...userMetrics}/>
        </div>
    </div>
</div> -->

<div class="card p-4 m-4 mt-8">
	<div class="flex justify-between">
		<h3 class="h3">Daily Usage Costs</h3>
		<div class="text-gray-500 pr-2">Data is updated nightly</div>
	</div>
	<hr class="my-4" />
	<div class="flex justify-center items-center">
		<div class="card p-4 mx-12 bg-surface-200-700-token rounded-container-token">
			${parseFloat(data.props.result.ThirtyDayCost).toFixed(2)} USD spent in the last 30 days
		</div>
		<div class="card p-4 mx-12 bg-surface-200-700-token rounded-container-token w-1/3">
			<BarChart {...apiGraph} />
		</div>
	</div>
</div>
