const { MongoClient } = require('mongodb')

const uri = process.env.MONGODB_URI
const client = new MongoClient(uri);

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Mongoose connected to MongoDB');
  } catch (error) {
    console.error('Connection error:', error);
    process.exit(1);
  }
};

function getDb() {
  return db
}

function setDb(database) {
  db = database
}

async function closeDB() {
  await client.close()
}

module.exports = {
  client,
  connectDB,
  getDb,
  setDb,
  closeDB
}
