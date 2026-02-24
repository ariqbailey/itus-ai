interface CompanySettings {
	id: string;
	company: string;
	fuzzyMatching: boolean;
	fuzzyMatchingSimilarityThreshold: number;
	aiModel: string;
	webSearching: boolean;
}

interface Tag {
	id: string;
	name: string;
	company: string;
}
