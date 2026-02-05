const express = require('express')

const login_controller_admin = require('../controllers/admin/loginController');
const login_controller_boutique = require('../controllers/boutique/loginController');
const login_controller_acheteur = require('../controllers/acheteur/loginController');

const routes = express.Router();

// Middleware timeout personnalisé
const setTimeout = (duration) => (req, res, next) => {
  req.setTimeout(duration);  // Timeout requête
  res.setTimeout(duration);  // Timeout réponse
  next();
};

routes.post('/admin',setTimeout(10000),async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const response = await login_controller_admin.login(email, password);
        
        res.status(200).json(response);
        
    } catch (error) {
        next(error);
    }
});

routes.post('/boutique',setTimeout(10000), async (req,res,next) => {
    try {
        const { email, password } = req.body;
        const response = await login_controller_boutique.login(email, password);
        
        res.status(200).json(response);
        
    } catch (error) {
        next(error);
    }    
})

module.exports = routes
