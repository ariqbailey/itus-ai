import CacheService from '$lib/utils/cache';

await CacheService.getInstance().ensureHydrated();
