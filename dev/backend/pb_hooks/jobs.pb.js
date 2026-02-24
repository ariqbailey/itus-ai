// updates data in a pocketbase companyInsights table nightly
$app.rootCmd.addCommand(new Command({
    use: "companyInsights",
    run: (cmd, args) => {
        console.log('-------------------')
        console.log('Updating Company Insights Data')
        
        const companies = $app.findAllRecords("companies")

        const now = new Date();
        now.setMonth(now.getMonth() - 1);
        const formattedDate = now.toISOString().replace('T', ' ').replace('Z', '') + 'Z';
        // console.log(formattedDate)

        for (const company of companies) {
            const id = company.id

            let tokensSent = 0;
            let tokensRecieved = 0;
            let messagesSent = 0;

            const messages = $app.findRecordsByFilter(
                "messages",
                `company.id = "${id}" && created > "${formattedDate}"`,
                "created"
            )

            // Initialize a dictionary to store daily data
            let dailyData = {};
            let userStatistics = {};
            // console.log("there are " + messages.length + " messages for company " + company.name)

            // Go through each message
            for (const message of messages) {
                // Get the creation date of the message and format it to YYYY-MM-DD
                const createdDate = message.getString("created").split(" ")[0];

                // If this date is not already in the dictionary, add it
                if (!dailyData[createdDate]) {
                    dailyData[createdDate] = {
                        tokensSent: 0,
                        tokensReceived: 0,
                        messagesSent: 0,
                    };
                }
                // Increment the daily message count
                dailyData[createdDate].messagesSent++;

                // Parse the response content
                const responseContent = JSON.parse(message.get("responseContent"));

                // Add the tokens sent to the daily total
                if (responseContent?.usage?.request_tokens) {
                    dailyData[createdDate].tokensSent += responseContent.usage.request_tokens;
                    tokensSent += responseContent.usage.request_tokens;
                    // console.log("Request tokens for " + createdDate + " " + (responseContent.usage.request_tokens ?? 0))
                } else {
                    // heuristic
                    // console.log("Heuristic for " + createdDate + " " + ((message.getString("messageContent")?.length ?? 0) / 4))
                    dailyData[createdDate].tokensSent += (message.getString("messageContent")?.length ?? 0) / 4;
                    tokensSent += (message.getString("messageContent")?.length ?? 0) / 4;
                }

                // Add the tokens received to the daily total
                dailyData[createdDate].tokensReceived += responseContent.usage?.completion_tokens ?? 0;
                tokensRecieved += responseContent.usage?.completion_tokens ?? 0;
                // console.log("Completion tokens for " + createdDate + " " + (responseContent.usage?.completion_tokens ?? 0))

                messagesSent += 1

                // Increment the message count for the user
                if (!userStatistics[message.get("member")]) {
                    userStatistics[message.get("member")] = {
                        messagesSent: 0,
                    }
                } else {
                    userStatistics[message.get("member")].messagesSent++;
                }
            }

            let flagsTriggered = 0;

            const flaggedMessages = $app.findRecordsByFilter(
                "flaggedMessages",
                `company.id = "${id}" && created > "${formattedDate}"`,
                "created"
            )
            
            let flaggedKeywordStatistics = {"counts": {}};
            for (const flaggedMessage of flaggedMessages) {
                const keywords = JSON.parse(flaggedMessage.get("keywords"));
                for (const keyword of keywords) {
                    if (!flaggedKeywordStatistics['counts'][keyword]) {
                        flaggedKeywordStatistics['counts'][keyword] = 1;
                    } else {
                        flaggedKeywordStatistics['counts'][keyword]++;
                    }
                }

                flagsTriggered += 1;
            }

            // Replace the user ids with the user names
            for (const user in userStatistics) {
                const userRecord = $app.findRecordById("members", user);
                userStatistics[userRecord.get("name")] = userStatistics[user];
                delete userStatistics[user];
            }

            // sort the user statistics by count
            userStatistics = Object.entries(userStatistics).sort((a, b) => b[1]['messagesSent'] - a[1]['messagesSent']).reduce((r, [k, v]) => ({ ...r, [k]: v }), {});
            
            // Upsert the companyInsights record

            // console.log(`Company ID: ${id}, Tokens Sent: ${tokensSent}, Tokens Received: ${tokensRecieved}, Messages Sent: ${messagesSent}`)

            const companyInsightsCollection = $app.findCollectionByNameOrId("companyInsights")

            const companyInsightEntry = $app.findRecordsByFilter(
                "companyInsights",
                `company.id = "${id}"`,
            )

            if (companyInsightEntry.length === 0) {
                const newCompanyInsightEntry = new Record(companyInsightsCollection, {
                    "company": id,
                    "ThirtyDayMessagesSent": messagesSent,
                    "ThirtyDayTokensSent": tokensSent,
                    "ThirtyDayTokensRecieved": tokensRecieved,
                    "ThirtyDayFlagsTriggered": flagsTriggered,
                    "dailyData": dailyData,
                    "userStatistics": userStatistics,
                    "flaggedKeywordStatistics": flaggedKeywordStatistics,
                })

                $app.save(newCompanyInsightEntry)
            } else {
                // console.log(companyInsightEntry[0].get("id"))
                const currentEntry = $app.findRecordById("companyInsights", companyInsightEntry[0].get("id"))

                currentEntry.load({
                    "ThirtyDayMessagesSent": messagesSent,
                    "ThirtyDayTokensSent": tokensSent,
                    "ThirtyDayTokensRecieved": tokensRecieved,
                    "ThirtyDayFlagsTriggered": flagsTriggered,
                    "dailyData": dailyData,
                    "userStatistics": userStatistics,
                    "flaggedKeywordStatistics": flaggedKeywordStatistics,
                })

                $app.save(currentEntry)
            }
        }
    }
}))

console.log("loading cron jobs")

cronAdd("insights", "0 0 * * *", () => {
    console.log('-------------------')
    console.log('Updating Company Insights Data')
    
    const companies = $app.findAllRecords("companies")

    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const formattedDate = now.toISOString().replace('T', ' ').replace('Z', '') + 'Z';
    // console.log(formattedDate)

    for (const company of companies) {
        const id = company.id

        let tokensSent = 0;
        let tokensRecieved = 0;
        let messagesSent = 0;

        const messages = $app.findRecordsByFilter(
            "messages",
            `company.id = "${id}" && created > "${formattedDate}"`,
            "created"
        )

        // Initialize a dictionary to store daily data
        let dailyData = {};
        let userStatistics = {};
        // console.log("there are " + messages.length + " messages for company " + company.name)

        // Go through each message
        for (const message of messages) {
            // Get the creation date of the message and format it to YYYY-MM-DD
            const createdDate = message.getString("created").split(" ")[0];

            // If this date is not already in the dictionary, add it
            if (!dailyData[createdDate]) {
                dailyData[createdDate] = {
                    tokensSent: 0,
                    tokensReceived: 0,
                    messagesSent: 0,
                };
            }
            // Increment the daily message count
            dailyData[createdDate].messagesSent++;

            // Parse the response content
            const responseContent = JSON.parse(message.get("responseContent"));

            // Add the tokens sent to the daily total
            if (responseContent?.usage?.request_tokens) {
                dailyData[createdDate].tokensSent += responseContent.usage.request_tokens;
                tokensSent += responseContent.usage.request_tokens;
                // console.log("Request tokens for " + createdDate + " " + (responseContent.usage.request_tokens ?? 0))
            } else {
                // heuristic
                // console.log("Heuristic for " + createdDate + " " + ((message.getString("messageContent")?.length ?? 0) / 4))
                dailyData[createdDate].tokensSent += (message.getString("messageContent")?.length ?? 0) / 4;
                tokensSent += (message.getString("messageContent")?.length ?? 0) / 4;
            }

            // Add the tokens received to the daily total
            dailyData[createdDate].tokensReceived += responseContent.usage?.completion_tokens ?? 0;
            tokensRecieved += responseContent.usage?.completion_tokens ?? 0;
            // console.log("Completion tokens for " + createdDate + " " + (responseContent.usage?.completion_tokens ?? 0))

            messagesSent += 1

            // Increment the message count for the user
            if (!userStatistics[message.get("member")]) {
                userStatistics[message.get("member")] = {
                    messagesSent: 0,
                }
            } else {
                userStatistics[message.get("member")].messagesSent++;
            }
        }

        let flagsTriggered = 0;

        const flaggedMessages = $app.findRecordsByFilter(
            "flaggedMessages",
            `company.id = "${id}" && created > "${formattedDate}"`,
            "created"
        )
        
        let flaggedKeywordStatistics = {"counts": {}};
        for (const flaggedMessage of flaggedMessages) {
            const keywords = JSON.parse(flaggedMessage.get("keywords"));
            for (const keyword of keywords) {
                if (!flaggedKeywordStatistics['counts'][keyword]) {
                    flaggedKeywordStatistics['counts'][keyword] = 1;
                } else {
                    flaggedKeywordStatistics['counts'][keyword]++;
                }
            }

            flagsTriggered += 1;
        }

        // Replace the user ids with the user names
        for (const user in userStatistics) {
            const userRecord = $app.findRecordById("members", user);
            userStatistics[userRecord.get("name")] = userStatistics[user];
            delete userStatistics[user];
        }

        // sort the user statistics by count
        userStatistics = Object.entries(userStatistics).sort((a, b) => b[1]['messagesSent'] - a[1]['messagesSent']).reduce((r, [k, v]) => ({ ...r, [k]: v }), {});
        
        // Upsert the companyInsights record

        // console.log(`Company ID: ${id}, Tokens Sent: ${tokensSent}, Tokens Received: ${tokensRecieved}, Messages Sent: ${messagesSent}`)

        const companyInsightsCollection = $app.findCollectionByNameOrId("companyInsights")

        const companyInsightEntry = $app.findRecordsByFilter(
            "companyInsights",
            `company.id = "${id}"`,
        )

        if (companyInsightEntry.length === 0) {
            const newCompanyInsightEntry = new Record(companyInsightsCollection, {
                "company": id,
                "ThirtyDayMessagesSent": messagesSent,
                "ThirtyDayTokensSent": tokensSent,
                "ThirtyDayTokensRecieved": tokensRecieved,
                "ThirtyDayFlagsTriggered": flagsTriggered,
                "dailyData": dailyData,
                "userStatistics": userStatistics,
                "flaggedKeywordStatistics": flaggedKeywordStatistics,
            })

            $app.save(newCompanyInsightEntry)
        } else {
            // console.log(companyInsightEntry[0].get("id"))
            const currentEntry = $app.findRecordById("companyInsights", companyInsightEntry[0].get("id"))

            currentEntry.load({
                "ThirtyDayMessagesSent": messagesSent,
                "ThirtyDayTokensSent": tokensSent,
                "ThirtyDayTokensRecieved": tokensRecieved,
                "ThirtyDayFlagsTriggered": flagsTriggered,
                "dailyData": dailyData,
                "userStatistics": userStatistics,
                "flaggedKeywordStatistics": flaggedKeywordStatistics,
            })

            $app.save(currentEntry)
        }
    }
})