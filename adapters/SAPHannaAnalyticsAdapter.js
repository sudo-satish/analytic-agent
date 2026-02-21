const AnalyticsAdapter = require('./AnalyticsAdapter');
const hana = require('@sap/hana-client');
const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");

class SAPHannaAnalyticsAdapter extends AnalyticsAdapter {
    constructor() {
        super();

        // Setup HANA Connection
        this.connectionParams = {
            serverNode: `${process.env.HANA_HOST || '127.0.0.1'}:${process.env.HANA_PORT || 39013}`,
            uid: process.env.HANA_USER || 'SYSTEM',
            pwd: process.env.HANA_PASSWORD || 'AnalyticsBot_123!',
            encrypt: false,
            sslValidateCertificate: false
        };

        // Initialize the LLM
        this.llm = new ChatOpenAI({
            modelName: "gpt-4o",
            temperature: 0,
        });

        // Define a tool for querying SAP HANA Database
        const executeSqlTool = tool(
            async ({ query }) => {
                const connection = hana.createConnection();
                return new Promise((resolve) => {
                    connection.connect(this.connectionParams, (err) => {
                        if (err) {
                            console.error("[SAPHannaAnalyticsAdapter] Connection error:", err.message);
                            resolve(JSON.stringify({ error: "Connection Error: " + err.message }));
                            return;
                        }
                        console.log(`[SAPHannaAnalyticsAdapter] Executing SQL: ${query}`);
                        connection.exec(query, (err, rows) => {
                            connection.disconnect();
                            if (err) {
                                console.error("[SAPHannaAnalyticsAdapter] Execution error:", err.message);
                                resolve(JSON.stringify({ error: "Execution Error: " + err.message }));
                                return;
                            }
                            // Converting BigInt variants to string to avoid JSON.stringify TypeError
                            const sanitizedRows = rows.map(row => {
                                const newRow = {};
                                for (let key in row) {
                                    newRow[key] = typeof row[key] === 'bigint' ? row[key].toString() : row[key];
                                }
                                return newRow;
                            });
                            resolve(JSON.stringify(sanitizedRows));
                        });
                    });
                });
            },
            {
                name: "execute_sql",
                description: "Execute a SQL query on the SAP HANA database. Generates standard SQL. Never use DML/DDL commands.",
                schema: z.object({
                    query: z.string().describe("The SQL query string to execute."),
                }),
            }
        );

        this.agent = createReactAgent({
            llm: this.llm,
            tools: [executeSqlTool]
        });
        console.log("[SAPHannaAnalyticsAdapter] Initialized with ReAct Agent");
    }

    async executeQuery(queryInNaturalLanguage) {
        const systemPrompt = `You are an SAP HANA data analytics assistant. You translate natural language queries into raw SQL queries.
You have access to the database via the execute_sql tool.

Assume there are standard tables available (e.g., RESTAURANTS, TRANSACTIONS). 
- RESTAURANTS (ID, NAME, CUISINE, LOCATION, RATING, CREATED_AT)
- TRANSACTIONS (ID, RESTAURANT_ID, AMOUNT, PAYMENT_METHOD, TRANSACTION_DATE)

If you don't know the schema, you can run preliminary queries like "SELECT TABLE_NAME FROM M_TABLES" or "SELECT COLUMN_NAME, DATA_TYPE_NAME FROM TABLE_COLUMNS WHERE TABLE_NAME='<table_name>'" to understand the schema first, then execute the final query.

Do not presume constraints, and always use standard SAP HANA SQL syntax. 
Return ONLY your final answer in a clear, concise format describing the results.`;

        try {
            console.log(`[SAPHannaAnalyticsAdapter] Generating query for: "${queryInNaturalLanguage}"`);
            const result = await this.agent.invoke({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: queryInNaturalLanguage }
                ]
            });

            const finalMessage = result.messages[result.messages.length - 1];
            return finalMessage.content;
        } catch (error) {
            console.error("[SAPHannaAnalyticsAdapter] Error executing query:", error);
            return `Sorry, I encountered an error while analyzing the data: ${error.message}`;
        }
    }
}

module.exports = new SAPHannaAnalyticsAdapter();

