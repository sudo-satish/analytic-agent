const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");
const { createAnalyticAgent } = require('../agent/analyticAgent');
const { HumanMessage, AIMessage } = require("@langchain/core/messages");

const mongoAnalyticsAdapter = require('../adapters/MongoAnalyticsAdapter');

class AgentService {
    constructor() {
        // Initialize the LLM
        this.llm = new ChatOpenAI({
            modelName: "gpt-4o",
            temperature: 0,
        });

        // Create the analytics tool using the generic adapter pattern
        this.fetchAnalyticsDataTool = tool(
            async ({ queryWhatDataYouNeed }) => {
                console.log(`\n[Tool Execution] Running analytics query '${queryWhatDataYouNeed}'...`);
                try {
                    const result = await mongoAnalyticsAdapter.executeQuery(queryWhatDataYouNeed);
                    return JSON.stringify(result);
                } catch (error) {
                    console.error('Error executing analytical query:', error.message);
                    return JSON.stringify({ error: error.message });
                }
            },
            {
                name: "analyze_restaurant_data",
                description: "Run an analytical query on the restaurant database.",
                schema: z.object({
                    queryWhatDataYouNeed: z.string().describe("Describe what data you need. Another AI agent will use this description to generate the query."),
                }),
            }
        );

        // Create the agent
        this.agent = createAnalyticAgent(this.llm, [this.fetchAnalyticsDataTool]);
    }

    async invokeAgent(messages) {
        // Invoke the agent
        const response = await this.agent.invoke({ messages });

        // Extract the final message content
        const finalMsg = response.messages[response.messages.length - 1];
        return finalMsg.content;
    }
}

module.exports = new AgentService();
