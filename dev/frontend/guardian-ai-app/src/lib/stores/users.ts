import { writable } from 'svelte/store';

export const currentUser = writable<UserModel | undefined | null>();
