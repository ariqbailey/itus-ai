import { join } from 'path';
import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';
import { skeleton } from '@skeletonlabs/tw-plugin';

export default {
	darkMode: 'class',
	content: [
		'./src/**/*.{html,js,svelte,ts}',
		join(require.resolve('@skeletonlabs/skeleton'), '../**/*.{html,js,svelte,ts}')
	],
	theme: {
		extend: {
			height: {
				'95screen': '95vh',
				'90screen': '90vh',
				'89screen': '89vh',
				'88screen': '88vh',
				'87screen': '87vh',
				'85screen': '85vh',
				'81screen': '81vh',
				'80screen': '80vh',
				'75screen': '75vh',
				'70screen': '70vh'
			}
		}
	},
	plugins: [
		forms,
		typography,
		skeleton({
			themes: {
				preset: [
					{
						name: 'wintry',
						enhancements: true
					}
				]
			}
		})
	],
	safelist: [
		'variant-soft-error',
		'variant-soft-primary',
		'border',
		'border-surface-500',
		'rounded-container-token',
		'h-70screen',
		'w-2/3',
		'text-surface-400',
		'list-disc',
		'list-inside',
		'list-decimal'
	]
} satisfies Config;
