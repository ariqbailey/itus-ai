import { writable } from 'svelte/store';

interface UserUpdateModalData {
	name: string;
	email: string;
	id: string;
	status: string;
	type: string;
	tags: string[];
}

interface RuleModalData {
	id: string;
	name: string;
	description: string;
	keywords: string[];
}

interface ChatModalData {
	chatId: string;
	selectedChatId: string;
	flaggedChatIds: string[];
}

export const userUpdateModalData = writable<UserUpdateModalData>();
export const ruleModalData = writable<RuleModalData>();
export const chatModalData = writable<ChatModalData>();
