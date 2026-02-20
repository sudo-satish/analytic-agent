const { HumanMessage, AIMessage } = require('@langchain/core/messages');

/**
 * Converts a DB Message document to a LangGraph/LangChain Message
 * @param {Object} dbMessage - Mongoose Message document
 * @returns {BaseMessage} - LangGraph compatible message
 */
function dbMessageToLangGraph(dbMessage) {
    if (dbMessage.sender === 'user') {
        return new HumanMessage(dbMessage.content);
    } else if (dbMessage.sender === 'ai') {
        return new AIMessage(dbMessage.content);
    }

    throw new Error(`Unknown message sender: ${dbMessage.sender}`);
}

/**
 * Converts an array of DB Messages to a LangGraph/LangChain Message array
 * @param {Array} dbMessages - Array of Mongoose Message documents
 * @returns {Array} - Array of LangGraph compatible messages
 */
function dbMessagesToLangGraphHistory(dbMessages) {
    return dbMessages.map(dbMessageToLangGraph);
}

/**
 * Converts a LangGraph/LangChain Message back to DB Message format
 * @param {BaseMessage} langGraphMessage - LangGraph message instance 
 * @param {String} conversationId - Associated conversation ID
 * @returns {Object} - Object ready to be saved to the database
 */
function langGraphToDbMessage(langGraphMessage, conversationId) {
    let sender;

    // Check message type (works with both class instances and raw objects)
    const type = langGraphMessage._getType ? langGraphMessage._getType() : langGraphMessage.type;

    if (type === 'human') {
        sender = 'user';
    } else if (type === 'ai') {
        sender = 'ai';
    } else {
        // Optionally handle 'system' or 'tool' messages if your DB schema supports it.
        // For now, if it's not a human message, we treat it as an AI message.
        sender = 'ai';
    }

    return {
        conversationId,
        sender,
        content: langGraphMessage.content
    };
}

module.exports = {
    dbMessageToLangGraph,
    dbMessagesToLangGraphHistory,
    langGraphToDbMessage
};
