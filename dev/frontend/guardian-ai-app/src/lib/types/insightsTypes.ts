interface Insights {
	id: string;
	company: string;
	ThirtyDayMessagesSent: number;
	ThirtyDayTokensSent: number;
	ThirtyDayTokensRecieved: number;
	ThirtyDayFlagsTriggered: number;
	dateKeys: string[];
	dailyCost: number[];
	dailyMessagesSent: number[];
	userKeys: string[];
	userMessagesSent: number[];
	keywordKeys: string[];
	keywordsTriggered: number[];
}

interface DateEntry {
	messagesSent: number;
	tokensReceived: number;
	tokensSent: number;
}

interface DataObject {
	[key: string]: DateEntry;
}

interface FlaggedKeywordsStatistics {
	[counts: string]: Counts;
}

interface Counts {
	[keyword: string]: number;
}
