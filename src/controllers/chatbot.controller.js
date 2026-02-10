const { faqData, defaultResponse, welcomeMessage, helpMessage } = require('../data/faq.data');

/**
 * Normalize text for comparison (remove accents, lowercase)
 */
const normalizeText = (text) => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .trim();
};

/**
 * Calculate similarity score between user message and keywords
 */
const calculateScore = (message, keywords) => {
  const normalizedMessage = normalizeText(message);
  const words = normalizedMessage.split(/\s+/);

  let score = 0;

  for (const keyword of keywords) {
    const normalizedKeyword = normalizeText(keyword);

    // Exact match in message
    if (normalizedMessage.includes(normalizedKeyword)) {
      score += 10;
    }

    // Word match
    for (const word of words) {
      if (word === normalizedKeyword) {
        score += 5;
      } else if (word.includes(normalizedKeyword) || normalizedKeyword.includes(word)) {
        score += 2;
      }
    }
  }

  return score;
};

/**
 * Find best matching FAQ
 */
const findBestMatch = (message) => {
  let bestMatch = null;
  let bestScore = 0;

  for (const faq of faqData) {
    const score = calculateScore(message, faq.keywords);

    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }

  // Minimum score threshold
  if (bestScore >= 5) {
    return bestMatch;
  }

  return null;
};

/**
 * @desc Send message to chatbot
 * @route POST /api/chatbot/message
 * @access Public
 */
const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message requis'
      });
    }

    const normalizedMessage = normalizeText(message);

    // Check for special commands
    if (['bonjour', 'salut', 'hello', 'hi', 'coucou', 'bonsoir'].some(g => normalizedMessage.includes(g))) {
      return res.json({
        success: true,
        data: {
          response: welcomeMessage.answer,
          type: 'welcome'
        }
      });
    }

    if (['aide', 'help', 'question', 'faq'].some(h => normalizedMessage === h)) {
      return res.json({
        success: true,
        data: {
          response: helpMessage.answer,
          type: 'help',
          questions: faqData.map(f => f.question)
        }
      });
    }

    // Find best matching FAQ
    const match = findBestMatch(message);

    if (match) {
      return res.json({
        success: true,
        data: {
          response: match.answer,
          question: match.question,
          type: 'faq'
        }
      });
    }

    // No match found
    return res.json({
      success: true,
      data: {
        response: defaultResponse.answer,
        type: 'default',
        suggestions: faqData.slice(0, 5).map(f => f.question)
      }
    });

  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du chatbot'
    });
  }
};

/**
 * @desc Get all FAQ questions
 * @route GET /api/chatbot/faq
 * @access Public
 */
const getFAQ = async (req, res) => {
  try {
    const questions = faqData.map(faq => ({
      question: faq.question,
      answer: faq.answer
    }));

    res.json({
      success: true,
      data: { questions }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des FAQ'
    });
  }
};

/**
 * @desc Get welcome message
 * @route GET /api/chatbot/welcome
 * @access Public
 */
const getWelcome = async (req, res) => {
  res.json({
    success: true,
    data: {
      message: welcomeMessage.answer,
      suggestions: [
        'Comment passer une commande ?',
        'Quels sont les délais de livraison ?',
        'Comment devenir vendeur ?'
      ]
    }
  });
};

module.exports = {
  sendMessage,
  getFAQ,
  getWelcome
};
