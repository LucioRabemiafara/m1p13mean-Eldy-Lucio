const express = require('express')

const app = express()

app.use(express.json())


// 404 - Route non trouvée
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'Route non trouvée',
    path: req.originalUrl
  });
});


app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  const isDev = process.env.NODE_ENV === 'development';
  
  res.status(err.status || 500).json({
    success: false,
    error: err.status === 500 || !isDev 
      ? 'Erreur interne du serveur' 
      : err.message,
    ...(isDev && { stack: err.stack }) 
  });
});

module.exports = app
