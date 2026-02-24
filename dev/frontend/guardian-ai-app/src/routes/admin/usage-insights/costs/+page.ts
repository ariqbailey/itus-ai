import { error } from '@sveltejs/kit';

export async function load({ fetch }) {
	try {
		const response = await fetch('/admin/usage-insights', {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			throw new Error('Network response was not ok');
		}

		return {
			props: {
				result: await response.json()
			}
		};
	} catch (e: any) {
		throw error(500, e.message);
	}
}
