interface Chat {
	id: number;
	chatId: string;
	name: string;
	timestamp: string;
}

interface Message {
	id: number;
	host: boolean;
	name: string;
	timestamp: string;
	message: string;
	color: string;
	plainMessage: string;
}

type ChatBucketKeys = 'Today' | 'Yesterday' | 'Last 7 days' | 'Last 30 days' | 'Older';
type ChatBuckets = { [K in ChatBucketKeys]: Chat[] } & { [key: string]: Chat[] };
