const { MongoClient } = require('mongodb')

const uri = process.env.MONGODB_URI
const client = new MongoClient(uri)

let db

async function connectDB(dbName = process.env.DB_NAME || 'CentreCommercial') {
  try {
    await client.connect()
    db = client.db(dbName)
    console.log('Connected to MongoDB')
    return db
  } catch (error) {
    console.error('MongoDB connection error:', error)
    process.exit(1)
  }
}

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
