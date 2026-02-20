const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');

// Define CRUD routes for Conversation
router.post('/', conversationController.create);
router.get('/', conversationController.getAll);
router.get('/:id', conversationController.getById);
router.put('/:id', conversationController.update);
router.delete('/:id', conversationController.delete);
router.post('/:id/send', conversationController.sendMessage);
router.get('/:id/messages', conversationController.getMessages);

module.exports = router;
