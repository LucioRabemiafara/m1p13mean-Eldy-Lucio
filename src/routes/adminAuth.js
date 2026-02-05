const express = require('express')
const loginController = require('../controllers/admin/loginController')

const routes = express.Router()


// Middleware timeout personnalisé
const setTimeout = (duration) => (req, res, next) => {
  req.setTimeout(duration);  // Timeout requête
  res.setTimeout(duration);  // Timeout réponse
  next();
};

routes.post('/',setTimeout(300000),async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const response = await loginController.login(email, password);
        
        res.status(200).json(response);
        
    } catch (error) {
        next(error);
    }
});



module.exports = routes
