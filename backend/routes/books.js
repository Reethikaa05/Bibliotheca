const router  = require('express').Router()
const Book    = require('../models/Book')
const Borrow  = require('../models/Borrow')
const { body, query, param, validationResult } = require('express-validator')

const validate = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })
  next()
}

// ── GET /api/books  — list with search, filter, sort, pagination ──
router.get('/', async (req, res) => {
  try {
    const {
      q, genre, status, language,
      sort = '-createdAt', page = 1, limit = 12,
      featured, minRating, yearFrom, yearTo
    } = req.query

    const filter = {}

    // Full-text search
    if (q && q.trim()) {
      filter.$text = { $search: q.trim() }
    }

    if (genre    && genre    !== 'All') filter.genre    = genre
    if (status   && status   !== 'All') filter.status   = status
    if (language && language !== 'All') filter.language = language
    if (featured === 'true') filter.featured = true
    if (minRating) filter.rating = { $gte: Number(minRating) }
    if (yearFrom || yearTo) {
      filter.publishedYear = {}
      if (yearFrom) filter.publishedYear.$gte = Number(yearFrom)
      if (yearTo)   filter.publishedYear.$lte = Number(yearTo)
    }

    const skip  = (Number(page) - 1) * Number(limit)
    const total = await Book.countDocuments(filter)

    const books = await Book.find(filter)
      .sort(q ? { score: { $meta: 'textScore' }, ...parseSortField(sort) } : parseSortField(sort))
      .skip(skip)
      .limit(Number(limit))
      .lean()

    res.json({
      books,
      total,
      page:     Number(page),
      pages:    Math.ceil(total / Number(limit)),
      hasMore:  skip + books.length < total
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/books/stats — dashboard aggregations ──────────────
router.get('/stats', async (req, res) => {
  try {
    const [
      totalBooks, totalCopies, availableCount, borrowedCount,
      byGenre, byStatus, recentlyAdded, topRated, mostBorrowed
    ] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([{ $group: { _id: null, total: { $sum: '$copies' } } }]),
      Book.countDocuments({ status: 'available' }),
      Book.countDocuments({ status: 'borrowed' }),
      Book.aggregate([
        { $group: { _id: '$genre', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Book.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Book.find().sort({ createdAt: -1 }).limit(5).lean(),
      Book.find({ ratingsCount: { $gt: 0 } }).sort({ rating: -1 }).limit(5).lean(),
      Book.find().sort({ borrowedCount: -1 }).limit(5).lean()
    ])

    res.json({
      totalBooks,
      totalCopies:    totalCopies[0]?.total || 0,
      availableCount,
      borrowedCount,
      byGenre,
      byStatus,
      recentlyAdded,
      topRated,
      mostBorrowed
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/books/:id ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).lean()
    if (!book) return res.status(404).json({ error: 'Book not found' })
    res.json(book)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/books ────────────────────────────────────────────
router.post('/',
  [
    body('title').notEmpty().trim(),
    body('author').notEmpty().trim(),
    body('genre').optional().isString(),
    body('publishedYear').optional().isInt({ min: 1000 }),
    body('copies').optional().isInt({ min: 0 })
  ],
  validate,
  async (req, res) => {
    try {
      const data = req.body
      if (data.copies !== undefined && data.availableCopies === undefined) {
        data.availableCopies = data.copies
      }
      const book = await Book.create(data)
      res.status(201).json(book)
    } catch (err) {
      if (err.code === 11000) return res.status(400).json({ error: 'ISBN already exists' })
      res.status(400).json({ error: err.message })
    }
  }
)

// ── PUT /api/books/:id ─────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(
      req.params.id, req.body, { new: true, runValidators: true }
    )
    if (!book) return res.status(404).json({ error: 'Book not found' })
    res.json(book)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// ── DELETE /api/books/:id ──────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id)
    if (!book) return res.status(404).json({ error: 'Book not found' })
    res.json({ success: true, deleted: book.title })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/books/:id/rate ───────────────────────────────────
router.post('/:id/rate', async (req, res) => {
  try {
    const { rating } = req.body
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' })
    const book = await Book.findById(req.params.id)
    if (!book) return res.status(404).json({ error: 'Book not found' })
    const newCount  = book.ratingsCount + 1
    const newRating = ((book.rating * book.ratingsCount) + Number(rating)) / newCount
    book.rating       = Math.round(newRating * 10) / 10
    book.ratingsCount = newCount
    await book.save()
    res.json({ rating: book.rating, ratingsCount: book.ratingsCount })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Helper
const parseSortField = (sort) => {
  if (!sort) return { createdAt: -1 }
  if (sort.startsWith('-')) return { [sort.slice(1)]: -1 }
  return { [sort]: 1 }
}

module.exports = router
