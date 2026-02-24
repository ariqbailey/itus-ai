import { PUBLIC_TIKA_URL } from '$env/static/public';
import { RecordModel } from 'pocketbase';
import { getCurrentCompany } from '../ai-integration/AIUtils';

export async function saveDocument(
	file: File,
	documentText: string,
	chatId: string,
	locals: App.Locals
): Promise<RecordModel> {
	const documentEntry = {
		fileText: documentText,
		fileTitle: file.name,
		file: file,
		chat: chatId,
		member: locals.user?.member,
		company: await getCurrentCompany(locals)
	};

	return await locals.pb.collection('files').create(documentEntry);
}

export async function getTextFromDocument(document: File): Promise<string> {
	const tikaUrl = `${PUBLIC_TIKA_URL}/tika`;
	const response = await fetch(tikaUrl, {
		method: 'PUT',
		body: document,
		headers: {
			'Content-Type': document.type
		}
	});

	if (!response.ok) {
		console.error('Failed to extract text from document', response);
		throw new Error('Failed to extract text from document');
	}

	let text = await response.text();

	// Remove head tag
	if (text.indexOf('<head>') !== -1 && text.indexOf('</head>') !== -1) {
		const headEnd = text.indexOf('</head>');
		text = text.substring(headEnd + 7);
	}

	// Remove leading whitespace and newlines
	text = text.replace(/^\s+/, '');

	return text;
}
