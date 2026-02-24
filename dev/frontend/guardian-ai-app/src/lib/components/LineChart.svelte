<script lang="ts">
	import { onMount } from 'svelte';
	import { Chart, registerables } from 'chart.js';
	import { modeCurrent } from '@skeletonlabs/skeleton';

	let myChart;

	export let labels: string[] = [];
	export let data: number[] = [];
	export let label: string;

	onMount(() => {
		Chart.defaults.color = $modeCurrent ? 'black' : 'white';
		Chart.register(...registerables);
		const context = myChart.getContext('2d');
		const chart = new Chart(context, {
			type: 'line', // Type of chart (e.g., 'line', 'bar', etc.)
			data: {
				labels: labels,
				datasets: [
					{
						label: label,
						data: data,
						backgroundColor: ['rgba(75, 192, 192, 0.2)'],
						borderColor: ['rgba(75, 192, 192, 1)'],
						borderWidth: 1.5
					}
				]
			},
			options: {
				elements: {
					bar: {
						borderWidth: 2
					}
				},
				responsive: true,
				plugins: {
					legend: {
						position: 'right'
					},
					title: {
						display: false,
						text: 'Chart.js Horizontal Bar Chart'
					}
				},
				aspectRatio: 1.5 // Adjusted aspect ratio to make the chart bigger
			}
		});

		return () => {
			chart.destroy();
		};
	});
</script>

<canvas bind:this={myChart} />
