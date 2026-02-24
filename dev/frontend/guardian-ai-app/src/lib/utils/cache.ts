import superuserClient from '$lib/server/superuser';

type FeatureFlag = {
	feature: string;
	enabled: boolean;
};

class CacheService {
	private static instance: CacheService;
	private featureFlags: FeatureFlag[] = [];
	private readonly REHYDRATE_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds

	private constructor() {
		this.rehydrateFeatureFlags();
		setInterval(() => this.rehydrateFeatureFlags(), this.REHYDRATE_INTERVAL);
	}

	public static getInstance(): CacheService {
		if (!CacheService.instance) {
			CacheService.instance = new CacheService();
		}
		return CacheService.instance;
	}

	public async ensureHydrated(): Promise<void> {
		if (this.featureFlags.length === 0) {
			await this.rehydrateFeatureFlags();
		}
	}

	private async rehydrateFeatureFlags(): Promise<void> {
		const fetchedFeatureFlags: FeatureFlag[] = await this.fetchFeatureFlagsFromServer();
		this.featureFlags = fetchedFeatureFlags;
	}

	private async fetchFeatureFlagsFromServer(): Promise<FeatureFlag[]> {
		const featureFlags = await superuserClient.collection('features').getFullList();

		return featureFlags.map((featureFlag) => ({
			feature: featureFlag.feature,
			enabled: featureFlag.enabled
		}));
	}

	public getFeatureFlags(): FeatureFlag[] {
		return this.featureFlags;
	}

	public getFeatureFlag(feature: string): boolean {
		const featureFlag = this.featureFlags.find((flag) => flag.feature === feature);
		return featureFlag ? featureFlag.enabled : false;
	}

	public static isFeatureEnabled(feature: string): boolean {
		return CacheService.getInstance().getFeatureFlag(feature);
	}
}

export default CacheService;
