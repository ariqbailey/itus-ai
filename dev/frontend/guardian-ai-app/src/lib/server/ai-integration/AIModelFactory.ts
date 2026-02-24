import CacheService from '$lib/utils/cache';
import { GPTModel } from './GPTModel';
import { GraphlitHybridModel } from './GraphlitHybridModel';

export class AIModelFactory {
	static createAIModel(modelType: string, chatHasDocuments?: boolean) {
		switch (modelType) {
			case 'gpt-4o':
			case 'gpt-4-turbo':
			case 'gpt-3.5-turbo':
			case 'gpt-4o-mini':
				return CacheService.isFeatureEnabled('useGraphlit')
					? new GraphlitHybridModel(modelType)
					: new GPTModel(modelType);
			default:
				throw new Error(`Unknown AI Model: ${modelType}`);
		}
	}
}
