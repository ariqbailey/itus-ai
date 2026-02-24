import { sequence } from '@sveltejs/kit/hooks';
import * as Sentry from '@sentry/sveltekit';
import { redirect, type Handle } from '@sveltejs/kit';
import { PUBLIC_CURRENT_ENV, PUBLIC_POCKETBASE_URL, PUBLIC_SENTRY_DSN } from '$env/static/public';
import PocketBase from 'pocketbase';

Sentry.init({
	dsn: PUBLIC_SENTRY_DSN,
	tracesSampleRate: 1,
	enabled: PUBLIC_CURRENT_ENV === 'prod'
});

export const handle: Handle = sequence(Sentry.sentryHandle(), async ({ event, resolve }) => {
	const pb = new PocketBase(PUBLIC_POCKETBASE_URL);
	// load the store data from the request cookie string
	pb.authStore.loadFromCookie(event.request.headers.get('cookie') || '');

	try {
		// get an up-to-date auth store state by verifying and refreshing the loaded auth model (if any)
		if (pb.authStore.isValid) {
			await pb.collection('users').authRefresh({
				expand: 'member'
			});
		}
	} catch (_) {
		// clear the auth store on failed refresh
		pb.authStore.clear();
	}

	event.locals.pb = pb;
	event.locals.user = pb.authStore.record;

	// redirect to login if user is not authenticated for admin, app routes
	const path = event.url.pathname;
	const protectedPaths = ['/admin', '/app', '/api'];
	const excludedProtectedPaths = ['app/settings/data-feeds'];

	// redirecting unlogged in user to login page
	if (
		!pb.authStore.record &&
		!excludedProtectedPaths.some((p) => path.startsWith(p)) &&
		protectedPaths.some((p) => path.startsWith(p))
	) {
		if (path.startsWith('/login')) {
			throw redirect(302, `/login`);
		}

		const fromUrl = event.url.pathname;
		throw redirect(302, `/login?redirectTo=${fromUrl}`);
	}

	// redirecting non-admin user to app page
	const member = pb?.authStore?.record?.expand?.member;
	if (path.startsWith('/admin') && !member && !member?.isAdmin) {
		throw redirect(302, `/app/chat`);
	}

	const response = await resolve(event);

	// send back the default 'pb_auth' cookie to the client with the latest store state
	const isProd = PUBLIC_CURRENT_ENV === 'prod' ? true : false;
	if (pb.authStore.isValid && pb.authStore.record) {
		response.headers.set(
			'set-cookie',
			pb.authStore.exportToCookie({ httpOnly: false, secure: isProd })
		);
	}

	return response;
});
export const handleError = Sentry.handleErrorWithSentry();
