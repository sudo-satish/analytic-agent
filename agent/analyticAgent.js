const { StateGraph, START, END, MessagesAnnotation } = require("@langchain/langgraph");
const { ToolNode } = require("@langchain/langgraph/prebuilt");

// 1. Define the state for the agent
// We use the built-in MessagesAnnotation which automatically appends and coerces messages
// (e.g., converts { role: "user", content: "..." } into instances of HumanMessage)
const GraphState = MessagesAnnotation;

/**
 * Creates the Analytic Agent using LangGraph
 * @param {Object} llm - A LangChain chat model instance (e.g., ChatOpenAI)
 * @param {Array} tools - An array of LangChain tools connected to your DB
 * @returns {StateGraph} - The compiled LangGraph instance
 */
const createAnalyticAgent = (llm, tools) => {

    const { SystemMessage } = require("@langchain/core/messages");

    // Node 1: queryOrRespond
    // The LLM examines the user input and decides whether it needs a tool to fetch data 
    // from the DB or if it can respond directly to the query.
    const queryOrRespond = async (state) => {
        const { messages } = state;

        // Define the persona and instructions for the agent
        const systemMessage = new SystemMessage(
            "You are a helpful analytics assistant. You have access to another AI agent via fetchAnalyticsDataTool. " +
            "If the user asks for analytics data or user details, you MUST use the fetchAnalyticsDataTool to fetch that data. " +
            "If the user asks a general question, you can respond directly."
        );

        // Prepend the system message to the history
        const messagesWithSystem = [systemMessage, ...messages];

        // Bind the available database fetching tools to the LLM
        const llmWithTools = llm.bindTools(tools);
        const response = await llmWithTools.invoke(messagesWithSystem);
        return { messages: [response] };
    };

    // Node 2: tool
    // We use the pre-built ToolNode from LangGraph to automatically execute 
    // any tools the LLM requested in the previous step.
    const toolNode = new ToolNode(tools);

    // Node 3: generate
    // After the tool fetches the DB data, this node passes the tool's 
    // output back to the LLM to generate a final conversational response.
    const generate = async (state) => {
        const { messages } = state;

        const systemMessage = new SystemMessage(
            "You are a helpful assistant. You must never assume any facts or information. " +
            "You must only present and summarize the data exactly as it appears in the tool result. " +
            "Do not invent, guess, or add any information that was not explicitly provided by the tool."
        );

        const messagesWithSystem = [systemMessage, ...messages];

        // Invoke the standard LLM (without tools bound, since we just want a final response)
        const response = await llm.invoke(messagesWithSystem);
        return { messages: [response] };
    };

    // Edge Router: Decide what to do after queryOrRespond
    const router = (state) => {
        const { messages } = state;
        const lastMessage = messages[messages.length - 1];

        // If the LLM returned a tool call (wants DB data), go to 'tool' node
        if (lastMessage.tool_calls?.length > 0) {
            return "tool";
        }

        // If no tool call was made, it means the LLM responded directly. End the graph.
        return END;
    };

    // 2. Build the Graph Workflow
    const workflow = new StateGraph(GraphState)
        // Add our 3 distinct nodes
        .addNode("queryOrRespond", queryOrRespond)
        .addNode("tool", toolNode)
        .addNode("generate", generate)

        // Define the flow
        .addEdge(START, "queryOrRespond")

        // Use the router to optionally call tools or end
        .addConditionalEdges("queryOrRespond", router)

        // Once tools output data, force a final generation step
        .addEdge("tool", "generate")

        // End after final generation
        .addEdge("generate", END);

    // Compile and return the runnable graph
    return workflow.compile();
};

module.exports = {
    createAnalyticAgent,
    GraphState
};
