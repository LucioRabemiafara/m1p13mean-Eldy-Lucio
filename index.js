require('dotenv').config()

const app = require('./src/app');
const { connectDB } = require('./src/utils/config/db');

const port = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  })
})
