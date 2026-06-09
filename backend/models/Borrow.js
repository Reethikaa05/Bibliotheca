const mongoose = require('mongoose')

const borrowSchema = new mongoose.Schema(
  {
    book:       { type: mongoose.Schema.Types.ObjectId, ref: 'Book',   required: true },
    member:     { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
    borrowedAt: { type: Date, default: Date.now },
    dueDate:    { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['active', 'returned', 'overdue'],
      default: 'active'
    },
    renewalCount: { type: Number, default: 0 },
    fine:         { type: Number, default: 0 },
    notes:        { type: String, trim: true }
  },
  { timestamps: true }
)

// Virtual: isOverdue
borrowSchema.virtual('isOverdue').get(function () {
  return !this.returnedAt && new Date() > this.dueDate
})

// Auto-set overdue status
borrowSchema.pre('save', function (next) {
  if (!this.returnedAt && new Date() > this.dueDate) {
    this.status = 'overdue'
    const daysOverdue = Math.floor((new Date() - this.dueDate) / (1000 * 60 * 60 * 24))
    this.fine = daysOverdue * 0.50  // $0.50 per day
  }
  next()
})

module.exports = mongoose.model('Borrow', borrowSchema)
