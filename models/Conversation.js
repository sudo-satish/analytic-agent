const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    user: {
        type: String,
        required: true,
        description: 'The participant user of the conversation'
    },
    title: {
        type: String,
        default: 'New Conversation'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update the updatedAt field on save
conversationSchema.pre('save', function () {
    this.updatedAt = Date.now();
});

module.exports = mongoose.model('Conversation', conversationSchema);
