// Intercept require('mongoose') with our mock
const path = require('path')
const mockMongoose = require(path.join(__dirname, 'config', 'mock-mongoose'))
const Module = require('module')
const originalRequire = Module.prototype.require
Module.prototype.require = function (id) {
  if (id === 'mongoose') {
    return mockMongoose
  }
  return originalRequire.apply(this, arguments)
}

require('dotenv').config()
const express   = require('express')
const cors      = require('cors')
const morgan    = require('morgan')
const connectDB = require('./config/db')

const app = express()

// ── Connect MongoDB ───────────────────────────────────────────
connectDB()

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] }))
app.use(express.json())
app.use(morgan('dev'))

// ── Routes ────────────────────────────────────────────────────
app.use('/api/books',   require('./routes/books'))
app.use('/api/members', require('./routes/members'))
app.use('/api/borrows', require('./routes/borrows'))

// ── Health ────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose')
  res.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    mongodb:   mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    db:        mongoose.connection.name
  })
})

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }))

// ── Error Handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: err.message })
})

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`\n🚀 Server running → http://localhost:${PORT}`)
  console.log('\nAPI Endpoints:')
  console.log('  GET    /api/health')
  console.log('  GET    /api/books/stats')
  console.log('  GET    /api/books?q=&genre=&status=&page=&limit=')
  console.log('  POST   /api/books')
  console.log('  PUT    /api/books/:id')
  console.log('  DELETE /api/books/:id')
  console.log('  GET    /api/members')
  console.log('  POST   /api/members')
  console.log('  GET    /api/borrows')
  console.log('  POST   /api/borrows')
  console.log('  PATCH  /api/borrows/:id/return')
  console.log('  PATCH  /api/borrows/:id/renew\n')
})
