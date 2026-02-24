import type { RecordModel } from 'pocketbase';

async function getDefaultCompanySettings(company: string) {
	return {
		id: '',
		company: company,
		fuzzyMatching: false,
		fuzzyMatchingSimilarityThreshold: 0.8,
		aiModel: 'gpt-4o',
		webSearching: true
	};
}

export async function getCompanySettings(
	pb: any,
	company: string | undefined
): Promise<CompanySettings> {
	if (company == undefined) {
		throw new Error('Company not provided');
	}

	let currentRule: RecordModel[] = await pb
		.collection('companySettings')
		.getFullList({ filter: `company = "${company}"` });

	if (currentRule.length == 0) {
		return getDefaultCompanySettings(company);
	}

	return {
		id: currentRule[0].id,
		company: currentRule[0].company,
		fuzzyMatching: currentRule[0].fuzzyMatching,
		fuzzyMatchingSimilarityThreshold: currentRule[0].fuzzyMatchingSimilarityThreshold,
		aiModel: currentRule[0].aiModel,
		webSearching: currentRule[0].webSearching
	};
}

export async function getCompanyTags(pb: any, company: string): Promise<Tag[]> {
	const result = await pb.collection('tags').getFullList({ filter: `company = "${company}"` });

	let response: Tag[] = [];
	response = result.map((record: RecordModel) => ({
		id: record.id,
		name: record.name,
		company: record.company
	}));

	return response;
}
