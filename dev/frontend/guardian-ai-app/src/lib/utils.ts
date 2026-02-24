// import showdown from "showdown";
import { marked } from 'marked';
import isomorhpicDompurify from 'isomorphic-dompurify';
import { pb } from './pocketbase';
const { sanitize } = isomorhpicDompurify;
import { getToastStore } from '@skeletonlabs/skeleton';
import removeMarkdown from 'remove-markdown';

export const getInitials = (name: string | undefined) => {
	if (name === undefined || !name) {
		return '';
	}
	const initials = name.match(/\b\w/g) || [];
	return ((initials.shift() || '') + (initials.pop() || '')).toUpperCase();
};

export function getFormattedTimestamp(date: any): string {
	// be able to use a date in this format 2023-10-21 05:23:07.942Z
	return new Date(date).toLocaleString();
}

export function getThirtyDaysAgo() {
	const now = new Date();
	now.setMonth(now.getMonth() - 1);
	const formattedDate = now.toISOString().replace('T', ' ').replace('Z', '') + 'Z';
	return formattedDate;
}

export function arrayToString(array: string[]): string {
	if (array.length === 0) {
		return '';
	}
	let result = array[0];
	for (let i = 1; i < array.length; i++) {
		result += ', ' + array[i];
	}
	return result;
}

// Chat functions

export function convertMarkdownToHtml(markdown: string | undefined): string {
	const renderer = new marked.Renderer();

	let listDepth = 0;

	// Override the default list renderer
	renderer.list = function (body, ordered, start) {
		listDepth++;
		let type = ordered ? 'ol' : 'ul';
		let result = `<${type} class="list-${ordered ? 'decimal' : 'disc'} list-inside pl-${
			listDepth * 5
		}">${body}</${type}>`;
		listDepth--;
		return result;
	};

	// Override the default listitem renderer
	renderer.listitem = function (text) {
		return `<li class="px-5">${text}</li>\n`;
	};

	let html =
		markdown && markdown !== undefined ? sanitize(marked(markdown, { renderer: renderer })) : '';

	// Underline links in html
	html = html.replace(/<a href="(.*?)">(.*?)<\/a>/g, function (match, href, text) {
		return `<a href="${href}" target="_blank" style="text-decoration: underline">${text}</a>`;
	});

	return html;
}

export function getContentFromMessage(msg: any, convertToHtml = false): string {
	if (convertToHtml) {
		return Object.keys(msg.flagsTriggered ?? {}).length === 0
			? convertMarkdownToHtml(msg?.responseContent['choices'][0]['message']['content']) ?? ''
			: convertMarkdownToHtml(msg.responseContent.errorResponse);
	} else {
		try {
			return Object.keys(msg.flagsTriggered ?? {}).length === 0
				? msg?.responseContent['choices'][0]['message']['content'] ?? ''
				: msg.responseContent.errorResponse;
		} catch {
			return 'Error getting content from message';
		}
	}
}

export function truncateMessage(str: string, num: number): string {
	if (!str) return '';

	if (str.includes('<br>')) {
		str = str.split('<br>')[0];
	}

	if (str.length <= num) {
		return str;
	}
	let truncated = str.slice(0, num);
	// Trim if it ends with . or whitespace
	truncated = truncated.replace(/[.\s]+$/, '');
	// Ensure no more than 3 . exist at the end
	truncated = truncated.replace(/\.+$/, '...');
	// If the original string was longer than num, add ... to the end
	if (str.length > num) {
		truncated += '...';
	}
	return truncated;
}

export function validateEmail(email: string) {
	const re = /\S+@\S+\.\S+/;
	return re.test(email);
}

export function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getCurrentYear() {
	return new Date().getFullYear();
}

export async function getCompany(currentUser: any): Promise<string> {
	if (currentUser && currentUser.member) {
		return await pb
			.collection('members')
			.getOne(currentUser.member, { requestKey: null })
			.then((response) => response.company);
	}
	return '';
}

export async function getCompanyName(currentUser: any): Promise<string> {
	return await pb
		.collection('companies')
		.getOne(await getCompany(currentUser), { requestKey: null })
		.then((response) => response.name);
}

export async function getAssistantName(currentUser: any): Promise<string> {
	return `${await getCompanyName(currentUser)} Chat Assistant`;
}

export function buildTagsFilter(tagIds: string[]) {
	let filter = '';
	for (let tagId of tagIds) {
		if (tagId === '') continue;

		if (filter === '') {
			filter += '&& (';
		}
		filter += `member.tags.id = "${tagId}" || `;
	}

	filter = filter.slice(0, -4);

	if (filter !== '') {
		filter += ')';
	}

	console.log(filter);
	return filter;
}

function stripMarkdown(markdown: string) {
	return removeMarkdown(markdown);
}

export async function copyToClipboard(htmlContent: string, textContent: string) {
	try {
		await navigator.clipboard.write([
			new ClipboardItem({
				'text/html': new Blob([htmlContent], { type: 'text/html' }),
				'text/plain': new Blob([stripMarkdown(textContent)], { type: 'text/plain' })
			})
		]);
	} catch {
		const toastStore = getToastStore();
		toastStore.trigger({
			message: 'Failed to copy to clipboard',
			background: 'variant-filled-error'
		});
	}
}

export function isNullOrEmpty(value: string | null | undefined): boolean {
	return value === null || value === undefined || value.trim() === '';
}

export function generateGUID(): string {
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
		const r = (Math.random() * 16) | 0;
		const v = c === 'x' ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
}

export function getFirstName(userName: string | undefined): string {
	if (isNullOrEmpty(userName)) {
		return '';
	}

	const nameParts = userName?.split(' ');
	return nameParts ? nameParts[0] : '';
}

export function getDefaultRecommendedItems(): string {
	return `
    <ul class="list-disc list-inside">
        <li class="mb-2 px-5">Summarize trending news in my industry today.</li>
        <li class="mb-2 px-5">Draft a response to customer feedback.</li>
        <li class="mb-2 px-5">Generate ideas to improve customer engagement.</li>
    </ul> 
    `;
}

export function addSpacingToBulletedList(bulletedList: string): string {
	const response = bulletedList.replace(/<li[^>]*>/g, '<li class="mb-2 px-5">');
	return response;
}

export function formatWebsiteWithProtocol(website: string): string {
	return website.startsWith('http') ? website : 'https://' + website;
}
