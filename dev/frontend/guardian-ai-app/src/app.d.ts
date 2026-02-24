// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
// and what to do when importing types
declare namespace App {
	// interface Error {}
	interface Locals {
		pb: import('pocketbase').default;
		user: UserModel | null;
	}
	// interface PageData {}
	// interface Platform {}
}

interface UserModel {
	id?: string;
	email?: string;
	username?: string;
	avatar?: string;
	collectionId?: string;
	collectionName?: string;
	created?: string;
	emailVisibility?: boolean;
	verified?: boolean;
	updated?: string;
	member?: string;
	expand?: {
		member?: MemberModel;
	};
}

interface MemberModel {
	id?: string;
	collectionId?: string;
	collectionName?: string;
	company?: string;
	created?: string;
	department?: string;
	email?: string;
	isAdmin?: boolean;
	name?: string;
	picture?: string;
	recommendedQuestions?: string;
	responseCharacter?: string;
	responsibilities?: string;
	role?: string;
	status?: string;
	systemPrompt?: string;
	tags?: string[];
	updated?: string;
}
