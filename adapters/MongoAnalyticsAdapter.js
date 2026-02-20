const AnalyticsAdapter = require('./AnalyticsAdapter');
const Restaurant = require('../models/Restaurant');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");

/**
 * Recursively converts any 24-character hex strings found in an object/array into Mongoose ObjectIds.
 * This is necessary because the LLM will generate pipelines with string IDs, but Mongoose
 * aggregation framework requires real ObjectIds to match.
 */
function convertStringsToObjectIds(obj) {
    if (Array.isArray(obj)) {
        return obj.map(convertStringsToObjectIds);
    } else if (obj !== null && typeof obj === 'object') {
        const newObj = {};
        for (const key in obj) {
            const val = obj[key];
            if (typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val)) {
                newObj[key] = new mongoose.Types.ObjectId(val);
            } else {
                newObj[key] = convertStringsToObjectIds(val);
            }
        }
        return newObj;
    }
    return obj;
}

class MongoAnalyticsAdapter extends AnalyticsAdapter {
    constructor() {
        super();

        // Initialize the sub-agent LLM
        this.llm = new ChatOpenAI({
            modelName: "gpt-4o",
            temperature: 0,
        });

        // Define a tool for querying the Restaurant collection
        const aggregateRestaurantTool = tool(
            async ({ pipeline }) => {
                try {
                    console.log(`[MongoAnalyticsAdapter] Executing Restaurant Pipeline:`, JSON.stringify(pipeline));
                    const processed = convertStringsToObjectIds(pipeline);
                    const result = await Restaurant.aggregate(processed);
                    return JSON.stringify(result);
                } catch (error) {
                    return JSON.stringify({ error: error.message });
                }
            },
            {
                name: "aggregate_restaurants",
                description: "Run an aggregation pipeline on the Restaurant collection. Example pipeline: [{ $match: { name: 'The Italian Place' } }]",
                schema: z.object({
                    pipeline: z.array(z.any()).describe("The MongoDB aggregation pipeline array."),
                }),
            }
        );

        // Define a tool for querying the Transaction collection
        const aggregateTransactionTool = tool(
            async ({ pipeline }) => {
                try {
                    console.log(`[MongoAnalyticsAdapter] Executing Transaction Pipeline:`, JSON.stringify(pipeline));
                    const processed = convertStringsToObjectIds(pipeline);
                    const result = await Transaction.aggregate(processed);
                    return JSON.stringify(result);
                } catch (error) {
                    return JSON.stringify({ error: error.message });
                }
            },
            {
                name: "aggregate_transactions",
                description: "Run an aggregation pipeline on the Transaction collection.",
                schema: z.object({
                    pipeline: z.array(z.any()).describe("The MongoDB aggregation pipeline array."),
                }),
            }
        );

        // Create the internal ReAct agent to route the natural language query into tool calls
        this.agent = createReactAgent({
            llm: this.llm,
            tools: [aggregateRestaurantTool, aggregateTransactionTool]
        });
    }

    async executeQuery(queryInNaturalLanguage) {
        const systemPrompt = `You are a MongoDB data analytics assistant. You translate natural language queries into MongoDB aggregations.
You have access to two collections via tools:

1. 'Restaurant' Schema:
   - _id: ObjectId
   - name: String
   - cuisine: String
   - location: String
   - rating: Number
   - createdAt: Date

2. 'Transaction' Schema:
   - _id: ObjectId
   - restaurantId: ObjectId (refers to Restaurant._id)
   - amount: Number
   - paymentMethod: String (Enum: ['Cash', 'Credit Card', 'Debit Card', 'Mobile Wallet'])
   - date: Date

To answer the user's query, use the tools provided. You may need to use multiple tools. 
For example, to get total revenue for a specific restaurant:
First: Call aggregate_restaurants with [{ $match: { name: 'The Restaurant Name' } }] to get the _id.
Second: Call aggregate_transactions with [{ $match: { restaurantId: '<the_id>' } }, { $group: { _id: null, totalRevenue: { $sum: '$amount' } } }] to calculate the revenue.

Do not assume IDs or data. Always use the tools to find the answers.
Return ONLY your final answer in a clear, concise format describing the results.`;

        try {
            console.log(`[MongoAnalyticsAdapter] Generating query for: "${queryInNaturalLanguage}"`);
            const result = await this.agent.invoke({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: queryInNaturalLanguage }
                ]
            });

            // Extract the final message content generated by the agent
            const finalMessage = result.messages[result.messages.length - 1];
            return finalMessage.content;
        } catch (error) {
            console.error("[MongoAnalyticsAdapter] Error executing query:", error);
            return `Sorry, I encountered an error while analyzing the data: ${error.message}`;
        }
    }
}

module.exports = new MongoAnalyticsAdapter();
