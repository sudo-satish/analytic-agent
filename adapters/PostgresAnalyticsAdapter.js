const AnalyticsAdapter = require('./AnalyticsAdapter');
const { Pool } = require('pg');
const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");

class PostgresAnalyticsAdapter extends AnalyticsAdapter {
    constructor() {
        super();

        // Setup PostgreSQL Connection Pool
        this.pool = new Pool({
            user: process.env.PG_USER || 'postgres',
            host: process.env.PG_HOST || '127.0.0.1',
            database: process.env.PG_DB || 'analytics_bot_db',
            password: process.env.PG_PASSWORD || 'AnalyticsBot_PG_123!',
            port: process.env.PG_PORT || 5432,
        });

        // Initialize the LLM
        this.llm = new ChatOpenAI({
            modelName: "gpt-4o",
            temperature: 0,
        });

        // Define a tool for querying PostgreSQL Database
        const executeSqlTool = tool(
            async ({ query }) => {
                let client;
                try {
                    console.log(`[PostgresAnalyticsAdapter] Executing SQL: ${query}`);
                    client = await this.pool.connect();
                    const result = await client.query(query);
                    return JSON.stringify(result.rows);
                } catch (error) {
                    console.error("[PostgresAnalyticsAdapter] Execution error:", error.message);
                    return JSON.stringify({ error: "Execution Error: " + error.message });
                } finally {
                    if (client) client.release();
                }
            },
            {
                name: "execute_postgresql",
                description: "Execute a SQL query on the PostgreSQL database. Generates standard PostgreSQL dialect SQL. Never use DML/DDL commands like DROP, UPDATE, DELETE.",
                schema: z.object({
                    query: z.string().describe("The SQL query string to execute."),
                }),
            }
        );

        this.agent = createReactAgent({
            llm: this.llm,
            tools: [executeSqlTool]
        });
        console.log("[PostgresAnalyticsAdapter] Initialized with ReAct Agent");
    }

    async executeQuery(queryInNaturalLanguage) {
        const systemPrompt = `You are a PostgreSQL data analytics assistant. You translate natural language queries into raw SQL queries for PostgreSQL.
You have access to the database via the execute_postgresql tool.

Assume there are standard tables available (e.g., restaurants, transactions). 
- restaurants (id UUID, name VARCHAR, cuisine VARCHAR, location VARCHAR, rating NUMERIC, created_at TIMESTAMP)
- transactions (id UUID, restaurant_id UUID, amount NUMERIC, payment_method VARCHAR, transaction_date TIMESTAMP)

If you don't know the schema, you can run preliminary queries like "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'" or "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='<table_name>'" to understand the schema first, then execute the final query.

Return ONLY your final answer in a clear, concise format describing the results.`;

        try {
            console.log(`[PostgresAnalyticsAdapter] Generating query for: "${queryInNaturalLanguage}"`);
            const result = await this.agent.invoke({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: queryInNaturalLanguage }
                ]
            });

            const finalMessage = result.messages[result.messages.length - 1];
            return finalMessage.content;
        } catch (error) {
            console.error("[PostgresAnalyticsAdapter] Error executing query:", error);
            return `Sorry, I encountered an error while analyzing the data: ${error.message}`;
        }
    }
}

module.exports = new PostgresAnalyticsAdapter();
