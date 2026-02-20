require('dotenv').config();
const { StateGraph, START, END, MessagesAnnotation } = require("@langchain/langgraph");
const { ToolNode } = require("@langchain/langgraph/prebuilt");
const { ChatOpenAI } = require("@langchain/openai");
const { tool } = require("@langchain/core/tools");
const { z } = require("zod");

const t = tool(async () => "foo", { name: "foo", schema: z.object({}) });
const llm = new ChatOpenAI({ modelName: "gpt-4o" }).bindTools([t]);
const workflow = new StateGraph(MessagesAnnotation)
  .addNode("agent", async (s) => ({ messages: [await llm.invoke(s.messages)] }))
  .addNode("tool", new ToolNode([t]))
  .addEdge(START, "agent")
  .addConditionalEdges("agent", (s) => s.messages[s.messages.length - 1].tool_calls?.length > 0 ? "tool" : END)
  .addEdge("tool", "agent");
  
const app = workflow.compile();
app.invoke({ messages: [{ role: "user", content: "call foo" }] }).then(r => console.log(r.messages.map(m => m.getType()))).catch(console.error);
