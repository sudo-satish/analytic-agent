const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true,
        description: 'The conversation this message belongs to'
    },
    sender: {
        type: String,
        enum: ['user', 'ai'],
        required: true,
        description: 'The sender of the message'
    },
    content: {
        type: String,
        required: true,
        description: 'The content of the message'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Message', messageSchema);
