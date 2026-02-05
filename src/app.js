const express = require('express')

const routes_auth = require('./routes/adminAuth');


const app = express()

app.use(express.json())

app.use('/api/auth/login', routes_auth);

//app.use

app.use('/teste',async(req,res)=>{
  res.status(200).json({message : "valide"});
})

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
