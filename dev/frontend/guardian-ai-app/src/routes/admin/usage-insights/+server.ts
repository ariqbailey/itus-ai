import superuserClient from '$lib/server/superuser.js';
import { type RecordModel } from 'pocketbase';

export async function GET({ locals }) {
	const company = locals?.user?.expand?.member?.company;
	const isAdmin = locals?.user?.expand?.member?.isAdmin;

	if (!isAdmin) {
		return new Response('Unauthorized', {
			status: 401,
			headers: {
				'content-type': 'application/json'
			}
		});
	}

	const insightsRow = await getCompanyInsights(company);

	let returnData: any = {};
	if (insightsRow === undefined) {
		returnData = {
			ThirtyDayMessagesSent: 0,
			ThirtyDayCost: 0,
			ThirtyDayFlagsTriggered: 0,
			dailyCost: [],
			dailyMessagesSent: [],
			dateKeys: Array.from(
				{ length: 30 },
				(_, i) => new Date(Date.now() - (30 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
			),
			userKeys: [],
			userMessagesSent: [],
			keywordKeys: [],
			keywordsTriggered: []
		};
	} else {
		returnData = {
			ThirtyDayMessagesSent: insightsRow.ThirtyDayMessagesSent,
			ThirtyDayCost: calculateCost(
				insightsRow.ThirtyDayTokensSent,
				insightsRow.ThirtyDayTokensRecieved
			),
			ThirtyDayFlagsTriggered: insightsRow.ThirtyDayFlagsTriggered,
			dailyCost: insightsRow.dailyCost,
			dailyMessagesSent: insightsRow.dailyMessagesSent,
			dateKeys: insightsRow.dateKeys,
			userKeys: insightsRow.userKeys,
			userMessagesSent: insightsRow.userMessagesSent,
			keywordKeys: insightsRow.keywordKeys,
			keywordsTriggered: insightsRow.keywordsTriggered
		};
	}

	return new Response(JSON.stringify(returnData), {
		headers: {
			'content-type': 'application/json'
		}
	});
}

async function getCompanyInsights(company: string): Promise<Insights | undefined> {
	let result: RecordModel;
	try {
		result = await superuserClient
			.collection('companyInsights')
			.getFirstListItem(`company = "${company}"`);
	} catch (e) {
		// data is missing for company
		return undefined;
	}

	const dailyData = result.dailyData as DataObject;
	const flaggedKeywordStatistics = result.flaggedKeywordStatistics as FlaggedKeywordsStatistics;

	let sortedKeywordBreakdown = Object.entries(flaggedKeywordStatistics?.counts ?? {});
	sortedKeywordBreakdown.sort((a, b) => b[1] - a[1]);

	const activeUsers = Object.entries(result.userStatistics ?? {}).filter(
		([key, value]: [string, any]) => value.messagesSent
	);

	const insights: Insights = {
		id: result.id,
		company: result.company,
		ThirtyDayMessagesSent: result.ThirtyDayMessagesSent,
		ThirtyDayTokensSent: result.ThirtyDayTokensSent,
		ThirtyDayTokensRecieved: result.ThirtyDayTokensRecieved,
		ThirtyDayFlagsTriggered: result.ThirtyDayFlagsTriggered,
		dateKeys: Object.keys(dailyData ?? {}) as string[],
		dailyCost: Object.keys(dailyData ?? {}).map((key) =>
			calculateCost(dailyData[key].tokensSent, dailyData[key].tokensReceived)
		),
		dailyMessagesSent: Object.values(dailyData ?? {}).map((value: any) => value.messagesSent),
		userKeys: activeUsers.map(([key, value]: [string, any]) => key),
		userMessagesSent: activeUsers.map(([key, value]: [string, any]) => value.messagesSent),
		keywordKeys: sortedKeywordBreakdown.map((value: any) => value[0]),
		keywordsTriggered: sortedKeywordBreakdown.map((value: any) => value[1])
	};

	return insights;
}

function calculateCost(tokensSent: number, tokensReceived: number): number {
	const costPerMilSent = 10;
	const costPerMilReceived = 30;
	const margin = 1.0;
	return parseFloat(
		(
			Math.ceil(
				((tokensSent / 1000000) * costPerMilSent +
					(tokensReceived / 1000000) * costPerMilReceived) *
					(1 + margin) *
					100
			) / 100
		).toFixed(2)
	);
}
