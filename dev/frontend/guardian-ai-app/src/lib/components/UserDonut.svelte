<script lang="ts">
	import { quantize, interpolatePlasma, pie, arc } from 'd3';

	export let donutData: any[] = [];

	const width = 400; // the outer width of the chart, in pixels
	const height = width; // the outer height of the chart, in pixels
	const percent = false; // format values as percentages (true/false)
	const fontSize = 15; // the font size of the x and y values
	const strokeWidth = 1; // the width of stroke separating wedges
	const strokeLinejoin = 'round'; // line join style of stroke separating wedges
	const outerRadius = Math.min(width, height) * 0.5 - 60; // the outer radius of the circle, in pixels
	const innerRadius = 65; // the inner radius of the chart, in pixels
	const labelPosition = 0.3; // the position of the label offset from center
	const labelRadius = innerRadius * labelPosition + outerRadius * 0.6; // center radius of labels
	const strokeColorWOR = 'white'; //stroke color when inner radius is greater than 0
	const strokeColorWIR = 'none'; //stroke color when inner radius is 0
	const stroke = innerRadius > 0 ? strokeColorWIR : strokeColorWOR; // stroke separating widths
	const padAngle = stroke === 'none' ? 1 / outerRadius : 0; // angular separation between wedges

	let x = Object.keys(donutData[0])[0]; // given d in data, returns the (ordinal) x-value
	let y = Object.keys(donutData[0])[1]; // given d in data, returns the (quantitative) y-value
	let xVals = donutData.map((el: any) => el[x]);
	let yVals = donutData.map((el: any) => Number(el[y]));

	if (percent) {
		const total = yVals.reduce((a, b) => a + b, 0);
		yVals = yVals.map((el) => el / total);
	}
	let iVals = donutData.map((el, i) => i);

	// colors can be adjusted manually by creating a color array which length matches length of data set.
	// let donutColors: any[] = ["royalblue", "white"];
	let donutColors: any[] = ['white', 'royalblue'];

	let wedges = pie()
		.padAngle(padAngle)
		.sort(null)
		.value((i: any) => yVals[i])(iVals);

	const arcPath = arc().innerRadius(innerRadius).outerRadius(outerRadius);

	const arcLabel = arc().innerRadius(labelRadius).outerRadius(labelRadius);
</script>

<svg {width} {height} viewBox="{-width / 2} {-height / 2} {width} {height}">
	{#each wedges as wedge, i}
		<path
			fill={donutColors[i]}
			d={arcPath(wedge)}
			{stroke}
			stroke-width={strokeWidth}
			stroke-linejoin={strokeLinejoin}
		/>
		<g text-anchor="middle" transform="translate({arcLabel.centroid(wedge)})">
			<text font-size={fontSize}>
				<tspan font-weight="bold">{xVals[i]}</tspan>
				<tspan x="0" dy="1.1em"
					>{percent ? `${(yVals[i] * 100).toFixed(2)}%` : yVals[i].toLocaleString('en-US')}</tspan
				>
			</text>
		</g>
	{/each}
</svg>
