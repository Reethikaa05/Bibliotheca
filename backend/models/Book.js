const mongoose = require('mongoose')

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String, required: [true, 'Title is required'],
      trim: true, maxlength: [200, 'Title cannot exceed 200 characters']
    },
    author: {
      type: String, required: [true, 'Author is required'],
      trim: true, maxlength: [100, 'Author cannot exceed 100 characters']
    },
    isbn: {
      type: String, trim: true, unique: true, sparse: true,
      match: [/^(?:\d{10}|\d{13})$/, 'ISBN must be 10 or 13 digits']
    },
    genre: {
      type: String,
      enum: ['Fiction','Non-Fiction','Science','History','Biography','Fantasy',
             'Mystery','Romance','Thriller','Horror','Self-Help','Technology',
             'Philosophy','Art','Travel','Children','Poetry','Other'],
      default: 'Other'
    },
    description: { type: String, trim: true, maxlength: [2000, 'Description too long'] },
    publishedYear: {
      type: Number,
      min: [1000, 'Year too early'], max: [new Date().getFullYear(), 'Year cannot be future']
    },
    publisher: { type: String, trim: true },
    pages:      { type: Number, min: 1 },
    language:   { type: String, default: 'English', trim: true },
    coverColor: { type: String, default: '#3b82f6' },
    coverEmoji: { type: String, default: '📖' },
    status: {
      type: String,
      enum: ['available','borrowed','reserved','maintenance'],
      default: 'available'
    },
    copies:         { type: Number, default: 1, min: 0 },
    availableCopies:{ type: Number, default: 1, min: 0 },
    rating:         { type: Number, default: 0, min: 0, max: 5 },
    ratingsCount:   { type: Number, default: 0 },
    tags:           [{ type: String, trim: true }],
    location: {
      shelf:  { type: String, trim: true },
      row:    { type: String, trim: true },
      section:{ type: String, trim: true }
    },
    addedBy:      { type: String, default: 'Admin' },
    borrowedCount:{ type: Number, default: 0 },
    featured:     { type: Boolean, default: false }
  },
  {
    timestamps: true,  // adds createdAt, updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

// ── Indexes ──────────────────────────────────────────────────
bookSchema.index({ title: 'text', author: 'text', description: 'text', tags: 'text' })
bookSchema.index({ genre: 1 })
bookSchema.index({ status: 1 })
bookSchema.index({ publishedYear: -1 })
bookSchema.index({ rating: -1 })
bookSchema.index({ createdAt: -1 })

// ── Virtual: isAvailable ──────────────────────────────────────
bookSchema.virtual('isAvailable').get(function () {
  return this.availableCopies > 0 && this.status === 'available'
})

// ── Pre-save: sync status with availableCopies ────────────────
bookSchema.pre('save', function (next) {
  if (this.availableCopies <= 0 && this.status === 'available') {
    this.status = 'borrowed'
  } else if (this.availableCopies > 0 && this.status === 'borrowed') {
    this.status = 'available'
  }
  next()
})

module.exports = mongoose.model('Book', bookSchema)
