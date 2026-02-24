import { sentrySvelteKit } from '@sentry/sveltekit';
import { purgeCss } from 'vite-plugin-tailwind-purgecss';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sentrySvelteKit({
			sourceMapsUploadOptions: {
				org: 'itus-ai',
				project: process.env.SENTRY_PROJECT,
				authToken: process.env.SENTRY_AUTH_TOKEN
			}
		}),
		sveltekit(),
		purgeCss({
			safelist: {
				greedy: [/^variant|^border|^rounded|^shadow|^h-|^w-|^text-|^list-/]
			}
		})
	],
	build: {
		sourcemap: true
	}
});
