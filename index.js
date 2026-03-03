require('dotenv').config()

const app = require('./src/app');
const { connectDB } = require('./src/config/db');

const port = process.env.PORT || 3000;

console.log( `url`, process.env.MONGODB_URI)

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  })
})
