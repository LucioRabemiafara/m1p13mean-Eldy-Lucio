const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getFAQ,
  getWelcome
} = require('../controllers/chatbot.controller');

// Public routes
router.post('/message', sendMessage);
router.get('/faq', getFAQ);
router.get('/welcome', getWelcome);

module.exports = router;
