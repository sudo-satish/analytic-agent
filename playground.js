require('dotenv').config();
const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");
const { createAnalyticAgent } = require('./agent/analyticAgent');

async function main() {
    // 1. Initialize the LLM
    // Ensure you have an OPENAI_API_KEY in your .env file
    const llm = new ChatOpenAI({
        modelName: "gpt-4o",
        temperature: 0,
    });

    // 2. Create a mock tool to simulate fetching data from the database
    const fetchUserDataTool = tool(
        async ({ userId }) => {
            console.log(`\n[Tool Execution] Fetching data for user ID: ${userId}...`);
            // Simulate a DB call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Mock data return
            return JSON.stringify({
                userId,
                name: "John Doe",
                subscription: "Premium",
                totalConversations: 42,
                lastActive: new Date().toISOString()
            });
        },
        {
            name: "fetch_user_data",
            description: "Fetches user analytics and profile data from the database by user ID.",
            schema: z.object({
                userId: z.string().describe("The ID of the user to fetch data for"),
            }),
        }
    );

    // 3. Create the agent with the tool
    console.log("Creating Analytic Agent...");
    const agent = createAnalyticAgent(llm, [fetchUserDataTool]);

    // 4. Run Test Case 1: Direct Response (No tool needed)
    console.log("\n--- Test Case 1: Direct Response ---");
    const test1Response = await agent.invoke({
        messages: [{ role: "user", content: "Hello! What can you do?" }]
    });

    // The messages array contains the full history of the run. The last message is the final response.
    const finalMsg1 = test1Response.messages[test1Response.messages.length - 1];
    console.log(`\nAgent Response:\n${finalMsg1.content}`);


    // 5. Run Test Case 2: Tool Calling (Requires DB fetch)
    console.log("\n\n--- Test Case 2: Tool Execution ---");
    const test2Response = await agent.invoke({
        messages: [{ role: "user", content: "Can you get the analytics data for user ID 'usr_123xyz'?" }]
    });

    const finalMsg2 = test2Response.messages[test2Response.messages.length - 1];
    console.log(`\nAgent Response:\n${finalMsg2.content}`);

    // Optional: Let's log the full execution path to see the nodes it hit
    console.log("\nExecution flow for Test 2:");
    test2Response.messages.forEach(msg => {
        if (msg.getType() === 'human') console.log("- Human Query");
        if (msg.getType() === 'ai' && msg.tool_calls?.length > 0) console.log(`- AI called tool: ${msg.tool_calls[0].name}`);
        if (msg.getType() === 'tool') console.log("- Tool returned data");
        if (msg.getType() === 'ai' && (!msg.tool_calls || msg.tool_calls.length === 0)) console.log("- AI generated final response");
    });
}

main().catch(console.error);
