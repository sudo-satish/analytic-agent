const conversationService = require('../services/conversationService');
const agentService = require('../services/agentService');
const { dbMessagesToLangGraphHistory } = require('../utils/messageConverter');

class ConversationController {
    // POST /api/conversations
    async create(req, res) {
        try {
            const conversation = await conversationService.createConversation(req.body);
            res.status(201).json(conversation);
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    // GET /api/conversations
    async getAll(req, res) {
        try {
            const conversations = await conversationService.getAllConversations();
            res.status(200).json(conversations);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    // GET /api/conversations/:id
    async getById(req, res) {
        try {
            const conversation = await conversationService.getConversationById(req.params.id);
            if (!conversation) {
                return res.status(404).json({ message: 'Conversation not found' });
            }
            res.status(200).json(conversation);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    // PUT/PATCH /api/conversations/:id
    async update(req, res) {
        try {
            const conversation = await conversationService.updateConversation(req.params.id, req.body);
            if (!conversation) {
                return res.status(404).json({ message: 'Conversation not found' });
            }
            res.status(200).json(conversation);
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    // DELETE /api/conversations/:id
    async delete(req, res) {
        try {
            const conversation = await conversationService.deleteConversation(req.params.id);
            if (!conversation) {
                return res.status(404).json({ message: 'Conversation not found' });
            }
            res.status(200).json({ message: 'Conversation deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    // POST /api/conversations/:id/send
    async sendMessage(req, res) {
        try {
            const { id } = req.params;
            const { content } = req.body;

            if (!content) {
                return res.status(400).json({ error: 'Message content is required' });
            }

            // Verify conversation exists
            const conversation = await conversationService.getConversationById(id);
            if (!conversation) {
                return res.status(404).json({ message: 'Conversation not found' });
            }

            // Save user message
            const userMessage = await conversationService.addMessage(id, 'user', content);

            // Fetch full conversation history including the new user message
            const messages = await conversationService.getMessages(id);
            const langGraphMessages = dbMessagesToLangGraphHistory(messages);

            // Invoke agent
            const aiResponseContent = await agentService.invokeAgent(langGraphMessages);

            // Save AI response
            const aiMessage = await conversationService.addMessage(id, 'ai', aiResponseContent);

            res.status(200).json({
                userMessage,
                aiMessage
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    // GET /api/conversations/:id/messages
    async getMessages(req, res) {
        try {
            const { id } = req.params;

            // Verify conversation exists
            const conversation = await conversationService.getConversationById(id);
            if (!conversation) {
                return res.status(404).json({ message: 'Conversation not found' });
            }

            const messages = await conversationService.getMessages(id);
            res.status(200).json(messages);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new ConversationController();
