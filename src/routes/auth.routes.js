const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { getDb } = require('../utils/config/db')
const { validateUser, validateLogin } = require('../validators/user.validator')

const router = express.Router()

router.post('/register', async (req, res) => {
  try {
    const db = getDb()
    const userData = req.body

    const errors = validateUser(userData)
    if (errors.length > 0) {
      return res.status(400).json({ errors })
    }

    const existingUser = await db.collection('users').findOne({ email: userData.email })
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' })
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10)

    const user = {
      email: userData.email,
      password: hashedPassword,
      name: userData.name,
      role: userData.role || 'client',
      createdAt: new Date()
    }

    const result = await db.collection('users').insertOne(user)

    const token = jwt.sign(
      { userId: result.insertedId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        _id: result.insertedId,
        email: user.email,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const db = getDb()
    const credentials = req.body

    const errors = validateLogin(credentials)
    if (errors.length > 0) {
      return res.status(400).json({ errors })
    }

    const user = await db.collection('users').findOne({ email: credentials.email })
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    res.json({
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    res.status(500).json({ error: 'Login failed' })
  }
})

router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access token required' })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const db = getDb()
    const { ObjectId } = require('mongodb')
    const user = await db.collection('users').findOne({ _id: new ObjectId(decoded.userId) })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json({
      _id: user._id,
      email: user.email,
      name: user.name,
      role: user.role
    })
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' })
  }
})

module.exports = router
