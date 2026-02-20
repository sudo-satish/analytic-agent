const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

class ConversationService {
    // Create a new conversation
    async createConversation(data) {
        const conversation = new Conversation(data);
        return await conversation.save();
    }

    // Get all conversations
    async getAllConversations() {
        return await Conversation.find().sort({ createdAt: -1 });
    }

    // Get a specific conversation by ID
    async getConversationById(id) {
        return await Conversation.findById(id);
    }

    // Update a conversation by ID
    async updateConversation(id, updateData) {
        return await Conversation.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    }

    // Delete a conversation by ID
    async deleteConversation(id) {
        return await Conversation.findByIdAndDelete(id);
    }

    // Add a message to a conversation
    async addMessage(conversationId, sender, content) {
        const message = new Message({ conversationId, sender, content });
        return await message.save();
    }

    // Get all messages for a conversation
    async getMessages(conversationId) {
        return await Message.find({ conversationId }).sort({ createdAt: 1 });
    }
}

module.exports = new ConversationService();
